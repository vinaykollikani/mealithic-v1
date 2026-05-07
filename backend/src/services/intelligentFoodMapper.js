'use strict';

/**
 * INTELLIGENT FOOD MAPPER
 * Maps AI-generated ingredients to actual foods in the database
 * Strategy: Exact → Normalized → Fuzzy matching
 */

/**
 * Normalize ingredient name for matching
 * "Greek Yoghurt" → "greek yogurt"
 * Removes accents, diacritics, extra whitespace
 */
function normalizeString(str) {
  if (!str || typeof str !== 'string') return '';

  return String(str)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    // Remove common variations
    .replace(/ghee|clarified butter/g, 'ghee')
    .replace(/curd|yogurt|yoghurt/g, 'yogurt')
    .replace(/paneer|cottage cheese/g, 'paneer')
    .replace(/dal|daal|lentil/g, 'dal')
    .replace(/roti|naan|flatbread/g, 'roti')
    // Remove accents
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ç]/g, 'c');
}

/**
 * Calculate Levenshtein distance between two strings
 * Lower distance = more similar
 * Used for fuzzy matching when exact/normalized match fails
 */
function levenshteinDistance(a, b) {
  if (!a || !b) return Infinity;

  a = String(a).toLowerCase();
  b = String(b).toLowerCase();

  const matrix = [];

  // Initialize first row and column
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  // Fill matrix
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1 // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Food category mapping for safety validation
 * Prevents unsafe fuzzy matches like paneer→peanut
 * CRITICAL FIX #5: Restrict fuzzy food matching
 */
const FOOD_CATEGORIES = {
  dairy: ['paneer', 'milk', 'yogurt', 'curd', 'cheese', 'cottage', 'ghee', 'butter'],
  legumes: ['dal', 'lentil', 'beans', 'chickpea', 'peas', 'kidney', 'black'],
  grains: ['rice', 'wheat', 'roti', 'bread', 'pasta', 'noodle', 'oats', 'millet'],
  proteins: ['chicken', 'fish', 'meat', 'beef', 'mutton', 'pork', 'turkey', 'paneer', 'tofu'],
  vegetables: ['broccoli', 'spinach', 'carrot', 'potato', 'onion', 'tomato', 'cucumber', 'pepper'],
  nuts: ['nuts', 'almonds', 'walnuts', 'cashew', 'peanut', 'seeds']
};

/**
 * Infer food category from name
 */
function inferFoodCategory(foodName) {
  const normalized = normalizeString(foodName);
  for (const [category, keywords] of Object.entries(FOOD_CATEGORIES)) {
    for (const keyword of keywords) {
      if (normalized.includes(keyword)) {
        return category;
      }
    }
  }
  return null;
}

/**
 * Check if two foods are in compatible categories
 * Prevents paneer→peanut, tofu→tomato type errors
 */
function areCategoriesCompatible(ingredientName, foodName) {
  const ingredientCategory = inferFoodCategory(ingredientName);
  const foodCategory = inferFoodCategory(foodName);

  // If either category unknown, assume compatible (safer than blocking)
  if (!ingredientCategory || !foodCategory) {
    return true;
  }

  // Same category = definitely compatible
  if (ingredientCategory === foodCategory) {
    return true;
  }

  // Proteins can include legumes (alternative proteins)
  if ((ingredientCategory === 'proteins' && foodCategory === 'legumes') ||
      (ingredientCategory === 'legumes' && foodCategory === 'proteins')) {
    return true;
  }

  // Dairy can include certain nuts (almond milk, etc)
  if ((ingredientCategory === 'dairy' && foodCategory === 'nuts') ||
      (ingredientCategory === 'nuts' && foodCategory === 'dairy')) {
    const testName = normalizeString(ingredientName) + ' ' + normalizeString(foodName);
    if (testName.includes('milk') || testName.includes('butter')) {
      return true;
    }
  }

  return false;
}

/**
 * Match a single ingredient to the best available food
 * Returns: { food, matchType, confidence } or null
 * 
 * CRITICAL FIX #5: Now with category-aware fuzzy matching
 * Prevents dangerous matches like paneer→peanut
 */
function matchIngredientToFood(ingredientName, availableFoods = []) {
  if (!ingredientName || typeof ingredientName !== 'string' || availableFoods.length === 0) {
    return null;
  }

  const normalized = normalizeString(ingredientName);
  const fuzzyThreshold = 3; // Max Levenshtein distance for fuzzy match
  const MIN_FUZZY_CONFIDENCE = 0.6; // CRITICAL FIX: Require 60% confidence for fuzzy matches

  // 1. EXACT MATCH (normalized names are equal)
  for (const food of availableFoods) {
    if (normalizeString(food.name) === normalized) {
      return {
        food,
        matchType: 'exact',
        confidence: 1.0,
        distance: 0,
        safe: true
      };
    }
  }

  // 2. SUBSTRING MATCH (one contains the other)
  for (const food of availableFoods) {
    const foodNorm = normalizeString(food.name);
    if (foodNorm.includes(normalized) || normalized.includes(foodNorm)) {
      return {
        food,
        matchType: 'substring',
        confidence: 0.9,
        distance: 0,
        safe: true
      };
    }
  }

  // 3. FUZZY MATCH with category restrictions (Levenshtein distance)
  // CRITICAL FIX #5: Only accept if categories are compatible
  let bestMatch = null;
  let bestDistance = Infinity;
  let bestDistance2 = Infinity; // Second best for context

  for (const food of availableFoods) {
    const distance = levenshteinDistance(normalized, normalizeString(food.name));
    if (distance < bestDistance) {
      bestDistance2 = bestDistance;
      bestDistance = distance;
      bestMatch = food;
    }
  }

  if (bestDistance <= fuzzyThreshold) {
    const confidence = 1 - bestDistance / 10; // Convert to 0–1 scale
    
    // CRITICAL FIX #5: Check category compatibility for fuzzy matches
    const categoriesCompatible = areCategoriesCompatible(ingredientName, bestMatch.name);
    const isSafeMatch = confidence >= MIN_FUZZY_CONFIDENCE && categoriesCompatible;

    if (isSafeMatch) {
      return {
        food: bestMatch,
        matchType: 'fuzzy',
        confidence,
        distance: bestDistance,
        safe: true,
        categoryMatch: categoriesCompatible,
        alternativeDistance: bestDistance2
      };
    } else {
      // Log why fuzzy match was rejected
      if (!categoriesCompatible) {
        console.warn(
          `[FUZZY_REJECTED] "${ingredientName}" ≈ "${bestMatch.name}" - categories incompatible`
        );
      }
      if (confidence < MIN_FUZZY_CONFIDENCE) {
        console.warn(
          `[FUZZY_REJECTED] "${ingredientName}" ≈ "${bestMatch.name}" - low confidence ${confidence.toFixed(2)}`
        );
      }
      return null;
    }
  }

  // 4. NO MATCH
  return null;
}

/**
 * Map all ingredients in a meal template to foods
 * Returns detailed mapping result with success/failure breakdown
 */
async function mapMealIngredientsToFoods(mealTemplate, availableFoods = []) {
  const ingredients = mealTemplate.ingredients || [];
  const mappedFoods = [];
  const failedIngredients = [];
  const mappingLog = [];

  if (ingredients.length === 0) {
    return {
      success: false,
      foods: [],
      food_ids: [],
      failedCount: 0,
      successCount: 0,
      successRate: 0,
      mappingLog,
    };
  }

  for (const ingredient of ingredients) {
    const match = matchIngredientToFood(ingredient, availableFoods);

    if (match) {
      mappedFoods.push(match.food);
      mappingLog.push({
        ingredient,
        status: 'success',
        matched_food: match.food.name,
        food_id: match.food.food_id,
        match_type: match.matchType,
        confidence: match.confidence,
      });
    } else {
      failedIngredients.push(ingredient);
      mappingLog.push({
        ingredient,
        status: 'failed',
        matched_food: null,
        food_id: null,
      });
    }
  }

  const successCount = mappedFoods.length;
  const failedCount = failedIngredients.length;
  const successRate = ingredients.length > 0 ? (successCount / ingredients.length) * 100 : 0;

  // Reject meal if >30% unmapped or <50% mapped successfully
  const isValid = successRate >= 70 && successCount >= 2;

  return {
    success: isValid,
    foods: mappedFoods,
    food_ids: mappedFoods.map(f => f.food_id),
    successCount,
    failedCount,
    successRate: Math.round(successRate),
    failedIngredients,
    mappingLog,
  };
}

/**
 * Batch map multiple meal templates
 */
async function mapMultipleMealsToFoods(mealTemplates, availableFoods) {
  const results = {};

  for (const template of mealTemplates) {
    const mealName = template.meal_name || 'Unknown';
    const mappingResult = await mapMealIngredientsToFoods(template, availableFoods);
    results[mealName] = mappingResult;
  }

  return results;
}

/**
 * Get mapping statistics
 * Useful for debugging and monitoring
 */
function getMappingStatistics(mappingResults) {
  const stats = {
    total_meals: 0,
    successful_meals: 0,
    total_ingredients: 0,
    successful_mappings: 0,
    failed_mappings: 0,
    overall_success_rate: 0,
  };

  for (const result of Object.values(mappingResults)) {
    if (result.success) stats.successful_meals++;
    stats.total_meals++;
    stats.total_ingredients += result.mappingLog.length;
    stats.successful_mappings += result.successCount;
    stats.failed_mappings += result.failedCount;
  }

  stats.overall_success_rate =
    stats.total_ingredients > 0
      ? Math.round((stats.successful_mappings / stats.total_ingredients) * 100)
      : 0;

  return stats;
}

/**
 * Safe fallback: if ingredient cannot be mapped,
 * try category-based fallback (e.g., if "brown rice" fails, use "white rice")
 */
const FALLBACK_MAPPINGS = {
  'brown rice': ['white rice', 'rice'],
  'whole wheat roti': ['roti', 'wheat bread'],
  'greek yogurt': ['yogurt', 'curd'],
  paneer: ['tofu', 'cottage cheese'],
  'olive oil': ['vegetable oil', 'coconut oil'],
  'almond butter': ['peanut butter', 'sesame paste'],
  'whole wheat bread': ['bread', 'roti'],
};

/**
 * Apply safe fallback mapping
 */
function applyFallbackMapping(ingredient, availableFoods) {
  const normalizedIngredient = normalizeString(ingredient);
  const fallbacks = FALLBACK_MAPPINGS[normalizedIngredient] || [];

  for (const fallback of fallbacks) {
    const match = matchIngredientToFood(fallback, availableFoods);
    if (match) {
      return {
        food: match.food,
        fallback: true,
        original: ingredient,
        replacement: fallback,
      };
    }
  }

  return null;
}

module.exports = {
  matchIngredientToFood,
  mapMealIngredientsToFoods,
  mapMultipleMealsToFoods,
  normalizeString,
  levenshteinDistance,
  getMappingStatistics,
  applyFallbackMapping,
};
