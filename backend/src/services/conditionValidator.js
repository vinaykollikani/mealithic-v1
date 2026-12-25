'use strict';

/**
 * CONDITION-BASED VALIDATION
 * Simple, deterministic food & meal validation against user health conditions
 * 
 * NO SCORING - only PASS/FAIL decisions
 */

/**
 * VALIDATE FOOD AGAINST CONDITIONS
 * Hard constraints - returns boolean (pass/fail)
 */
function validateFoodForConditions(food, conditions = {}) {
  if (!conditions || Object.keys(conditions).length === 0) {
    return true;
  }

  const foodTags = Array.isArray(food.food_tags)
    ? food.food_tags.map(tag => String(tag).toLowerCase())
    : [];
  const allergens = Array.isArray(food.allergens)
    ? food.allergens.map(tag => String(tag).toLowerCase())
    : [];

  // DIABETES - only enforce added_sugar_g when known (never substitute total sugar_g)
  if (conditions.has_diabetes || conditions.is_diabetic) {
    const glycemicIndex = Number(food.glycemic_index || 0);
    if (glycemicIndex > 70) {
      return false;
    }
    if (food.added_sugar_g != null && Number(food.added_sugar_g) > 12) {
      return false;
    }
  }

  // HYPERTENSION - reject high sodium foods (>767 mg = >1/3 of 2,300 mg/day AHA/ACC cap)
  if (conditions.has_hypertension || conditions.has_high_blood_pressure) {
    const sodium = Number(food.sodium_mg || 0);
    if (sodium > 767) {
      return false;
    }
  }

  // ALLERGENS - reject foods with allergen tags
  if (conditions.gluten_free && (foodTags.includes('gluten') || allergens.includes('gluten'))) {
    return false;
  }

  if (conditions.avoid_dairy && (foodTags.includes('dairy') || allergens.includes('dairy'))) {
    return false;
  }

  if (conditions.avoid_nuts && (foodTags.includes('nuts') || allergens.includes('nuts'))) {
    return false;
  }

  // DIETARY RESTRICTIONS
  if (conditions.low_cholesterol) {
    // Avoid foods high in cholesterol (typically animal fats)
    const cholesterolTags = foodTags.filter(tag => 
      tag.includes('cholesterol') || tag.includes('saturated')
    );
    if (cholesterolTags.length > 0) {
      return false;
    }
  }

  if (conditions.low_fat) {
    const fat = Number(food.fat_g || 0);
    // Reject foods with >10g fat per serving
    if (fat > 10) {
      return false;
    }
  }

  if (conditions.low_sodium) {
    const sodium = Number(food.sodium_mg || 0);
    // Reject foods with >300mg sodium per serving
    if (sodium > 300) {
      return false;
    }
  }

  // LIFESTYLE CONDITIONS
  if (conditions.weight_loss) {
    const calories = Number(food.calories || 0);
    // Reject very high calorie foods (>400 cal per serving)
    if (calories > 400) {
      return false;
    }
  }

  // IBS/GI CONDITIONS - avoid high fiber, spicy
  if (conditions.has_ibs || conditions.digestive_sensitive) {
    const fiber = Number(food.fiber_g || 0);
    const isSpicy = foodTags.includes('spicy');
    
    if (isSpicy) {
      return false;
    }
    // Avoid very high fiber foods
    if (fiber > 10) {
      return false;
    }
  }

  return true;
}

/**
 * VALIDATE MEAL (AGGREGATED TOTALS) AGAINST CONDITIONS
 * Returns { isValid: boolean, violations: string[] }
 */
