'use strict';

/**
 * MEAL SCORING ENGINE
 * Scores valid meals across multiple dimensions
 * Selects the best meal based on condition compatibility and quality
 */

/**
 * Score condition compatibility
 * Higher if meal tags match condition keywords
 */
function scoreConditionCompatibility(meal, conditions = []) {
  let score = 50; // Base score

  if (!conditions || conditions.length === 0) {
    return score;
  }

  const mealTags = (meal.tags || []).map(t => String(t).toLowerCase());

  // Build condition keywords
  const conditionKeywords = new Set();
  for (const condition of conditions) {
    const condName = (condition.name || '').toLowerCase();

    if (condName.includes('diabetes')) {
      conditionKeywords.add('low_gi');
      conditionKeywords.add('low_sugar');
      conditionKeywords.add('high_fiber');
      conditionKeywords.add('diabetes_friendly');
    }

    if (condName.includes('hypertension') || condName.includes('blood pressure')) {
      conditionKeywords.add('low_sodium');
      conditionKeywords.add('low_fat');
      conditionKeywords.add('heart_healthy');
    }

    if (condName.includes('weight') || condName.includes('obesity')) {
      conditionKeywords.add('high_protein');
      conditionKeywords.add('low_calorie');
      conditionKeywords.add('low_fat');
    }

    if (condName.includes('kidney')) {
      conditionKeywords.add('low_sodium');
      conditionKeywords.add('moderate_protein');
      conditionKeywords.add('low_potassium');
    }

    if (condName.includes('cholesterol')) {
      conditionKeywords.add('low_fat');
      conditionKeywords.add('low_saturated');
      conditionKeywords.add('high_fiber');
    }

    if (condName.includes('pcos')) {
      conditionKeywords.add('low_gi');
      conditionKeywords.add('high_protein');
      conditionKeywords.add('high_fiber');
    }
  }

  // Count matching tags
  const matchingTags = mealTags.filter(tag => conditionKeywords.has(tag)).length;
  const bonusPerTag = 15;
  score = Math.min(100, 50 + matchingTags * bonusPerTag);

  return score;
}

/**
 * Score nutrition quality
 */
function scoreNutritionQuality(nutrition) {
  let score = 50; // Base score

  // Protein scoring (prefer 15–40g per meal)
  const protein = nutrition.protein_g || 0;
  if (protein >= 20 && protein <= 35) score += 20;
  else if (protein >= 15 && protein <= 40) score += 15;
  else if (protein >= 10 && protein <= 45) score += 10;

  // Fiber scoring (prefer 5g+)
  const fiber = nutrition.fiber_g || 0;
  if (fiber >= 8) score += 15;
  else if (fiber >= 5) score += 10;
  else if (fiber >= 3) score += 5;

  // Sugar scoring (prefer <10g)
  const sugar = nutrition.sugar_g || 0;
  if (sugar <= 5) score += 10;
  else if (sugar <= 10) score += 5;
  else if (sugar > 20) score -= 10;

  // Balance scoring (good macro ratio)
  const carbs = nutrition.carbs_g || 0;
  const fat = nutrition.fat_g || 0;
  if (carbs > 0 && fat > 0) {
    const ratio = fat / carbs;
    if (ratio >= 0.15 && ratio <= 0.5) score += 10; // Good balance
  }

  // Glycemic Index scoring (lower GI is better)
  const gi = nutrition.glycemic_index || 0;
  if (gi <= 55) score += 10;
  else if (gi <= 70) score += 5;
  else if (gi > 85) score -= 10;

  return Math.min(100, Math.max(0, score));
}

/**
 * Score cuisine preference
 */
function scoreCuisinePreference(meal, userPrefs = {}) {
  const preferredCuisines = userPrefs.cuisine || [];

  if (!preferredCuisines || preferredCuisines.length === 0) {
    return 70; // Neutral if no preference
  }

  const mealCuisine = String(meal.cuisine || 'indian').toLowerCase();

  if (preferredCuisines.includes(mealCuisine)) {
    return 100; // Perfect match
  }

  // Partial credit for similar cuisines
  const cuisineSimilarity = {
    indian: ['asian', 'south_asian'],
    asian: ['indian', 'chinese', 'japanese', 'thai'],
    italian: ['mediterranean', 'european'],
    mexican: ['latin_american'],
  };

  const similar = cuisineSimilarity[mealCuisine] || [];
  for (const preferred of preferredCuisines) {
    if (similar.includes(preferred)) {
      return 75; // Similar cuisine
    }
  }

  return 50; // Different cuisine
}

