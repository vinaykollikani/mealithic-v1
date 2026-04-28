"use client";

// frontend/src/app/meal-plan/page.tsx
// FIXED:
//  - All mock data (MEAL_DATA, SWAP_OPTIONS, RECIPE_DETAIL) removed
//  - Day key mismatch fixed (Mon/Tue/... used consistently)
//  - Carbs (c) field correctly mapped from total_carbs
//  - availableSwaps initializes as [] not mock data
//  - Meal display renders items[] not a single meal.name
//  - Skeleton loaders replace blank loading state
//  - AI insights displayed under each meal card

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  RotateCw,
  X,
  Check,
  AlertCircle,
  ChevronRight,
  Sparkles,
  Clock,
  Zap,
  ChefHat,
  Info,
  Loader2,
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import AuthGuard from "@/components/AuthGuard";
import EmptyState from "@/components/EmptyState";
import {
  generateRecipe,
  getSwapOptions,
  confirmSwap,
  getWeeklyPlan,
  logMeal,
  getLoggedMeals,
} from "@/services/api";
import { useUser } from "@/context/UserContext";

// ─── TYPES ────────────────────────────────────────────────────────────────────

interface MealItem {
  meal_id: number;
  item_id: number;
  plan_id: number;
  name: string;
  items: string[]; // multi-item array — the real display data
  meal_type: string;
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  total_fiber?: number;
  cuisine?: string;
  insight?: string; // AI-generated insight
}

interface DailyMeals {
  [day: string]: MealItem[];
}

interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  calorieTarget: number;
}