function validateMealForConditions(mealTotals, conditions = {}) {
  if (!conditions || Object.keys(conditions).length === 0) {
    return { isValid: true, violations: [] };
  }

  const violations = [];

  // Per-meal budget (divide daily by 3 meals typical)
  const MEAL_FACTOR = 1 / 3;

  // DIABETES - no universal carb % cap per ADA 2026; check added sugar ONLY when known
  if (conditions.has_diabetes || conditions.is_diabetic) {
    const addedSugarMax = 15; // ~1/3 of <10% kcal (45-50g on 1800-2000 kcal)
    if (mealTotals.total_added_sugar != null && mealTotals.total_added_sugar > addedSugarMax) {
      violations.push(
        `Meal added sugar (${Math.round(mealTotals.total_added_sugar)}g) exceeds per-meal guideline of ${addedSugarMax}g`
      );
    }
  }

  // HYPERTENSION - sodium per meal (<2,300 mg/day ÷ 3 = 767 mg)
  if (conditions.has_hypertension || conditions.has_high_blood_pressure) {
    const sodiumMax = 767;
    if ((mealTotals.total_sodium || 0) > sodiumMax) {
      violations.push(
        `Meal sodium (${Math.round(mealTotals.total_sodium)}mg) exceeds per-meal limit of ${sodiumMax}mg`
      );
    }
  }

  // LOW CHOLESTEROL - limit saturated fat using measured value only
  if (conditions.low_cholesterol && mealTotals.total_saturated_fat != null) {
    const satFatMax = 6;
    if (mealTotals.total_saturated_fat > satFatMax) {
      violations.push(
        `Meal saturated fat (${Math.round(mealTotals.total_saturated_fat * 10) / 10}g) exceeds target of ${satFatMax}g`
      );
    }
  }

  // LOW FAT
  if (conditions.low_fat) {
    const fatMax = 15; // Per meal

    if ((mealTotals.total_fat || 0) > fatMax) {
      violations.push(
        `Meal fat (${Math.round(mealTotals.total_fat)}g) exceeds low-fat max of ${fatMax}g`
      );
    }
  }

  // LOW SODIUM (stricter than hypertension)
  if (conditions.low_sodium) {
    const sodiumMax = 400; // Per meal for low-sodium diet

    if ((mealTotals.total_sodium || 0) > sodiumMax) {
      violations.push(
        `Meal sodium (${Math.round(mealTotals.total_sodium)}mg) exceeds low-sodium max of ${sodiumMax}mg`
      );
    }
  }

  // WEIGHT LOSS - calories per meal
  if (conditions.weight_loss) {
    const calorieMax = 600; // Per meal for weight loss
    
    if ((mealTotals.total_calories || 0) > calorieMax) {
      violations.push(
        `Meal calories (${Math.round(mealTotals.total_calories)}) exceeds weight loss max of ${calorieMax}`
      );
    }
  }

  // PROTEIN REQUIREMENT (for muscle/recovery)
  if (conditions.high_protein) {
    const proteinMin = 20; // Per meal
    
    if ((mealTotals.total_protein || 0) < proteinMin) {
      violations.push(
        `Meal protein (${Math.round(mealTotals.total_protein)}g) below high-protein minimum of ${proteinMin}g`
      );
    }
  }

  // FIBER REQUIREMENT (for digestive health)
  if (conditions.high_fiber) {
    const fiberMin = 6; // Per meal
    
    if ((mealTotals.total_fiber || 0) < fiberMin) {
      violations.push(
        `Meal fiber (${Math.round(mealTotals.total_fiber)}g) below minimum of ${fiberMin}g`
      );
    }
  }

  // IBS/DIGESTIVE - limit fiber in single meal
  if (conditions.has_ibs || conditions.digestive_sensitive) {
    const fiberMax = 8; // IBS-friendly limit
    
    if ((mealTotals.total_fiber || 0) > fiberMax) {
      violations.push(
        `Meal fiber (${Math.round(mealTotals.total_fiber)}g) too high for sensitive digestion`
      );
    }
  }

  return {
    isValid: violations.length === 0,
    violations,
  };
}

/**
 * EXTRACT CONDITION FLAGS FROM USER DATA
 * Convert user conditions to flat boolean flags for validation
 */
function extractConditionFlags(userConditions = []) {
  const flags = {};

  if (!Array.isArray(userConditions)) {
    return flags;
  }

  for (const cond of userConditions) {
    const condName = String(cond.name || cond).toLowerCase();

    if (condName.includes('diabetes') || condName.includes('type 2')) {
      flags.has_diabetes = true;
    }
    if (condName.includes('hypertension') || condName.includes('high blood pressure')) {
      flags.has_hypertension = true;
    }
    if (condName.includes('celiac') || condName.includes('gluten')) {
      flags.gluten_free = true;
    }
    if (condName.includes('dairy') || condName.includes('lactose')) {
      flags.avoid_dairy = true;
    }
    if (condName.includes('nut') || condName.includes('peanut')) {
      flags.avoid_nuts = true;
    }
    if (condName.includes('ibs') || condName.includes('irritable bowel')) {
      flags.has_ibs = true;
    }
    if (condName.includes('cholesterol')) {
      flags.low_cholesterol = true;
    }
    if (condName.includes('weight') && condName.includes('loss')) {
      flags.weight_loss = true;
    }
  }

  return flags;
}

/**
 * ENHANCED: Validate meal against constraints with detailed report
 * New validation function using constraint objects
 */