/**
 * Score ingredient diversity
 */
function scoreIngredientDiversity(meal) {
  const ingredientCount = (meal.ingredients || []).length;

  if (ingredientCount >= 5) return 90;
  if (ingredientCount >= 4) return 75;
  if (ingredientCount >= 3) return 60;
  if (ingredientCount >= 2) return 40;
  return 20;
}

/**
 * Score protein quality
 */
function scoreProteinQuality(meal) {
  let score = 40; // Base score

  const mealTags = (meal.tags || []).map(t => String(t).toLowerCase());

  // Bonus for complete proteins
  if (mealTags.includes('complete_protein')) score += 20;

  // Bonus for high protein
  if (mealTags.includes('high_protein')) score += 15;

  // Bonus for lean protein
  if (mealTags.includes('lean')) score += 10;

  // Check ingredients for protein keywords
  const ingredients = (meal.ingredients || []).map(i => String(i).toLowerCase());
  const proteinIngredients = [
    'chicken',
    'fish',
    'paneer',
    'dal',
    'lentil',
    'tofu',
    'egg',
    'legume',
  ];

  for (const ingredient of ingredients) {
    if (proteinIngredients.some(p => ingredient.includes(p))) {
      score += 10;
      break;
    }
  }

  return Math.min(100, score);
}

/**
 * Meal-type-specific scoring adjustments
 * CRITICAL FIX #7: Different meals have different nutritional goals
 */
/**
 * Meal-type-specific scoring adjustments
 * CRITICAL FIX #7: Different meals have different nutritional goals
 */
const MEAL_TYPE_PREFERENCES = {
  breakfast: {
    target_calories: 400,
    prefer_tags: ['energizing', 'balanced', 'whole_grains'],
    prefer_protein_min: 15,
    prefer_fiber_min: 5,
    prefer_sugar_max: 8,
    weight: {
      condition_compatibility: 0.35,
      nutrition_quality: 0.30,
      cuisine_preference: 0.10,
      ingredient_diversity: 0.15,
      protein_quality: 0.10
    }
  },
  lunch: {
    target_calories: 700,
    prefer_tags: ['satisfying', 'balanced', 'complete'],
    prefer_protein_min: 25,
    prefer_fiber_min: 8,
    prefer_sugar_max: 10,
    weight: {
      condition_compatibility: 0.30,
      nutrition_quality: 0.25,
      cuisine_preference: 0.15,
      ingredient_diversity: 0.20,
      protein_quality: 0.10
    }
  },
  dinner: {
    target_calories: 550,
    prefer_tags: ['light', 'easy_digest', 'lean'],
    prefer_protein_min: 20,
    prefer_fiber_min: 6,
    prefer_sugar_max: 8,
    weight: {
      condition_compatibility: 0.40,
      nutrition_quality: 0.25,
      cuisine_preference: 0.15,
      ingredient_diversity: 0.10,
      protein_quality: 0.10
    }
  },
  snack: {
    target_calories: 200,
    prefer_tags: ['light', 'healthy', 'satiety'],
    prefer_protein_min: 8,
    prefer_fiber_min: 3,
    prefer_sugar_max: 5,
    weight: {
      condition_compatibility: 0.30,
      nutrition_quality: 0.40,
      cuisine_preference: 0.10,
      ingredient_diversity: 0.10,
      protein_quality: 0.10
    }
  }
};

const realismHelper = require('./mealRealismHelper');

/**
 * Score ingredient realism based on conditions
 * Strongly penalize ingredients like ghee/butter for heart conditions
 */
function scoreIngredientRealism(meal, conditions = []) {
  const ingredients = Array.isArray(meal.item_names) ? meal.item_names : (meal.ingredients || []);
  const conditionNames = conditions.map(c => c.name || c);
  const penalties = realismHelper.getIngredientPenalties(ingredients, conditionNames);
  
  // Start with 100, subtract 20 per violation category
  let score = 100;
  score -= (penalties.length * 25);
  
  return Math.max(0, score);
}

/**
 * Enhanced scoring including meal-type context and realism
 */
