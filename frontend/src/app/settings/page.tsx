'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Utensils, Activity, ShieldAlert, Save, Loader2, Check, AlertCircle,
  Plus, X, LogOut, ChevronDown,
} from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import AuthGuard from '@/components/AuthGuard';
import { useUser, HydratedProfile } from '@/context/UserContext';
import {
  submitOnboardingProfile,
  submitOnboardingPreferences,
  submitOnboardingConditions,
  getSupportedConditions,
  saveSafetyScreen,
  SafetyScreenRecord,
  SupportedCondition,
} from '@/services/api';
import { supabase } from '@/lib/supabase';

type SaveStatus = 'idle' | 'saving' | 'success' | 'error';

interface Condition {
  name: string;
  severity: 'mild' | 'moderate' | 'severe';
}

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-semibold text-foreground/70 mb-1.5 uppercase tracking-wide">{children}</label>;
}

function TextInput({ value, onChange, placeholder, type = 'text', min, max }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string; min?: number; max?: number;
}) {
  return (
    <input
      type={type}
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-3 py-2.5 bg-muted rounded-xl border border-border text-sm text-foreground
        focus:outline-none focus:ring-2 focus:ring-primary/30 placeholder:text-foreground/40 transition"
    />
  );
}

function SelectInput({ value, onChange, options }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const hasMatch = options.some((o) => o.value === value);
  const displayOptions = hasMatch || !value
    ? options
    : [{ value, label: value }, ...options];

  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none px-3 py-2.5 bg-muted rounded-xl border border-border text-sm
          text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition pr-8"
      >
        {displayOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40 pointer-events-none" />
    </div>
  );
}

