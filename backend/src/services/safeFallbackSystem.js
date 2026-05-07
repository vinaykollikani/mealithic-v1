'use strict';

/**
 * Safe Fallback System
 * 
 * Provides guaranteed fallback meals and safe defaults when main system fails.
 * Used as last resort when:
 * - meal_templates table is empty
 * - All constraint filtering fails
 * - AI/ML services are unavailable
 * - DB connectivity issues
 */

// ✅ EMERGENCY MEALS - Universal, safe fallbacks
const EMERGENCY_MEALS = {
  breakfast: {
    name: 'Oats + Banana + Milk',
    item_names: ['Oats', 'Banana', 'Milk'],
    total_calories: 350,
    total_protein: 12,
    total_carbs: 55,
    total_fat: 8,
    total_fiber: 6,
    total_sugar: 18,
    total_sodium: 80,
  },
  lunch: {
    name: 'Brown Rice + Dal Tadka + Mixed Veg',
    item_names: ['Brown Rice', 'Dal Tadka', 'Mixed Veg'],
    total_calories: 520,
    total_protein: 18,
    total_carbs: 72,
    total_fat: 14,
    total_fiber: 8,
    total_sugar: 6,
    total_sodium: 450,
  },
  dinner: {
    name: 'Whole Wheat Roti + Paneer Curry + Salad',
    item_names: ['Whole Wheat Roti', 'Paneer Curry', 'Salad'],
    total_calories: 480,
    total_protein: 22,
    total_carbs: 50,
    total_fat: 18,
    total_fiber: 7,
    total_sugar: 5,
    total_sodium: 400,
  },
  snack: {
    name: 'Roasted Chana + Buttermilk',
    item_names: ['Roasted Chana', 'Buttermilk'],
    total_calories: 180,
    total_protein: 10,
    total_carbs: 22,
    total_fat: 4,
    total_fiber: 5,
    total_sugar: 4,
    total_sodium: 120,
  },
  morning_snack: {
    name: 'Mixed Fruit Bowl',
    item_names: ['Apple', 'Banana', 'Pomegranate'],
    total_calories: 150,
    total_protein: 2,
    total_carbs: 35,
    total_fat: 1,
    total_fiber: 4,
    total_sugar: 25,
    total_sodium: 5,
  },
  evening_snack: {
    name: 'Sprouts Chaat',
    item_names: ['Sprouts', 'Onion', 'Lemon'],
    total_calories: 160,
    total_protein: 9,
    total_carbs: 24,
    total_fat: 2,
    total_fiber: 6,
    total_sugar: 3,
    total_sodium: 60,
  },
};

/**
 * Get fallback meal for a meal type
 * @param {string} mealType - breakfast, lunch, dinner, snack, etc.
 * @returns {object} Safe meal object
 */
function getFallbackMeal(mealType) {
  const type = String(mealType || '').toLowerCase();
  
  if (EMERGENCY_MEALS[type]) {
    return EMERGENCY_MEALS[type];
  }

  // Normalize snack variants
  if (type.includes('snack')) {
    if (type.includes('morning')) return EMERGENCY_MEALS.morning_snack;
    if (type.includes('evening')) return EMERGENCY_MEALS.evening_snack;
    return EMERGENCY_MEALS.snack;
  }
  
  return EMERGENCY_MEALS.lunch;
}

/**
 * Get full 7-day fallback plan
 * @returns {object} Complete meal plan with all days filled
 */
function getFullFallbackPlan() {
  const meals = [];
  
  for (let day = 0; day < 7; day++) {
    meals.push({
      day: day,
      breakfast: getFallbackMeal('breakfast'),
      lunch: getFallbackMeal('lunch'),
      dinner: getFallbackMeal('dinner'),
      snack: getFallbackMeal('snack'),
    });
  }
  
  return {
    meals,
    totalNutrition: {
      total_calories: 1530 * 7,
      total_protein: 62 * 7,
      total_carbs: 199 * 7,
      total_fat: 44 * 7,
      total_fiber: 26 * 7,
      total_sugar: 33 * 7,
      total_sodium: 950 * 7,
    },
    source: 'fallback',
    reason: 'System unavailable, using emergency meals',
  };
}