function validateMealAgainstConstraints(mealNutrition = {}, conditions = [], constraints = {}) {
  const rejectionReasons = [];
  const warnings = [];

  if (!conditions || conditions.length === 0) {
    return { valid: true, rejectionReasons: [], warnings: [] };
  }

  if (!mealNutrition || typeof mealNutrition !== 'object') {
    rejectionReasons.push('Invalid nutrition data');
    return { valid: false, rejectionReasons, warnings: [] };
  }

  // CALORIE LIMITS
  if (constraints.calories_min && mealNutrition.calories < constraints.calories_min) {
    rejectionReasons.push(
      `Insufficient calories: ${mealNutrition.calories}kcal < ${constraints.calories_min}kcal`
    );
  }
  if (constraints.calories_max && mealNutrition.calories > constraints.calories_max) {
    rejectionReasons.push(
      `Excess calories: ${mealNutrition.calories}kcal > ${constraints.calories_max}kcal`
    );
  }

  // CARBOHYDRATE LIMITS
  if (constraints.carbs_max_g && mealNutrition.carbs_g > constraints.carbs_max_g) {
    rejectionReasons.push(
      `Excess carbs: ${mealNutrition.carbs_g}g > ${constraints.carbs_max_g}g`
    );
  }

  // SODIUM LIMITS
  if (constraints.sodium_max_mg && mealNutrition.sodium_mg > constraints.sodium_max_mg) {
    rejectionReasons.push(
      `Excess sodium: ${mealNutrition.sodium_mg}mg > ${constraints.sodium_max_mg}mg`
    );
  }

  // SUGAR LIMITS
  if (constraints.sugar_max_g && mealNutrition.sugar_g > constraints.sugar_max_g) {
    rejectionReasons.push(
      `Excess sugar: ${mealNutrition.sugar_g}g > ${constraints.sugar_max_g}g`
    );
  }

  // GLYCEMIC INDEX
  if (constraints.glycemic_index_max && mealNutrition.glycemic_index > constraints.glycemic_index_max) {
    rejectionReasons.push(
      `High glycemic index: ${mealNutrition.glycemic_index} > ${constraints.glycemic_index_max}`
    );
  }

  // SOFT CONSTRAINTS (warnings)
  if (constraints.protein_min_g && mealNutrition.protein_g < constraints.protein_min_g) {
    warnings.push(
      `Low protein: ${mealNutrition.protein_g}g < recommended ${constraints.protein_min_g}g`
    );
  }

  if (constraints.fiber_min_g && mealNutrition.fiber_g < constraints.fiber_min_g) {
    warnings.push(
      `Low fiber: ${mealNutrition.fiber_g}g < recommended ${constraints.fiber_min_g}g`
    );
  }

  return {
    valid: rejectionReasons.length === 0,
    rejectionReasons,
    warnings,
  };
}

/**
 * FINAL DETERMINISTIC MEDICAL SANITY CHECK
 * The ultimate safety gate before a meal is allowed in a plan.
 * Rejects meals based on hard medical caps and ingredient red-flags.
 */
function medicalSanityCheck(mealNutrition, ingredients, userConditions, mealType, options = {}) {
  const flags = extractConditionFlags(userConditions);
  const caloriesTarget = Number(options.caloriesTarget || 2000);
  const mealCount = Math.max(2, Number(options.mealCount || 3));
  const caps = require('./mealRealismHelper').getMealTypeCaps(mealType, caloriesTarget);
  const realismHelper = require('./mealRealismHelper');

  const issues = [];

  // 1. Check Hard Caps (Deterministic, scaled to calorie target)
  if (mealNutrition.total_calories > caps.max_calories * 1.15) {
    issues.push(`Extreme calorie excess: ${Math.round(mealNutrition.total_calories)} > ${caps.max_calories}`);
  }

  // 2. Saturated Fat Safety — use actual saturated_fat_g scaled to daily 6% kcal cap
  if ((flags.low_cholesterol || flags.has_hypertension) && mealNutrition.total_saturated_fat != null) {
    const dailySatCap = Math.max(8, (caloriesTarget * 0.06) / 9);
    const satFatLimit = Math.max(6, (dailySatCap / Math.min(mealCount, 3)) * 1.25);
    if (mealNutrition.total_saturated_fat > satFatLimit) {
      issues.push(`Saturated fat exceeds meal target: ${Math.round(mealNutrition.total_saturated_fat * 10) / 10}g > ${Math.round(satFatLimit * 10) / 10}g`);
    }
  }

  // 3. Sodium Safety (Deterministic — <2300 mg/day ≈ 767 mg/meal across 3 meals)
  if (flags.has_hypertension || flags.low_sodium) {
    const sodiumLimit = 767; // mg per meal (<2,300 mg/day ÷ 3)
    if (mealNutrition.total_sodium > sodiumLimit) {
      issues.push(`Sodium exceeds heart-safety limit: ${Math.round(mealNutrition.total_sodium)}mg > ${sodiumLimit}mg`);
    }
  }

  // 4. Ingredient Red-Flags (Deterministic)
  const conditionNames = (userConditions || []).map(c => c.name || c);
  const penalties = realismHelper.getIngredientPenalties(ingredients, conditionNames);

  if (penalties.length > 0) {
    for (const penalty of penalties) {
      if (penalty.ingredients.length > 1) {
        issues.push(`Multiple restricted ingredients (${penalty.flag}) for ${penalty.condition}`);
      }
    }
  }

  return {
    safe: issues.length === 0,
    issues
  };
}

/**
 * Generate validation report
 */
function generateValidationReport(mealNutrition, conditions, constraints) {
  const validation = validateMealAgainstConstraints(mealNutrition, conditions, constraints);
  return {
    valid: validation.valid,
    issues: validation.rejectionReasons,
    warnings: validation.warnings,
  };
}

module.exports = {
  validateFoodForConditions,
  validateMealForConditions,
  extractConditionFlags,
  validateMealAgainstConstraints,
  generateValidationReport,
  medicalSanityCheck,
};
