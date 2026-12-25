'use strict';

/**
 * MEAL REALISM HELPER
 * Deterministic rules for ingredient penalties and hard nutrition caps.
 */

const RED_FLAG_INGREDIENTS = {
  hypertension: ['ghee', 'butter', 'salt', 'pickle', 'papad', 'canned', 'processed', 'cheese'],
  high_cholesterol: ['ghee', 'butter', 'lard', 'palm oil', 'coconut oil', 'cream', 'red meat', 'organ meat', 'egg yolk'],
  obesity: ['sugar', 'syrup', 'fried', 'deep fried', 'crispy', 'ghee', 'butter', 'mayo'],
  diabetes: ['sugar', 'jaggery', 'honey', 'refined', 'white rice', 'white bread', 'potato', 'maida'],
  kidney_disease: ['salt', 'sodium', 'banana', 'potato', 'spinach', 'tomato', 'lentil', 'high protein']
};

const MEAL_TYPE_CAPS = {
  breakfast: {
    max_calories: 500,
    max_fat: 25,
    max_sodium: 600,
    max_carbs: 80
  },
  lunch: {
    max_calories: 850,
    max_fat: 35,
    max_sodium: 800,
    max_carbs: 120
  },
  dinner: {
    max_calories: 650,
    max_fat: 25,
    max_sodium: 700,
    max_carbs: 90
  },
  snack: {
    max_calories: 250,
    max_fat: 12,
    max_sodium: 300,
    max_carbs: 40
  }
};

/**
 * Identify ingredients that violate condition-specific health guidelines
 */
function getIngredientPenalties(ingredients = [], conditions = []) {
  const penalties = [];
  const normalizedIngredients = ingredients.map(i =>
    String(i || '')
      .toLowerCase()
      .replace(/\b(without salt|no salt|unsalted|salt[- ]?free)\b/g, '')
  );

  for (const condition of conditions) {
    const condKey = String(condition || '').toLowerCase().replace(/\s+/g, '_');
    const redFlags = RED_FLAG_INGREDIENTS[condKey] || [];

    for (const flag of redFlags) {
      const offending = normalizedIngredients.filter(i => {
        if (flag === 'potato') {
          return i.replace(/sweet\s+potato/g, '').includes('potato');
        }
        return i.includes(flag);
      });
      if (offending.length > 0) {
        penalties.push({
          condition,
          flag,
          ingredients: offending,
        });
      }
    }
  }

  return penalties;
}

/**
 * Get hard sanity caps for a specific meal type, scaled to the user's calorie target
 * so high-calorie users (e.g. 3,800 kcal) are not artificially blocked at 2,500 kcal.
 */
function getMealTypeCaps(mealType, caloriesTarget = 2000) {
  const type = String(mealType).toLowerCase().includes('snack') ? 'snack' : String(mealType).toLowerCase();
  const base = MEAL_TYPE_CAPS[type] || MEAL_TYPE_CAPS.lunch;
  const target = Number(caloriesTarget);
  const ratio = Number.isFinite(target) && target > 0 ? Math.max(0.6, target / 2000) : 1;
  return {
    max_calories: Math.round(base.max_calories * ratio),
    max_fat: Math.round(base.max_fat * ratio),
    max_sodium: base.max_sodium, // Daily sodium cap does not scale up with calories
    max_carbs: Math.round(base.max_carbs * ratio),
  };
}

/**
 * Check if a meal's nutrition exceeds hard caps
 */
function validateNutritionCaps(nutrition = {}, mealType, caloriesTarget = 2000) {
  const caps = getMealTypeCaps(mealType, caloriesTarget);
  const violations = [];

  if (nutrition.calories > caps.max_calories) violations.push(`Calories (${nutrition.calories}) exceeds ${caps.max_calories}`);
  if (nutrition.fat_g > caps.max_fat) violations.push(`Fat (${nutrition.fat_g}g) exceeds ${caps.max_fat}g`);
  if (nutrition.sodium_mg > caps.max_sodium) violations.push(`Sodium (${nutrition.sodium_mg}mg) exceeds ${caps.max_sodium}mg`);
  if (nutrition.carbs_g > caps.max_carbs) violations.push(`Carbs (${nutrition.carbs_g}g) exceeds ${caps.max_carbs}g`);

  return {
    valid: violations.length === 0,
    violations
  };
}

module.exports = {
  getIngredientPenalties,
  getMealTypeCaps,
  validateNutritionCaps,
  RED_FLAG_INGREDIENTS
};
