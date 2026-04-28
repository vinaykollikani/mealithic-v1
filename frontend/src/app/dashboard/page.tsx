"use client";

// frontend/src/app/dashboard/page.tsx
// MERGED: Premium UI (doc 2) + rich plan_data from V2 service (doc 3).
// /current → full JSONB plan with condition explanations, applied rules, alerts, detailed items.
// /weekly  → normalized DB rows for weekly_stats.
// /logged  → actual macro intake for the ring.

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Sparkles, Zap, ChefHat, AlertCircle,
  TrendingUp, Info, ArrowRight, Activity,
  Droplets, Flame, Wheat, Beef, CheckCircle,
  ShieldAlert, BookOpen,
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import AuthGuard from "@/components/AuthGuard";
import EmptyState from "@/components/EmptyState";
import {
  getWeeklyPlan, getLoggedMeals,
} from "@/services/api";
import { useUser } from "@/context/UserContext";

// ─── TYPES ────────────────────────────────────────────────────────────────────

/** Detailed food item inside a V2 meal */
interface FoodItem {
  food_name:       string;
  quantity:        string;
  calories?:       number;
  protein_g?:      number;
  carbs_g?:        number;
  fat_g?:          number;
  data_confidence?: "high" | "medium" | "low";
}

/** A single meal from the V2 plan_data day structure */
interface V2Meal {
  meal_name:        string;
  meal_type:        string;
  items:            FoodItem[];
  total_nutrition:  {
    calories: number; protein_g: number;
    carbs_g:  number; fat_g:     number;
    fiber_g?: number; sodium_mg?: number;
  };
  explanation?: string;
}

/** One day inside plan_data.meal_plan[] */
interface V2Day {
  day_number:   number;
  date?:        string;
  meals:        Record<string, V2Meal>;
  daily_totals: {
    calories: number; protein_g: number; carbs_g: number; fat_g: number;
  };
}

interface ConditionExplanation {
  name:      string;
  overview:  string;
  key_focus: string[];
  risks:     string;
}

interface AppliedRule {
  rule?:        string;
  description?: string;
  [key: string]: unknown;
}

interface PlanAlert {
  message?: string;
  type?:    string;
  [key: string]: unknown;
}

/** Full V2 plan_data shape */
interface V2PlanData {
  meal_plan:              V2Day[];
  condition_explanations: ConditionExplanation[];
  applied_rules:          AppliedRule[];
  alerts:                 PlanAlert[];
}

interface MacroState {
  calories: number; protein: number;
  carbs:    number; fat:     number; target: number;
}