function SaveButton({ status, onSave, label = 'Save changes' }: { status: SaveStatus; onSave: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onSave}
      disabled={status === 'saving'}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-60
        ${status === 'success' ? 'bg-green-600 text-white'
        : status === 'error' ? 'bg-red-600 text-white'
        : 'bg-primary text-primary-foreground hover:bg-primary/90'}`}
    >
      {status === 'saving' && <Loader2 className="w-4 h-4 animate-spin" />}
      {status === 'success' && <Check className="w-4 h-4" />}
      {status === 'error' && <AlertCircle className="w-4 h-4" />}
      {status === 'idle' && <Save className="w-4 h-4" />}
      {status === 'saving' ? 'Saving…' : status === 'success' ? 'Saved!' : status === 'error' ? 'Retry' : label}
    </button>
  );
}

function ProfileSection({ profile, onSaved }: { profile: HydratedProfile | null; onSaved: () => Promise<void> }) {
  const norm = (v: unknown, fb = '') => String(v ?? fb).toLowerCase().trim();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [age, setAge] = useState(String(profile?.age ?? ''));
  const [gender, setGender] = useState(norm(profile?.gender, 'male'));
  const [heightCm, setHeightCm] = useState(String(profile?.height_cm ?? ''));
  const [weightKg, setWeightKg] = useState(String(profile?.weight_kg ?? ''));
  const [activityLevel, setActivityLevel] = useState(norm(profile?.activity_level, 'moderate'));
  const [goal, setGoal] = useState(norm(profile?.goal, 'maintain'));
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? '');
    setAge(String(profile.age ?? ''));
    setGender(norm(profile.gender, 'male'));
    setHeightCm(String(profile.height_cm ?? ''));
    setWeightKg(String(profile.weight_kg ?? ''));
    setActivityLevel(norm(profile.activity_level, 'moderate'));
    setGoal(norm(profile.goal, 'maintain'));
  }, [profile]);

  const save = async () => {
    setErrorMsg(null);
    const ageNum = parseInt(age, 10);
    const hNum = parseFloat(heightCm);
    const wNum = parseFloat(weightKg);
    if (!fullName.trim()) { setErrorMsg('Name is required.'); return; }
    if (!Number.isFinite(ageNum) || ageNum < 12 || ageNum > 120) { setErrorMsg('Age must be between 12 and 120.'); return; }
    if (!Number.isFinite(hNum) || hNum < 100 || hNum > 250) { setErrorMsg('Height must be between 100 and 250 cm.'); return; }
    if (!Number.isFinite(wNum) || wNum < 25 || wNum > 350) { setErrorMsg('Weight must be between 25 and 350 kg.'); return; }

    setStatus('saving');
    try {
      await submitOnboardingProfile({
        full_name: fullName.trim(),
        age: ageNum,
        gender,
        height_cm: hNum,
        weight_kg: wNum,
        activity_level: activityLevel,
        goal,
      });
      await onSaved();
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
      setStatus('error');
    }
  };

  const floorLabel = gender === 'female' ? '1,200 kcal/day' : '1,500 kcal/day';

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={User} title="Personal Profile & Targets" />
      {profile && (profile.bmi || profile.bmr || profile.calorie_target) && (
        <div className="grid grid-cols-3 gap-3 mb-5 p-4 bg-muted/40 rounded-xl border border-border text-center">
          <div>
            <p className="text-[11px] uppercase text-foreground/50 font-semibold">BMI</p>
            <p className="text-lg font-bold">{profile.bmi ? Number(profile.bmi).toFixed(1) : '—'}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-foreground/50 font-semibold">BMR</p>
            <p className="text-lg font-bold">{profile.bmr ? `${Math.round(Number(profile.bmr))} kcal` : '—'}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase text-foreground/50 font-semibold">Target</p>
            <p className="text-lg font-bold">{profile.calorie_target ? `${profile.calorie_target} kcal` : '—'}</p>
            <p className="text-[10px] text-foreground/50">Floor: {floorLabel}</p>
          </div>
        </div>
      )}
      {errorMsg && (
        <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{errorMsg}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <FieldLabel>Full name</FieldLabel>
          <TextInput value={fullName} onChange={setFullName} placeholder="Your name" />
        </div>
        <div>
          <FieldLabel>Age</FieldLabel>
          <TextInput value={age} onChange={setAge} placeholder="e.g. 30" type="number" min={12} max={120} />
        </div>
        <div>
          <FieldLabel>Sex</FieldLabel>
          <SelectInput value={gender} onChange={setGender} options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
            { value: 'other', label: 'Other' },
          ]} />
        </div>
        <div>
          <FieldLabel>Height (cm)</FieldLabel>
          <TextInput value={heightCm} onChange={setHeightCm} placeholder="e.g. 170" type="number" min={100} max={250} />
        </div>
        <div>
          <FieldLabel>Weight (kg)</FieldLabel>
          <TextInput value={weightKg} onChange={setWeightKg} placeholder="e.g. 70" type="number" min={25} max={350} />
        </div>
        <div>
          <FieldLabel>Activity level</FieldLabel>
          <SelectInput value={activityLevel} onChange={setActivityLevel} options={[
            { value: 'sedentary', label: 'Sedentary (desk job, no exercise)' },
            { value: 'light', label: 'Light (1–3 days/week)' },
            { value: 'moderate', label: 'Moderate (3–5 days/week)' },
            { value: 'active', label: 'Active (6–7 days/week)' },
          ]} />
        </div>
        <div>
          <FieldLabel>Health goal</FieldLabel>
          <SelectInput value={goal} onChange={setGoal} options={[
            { value: 'weight_loss', label: 'Lose weight' },
            { value: 'maintain', label: 'Maintain weight' },
            { value: 'muscle_gain', label: 'Gain muscle' },
          ]} />
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <SaveButton status={status} onSave={() => { void save(); }} label="Save & recalculate" />
      </div>
    </section>
  );
}

function SafetyScreenSection({ profile, onSaved }: { profile: HydratedProfile | null; onSaved: () => Promise<void> }) {
  const existing = profile?.safety_screen;
  const [form, setForm] = useState<Omit<SafetyScreenRecord, 'user_id' | 'notes' | 'screened_at'>>({
    has_kidney_disease: existing?.has_kidney_disease ?? false,
    takes_potassium_affecting_meds: existing?.takes_potassium_affecting_meds ?? false,
    is_pregnant: existing?.is_pregnant ?? false,
    is_under_18: existing?.is_under_18 ?? false,
    takes_glucose_lowering_meds: existing?.takes_glucose_lowering_meds ?? false,
    has_food_allergies_or_celiac: existing?.has_food_allergies_or_celiac ?? false,
  });
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!existing) return;
    setForm({
      has_kidney_disease: Boolean(existing.has_kidney_disease),
      takes_potassium_affecting_meds: Boolean(existing.takes_potassium_affecting_meds),
      is_pregnant: Boolean(existing.is_pregnant),
      is_under_18: Boolean(existing.is_under_18),
      takes_glucose_lowering_meds: Boolean(existing.takes_glucose_lowering_meds),
      has_food_allergies_or_celiac: Boolean(existing.has_food_allergies_or_celiac),
    });
  }, [existing]);

  const anyFlagged = Object.values(form).some(Boolean);

  const items: Array<{ key: keyof typeof form; label: string }> = [
    { key: 'has_kidney_disease', label: 'Kidney disease' },
    { key: 'takes_potassium_affecting_meds', label: 'Potassium-affecting medications (e.g., ACEi, ARB, K+-sparing diuretics)' },
    { key: 'is_pregnant', label: 'Pregnancy' },
    { key: 'is_under_18', label: 'Age under 18' },
    { key: 'takes_glucose_lowering_meds', label: 'Insulin or glucose-lowering medications' },
    { key: 'has_food_allergies_or_celiac', label: 'Food allergies including celiac disease' },
  ];

  const save = async () => {
    setErrorMsg(null);
    setStatus('saving');
    try {
      await saveSafetyScreen(form);
      await onSaved();
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save safety screen.');
      setStatus('error');
    }
  };

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={ShieldAlert} title="Clinical Safety Screen" />
      <p className="text-xs text-foreground/60 mb-4">
        If any of these apply, automated meal plan generation is blocked and you should consult a clinician.
      </p>
      {!existing && (
        <p className="mb-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          Safety screen not yet saved. Please review and save below before generating a meal plan.
        </p>
      )}
      {anyFlagged && (
        <p className="mb-4 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          One or more safety flags are active. Automated meal plan generation is paused — please consult a clinician.
        </p>
      )}
      {errorMsg && (
        <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{errorMsg}</p>
      )}
      <div className="space-y-2">
        {items.map((item) => (
          <label key={item.key} className="flex items-start gap-3 p-3 rounded-xl border border-border bg-muted/30 cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={form[item.key]}
              onChange={(e) => setForm((prev) => ({ ...prev, [item.key]: e.target.checked }))}
              className="mt-0.5 h-4 w-4 shrink-0"
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <SaveButton status={status} onSave={() => { void save(); }} label="Save safety screen" />
      </div>
    </section>
  );
}

function PreferencesSection({ profile, onSaved }: { profile: HydratedProfile | null; onSaved: () => Promise<void> }) {
  const normLC = (v: unknown, fb = '') => String(v ?? fb).toLowerCase().trim();
  const [dietStyle, setDietStyle] = useState(normLC(profile?.diet_style, 'veg'));
  const [cuisine, setCuisine] = useState(normLC(profile?.cuisine, 'indian'));
  const [mealFrequency, setMealFrequency] = useState(String(profile?.meal_frequency ?? '3'));
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDietStyle(normLC(profile.diet_style, 'veg'));
    setCuisine(normLC(profile.cuisine, 'indian'));
    setMealFrequency(String(profile.meal_frequency ?? '3'));
  }, [profile]);

  const save = async () => {
    setErrorMsg(null);
    setStatus('saving');
    try {
      await submitOnboardingPreferences({
        diet_style: dietStyle,
        cuisine,
        meal_frequency: parseInt(mealFrequency, 10),
      });
      await onSaved();
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save preferences.');
      setStatus('error');
    }
  };

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={Utensils} title="Dietary Preferences" />
      {errorMsg && (
        <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{errorMsg}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <FieldLabel>Diet style</FieldLabel>
          <SelectInput value={dietStyle} onChange={setDietStyle} options={[
            { value: 'veg', label: 'Vegetarian' },
            { value: 'vegan', label: 'Vegan' },
            { value: 'non-veg', label: 'Non-vegetarian' },
          ]} />
        </div>
        <div>
          <FieldLabel>Cuisine preference</FieldLabel>
          <SelectInput value={cuisine} onChange={setCuisine} options={[
            { value: 'indian', label: 'Indian' },
            { value: 'global', label: 'Global' },
          ]} />
        </div>
        <div>
          <FieldLabel>Meals per day</FieldLabel>
          <SelectInput value={mealFrequency} onChange={setMealFrequency} options={[
            { value: '2', label: '2 meals' },
            { value: '3', label: '3 meals' },
            { value: '4', label: '4 meals' },
            { value: '5', label: '5 meals' },
            { value: '6', label: '6 meals' },
          ]} />
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <SaveButton status={status} onSave={() => { void save(); }} />
      </div>
    </section>
  );
}

function ConditionsSection({ profile, onSaved }: { profile: HydratedProfile | null; onSaved: () => Promise<void> }) {
  const [conditions, setConditions] = useState<Condition[]>([]);
  const [allConditions, setAllConditions] = useState<SupportedCondition[]>([]);
  const [showPicker, setShowPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(false);

  useEffect(() => {
    if (!profile?.conditions) return;
    setConditions(
      profile.conditions.map((c) => ({
        name: c.name,
        severity: c.severity ?? 'moderate',
      }))
    );
  }, [profile]);

  useEffect(() => {
    if (!showPicker || allConditions.length > 0) return;
    setLoadingList(true);
    setErrorMsg(null);
    getSupportedConditions()
      .then((list) => setAllConditions(list))
      .catch((err: unknown) => {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load supported conditions.');
      })
      .finally(() => setLoadingList(false));
  }, [showPicker, allConditions.length]);

  const handleRemove = (name: string) =>
    setConditions((prev) => prev.filter((c) => c.name !== name));

  const handleAdd = (name: string) => {
    if (conditions.find((c) => c.name === name)) return;
    setConditions((prev) => [...prev, { name, severity: 'moderate' }]);
    setShowPicker(false);
    setSearchQuery('');
  };

  const handleSeverity = (name: string, severity: 'mild' | 'moderate' | 'severe') =>
    setConditions((prev) => prev.map((c) => (c.name === name ? { ...c, severity } : c)));

  const save = async () => {
    setErrorMsg(null);
    setStatus('saving');
    try {
      await submitOnboardingConditions({ conditions });
      await onSaved();
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save conditions.');
      setStatus('error');
    }
  };

  const filtered = allConditions.filter(
    (c) => !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const grouped: Record<string, string[]> = {};
  filtered.forEach((c) => {
    if (!grouped[c.category]) grouped[c.category] = [];
    grouped[c.category].push(c.name);
  });

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={Activity} title="Supported Medical Conditions" />
      <p className="text-xs text-foreground/60 mb-4">
        Only conditions with published guideline citations are enabled (Type 2 Diabetes and Hypertension).
      </p>
      {errorMsg && (
        <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{errorMsg}</p>
      )}
      <div className="space-y-2 mb-5">
        {conditions.length === 0 ? (
          <p className="text-foreground/50 text-center py-6 text-sm">No conditions added yet</p>
        ) : (
          conditions.map((cond) => (
            <div key={cond.name} className="flex items-center justify-between p-3.5 bg-muted/40 rounded-xl border border-border">
              <div>
                <p className="font-semibold text-foreground text-sm">{cond.name}</p>
                <div className="flex gap-1.5 mt-2">
                  {(['mild', 'moderate', 'severe'] as const).map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => handleSeverity(cond.name, s)}
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold capitalize transition-all
                        ${cond.severity === s ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-muted text-foreground/50 hover:text-foreground'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${cond.name}`}
                onClick={() => handleRemove(cond.name)}
                className="p-2 rounded-lg hover:bg-red-50 hover:text-red-600 text-foreground/40 transition-colors ml-3"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-muted hover:bg-muted/70 text-foreground rounded-xl text-sm font-semibold transition-all"
        >
          <Plus className="w-4 h-4" />
          Add condition
        </button>
        <SaveButton status={status} onSave={() => { void save(); }} />
      </div>

      {showPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
          onClick={(e) => { if (e.target === e.currentTarget) setShowPicker(false); }}
        >
          <div className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl max-h-[75vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-bold text-foreground">Add a supported condition</h3>
              <button type="button" onClick={() => setShowPicker(false)} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                <X className="w-4 h-4 text-foreground/50" />
              </button>
            </div>
            <div className="p-3 border-b border-border">
              <input
                type="text"
                placeholder="Search conditions…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full px-3 py-2 bg-muted rounded-xl text-sm border-0 outline-none focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-foreground/40"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {loadingList ? (
                <p className="text-center text-sm text-foreground/50 py-6">Loading…</p>
              ) : Object.entries(grouped).length === 0 ? (
                <p className="text-center text-sm text-foreground/40 py-8">No results for &quot;{searchQuery}&quot;</p>
              ) : (
                Object.entries(grouped).map(([category, names]) => (
                  <div key={category}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 px-1">
                      {category}
                    </p>
                    <div className="space-y-1">
                      {names.map((name) => {
                        const added = conditions.some((c) => c.name === name);
                        return (
                          <button
                            type="button"
                            key={name}
                            onClick={() => !added && handleAdd(name)}
                            disabled={added}
                            className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all
                              ${added ? 'text-foreground/30 cursor-default' : 'text-foreground hover:bg-primary/10 hover:text-primary'}`}
                          >
                            {name}
                            {added && <span className="ml-2 text-[10px] text-foreground/30">(added)</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function AccountSection({ email }: { email: string }) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const logout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={User} title="Account" />
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-muted/40 rounded-xl">
          <div>
            <p className="text-xs text-foreground/50 font-medium uppercase tracking-wide mb-0.5">Email address</p>
            <p className="text-sm font-semibold text-foreground">{email || '—'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => { void logout(); }}
          disabled={loggingOut}
          className="flex items-center gap-2 px-4 py-2.5 border border-red-200 text-red-600 rounded-xl text-sm font-semibold hover:bg-red-50 transition-all disabled:opacity-50"
        >
          {loggingOut ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
          {loggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { profile, loading, refetchProfile } = useUser();

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background flex font-sans text-foreground">
        <Sidebar activePage="settings" />

        <main className="flex-1 md:ml-[220px] p-4 sm:p-6 lg:p-10">
          <div className="max-w-2xl mx-auto space-y-6">
            <header>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Settings</h1>
              <p className="text-sm text-foreground/50 mt-0.5">
                Manage your profile, clinical safety screen, diet preferences, and supported health conditions
              </p>
            </header>

            {loading ? (
              <div className="space-y-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-48 bg-muted rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                <ProfileSection profile={profile} onSaved={refetchProfile} />
                <SafetyScreenSection profile={profile} onSaved={refetchProfile} />
                <PreferencesSection profile={profile} onSaved={refetchProfile} />
                <ConditionsSection profile={profile} onSaved={refetchProfile} />
                <AccountSection email={profile?.email ?? ''} />
              </>
            )}
          </div>
        </main>
      </div>
    </AuthGuard>
  );
}