interface RecipeData {
  name: string;
  items: string[];
  ingredients: string[];
  steps: string[];
  health_explanation: string;
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

interface SwapOption {
  new_meal_id: number;
  name: string;
  items: string[];
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const DAY_ABBR = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MEAL_TYPES = [
  "breakfast",
  "mid_morning_snack",
  "lunch",
  "evening_snack",
  "dinner",
  "post_dinner_snack",
];

const MEAL_TYPE_LABEL: Record<string, string> = {
  breakfast: "Breakfast",
  mid_morning_snack: "Mid-Morning Snack",
  lunch: "Lunch",
  evening_snack: "Evening Snack",
  dinner: "Dinner",
  post_dinner_snack: "Post-Dinner Snack",
};

const MEAL_TYPE_COLOR: Record<string, string> = {
  breakfast: "bg-amber-50 border-amber-200 text-amber-800",
  mid_morning_snack: "bg-orange-50 border-orange-200 text-orange-700",
  lunch: "bg-teal-50 border-teal-200 text-teal-800",
  evening_snack: "bg-purple-50 border-purple-200 text-purple-700",
  dinner: "bg-blue-50 border-blue-200 text-blue-800",
  post_dinner_snack: "bg-gray-50 border-gray-200 text-gray-700",
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const emptyDays = (): DailyMeals =>
  Object.fromEntries(DAY_ABBR.map((d) => [d, []]));

function ensureArray(val: unknown): string[] {
  if (Array.isArray(val)) return val as string[];
  if (typeof val === "string" && val.trim())
    return val
      .split("+")
      .map((s) => s.trim())
      .filter(Boolean);
  return [];
}

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

function Toast({
  message,
  type,
  onClose,
}: {
  message: string;
  type: "success" | "error";
  onClose: () => void;
}) {
  React.useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg max-w-sm text-sm font-medium
      ${type === "success" ? "bg-card border-border text-secondary" : "bg-card border-red-200 text-red-700"}`}
    >
      {type === "success" ? (
        <Check className="w-4 h-4 shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 shrink-0" />
      )}
      {message}
    </div>
  );
}

function MacroPill({
  label,
  value,
  unit,
  color,
}: {
  label: string;
  value: number;
  unit: string;
  color: string;
}) {
  return (
    <div
      className={`flex flex-col items-center px-3 py-1.5 rounded-lg border text-center min-w-[60px] ${color}`}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">
        {label}
      </span>
      <span className="text-sm font-bold leading-tight">
        {Math.round(value)}
        {unit}
      </span>
    </div>
  );
}

// Skeleton for a single meal card
function MealCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 animate-pulse">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-5 w-24 bg-muted rounded-full" />
      </div>
      <div className="space-y-2 mb-3">
        <div className="h-3 bg-muted rounded w-3/4" />
        <div className="h-3 bg-muted rounded w-1/2" />
        <div className="h-3 bg-muted rounded w-2/3" />
      </div>
      <div className="flex gap-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-10 w-16 bg-muted rounded-lg" />
        ))}
      </div>
    </div>
  );
}

// Full meal card
function MealCard({
  meal,
  isLogged,
  onLog,
  onRecipe,
  onSwap,
  logging,
}: {
  meal: MealItem;
  isLogged: boolean;
  onLog: (meal: MealItem) => void;
  onRecipe: (meal: MealItem) => void;
  onSwap: (meal: MealItem) => void;
  logging: boolean;
}) {
  const typeColor =
    MEAL_TYPE_COLOR[meal.meal_type] ||
    "bg-gray-50 border-gray-200 text-gray-700";
  const typeLabel = MEAL_TYPE_LABEL[meal.meal_type] || meal.meal_type;

  return (
    <div
      className={`rounded-2xl border border-border bg-card p-4 transition-all hover:shadow-md hover:border-primary/40
      ${isLogged ? "opacity-75" : ""}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold uppercase tracking-wide ${typeColor}`}
        >
          <Zap className="w-3 h-3" />
          {typeLabel}
        </span>
        <span className="text-xs text-foreground-muted font-medium">
          {meal.total_calories} kcal
        </span>
      </div>

      {/* Meal items — the core multi-item display */}
      <ul className="space-y-1 mb-3">
        {ensureArray(meal.items).map((item, idx) => (
          <li
            key={idx}
            className="flex items-center gap-2 text-sm text-foreground"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-0.5" />
            {item}
          </li>
        ))}
      </ul>

      {/* Macros */}
      <div className="flex gap-1.5 mb-3 flex-wrap">
        <MacroPill
          label="Protein"
          value={meal.total_protein}
          unit="g"
          color="bg-blue-50 border-blue-200 text-blue-800"
        />
        <MacroPill
          label="Carbs"
          value={meal.total_carbs}
          unit="g"
          color="bg-amber-50 border-amber-200 text-amber-800"
        />
        <MacroPill
          label="Fat"
          value={meal.total_fat}
          unit="g"
          color="bg-purple-50 border-purple-200 text-purple-700"
        />
        {meal.total_fiber != null && meal.total_fiber > 0 && (
          <MacroPill
            label="Fiber"
            value={meal.total_fiber}
            unit="g"
            color="bg-green-50 border-green-200 text-green-800"
          />
        )}
      </div>

      {/* AI Insight */}
      {meal.insight && (
        <div className="mb-3 flex gap-2 bg-muted/60 rounded-xl p-3">
          <Sparkles className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
          <p className="text-[12px] text-foreground-muted leading-relaxed">
            {meal.insight}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <button
          onClick={() => onLog(meal)}
          disabled={isLogged || logging}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all
            ${
              isLogged
                ? "bg-secondary/20 text-secondary cursor-default"
                : "bg-primary text-white hover:bg-primary/90 active:scale-95"
            }`}
        >
          {logging ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Check className="w-3 h-3" />
          )}
          {isLogged ? "Logged" : "Log meal"}
        </button>