interface NutritionExplanation {
  base_calculation: {
    bmr: number; tdee: number;
    activity_multiplier: number; activity_level: string;
  };
  final_calorie_target: number;
  macro_distribution: {
    protein:       { grams: number; percentage: number };
    carbohydrates: { grams: number; percentage: number };
    fat:           { grams: number; percentage: number };
  };
  active_conditions:   { name: string; category: string; severity: string }[];
  dietary_constraints: Record<string, string | number>;
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const MEAL_ORDER: Record<string, number> = {
  breakfast: 0, mid_morning_snack: 1, lunch: 2,
  evening_snack: 3, dinner: 4, post_dinner_snack: 5,
};

const MEAL_LABEL: Record<string, string> = {
  breakfast:         "Breakfast",
  mid_morning_snack: "Mid-Morning",
  lunch:             "Lunch",
  evening_snack:     "Evening Snack",
  dinner:            "Dinner",
  post_dinner_snack: "Post-Dinner",
};

const MEAL_COLOR: Record<string, { bg: string; border: string; dot: string }> = {
  breakfast:         { bg: "bg-amber-50",  border: "border-amber-200",  dot: "bg-amber-500"  },
  mid_morning_snack: { bg: "bg-orange-50", border: "border-orange-200", dot: "bg-orange-400" },
  lunch:             { bg: "bg-teal-50",   border: "border-teal-200",   dot: "bg-teal-500"   },
  evening_snack:     { bg: "bg-purple-50", border: "border-purple-200", dot: "bg-purple-500" },
  dinner:            { bg: "bg-blue-50",   border: "border-blue-200",   dot: "bg-blue-500"   },
  post_dinner_snack: { bg: "bg-gray-50",   border: "border-gray-200",   dot: "bg-gray-400"   },
};

function getTodayDayNumber(): number {
  const jsDay = new Date().getDay(); // 0 = Sun
  return jsDay === 0 ? 7 : jsDay;   // plan: 1=Mon … 7=Sun
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────

function SkeletonCard({ height = "h-24" }: { height?: string }) {
  return <div className={`${height} bg-muted rounded-2xl animate-pulse`} />;
}

// ─── MACRO RING ───────────────────────────────────────────────────────────────

function MacroRing({ value, target }: { value: number; target: number }) {
  const pct  = Math.min(1, value / Math.max(target, 1));
  const r    = 52;
  const circ = 2 * Math.PI * r;
  return (
    <svg width="128" height="128" viewBox="0 0 128 128">
      <circle cx="64" cy="64" r={r} fill="none" stroke="currentColor"
        strokeWidth="10" className="text-muted" />
      <circle cx="64" cy="64" r={r} fill="none" stroke="currentColor"
        strokeWidth="10"
        strokeDasharray={`${circ * pct} ${circ}`}
        strokeLinecap="round" transform="rotate(-90 64 64)"
        className="text-primary transition-all duration-700" />
      <text x="64" y="60" textAnchor="middle"
        className="fill-foreground font-bold" fontSize="18">
        {Math.round(value)}
      </text>
      <text x="64" y="76" textAnchor="middle"
        className="fill-foreground/50" fontSize="11">kcal</text>
    </svg>
  );
}

// ─── MACRO BAR ────────────────────────────────────────────────────────────────

function MacroBar({ label, value, target, unit, color, icon: Icon }: {
  label: string; value: number; target: number; unit: string;
  color: string; icon: React.ElementType;
}) {
  const pct = Math.min(100, Math.round((value / Math.max(target, 1)) * 100));
  return (
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-1">
          <span className="text-xs font-semibold text-foreground">{label}</span>
          <span className="text-xs text-foreground-muted">
            {Math.round(value)}/{Math.round(target)}{unit}
          </span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all duration-700"
            style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

// ─── MEAL CARD (V2-aware) ─────────────────────────────────────────────────────

function TodayMealCard({ meal }: { meal: V2Meal }) {
  const colors = MEAL_COLOR[meal.meal_type] || MEAL_COLOR.lunch;
  const label  = MEAL_LABEL[meal.meal_type]  || meal.meal_type;
  const n      = meal.total_nutrition;

  return (
    <div className={`rounded-2xl border p-4 ${colors.bg} ${colors.border}`}>
      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5">
        <span className={`w-2 h-2 rounded-full ${colors.dot}`} />
        <span className="text-xs font-bold text-foreground uppercase tracking-wide">{label}</span>
        <span className="ml-auto text-xs font-semibold text-foreground/60">
          {n.calories} kcal
        </span>
      </div>

      {/* Food items with quantity + low-confidence badge */}
      <div className="flex flex-wrap gap-1.5 mb-2.5">
        {meal.items.map((item, i) => (
          <span key={i}
            className="flex items-center gap-1 px-2 py-0.5 bg-white/70 rounded-full
              text-xs font-medium text-foreground border border-white/50">
            {item.food_name}
            {item.quantity && (
              <span className="text-foreground/50">· {item.quantity}</span>
            )}
            {item.data_confidence === "low" && (
              <span className="text-[10px] text-amber-600 font-bold ml-0.5">est.</span>
            )}
          </span>
        ))}
      </div>

      {/* Macro row */}
      <div className="flex gap-3 text-[11px] text-foreground/60 font-medium">
        <span>P {Math.round(n.protein_g)}g</span>
        <span>C {Math.round(n.carbs_g)}g</span>
        <span>F {Math.round(n.fat_g)}g</span>
        {n.fiber_g   != null && <span>Fibre {Math.round(n.fiber_g)}g</span>}
        {n.sodium_mg != null && <span>Na {Math.round(n.sodium_mg)}mg</span>}
      </div>

      {/* Why this meal */}
      {meal.explanation && (
        <div className="mt-3 flex gap-2 bg-white/60 rounded-xl p-2.5">
          <Sparkles className="w-3 h-3 text-primary shrink-0 mt-0.5" />
          <p className="text-[11px] text-foreground/70 leading-relaxed">{meal.explanation}</p>
        </div>
      )}
    </div>
  );
}

// ─── CONDITION BADGE ──────────────────────────────────────────────────────────

function ConditionBadge({ name, severity }: { name: string; severity: string }) {
  const cls =
    severity === "severe"   ? "bg-red-100 border-red-200 text-red-800" :
    severity === "moderate" ? "bg-amber-100 border-amber-200 text-amber-800" :
                              "bg-green-100 border-green-200 text-green-800";
  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${cls}`}>
      <Activity className="w-3 h-3" />
      {name}
      <span className="opacity-60 capitalize">· {severity}</span>
    </div>
  );
}

// ─── CONDITION EXPLANATION CARD (from doc 3) ──────────────────────────────────

function ConditionExplanationCard({ condition }: { condition: ConditionExplanation }) {
  return (
    <div className="bg-card rounded-2xl border border-border p-4 space-y-2">
      <div className="flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-primary shrink-0" />
        <h3 className="font-bold text-foreground text-sm">{condition.name}</h3>
      </div>
      <p className="text-xs text-foreground-muted leading-relaxed">{condition.overview}</p>
      {condition.key_focus.length > 0 && (
        <ul className="space-y-1 mt-1">
          {condition.key_focus.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-foreground/70">
              <CheckCircle className="w-3 h-3 text-green-500 shrink-0 mt-0.5" />
              {item}
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl p-2.5">
        <AlertCircle className="w-3 h-3 text-red-500 shrink-0 mt-0.5" />
        <p className="text-[11px] text-red-700 leading-relaxed">
          <span className="font-semibold">Important: </span>{condition.risks}
        </p>
      </div>
    </div>
  );
}

// ─── APPLIED RULES SECTION (from doc 3) ──────────────────────────────────────

function AppliedRulesSection({ rules }: { rules: AppliedRule[] }) {
  if (!rules.length) return null;
  return (
    <section className="bg-card rounded-2xl border border-border p-5">
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-4 h-4 text-primary" />
        <h2 className="font-bold text-foreground text-sm">Nutritional guidelines applied</h2>
      </div>
      <div className="space-y-2">
        {rules.map((rule, i) => (
          <div key={i} className="flex items-start gap-3 p-3 bg-muted/50 rounded-xl text-xs">
            <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
            <div>
              {rule.rule && (
                <p className="font-semibold text-foreground">{rule.rule}</p>
              )}
              {rule.description && (
                <p className="text-foreground-muted mt-0.5">{rule.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── ALERTS SECTION (from doc 3) ─────────────────────────────────────────────

function AlertsSection({ alerts }: { alerts: PlanAlert[] }) {
  if (!alerts.length) return null;
  return (
    <section className="bg-card rounded-2xl border border-amber-200 p-5">
      <div className="flex items-center gap-2 mb-3">
        <AlertCircle className="w-4 h-4 text-amber-500" />
        <h2 className="font-bold text-foreground text-sm">Attention required</h2>
      </div>
      <div className="space-y-2">
        {alerts.map((alert, i) => (
          <div key={i}
            className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-foreground/80 leading-relaxed">
              {alert.message ?? JSON.stringify(alert)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── TRANSPARENCY SECTION ─────────────────────────────────────────────────────

function TransparencySection({ explanation }: { explanation: NutritionExplanation | null }) {
  if (!explanation) return null;
  const { base_calculation: bc, macro_distribution: md, dietary_constraints: dc } = explanation;

  return (
    <section className="bg-card rounded-2xl border border-border p-5">
      <div className="flex items-center gap-2 mb-4">
        <Info className="w-4 h-4 text-primary" />
        <h2 className="font-bold text-foreground text-sm">How your plan is calculated</h2>
      </div>
      <div className="space-y-3 text-sm">
        <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-xl">
          <Flame className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-foreground">BMR: {Math.round(bc.bmr)} kcal</p>
            <p className="text-foreground-muted text-xs mt-0.5">
              Mifflin-St Jeor × {bc.activity_multiplier} ({bc.activity_level}) → TDEE {Math.round(bc.tdee)} kcal
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-xl">
          <Zap className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-foreground">Daily target: {explanation.final_calorie_target} kcal</p>
            <p className="text-foreground-muted text-xs mt-0.5">
              Adjusted from TDEE for your goal and active medical constraints.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-xl">
          <Wheat className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-foreground">Macro split</p>
            <div className="flex gap-4 mt-1 text-xs text-foreground-muted">
              <span>Protein {md.protein.percentage}% · {md.protein.grams}g</span>
              <span>Carbs {md.carbohydrates.percentage}% · {md.carbohydrates.grams}g</span>
              <span>Fat {md.fat.percentage}% · {md.fat.grams}g</span>
            </div>
          </div>
        </div>
        {Object.keys(dc).length > 0 && (
          <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-xl">
            <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">Active constraints</p>
              <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1">
                {Object.entries(dc)
                  .filter(([, v]) => v !== "No limit" && v !== "No specific limit" && v !== "No specific minimum")
                  .map(([k, v]) => (
                    <span key={k} className="text-xs text-foreground-muted capitalize">
                      {k.replace(/_/g, " ")}: {v}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();
  const [todayMeals,  setTodayMeals]  = useState<V2Meal[]>([]);
  const [macros,      setMacros]      = useState<MacroState>({ calories: 0, protein: 0, carbs: 0, fat: 0, target: 2000 });
  const [macroCaps,   setMacroCaps]   = useState({ protein: 150, carbs: 250, fat: 65 });
  const [conditions,  setConditions]  = useState<{ id?: number; name: string; severity: string }[]>([]);
  const [condExpls,   setCondExpls]   = useState<ConditionExplanation[]>([]);
  const [appliedRules,setAppliedRules]= useState<AppliedRule[]>([]);
  const [alerts,      setAlerts]      = useState<PlanAlert[]>([]);
  const [explanation, setExplanation] = useState<NutritionExplanation | null>(null);
  const [userName,    setUserName]    = useState("");

  const { profile } = useUser();

  const [loadingPlan, setLoadingPlan] = useState(true);
  const [planError,   setPlanError]   = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        // Fetch weekly plan + logged totals in parallel
        const [weeklyRes, loggedRes] = await Promise.all([
          getWeeklyPlan(),   // GET /api/meals/weekly → { meal_plan_items, calorie_target, ... }
          getLoggedMeals(),  // GET /api/meals/logged
        ]);
        if (cancelled) return;

        const weekly = weeklyRes.data;
        const logged = loggedRes.data;

        setUserName(profile?.full_name?.split(' ')[0] || '');

        const target = weekly?.calorie_target ?? profile?.calorie_target ?? 2000;
        setMacroCaps({
          protein: Math.round((target * 0.30) / 4),
          carbs:   Math.round((target * 0.40) / 4),
          fat:     Math.round((target * 0.30) / 9),
        });

        if (profile?.conditions?.length) setConditions(profile.conditions);

        // Today's meals from normalized meal_plan_items
        // day_number: 1=Mon … 7=Sun, matching getTodayDayNumber()
        const todayDayNum = getTodayDayNumber();
        const allItems: typeof weekly.meal_plan_items = weekly?.meal_plan_items ?? [];
        const todayItems = allItems.filter((item: any) => item.day_number === todayDayNum);

        if (todayItems.length > 0) {
          // Map each meal_plan_item → V2Meal shape
          const meals: V2Meal[] = todayItems
            .sort((a: any, b: any) =>
              (MEAL_ORDER[a.meal_type] ?? 99) - (MEAL_ORDER[b.meal_type] ?? 99)
            )
            .map((item: any) => {
              const m = item.meals || {};
              // Build FoodItem list from item_names array (or split the composite name)
              const names: string[] = Array.isArray(m.item_names) && m.item_names.length > 0
                ? m.item_names
                : (m.name || '').split(' + ').map((s: string) => s.trim()).filter(Boolean);

              const foodItems: FoodItem[] = names.map((n: string) => ({ food_name: n, quantity: '' }));

              return {
                meal_name:       m.name || item.meal_type,
                meal_type:       item.meal_type,
                items:           foodItems,
                total_nutrition: {
                  calories:  m.total_calories ?? 0,
                  protein_g: m.total_protein  ?? 0,
                  carbs_g:   m.total_carbs    ?? 0,
                  fat_g:     m.total_fat      ?? 0,
                  fiber_g:   m.total_fiber    ?? undefined,
                  sodium_mg: m.total_sodium   ?? undefined,
                },
              } as V2Meal;
            });
          setTodayMeals(meals);
        } else {
          setPlanError('no_plan');
        }

        // Actual intake from logged meals
        const t = logged?.totals ?? { calories: 0, protein: 0, carbs: 0, fat: 0 };
        setMacros({ ...t, target });

      } catch (err: any) {
        if (!cancelled) {
          if (err?.response?.status === 404) setPlanError('no_plan');
          else setPlanError('error');
        }
      } finally {
        if (!cancelled) setLoadingPlan(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [profile]);

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long", month: "long", day: "numeric",
  });

  return (
    <AuthGuard>
      <div className="min-h-screen bg-transparent flex font-sans text-foreground">
        <Sidebar activePage="dashboard" />

        <main className="flex-1 md:ml-[220px] p-4 sm:p-6 lg:p-10">
          <div className="max-w-xl mx-auto space-y-5">

            {/* Greeting */}
            <header>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                {userName ? `Good day, ${userName}` : "Good day"}
              </h1>
              <p className="text-sm text-foreground-muted mt-0.5">{today}</p>
            </header>

            {/* Condition badges */}
            {conditions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {conditions.map(c => (
                  <ConditionBadge key={c.name} name={c.name} severity={c.severity ?? "moderate"} />
                ))}
              </div>
            )}

            {/* Alerts */}
            {!loadingPlan && <AlertsSection alerts={alerts} />}

            {/* Macro ring */}
            <section className="bg-card rounded-2xl border border-border p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-foreground text-sm">Today's nutrition</h2>
                <span className="text-xs text-foreground-muted">Logged intake</span>
              </div>
              {loadingPlan ? (
                <div className="flex gap-6 items-center">
                  <div className="w-32 h-32 rounded-full bg-muted animate-pulse" />
                  <div className="flex-1 space-y-3">
                    {[1, 2, 3].map(i => <SkeletonCard key={i} height="h-8" />)}
                  </div>
                </div>
              ) : (
                <div className="flex gap-6 items-center">
                  <MacroRing value={macros.calories} target={macros.target} />
                  <div className="flex-1 space-y-3">
                    <MacroBar label="Protein" value={macros.protein} target={macroCaps.protein}
                      unit="g" color="bg-blue-100 text-blue-600"    icon={Beef} />
                    <MacroBar label="Carbs"   value={macros.carbs}   target={macroCaps.carbs}
                      unit="g" color="bg-amber-100 text-amber-600"  icon={Wheat} />
                    <MacroBar label="Fat"     value={macros.fat}     target={macroCaps.fat}
                      unit="g" color="bg-purple-100 text-purple-600" icon={Droplets} />
                  </div>
                </div>
              )}
            </section>

            {/* Today's meals */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-foreground text-sm">Today's meals</h2>
                <Link href="/meal-plan"
                  className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline">
                  Full plan <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {loadingPlan ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <SkeletonCard key={i} height="h-28" />)}
                </div>
              ) : planError === 'no_plan' || todayMeals.length === 0 ? (
                <EmptyState
                  title="No Meal Plan Yet"
                  description="Generate your first personalized 7-day meal plan to get started."
                  action={{ label: 'Generate Plan', onClick: () => router.push('/generate') }}
                />
              ) : planError === 'error' ? (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-6 text-center text-sm">
                  Failed to load meal plan.
                </div>
              ) : (
                <div className="space-y-3">
                  {todayMeals.map((meal, i) => (
                    <TodayMealCard key={i} meal={meal} />
                  ))}
                </div>
              )}
            </section>

            {/* Weekly plan link */}
            {!loadingPlan && planError !== 'no_plan' && planError !== 'error' && (
              <Link href="/meal-plan"
                className="flex items-center justify-between bg-card rounded-2xl border border-border
                  p-4 hover:border-primary/50 transition-colors group">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Weekly meal plan</p>
                    <p className="text-xs text-foreground-muted">View, swap and log meals for the full week</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-foreground-muted group-hover:text-primary transition-colors" />
              </Link>
            )}

            </div>
        </main>
      </div>
    </AuthGuard>
  );
}