/**
 * Meal Constraint Allocator
 * 
 * Converts daily nutrition constraints into per-meal constraints
 * based on realistic meal distribution percentages.
 * 
 * CRITICAL FIX #1: Prevents incorrect validation of daily limits
 * against individual meals.
 * 
 * Example:
 * Daily: 2200 kcal
 * Should NOT validate meal > 2200 kcal
 * Should validate meal against breakfast allocation (25% = 550 kcal)
 */

/**
 * Meal type distribution percentages
 * Based on typical healthy meal timing and calorie distribution
 */
const MEAL_TYPE_PERCENTAGES = {
  breakfast: { calories: 0.25, carbs: 0.25, protein: 0.25, fiber: 0.25, sodium: 0.20 },
  lunch: { calories: 0.35, carbs: 0.35, protein: 0.35, fiber: 0.35, sodium: 0.35 },
  snack: { calories: 0.10, carbs: 0.08, protein: 0.10, fiber: 0.08, sodium: 0.10 },
  dinner: { calories: 0.30, carbs: 0.32, protein: 0.30, fiber: 0.32, sodium: 0.35 }
};

/**
 * Minimum/maximum meal sizes to prevent unrealistic portions
 */
const MEAL_SIZE_CONSTRAINTS = {
  breakfast: { min_kcal: 250, max_kcal: 550 },
  lunch: { min_kcal: 450, max_kcal: 900 },
  snack: { min_kcal: 80, max_kcal: 300 },
  dinner: { min_kcal: 350, max_kcal: 800 }
};

/**
 * Allocate daily constraints to per-meal constraints
 * 
 * INPUT: Daily constraints (from user's medical profile)
 * {
 *   calories_min: 1800,
 *   calories_max: 2200,
 *   carbs_max: 240,      // grams per day
 *   protein_min: 75,     // grams per day
 *   fiber_min: 30,       // grams per day
 *   sodium_max: 2000,    // mg per day
 *   sugar_max: 50,       // grams per day
 *   glycemic_index_max: 70
 * }
 * 
 * OUTPUT: Per-meal constraints
 * {
 *   breakfast: { ... },
 *   lunch: { ... },
 *   snack: { ... },
 *   dinner: { ... }
 * }
 */
function allocateConstraints(dailyConstraints) {
  if (!dailyConstraints) {
    console.warn('[CONSTRAINT_ALLOCATOR] No daily constraints provided, using defaults');
    return getDefaultConstraints();
  }

  const perMealConstraints = {};

  // Process each meal type
  Object.entries(MEAL_TYPE_PERCENTAGES).forEach(([mealType, percentages]) => {
    const mealSizeConstraints = MEAL_SIZE_CONSTRAINTS[mealType];

    perMealConstraints[mealType] = {
      meal_type: mealType,

      // Calorie allocation
      calories_min: Math.max(
        mealSizeConstraints.min_kcal,
        Math.round(dailyConstraints.calories_min * percentages.calories * 0.8)
      ),
      calories_max: Math.min(
        mealSizeConstraints.max_kcal,
        Math.round(dailyConstraints.calories_max * percentages.calories * 1.1)
      ),

      // Carbohydrate allocation
      carbs_max: Math.round((dailyConstraints.carbs_max || 240) * percentages.carbs),

      // Protein allocation (use minimum if available)
      protein_min: dailyConstraints.protein_min
        ? Math.round((dailyConstraints.protein_min || 75) * percentages.protein * 0.8)
        : 10, // fallback minimum
      
      // Fiber allocation
      fiber_min: dailyConstraints.fiber_min
        ? Math.round((dailyConstraints.fiber_min || 30) * percentages.fiber * 0.8)
        : 3,

      // Sodium allocation
      sodium_max: Math.round((dailyConstraints.sodium_max || 2000) * percentages.sodium),

      // Sugar allocation
      sugar_max: Math.round((dailyConstraints.sugar_max || 50) * percentages.carbs),

      // GI limit (same for all meals)
      glycemic_index_max: dailyConstraints.glycemic_index_max || 70,

      // Additional constraints
      fat_max: dailyConstraints.fat_max
        ? Math.round((dailyConstraints.fat_max || 65) * percentages.calories)
        : null,

      saturated_fat_max: dailyConstraints.saturated_fat_max
        ? Math.round((dailyConstraints.saturated_fat_max || 20) * percentages.calories)
        : null,

      potassium_max: dailyConstraints.potassium_max
        ? Math.round((dailyConstraints.potassium_max || 2000) * percentages.carbs)
        : null
    };
  });

  console.log('[CONSTRAINT_ALLOCATOR] Allocated constraints:', JSON.stringify(perMealConstraints, null, 2));
  return perMealConstraints;
}

/**
 * Get default constraints for a meal type
 * Used as fallback if no user constraints available
 */
function getDefaultConstraints() {
  const defaults = {};

  Object.keys(MEAL_TYPE_PERCENTAGES).forEach(mealType => {
    const sizeConstraints = MEAL_SIZE_CONSTRAINTS[mealType];
    
    defaults[mealType] = {
      meal_type: mealType,
      calories_min: sizeConstraints.min_kcal,
      calories_max: sizeConstraints.max_kcal,
      carbs_max: 65, // grams
      protein_min: 10, // grams
      fiber_min: 3, // grams
      sodium_max: 700, // mg (per meal)
      sugar_max: 15, // grams
      glycemic_index_max: 70,
      fat_max: 20, // grams
      saturated_fat_max: 6 // grams
    };
  });

  console.log('[CONSTRAINT_ALLOCATOR] Using default constraints');
  return defaults;
}

