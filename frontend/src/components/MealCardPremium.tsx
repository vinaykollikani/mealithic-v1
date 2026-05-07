/**
 * MealCardPremium.tsx
 * 
 * Premium meal display component with professional wellness styling.
 * Replaces raw database output with human-readable, medically-credible meal presentations.
 */

"use client";

import React from "react";
import {
  Sparkles,
  Zap,
  ChefHat,
  RotateCw,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { FormattedMeal } from "@/lib/mealFormatter";

interface MealCardPremiumProps {
  meal: FormattedMeal;
  mealType: string;
  isLogged?: boolean;
  onLog?: () => void;
  onRecipe?: () => void;
  onSwap?: () => void;
  logging?: boolean;
  showLogButton?: boolean;
}

// ─── Meal type accent colors (wellness palette) ──────────────────────────────
const MEAL_ACCENT: Record<string, { pill: string; dot: string; accent: string }> = {
  breakfast: {
    pill: "bg-amber-100 text-amber-700",
    dot: "bg-amber-400",
    accent: "border-l-4 border-l-amber-400",
  },
  mid_morning_snack: {
    pill: "bg-orange-100 text-orange-700",
    dot: "bg-orange-400",
    accent: "border-l-4 border-l-orange-400",
  },
  lunch: {
    pill: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
    accent: "border-l-4 border-l-emerald-500",
  },
  evening_snack: {
    pill: "bg-violet-100 text-violet-700",
    dot: "bg-violet-400",
    accent: "border-l-4 border-l-violet-400",
  },
  dinner: {
    pill: "bg-sky-100 text-sky-700",
    dot: "bg-sky-500",
    accent: "border-l-4 border-l-sky-500",
  },
  post_dinner_snack: {
    pill: "bg-gray-100 text-gray-600",
    dot: "bg-gray-400",
    accent: "border-l-4 border-l-gray-400",
  },
};

const MEAL_TYPE_LABELS: Record<string, string> = {
  breakfast: "Breakfast",
  mid_morning_snack: "Mid-Morning",
  lunch: "Lunch",
  evening_snack: "Evening Snack",
  dinner: "Dinner",
  post_dinner_snack: "Post-Dinner",
};

const MACRO_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  calories: { bg: "bg-red-50", text: "text-red-600", label: "Calories" },
  protein: { bg: "bg-blue-50", text: "text-blue-600", label: "Protein" },
  carbs: { bg: "bg-emerald-50", text: "text-emerald-600", label: "Carbs" },
  fat: { bg: "bg-orange-50", text: "text-orange-600", label: "Fat" },
  fiber: { bg: "bg-green-50", text: "text-green-600", label: "Fiber" },
};

// ─── Macro stat card ──────────────────────────────────────────────────────────
function MacroStat({
  label,
  value,
  unit,
  className,
}: {
  label: string;
  value: number;
  unit: string;
  className: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl px-4 py-3 min-w-22.5 ${className}`}
    >
      <span className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-0.5">
        {label}
      </span>
      <span className="text-lg font-bold leading-tight">
        {Math.round(value)}{unit}
      </span>
    </div>
  );
}

// ─── Tag badge ────────────────────────────────────────────────────────────────
function TagBadge({ tag }: { tag: string }) {
  const tagColors: Record<string, string> = {
    "High Protein": "bg-blue-100 text-blue-700",
    "High Fiber": "bg-green-100 text-green-700",
    "Low Fat": "bg-yellow-100 text-yellow-700",
    "Low Carb": "bg-violet-100 text-violet-700",
    "Light Meal": "bg-gray-100 text-gray-700",
    "Low GI": "bg-emerald-100 text-emerald-700",
    "Omega-3": "bg-orange-100 text-orange-700",
    Vegetarian: "bg-lime-100 text-lime-700",
    "Diabetes Friendly": "bg-red-100 text-red-700",
    "Heart Healthy": "bg-pink-100 text-pink-700",
    "Weight Loss": "bg-purple-100 text-purple-700",
  };

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${tagColors[tag] || "bg-gray-100 text-gray-700"}`}
    >
      {tag}
    </span>
  );
}