/**
 * Validate meal structure
 * @param {object} meal - Meal to validate
 * @returns {boolean} Whether meal has required fields
 */
function isValidMeal(meal) {
  if (!meal || typeof meal !== 'object') return false;
  
  return !!(
    meal.name &&
    (meal.total_calories || meal.calories) &&
    (meal.total_protein || meal.protein)
  );
}

/**
 * Validate plan structure
 * @param {object} plan - Plan to validate
 * @returns {boolean} Whether plan is valid
 */
function isValidPlan(plan) {
  if (!plan || typeof plan !== 'object') return false;
  
  if (!Array.isArray(plan.meals)) return false;
  if (plan.meals.length === 0) return false;
  
  // Check first day has meals
  const firstDay = plan.meals[0];
  if (!firstDay || !firstDay.breakfast || !firstDay.lunch || !firstDay.dinner) {
    return false;
  }
  
  return true;
}

/**
 * Safe meal creation with guaranteed output
 * @param {string} mealType - Type of meal
 * @param {object} options - Additional options
 * @returns {object} Valid meal object
 */
function createSafeMeal(mealType, options = {}) {
  const fallback = getFallbackMeal(mealType);
  
  // Merge with options if provided
  return {
    ...fallback,
    meal_type: mealType,
    is_safe_fallback: true,
    created_at: new Date().toISOString(),
    ...options,
  };
}

/**
 * Ensure meal has all required fields
 * @param {object} meal - Meal to normalize
 * @returns {object} Normalized meal
 */
function normalizeMeal(meal) {
  if (!isValidMeal(meal)) {
    return createSafeMeal('lunch');
  }
  
  // Ensure all fields have a value
  return {
    name: meal.name || 'Unknown Meal',
    item_names: meal.item_names || [],
    meal_type: meal.meal_type || 'lunch',
    total_calories: meal.total_calories || meal.calories || 400,
    total_protein: meal.total_protein || meal.protein || 15,
    total_carbs: meal.total_carbs || meal.carbs || 50,
    total_fat: meal.total_fat || meal.fat || 12,
    total_fiber: meal.total_fiber || meal.fiber || 5,
    total_sugar: meal.total_sugar || meal.sugar || 10,
    total_sodium: meal.total_sodium || meal.sodium || 400,
    ...meal,
  };
}

/**
 * Ensure plan is valid, fallback to emergency if needed
 * @param {object} plan - Plan to validate
 * @returns {object} Valid plan
 */
function ensureValidPlan(plan) {
  if (isValidPlan(plan)) {
    return plan;
  }
  
  console.warn('[safeFallbackSystem] Invalid plan, using fallback:', plan);
  return getFullFallbackPlan();
}

/**
 * Safe call wrapper for external services (ML, AI, etc.)
 * @param {function} fn - Async function to call
 * @param {object} fallback - Fallback value if fn fails
 * @param {number} timeoutMs - Timeout in milliseconds
 * @returns {promise} Result or fallback
 */
async function safeCall(fn, fallback = null, timeoutMs = 5000) {
  try {
    const timeout = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Timeout')), timeoutMs)
    );
    
    return await Promise.race([fn(), timeout]);
  } catch (err) {
    console.error('[safeFallbackSystem] Safe call failed, using fallback:', err.message);
    return fallback;
  }
}

module.exports = {
  EMERGENCY_MEALS,
  getFallbackMeal,
  getFullFallbackPlan,
  isValidMeal,
  isValidPlan,
  createSafeMeal,
  normalizeMeal,
  ensureValidPlan,
  safeCall,
};
