"use client";

// frontend/src/app/meal-plan/page.tsx — UI REDESIGN (all logic unchanged)
// Wellness theme: white cards, sage-green accents, clean macros grid.

import React, { useState, useCallback, useEffect, useMemo } from "react";
import {
  RotateCw, X, Check, AlertCircle, Sparkles,
  Clock, ChefHat, Loader2, ArrowRight,
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import AuthGuard from "@/components/AuthGuard";
import EmptyState from "@/components/EmptyState";
import { MealCardPremium } from "@/components/MealCardPremium";
import { generateRecipe, getSwapOptions, confirmSwap, logMeal } from "@/services/api";
import { useUser } from "@/context/UserContext";
import { useMealPlan, type FoodPortion } from "@/hooks/useMealPlan";
import { formatMeal } from "@/lib/mealFormatter";

// ─── Types ────────────────────────────────────────────────────────────────────
interface MealItem {
  meal_id: number; item_id: number; plan_id: number; name: string;
  items: string[]; meal_type: string;
  food_portions?: FoodPortion[];
  is_extra_slot?: boolean;
  total_calories: number; total_protein: number; total_carbs: number;
  total_fat: number; total_fiber?: number; cuisine?: string; insight?: string;
}
interface DailyMeals  { [day: string]: MealItem[]; }
interface DailyTotals { calories: number; protein: number; carbs: number; fat: number; calorieTarget: number; }
interface RecipeData {
  title?: string;
  name?: string;
  items?: string[];
  ingredients: string[];
  steps: string[];
  why_this_works?: string;
  health_explanation?: string;
  nutrition: { calories: number; protein: number; carbs: number; fat: number; added_sugar?: number | null };
}
interface SwapOption  {
  new_meal_id: number; name: string; items: string[];
  total_calories: number; total_protein: number; total_carbs: number; total_fat: number;
}

// ─── Constants (unchanged) ────────────────────────────────────────────────────
const DAY_ABBR = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MEAL_TYPES = ["breakfast","mid_morning_snack","lunch","evening_snack","dinner","post_dinner_snack"];
const MEAL_TYPE_LABEL: Record<string, string> = {
  breakfast: "Breakfast", mid_morning_snack: "Mid-Morning Snack",
  lunch: "Lunch", evening_snack: "Evening Snack",
  dinner: "Dinner", post_dinner_snack: "Post-Dinner",
};
const MEAL_ORDER = MEAL_TYPES.reduce((acc, t, i) => ({ ...acc, [t]: i }), {} as Record<string, number>);

// ─── Meal type accent colours (wellness palette) ──────────────────────────────
const MEAL_ACCENT: Record<string, { pill: string; dot: string }> = {
  breakfast:         { pill: "bg-amber-100 text-amber-700",    dot: "bg-amber-400"    },
  mid_morning_snack: { pill: "bg-orange-100 text-orange-700",  dot: "bg-orange-400"   },
  lunch:             { pill: "bg-emerald-100 text-emerald-700",dot: "bg-emerald-500"  },
  evening_snack:     { pill: "bg-violet-100 text-violet-700",  dot: "bg-violet-400"   },
  dinner:            { pill: "bg-sky-100 text-sky-700",         dot: "bg-sky-500"      },
  post_dinner_snack: { pill: "bg-gray-100 text-gray-600",      dot: "bg-gray-400"     },
};

// ─── Helpers (unchanged) ──────────────────────────────────────────────────────
const emptyDays = (): DailyMeals => Object.fromEntries(DAY_ABBR.map(d => [d, []]));
function ensureArray(val: unknown): string[] {
  if (Array.isArray(val)) return val as string[];
  if (typeof val === "string" && val.trim()) return val.split("+").map(s => s.trim()).filter(Boolean);
  return [];
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function Toast({ message, type, onClose }: { message: string; type: "success"|"error"; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-lg max-w-sm text-sm font-medium
      ${type === "success" ? "bg-white border-emerald-200 text-emerald-700" : "bg-white border-red-200 text-red-600"}`}>
      {type === "success"
        ? <Check className="w-4 h-4 shrink-0 text-emerald-500" />
        : <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />}
      {message}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function MealCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 animate-pulse">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-5 w-6 bg-gray-100 rounded-full" />
        <div className="h-5 w-28 bg-gray-100 rounded-full" />
      </div>
      <div className="space-y-2 mb-4">
        {[3, 2.5, 2].map((w, i) => <div key={i} className="h-3 bg-gray-100 rounded" style={{ width: `${w * 25}%` }} />)}
      </div>
      <div className="flex gap-2">
        {[1,2,3,4].map(i => <div key={i} className="h-8 flex-1 bg-gray-100 rounded-xl" />)}
      </div>
    </div>
  );
}

// ─── Meal card ────────────────────────────────────────────────────────────────
function MealCard({ meal, isLogged, onLog, onRecipe, onSwap, logging }: {
  meal: MealItem; isLogged: boolean;
  onLog: (m: MealItem) => void; onRecipe: (m: MealItem) => void; onSwap: (m: MealItem) => void;
  logging: boolean;
}) {
  const formattedMeal = formatMeal({
    meal_name: meal.name,
    meal_type: meal.meal_type,
    items: ensureArray(meal.items),
    total_nutrition: {
      calories: meal.total_calories,
      protein_g: meal.total_protein,
      carbs_g: meal.total_carbs,
      fat_g: meal.total_fat,
      fiber_g: meal.total_fiber,
    },
    explanation: meal.insight,
  });

  return (
    <div className={`${isLogged ? "opacity-75" : ""} space-y-1.5`}>
      <MealCardPremium
        meal={formattedMeal}
        mealType={meal.meal_type}
        isLogged={isLogged}
        onLog={() => onLog(meal)}
        onRecipe={() => onRecipe(meal)}
        onSwap={() => onSwap(meal)}
        logging={logging}
        showLogButton={true}
      />
      {((meal.food_portions && meal.food_portions.length > 0) || meal.is_extra_slot) && (
        <div className="bg-white border border-gray-100 rounded-xl px-4 py-2.5 text-xs text-gray-600">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-gray-700">Scaled portions</span>
            {meal.is_extra_slot && (
              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[10px]">
                Added to meet target
              </span>
            )}
          </div>
          {meal.food_portions && meal.food_portions.length > 0 && (
            <ul className="space-y-0.5">
              {meal.food_portions.map((p, idx) => (
                <li key={`${p.food_id}-${idx}`} className="flex justify-between gap-3">
                  <span className="truncate">
                    {p.name}
                    {(p as FoodPortion & { prep_state?: string }).prep_state && (
                      <span className="text-gray-400"> ({(p as FoodPortion & { prep_state?: string }).prep_state})</span>
                    )}
                  </span>
                  <span className="font-mono text-gray-800 shrink-0">{p.grams} g</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Daily summary bar ────────────────────────────────────────────────────────
function DailySummary({ totals }: { totals: DailyTotals }) {
  const pct = Math.min(100, Math.round((totals.calories / (totals.calorieTarget || 2000)) * 100));
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-800">Daily totals</span>
        <span className="text-xs text-gray-400">{totals.calories} / {totals.calorieTarget} kcal</span>
      </div>
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div className="h-full bg-emerald-500 rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Protein", val: totals.protein, cls: "text-blue-600" },
          { label: "Carbs",   val: totals.carbs,   cls: "text-emerald-600" },
          { label: "Fat",     val: totals.fat,     cls: "text-orange-500" },
        ].map(({ label, val, cls }) => (
          <div key={label} className="text-center">
            <p className={`text-sm font-bold ${cls}`}>{Math.round(val)}g</p>
            <p className="text-[10px] text-gray-400 uppercase tracking-wide font-semibold">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Recipe dialog ────────────────────────────────────────────────────────────
function RecipeDialog({ recipe, loading, onClose }: { recipe: RecipeData|null; loading: boolean; onClose: () => void }) {
  if (!loading && !recipe) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white w-full max-w-lg rounded-2xl border border-gray-100 shadow-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-emerald-600" />
            <h2 className="font-bold text-gray-800 text-base">{loading ? "Generating recipe…" : recipe?.title || recipe?.name || "Recipe"}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        {loading ? (
          <div className="flex-1 p-5 space-y-4 animate-pulse">
            {[80,60,90,70,80].map((w,i) => <div key={i} className="h-3 bg-gray-100 rounded" style={{ width: `${w}%` }} />)}
          </div>
        ) : recipe ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Nutrition grid */}
            <div className="grid grid-cols-5 gap-2">
              {[
                { label: "Calories", val: `${Math.round(recipe.nutrition?.calories ?? 0)} kcal`, cls: "bg-emerald-50 text-emerald-700" },
                { label: "Protein",  val: `${Math.round(recipe.nutrition?.protein  ?? 0)} g`,    cls: "bg-blue-50 text-blue-700"       },
                { label: "Carbs",    val: `${Math.round(recipe.nutrition?.carbs    ?? 0)} g`,    cls: "bg-amber-50 text-amber-700"     },
                { label: "Fat",      val: `${Math.round(recipe.nutrition?.fat      ?? 0)} g`,    cls: "bg-orange-50 text-orange-600"   },
                { label: "Added Sugar", val: recipe.nutrition?.added_sugar == null ? "unknown" : `${recipe.nutrition.added_sugar} g`, cls: "bg-gray-50 text-gray-700" },
              ].map(n => (
                <div key={n.label} className={`rounded-xl p-2.5 text-center ${n.cls}`}>
                  <p className="text-[9px] font-bold uppercase tracking-wider opacity-70">{n.label}</p>
                  <p className="text-sm font-bold">{n.val}</p>
                </div>
              ))}
            </div>
            {/* Ingredients */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Ingredients</p>
              <ul className="space-y-1.5">
                {(recipe.ingredients || []).map((ing, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 mt-1.5" />
                    {ing}
                  </li>
                ))}
              </ul>
            </div>
            {/* Steps */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Method</p>
              <ol className="space-y-2">
                {(recipe.steps || []).map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-gray-700">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
            {(recipe.why_this_works || recipe.health_explanation) && (
              <div className="bg-emerald-50 rounded-xl p-4">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-1">Why this works</p>
                <p className="text-sm text-gray-700">{recipe.why_this_works || recipe.health_explanation}</p>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── Swap dialog ──────────────────────────────────────────────────────────────
function SwapDialog({ swapTarget, swapOptions, loading, onConfirm, onClose }: {
  swapTarget: MealItem|null; swapOptions: SwapOption[]; loading: boolean;
  onConfirm: (itemId: number, newMealId: number, newMeal: SwapOption) => void;
  onClose: () => void;
}) {
  if (!swapTarget && !loading) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/30 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white w-full max-w-md rounded-2xl border border-gray-100 shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-gray-800">Swap meal</h2>
            <p className="text-xs text-gray-400 mt-0.5">Choose a replacement that fits your plan</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-gray-100 transition-colors">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 bg-gray-100 rounded-2xl animate-pulse" />
            ))
          ) : swapOptions.length === 0 ? (
            <div className="text-center py-8">
              <RotateCw className="w-8 h-8 text-gray-200 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No alternatives available</p>
            </div>
          ) : swapOptions.map(opt => (
            <button key={opt.new_meal_id}
              onClick={() => swapTarget && onConfirm(swapTarget.item_id, opt.new_meal_id, opt)}
              className="w-full text-left p-3.5 rounded-2xl border border-gray-100 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all group">
              <p className="font-semibold text-sm text-gray-800 group-hover:text-emerald-700 mb-1">
                {ensureArray(opt.items).join(" · ") || opt.name}
              </p>
              <div className="flex gap-3 text-xs text-gray-400">
                <span>{opt.total_calories} kcal</span>
                <span>P {Math.round(opt.total_protein)}g</span>
                <span>C {Math.round(opt.total_carbs)}g</span>
                <span>F {Math.round(opt.total_fat)}g</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function MealPlanPage() {
  const { profile } = useUser();
  const { weeklyPlan, loggedMeals: loggedMealsResponse, isLoading, planError, hasMealPlan, isGenerating, generationError, generatePlan } = useMealPlan();

  const [activeTab, setActiveTab]           = useState<string>("Mon");
  const [swappedMeals, setSwappedMeals]     = useState<Record<number, SwapOption>>({});
  const [localLoggedIds, setLocalLoggedIds] = useState<Set<number>>(new Set());
  const [swapOptions, setSwapOptions]       = useState<SwapOption[]>([]);
  const [swapTarget, setSwapTarget]         = useState<MealItem|null>(null);
  const [recipe, setRecipe]                 = useState<RecipeData|null>(null);
  const [loggingId, setLoggingId]           = useState<number|null>(null);
  const [isLoadingSwaps, setIsLoadingSwaps] = useState(false);
  const [isLoadingRecipe, setIsLoadingRecipe] = useState(false);
  const [toast, setToast]                   = useState<{ message: string; type: "success"|"error" }|null>(null);

  const showToast = useCallback((message: string, type: "success"|"error") => setToast({ message, type }), []);

  const activeMeals = useMemo<DailyMeals>(() => {
    const grouped = emptyDays();
    if (weeklyPlan?.meal_plan_items?.length) {
      weeklyPlan.meal_plan_items.forEach((item) => {
        const dayKey = DAY_ABBR[(item.day_number - 1) % 7] || "Mon";
        const m = item.meals || {};
        const swapped = swappedMeals[item.item_id];
        if (swapped) {
          grouped[dayKey].push({
            meal_id: swapped.new_meal_id, item_id: item.item_id, plan_id: item.plan_id,
            name: swapped.name,
            items: ensureArray(swapped.items || swapped.name),
            meal_type: item.meal_type || m.meal_type || "meal",
            total_calories: swapped.total_calories, total_protein: swapped.total_protein,
            total_carbs: swapped.total_carbs, total_fat: swapped.total_fat,
            total_fiber: m.total_fiber ?? 0, cuisine: m.cuisine || "", insight: "",
          });
        } else {
          const portions = Array.isArray(item.food_portions) && item.food_portions.length > 0
            ? item.food_portions
            : undefined;
          const sum = portions
            ? portions.reduce(
                (acc, p) => ({
                  cal: acc.cal + Number(p.calories || 0),
                  pro: acc.pro + Number(p.protein_g || 0),
                  carb: acc.carb + Number(p.carbs_g || 0),
                  fat: acc.fat + Number(p.fat_g || 0),
                  fib: acc.fib + Number(p.fiber_g || 0),
                }),
                { cal: 0, pro: 0, carb: 0, fat: 0, fib: 0 }
              )
            : null;
          grouped[dayKey].push({
            meal_id: m.meal_id ?? item.meal_id, item_id: item.item_id, plan_id: item.plan_id,
            name: m.name || "",
            items: portions
              ? portions.map((p) => p.name)
              : Array.isArray(m.item_names)
                ? m.item_names.map((i) => typeof i === "string" ? i : String(i))
                : ensureArray(m.name),
            meal_type: item.meal_type || m.meal_type || "meal",
            food_portions: portions,
            is_extra_slot: Boolean(item.is_extra_slot),
            total_calories: sum ? Math.round(sum.cal) : (m.total_calories ?? 0),
            total_protein: sum ? Math.round(sum.pro * 10) / 10 : (m.total_protein ?? 0),
            total_carbs: sum ? Math.round(sum.carb * 10) / 10 : (m.total_carbs ?? m.carbs ?? 0),
            total_fat: sum ? Math.round(sum.fat * 10) / 10 : (m.total_fat ?? 0),
            total_fiber: sum ? Math.round(sum.fib * 10) / 10 : (m.total_fiber ?? 0),
            cuisine: m.cuisine || "", insight: m.insight || "",
          });
        }
      });
      DAY_ABBR.forEach(day => {
        grouped[day].sort((a, b) => (MEAL_ORDER[a.meal_type] ?? 99) - (MEAL_ORDER[b.meal_type] ?? 99));
      });
    }
    return grouped;
  }, [weeklyPlan, swappedMeals]);

  const loggedMeals = useMemo<Set<number>>(() => {
    const ids = new Set<number>(localLoggedIds);
    if (loggedMealsResponse?.logs?.length) {
      loggedMealsResponse.logs.forEach((m) => ids.add(Number(m.meal_id)));
    }
    return ids;
  }, [loggedMealsResponse, localLoggedIds]);

  const dailyTotals = useMemo<DailyTotals>(() => {
    const meals = activeMeals[activeTab] || [];
    const totals = meals.reduce((acc, m) => ({
      calories: acc.calories + m.total_calories, protein: acc.protein + m.total_protein,
      carbs: acc.carbs + m.total_carbs,           fat: acc.fat + m.total_fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
    const calorieTarget = Number(weeklyPlan?.calorie_target || profile?.calorie_target || 2000);
    return { ...totals, calorieTarget };
  }, [activeMeals, activeTab, weeklyPlan, profile]);

  const handleLog = useCallback(async (meal: MealItem) => {
    if (loggedMeals.has(meal.meal_id)) return;
    setLoggingId(meal.meal_id);
    try {
      await logMeal(meal.meal_id);
      setLocalLoggedIds(prev => new Set([...prev, meal.meal_id]));
      showToast("Meal logged!", "success");
    } catch { showToast("Failed to log meal.", "error"); }
    finally   { setLoggingId(null); }
  }, [loggedMeals, showToast]);

  const handleRecipe = useCallback(async (meal: MealItem) => {
    setRecipe(null); setIsLoadingRecipe(true);
    try { const res = await generateRecipe(meal.meal_id); setRecipe(res as unknown as RecipeData); }
    catch { showToast("Could not generate recipe.", "error"); }
    finally { setIsLoadingRecipe(false); }
  }, [showToast]);

  const handleSwapOpen = useCallback(async (meal: MealItem) => {
    setSwapTarget(meal); setSwapOptions([]); setIsLoadingSwaps(true);
    try { const res = await getSwapOptions(meal.meal_id, meal.meal_type); setSwapOptions(Array.isArray(res) ? res : []); }
    catch { showToast("Could not load swap options.", "error"); }
    finally { setIsLoadingSwaps(false); }
  }, [showToast]);

  const handleSwapConfirm = useCallback(async (itemId: number, newMealId: number, newMeal: SwapOption) => {
    try {
      await confirmSwap(itemId, newMealId);
      setSwappedMeals(prev => ({ ...prev, [itemId]: newMeal }));
      setSwapTarget(null);
      showToast("Meal swapped!", "success");
    } catch { showToast("Failed to swap meal.", "error"); }
  }, [showToast]);

  const currentMeals = activeMeals[activeTab] || [];

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50 flex font-sans">
        <Sidebar activePage="meal-plan" />

        <main className="flex-1 md:ml-55 p-4 sm:p-6 lg:p-10">
          <div className="max-w-2xl mx-auto">

            {/* ── Header ──────────────────────────────────────────────────── */}
            <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl font-bold text-gray-800 tracking-tight">Weekly Meal Plan</h1>
                <p className="text-xs text-gray-400 mt-0.5">Personalised, condition-aware meals for the week.</p>
              </div>
              {!isLoading && (
                <button
                  onClick={() => { void generatePlan(); }}
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
                  {isGenerating ? "Generating…" : hasMealPlan ? "Regenerate Plan" : "Generate Plan"}
                </button>
              )}
            </header>

            {/* ── Day tabs ─────────────────────────────────────────────────── */}
            <div className="flex gap-1 mb-5 bg-white border border-gray-100 shadow-sm p-1 rounded-2xl overflow-x-auto">
              {DAY_ABBR.map(day => (
                <button key={day} onClick={() => setActiveTab(day)}
                  className={`flex-1 min-w-11 py-2 px-1 rounded-xl text-xs font-bold transition-all
                    ${activeTab === day
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-gray-400 hover:text-gray-700"}`}>
                  {day}
                </button>
              ))}
            </div>

            {!isLoading && (() => {
              const dayNum = DAY_ABBR.indexOf(activeTab as typeof DAY_ABBR[number]) + 1;
              const dayMsgs = Array.isArray(weeklyPlan?.daily_warnings)
                ? (weeklyPlan.daily_warnings as string[]).filter(w => w.startsWith(`Day ${dayNum}:`))
                : [];
              const isUnmet = weeklyPlan?.plan_status === 'needs_attention' || dayMsgs.length > 0;
              return (
                <>
                  {isUnmet && dayMsgs.length > 0 && (
                    <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-900 space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                        {activeTab} cannot be shown as a normal valid plan
                      </p>
                      <p className="text-red-800">
                        The following target(s) could not be met within realistic portion bounds and guideline limits:
                      </p>
                      {dayMsgs.map((msg, i) => <p key={i}>• {msg}</p>)}
                    </div>
                  )}
                  {typeof weeklyPlan?.added_sugar_notice === 'string' && weeklyPlan.added_sugar_notice && (
                    <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
                      <p className="font-semibold flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        Unverifiable limit
                      </p>
                      <p>{weeklyPlan.added_sugar_notice}</p>
                    </div>
                  )}
                </>
              );
            })()}

            {/* ── Errors ──────────────────────────────────────────────────── */}
            {planError === "no_plan" && !isLoading ? (
              <EmptyState
                title="No Meal Plan Yet"
                description="Generate your first personalized 7-day meal plan to get started."
                action={{ label: hasMealPlan ? "Regenerate Plan" : "Generate Plan", onClick: () => { void generatePlan(); } }}
                loading={isGenerating}
              />
            ) : planError === "error" && !isLoading ? (
              <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-2xl p-4 mb-5">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-700 mb-1">Could not load your meal plan</p>
                  <button onClick={() => { void generatePlan(); }} disabled={isGenerating}
                    className="mt-2 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                    {isGenerating ? "Generating…" : "Generate Plan"}
                  </button>
                </div>
              </div>
            ) : null}

            {generationError && !isLoading && (
              <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {generationError}
              </p>
            )}

            {/* ── Daily macro summary ──────────────────────────────────────── */}
            {!isLoading && !planError && currentMeals.length > 0 && (
              <DailySummary totals={dailyTotals} />
            )}

            {/* ── Meal cards ───────────────────────────────────────────────── */}
            <div className="space-y-3">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => <MealCardSkeleton key={i} />)
              ) : currentMeals.length === 0 && !planError ? (
                <div className="text-center py-12 text-gray-300">
                  <Clock className="w-10 h-10 mx-auto mb-3" />
                  <p className="font-medium text-gray-400 text-sm">No meals for {activeTab}</p>
                </div>
              ) : (
                currentMeals.map(meal => (
                  <MealCard
                    key={meal.item_id}
                    meal={meal}
                    isLogged={loggedMeals.has(meal.meal_id)}
                    logging={loggingId === meal.meal_id}
                    onLog={handleLog}
                    onRecipe={handleRecipe}
                    onSwap={handleSwapOpen}
                  />
                ))
              )}
            </div>
          </div>
        </main>

        <RecipeDialog recipe={recipe} loading={isLoadingRecipe}
          onClose={() => { setRecipe(null); setIsLoadingRecipe(false); }} />
        <SwapDialog swapTarget={swapTarget} swapOptions={swapOptions} loading={isLoadingSwaps}
          onConfirm={handleSwapConfirm} onClose={() => setSwapTarget(null)} />
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </div>
    </AuthGuard>
  );
}