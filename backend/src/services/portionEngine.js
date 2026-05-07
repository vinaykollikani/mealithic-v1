/**
 * Portion Scaling Engine
 * 
 * Scales meal portions to match target calorie allocations
 * while preserving macro ratios and preventing unrealistic portion sizes.
 * 
 * CRITICAL FIX #2: Prevents unrealistic meal sizes.
 * 
 * Example:
 * Raw meal nutrition: 200 kcal, 25g carbs
 * Target meal calories: 450 kcal
 * Scaled: 450 kcal, 56g carbs (2.25x scale)
 * With portion constraints: max 50% upscaling to 300 kcal
 */

/**
 * Portion constraints to prevent unrealistic meals
 * (e.g., 500g of rice = unrealistic)
 */
const PORTION_CONSTRAINTS = {
  max_upscale: 2.0, // Maximum 2x upscaling
  max_downscale: 0.5, // Minimum 50% of original (no tiny portions)
  max_single_ingredient_weight: 400, // grams
  min_ingredient_count: 2 // At least 2 ingredients per meal
};

/**
 * Typical serving sizes for common food categories
 * Used to validate portion reasonableness
 */
const SERVING_SIZE_RANGES = {
  grains_raw: { min: 50, max: 100, unit: 'g' }, // rice, dal
  grains_cooked: { min: 50, max: 200, unit: 'g' }, // cooked rice, roti
  vegetables: { min: 50, max: 300, unit: 'g' },
  protein_cooked: { min: 80, max: 200, unit: 'g' }, // meat, paneer
  dairy: { min: 100, max: 300, unit: 'g' }, // yogurt, milk
  nuts_seeds: { min: 10, max: 50, unit: 'g' },
  oil: { min: 5, max: 30, unit: 'g' },
  fruit: { min: 100, max: 300, unit: 'g' }
};

/**
 * Macro ratios to maintain during scaling
 * These are typical healthy meal ratios
 */
const MACRO_PRESERVATION_TOLERANCE = 0.05; // Allow 5% variance

/**
 * Scale meal portions to target calorie level
 * 
 * INPUT:
 * {
 *   foods: [
 *     { food_id, food_name, portion_g, calories, carbs, protein, fat, fiber, sodium, gi }
 *   ],
 *   target_calories: 450,
 *   meal_type: 'breakfast'
 * }
 * 
 * OUTPUT:
 * {
 *   success: true,
 *   scaled_foods: [...],
 *   scale_factor: 1.5,
 *   original_calories: 300,
 *   scaled_calories: 450,
 *   scaled_nutrition: { carbs, protein, fat, fiber, sodium },
 *   portion_warnings: [],
 *   is_realistic: true
 * }
 */
