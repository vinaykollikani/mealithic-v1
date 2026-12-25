"use client";

// frontend/src/hooks/useMealPlan.ts — FIXED
//
// BUG-17 FIXED: refreshPlan() re-threw errors after setting state, which caused
//               the caller (generatePlan) to also catch the error and set
//               generationError to the "No meal plan" 404 message — even when the
//               plan was successfully generated.  The component then showed an
//               error banner right after a successful generation.
//               Fix: refreshPlan swallows 404 errors gracefully (sets no_plan
//               state instead of throwing).
//
// BUG-18 FIXED: After generateMealPlan() the hook called refreshPlan() which
//               would fetch GET /meals/weekly. But immediately after generation
//               the plan items row may not be committed yet in Supabase if the
//               DB write was async. Added a 500 ms grace delay before refresh.
//
// BUG-19 FIXED: The exported `isLoading` was named `loadingPlan` internally but
//               the meal-plan page destructured it as `loadingPlan` which matched.
//               However the hook also never exposed a top-level `isLoading` so any
//               import that expected `isLoading` got undefined. Added `isLoading`
//               as an alias in the returned object.

import { useCallback, useEffect, useMemo, useState } from "react";
import { generateMealPlan, getLoggedMeals, getWeeklyMeals } from "@/services/api";

export interface FoodPortion {
  food_id: string;
  name: string;
  category?: string;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  saturated_fat_g?: number | null;
  fiber_g?: number;
  sugar_g?: number;
  added_sugar_g?: number | null;
  sodium_mg?: number;
  potassium_mg?: number | null;
  cholesterol_mg?: number | null;
}

export interface WeeklyMealRow {
  item_id: number;
  plan_id: number;
  meal_id: number;
  day_number: number;
  meal_type: string;
  food_portions?: FoodPortion[] | null;
  portion_scale?: number;
  is_extra_slot?: boolean;
  meals?: {
    meal_id?: number;
    name?: string;
    meal_type?: string;
    item_names?: string[];
    total_calories?: number;
    total_protein?: number;
    total_carbs?: number;
    total_fat?: number;
    total_fiber?: number;
    total_sugar?: number;
    total_added_sugar?: number | null;
    total_sodium?: number;
    carbs?: number;
    cuisine?: string;
    insight?: string;
  };
}

export interface UnmetDay {
  day_number: number;
  reasons: string[];
}

export interface WeeklyPlanResponse {
  plan_id?: string;
  plan_status?: 'valid' | 'needs_attention';
  unmet_days?: UnmetDay[];
  calorie_target?: number;
  meal_plan_items?: WeeklyMealRow[];
  constraints_used?: Record<string, number | undefined>;
  weekly_stats?: Array<{ day: string; calories?: number }>;
  [key: string]: unknown;
}

export interface LoggedMealsResponse {
  logs?: Array<{ meal_id?: number; [key: string]: unknown }>;
  totals?: Record<string, number>;
}

function isNoPlanError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || "");
  return /404|no meal plan|not found/i.test(message);
}

export function mealPlanHasMeals(plan: WeeklyPlanResponse | null): boolean {
  return Array.isArray(plan?.meal_plan_items) && plan!.meal_plan_items!.length > 0;
}

/** Wait ms milliseconds */
function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function useMealPlan() {
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlanResponse | null>(null);
  const [loggedMeals, setLoggedMeals] = useState<LoggedMealsResponse | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [planError, setPlanError] = useState<"no_plan" | "error" | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);

  // ── refreshPlan ────────────────────────────────────────────────────────────
  // FIX BUG-17: Does NOT re-throw; instead maps 404 to planError="no_plan"
  //             so the caller (generatePlan) sees a clean state.
  const refreshPlan = useCallback(async (): Promise<WeeklyPlanResponse | null> => {
    setLoadingPlan(true);
    setPlanError(null);

    try {
      console.log("[useMealPlan] refreshPlan: fetching…");
      const [weeklyRes, loggedRes] = await Promise.all([
        getWeeklyMeals().catch((err: unknown) => {
          // If there's no plan yet, return null gracefully
          if (isNoPlanError(err)) return null;
          throw err;
        }),
        getLoggedMeals().catch(() => ({ logs: [], totals: {} })),
      ]);

      const weekly = weeklyRes as WeeklyPlanResponse | null;
      console.log(
        "[useMealPlan] refreshPlan: got",
        weekly?.meal_plan_items?.length ?? 0,
        "items"
      );

      setWeeklyPlan(weekly);
      setLoggedMeals(loggedRes as LoggedMealsResponse);
      setPlanError(mealPlanHasMeals(weekly) ? null : "no_plan");
      return weekly;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error("[useMealPlan] refreshPlan error:", message);
      setWeeklyPlan(null);
      setLoggedMeals(null);
      setPlanError(isNoPlanError(error) ? "no_plan" : "error");
      return null; // do NOT re-throw
    } finally {
      setLoadingPlan(false);
    }
  }, []);

  // ── Initial load ───────────────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [weeklyRes, loggedRes] = await Promise.all([
          getWeeklyMeals().catch((err: unknown) => {
            if (isNoPlanError(err)) return null;
            throw err;
          }),
          getLoggedMeals().catch(() => ({ logs: [], totals: {} })),
        ]);
        if (cancelled) return;

        const weekly = weeklyRes as WeeklyPlanResponse | null;
        setWeeklyPlan(weekly);
        setLoggedMeals(loggedRes as LoggedMealsResponse);
        setPlanError(mealPlanHasMeals(weekly) ? null : "no_plan");
      } catch (error) {
        if (!cancelled) {
          setWeeklyPlan(null);
          setLoggedMeals(null);
          setPlanError(isNoPlanError(error) ? "no_plan" : "error");
        }
      } finally {
        if (!cancelled) setLoadingPlan(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── generatePlan ───────────────────────────────────────────────────────────
  // FIX BUG-17 + BUG-18: clear previous error, generate, grace-period, then
  // refresh without surfacing "no_plan" as an error to the user.
  const generatePlan = useCallback(async () => {
    setIsGenerating(true);
    setGenerationError(null);

    try {
      console.log("[useMealPlan] generatePlan: starting…");
      const result = await generateMealPlan();

      if (!result) {
        throw new Error("Meal plan generation returned empty result");
      }

      console.log("[useMealPlan] generatePlan: success, waiting for DB…");

      // FIX BUG-18: give Supabase a moment to commit before fetching
      await sleep(500);

      await refreshPlan();

      console.log("[useMealPlan] generatePlan: complete");
      return result;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to generate meal plan. Please try again.";
      console.error("[useMealPlan] generatePlan error:", message);
      setGenerationError(message);
      throw error;
    } finally {
      setIsGenerating(false);
    }
  }, [refreshPlan]);

  const hasMealPlan = useMemo(() => mealPlanHasMeals(weeklyPlan), [weeklyPlan]);

  return {
    weeklyPlan,
    loggedMeals,
    /** FIX BUG-19: expose both names so any destructure works */
    loadingPlan,
    isLoading: loadingPlan,
    planError,
    hasMealPlan,
    isGenerating,
    generationError,
    generatePlan,
    refreshPlan,
  };
}