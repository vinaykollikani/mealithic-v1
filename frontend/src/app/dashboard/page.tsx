"use client";

// frontend/src/app/dashboard/page.tsx — UI REDESIGN (logic unchanged)
// Wellness theme: bg-gray-50 page, white cards, sage-green accents.

import React, { useMemo, useState } from "react";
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
import { MealCardPremium } from "@/components/MealCardPremium";
import RecipeModal from "@/components/RecipeModal";
import { useMealPlan } from "@/hooks/useMealPlan";
import { useUser } from "@/context/UserContext";
import { formatMeal } from "@/lib/mealFormatter";
import { logMeal } from "@/services/api";
import { useRouter } from "next/navigation";

// ─── TYPES (unchanged) ────────────────────────────────────────────────────────
interface FoodItem {
  food_name: string; quantity: string; calories?: number;
  protein_g?: number; carbs_g?: number; fat_g?: number;
  data_confidence?: "high" | "medium" | "low";
}
interface V2Meal {
  meal_id?: number;
  item_id?: number;
  meal_name: string; meal_type: string; items: FoodItem[];
  total_nutrition: {
    calories: number; protein_g: number; carbs_g: number; fat_g: number;
    fiber_g?: number; sodium_mg?: number;
  };
  explanation?: string;
}
interface V2Day {
  day_number: number; date?: string; meals: Record<string, V2Meal>;
  daily_totals: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
}
interface ConditionExplanation { name: string; overview: string; key_focus: string[]; risks: string; }
interface AppliedRule { rule?: string; description?: string; [key: string]: unknown; }
interface PlanAlert { message?: string; type?: string; [key: string]: unknown; }
interface MacroState { calories: number; protein: number; carbs: number; fat: number; target: number; }
interface WeeklyMealRow {
  item_id: number; plan_id: number; meal_id: number; day_number: number; meal_type: string;
  meals?: { name?: string; item_names?: string[]; total_calories?: number; total_protein?: number; total_carbs?: number; total_fat?: number; total_fiber?: number; total_sodium?: number; };
}
interface WeeklyPlanResponse { calorie_target?: number; meal_plan_items?: WeeklyMealRow[]; }
interface LoggedMealsResponse { totals?: { calories?: number; protein?: number; carbs?: number; fat?: number; }; }
interface NutritionExplanation {
  base_calculation: { bmr: number; tdee: number; activity_multiplier: number; activity_level: string; };
  final_calorie_target: number;
  macro_distribution: { protein: { grams: number; percentage: number }; carbohydrates: { grams: number; percentage: number }; fat: { grams: number; percentage: number }; };
  active_conditions: { name: string; category: string; severity: string }[];
  dietary_constraints: Record<string, string | number>;
}

// ─── HELPERS (unchanged) ──────────────────────────────────────────────────────
const MEAL_ORDER: Record<string, number> = {
  breakfast: 0, mid_morning_snack: 1, lunch: 2,
  evening_snack: 3, dinner: 4, post_dinner_snack: 5,
};
const MEAL_LABEL: Record<string, string> = {
  breakfast: "Breakfast", mid_morning_snack: "Mid-Morning",
  lunch: "Lunch", evening_snack: "Evening Snack",
  dinner: "Dinner", post_dinner_snack: "Post-Dinner",
};

// ─── MEAL TYPE ACCENT (wellness palette) ─────────────────────────────────────
const MEAL_ACCENT: Record<string, { pill: string; dot: string }> = {
  breakfast:         { pill: "bg-amber-100 text-amber-700",   dot: "bg-amber-400"   },
  mid_morning_snack: { pill: "bg-orange-100 text-orange-700", dot: "bg-orange-400"  },
  lunch:             { pill: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  evening_snack:     { pill: "bg-violet-100 text-violet-700", dot: "bg-violet-400"  },
  dinner:            { pill: "bg-sky-100 text-sky-700",        dot: "bg-sky-500"    },
  post_dinner_snack: { pill: "bg-gray-100 text-gray-600",     dot: "bg-gray-400"   },
};

function getTodayDayNumber(): number {
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 7 : jsDay;
}

// ─── SKELETON ─────────────────────────────────────────────────────────────────
function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`bg-gray-100 rounded-xl animate-pulse ${className}`} />;
}

