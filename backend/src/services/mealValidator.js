// services/mealValidator.js
// FIX BUG-20: Validated against nested {calories:{min,max}} format
//             After rule engine fix, constraints are flat {carbs_max_g, calories_max, ...}
//             → validator never detected violations (always read undefined)

/**
 * validateMeal
 * Checks a meal's nutrition totals against flat constraint keys.
 *
 * @param {Object} mealTotals   - { calories, protein_g, carbs_g, fat_g, fiber_g, sodium_mg }
 * @param {Object} constraints  - Flat: { calories_max, carbs_max_g, protein_min_g, ... }
 * @returns {{ isValid: boolean, violations: string[] }}
 */
function validateMeal(mealTotals, constraints) {
  if (!constraints || Object.keys(constraints).length === 0) {
    return { isValid: true, violations: [] };
  }

  const violations = [];

  // Per-meal budget factors (daily constraints divided by meal count)
  // Assumes 3 meals/day for per-meal budget; snacks use a smaller factor
  const MEAL_FACTOR = 1 / 3;

  // ── Calorie range ────────────────────────────────────────
  if (constraints.calories_max != null) {
    const maxPerMeal = constraints.calories_max * MEAL_FACTOR;
    if ((mealTotals.calories || 0) > maxPerMeal) {
      violations.push(
        `Calories ${mealTotals.calories} exceeds per-meal max of ${Math.round(maxPerMeal)}`
      );
    }
  }
  if (constraints.calories_min != null) {
    const minPerMeal = constraints.calories_min * MEAL_FACTOR;
    if ((mealTotals.calories || 0) < minPerMeal) {
      violations.push(
        `Calories ${mealTotals.calories} below per-meal min of ${Math.round(minPerMeal)}`
      );
    }
  }

  // ── Carbohydrates ────────────────────────────────────────
  if (constraints.carbs_max_g != null) {
    const maxPerMeal = constraints.carbs_max_g * MEAL_FACTOR;
    if ((mealTotals.carbs_g || 0) > maxPerMeal) {
      violations.push(
        `Carbs ${mealTotals.carbs_g}g exceeds per-meal max of ${Math.round(maxPerMeal)}g`
      );
    }
  }
  if (constraints.carbs_min_g != null) {
    const minPerMeal = constraints.carbs_min_g * MEAL_FACTOR;
    if ((mealTotals.carbs_g || 0) < minPerMeal) {
      violations.push(
        `Carbs ${mealTotals.carbs_g}g below per-meal min of ${Math.round(minPerMeal)}g`
      );
    }
  }

  // ── Protein ──────────────────────────────────────────────
  if (constraints.protein_min_g != null) {
    const minPerMeal = constraints.protein_min_g * MEAL_FACTOR;
    if ((mealTotals.protein_g || 0) < minPerMeal) {
      violations.push(
        `Protein ${mealTotals.protein_g}g below per-meal min of ${Math.round(minPerMeal)}g`
      );
    }
  }
  if (constraints.protein_max_g != null) {
    const maxPerMeal = constraints.protein_max_g * MEAL_FACTOR;
    if ((mealTotals.protein_g || 0) > maxPerMeal) {
      violations.push(
        `Protein ${mealTotals.protein_g}g exceeds per-meal max of ${Math.round(maxPerMeal)}g`
      );
    }
  }

  // ── Fat ──────────────────────────────────────────────────
  if (constraints.fat_max_g != null) {
    const maxPerMeal = constraints.fat_max_g * MEAL_FACTOR;
    if ((mealTotals.fat_g || 0) > maxPerMeal) {
      violations.push(
        `Fat ${mealTotals.fat_g}g exceeds per-meal max of ${Math.round(maxPerMeal)}g`
      );
    }
  }

  // ── Fiber ────────────────────────────────────────────────
  if (constraints.fiber_min_g != null) {
    const minPerMeal = constraints.fiber_min_g * MEAL_FACTOR;
    if ((mealTotals.fiber_g || 0) < minPerMeal) {
      violations.push(
        `Fiber ${mealTotals.fiber_g}g below per-meal min of ${Math.round(minPerMeal)}g`
      );
    }
  }

  // ── Sodium ───────────────────────────────────────────────
  if (constraints.sodium_max_mg != null) {
    const maxPerMeal = constraints.sodium_max_mg * MEAL_FACTOR;
    if ((mealTotals.sodium_mg || 0) > maxPerMeal) {
      violations.push(
        `Sodium ${mealTotals.sodium_mg}mg exceeds per-meal max of ${Math.round(maxPerMeal)}mg`
      );
    }
  }

  return {
    isValid: violations.length === 0,
    violations,
  };
}

/**
 * validateDayPlan
 * Validates daily totals against full-day constraints.
 */
function validateDayPlan(dayTotals, constraints) {
  const violations = [];

  if (constraints.calories_max != null && (dayTotals.calories || 0) > constraints.calories_max) {
    violations.push(`Daily calories ${dayTotals.calories} exceeds max ${constraints.calories_max}`);
  }
  if (constraints.calories_min != null && (dayTotals.calories || 0) < constraints.calories_min) {
    violations.push(`Daily calories ${dayTotals.calories} below min ${constraints.calories_min}`);
  }
  if (constraints.carbs_max_g != null && (dayTotals.carbs_g || 0) > constraints.carbs_max_g) {
    violations.push(`Daily carbs ${dayTotals.carbs_g}g exceeds max ${constraints.carbs_max_g}g`);
  }
  if (constraints.protein_min_g != null && (dayTotals.protein_g || 0) < constraints.protein_min_g) {
    violations.push(`Daily protein ${dayTotals.protein_g}g below min ${constraints.protein_min_g}g`);
  }

  return { isValid: violations.length === 0, violations };
}

module.exports = { validateMeal, validateDayPlan };
