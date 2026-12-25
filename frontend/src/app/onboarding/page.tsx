'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AuthGuard from '@/components/AuthGuard';
import { useUser } from '@/context/UserContext';
import {
  submitOnboardingProfile as saveProfile,
  submitOnboardingPreferences as savePreferences,
  submitOnboardingConditions as saveConditions,
  saveSafetyScreen,
  getSupportedConditions,
  completeOnboarding as completeOnboard,
  generateMealPlanFromOnboarding as generateMealPlan,
  SupportedCondition,
  SafetyScreenRecord,
} from '@/services/api';

const TOTAL_STEPS = 7;

const SAFETY_QUESTIONS: Array<{
  key: keyof Pick<
    SafetyScreenRecord,
    | 'has_kidney_disease'
    | 'takes_potassium_affecting_meds'
    | 'is_pregnant'
    | 'is_under_18'
    | 'takes_glucose_lowering_meds'
    | 'has_food_allergies_or_celiac'
  >;
  label: string;
  detail: string;
}> = [
  {
    key: 'has_kidney_disease',
    label: 'Kidney disease (chronic kidney disease or impaired kidney function)',
    detail: 'Potassium, sodium, and protein targets must be supervised by a clinician.',
  },
  {
    key: 'takes_potassium_affecting_meds',
    label: 'Medications that affect potassium (e.g., ACE inhibitors, ARBs, potassium-sparing diuretics)',
    detail: 'Higher dietary potassium recommendations (3,500–5,000 mg/day) require clinician review.',
  },
  {
    key: 'is_pregnant',
    label: 'Pregnancy (or breastfeeding)',
    detail: 'Calorie deficits and automated targets are not appropriate during pregnancy.',
  },
  {
    key: 'is_under_18',
    label: 'Age under 18',
    detail: 'Adult BMR and calorie floors do not apply to minors.',
  },
  {
    key: 'takes_glucose_lowering_meds',
    label: 'Insulin or glucose-lowering medications (e.g., sulfonylureas, insulin)',
    detail: 'Meal changes can cause hypoglycemia without clinician dose adjustment.',
  },
  {
    key: 'has_food_allergies_or_celiac',
    label: 'Food allergies including celiac disease',
    detail: 'Automated meal generation cannot guarantee allergen-free or cross-contamination-safe meals.',
  },
];

interface OnboardingState {
  fullName: string;
  age: string;
  gender: 'male' | 'female' | 'other';
  height: string;
  weight: string;
  goal: 'weight_loss' | 'maintain' | 'muscle_gain' | '';
  selectedConditions: string[];
  severities: Record<string, 'mild' | 'moderate' | 'severe'>;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active';
  dietStyle: 'veg' | 'vegan' | 'non-veg';
  cuisine: string;
  mealFrequency: number;
  allergies: string[];
  safety: Omit<SafetyScreenRecord, 'user_id' | 'notes' | 'screened_at'>;
}

