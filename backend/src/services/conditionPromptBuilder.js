'use strict';

/**
 * CONDITION PROMPT BUILDER
 * Translates user conditions + constraints into AI instruction text
 * Ensures AI generates meals specifically suitable for medical conditions
 */

const CONDITION_INSTRUCTIONS = {
  'Type 2 Diabetes': {
    prefer: ['low glycemic index foods', 'high fiber foods', 'lean proteins', 'non-starchy vegetables', 'whole grains (foxtail millet, amaranth)', 'legumes'],
    avoid: ['refined carbohydrates', 'sugary drinks', 'white bread', 'fried foods', 'processed sweets', 'excessive tropical fruits'],
    limits: {
      carbs: 'Focus on low GI carbohydrates (max 45g per meal)',
      sugar: 'Strictly zero added sugar',
      fiber: 'Increase to at least 8g per meal',
      glycemic_index: 'Strictly GI < 55',
    },
  },
  'Hypertension': {
    prefer: ['potassium-rich foods', 'low-sodium options', 'whole grains', 'lean proteins', 'fresh vegetables', 'hibiscus/green tea'],
    avoid: ['processed foods', 'canned soups', 'salted snacks', 'butter', 'ghee (limit strictly)', 'high-sodium condiments', 'refined salt'],
    limits: {
      sodium: 'Strict limit (<400mg per meal)',
      oil: 'Minimal healthy oils (olive, avocado) only',
      processed: 'Avoid all pre-packaged items',
    },
  },
  'High Cholesterol': {
    prefer: ['plant-based proteins', 'soluble fiber (oats, barley)', 'lean meats', 'healthy fats (walnuts, seeds)', 'whole grains'],
    avoid: ['saturated fats', 'trans fats', 'organ meats', 'full-fat dairy', 'ghee', 'butter', 'coconut oil'],
    limits: {
      saturated_fat: 'Strict limit (<4g per meal)',
      cholesterol: 'Minimal animal-sourced fats',
    },
  },
  'Obesity': {
    prefer: ['high-protein options', 'high-fiber foods', 'whole grains', 'voluminous vegetables', 'lean meats', 'legumes'],
    avoid: ['high-calorie density foods', 'sugary items', 'fried foods', 'processed snacks', 'soda', 'excessive oil'],
    limits: {
      calories: 'Moderate portions (250–400 kcal)',
      fat: 'Restrict to <10g per meal',
      sugar: 'Zero added sugar',
    },
  },
  'Kidney Disease': {
    prefer: ['low-sodium foods', 'moderate protein', 'low-potassium options', 'cabbage', 'cauliflower', 'blueberries'],
    avoid: ['high-potassium foods (bananas, potatoes)', 'high-sodium foods', 'excess protein', 'cured meats', 'phosphorus-rich foods'],
    limits: {
      sodium: 'Critical restriction (<250mg per meal)',
      potassium: 'Monitor and restrict potassium strictly',
      protein: 'Controlled protein (0.6g per kg body weight)',
    },
  },
  'PCOS': {
    prefer: ['lean proteins', 'complex carbs', 'healthy fats', 'anti-inflammatory foods (turmeric, ginger)', 'high-fiber options'],
    avoid: ['refined sugars', 'saturated fats', 'processed foods', 'high glycemic foods', 'cow dairy (limit)'],
    limits: {
      carbs: 'Low GI only, moderate portions',
      protein: 'High protein (25g+ per meal)',
      fiber: 'High fiber (10g+ per meal)',
    },
  },
  'Prediabetes': {
    prefer: ['low glycemic foods', 'high fiber', 'lean proteins', 'whole grains'],
    avoid: ['refined carbs', 'sugary foods', 'white bread'],
    limits: {
      carbs: 'Limit refined carbs',
      fiber: 'At least 5g per meal',
    },
  },
  'Heart Disease': {
    prefer: ['heart-healthy fats', 'lean proteins', 'whole grains', 'vegetables', 'potassium-rich foods'],
    avoid: ['saturated fats', 'trans fats', 'high-sodium foods', 'fried foods'],
    limits: {
      saturated_fat: 'Less than 7% of calories',
      sodium: 'Less than 400mg per meal',
    },
  },
  'IBS': {
    prefer: ['low-FODMAP foods', 'gentle proteins', 'cooked vegetables', 'soluble fiber', 'rice'],
    avoid: ['high-FODMAP foods', 'spicy foods', 'high-fat foods', 'caffeine'],
    limits: {
      fiber: 'Gradual increase, start with soluble fiber',
      fat: 'Limit to 5g per meal',
      spice: 'Minimal spice',
    },
  },
  'Celiac Disease': {
    prefer: ['gluten-free grains', 'quinoa', 'rice', 'vegetables', 'meats', 'legumes'],
    avoid: ['wheat', 'barley', 'rye', 'processed foods with gluten'],
    limits: {
      gluten: '0mg gluten (strict)',
    },
  },
  'Hypothyroidism': {
    prefer: ['iodine-rich foods', 'selenium sources', 'iron-rich foods', 'lean proteins'],
    avoid: ['excessive soy', 'cruciferous raw vegetables (cook them)', 'high-fiber meals with medications'],
    limits: {
      iodine: 'Include iodine source in meals',
      timing: 'Space meals 4 hours from thyroid medication',
    },
  },
  'Gout': {
    prefer: ['low-purine foods', 'whole grains', 'vegetables', 'low-fat dairy'],
    avoid: ['high-purine foods', 'organ meats', 'red meat', 'seafood', 'alcohol'],
    limits: {
      purine: 'Limit to low-purine foods',
      protein: 'Moderate protein',
    },
  },
};

