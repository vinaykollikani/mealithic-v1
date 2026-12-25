'use strict';

/**
 * CONDITION PROMPT BUILDER
 * Only includes conditions whose dietary limits trace directly to current
 * published clinical guidelines (Type 2 Diabetes and Hypertension).
 */

const CONDITION_INSTRUCTIONS = {
  'Type 2 Diabetes': {
    prefer: ['high-fiber whole grains', 'legumes', 'non-starchy vegetables', 'minimally processed carbohydrates', 'plant or lean proteins'],
    avoid: ['sugar-sweetened beverages', 'highly processed foods high in sodium or added sugars'],
    limits: {
      fiber: 'At least 14 g fiber per 1,000 kcal (ADA Standards of Care 2026)',
      sodium: 'Less than 2,300 mg/day (ADA Standards of Care 2026)',
      protein: '0.8–1.5 g/kg body weight/day; do not go below 0.8 g/kg (ADA Standards of Care 2026)',
      added_sugars: 'Less than 10% of daily calories (WHO Jan 2026); do not substitute total sugar for added sugar',
      carbohydrates: 'No single universal % cap; focus on minimally processed, high-fiber sources (ADA 2026)',
    },
  },
  'Hypertension': {
    prefer: ['fruits', 'vegetables', 'whole grains', 'low-fat dairy', 'legumes', 'nuts/seeds', 'potassium-rich whole foods'],
    avoid: ['high-sodium processed foods', 'added table salt', 'foods high in saturated fat'],
    limits: {
      sodium: 'Less than 2,300 mg/day, aiming for an ideal limit of less than 1,500 mg/day (2025 AHA/ACC)',
      potassium: '3,500–5,000 mg/day from food (2025 AHA/ACC, only in absence of CKD or potassium-affecting meds)',
      total_fat: 'Up to 27% of calories (NHLBI DASH Eating Plan)',
      saturated_fat: 'Up to 6% of calories (NHLBI DASH Eating Plan)',
      cholesterol: 'Up to 150 mg/day (NHLBI DASH Eating Plan)',
      fiber: 'At least 30 g/day (NHLBI DASH Eating Plan)',
    },
  },
};

function buildConditionAwarePrompt(
  userConditions = [],
  constraints = {},
  userPrefs = {},
  mealType = 'breakfast'
) {
  const conditionInstructions = userConditions
    .filter(c => CONDITION_INSTRUCTIONS[c.name || c])
    .map(condition => {
      const condName = condition.name || condition;
      const instructions = CONDITION_INSTRUCTIONS[condName];
      return `
CONDITION: ${condName}
  Preferred foods: ${instructions.prefer.join(', ')}
  Foods to avoid: ${instructions.avoid.join(', ')}
  Limits: ${Object.entries(instructions.limits).map(([k, v]) => `${k}: ${v}`).join('; ')}`;
    })
    .join('\n');

  const constraintsList = [];
  if (constraints.calories_min || constraints.calories_max) {
    constraintsList.push(`Calories: ${constraints.calories_min || 'N/A'}–${constraints.calories_max || 'N/A'} kcal/day`);
  }
  if (constraints.sodium_max_mg) constraintsList.push(`Sodium: < ${constraints.sodium_max_mg} mg/day`);
  if (constraints.sodium_ideal_max_mg) constraintsList.push(`Sodium ideal: < ${constraints.sodium_ideal_max_mg} mg/day`);
  if (constraints.potassium_min_mg) constraintsList.push(`Potassium: ${constraints.potassium_min_mg}–${constraints.potassium_max_mg || 5000} mg/day`);
  if (constraints.fiber_min_g) constraintsList.push(`Fiber: >= ${constraints.fiber_min_g} g/day`);
  if (constraints.saturated_fat_max_g) constraintsList.push(`Saturated fat: <= ${constraints.saturated_fat_max_g} g/day`);
  if (constraints.added_sugar_max_g) constraintsList.push(`Added sugar: < ${constraints.added_sugar_max_g} g/day`);

  return `
You are a nutrition meal-template assistant working strictly within verified guidelines.

${conditionInstructions || 'No specific chronic condition selected.'}

DAILY CONSTRAINTS:
${constraintsList.map(c => `  - ${c}`).join('\n') || '  - Standard adult balance'}

DIETARY PREFERENCES:
  - Diet style: ${userPrefs.diet_style || 'No restriction'}
  - Preferred cuisine: ${userPrefs.cuisine || 'Any'}

TASK: Generate 4 unique, simple, whole-food meal templates for ${mealType}.
Return ONLY a valid JSON array of objects with keys: meal_name, description, cuisine, ingredients (array), tags (array).
`.trim();
}

function getConditionInstructions(conditionName) {
  return CONDITION_INSTRUCTIONS[conditionName] || null;
}

function validatePromptIncludesConditions(prompt = '', conditions = []) {
  const missingConditions = conditions.filter(
    cond => !prompt.includes(cond.name || cond)
  );
  return { valid: missingConditions.length === 0, missingConditions };
}

module.exports = {
  buildConditionAwarePrompt,
  getConditionInstructions,
  validatePromptIncludesConditions,
  CONDITION_INSTRUCTIONS,
};