/**
 * Get per-meal constraints for a specific meal type
 */
function getConstraintsForMealType(mealType, dailyConstraints) {
  const perMealConstraints = allocateConstraints(dailyConstraints);
  return perMealConstraints[mealType] || null;
}

/**
 * Validate meal meets per-meal constraints
 * 
 * INPUT:
 * {
 *   calories: 450,
 *   carbs: 50,
 *   protein: 25,
 *   fiber: 8,
 *   sodium: 450,
 *   sugar: 8,
 *   glycemic_index: 55
 * }
 * 
 * OUTPUT:
 * {
 *   meets_all: boolean,
 *   hard_violations: [],
 *   soft_violations: []
 * }
 */
function validateMealConstraints(nutrition, mealType, dailyConstraints) {
  const constraints = getConstraintsForMealType(mealType, dailyConstraints);
  
  if (!constraints || !nutrition) {
    return {
      meets_all: false,
      hard_violations: ['Missing constraints or nutrition'],
      soft_violations: []
    };
  }

  const result = {
    meets_all: true,
    hard_violations: [],
    soft_violations: [],
    breakdown: {}
  };

  // Hard constraints (failures = meal rejected)
  if (nutrition.calories < constraints.calories_min) {
    result.hard_violations.push(
      `Calories too low: ${nutrition.calories} < ${constraints.calories_min}`
    );
  }
  if (nutrition.calories > constraints.calories_max) {
    result.hard_violations.push(
      `Calories too high: ${nutrition.calories} > ${constraints.calories_max}`
    );
  }

  if (nutrition.carbs && nutrition.carbs > constraints.carbs_max) {
    result.hard_violations.push(
      `Carbs too high: ${nutrition.carbs}g > ${constraints.carbs_max}g`
    );
  }

  if (nutrition.sodium && nutrition.sodium > constraints.sodium_max) {
    result.hard_violations.push(
      `Sodium too high: ${nutrition.sodium}mg > ${constraints.sodium_max}mg`
    );
  }

  if (nutrition.sugar && nutrition.sugar > constraints.sugar_max) {
    result.hard_violations.push(
      `Sugar too high: ${nutrition.sugar}g > ${constraints.sugar_max}g`
    );
  }

  if (nutrition.glycemic_index && nutrition.glycemic_index > constraints.glycemic_index_max) {
    result.hard_violations.push(
      `GI too high: ${nutrition.glycemic_index} > ${constraints.glycemic_index_max}`
    );
  }

  // Soft constraints (warnings only)
  if (nutrition.protein && nutrition.protein < constraints.protein_min) {
    result.soft_violations.push(
      `Low protein: ${nutrition.protein}g < ${constraints.protein_min}g`
    );
  }

  if (nutrition.fiber && nutrition.fiber < constraints.fiber_min) {
    result.soft_violations.push(
      `Low fiber: ${nutrition.fiber}g < ${constraints.fiber_min}g`
    );
  }

  if (constraints.fat_max && nutrition.fat && nutrition.fat > constraints.fat_max) {
    result.soft_violations.push(
      `High fat: ${nutrition.fat}g > ${constraints.fat_max}g`
    );
  }

  // Update meets_all based on hard violations
  result.meets_all = result.hard_violations.length === 0;

  // Add breakdown for debugging
  result.breakdown = {
    calories: {
      value: nutrition.calories,
      min: constraints.calories_min,
      max: constraints.calories_max,
      valid: nutrition.calories >= constraints.calories_min && nutrition.calories <= constraints.calories_max
    },
    carbs: {
      value: nutrition.carbs || 0,
      max: constraints.carbs_max,
      valid: !nutrition.carbs || nutrition.carbs <= constraints.carbs_max
    },
    protein: {
      value: nutrition.protein || 0,
      min: constraints.protein_min,
      valid: !nutrition.protein || nutrition.protein >= constraints.protein_min
    },
    sodium: {
      value: nutrition.sodium || 0,
      max: constraints.sodium_max,
      valid: !nutrition.sodium || nutrition.sodium <= constraints.sodium_max
    }
  };

  return result;
}

/**
 * Get meal type distribution for entire day
 * Used for planning and verification
 */
function getDayDistribution(mealTypes) {
  const distribution = {};
  let totalPercentage = 0;

  mealTypes.forEach(mealType => {
    if (MEAL_TYPE_PERCENTAGES[mealType]) {
      distribution[mealType] = MEAL_TYPE_PERCENTAGES[mealType];
      totalPercentage += MEAL_TYPE_PERCENTAGES[mealType].calories;
    }
  });

  return {
    distribution,
    totalPercentage,
    balanced: Math.abs(totalPercentage - 1.0) < 0.05 // Allow 5% variance
  };
}

module.exports = {
  allocateConstraints,
  getDefaultConstraints,
  getConstraintsForMealType,
  validateMealConstraints,
  getDayDistribution,
  MEAL_TYPE_PERCENTAGES,
  MEAL_SIZE_CONSTRAINTS
};
