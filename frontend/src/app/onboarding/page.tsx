'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  saveProfile,
  savePreferences,
  saveConditions,
  completeOnboard,
  generateMealPlanFromOnboarding as generateMealPlan,
} from '@/services/api';

const TOTAL_STEPS = 7;

// Condition names match exactly with seed_conditions.sql
const CONDITION_MAP = {
  'Metabolic Disorders': ['Type 2 Diabetes', 'Prediabetes', 'Metabolic Syndrome', 'High Uric Acid (Gout)', 'Obesity'],
  'Cardiovascular': ['Hypertension', 'High Cholesterol', 'Heart Disease', 'Stroke Risk'],
  'Digestive Health': ['IBS', 'GERD', 'Celiac Disease', 'Lactose Intolerance'],
  'Kidney & Liver': ['Chronic Kidney Disease', 'Fatty Liver', 'Kidney Stones'],
  'Hormonal Health': ['PCOS', 'Hypothyroidism', 'Hyperthyroidism', 'Hormonal Imbalance'],
  'Nutrient Deficiencies': ['Iron Deficiency', 'Vitamin D Deficiency', 'Calcium Deficiency', 'Vitamin B12 Deficiency'],
};

const STEPS_META = [
  { title: 'Define Your Identity', pct: 14, panelTitle: 'Establishing Your Baseline', panelDesc: 'Your identity anchors the entire nutritional model. Every recommendation traces back to who you are.', img: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80', note: 'Your name and demographic data are used exclusively to personalise your BMR calculation and clinical recommendations.' },
  { title: 'Physiological Profile', pct: 28, panelTitle: 'Defining Your Metabolism', panelDesc: 'Precise biometric data lets us compute your basal metabolic rate and apply condition-appropriate caloric targets.', img: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=600&q=80', note: 'Height and weight are processed through the Mifflin-St Jeor equation to derive your personalised daily energy expenditure.' },
  { title: 'Set Your Objective', pct: 42, panelTitle: 'Calibrating Your Trajectory', panelDesc: 'Your primary health goal determines the caloric strategy — deficit, surplus, or maintenance — applied to your plan.', img: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600&q=80', note: 'Goal selection adjusts your TDEE by ±10–25%. Medical conditions may further constrain these targets for clinical safety.' },
  { title: 'Clinical Conditions', pct: 57, panelTitle: 'Mapping Your Clinical Profile', panelDesc: 'Each condition you select activates a dedicated rule engine that enforces safe dietary boundaries for your safety.', img: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=600&q=80', note: 'Condition rules are sourced from clinical nutrition guidelines. Multiple conditions merge using strictest-constraint logic.' },
  { title: 'Lifestyle & Activity', pct: 71, panelTitle: 'Clinical Precision', panelDesc: 'Adjusting your nutritional plan based on your metabolic output and daily constraints.', img: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&q=80', note: 'By providing this information, Mealithic algorithms calibrate your caloric window to prevent muscle atrophy and maintain blood glucose stability.' },
  { title: 'Nutritional Preferences', pct: 85, panelTitle: 'Personalising Your Palate', panelDesc: 'Diet style and cuisine preferences shape which foods are selected from our clinical database for your daily meals.', img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80', note: 'Allergy data is used as a hard exclusion filter. Allergen cross-contamination warnings are applied at the food level.' },
  { title: 'Confirm & Generate', pct: 100, panelTitle: 'Profile Synthesis Complete', panelDesc: 'Review your complete clinical profile before we synthesise it into your personalised 7-day nutritional blueprint.', img: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=600&q=80', note: 'Plan generation runs your profile through the rule engine, ML scoring model, and Gemini AI recipe generator. This takes approximately 30 seconds.' },
];

interface OnboardingState {
  fullName: string;
  age: string;
  gender: string;
  height: string;
  weight: string;
  goal: string;
  selectedConditions: string[];
  severities: Record<string, string>;
  activityLevel: string;
  dietStyle: string;
  cuisine: string;
  mealFrequency: number;
  allergies: string[];
  _activeCat: keyof typeof CONDITION_MAP;
}

export default function MealithicOnboarding() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  
  const [state, setState] = useState<OnboardingState>({
    fullName: '', age: '', gender: 'Male',
    height: '', weight: '', goal: '',
    selectedConditions: [], severities: {},
    activityLevel: 'Moderate', dietStyle: 'No restriction',
    cuisine: 'Indian', mealFrequency: 3, allergies: [],
    _activeCat: 'Metabolic Disorders'
  });

  const updateState = <K extends keyof OnboardingState>(key: K, value: OnboardingState[K]) => 
    setState(prev => ({ ...prev, [key]: value }));

  const toggleCond = (c: string) => {
    setState(prev => {
      const isSelected = prev.selectedConditions.includes(c);
      const newConditions = isSelected 
        ? prev.selectedConditions.filter(x => x !== c)
        : [...prev.selectedConditions, c];
      
      const newSeverities = { ...prev.severities };
      if (isSelected) delete newSeverities[c];
      else newSeverities[c] = 'moderate';

      return { ...prev, selectedConditions: newConditions, severities: newSeverities };
    });
  };

  const toggleAllergy = (a: string) => {
    setState(prev => ({
      ...prev,
      allergies: prev.allergies.includes(a) 
        ? prev.allergies.filter(x => x !== a) 
        : [...prev.allergies, a]
    }));
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError("");

    try {
      // Step 1: Save profile
      await saveProfile({
        full_name: state.fullName,
        age: state.age,
        gender: state.gender,
        height_cm: state.height,
        weight_kg: state.weight,
        activity_level: state.activityLevel,
        goal: state.goal,
      });

      // Step 2: Save preferences
      await savePreferences({
        diet_style: state.dietStyle,
        cuisine: state.cuisine,
        meal_frequency: state.mealFrequency,
      });

      // Step 3: Save conditions (with severity data)
      const conditionsPayload = state.selectedConditions.map((c) => ({ 
        name: c, 
        severity: state.severities[c] || "moderate" 
      }));
      await saveConditions({ conditions: conditionsPayload });

      // Step 4: Mark onboarding complete
      await completeOnboard();

      // Step 5: Generate first meal plan before routing
      await generateMealPlan();

      // Step 6: Navigate to dashboard
      router.push("/dashboard");
      
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || "Something went wrong. Please try again.";
      setError(msg);
      setIsGenerating(false);
    }
  };

  const meta = STEPS_META[step - 1];
  
  const bmi = (state.height && state.weight) ? (parseFloat(state.weight) / Math.pow(parseFloat(state.height) / 100, 2)).toFixed(1) : null;
  const bmiNum = bmi ? parseFloat(bmi) : null;
  const bmiCat = bmiNum ? (bmiNum < 18.5 ? { l: 'Underweight', c: '#3b82f6' } : bmiNum < 25 ? { l: 'Normal Weight', c: '#22c55e' } : bmiNum < 30 ? { l: 'Overweight', c: '#f59e0b' } : { l: 'Obese', c: '#ef4444' }) : null;

  return (
    <div className="min-h-screen flex flex-col bg-primary font-['Inter',sans-serif] text-primary">
      {/* Include Fonts & Icons */}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&family=Inter:wght@400;500;600&display=swap');
        @import url('https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap');
        .font-headline { font-family: 'Manrope', sans-serif; }
        .material-symbols-outlined { font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; }
        .mat-fill { font-variation-settings: 'FILL' 1; }
        .cond-scroll::-webkit-scrollbar { width: 4px; }
        .cond-scroll::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
        .cond-scroll::-webkit-scrollbar-thumb { background: #0d9488; border-radius: 4px; }
      `}} />

      {/* HEADER */}
      <header className="bg-primary text-white flex justify-between items-center px-7 py-3.5 sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[26px]">restaurant</span>
          <span className="font-headline text-lg font-extrabold tracking-tight">Mealithic</span>
        </div>
        <div className="flex items-center gap-5">
          <span className="text-[13px] opacity-80 cursor-pointer hover:opacity-100 transition-opacity">Explore</span>
          <span className="text-[13px] opacity-80 cursor-pointer hover:opacity-100 transition-opacity">Support</span>
          <span className="material-symbols-outlined cursor-pointer text-[28px]">account_circle</span>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 bg-linear-to-br from-[#1a5c46] to-[#001710] flex items-start justify-center px-4 py-8 md:p-10">
        <div className="w-full max-w-230">
          
          {/* Progress Section */}
          <div className="mb-7">
            <div className="flex justify-between items-end mb-3">
              <div>
                <p className="text-[11px] font-bold tracking-widest uppercase text-primary/70 mb-1">
                  Step {step} of {TOTAL_STEPS}
                </p>
                <h2 className="font-headline text-[24px] md:text-[28px] font-extrabold text-white tracking-tight">{meta.title}</h2>
              </div>
              <span className="font-headline text-2xl font-extrabold text-primary">{meta.pct}%</span>
            </div>
            <div className="flex gap-1.5 h-1.5 rounded-full overflow-hidden">
              {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                <div key={i} className={`flex-1 transition-all duration-400 rounded-full ${i + 1 < step ? 'bg-primary' : i + 1 === step ? 'bg-primary' : 'bg-muted'}`} />
              ))}
            </div>
          </div>

          {/* API Error Alert */}
          {error && (
            <div className="bg-destructive/10 border border-red-500/30 text-red-400 px-4 py-3.5 rounded-2xl mb-6 flex items-center gap-3 text-sm shadow-lg animate-[fadeSlide_0.3s_ease]">
               <span className="material-symbols-outlined text-[20px] shrink-0">error</span>
              <p className="font-medium leading-tight">{error}</p>
            </div>
          )}

          {/* Main Card */}
          <div className="bg-transparent rounded-[24px] md:rounded-[28px] overflow-hidden shadow-[0_40px_80px_rgba(0,0,0,0.3)] border border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] min-h-130">
              
              {/* LEFT PANEL */}
              <div className="relative overflow-hidden bg-primary hidden md:block">
                <img src={meta.img} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50" />
                 <div className="absolute inset-0 bg-linear-to-t from-[#001710]/95 via-[#001710]/60 to-[#001710]/30" />
                <div className="relative z-10 flex flex-col justify-end h-full p-8">
                  <div className="w-9 h-0.75 bg-primary rounded-full mb-3.5" />
                  <h3 className="font-headline text-[20px] font-extrabold text-white mb-2 leading-tight">{meta.panelTitle}</h3>
                  <p className="text-[13px] text-primary/75 leading-relaxed">{meta.panelDesc}</p>
                </div>
              </div>

              {/* RIGHT PANEL */}
              <div className="p-6 md:p-10 flex flex-col justify-between bg-card text-foreground">
                <div className="animate-[fadeSlide_0.3s_ease]">
                  
                  {/* STEP 1: IDENTITY */}
                  {step === 1 && (
                    <div className="space-y-6">
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Legal Name</span>
                        <input className="w-full bg-transparent border-[1.5px] border-border rounded-xl p-3 text-sm text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-teal-600/10 transition-all" placeholder="e.g. Arjun Sharma" value={state.fullName} onChange={e => updateState('fullName', e.target.value)} />
                        <p className="text-[11px] text-foreground-muted mt-1.5">Used to personalise your dashboard and clinical report headers.</p>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Biological Age</span>
                        <input type="number" min="12" max="100" className="w-full bg-transparent border-[1.5px] border-border rounded-xl p-3 text-[15px] font-headline font-bold text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-teal-600/10 transition-all" placeholder="28" value={state.age} onChange={e => updateState('age', e.target.value)} />
                        <p className="text-[11px] text-foreground-muted mt-1.5">Age is the primary variable in your Mifflin-St Jeor BMR calculation.</p>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Biological Sex</span>
                        <div className="grid grid-cols-3 gap-2">
                          {['Male', 'Female', 'Other'].map(g => (
                            <div key={g} onClick={() => updateState('gender', g)} className={`flex items-center p-3 cursor-pointer rounded-xl transition-all gap-2 border-[1.5px] ${state.gender === g ? 'bg-background border-[#2fbf8c]' : 'bg-transparent border-transparent hover:bg-background'}`}>
                              <span className={`material-symbols-outlined text-[20px] ${state.gender === g ? 'mat-fill text-primary' : 'text-foreground-muted'}`}>
                                {g === 'Male' ? 'man' : g === 'Female' ? 'woman' : 'person'}
                              </span>
                              <p className="font-headline font-bold text-[13px] flex-1">{g}</p>
                               <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${state.gender === g ? 'bg-primary border-[#2fbf8c]' : 'border-border'}`}>
                                {state.gender === g && <div className="w-2 h-2 bg-card rounded-full" />}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: METRICS */}
                  {step === 2 && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Height</span>
                          <div className="relative">
                            <input type="number" min="100" max="250" className="w-full text-center bg-transparent border-[1.5px] border-border rounded-xl p-3 text-[15px] font-headline font-bold text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-teal-600/10 transition-all" placeholder="175" value={state.height} onChange={e => updateState('height', e.target.value)} />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-foreground-muted font-semibold">cm</span>
                          </div>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Weight</span>
                          <div className="relative">
                            <input type="number" min="30" max="250" className="w-full text-center bg-transparent border-[1.5px] border-border rounded-xl p-3 text-[15px] font-headline font-bold text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-teal-600/10 transition-all" placeholder="70" value={state.weight} onChange={e => updateState('weight', e.target.value)} />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-foreground-muted font-semibold">kg</span>
                          </div>
                        </div>
                      </div>
                      
                      {bmi ? (
                        <div className="bg-transparent border-[1.5px] border-border rounded-xl p-4 flex justify-between items-center">
                          <div>
                            <p className="text-[11px] font-bold tracking-widest uppercase text-foreground-muted mb-0.5">Computed BMI</p>
                            <p className="font-headline text-[26px] font-extrabold text-foreground">{bmi}</p>
                          </div>
                           <span className="px-3 py-1 rounded-full text-[11px] font-bold border" style={{ backgroundColor: bmiCat ? `${bmiCat.c}20` : undefined, color: bmiCat?.c, borderColor: bmiCat ? `${bmiCat.c}40` : undefined }}>
                            {bmiCat?.l}
                          </span>
                        </div>
                      ) : (
                        <div className="bg-transparent rounded-xl p-4 text-center">
                          <p className="text-xs text-foreground-muted">Enter height and weight to compute your BMI</p>
                        </div>
                      )}
                      <p className="text-[11px] text-foreground-muted leading-relaxed">BMI is used alongside your conditions to validate caloric targets. The Mifflin-St Jeor equation requires both metrics to derive your precise basal metabolic rate.</p>
                    </div>
                  )}

                  {/* STEP 3: OBJECTIVE */}
                  {step === 3 && (
                    <div>
                      <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Primary Nutritional Objective</span>
                      <div className="flex flex-col gap-2">
                        {[
                          { id: 'Lose Weight', icon: 'trending_down', desc: 'Caloric deficit targeting 0.5–1 kg/week reduction', adj: '-25% TDEE' },
                          { id: 'Gain Muscle', icon: 'fitness_center', desc: 'Caloric surplus supporting anabolic muscle synthesis', adj: '+10% TDEE' },
                          { id: 'Maintain Weight', icon: 'balance', desc: 'Energy-neutral maintenance of current body composition', adj: 'TDEE' },
                          { id: 'Improve Health', icon: 'favorite', desc: 'Condition-focused diet optimisation without weight change', adj: 'TDEE' },
                          { id: 'Manage Condition', icon: 'medical_services', desc: 'Clinical-first approach — conditions drive all constraints', adj: 'Clinical' },
                        ].map(g => (
                           <div key={g.id} onClick={() => updateState('goal', g.id)} className={`flex items-center gap-3.5 p-3.5 rounded-xl cursor-pointer border-2 transition-all ${state.goal === g.id ? 'bg-background border-primary' : 'bg-transparent border-transparent hover:bg-background hover:border-primary/30'}`}>
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${state.goal === g.id ? 'bg-primary' : 'bg-muted'}`}>
                              <span className={`material-symbols-outlined mat-fill text-[20px] ${state.goal === g.id ? 'text-white' : 'text-foreground-muted'}`}>{g.icon}</span>
                            </div>
                            <div className="flex-1">
                              <p className="font-headline text-[14px] font-bold text-foreground">{g.id}</p>
                              <p className="text-xs text-foreground-muted mt-0.5">{g.desc}</p>
                            </div>
                            <span className={`hidden sm:inline-block text-[11px] font-bold px-2 py-1 rounded-md whitespace-nowrap ${state.goal === g.id ? 'bg-background text-primary' : 'bg-muted text-foreground-muted'}`}>{g.adj}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-foreground-muted mt-3 leading-relaxed">Your goal modifies your TDEE to produce your daily caloric target. Medical conditions may further restrict this value for clinical safety.</p>
                    </div>
                  )}

                  {/* STEP 4: CONDITIONS */}
                  {step === 4 && (
                    <div>
                      <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Medical Condition Registry</span>
                      <div className="flex flex-wrap gap-1.5 mb-3.5">
                        {Object.keys(CONDITION_MAP).map(c => (
                          <span key={c} onClick={() => updateState('_activeCat', c as keyof typeof CONDITION_MAP)} className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer border-[1.5px] whitespace-nowrap transition-all ${state._activeCat === c ? 'bg-primary border-primary text-white' : 'bg-card border-border text-foreground-muted hover:border-primary/50'}`}>
                            {c}
                          </span>
                        ))}
                      </div>
                      <div className="max-h-70 overflow-y-auto pr-1 cond-scroll flex flex-col gap-1.5">
                        {(CONDITION_MAP[state._activeCat] || []).map(cond => (
                          <div key={cond} onClick={() => toggleCond(cond)} className={`p-3 rounded-xl flex justify-between items-start cursor-pointer border-[1.5px] transition-all ${state.selectedConditions.includes(cond) ? 'bg-background border-primary' : 'bg-transparent border-transparent hover:bg-background hover:border-[#2da084]/30'}`}>
                            <p className="font-headline text-[13px] font-bold text-foreground pt-0.5">{cond}</p>
                            <div className="flex items-center gap-2">
                              {state.selectedConditions.includes(cond) && (
                                <select className="text-[11px] px-2 py-1 rounded-md border border-border bg-card text-primary font-semibold cursor-pointer outline-none" onClick={e => e.stopPropagation()} onChange={e => setState(p => ({...p, severities: {...p.severities, [cond]: e.target.value}}))} value={state.severities[cond] || 'moderate'}>
                                  {['mild', 'moderate', 'severe'].map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                                </select>
                              )}
                               <div className={`w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center shrink-0 transition-all ${state.selectedConditions.includes(cond) ? 'bg-primary border-primary' : 'border-border'}`}>
                                {state.selectedConditions.includes(cond) && <span className="text-white text-xs font-bold leading-none">✓</span>}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      {state.selectedConditions.length > 0 ? (
                        <div className="mt-3 p-2.5 bg-background rounded-lg border-l-4 border-primary">
                          <p className="text-xs font-semibold text-primary mb-1">{state.selectedConditions.length} condition{state.selectedConditions.length > 1 ? 's' : ''} registered</p>
                          <p className="text-[11px] text-primary">{state.selectedConditions.join(' · ')}</p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-foreground-muted mt-3 leading-relaxed">No conditions? Skip this step. Your plan will be built on goals and lifestyle only.</p>
                      )}
                    </div>
                  )}

                  {/* STEP 5: LIFESTYLE */}
                  {step === 5 && (
                    <div>
                      <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-3">Metabolic Activity Level</span>
                      <div className="flex flex-col gap-2">
                        {[
                          { id: 'Sedentary', sub: 'Minimal exercise, office-based work', mult: '×1.2' },
                          { id: 'Light', sub: '1–3 light sessions per week', mult: '×1.375' },
                          { id: 'Moderate', sub: '3–5 sessions of elevated heart rate weekly', mult: '×1.55' },
                          { id: 'Active', sub: 'Daily intensive training or manual labour', mult: '×1.725' },
                        ].map(a => (
                          <div key={a.id} onClick={() => updateState('activityLevel', a.id)} className={`flex items-center p-3.5 rounded-xl cursor-pointer transition-all border-[1.5px] ${state.activityLevel === a.id ? 'bg-background border-primary' : 'bg-transparent border-transparent hover:bg-background'}`}>
                            <div className="flex-1">
                              <p className="font-headline text-[14px] font-bold text-foreground">{a.id}</p>
                              <p className="text-xs text-foreground-muted mt-0.5">{a.sub}</p>
                            </div>
                            <span className={`hidden sm:inline-block text-[11px] font-bold px-2 py-1 rounded-md mr-3 ${state.activityLevel === a.id ? 'bg-background text-primary' : 'bg-muted text-foreground-muted'}`}>{a.mult}</span>
                             <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${state.activityLevel === a.id ? 'bg-primary border-[#2fbf8c]' : 'border-border'}`}>
                              {state.activityLevel === a.id && <div className="w-2 h-2 bg-card rounded-full" />}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* STEP 6: PREFERENCES */}
                  {step === 6 && (
                    <div className="space-y-5">
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-2.5">Dietary Protocol</span>
                        <div className="flex flex-wrap gap-2">
                          {['No restriction', 'Vegetarian', 'Vegan', 'Eggetarian', 'Pescatarian'].map(d => (
                            <span key={d} onClick={() => updateState('dietStyle', d)} className={`px-3.5 py-2 rounded-full text-[13px] font-medium cursor-pointer border-[1.5px] transition-all flex items-center gap-1.5 ${state.dietStyle === d ? 'bg-primary border-primary text-white' : 'bg-card border-border text-foreground-muted hover:border-[#2fbf8c] hover:text-primary'}`}>
                              {state.dietStyle === d && <span className="material-symbols-outlined text-[14px]">check</span>} {d}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-2.5">Cuisine Preference</span>
                        <div className="flex flex-wrap gap-2">
                          {['Indian', 'Global', 'Mediterranean', 'Asian', 'Western'].map(c => (
                            <span key={c} onClick={() => updateState('cuisine', c)} className={`px-3.5 py-2 rounded-full text-[13px] font-medium cursor-pointer border-[1.5px] transition-all flex items-center gap-1.5 ${state.cuisine === c ? 'bg-primary border-primary text-white' : 'bg-card border-border text-foreground-muted hover:border-[#2fbf8c] hover:text-primary'}`}>
                              {state.cuisine === c && <span className="material-symbols-outlined text-[14px]">check</span>} {c}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-2.5">Daily Meal Frequency</span>
                        <div className="flex gap-2">
                          {[2, 3, 4, 5, 6].map(f => (
                            <div key={f} onClick={() => updateState('mealFrequency', f)} className={`flex-1 flex flex-col items-center justify-center py-2 sm:py-3 rounded-xl cursor-pointer border-[1.5px] transition-all ${state.mealFrequency === f ? 'bg-background border-primary' : 'bg-transparent border-transparent hover:bg-background'}`}>
                              <p className={`font-headline text-[18px] sm:text-[22px] font-extrabold ${state.mealFrequency === f ? 'text-primary' : 'text-foreground'}`}>{f}</p>
                              <p className="text-[10px] sm:text-[11px] text-foreground-muted">meals</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold tracking-widest uppercase text-foreground-muted mb-2.5">Allergen Exclusions</span>
                        <div className="flex flex-wrap gap-2">
                          {['Nuts', 'Dairy', 'Gluten', 'Soy', 'Eggs', 'Shellfish', 'Peanuts'].map(a => (
                            <span key={a} onClick={() => toggleAllergy(a)} className={`px-3.5 py-2 rounded-full text-[13px] font-medium cursor-pointer border-[1.5px] transition-all flex items-center gap-1.5 ${state.allergies.includes(a) ? 'bg-card border-red-300 text-red-700' : 'bg-card border-border text-foreground-muted hover:border-red-300 hover:text-red-700'}`}>
                              {state.allergies.includes(a) && <span className="material-symbols-outlined text-[14px]">block</span>} {a}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 7: REVIEW */}
                  {step === 7 && (
                    <div className="flex flex-col gap-3">
                      <div className="bg-transparent rounded-xl overflow-hidden border-[1.5px] border-border">
                        <div className="bg-muted px-4 py-3 flex justify-between items-center">
                          <div className="flex items-center gap-2 text-primary">
                            <span className="material-symbols-outlined mat-fill text-[18px]">person</span>
                            <span className="font-headline text-[13px] font-bold text-foreground">Identity & Biometrics</span>
                          </div>
                          <span onClick={() => setStep(1)} className="text-xs font-semibold text-primary cursor-pointer hover:underline">Edit</span>
                        </div>
                        <div className="p-4 space-y-2 text-[13px]">
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Name</span><span className="font-semibold text-foreground">{state.fullName || '—'}</span></div>
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Age / Sex</span><span className="font-semibold text-foreground">{state.age || '—'} / {state.gender}</span></div>
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Height / Weight</span><span className="font-semibold text-foreground">{state.height || '—'}cm / {state.weight || '—'}kg</span></div>
                          <div className="flex justify-between"><span className="text-foreground-muted">Goal</span><span className="font-semibold text-foreground">{state.goal || '—'}</span></div>
                        </div>
                      </div>
                      
                      <div className="bg-transparent rounded-xl overflow-hidden border-[1.5px] border-border">
                        <div className="bg-muted px-4 py-3 flex justify-between items-center">
                          <div className="flex items-center gap-2 text-primary">
                            <span className="material-symbols-outlined mat-fill text-[18px]">medical_services</span>
                            <span className="font-headline text-[13px] font-bold text-foreground">Clinical Profile</span>
                          </div>
                          <span onClick={() => setStep(4)} className="text-xs font-semibold text-primary cursor-pointer hover:underline">Edit</span>
                        </div>
                        <div className="p-4 space-y-2 text-[13px]">
                          {state.selectedConditions.length > 0 ? state.selectedConditions.map(c => (
                            <div key={c} className="flex justify-between border-b border-border pb-2 last:border-0 last:pb-0">
                              <span className="text-foreground-muted">{c}</span>
                              <span className="font-semibold text-primary capitalize">{state.severities[c] || 'moderate'}</span>
                            </div>
                          )) : <p className="text-foreground-muted">No conditions registered.</p>}
                        </div>
                      </div>

                      <div className="bg-transparent rounded-xl overflow-hidden border-[1.5px] border-border">
                        <div className="bg-muted px-4 py-3 flex justify-between items-center">
                          <div className="flex items-center gap-2 text-primary">
                            <span className="material-symbols-outlined mat-fill text-[18px]">eco</span>
                            <span className="font-headline text-[13px] font-bold text-foreground">Lifestyle & Diet</span>
                          </div>
                          <span onClick={() => setStep(5)} className="text-xs font-semibold text-primary cursor-pointer hover:underline">Edit</span>
                        </div>
                        <div className="p-4 space-y-2 text-[13px]">
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Activity</span><span className="font-semibold text-foreground">{state.activityLevel}</span></div>
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Diet Style</span><span className="font-semibold text-foreground">{state.dietStyle}</span></div>
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Cuisine</span><span className="font-semibold text-foreground">{state.cuisine}</span></div>
                          <div className="flex justify-between border-b border-border pb-2"><span className="text-foreground-muted">Meals / Day</span><span className="font-semibold text-foreground">{state.mealFrequency}</span></div>
                          <div className="flex justify-between"><span className="text-foreground-muted">Allergies</span><span className="font-semibold text-foreground">{state.allergies.join(', ') || 'None'}</span></div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* NAVIGATION */}
                <div className="flex justify-between items-center pt-7 mt-7 border-t border-border">
                  {step > 1 ? (
                    <button onClick={() => setStep(step - 1)} className="flex items-center gap-1.5 text-foreground-muted font-headline font-semibold px-4 py-3 rounded-xl hover:bg-transparent hover:text-foreground-muted transition-colors text-sm">
                      <span className="material-symbols-outlined text-[18px]">arrow_back</span> Back
                    </button>
                  ) : <div />}

                   {step < TOTAL_STEPS ? (
                    <button onClick={() => setStep(step + 1)} className="flex items-center gap-2 bg-linear-to-br from-[#56dda8] to-[#2fbf8c] text-primary font-headline font-bold rounded-xl py-3.5 px-6 sm:px-7 text-[14px] sm:text-[15px] hover:translate-y-px transition-transform shadow-[0_10px_20px_rgba(47,191,140,0.2)]">
                      Next Step <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                  ) : (
                    <button disabled={isGenerating} onClick={handleGenerate} className="flex items-center justify-center gap-2 bg-linear-to-br from-[#56dda8] to-[#0d9488] text-primary font-headline font-bold rounded-xl py-3.5 px-6 sm:px-7 text-[14px] sm:text-[15px] hover:translate-y-px transition-all shadow-[0_10px_20px_rgba(47,191,140,0.2)] disabled:opacity-75 disabled:cursor-wait">
                      {isGenerating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-[#003826]/30 border-t-[#003826] rounded-full animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>✦ Generate Plan <span className="material-symbols-outlined text-[18px]">auto_awesome</span></>
                      )}
                    </button>
                  )}
                </div>

              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-white/40 mt-5 max-w-125 mx-auto leading-relaxed">
            {meta.note}
          </p>

        </div>
      </main>
    </div>
  );
}