function scaleMealToCalories(foods, targetCalories, mealType) {
  if (!foods || foods.length === 0) {
    return {
      success: false,
      error: 'No foods provided',
      scaled_foods: [],
      is_realistic: false
    };
  }

  // Calculate original nutrition
  let originalCalories = 0;
  let originalCarbs = 0;
  let originalProtein = 0;
  let originalFat = 0;
  let originalFiber = 0;
  let originalSodium = 0;

  foods.forEach(food => {
    originalCalories += food.calories || 0;
    originalCarbs += food.carbs || 0;
    originalProtein += food.protein || 0;
    originalFat += food.fat || 0;
    originalFiber += food.fiber || 0;
    originalSodium += food.sodium || 0;
  });

  // Prevent division by zero
  if (originalCalories === 0) {
    return {
      success: false,
      error: 'Original meal has 0 calories',
      scaled_foods: foods,
      is_realistic: false
    };
  }

  // Calculate scale factor
  let scaleFactor = targetCalories / originalCalories;
  const portionWarnings = [];

  // Enforce portion constraints
  if (scaleFactor > PORTION_CONSTRAINTS.max_upscale) {
    portionWarnings.push(
      `Meal needs ${scaleFactor.toFixed(2)}x scaling (limited to ${PORTION_CONSTRAINTS.max_upscale}x)`
    );
    scaleFactor = PORTION_CONSTRAINTS.max_upscale;
  }

  if (scaleFactor < PORTION_CONSTRAINTS.max_downscale) {
    portionWarnings.push(
      `Meal would be ${scaleFactor.toFixed(2)}x original (minimum ${PORTION_CONSTRAINTS.max_downscale}x)`
    );
    scaleFactor = PORTION_CONSTRAINTS.max_downscale;
  }

  // Scale foods
  const scaledFoods = foods.map(food => ({
    ...food,
    portion_g: Math.round(food.portion_g * scaleFactor),
    calories: Math.round((food.calories || 0) * scaleFactor * 10) / 10,
    carbs: Math.round((food.carbs || 0) * scaleFactor * 10) / 10,
    protein: Math.round((food.protein || 0) * scaleFactor * 10) / 10,
    fat: Math.round((food.fat || 0) * scaleFactor * 10) / 10,
    fiber: Math.round((food.fiber || 0) * scaleFactor * 10) / 10,
    sodium: Math.round((food.sodium || 0) * scaleFactor * 10) / 10,
    scale_factor: parseFloat(scaleFactor.toFixed(2)),
    scaling_note: scaleFactor === 1.0 ? 'No scaling needed' : `Scaled ${scaleFactor.toFixed(2)}x`
  }));

  // Validate portion sizes are realistic
  const { isRealistic, issues } = validatePortionRealism(scaledFoods, mealType);
  portionWarnings.push(...issues);

  // Calculate scaled nutrition
  const scaledNutrition = {
    calories: Math.round(originalCalories * scaleFactor * 10) / 10,
    carbs: Math.round(originalCarbs * scaleFactor * 10) / 10,
    protein: Math.round(originalProtein * scaleFactor * 10) / 10,
    fat: Math.round(originalFat * scaleFactor * 10) / 10,
    fiber: Math.round(originalFiber * scaleFactor * 10) / 10,
    sodium: Math.round(originalSodium * scaleFactor * 10) / 10
  };

  // Verify macro ratios preserved
  const macroRatioIssues = validateMacroPreservation(
    { carbs: originalCarbs, protein: originalProtein, fat: originalFat },
    scaledNutrition
  );
  portionWarnings.push(...macroRatioIssues);

  return {
    success: true,
    scaled_foods: scaledFoods,
    scale_factor: parseFloat(scaleFactor.toFixed(2)),
    original_nutrition: {
      calories: Math.round(originalCalories * 10) / 10,
      carbs: Math.round(originalCarbs * 10) / 10,
      protein: Math.round(originalProtein * 10) / 10,
      fat: Math.round(originalFat * 10) / 10,
      fiber: Math.round(originalFiber * 10) / 10,
      sodium: Math.round(originalSodium * 10) / 10
    },
    scaled_nutrition: scaledNutrition,
    portion_warnings: portionWarnings,
    is_realistic: isRealistic,
    scaling_summary: `Scaled meal from ${Math.round(originalCalories)} to ${Math.round(scaledNutrition.calories)} kcal (${scaleFactor.toFixed(2)}x)`
  };
}

/**
 * Validate portion sizes are realistic
 */
function validatePortionRealism(foods, mealType) {
  const issues = [];
  let isRealistic = true;

  foods.forEach(food => {
    const category = food.food_category || 'other';
    const range = SERVING_SIZE_RANGES[category];

    if (!range) {
      // No range defined for category, assume OK
      return;
    }

    if (food.portion_g > range.max) {
      issues.push(
        `${food.food_name}: portion ${food.portion_g}g exceeds typical max ${range.max}g`
      );
      isRealistic = false;
    }

    if (food.portion_g < range.min) {
      issues.push(
        `${food.food_name}: portion ${food.portion_g}g below typical min ${range.min}g`
      );
      // Not always a failure for some items like oil
      if (category !== 'oil') {
        isRealistic = false;
      }
    }
  });

  return { isRealistic, issues };
}

/**
 * Verify macro ratios are preserved during scaling
 */
