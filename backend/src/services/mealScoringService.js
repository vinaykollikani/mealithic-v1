'use strict';

/**
 * DEPRECATED: Scoring service is no longer used.
 * The system now uses simple constraint-based validation instead of scoring.
 * 
 * This file is kept for backward compatibility only.
 * See conditionValidator.js for the new validation approach.
 */

/**
 * DEPRECATED - Do not use
 * Stub for backward compatibility only
 */
function scoreMeal(meal) {
  console.warn('[mealScoringService] scoreMeal() is deprecated. Use conditionValidator instead.');
  return {
    score: 50,
    breakdown: {
      nutrition: 50,
      condition: 50,
      preference: 50,
      diversity_penalty: 0,
    },
  };
}

function getMealTags(meal) {
  console.warn('[mealScoringService] getMealTags() is deprecated.');
  return [];
}

module.exports = {
  scoreMeal,
  getMealTags,
};