        <button
          onClick={() => onRecipe(meal)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted text-foreground text-xs font-semibold
            hover:bg-muted/80 active:scale-95 transition-all"
        >
          <ChefHat className="w-3 h-3" />
          Recipe
        </button>

        <button
          onClick={() => onSwap(meal)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted text-foreground text-xs font-semibold
            hover:bg-muted/80 active:scale-95 transition-all ml-auto"
        >
          <RotateCw className="w-3 h-3" />
          Swap
        </button>
      </div>
    </div>
  );
}

// ─── RECIPE DIALOG ────────────────────────────────────────────────────────────

function RecipeDialog({
  recipe,
  loading,
  onClose,
}: {
  recipe: RecipeData | null;
  loading: boolean;
  onClose: () => void;
}) {
  if (!loading && !recipe) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-primary" />
            <h2 className="font-bold text-foreground text-base">
              {loading ? "Generating recipe…" : recipe?.name || "Recipe"}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4 text-foreground-muted" />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 p-5 space-y-4 animate-pulse">
            {[120, 80, 100, 80, 90].map((w, i) => (
              <div
                key={i}
                className={`h-3 bg-muted rounded`}
                style={{ width: `${w}%` }}
              />
            ))}
          </div>
        ) : recipe ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Meal items summary */}
            {recipe.items.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted mb-2">
                  Components
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {recipe.items.map((item, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Nutrition */}
            <div className="grid grid-cols-4 gap-2">
              {[
                {
                  label: "Calories",
                  value: recipe.nutrition.calories,
                  unit: "kcal",
                },
                {
                  label: "Protein",
                  value: recipe.nutrition.protein,
                  unit: "g",
                },
                { label: "Carbs", value: recipe.nutrition.carbs, unit: "g" },
                { label: "Fat", value: recipe.nutrition.fat, unit: "g" },
              ].map((n) => (
                <div
                  key={n.label}
                  className="bg-muted rounded-xl p-2.5 text-center"
                >
                  <p className="text-[10px] text-foreground-muted font-semibold uppercase">
                    {n.label}
                  </p>
                  <p className="text-sm font-bold text-foreground">
                    {Math.round(n.value)}
                    {n.unit}
                  </p>
                </div>
              ))}
            </div>

            {/* Ingredients */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted mb-2">
                Ingredients
              </p>
              <ul className="space-y-1.5">
                {recipe.ingredients.map((ing, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-foreground"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                    {ing}
                  </li>
                ))}
              </ul>
            </div>

            {/* Steps */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-foreground-muted mb-2">
                Method
              </p>
              <ol className="space-y-2">
                {recipe.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-foreground">
                    <span
                      className="w-5 h-5 rounded-full bg-primary/15 text-primary text-[11px] font-bold
                      flex items-center justify-center shrink-0 mt-0.5"
                    >
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            {/* Health explanation */}
            {recipe.health_explanation && (
              <div className="flex gap-2 bg-secondary/10 rounded-xl p-3.5">
                <Info className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <p className="text-sm text-foreground leading-relaxed">
                  {recipe.health_explanation}
                </p>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── SWAP DIALOG ──────────────────────────────────────────────────────────────

function SwapDialog({
  swapTarget,
  swapOptions,
  loading,
  onConfirm,
  onClose,
}: {
  swapTarget: MealItem | null;
  swapOptions: SwapOption[];
  loading: boolean;
  onConfirm: (itemId: number, newMealId: number, newMeal: SwapOption) => void;
  onClose: () => void;
}) {
  if (!swapTarget) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div>
            <h2 className="font-bold text-foreground">Swap meal</h2>
            <p className="text-xs text-foreground-muted mt-0.5">
              Choose a replacement that fits your plan
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4 text-foreground-muted" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
            ))
          ) : swapOptions.length === 0 ? (
            <div className="text-center py-8">
              <RotateCw className="w-8 h-8 text-foreground-muted mx-auto mb-2" />
              <p className="text-sm text-foreground-muted">
                No alternatives available
              </p>
            </div>
          ) : (
            swapOptions.map((option) => (
              <button
                key={option.new_meal_id}
                onClick={() =>
                  onConfirm(swapTarget.item_id, option.new_meal_id, option)
                }
                className="w-full text-left p-3.5 rounded-xl border border-border hover:border-primary
                  hover:bg-primary/5 transition-all group"
              >
                <p className="font-semibold text-sm text-foreground group-hover:text-primary mb-1">
                  {ensureArray(option.items).join(" + ") || option.name}
                </p>
                <div className="flex gap-3 text-xs text-foreground-muted">
                  <span>{option.total_calories} kcal</span>
                  <span>P: {Math.round(option.total_protein)}g</span>
                  <span>C: {Math.round(option.total_carbs)}g</span>
                  <span>F: {Math.round(option.total_fat)}g</span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ─── DAILY MACRO SUMMARY ─────────────────────────────────────────────────────

function DailySummary({ totals }: { totals: DailyTotals }) {
  const pct = Math.min(
    100,
    Math.round((totals.calories / totals.calorieTarget) * 100),
  );

  return (
    <div className="bg-card rounded-2xl border border-border p-4 mb-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-bold text-foreground">
          Today's totals
        </span>
        <span className="text-xs text-foreground-muted">
          {totals.calories} / {totals.calorieTarget} kcal
        </span>
      </div>
      <div className="w-full h-2 bg-muted rounded-full mb-3 overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-wide text-foreground-muted font-semibold">
            Protein
          </p>
          <p className="text-sm font-bold text-foreground">
            {Math.round(totals.protein)}g
          </p>
        </div>
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-wide text-foreground-muted font-semibold">
            Carbs
          </p>
          <p className="text-sm font-bold text-foreground">
            {Math.round(totals.carbs)}g
          </p>
        </div>
        <div className="text-center">
          <p className="text-[10px] uppercase tracking-wide text-foreground-muted font-semibold">
            Fat
          </p>
          <p className="text-sm font-bold text-foreground">
            {Math.round(totals.fat)}g
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function MealPlanPage() {
  const router = useRouter();
  const { profile } = useUser();
  const [activeTab, setActiveTab] = useState<string>("Mon");
  // FIXED: Initialize as empty object, not mock data
  const [activeMeals, setActiveMeals] = useState<DailyMeals>(emptyDays());
  // FIXED: Initialize as empty array, not mock SWAP_OPTIONS
  const [swapOptions, setSwapOptions] = useState<SwapOption[]>([]);
  const [swapTarget, setSwapTarget] = useState<MealItem | null>(null);
  const [recipe, setRecipe] = useState<RecipeData | null>(null);
  const [loggedMeals, setLoggedMeals] = useState<Set<number>>(new Set());
  const [loggingId, setLoggingId] = useState<number | null>(null);
  const [dailyTotals, setDailyTotals] = useState<DailyTotals>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    calorieTarget: 2000,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSwaps, setIsLoadingSwaps] = useState(false);
  const [isLoadingRecipe, setIsLoadingRecipe] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error") => {
      setToast({ message, type });
    },
    [],
  );

  // ── Load initial data ──────────────────────────────────────────────────────
  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!activeMeals[activeTab]?.length) {
        setIsLoading(true);
      }
      setPlanError(null);

      try {
        // Fetch in parallel — FIXED: no redundant sequential calls
        const [weeklyRes, loggedRes] = await Promise.all([
          getWeeklyPlan(),
          getLoggedMeals(),
        ]);

        if (cancelled) return;

        const weekly = weeklyRes.data?.data || weeklyRes.data;
        const logged = loggedRes.data?.data || loggedRes.data;

        // Group by day — FIXED: use DAY_ABBR keys consistently
        if (weekly?.meal_plan_items?.length > 0) {
          const grouped = emptyDays();

          weekly.meal_plan_items.forEach((item: any) => {
            // day_number is 1-based; DAY_ABBR is 0-indexed
            const dayKey = DAY_ABBR[(item.day_number - 1) % 7] || "Mon";
            const m = item.meals || {};

            grouped[dayKey].push({
              meal_id: m.meal_id,
              item_id: item.item_id,
              plan_id: item.plan_id,
              name: m.name || "",
              // FIXED: use structured items[] from backend
              items: Array.isArray(m.items)
                ? m.items.map((i: any) => (typeof i === "string" ? i : i.name))
                : ensureArray(m.name),
              meal_type: item.meal_type || m.meal_type || "meal",
              total_calories: m.total_calories ?? 0,
              total_protein: m.total_protein ?? 0,
              total_carbs: m.total_carbs ?? m.carbs ?? 0,
              total_fat: m.total_fat ?? 0,
              total_fiber: m.total_fiber ?? 0,
              cuisine: m.cuisine || "",
              insight: m.insight || "",
            });
          });

          // Sort meals within each day by natural meal order
          const ORDER = MEAL_TYPES.reduce(
            (acc, t, i) => ({ ...acc, [t]: i }),
            {} as Record<string, number>,
          );
          DAY_ABBR.forEach((day) => {
            grouped[day].sort(
              (a, b) => (ORDER[a.meal_type] ?? 99) - (ORDER[b.meal_type] ?? 99),
            );
          });

          setActiveMeals(grouped);
        } else {
          setPlanError("no_plan");
        }

        // Calorie target from profile handled via useEffect

        // Restore logged meals
        if (logged?.meals?.length > 0) {
          setLoggedMeals(
            new Set(logged.meals.map((m: any) => m.meal_id as number)),
          );
        }
      } catch (err: any) {
        if (!cancelled) {
          if (err?.response?.status === 404) {
            setPlanError("no_plan");
          } else {
            setPlanError("error");
          }
          console.error("[MealPlan] load error:", err?.message);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Recalculate daily totals when tab or meals change ──────────────────────
  React.useEffect(() => {
    const meals = activeMeals[activeTab] || [];
    const totals = meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.total_calories,
        protein: acc.protein + m.total_protein,
        carbs: acc.carbs + m.total_carbs, // FIXED: was reading m.c (undefined)
        fat: acc.fat + m.total_fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
    setDailyTotals((prev) => ({ ...prev, ...totals }));
  }, [activeMeals, activeTab]);

  React.useEffect(() => {
    if (profile?.calorie_target) {
      setDailyTotals((prev) => ({
        ...prev,
        calorieTarget: profile.calorie_target,
      }));
    }
  }, [profile]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleLog = useCallback(
    async (meal: MealItem) => {
      if (loggedMeals.has(meal.meal_id)) return;
      setLoggingId(meal.meal_id);
      try {
        await logMeal(meal.meal_id);
        setLoggedMeals((prev) => new Set([...prev, meal.meal_id]));
        showToast("Meal logged successfully!", "success");
      } catch {
        showToast("Failed to log meal. Try again.", "error");
      } finally {
        setLoggingId(null);
      }
    },
    [loggedMeals, showToast],
  );

  const handleRecipe = useCallback(
    async (meal: MealItem) => {
      setRecipe(null);
      setIsLoadingRecipe(true);
      try {
        const res = await generateRecipe(meal.meal_id);
        setRecipe(res.data);
      } catch {
        showToast("Could not generate recipe. Try again.", "error");
      } finally {
        setIsLoadingRecipe(false);
      }
    },
    [showToast],
  );

  const handleSwapOpen = useCallback(
    async (meal: MealItem) => {
      setSwapTarget(meal);
      // FIXED: clear previous options and fetch fresh ones (not mock data)
      if (swapOptions.length === 0) {
        setSwapOptions([]);
      }
      setIsLoadingSwaps(true);
      try {
        const res = await getSwapOptions(meal.meal_id, meal.meal_type);
        setSwapOptions(res.data || []);
      } catch {
        showToast("Could not load swap options.", "error");
      } finally {
        setIsLoadingSwaps(false);
      }
    },
    [showToast],
  );

  const handleSwapConfirm = useCallback(
    async (itemId: number, newMealId: number, newMeal: SwapOption) => {
      try {
        await confirmSwap(itemId, newMealId);

        // Optimistically update the UI
        setActiveMeals((prev) => {
          const updated = { ...prev };
          updated[activeTab] = updated[activeTab].map((m) =>
            m.item_id === itemId
              ? {
                  ...m,
                  meal_id: newMeal.new_meal_id,
                  name: newMeal.name,
                  items: ensureArray(newMeal.items || newMeal.name),
                  total_calories: newMeal.total_calories,
                  total_protein: newMeal.total_protein,
                  total_carbs: newMeal.total_carbs,
                  total_fat: newMeal.total_fat,
                  insight: "",
                }
              : m,
          );
          return updated;
        });

        setSwapTarget(null);
        showToast("Meal swapped successfully!", "success");
      } catch {
        showToast("Failed to swap meal. Try again.", "error");
      }
    },
    [activeTab, showToast],
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  const currentMeals = activeMeals[activeTab] || [];

  return (
    <AuthGuard>
      <div className="min-h-screen bg-transparent flex font-sans text-foreground">
        <Sidebar activePage="meal-plan" />

        <main className="flex-1 md:ml-[220px] p-4 sm:p-6 lg:p-10">
          <div className="max-w-2xl mx-auto">
            {/* Page header */}
            <header className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Weekly Meal Plan
              </h1>
              <p className="text-sm text-foreground-muted mt-1">
                Your personalised, condition-aware meals for the week.
              </p>
            </header>

            {/* Day tabs */}
            <div className="flex gap-1 mb-5 bg-muted p-1 rounded-xl overflow-x-auto">
              {DAY_ABBR.map((day) => (
                <button
                  key={day}
                  onClick={() => setActiveTab(day)}
                  className={`flex-1 min-w-[44px] py-2 px-1 rounded-lg text-xs font-bold transition-all
                    ${
                      activeTab === day
                        ? "bg-card text-foreground shadow-sm"
                        : "text-foreground-muted hover:text-foreground"
                    }`}
                >
                  {day}
                </button>
              ))}
            </div>

            {/* Error state */}
            {planError === "no_plan" && !isLoading ? (
              <EmptyState
                title="No Meal Plan Yet"
                description="Generate your first personalized 7-day meal plan to get started."
                action={{
                  label: "Generate Plan",
                  onClick: () => router.push("/generate"),
                }}
              />
            ) : planError === "error" && !isLoading ? (
              <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-2xl p-4 mb-5 text-red-700">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold mb-1">No plan loaded</p>
                  <p className="text-sm text-red-700/80">
                    Could not load your meal plan. Please refresh the page.
                  </p>
                </div>
              </div>
            ) : null}

            {/* Daily macro summary — only when data loaded */}
            {!isLoading && !planError && currentMeals.length > 0 && (
              <DailySummary totals={dailyTotals} />
            )}

            {/* Meal cards */}
            <div className="space-y-3">
              {isLoading ? (
                // Skeleton loaders — no blank screen
                Array.from({ length: 3 }).map((_, i) => (
                  <MealCardSkeleton key={i} />
                ))
              ) : currentMeals.length === 0 && !planError ? (
                <div className="text-center py-12 text-foreground-muted">
                  <Clock className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No meals for {activeTab}</p>
                </div>
              ) : (
                currentMeals.map((meal) => (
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

        {/* Dialogs */}
        <RecipeDialog
          recipe={recipe}
          loading={isLoadingRecipe}
          onClose={() => {
            setRecipe(null);
            setIsLoadingRecipe(false);
          }}
        />
        <SwapDialog
          swapTarget={swapTarget}
          swapOptions={swapOptions}
          loading={isLoadingSwaps}
          onConfirm={handleSwapConfirm}
          onClose={() => setSwapTarget(null)}
        />

        {/* Toast */}
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </AuthGuard>
  );
}