// ─── Main premium meal card ───────────────────────────────────────────────────
export function MealCardPremium({
  meal,
  mealType,
  isLogged = false,
  onLog,
  onRecipe,
  onSwap,
  logging = false,
  showLogButton = true,
}: MealCardPremiumProps) {
  const accent = MEAL_ACCENT[mealType] || MEAL_ACCENT.lunch;
  const mealLabel = MEAL_TYPE_LABELS[mealType] || mealType;

  return (
    <div
      className={`group relative bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-gray-200 transition-all duration-300 overflow-hidden ${accent.accent} ${isLogged ? "opacity-75 bg-gray-50" : ""}`}
    >
      {/* ─ Meal Header ───────────────────────────────────────────────────────── */}
      <div className="px-5 py-4 border-b border-gray-100">
        {/* Meal Type Label + Calories */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${accent.dot}`} />
            <span
              className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full ${accent.pill}`}
            >
              {mealLabel}
            </span>
          </div>
          <span className="text-sm font-bold text-gray-800">
            {Math.round(meal.macros.calories)} kcal
          </span>
        </div>

        {/* Meal Title */}
        <h3 className="text-lg font-bold text-gray-900 mb-1 line-clamp-2">
          {meal.title}
        </h3>

        {/* Meal Description */}
        <p className="text-xs text-gray-600 leading-relaxed opacity-85">
          {meal.description}
        </p>
      </div>

      {/* ─ Meal Components ───────────────────────────────────────────────────── */}
      {meal.components && meal.components.length > 0 && (
        <div className="px-5 py-4 border-b border-gray-100">
          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2.5">
            Components
          </h4>
          <ul className="space-y-1.5">
            {meal.components.map((component, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-sm text-gray-700"
              >
                <span className="text-gray-400 font-semibold mt-0.5">•</span>
                <div className="flex-1">
                  <span className="font-medium">{component.description}</span>
                  {component.quantity && (
                    <span className="text-xs text-gray-500 ml-1">
                      ({component.quantity})
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ─ Why This Works ────────────────────────────────────────────────────── */}
      <div className="px-5 py-4 border-b border-gray-100 bg-emerald-50">
        <div className="flex items-start gap-3">
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider mb-1">
              Why This Works
            </h4>
            <p className="text-sm text-emerald-800 leading-relaxed">
              {meal.whyItWorks}
            </p>
          </div>
        </div>
      </div>

      {/* ─ Nutrition Stats ───────────────────────────────────────────────────── */}
      <div className="px-5 py-4 border-b border-gray-100">
        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-3">
          Nutrition Per Serving
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <MacroStat
            label="Calories"
            value={meal.macros.calories}
            unit=" kcal"
            className={MACRO_COLORS.calories.bg + " " + MACRO_COLORS.calories.text}
          />
          <MacroStat
            label="Protein"
            value={meal.macros.protein}
            unit="g"
            className={MACRO_COLORS.protein.bg + " " + MACRO_COLORS.protein.text}
          />
          <MacroStat
            label="Carbs"
            value={meal.macros.carbs}
            unit="g"
            className={MACRO_COLORS.carbs.bg + " " + MACRO_COLORS.carbs.text}
          />
          <MacroStat
            label="Fat"
            value={meal.macros.fat}
            unit="g"
            className={MACRO_COLORS.fat.bg + " " + MACRO_COLORS.fat.text}
          />
          {meal.macros.fiber !== undefined && meal.macros.fiber > 0 && (
            <MacroStat
              label="Fiber"
              value={meal.macros.fiber}
              unit="g"
              className={MACRO_COLORS.fiber.bg + " " + MACRO_COLORS.fiber.text}
            />
          )}
        </div>
      </div>

      {/* ─ Tags ───────────────────────────────────────────────────────────────── */}
      {meal.tags && meal.tags.length > 0 && (
        <div className="px-5 py-4 border-b border-gray-100">
          <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-2.5">
            Benefits
          </h4>
          <div className="flex flex-wrap gap-2">
            {meal.tags.map((tag, idx) => (
              <TagBadge key={idx} tag={tag} />
            ))}
          </div>
        </div>
      )}

      {/* ─ Action Buttons ────────────────────────────────────────────────────── */}
      <div className="px-5 py-3 flex gap-2 bg-gray-50">
        {showLogButton && (
          <button
            onClick={onLog}
            disabled={isLogged || logging}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
              isLogged
                ? "bg-emerald-100 text-emerald-700 cursor-default"
                : "bg-emerald-600 text-white hover:bg-emerald-700 active:scale-95"
            }`}
          >
            {logging ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Check className="w-3 h-3" />
            )}
            {isLogged ? "Logged" : "Log Meal"}
          </button>
        )}

        <button
          onClick={onRecipe}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-300 active:scale-95 transition-all whitespace-nowrap"
        >
          <ChefHat className="w-3 h-3" />
          Recipe
        </button>

        <button
          onClick={onSwap}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-200 text-gray-700 text-xs font-semibold hover:bg-gray-300 active:scale-95 transition-all whitespace-nowrap ml-auto"
        >
          <RotateCw className="w-3 h-3" />
          Swap
        </button>
      </div>
    </div>
  );
}

export default MealCardPremium;
