'use strict';

/**
 * NUTRITION CALCULATOR
 * Calculates nutrition values ONLY from the foods database
 * No AI-generated nutrition, only deterministic database values
 */

/**
 * Calculate nutrition totals from foods array
 * Each food should have: calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg, glycemic_index
 */
function calculateMealNutrition(foods = []) {
  const nutrition = {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fiber_g: 0,
    sugar_g: 0,
    sodium_mg: 0,
    glycemic_index: 0, // Average GI weighted by carbs
    glycemic_load: 0,
    meal_count: 0,
  };

  if (!Array.isArray(foods) || foods.length === 0) {
    return nutrition;
  }

  let totalWeightedGI = 0;
  let totalCarbs = 0;

  for (const food of foods) {
    if (!food || typeof food !== 'object') continue;

    const calories = Number(food.calories || 0);
    const protein = Number(food.protein_g || 0);
    const carbs = Number(food.carbs_g || 0);
    const fat = Number(food.fat_g || 0);
    const fiber = Number(food.fiber_g || 0);
    const sugar = Number(food.sugar_g || 0);
    const sodium = Number(food.sodium_mg || 0);
    const gi = Number(food.glycemic_index || 0);

    nutrition.calories += calories;
    nutrition.protein_g += protein;
    nutrition.carbs_g += carbs;
    nutrition.fat_g += fat;
    nutrition.fiber_g += fiber;
    nutrition.sugar_g += sugar;
    nutrition.sodium_mg += sodium;

    // Weighted average GI (weight by carb content)
    totalWeightedGI += gi * carbs;
    totalCarbs += carbs;

    // Glycemic Load = (GI / 100) * carbs
    nutrition.glycemic_load += (gi / 100) * carbs;

    nutrition.meal_count++;
  }

  // Calculate weighted average GI
  if (totalCarbs > 0) {
    nutrition.glycemic_index = Math.round(totalWeightedGI / totalCarbs);
  }

  // Round all values to 1 decimal place
  for (const key of Object.keys(nutrition)) {
    if (typeof nutrition[key] === 'number' && key !== 'meal_count') {
      nutrition[key] = Math.round(nutrition[key] * 10) / 10;
    }
  }

  return nutrition;
}

/**
 * Categorize macronutrient distribution
 */
function getMacroDistribution(nutrition) {
  const totalCals = nutrition.calories || 1;

  return {
    carb_percent: Math.round((nutrition.carbs_g * 4) / totalCals * 100),
    protein_percent: Math.round((nutrition.protein_g * 4) / totalCals * 100),
    fat_percent: Math.round((nutrition.fat_g * 9) / totalCals * 100),
  };
}

/**
 * Adjust portions to hit target calorie range
 * Returns: adjusted_foods array with portion_multiplier applied
 */
function adjustPortionsToCalories(foods = [], targetCalories = 500) {
  const currentNutrition = calculateMealNutrition(foods);
  const currentCalories = currentNutrition.calories;

  if (currentCalories === 0 || !Array.isArray(foods) || foods.length === 0) {
    return foods;
  }

  const multiplier = targetCalories / currentCalories;

  const adjusted = foods.map(food => ({
    ...food,
    portion_multiplier: multiplier,
    calories: (food.calories || 0) * multiplier,
    protein_g: (food.protein_g || 0) * multiplier,
    carbs_g: (food.carbs_g || 0) * multiplier,
    fat_g: (food.fat_g || 0) * multiplier,
    fiber_g: (food.fiber_g || 0) * multiplier,
    sugar_g: (food.sugar_g || 0) * multiplier,
    sodium_mg: (food.sodium_mg || 0) * multiplier,
    glycemic_index: food.glycemic_index, // GI doesn't scale with portion
  }));

  return adjusted;
}

/**
 * Classify meal nutrition quality
 */
