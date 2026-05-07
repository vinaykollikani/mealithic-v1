'use strict';

/**
 * RECIPE GENERATION SERVICE
 * Specialized service for creating professional, condition-aware recipes using Groq AI.
 * Ensures strict JSON formatting and medical/nutritional consistency.
 */

const { callGroqWithRetry, extractJson } = require('./groqService');

/**
 * Generate a professional recipe for a meal
 * @param {Object} meal - The meal object from DB
 * @param {Array} userConditions - List of user health conditions
 * @returns {Promise<Object>} Formatted recipe JSON
 */
async function generateRecipe(meal, userConditions = []) {
  const prompt = buildRecipePrompt(meal, userConditions);
  const systemPrompt = `You are a professional chef and clinical nutritionist. 
Generate high-quality cooking instructions that are medically safe and culinarily realistic.
Return ONLY valid JSON. No conversational text.`;

  console.log(`[RecipeGen] Calling Groq for meal: ${meal.name}`);
  const response = await callGroqWithRetry(prompt, { 
    system: systemPrompt,
    max_tokens: 2000,
    temperature: 0.5 // Lower temperature for more structured, reliable recipes
  });

  if (!response) {
    throw new Error('AI failed to generate recipe response');
  }

  const parsed = extractJson(response);
  if (!parsed || !validateRecipeResponse(parsed)) {
    console.error('[RecipeGen] Invalid JSON or missing fields:', response);
    throw new Error('AI returned malformed or incomplete recipe JSON');
  }

  return parsed;
}

/**
 * Construct a detailed, condition-aware prompt for the AI
 */
function buildRecipePrompt(meal, userConditions = []) {
  const ingredientsList = Array.isArray(meal.item_names) 
    ? meal.item_names.join(', ') 
    : meal.name;

  const conditionContext = userConditions.map(c => {
    const name = typeof c === 'string' ? c : (c.name || '');
    const severity = c.severity || 'moderate';
    return `${name} (${severity})`;
  }).join(', ');

  return `
TASK: Create a professional cooking recipe for the following meal.

MEAL NAME: ${meal.name}
CORE INGREDIENTS: ${ingredientsList}
CUISINE: ${meal.cuisine || 'Healthy / Continental'}
MEAL TYPE: ${meal.meal_type || 'Lunch'}

USER HEALTH CONDITIONS: ${conditionContext || 'None'}

CONSTRAINTS & RULES:
1. DO NOT invent or display any calories, macros, or nutritional numbers. (I already have them).
2. The recipe must be CONDITION-AWARE:
   - If Hypertension: Use low-sodium seasoning (herbs, lemon, spices) instead of salt.
   - If Diabetes: Use low-GI cooking methods, avoid refined sugars.
   - If High Cholesterol: Use heart-healthy oils (olive, avocado) and avoid saturated fats.
3. Ingredients should include realistic quantities (e.g., "1 cup", "200g", "1 tsp").
4. Steps should be clear, professional, and easy to follow.
5. "why_this_works" should explain the specific health benefits relative to the user's conditions.

RETURN FORMAT (STRICT JSON ONLY):
{
  "title": "Professional Meal Name",
  "description": "Short appetizing description (1-2 sentences)",
  "prep_time": "Time in mins",
  "difficulty": "Easy/Medium/Hard",
  "ingredients": ["quantity + item", "..."],
  "steps": ["Step 1...", "Step 2..."],
  "tips": ["Chef tip 1", "Health tip 2"],
  "why_this_works": "Medical/Nutritional reasoning for this specific user"
}
`.trim();
}

/**
 * Validate that the AI response contains all required fields
 */
function validateRecipeResponse(data) {
  const required = ['title', 'description', 'ingredients', 'steps', 'why_this_works'];
  return required.every(field => !!data[field] && (Array.isArray(data[field]) ? data[field].length > 0 : true));
}

/**
 * Get a high-quality fallback recipe if AI fails
 */
function getFallbackRecipe(meal) {
  const items = Array.isArray(meal.item_names) ? meal.item_names : [meal.name];
  return {
    title: meal.name,
    description: `A nourishing ${meal.meal_type || 'meal'} featuring ${items.join(' and ')}.`,
    prep_time: '20 mins',
    difficulty: 'Easy',
    ingredients: items.map(i => `Fresh ${i} (standard portion)`),
    steps: [
      'Clean and prepare all fresh ingredients.',
      'Lightly sauté or steam components to preserve nutrients.',
      'Season with fresh herbs and a dash of olive oil.',
      'Serve warm and enjoy your balanced meal.'
    ],
    tips: [
      'Use fresh spices instead of salt to enhance flavor.',
      'Steam vegetables to keep them crunchy and nutrient-dense.'
    ],
    why_this_works: 'This meal provides a balanced ratio of proteins and complex carbohydrates as per your nutritional plan.'
  };
}

module.exports = {
  generateRecipe,
  getFallbackRecipe,
  buildRecipePrompt
};