function validateMacroPreservation(originalMacros, scaledMacros) {
  const issues = [];

  if (originalMacros.carbs === 0 || scaledMacros.carbs === 0) {
    return issues; // Can't validate with 0 values
  }

  const originalRatio = {
    carbs: originalMacros.carbs / (originalMacros.carbs + originalMacros.protein + originalMacros.fat),
    protein: originalMacros.protein / (originalMacros.carbs + originalMacros.protein + originalMacros.fat),
    fat: originalMacros.fat / (originalMacros.carbs + originalMacros.protein + originalMacros.fat)
  };

  const scaledRatio = {
    carbs: scaledMacros.carbs / (scaledMacros.carbs + scaledMacros.protein + scaledMacros.fat),
    protein: scaledMacros.protein / (scaledMacros.carbs + scaledMacros.protein + scaledMacros.fat),
    fat: scaledMacros.fat / (scaledMacros.carbs + scaledMacros.protein + scaledMacros.fat)
  };

  Object.entries(originalRatio).forEach(([macro, ratio]) => {
    const variance = Math.abs(scaledRatio[macro] - ratio);
    if (variance > MACRO_PRESERVATION_TOLERANCE) {
      issues.push(
        `Macro ratio changed: ${macro} was ${(ratio * 100).toFixed(1)}%, now ${(scaledRatio[macro] * 100).toFixed(1)}%`
      );
    }
  });

  return issues;
}

/**
 * Find optimal portion scaling given constraints
 * Used when exact target can't be met
 */
function findOptimalScaling(foods, targetCalories, minRealistic = 0.5, maxRealistic = 2.0) {
  if (!foods || foods.length === 0) {
    return null;
  }

  let totalCalories = 0;
  foods.forEach(food => {
    totalCalories += food.calories || 0;
  });

  if (totalCalories === 0) {
    return null;
  }

  const optimalScaleFactor = targetCalories / totalCalories;
  const scaledCalories = Math.round(totalCalories * optimalScaleFactor * 10) / 10;

  return {
    target_calories: targetCalories,
    original_calories: totalCalories,
    optimal_scale_factor: parseFloat(optimalScaleFactor.toFixed(2)),
    scaled_calories: scaledCalories,
    is_achievable: optimalScaleFactor >= minRealistic && optimalScaleFactor <= maxRealistic,
    difference_from_target: Math.round((scaledCalories - targetCalories) * 10) / 10
  };
}

/**
 * Suggest portion adjustments if current meal is too far from target
 */
function suggestPortionAdjustments(meal, targetCalories, constraints = PORTION_CONSTRAINTS) {
  const suggestions = [];

  const originalCalories = meal.calories || 0;
  const scaleFactor = targetCalories / originalCalories;

  if (scaleFactor > constraints.max_upscale) {
    suggestions.push({
      type: 'ADD_MORE_INGREDIENTS',
      reason: `Current meal too light (${originalCalories} kcal). Add more ingredients or choose more calorie-dense items.`,
      suggested_action: 'Add protein or healthy fats',
      achievable_calorie_range: [
        Math.round(originalCalories * constraints.max_upscale),
        Math.round(originalCalories * constraints.max_upscale * 1.1)
      ]
    });
  }

  if (scaleFactor < constraints.max_downscale) {
    suggestions.push({
      type: 'REDUCE_PORTIONS',
      reason: `Current meal too heavy (${originalCalories} kcal). Reduce ingredient portions.`,
      suggested_action: 'Use smaller portions or fewer calorie-dense items',
      achievable_calorie_range: [
        Math.round(originalCalories * constraints.max_downscale * 0.9),
        Math.round(originalCalories * constraints.max_downscale)
      ]
    });
  }

  return suggestions;
}

module.exports = {
  scaleMealToCalories,
  findOptimalScaling,
  suggestPortionAdjustments,
  validatePortionRealism,
  validateMacroPreservation,
  PORTION_CONSTRAINTS,
  SERVING_SIZE_RANGES
};