function scoreMealWithMealType(meal, conditions = [], userPrefs = {}, mealType) {
  const typeKey = String(mealType).toLowerCase().includes('snack') ? 'snack' : mealType.toLowerCase();
  const config = MEAL_TYPE_PREFERENCES[typeKey] || MEAL_TYPE_PREFERENCES.lunch;
  
  const breakdown = {
    condition_compatibility: scoreConditionCompatibility(meal, conditions),
    nutrition_quality: scoreNutritionQuality(meal.nutrition || meal),
    cuisine_preference: scoreCuisinePreference(meal, userPrefs),
    ingredient_diversity: scoreIngredientDiversity(meal),
    protein_quality: scoreProteinQuality(meal),
    realism_score: scoreIngredientRealism(meal, conditions)
  };

  // Adjust nutrition quality based on meal-type caps
  const capValidation = realismHelper.validateNutritionCaps(meal.nutrition || meal, mealType);
  if (!capValidation.valid) {
    breakdown.nutrition_quality = Math.max(0, breakdown.nutrition_quality - 40);
  }

  // Weighted average using meal-type weights
  const weights = config.weight;
  let totalScore = 
    breakdown.condition_compatibility * weights.condition_compatibility +
    breakdown.nutrition_quality * weights.nutrition_quality +
    breakdown.cuisine_preference * weights.cuisine_preference +
    breakdown.ingredient_diversity * weights.ingredient_diversity +
    breakdown.protein_quality * weights.protein_quality;

  // Realism acts as a multiplier (0.5 to 1.0)
  const realismMultiplier = 0.7 + (breakdown.realism_score / 100) * 0.3;
  totalScore = totalScore * realismMultiplier;

  return {
    score: Math.round(Math.min(100, Math.max(0, totalScore))),
    breakdown
  };
}

/**
 * Score overall meal (backward compatible)
 * Returns: { score: 0–100, breakdown: { ... } }
 */
function scoreMeal(meal, conditions = [], userPrefs = {}, mealType = null) {
  // If meal type provided, use the enhanced version
  if (mealType) {
    return scoreMealWithMealType(meal, conditions, userPrefs, mealType);
  }

  // Otherwise use basic scoring (backward compatible)
  const breakdown = {
    condition_compatibility: scoreConditionCompatibility(meal, conditions),
    nutrition_quality: scoreNutritionQuality(meal.nutrition || {}),
    cuisine_preference: scoreCuisinePreference(meal, userPrefs),
    ingredient_diversity: scoreIngredientDiversity(meal),
    protein_quality: scoreProteinQuality(meal),
  };

  // Weighted average
  const score = Math.round(
    breakdown.condition_compatibility * 0.3 +
      breakdown.nutrition_quality * 0.25 +
      breakdown.cuisine_preference * 0.15 +
      breakdown.ingredient_diversity * 0.15 +
      breakdown.protein_quality * 0.15
  );

  return {
    score: Math.min(100, Math.max(0, score)),
    breakdown,
  };
}

/**
 * Score multiple meals and return ranked list
 */
function scoreMultipleMeals(meals, conditions = [], userPrefs = {}) {
  const scoredMeals = meals
    .map(meal => ({
      ...meal,
      scoring: scoreMeal(meal, conditions, userPrefs),
    }))
    .sort((a, b) => b.scoring.score - a.scoring.score); // Descending

  return scoredMeals;
}

/**
 * Select best meal from valid candidates
 */
function selectBestMeal(validMeals, conditions = [], userPrefs = {}) {
  if (!validMeals || validMeals.length === 0) {
    return null;
  }

  const scoredMeals = scoreMultipleMeals(validMeals, conditions, userPrefs);
  const bestMeal = scoredMeals[0];

  return {
    ...bestMeal,
    rank: 1,
    total_candidates: validMeals.length,
    ranked_list: scoredMeals.slice(0, 5), // Top 5
  };
}

/**
 * Generate ranking report for debugging
 */
function generateRankingReport(meals, conditions = [], userPrefs = {}) {
  const scoredMeals = scoreMultipleMeals(meals, conditions, userPrefs);

  return {
    total_meals: meals.length,
    ranked_meals: scoredMeals.map((meal, index) => ({
      rank: index + 1,
      meal_name: meal.meal_name,
      score: meal.scoring.score,
      breakdown: meal.scoring.breakdown,
    })),
    best_meal: scoredMeals[0]?.meal_name || 'None',
    best_score: scoredMeals[0]?.scoring.score || 0,
  };
}

module.exports = {
  scoreMeal,
  scoreMealWithMealType,
  scoreMultipleMeals,
  selectBestMeal,
  generateRankingReport,
  scoreConditionCompatibility,
  scoreNutritionQuality,
  scoreCuisinePreference,
  scoreIngredientDiversity,
  scoreProteinQuality,
  MEAL_TYPE_PREFERENCES
};
