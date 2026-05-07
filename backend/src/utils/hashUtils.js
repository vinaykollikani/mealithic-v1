'use strict';

const crypto = require('crypto');

/**
 * Normalizes diet style strings consistently.
 */
function normalizeDietStyle(value) {
  const diet = String(value || 'no restriction').toLowerCase().replace(/[_\s-]/g, '');
  if (diet === 'vegan') return 'vegan';
  if (diet === 'nonvegetarian' || diet === 'nonveg') return 'non-veg';
  return 'veg';
}

/**
 * Generates a purely deterministic SHA256 content hash for a meal.
 * Guarantees that identical food combinations always yield the same hash.
 */
function generateContentHash(meal) {
  if (!meal || !meal.meal_type) {
    throw new Error('generateContentHash: Invalid meal structure');
  }

  // 1. Sort food IDs deterministically
  let sortedFoodIds = [];
  if (Array.isArray(meal.food_ids)) {
    sortedFoodIds = [...meal.food_ids].map(String).sort();
  } else if (typeof meal.food_ids === 'string') {
    sortedFoodIds = meal.food_ids
      .split(',')
      .map(id => id.trim())
      .filter(Boolean)
      .sort();
  }

  // 2. Sort cuisines deterministically
  let sortedCuisine = [];
  if (Array.isArray(meal.cuisine)) {
    sortedCuisine = [...meal.cuisine].map(c => String(c).toLowerCase()).sort();
  }

  // 3. Extract purely deterministic core properties
  const normalizedPayload = {
    meal_type: String(meal.meal_type).toLowerCase(),
    diet_style: normalizeDietStyle(meal.diet_style),
    food_ids: sortedFoodIds,
    cuisine: sortedCuisine,
    // Add calorie constraints bounds as a safeguard if needed, 
    // but food_ids intrinsically defines the entire composition.
  };

  // 4. Generate SHA256 Hash
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(normalizedPayload))
    .digest('hex');
}

module.exports = {
  generateContentHash,
  normalizeDietStyle,
};