// ─── MACRO RING ───────────────────────────────────────────────────────────────
function MacroRing({ value, target }: { value: number; target: number }) {
  const pct = Math.min(1, value / Math.max(target, 1));
  const r = 44;
  const circ = 2 * Math.PI * r;
  return (
    <svg width="112" height="112" viewBox="0 0 112 112">
      <circle cx="56" cy="56" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
      <circle cx="56" cy="56" r={r} fill="none" stroke="#10b981"
        strokeWidth="10" strokeLinecap="round"
        strokeDasharray={`${circ * pct} ${circ}`}
        transform="rotate(-90 56 56)"
        className="transition-all duration-700" />
      <text x="56" y="51" textAnchor="middle" fill="#1f2937" fontSize="17" fontWeight="700">
        {Math.round(value)}
      </text>
      <text x="56" y="65" textAnchor="middle" fill="#9ca3af" fontSize="11">kcal</text>
    </svg>
  );
}

// ─── MACRO BAR ────────────────────────────────────────────────────────────────
function MacroBar({ label, value, target, unit, color }: {
  label: string; value: number; target: number; unit: string; color: string;
}) {
  const pct = Math.min(100, Math.round((value / Math.max(target, 1)) * 100));
  return (
    <div>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-xs font-semibold text-gray-700">{label}</span>
        <span className="text-xs text-gray-400">{Math.round(value)}/{Math.round(target)}{unit}</span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── TODAY MEAL CARD (Redesigned Premium Version) ─────────────────────────────
function TodayMealCard({
  meal,
  isLogged,
  logging,
  onLog,
  onRecipe,
  onSwap,
}: {
  meal: V2Meal;
  isLogged: boolean;
  logging: boolean;
  onLog: (meal: V2Meal) => void;
  onRecipe: (meal: V2Meal) => void;
  onSwap: (meal: V2Meal) => void;
}) {
  // Convert to formatted meal using the mealFormatter utility
  const formattedMeal = formatMeal(meal);

  return (
    <MealCardPremium
      meal={formattedMeal}
      mealType={meal.meal_type}
      isLogged={isLogged}
      logging={logging}
      onLog={() => onLog(meal)}
      onRecipe={() => onRecipe(meal)}
      onSwap={() => onSwap(meal)}
      showLogButton={true}
    />
  );
}

// ─── CONDITION BADGE ──────────────────────────────────────────────────────────
function ConditionBadge({ name, severity }: { name: string; severity: string }) {
  const cls = severity === "severe"
    ? "bg-red-50 border-red-200 text-red-700"
    : severity === "moderate"
    ? "bg-amber-50 border-amber-200 text-amber-700"
    : "bg-emerald-50 border-emerald-200 text-emerald-700";
  return (
    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${cls}`}>
      <Activity className="w-3 h-3" />
      {name}
      <span className="opacity-50 capitalize">· {severity}</span>
    </div>
  );
}

// ─── CONDITION EXPLANATION CARD ───────────────────────────────────────────────
function ConditionExplanationCard({ condition }: { condition: ConditionExplanation }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-2">
      <div className="flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-emerald-600 shrink-0" />
        <h3 className="font-bold text-gray-800 text-sm">{condition.name}</h3>
      </div>
      <p className="text-xs text-gray-500 leading-relaxed">{condition.overview}</p>
      {condition.key_focus.length > 0 && (
        <ul className="space-y-1 mt-1">
          {condition.key_focus.map((item, i) => (
            <li key={i} className="flex items-start gap-2 text-xs text-gray-600">
              <CheckCircle className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
              {item}
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl p-2.5">
        <AlertCircle className="w-3 h-3 text-red-400 shrink-0 mt-0.5" />
        <p className="text-[11px] text-red-600 leading-relaxed">
          <span className="font-semibold">Important: </span>{condition.risks}
        </p>
      </div>
    </div>
  );
}

// ─── APPLIED RULES ────────────────────────────────────────────────────────────
function AppliedRulesSection({ rules }: { rules: AppliedRule[] }) {
  if (!rules.length) return null;
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-4 h-4 text-emerald-600" />
        <h2 className="font-semibold text-gray-800 text-sm">Guidelines applied</h2>
      </div>
      <div className="space-y-2">
        {rules.map((rule, i) => (
          <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl text-xs">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              {rule.rule && <p className="font-semibold text-gray-700">{rule.rule}</p>}
              {rule.description && <p className="text-gray-500 mt-0.5">{rule.description}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── ALERTS ───────────────────────────────────────────────────────────────────
function AlertsSection({ alerts }: { alerts: PlanAlert[] }) {
  if (!alerts.length) return null;
  return (
    <section className="bg-white rounded-2xl border border-amber-200 shadow-sm p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertCircle className="w-4 h-4 text-amber-500" />
        <h2 className="font-semibold text-gray-800 text-sm">Attention required</h2>
      </div>
      <div className="space-y-2">
        {alerts.map((alert, i) => (
          <div key={i} className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-100 rounded-xl text-xs">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-gray-700 leading-relaxed">{alert.message ?? JSON.stringify(alert)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── TRANSPARENCY ─────────────────────────────────────────────────────────────
function TransparencySection({ explanation }: { explanation: NutritionExplanation | null }) {
  if (!explanation) return null;
  const { base_calculation: bc, macro_distribution: md, dietary_constraints: dc } = explanation;
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4">
        <Info className="w-4 h-4 text-emerald-600" />
        <h2 className="font-semibold text-gray-800 text-sm">How your plan is calculated</h2>
      </div>
      <div className="space-y-2 text-sm">
        {[
          {
            icon: <Flame className="w-4 h-4 text-orange-400" />,
            title: `BMR: ${Math.round(bc.bmr)} kcal`,
            sub: `× ${bc.activity_multiplier} (${bc.activity_level}) → TDEE ${Math.round(bc.tdee)} kcal`,
          },
          {
            icon: <Zap className="w-4 h-4 text-yellow-400" />,
            title: `Daily target: ${explanation.final_calorie_target} kcal`,
            sub: "Adjusted for your goal and medical constraints.",
          },
          {
            icon: <Wheat className="w-4 h-4 text-amber-500" />,
            title: "Macro split",
            sub: `Protein ${md.protein.percentage}% · ${md.protein.grams}g | Carbs ${md.carbohydrates.percentage}% · ${md.carbohydrates.grams}g | Fat ${md.fat.percentage}% · ${md.fat.grams}g`,
          },
        ].map((row, i) => (
          <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
            <div className="mt-0.5 shrink-0">{row.icon}</div>
            <div>
              <p className="font-semibold text-gray-800 text-xs">{row.title}</p>
              <p className="text-gray-500 text-xs mt-0.5">{row.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── MAIN DASHBOARD ───────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [logError, setLogError]       = useState<string | null>(null);

  // Recipe Modal State
  const [isRecipeOpen, setIsRecipeOpen] = useState(false);
  const [selectedMealId, setSelectedMealId] = useState<number | null>(null);
  const [selectedMealName, setSelectedMealName] = useState<string>("");

  const { profile } = useUser();
  const { weeklyPlan, loggedMeals, loadingPlan, planError, hasMealPlan, isGenerating, generationError, generatePlan, refreshPlan } = useMealPlan();
  const router = useRouter();
  const [loggingMealId, setLoggingMealId] = useState<number | null>(null);

  const userName = profile?.full_name?.split(' ')[0] || '';
  const target = Number(weeklyPlan?.calorie_target ?? profile?.calorie_target ?? 2000);
  const macroCaps = useMemo(() => ({
    protein: Math.round((target * 0.30) / 4),
    carbs:   Math.round((target * 0.40) / 4),
    fat:     Math.round((target * 0.30) / 9),
  }), [target]);

  const conditions = useMemo(() => (
    Array.isArray(profile?.conditions)
      ? profile.conditions as Array<{ id?: number; name: string; severity: string }>
      : []
  ), [profile]);

  const todayMeals = useMemo<V2Meal[]>(() => {
    const todayDayNum = getTodayDayNumber();
    const todayItems  = (weeklyPlan?.meal_plan_items ?? []).filter(item => item.day_number === todayDayNum);
    return todayItems
      .sort((a, b) => (MEAL_ORDER[a.meal_type] ?? 99) - (MEAL_ORDER[b.meal_type] ?? 99))
      .map(item => {
        const m = item.meals || {};
        const names: string[] = Array.isArray(m.item_names) && m.item_names.length > 0
          ? m.item_names
          : (m.name || '').split(' + ').map((s: string) => s.trim()).filter(Boolean);
        return {
          meal_id: item.meal_id,
          item_id: item.item_id,
          meal_name: m.name || item.meal_type,
          meal_type: item.meal_type,
          items: names.map(n => ({ food_name: n, quantity: '' })),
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
  }, [weeklyPlan]);

  const macros = useMemo<MacroState>(() => {
    const t = loggedMeals?.totals ?? {};
    return { calories: Number(t.calories || 0), protein: Number(t.protein || 0), carbs: Number(t.carbs || 0), fat: Number(t.fat || 0), target };
  }, [loggedMeals, target]);

  const { appliedRules, explanation } = useMemo(() => {
    const rules: AppliedRule[] = [];
    let expl: NutritionExplanation | null = null;
    if (weeklyPlan?.constraints_used) {
      const c = weeklyPlan.constraints_used;
      if (c.calories_target) rules.push({ rule: "Daily Energy Target", description: `Calibrated to ${c.calories_target} kcal per day.` });
      if (c.protein_min_g ?? c.protein_min) rules.push({ rule: "Protein Minimum", description: `Minimum ${c.protein_min_g ?? c.protein_min}g/day.` });
      if (c.fiber_min_g) rules.push({ rule: "Fiber Minimum", description: `At least ${c.fiber_min_g}g/day.` });
      if (c.sodium_max_mg ?? c.sodium_max) rules.push({ rule: "Sodium Limit", description: `Maximum ${c.sodium_max_mg ?? c.sodium_max}mg/day (ideal < 1,500mg/day).` });
      if (c.added_sugar_max_g) rules.push({ rule: "Added Sugar Target (Unverifiable)", description: `Target < ${c.added_sugar_max_g}g/day (<10% kcal, WHO). Not verifiable: added sugar is unknown for seeded USDA SR Legacy foods.` });
      if (c.potassium_min_mg && c.potassium_max_mg) rules.push({ rule: "Potassium Target", description: `${c.potassium_min_mg}–${c.potassium_max_mg}mg/day from food (2025 AHA/ACC).` });

      if (profile?.bmr && c.calories_target) {
        const activityMultMap: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.725, extra_active: 1.9 };
        const actKey = String(profile.activity_level || 'sedentary').toLowerCase();
        const mult = activityMultMap[actKey] ?? 1.2;
        const tdee = Math.round(Number(profile.bmr) * mult);
        const protG = Math.round(Number(c.protein_min_g ?? Math.round((c.calories_target * 0.20) / 4)));
        const fatG = Math.round(Number(c.fat_max_g ?? Math.round((c.calories_target * 0.27) / 9)));
        const carbG = Math.max(0, Math.round((c.calories_target - protG * 4 - fatG * 9) / 4));
        expl = {
          base_calculation: {
            bmr: Number(profile.bmr),
            tdee,
            activity_multiplier: mult,
            activity_level: profile.activity_level || 'sedentary',
          },
          final_calorie_target: Number(c.calories_target),
          macro_distribution: {
            protein: { grams: protG, percentage: Math.round((protG * 4 / c.calories_target) * 100) },
            carbohydrates: { grams: carbG, percentage: Math.round((carbG * 4 / c.calories_target) * 100) },
            fat: { grams: fatG, percentage: Math.round((fatG * 9 / c.calories_target) * 100) },
          },
          active_conditions: conditions.map(cond => ({ name: cond.name, category: 'Verified guideline', severity: cond.severity })),
          dietary_constraints: {},
        };
      }
    }
    return { appliedRules: rules, explanation: expl };
  }, [weeklyPlan, profile, conditions]);

  const planWarnings = useMemo<PlanAlert[]>(() => {
    const out: PlanAlert[] = [];
    if (weeklyPlan?.plan_status === 'needs_attention') {
      const count = Array.isArray(weeklyPlan?.unmet_days) ? weeklyPlan.unmet_days.length : 0;
      out.push({
        message: `Not a normal complete plan: ${count || 'some'} day(s) could not meet all nutrition targets within your limits. Review the Meal Plan tab for exact unmet targets and reasons.`,
        type: 'error',
      });
    }
    const addedNotice = weeklyPlan?.added_sugar_notice;
    if (typeof addedNotice === 'string' && addedNotice) {
      out.push({ message: addedNotice, type: 'warning' });
    }
    const dw = weeklyPlan?.daily_warnings;
    if (Array.isArray(dw)) {
      for (const msg of dw.slice(0, 8)) {
        out.push({ message: String(msg), type: 'warning' });
      }
      if (dw.length > 8) {
        out.push({ message: `...and ${dw.length - 8} more daily target warnings. See Meal Plan for full details.`, type: 'warning' });
      }
    }
    return out;
  }, [weeklyPlan]);

  const loggedMealIds = new Set((loggedMeals?.logs || []).map((item: { meal_id?: number }) => item.meal_id as number));

  const handleLogMeal = async (meal: V2Meal) => {
    const mealId = meal.meal_id;
    if (!mealId || loggingMealId === mealId) {
      return;
    }

    setLogError(null);
    setLoggingMealId(mealId);
    try {
      await logMeal(mealId);
      await refreshPlan();
    } catch (err: unknown) {
      setLogError(err instanceof Error ? err.message : "Failed to log meal.");
    } finally {
      setLoggingMealId(null);
    }
  };

  const handleRecipeMeal = (meal: V2Meal) => {
    if (meal.meal_id) {
      setSelectedMealId(meal.meal_id);
      setSelectedMealName(meal.meal_name);
      setIsRecipeOpen(true);
    } else {
      router.push("/meal-plan");
    }
  };

  const handleSwapMeal = (_meal: V2Meal) => {
    router.push("/meal-plan");
  };

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric" });

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50 flex font-sans">
        <Sidebar activePage="dashboard" />

        <main className="flex-1 min-w-0 md:ml-55 pt-18 p-4 sm:p-6 lg:p-10 md:pt-6">
          <div className="max-w-xl mx-auto space-y-5">

            {/* ── Greeting ────────────────────────────────────────────────── */}
            <header className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-xl font-bold text-gray-800 tracking-tight">
                    {userName ? `Good day, ${userName}` : "Good day"}
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">{today} · Demo, not medical advice.</p>
                </div>
                {/* Regenerate button in header */}
                {!loadingPlan && (
                  <button
                    onClick={() => { void generatePlan(); }}
                    disabled={isGenerating}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                  >
                    {isGenerating ? "Generating…" : hasMealPlan ? "Regenerate" : "Generate Plan"}
                  </button>
                )}
              </div>

              {/* Condition badges */}
              {conditions.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-50">
                  {conditions.map(c => (
                    <ConditionBadge key={c.name} name={c.name} severity={c.severity ?? "moderate"} />
                  ))}
                </div>
              )}
            </header>

            {/* ── Alerts ──────────────────────────────────────────────────── */}
            {!loadingPlan && <AlertsSection alerts={planWarnings} />}
            {generationError && (
              <p className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">
                {generationError}
              </p>
            )}
            {logError && (
              <p className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">
                {logError}
              </p>
            )}

            {/* ── Macro summary card ───────────────────────────────────────── */}
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-gray-800 text-sm">Today&apos;s nutrition</h2>
                <span className="text-xs text-gray-400">Logged intake</span>
              </div>
              {loadingPlan ? (
                <div className="flex gap-6 items-center">
                  <Skeleton className="w-28 h-28 rounded-full" />
                  <div className="flex-1 space-y-3">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-7" />)}
                  </div>
                </div>
              ) : (
                <div className="flex gap-6 items-center">
                  <MacroRing value={macros.calories} target={macros.target} />
                  <div className="flex-1 space-y-3">
                    <MacroBar label="Protein" value={macros.protein} target={macroCaps.protein} unit="g" color="bg-blue-400" />
                    <MacroBar label="Carbs"   value={macros.carbs}   target={macroCaps.carbs}   unit="g" color="bg-emerald-400" />
                    <MacroBar label="Fat"     value={macros.fat}     target={macroCaps.fat}     unit="g" color="bg-orange-400" />
                  </div>
                </div>
              )}
            </section>

            {/* ── Summary macro pills (reference-image-style) ─────────────── */}
            {!loadingPlan && (
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: "Calories", val: Math.round(macros.calories), unit: "kcal", cls: "text-emerald-600 bg-emerald-50 border-emerald-100" },
                  { label: "Protein",  val: Math.round(macros.protein),  unit: "g",    cls: "text-blue-600 bg-blue-50 border-blue-100"       },
                  { label: "Carbs",    val: Math.round(macros.carbs),    unit: "g",    cls: "text-amber-600 bg-amber-50 border-amber-100"     },
                  { label: "Fat",      val: Math.round(macros.fat),      unit: "g",    cls: "text-orange-500 bg-orange-50 border-orange-100"  },
                ].map(({ label, val, unit, cls }) => (
                  <div key={label} className={`rounded-2xl border p-3 text-center ${cls}`}>
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-70 mb-0.5">{label}</p>
                    <p className="text-lg font-bold leading-none">{val}</p>
                    <p className="text-[10px] font-medium opacity-60 mt-0.5">{unit}</p>
                  </div>
                ))}
              </div>
            )}

            {/* ── Today's meals ─────────────────────────────────────────────── */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-gray-800 text-sm">Today&apos;s meals</h2>
                <Link href="/meal-plan"
                  className="text-xs text-emerald-600 font-semibold flex items-center gap-1 hover:underline">
                  Full plan <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {loadingPlan ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-28" />)}
                </div>
              ) : planError === 'no_plan' || todayMeals.length === 0 ? (
                <EmptyState
                  title="No Meal Plan Yet"
                  description="Generate your first personalized 7-day meal plan to get started."
                  action={{ label: hasMealPlan ? 'Regenerate Plan' : 'Generate Plan', onClick: () => { void generatePlan(); } }}
                  loading={isGenerating}
                />
              ) : planError === 'error' ? (
                <div className="bg-red-50 border border-red-200 text-red-600 rounded-2xl p-6 text-center text-sm">
                  <p>Failed to load meal plan.</p>
                  <button onClick={() => { void generatePlan(); }} disabled={isGenerating}
                    className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold disabled:opacity-50">
                    {isGenerating ? "Generating…" : hasMealPlan ? "Regenerate Plan" : "Generate Plan"}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayMeals.map((meal, i) => (
                    <TodayMealCard
                      key={i}
                      meal={meal}
                      isLogged={loggedMealIds.has(meal.meal_id ?? -1)}
                      logging={loggingMealId === meal.meal_id}
                      onLog={handleLogMeal}
                      onRecipe={handleRecipeMeal}
                      onSwap={handleSwapMeal}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* ── Weekly plan link card ──────────────────────────────────────── */}
            {!loadingPlan && planError !== 'no_plan' && planError !== 'error' && (
              <Link href="/meal-plan"
                className="flex items-center justify-between bg-white rounded-2xl border border-gray-100 shadow-sm p-4 hover:border-emerald-200 hover:shadow-md transition-all group">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Weekly meal plan</p>
                    <p className="text-xs text-gray-400">View, swap and log meals for the full week</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-600 transition-colors" />
              </Link>
            )}

            {/* ── Applied rules ──────────────────────────────────────────────── */}
            <AppliedRulesSection rules={appliedRules} />
            <TransparencySection explanation={explanation} />

            <RecipeModal 
              isOpen={isRecipeOpen} 
              onClose={() => setIsRecipeOpen(false)} 
              mealId={selectedMealId}
              mealName={selectedMealName}
            />

          </div>
        </main>
      </div>
    </AuthGuard>
  );
}