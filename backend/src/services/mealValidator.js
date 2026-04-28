// backend/src/services/mealValidator.js

/**
 * Validate full meal plan against constraints
 */
function validateMealPlan(mealPlan, constraints) {
  const errors = [];

  const total = mealPlan.totalNutrition;

  // =========================
  // CALORIE CHECK
  // =========================
  if (constraints.calories) {
    if (total.calories < constraints.calories.min) {
      errors.push("Calories too low");
    }
    if (total.calories > constraints.calories.max) {
      errors.push("Calories too high");
    }
  }

  // =========================
  // PROTEIN CHECK
  // =========================
  if (constraints.protein) {
    if (total.protein < constraints.protein.min) {
      errors.push("Protein too low");
    }
  }

  // =========================
  // CARBS CHECK (Diabetes)
  // =========================
  if (constraints.carbs) {
    if (total.carbs > constraints.carbs.max) {
      errors.push("Carbs too high");
    }
  }

  // =========================
  // SODIUM CHECK (Hypertension)
  // =========================
  if (constraints.sodium) {
    if (total.sodium > constraints.sodium.max) {
      errors.push("Sodium too high");
    }
  }

  // =========================
  // SUGAR CHECK
  // =========================
  if (constraints.sugar) {
    if (total.sugar > constraints.sugar.max) {
      errors.push("Sugar too high");
    }
  }

  // =========================
  // FIBER CHECK
  // =========================
  if (constraints.fiber) {
    if (total.fiber < constraints.fiber.min) {
      errors.push("Fiber too low");
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Optional: validate per-meal (future improvement)
 */
function validateSingleMeal(meal, constraints) {
  // can extend later
  return true;
}

module.exports = {
  validateMealPlan,
  validateSingleMeal
};