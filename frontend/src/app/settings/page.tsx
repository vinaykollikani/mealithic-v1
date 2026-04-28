'use client';

// frontend/src/app/settings/page.tsx
// Full settings page: Profile, Dietary Preferences, Medical Conditions.

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Utensils, Activity, Save, Loader2, Check, AlertCircle,
  Plus, X, LogOut, ChevronDown,
} from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import AuthGuard from '@/components/AuthGuard';
import { useUser } from '@/context/UserContext';
import api from '@/services/api';
import { supabase } from '@/lib/supabase';

// ─── TYPES ────────────────────────────────────────────────────────────────────

type SaveStatus = 'idle' | 'saving' | 'success' | 'error';

interface Condition {
  name:     string;
  severity: 'mild' | 'moderate' | 'severe';
}

// ─── SMALL HELPERS ────────────────────────────────────────────────────────────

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

function TextInput({ value, onChange, placeholder, type = 'text' }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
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
  // If the DB value isn't in the options list, show it as-is so the field
  // is never blank (user can then change it to a valid option).
  const hasMatch = options.some(o => o.value === value);
  const displayOptions = hasMatch
    ? options
    : [{ value, label: value }, ...options];

  return (
    <div className="relative">
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full appearance-none px-3 py-2.5 bg-muted rounded-xl border border-border text-sm
          text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 transition pr-8"
      >
        {displayOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground/40 pointer-events-none" />
    </div>
  );
}

function SaveButton({ status, onSave }: { status: SaveStatus; onSave: () => void }) {
  return (
    <button
      onClick={onSave}
      disabled={status === 'saving'}
      className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all
        ${status === 'success' ? 'bg-green-600 text-white'
        : status === 'error'   ? 'bg-red-600 text-white'
        : 'bg-primary text-primary-foreground hover:bg-primary/90'}`}
    >
      {status === 'saving'  && <Loader2 className="w-4 h-4 animate-spin" />}
      {status === 'success' && <Check className="w-4 h-4" />}
      {status === 'error'   && <AlertCircle className="w-4 h-4" />}
      {status === 'saving' ? 'Saving…' : status === 'success' ? 'Saved!' : status === 'error' ? 'Error' : 'Save changes'}
    </button>
  );
}

// ─── SECTION A: PROFILE ───────────────────────────────────────────────────────

function ProfileSection({ profile }: { profile: any }) {
  // Normalize values from DB (e.g. activity_level may have spaces; gender may vary)
  const norm = (v: any, fb = '') => (String(v ?? fb)).toLowerCase().trim();

  const [fullName,       setFullName]       = useState(profile?.full_name       ?? '');
  const [age,            setAge]            = useState(String(profile?.age       ?? ''));
  const [gender,         setGender]         = useState(norm(profile?.gender,          'male'));
  const [heightCm,       setHeightCm]       = useState(String(profile?.height_cm ?? ''));
  const [weightKg,       setWeightKg]       = useState(String(profile?.weight_kg ?? ''));
  const [activityLevel,  setActivityLevel]  = useState(norm(profile?.activity_level,  'moderate'));
  const [goal,           setGoal]           = useState(norm(profile?.goal,            'maintain'));
  const [status,         setStatus]         = useState<SaveStatus>('idle');

  // Sync when profile refreshed (e.g. after save or auth change)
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
    setStatus('saving');
    try {
      await api.post('/onboarding/profile', {
        full_name: fullName, age: parseInt(age), gender,
        height_cm: parseFloat(heightCm), weight_kg: parseFloat(weightKg),
        activity_level: activityLevel, goal,
      });
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={User} title="Personal Profile" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <FieldLabel>Full name</FieldLabel>
          <TextInput value={fullName} onChange={setFullName} placeholder="Your name" />
        </div>
        <div>
          <FieldLabel>Age</FieldLabel>
          <TextInput value={age} onChange={setAge} placeholder="e.g. 30" type="number" />
        </div>
        <div>
          <FieldLabel>Gender</FieldLabel>
          <SelectInput value={gender} onChange={setGender} options={[
            { value: 'male',   label: 'Male' },
            { value: 'female', label: 'Female' },
            { value: 'other',  label: 'Other' },
          ]} />
        </div>
        <div>
          <FieldLabel>Height (cm)</FieldLabel>
          <TextInput value={heightCm} onChange={setHeightCm} placeholder="e.g. 170" type="number" />
        </div>
        <div>
          <FieldLabel>Weight (kg)</FieldLabel>
          <TextInput value={weightKg} onChange={setWeightKg} placeholder="e.g. 70" type="number" />
        </div>
        <div>
          <FieldLabel>Activity level</FieldLabel>
          <SelectInput value={activityLevel} onChange={setActivityLevel} options={[
            { value: 'sedentary', label: 'Sedentary (desk job, no exercise)' },
            { value: 'light',     label: 'Light (1–3 days/week)' },
            { value: 'moderate',  label: 'Moderate (3–5 days/week)' },
            { value: 'active',    label: 'Active (6–7 days/week)' },
          ]} />
        </div>
        <div>
          <FieldLabel>Health goal</FieldLabel>
          <SelectInput value={goal} onChange={setGoal} options={[
            { value: 'weight_loss',  label: 'Lose weight' },
            { value: 'maintain',     label: 'Maintain weight' },
            { value: 'muscle_gain',  label: 'Gain muscle' },
          ]} />
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <SaveButton status={status} onSave={save} />
      </div>
    </section>
  );
}

// ─── SECTION B: DIETARY PREFERENCES ──────────────────────────────────────────

function PreferencesSection({ profile }: { profile: any }) {
  // Normalize DB values to match select option values
  // cuisine: DB may store "Indian", "indian_south" etc.
  const normLC   = (v: any, fb = '') => (String(v ?? fb)).toLowerCase().trim();
  const normCuisine = (v: any) => {
    const s = normLC(v, 'indian');
    // Alias map for legacy DB values
    const aliases: Record<string, string> = {
      'indian_south': 'south_indian',
      'indian_north': 'north_indian',
      'indian south': 'south_indian',
      'indian north': 'north_indian',
    };
    return aliases[s] ?? s; // returns 'indian', 'south_indian', 'mixed', etc.
  };

  const [dietStyle,      setDietStyle]      = useState(normLC(profile?.diet_style,     'veg'));
  const [cuisine,        setCuisine]        = useState(normCuisine(profile?.cuisine));
  const [mealFrequency,  setMealFrequency]  = useState(String(profile?.meal_frequency ?? '3'));
  const [status,         setStatus]         = useState<SaveStatus>('idle');

  useEffect(() => {
    if (!profile) return;
    setDietStyle(normLC(profile.diet_style, 'veg'));
    setCuisine(normCuisine(profile.cuisine));
    setMealFrequency(String(profile.meal_frequency ?? '3'));
  }, [profile]);

  const save = async () => {
    setStatus('saving');
    try {
      await api.post('/onboarding/preferences', {
        diet_style: dietStyle, cuisine, meal_frequency: parseInt(mealFrequency),
      });
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={Utensils} title="Dietary Preferences" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <FieldLabel>Diet style</FieldLabel>
          <SelectInput value={dietStyle} onChange={setDietStyle} options={[
            { value: 'veg',           label: 'Vegetarian' },
            { value: 'vegan',         label: 'Vegan' },
            { value: 'non-veg',       label: 'Non-vegetarian' },
            { value: 'no restriction',label: 'No restriction' },
          ]} />
        </div>
        <div>
          <FieldLabel>Cuisine preference</FieldLabel>
          <SelectInput value={cuisine} onChange={setCuisine} options={[
            { value: 'indian',         label: 'Indian' },
            { value: 'south_indian',   label: 'South Indian' },
            { value: 'north_indian',   label: 'North Indian' },
            { value: 'mediterranean',  label: 'Mediterranean' },
            { value: 'continental',    label: 'Continental' },
            { value: 'mixed',          label: 'Mixed / No preference' },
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
        <SaveButton status={status} onSave={save} />
      </div>
    </section>
  );
}

// ─── SECTION C: MEDICAL CONDITIONS ────────────────────────────────────────────

function ConditionsSection({ profile }: { profile: any }) {
  const [conditions,    setConditions]    = useState<Condition[]>([]);
  const [allConditions, setAllConditions] = useState<{ name: string; category: string }[]>([]);
  const [showPicker,    setShowPicker]    = useState(false);
  const [searchQuery,   setSearchQuery]   = useState('');
  const [status,        setStatus]        = useState<SaveStatus>('idle');

  // Load user's current conditions from profile
  useEffect(() => {
    if (!profile?.conditions) return;
    setConditions(
      profile.conditions.map((c: any) => ({
        name:     c.name,
        severity: c.severity ?? 'moderate',
      }))
    );
  }, [profile]);

  // Load all available conditions when picker opens
  useEffect(() => {
    if (!showPicker || allConditions.length > 0) return;
    api.get('/onboarding/conditions/list')
      .then(res => setAllConditions(res.data))
      .catch(() => {});
  }, [showPicker, allConditions.length]);

  const handleRemove = (name: string) =>
    setConditions(prev => prev.filter(c => c.name !== name));

  const handleAdd = (name: string) => {
    if (conditions.find(c => c.name === name)) return;
    setConditions(prev => [...prev, { name, severity: 'moderate' }]);
    setShowPicker(false);
    setSearchQuery('');
  };

  const handleSeverity = (name: string, severity: 'mild' | 'moderate' | 'severe') =>
    setConditions(prev => prev.map(c => c.name === name ? { ...c, severity } : c));

  const save = async () => {
    setStatus('saving');
    try {
      await api.post('/onboarding/conditions', { conditions });
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  const filtered = allConditions.filter(c =>
    !searchQuery || c.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const grouped: Record<string, string[]> = {};
  filtered.forEach(c => {
    if (!grouped[c.category]) grouped[c.category] = [];
    grouped[c.category].push(c.name);
  });

  return (
    <section className="bg-card rounded-2xl border border-border p-6">
      <SectionHeader icon={Activity} title="Medical Conditions" />

      <div className="space-y-2 mb-5">
        {conditions.length === 0 ? (
          <p className="text-foreground/50 text-center py-8 text-sm">
            No conditions added yet
          </p>
        ) : (
          conditions.map(cond => (
            <div key={cond.name}
              className="flex items-center justify-between p-3.5 bg-muted/40 rounded-xl border border-border">
              <div>
                <p className="font-semibold text-foreground text-sm">{cond.name}</p>
                <div className="flex gap-1.5 mt-2">
                  {(['mild', 'moderate', 'severe'] as const).map(s => (
                    <button key={s} onClick={() => handleSeverity(cond.name, s)}
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold capitalize transition-all
                        ${cond.severity === s
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-muted text-foreground/50 hover:text-foreground'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => handleRemove(cond.name)}
                className="p-2 rounded-lg hover:bg-red-50 hover:text-red-600 text-foreground/40 transition-colors ml-3">
                <X className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="flex items-center gap-3">
        <button onClick={() => setShowPicker(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-muted hover:bg-muted/70
            text-foreground rounded-xl text-sm font-semibold transition-all">
          <Plus className="w-4 h-4" />
          Add condition
        </button>
        <SaveButton status={status} onSave={save} />
      </div>

      {/* Condition picker modal */}
      {showPicker && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={e => { if (e.target === e.currentTarget) setShowPicker(false); }}
        >
          <div className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl max-h-[75vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-bold text-foreground">Add a condition</h3>
              <button onClick={() => setShowPicker(false)}
                className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                <X className="w-4 h-4 text-foreground/50" />
              </button>
            </div>
            <div className="p-3 border-b border-border">
              <input type="text" placeholder="Search conditions…"
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)} autoFocus
                className="w-full px-3 py-2 bg-muted rounded-xl text-sm border-0 outline-none
                  focus:ring-2 focus:ring-primary/30 text-foreground placeholder:text-foreground/40"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {Object.entries(grouped).map(([category, names]) => (
                <div key={category}>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-foreground/40 mb-1.5 px-1">
                    {category}
                  </p>
                  <div className="space-y-1">
                    {names.map(name => {
                      const added = conditions.some(c => c.name === name);
                      return (
                        <button key={name} onClick={() => !added && handleAdd(name)} disabled={added}
                          className={`w-full text-left px-3 py-2 rounded-xl text-sm transition-all
                            ${added
                              ? 'text-foreground/30 cursor-default'
                              : 'text-foreground hover:bg-primary/10 hover:text-primary'}`}
                        >
                          {name}
                          {added && <span className="ml-2 text-[10px] text-foreground/30">(added)</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {filtered.length === 0 && (
                <p className="text-center text-sm text-foreground/40 py-8">
                  No results for "{searchQuery}"
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── SECTION D: ACCOUNT ───────────────────────────────────────────────────────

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
          onClick={logout}
          disabled={loggingOut}
          className="flex items-center gap-2 px-4 py-2.5 border border-red-200 text-red-600
            rounded-xl text-sm font-semibold hover:bg-red-50 transition-all disabled:opacity-50"
        >
          {loggingOut
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <LogOut className="w-4 h-4" />}
          {loggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </section>
  );
}

// ─── PAGE ─────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const { profile, loading } = useUser();

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background flex font-sans text-foreground">
        <Sidebar activePage="settings" />

        <main className="flex-1 md:ml-[220px] p-4 sm:p-6 lg:p-10">
          <div className="max-w-2xl mx-auto space-y-6">

            {/* Header */}
            <header>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Settings</h1>
              <p className="text-sm text-foreground/50 mt-0.5">
                Manage your profile, diet preferences, and health conditions
              </p>
            </header>

            {loading ? (
              // Skeleton while profile loads
              <div className="space-y-6">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-48 bg-muted rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                <ProfileSection    profile={profile} />
                <PreferencesSection profile={profile} />
                <ConditionsSection  profile={profile} />
                <AccountSection     email={profile?.email ?? ''} />
              </>
            )}

          </div>
        </main>
      </div>
    </AuthGuard>
  );
}