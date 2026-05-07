'use strict';

const ADJECTIVES = [
  'spicy', 'grilled', 'fresh', 'roasted', 'boiled', 'fried', 'steamed', 'baked', 
  'sweet', 'sour', 'hot', 'cold', 'raw', 'cooked', 'organic', 'homemade', 
  'creamy', 'crunchy', 'mashed', 'sliced', 'diced', 'chopped', 'mixed'
];

/**
 * Normalizes strings by removing adjectives and special characters.
 */
function normalizeString(str) {
  if (!str) return '';
  let normalized = String(str).toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const adj of ADJECTIVES) {
    normalized = normalized.replace(new RegExp(`\\b${adj}\\b`, 'g'), '').trim();
  }
  // Strip trailing "s" for basic singularization (e.g. "carrots" -> "carrot")
  normalized = normalized.replace(/s\b/g, '').trim();
  return normalized.replace(/\s+/g, ' ');
}

/**
 * Calculates a basic string similarity score (Jaccard index of words).
 */
function fuzzyMatchScore(str1, str2) {
  const words1 = new Set(str1.split(' '));
  const words2 = new Set(str2.split(' '));
  let intersection = 0;
  for (const w of words1) if (words2.has(w)) intersection++;
  const union = words1.size + words2.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Finds the safest fallback food for a missing item based on the meal template.
 */
function getSafeFallback(allFoods, mealType, categoryHint = 'staple') {
  const safePool = allFoods.filter(f => f.category === categoryHint);
  if (safePool.length > 0) {
    return safePool[Math.floor(Math.random() * safePool.length)];
  }
  // Utter fallback
  return allFoods[0];
}

/**
 * Maps an array of AI string suggestions to physical DB foods.
 */
function mapAIOutputToFoods(aiItemNames, allFoods, mealType) {
  if (!Array.isArray(aiItemNames) || !Array.isArray(allFoods) || allFoods.length === 0) {
    return [];
  }

  const mappedFoods = [];
  const usedIds = new Set();
  
  // Pre-normalize DB foods for speed
  const dbCache = allFoods.map(food => ({
    ...food,
    _exact: String(food.name).toLowerCase().trim(),
    _norm: normalizeString(food.name),
  }));

  for (const aiName of aiItemNames) {
    const exactQuery = String(aiName).toLowerCase().trim();
    const normQuery = normalizeString(aiName);
    
    let matchedFood = null;
    let confidence = 0;

    // 1. Exact Match
    matchedFood = dbCache.find(f => f._exact === exactQuery && !usedIds.has(f.food_id));
    if (matchedFood) {
      confidence = 1.0;
    }

    // 2. Normalized Match (Substring)
    if (!matchedFood && normQuery.length > 2) {
      matchedFood = dbCache.find(f => (f._norm.includes(normQuery) || normQuery.includes(f._norm)) && !usedIds.has(f.food_id));
      if (matchedFood) confidence = 0.8;
    }

    // 3. Fuzzy Match
    if (!matchedFood && normQuery.length > 2) {
      let bestScore = 0.4; // Minimum threshold
      for (const f of dbCache) {
        if (usedIds.has(f.food_id)) continue;
        const score = fuzzyMatchScore(normQuery, f._norm);
        if (score > bestScore) {
          bestScore = score;
          matchedFood = f;
          confidence = score;
        }
      }
    }

    // 4. Fallback / Replacement
    if (!matchedFood) {
      console.warn(`[foodMappingService] Unmatched AI item: "${aiName}". Using category fallback.`);
      // Heuristic: If it sounds like meat, fallback to protein. Else staple.
      const isProtein = normQuery.includes('chicken') || normQuery.includes('fish') || normQuery.includes('paneer') || normQuery.includes('tofu');
      matchedFood = getSafeFallback(allFoods, mealType, isProtein ? 'protein' : 'staple');
      confidence = 0.1;
    }

    if (matchedFood) {
      console.log(`[foodMappingService] Mapped "${aiName}" -> "${matchedFood.name}" (Confidence: ${Math.round(confidence * 100)}%)`);
      mappedFoods.push(matchedFood);
      usedIds.add(matchedFood.food_id);
    }
  }

  return mappedFoods;
}

/**
 * Validates the mapped meal to ensure it meets DB insertion criteria.
 */
function validateMappedMeal(mappedFoods) {
  if (!mappedFoods || mappedFoods.length === 0) return false;
  // Ensure all are valid DB rows
  const allValid = mappedFoods.every(f => f.food_id && typeof f.calories === 'number');
  return allValid;
}

module.exports = {
  mapAIOutputToFoods,
  validateMappedMeal,
  normalizeString,
};