/**
 * Build condition-aware AI prompt
 * Translates user conditions + constraints into detailed AI instruction
 */
function buildConditionAwarePrompt(
  userConditions = [],
  constraints = {},
  userPrefs = {},
  mealType = 'breakfast'
) {
  // Format conditions into instructions
  const conditionInstructions = userConditions
    .map(condition => {
      const condName = condition.name || condition;
      const severity = condition.severity || 'moderate';
      const instructions = CONDITION_INSTRUCTIONS[condName] || {
        prefer: [],
        avoid: [],
        limits: {},
      };

      return `
CONDITION: ${condName} (${severity} severity)
  Preferred foods: ${(instructions.prefer || []).join(', ')}
  Foods to avoid: ${(instructions.avoid || []).join(', ')}
  Limits: ${
        Object.entries(instructions.limits || {})
          .map(([key, value]) => `${key}: ${value}`)
          .join('; ') || 'None specified'
      }`;
    })
    .join('\n');

  // Format constraints
  const constraintsList = [];
  if (constraints.calories_min || constraints.calories_max) {
    constraintsList.push(`Calories: ${constraints.calories_min || 'N/A'}–${constraints.calories_max || 'N/A'} kcal`);
  }
  if (constraints.carbs_max_g) {
    constraintsList.push(`Carbohydrates: Maximum ${constraints.carbs_max_g}g`);
  }
  if (constraints.sodium_max_mg) {
    constraintsList.push(`Sodium: Maximum ${constraints.sodium_max_mg}mg`);
  }
  if (constraints.sugar_max_g) {
    constraintsList.push(`Sugar: Maximum ${constraints.sugar_max_g}g`);
  }
  if (constraints.fiber_min_g) {
    constraintsList.push(`Fiber: Minimum ${constraints.fiber_min_g}g`);
  }
  if (constraints.protein_min_g) {
    constraintsList.push(`Protein: Minimum ${constraints.protein_min_g}g`);
  }

  const userConstraintsSummary = `
NUTRITION CONSTRAINTS FOR THIS MEAL:
${constraintsList.length > 0 ? constraintsList.map(c => `  - ${c}`).join('\n') : '  - No specific constraints'}
`;

  // Format dietary restrictions
  const dietaryRestrictions = `
DIETARY RESTRICTIONS:
  - Diet style: ${userPrefs.diet_style || 'No restriction'}
  - Preferred cuisine: ${userPrefs.cuisine || 'Any'}
  - Allergies: ${(userPrefs.allergies || []).join(', ') || 'None'}
  - Cooking time: ${userPrefs.cooking_time || 'Flexible'}
`;

  // Build final prompt
  const finalPrompt = `
You are a medical nutrition AI generating meal templates for a patient with specific health conditions.

${conditionInstructions}

${userConstraintsSummary}

${dietaryRestrictions}

IMPORTANT INSTRUCTIONS:
1. Generate REAL PREPARED MEAL NAMES (e.g., "Millet Vegetable Khichdi", "Spiced Tofu Buddha Bowl", "Lentil Power Porridge", "Chicken & Rice Wellness Plate").
2. NEVER use raw ingredient lists with " + " as names (STRICTLY FORBIDDEN: "Rice + Dal + Ghee").
3. Descriptions must be WELLNESS-ORIENTED and mention specific condition benefits (e.g., "Heart-friendly breakfast designed to support healthy blood pressure with potassium-rich ingredients.").
4. Ingredients must be simple, natural items that exist in a standard food database.
5. NEVER include estimated calories, macros, or nutrition values.
6. Ensure all ingredients strictly respect the "Avoid" lists for the conditions provided.
7. Focus on culinary realism—the meal should sound like it was prepared by a professional chef/nutritionist.
8. Use diverse suffixes: Bowl, Plate, Medley, Stir Fry, Curry, Khichdi, Pilaf.

TASK: Generate 4 unique, diverse meal templates for ${mealType}.

For EACH meal template, provide ONLY:
{
  "meal_name": "string (Professional, appetizing meal name - NO PLUS SIGNS)",
  "description": "string (Wellness-focused benefit description)",
  "cuisine": "string (e.g., indian, mediterranean, continental)",
  "ingredients": ["ingredient1", "ingredient2", ...],
  "tags": ["tag1", "tag2", ...]
}

Return ONLY the JSON array, no other text.

Example output format:
[
  {
    "meal_name": "Grilled Chicken & Brown Rice Wellness Bowl",
    "description": "Lean protein with whole grain and vegetables, suitable for diabetes and hypertension.",
    "cuisine": "indian",
    "ingredients": ["chicken breast", "brown rice", "broccoli", "olive oil", "lemon"],
    "tags": ["low_gi", "high_protein", "low_sodium", "diabetes_friendly"]
  }
]
`;

  return finalPrompt;
}

/**
 * Get instructions for a specific condition
 */
function getConditionInstructions(conditionName) {
  return CONDITION_INSTRUCTIONS[conditionName] || null;
}

/**
 * Validate that condition-aware prompt was used
 * (For audit/debugging purposes)
 */
function validatePromptIncludesConditions(prompt = '', conditions = []) {
  const missingConditions = conditions.filter(
    cond => !prompt.includes(cond.name || cond)
  );
  return {
    valid: missingConditions.length === 0,
    missingConditions,
  };
}

module.exports = {
  buildConditionAwarePrompt,
  getConditionInstructions,
  validatePromptIncludesConditions,
  CONDITION_INSTRUCTIONS,
};