export default function MealithicOnboarding() {
  const router = useRouter();
  const { refetchProfile } = useUser();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [blockedBySafety, setBlockedBySafety] = useState(false);

  const [supportedConditions, setSupportedConditions] = useState<SupportedCondition[]>([]);
  const [loadingConditions, setLoadingConditions] = useState(true);
  const [conditionsError, setConditionsError] = useState<string | null>(null);

  const [state, setState] = useState<OnboardingState>({
    fullName: '',
    age: '',
    gender: 'male',
    height: '',
    weight: '',
    goal: '',
    selectedConditions: [],
    severities: {},
    activityLevel: 'moderate',
    dietStyle: 'veg',
    cuisine: 'indian',
    mealFrequency: 3,
    allergies: [],
    safety: {
      has_kidney_disease: false,
      takes_potassium_affecting_meds: false,
      is_pregnant: false,
      is_under_18: false,
      takes_glucose_lowering_meds: false,
      has_food_allergies_or_celiac: false,
    },
  });

  useEffect(() => {
    let active = true;
    setLoadingConditions(true);
    setConditionsError(null);
    getSupportedConditions()
      .then((list) => {
        if (active) setSupportedConditions(list);
      })
      .catch((err: unknown) => {
        if (active) {
          setConditionsError(err instanceof Error ? err.message : 'Failed to load supported conditions.');
        }
      })
      .finally(() => {
        if (active) setLoadingConditions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateState = <K extends keyof OnboardingState>(key: K, value: OnboardingState[K]) =>
    setState((prev) => ({ ...prev, [key]: value }));

  const toggleCond = (name: string) => {
    setState((prev) => {
      const exists = prev.selectedConditions.includes(name);
      const selectedConditions = exists
        ? prev.selectedConditions.filter((x) => x !== name)
        : [...prev.selectedConditions, name];
      const severities = { ...prev.severities };
      if (exists) delete severities[name];
      else severities[name] = 'moderate';
      return { ...prev, selectedConditions, severities };
    });
  };

  const toggleAllergy = (a: string) => {
    setState((prev) => {
      const next = prev.allergies.includes(a)
        ? prev.allergies.filter((x) => x !== a)
        : [...prev.allergies, a];
      return {
        ...prev,
        allergies: next,
        safety: {
          ...prev.safety,
          has_food_allergies_or_celiac: prev.safety.has_food_allergies_or_celiac || next.length > 0,
        },
      };
    });
  };

  const hasSafetyFlag =
    Object.values(state.safety).some(Boolean) ||
    (state.age !== '' && Number(state.age) < 18);

  const validateStep = (currentStep: number): string | null => {
    if (currentStep === 1) {
      if (!state.fullName.trim()) return 'Please enter your name.';
      const ageNum = Number(state.age);
      if (!Number.isFinite(ageNum) || ageNum < 12 || ageNum > 120) {
        return 'Please enter a valid age between 12 and 120.';
      }
    }
    if (currentStep === 2) {
      const h = Number(state.height);
      const w = Number(state.weight);
      if (!Number.isFinite(h) || h < 100 || h > 250) {
        return 'Height must be between 100 and 250 cm.';
      }
      if (!Number.isFinite(w) || w < 25 || w > 350) {
        return 'Weight must be between 25 and 350 kg.';
      }
    }
    if (currentStep === 3 && !state.goal) {
      return 'Please select a primary goal.';
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    if (step === 1 && Number(state.age) < 18) {
      setState((prev) => ({ ...prev, safety: { ...prev.safety, is_under_18: true } }));
    }
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  };

  const handleFinish = async () => {
    const ageErr = validateStep(1) || validateStep(2) || validateStep(3);
    if (ageErr) {
      setError(ageErr);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await saveProfile({
        full_name: state.fullName.trim(),
        age: Number(state.age),
        gender: state.gender,
        height_cm: Number(state.height),
        weight_kg: Number(state.weight),
        activity_level: state.activityLevel,
        goal: state.goal,
      });

      await savePreferences({
        diet_style: state.dietStyle,
        cuisine: state.cuisine,
        meal_frequency: state.mealFrequency,
        allergies: state.allergies,
      });

      await saveConditions({
        conditions: state.selectedConditions.map((name) => ({
          name,
          severity: state.severities[name] || 'moderate',
        })),
      });

      const safetyPayload: SafetyScreenRecord = {
        ...state.safety,
        is_under_18: state.safety.is_under_18 || Number(state.age) < 18,
      };
      await saveSafetyScreen(safetyPayload);
      await completeOnboard();
      await refetchProfile();

      const flagged = Object.values(safetyPayload).some(Boolean);
      if (flagged) {
        setBlockedBySafety(true);
        setIsSubmitting(false);
        return;
      }

      await generateMealPlan();
      router.push('/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setIsSubmitting(false);
    }
  };

  const bmi =
    state.height && state.weight && Number(state.height) > 0
      ? (Number(state.weight) / Math.pow(Number(state.height) / 100, 2)).toFixed(1)
      : null;

  return (
    <AuthGuard skipOnboardingCheck>
      <div className="min-h-screen bg-background text-foreground flex items-start justify-center px-4 py-8 md:p-10">
        <div className="w-full max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="text-lg font-bold text-primary">
              Mealithic
            </Link>
            <span className="text-xs font-semibold text-foreground/60">
              Step {step} of {TOTAL_STEPS}
            </span>
          </div>

          <div className="flex gap-1.5 h-1.5 rounded-full overflow-hidden mb-6 bg-muted">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 transition-all ${
                  i + 1 <= step ? 'bg-primary' : 'bg-transparent'
                }`}
              />
            ))}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-5 text-sm">
              {error}
            </div>
          )}

          {blockedBySafety ? (
            <div className="bg-card border border-amber-300 rounded-2xl p-6 space-y-4">
              <h1 className="text-xl font-bold text-foreground">
                Please consult a clinician before generating a meal plan
              </h1>
              <p className="text-sm text-foreground/80 leading-relaxed">
                Your profile and safety screen have been saved. Because one or more clinical safety
                flags apply (kidney disease, potassium-affecting medications, pregnancy, age under
                18, insulin/glucose-lowering medications, or food allergies/celiac disease),
                Mealithic will not generate an automated meal plan.
              </p>
              <p className="text-sm text-foreground/70">
                Please speak with a physician or registered dietitian for individualized nutrition
                guidance. You can update your answers anytime in Settings.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/settings"
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                >
                  Review in Settings
                </Link>
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 rounded-xl border border-border text-sm font-semibold text-foreground"
                >
                  Go to Dashboard
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8 space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <h1 className="text-xl font-bold">Profile details</h1>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-foreground/60 mb-1.5" htmlFor="onboard-name">
                      Full name
                    </label>
                    <input
                      id="onboard-name"
                      className="w-full border border-border rounded-xl px-3 py-2.5 bg-background text-sm"
                      placeholder="e.g. Arjun Sharma"
                      value={state.fullName}
                      onChange={(e) => updateState('fullName', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-foreground/60 mb-1.5" htmlFor="onboard-age">
                      Age (years)
                    </label>
                    <input
                      id="onboard-age"
                      type="number"
                      min={12}
                      max={120}
                      className="w-full border border-border rounded-xl px-3 py-2.5 bg-background text-sm"
                      placeholder="28"
                      value={state.age}
                      onChange={(e) => updateState('age', e.target.value)}
                    />
                  </div>
                  <div>
                    <span className="block text-xs font-semibold uppercase text-foreground/60 mb-1.5">
                      Sex (used for BMR & safe calorie floor)
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(['male', 'female', 'other'] as const).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => updateState('gender', g)}
                          className={`py-2.5 px-3 rounded-xl border text-sm font-medium capitalize ${
                            state.gender === g
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background text-foreground'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <h1 className="text-xl font-bold">Body measurements</h1>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase text-foreground/60 mb-1.5" htmlFor="onboard-height">
                        Height (cm)
                      </label>
                      <input
                        id="onboard-height"
                        type="number"
                        min={100}
                        max={250}
                        className="w-full border border-border rounded-xl px-3 py-2.5 bg-background text-sm"
                        placeholder="175"
                        value={state.height}
                        onChange={(e) => updateState('height', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase text-foreground/60 mb-1.5" htmlFor="onboard-weight">
                        Weight (kg)
                      </label>
                      <input
                        id="onboard-weight"
                        type="number"
                        min={25}
                        max={350}
                        className="w-full border border-border rounded-xl px-3 py-2.5 bg-background text-sm"
                        placeholder="70"
                        value={state.weight}
                        onChange={(e) => updateState('weight', e.target.value)}
                      />
                    </div>
                  </div>
                  {bmi && (
                    <div className="p-4 rounded-xl border border-border bg-muted/40 flex items-center justify-between">
                      <span className="text-sm text-foreground/70">Estimated BMI</span>
                      <span className="text-xl font-bold">{bmi}</span>
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <h1 className="text-xl font-bold">Goal & activity level</h1>
                  <div className="space-y-2">
                    {[
                      { id: 'weight_loss' as const, label: 'Lose weight', desc: 'TDEE minus 15%, never below sex-specific calorie floor (1,200 female / 1,500 male & other).' },
                      { id: 'maintain' as const, label: 'Maintain weight', desc: 'Matches your estimated daily energy expenditure (TDEE).' },
                      { id: 'muscle_gain' as const, label: 'Gain muscle', desc: 'TDEE plus 10% modest surplus.' },
                    ].map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => updateState('goal', g.id)}
                        className={`w-full text-left p-4 rounded-xl border ${
                          state.goal === g.id
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background'
                        }`}
                      >
                        <p className="font-semibold text-sm">{g.label}</p>
                        <p className="text-xs text-foreground/60 mt-0.5">{g.desc}</p>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2">
                    <span className="block text-xs font-semibold uppercase text-foreground/60 mb-2">
                      Activity level
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'sedentary' as const, label: 'Sedentary (×1.2)' },
                        { id: 'light' as const, label: 'Light (×1.375)' },
                        { id: 'moderate' as const, label: 'Moderate (×1.55)' },
                        { id: 'active' as const, label: 'Active (×1.725)' },
                      ].map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => updateState('activityLevel', a.id)}
                          className={`p-3 rounded-xl border text-sm font-medium ${
                            state.activityLevel === a.id
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background'
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h1 className="text-xl font-bold">Supported health conditions</h1>
                  <p className="text-xs text-foreground/70">
                    Only conditions with published guideline rules currently verified in our database are shown.
                  </p>
                  {loadingConditions ? (
                    <p className="text-sm text-foreground/60 py-4">Loading conditions…</p>
                  ) : conditionsError ? (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                      {conditionsError}
                    </div>
                  ) : supportedConditions.length === 0 ? (
                    <p className="text-sm text-foreground/60 py-4">No supported conditions available.</p>
                  ) : (
                    <div className="space-y-2">
                      {supportedConditions.map((cond) => {
                        const checked = state.selectedConditions.includes(cond.name);
                        return (
                          <div
                            key={cond.condition_id}
                            onClick={() => toggleCond(cond.name)}
                            className={`p-4 rounded-xl border cursor-pointer ${
                              checked ? 'border-primary bg-primary/5' : 'border-border bg-background'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-sm">{cond.name}</p>
                                {cond.description && (
                                  <p className="text-xs text-foreground/60 mt-1">{cond.description}</p>
                                )}
                              </div>
                              <input type="checkbox" readOnly checked={checked} className="mt-1 h-4 w-4" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <h1 className="text-xl font-bold">Clinical safety screen</h1>
                  <p className="text-xs text-foreground/70">
                    Answer honestly. If any item applies, automated meal planning will be paused and
                    we will advise consulting a clinician.
                  </p>
                  <div className="space-y-3">
                    {SAFETY_QUESTIONS.map((q) => (
                      <label
                        key={q.key}
                        className="flex items-start gap-3 p-3.5 rounded-xl border border-border bg-background cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={state.safety[q.key]}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              safety: { ...prev.safety, [q.key]: e.target.checked },
                            }))
                          }
                          className="mt-1 h-4 w-4 shrink-0"
                        />
                        <span>
                          <span className="block text-sm font-medium">{q.label}</span>
                          <span className="block text-xs text-foreground/60 mt-0.5">{q.detail}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="space-y-5">
                  <h1 className="text-xl font-bold">Diet preferences</h1>
                  <div>
                    <span className="block text-xs font-semibold uppercase text-foreground/60 mb-2">
                      Diet style
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'veg' as const, label: 'Vegetarian' },
                        { id: 'vegan' as const, label: 'Vegan' },
                        { id: 'non-veg' as const, label: 'Non-veg' },
                      ].map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => updateState('dietStyle', d.id)}
                          className={`p-3 rounded-xl border text-sm font-medium ${
                            state.dietStyle === d.id
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block text-xs font-semibold uppercase text-foreground/60 mb-2">
                      Cuisine
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {['indian', 'global'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateState('cuisine', c)}
                          className={`px-4 py-2 rounded-xl border text-sm font-medium capitalize ${
                            state.cuisine === c
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block text-xs font-semibold uppercase text-foreground/60 mb-2">
                      Meals per day
                    </span>
                    <div className="grid grid-cols-5 gap-2">
                      {[2, 3, 4, 5, 6].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => updateState('mealFrequency', f)}
                          className={`p-2.5 rounded-xl border text-sm font-bold ${
                            state.mealFrequency === f
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="block text-xs font-semibold uppercase text-foreground/60 mb-2">
                      Known food allergies (triggers clinician screen if selected)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {['Gluten / Celiac', 'Dairy', 'Nuts', 'Peanuts', 'Soy', 'Eggs', 'Fish', 'Shellfish'].map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => toggleAllergy(a)}
                          className={`px-3 py-1.5 rounded-full border text-xs font-medium ${
                            state.allergies.includes(a)
                              ? 'border-red-400 bg-red-50 text-red-700'
                              : 'border-border bg-background text-foreground'
                          }`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 7 && (
                <div className="space-y-4">
                  <h1 className="text-xl font-bold">Review & finish</h1>
                  <div className="rounded-xl border border-border p-4 space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-foreground/60">Name</span><span className="font-medium">{state.fullName}</span></div>
                    <div className="flex justify-between"><span className="text-foreground/60">Age / Sex</span><span className="font-medium capitalize">{state.age} / {state.gender}</span></div>
                    <div className="flex justify-between"><span className="text-foreground/60">Height / Weight</span><span className="font-medium">{state.height} cm / {state.weight} kg {bmi ? `(BMI ${bmi})` : ''}</span></div>
                    <div className="flex justify-between"><span className="text-foreground/60">Goal / Activity</span><span className="font-medium capitalize">{state.goal.replace('_', ' ')} / {state.activityLevel}</span></div>
                    <div className="flex justify-between"><span className="text-foreground/60">Conditions</span><span className="font-medium">{state.selectedConditions.join(', ') || 'None'}</span></div>
                    <div className="flex justify-between"><span className="text-foreground/60">Diet / Cuisine / Meals</span><span className="font-medium capitalize">{state.dietStyle} / {state.cuisine} / {state.mealFrequency}/day</span></div>
                    <div className="flex justify-between"><span className="text-foreground/60">Allergies</span><span className="font-medium">{state.allergies.join(', ') || 'None'}</span></div>
                  </div>
                  {hasSafetyFlag && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
                      One or more safety screen flags apply. Completing onboarding will save your profile
                      without generating a meal plan and advise consulting a clinician.
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t border-border">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => { setError(''); setStep((s) => s - 1); }}
                    className="px-4 py-2.5 rounded-xl border border-border text-sm font-semibold"
                  >
                    Back
                  </button>
                ) : (
                  <div />
                )}

                {step < TOTAL_STEPS ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => { void handleFinish(); }}
                    className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-60"
                  >
                    {isSubmitting
                      ? 'Saving…'
                      : hasSafetyFlag
                        ? 'Save Profile'
                        : 'Save & Generate Plan'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </AuthGuard>
  );
}