function classifyNutritionQuality(nutrition) {
  const quality = {
    protein_score: 0,
    fiber_score: 0,
    sugar_score: 0,
    sodium_score: 0,
    overall_quality: 'moderate',
  };

  // Protein scoring (higher is better)
  if (nutrition.protein_g >= 25) quality.protein_score = 'excellent';
  else if (nutrition.protein_g >= 15) quality.protein_score = 'good';
  else if (nutrition.protein_g >= 10) quality.protein_score = 'adequate';
  else quality.protein_score = 'low';

  // Fiber scoring (higher is better)
  if (nutrition.fiber_g >= 8) quality.fiber_score = 'excellent';
  else if (nutrition.fiber_g >= 5) quality.fiber_score = 'good';
  else if (nutrition.fiber_g >= 3) quality.fiber_score = 'adequate';
  else quality.fiber_score = 'low';

  // Sugar scoring (lower is better)
  if (nutrition.sugar_g <= 5) quality.sugar_score = 'excellent';
  else if (nutrition.sugar_g <= 10) quality.sugar_score = 'good';
  else if (nutrition.sugar_g <= 20) quality.sugar_score = 'moderate';
  else quality.sugar_score = 'high';

  // Sodium scoring (lower is better)
  if (nutrition.sodium_mg <= 300) quality.sodium_score = 'excellent';
  else if (nutrition.sodium_mg <= 600) quality.sodium_score = 'good';
  else if (nutrition.sodium_mg <= 900) quality.sodium_score = 'moderate';
  else quality.sodium_score = 'high';

  // Overall quality determination
  const scores = [quality.protein_score, quality.fiber_score];
  const excellentCount = scores.filter(s => s === 'excellent').length;
  const goodCount = scores.filter(s => s === 'good').length;

  if (excellentCount >= 2) quality.overall_quality = 'excellent';
  else if (excellentCount + goodCount >= 2) quality.overall_quality = 'good';
  else if (quality.sugar_score === 'low' && quality.sodium_score === 'excellent')
    quality.overall_quality = 'good';
  else quality.overall_quality = 'moderate';

  return quality;
}

/**
 * Compare meal nutrition against constraints
 * Returns: { meets_all: bool, violations: [], warnings: [] }
 */
function compareAgainstConstraints(nutrition, constraints = {}) {
  const violations = [];
  const warnings = [];

  if (!constraints || Object.keys(constraints).length === 0) {
    return { meets_all: true, violations: [], warnings: [] };
  }

  // HARD LIMITS (violations)
  if (constraints.calories_max && nutrition.calories > constraints.calories_max) {
    violations.push(
      `Calories: ${nutrition.calories}kcal > limit ${constraints.calories_max}kcal`
    );
  }

  if (constraints.calories_min && nutrition.calories < constraints.calories_min) {
    violations.push(
      `Calories: ${nutrition.calories}kcal < limit ${constraints.calories_min}kcal`
    );
  }

  if (constraints.carbs_max_g && nutrition.carbs_g > constraints.carbs_max_g) {
    violations.push(`Carbs: ${nutrition.carbs_g}g > limit ${constraints.carbs_max_g}g`);
  }

  if (constraints.sodium_max_mg && nutrition.sodium_mg > constraints.sodium_max_mg) {
    violations.push(
      `Sodium: ${nutrition.sodium_mg}mg > limit ${constraints.sodium_max_mg}mg`
    );
  }

  if (constraints.sugar_max_g && nutrition.sugar_g > constraints.sugar_max_g) {
    violations.push(`Sugar: ${nutrition.sugar_g}g > limit ${constraints.sugar_max_g}g`);
  }

  // MINIMUM REQUIREMENTS (warnings if not met)
  if (constraints.protein_min_g && nutrition.protein_g < constraints.protein_min_g) {
    warnings.push(`Low protein: ${nutrition.protein_g}g < target ${constraints.protein_min_g}g`);
  }

  if (constraints.fiber_min_g && nutrition.fiber_g < constraints.fiber_min_g) {
    warnings.push(`Low fiber: ${nutrition.fiber_g}g < target ${constraints.fiber_min_g}g`);
  }

  // GLYCEMIC INDEX (for diabetes)
  if (constraints.glycemic_index_max && nutrition.glycemic_index > constraints.glycemic_index_max) {
    warnings.push(
      `High GI: ${nutrition.glycemic_index} > target ${constraints.glycemic_index_max}`
    );
  }

  return {
    meets_all: violations.length === 0,
    violations,
    warnings,
  };
}

/**
 * Generate nutrition summary for display
 */
function generateNutritionSummary(nutrition, constraints = {}) {
  const macros = getMacroDistribution(nutrition);
  const quality = classifyNutritionQuality(nutrition);
  const comparison = compareAgainstConstraints(nutrition, constraints);

  return {
    nutrition,
    macros,
    quality,
    comparison,
    summary_text: `${nutrition.calories}kcal | ${nutrition.protein_g}g protein | ${nutrition.carbs_g}g carbs | ${nutrition.fiber_g}g fiber | ${nutrition.sodium_mg}mg sodium`,
  };
}

module.exports = {
  calculateMealNutrition,
  getMacroDistribution,
  adjustPortionsToCalories,
  classifyNutritionQuality,
  compareAgainstConstraints,
  generateNutritionSummary,
};
