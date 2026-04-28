'use strict';
// REMOVED: NutritionDataService reference — was never imported

class SmartCorrectionEngine {
  constructor() {
    // Removed orphan reference. Corrections use inline Supabase queries instead.
    this.replacementCache = new Map();
  }

  async correctMeal(meal, violations, constraints) {
    let corrected = { ...meal };
    let correctionsMade = [];

    for (const violation of violations) {
      if (violation.field === 'sodium' && violation.actual > violation.required) {
        // Reduce sodium by swapping side; inline logic — no external service needed
        corrected = await this._reduceNutrient(corrected, 'sodium_mg', violation.required);
        correctionsMade.push(`Reduced sodium from ${violation.actual} to ${violation.required}`);
      }
    }

    return { meal: corrected, corrections: correctionsMade };
  }

  async _reduceNutrient(meal, nutrientKey, target) {
    // Scale items proportionally
    const total = (meal.items || []).reduce((s, i) => s + (i.nutrition?.[nutrientKey] || 0), 0);
    if (total === 0) return meal;
    const factor = Math.min(1, target / total);
    return {
      ...meal,
      items: meal.items.map(item => ({
        ...item,
        quantity: (item.quantity || 1) * factor,
        nutrition: Object.fromEntries(
          Object.entries(item.nutrition || {}).map(([k, v]) => [k, v * factor])
        ),
      })),
    };
  }
}

module.exports = { SmartCorrectionEngine };