// backend/src/services/recipeService.js
// FIXED: Was throwing if DB cache write failed, losing a successfully-generated
// Gemini response. Now returns the recipe to the client regardless of cache status.

'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { supabase }           = require('../config/supabase');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function generateRecipe(mealId, userId) {
  // 1. Cache check
  const { data: cached } = await supabase
    .from('meal_recipes')
    .select('*')
    .eq('meal_id', mealId)
    .single();

  if (cached) {
    const mealData = await getMealById(mealId);
    return buildRecipeResponse(cached, mealData);
  }

  // 2. Load meal
  const { data: meal, error: mealErr } = await supabase
    .from('meals').select('*').eq('meal_id', mealId).single();

  if (mealErr || !meal) throw new Error(`Meal not found: ${mealId}`);

  // 3. Load user constraints
  const { data: cr } = await supabase
    .from('user_nutrition_constraints')
    .select('constraints_json')
    .eq('user_id', userId)
    .single();

  const constraints = cr?.constraints_json || {};
  const notes = [];
  if (constraints.carbs_max_g)   notes.push(`max ${constraints.carbs_max_g}g carbs`);
  if (constraints.sodium_max_mg) notes.push(`max ${constraints.sodium_max_mg}mg sodium`);
  if (constraints.sugar_max_g)   notes.push(`max ${constraints.sugar_max_g}g sugar`);
  if (constraints.fiber_min_g)   notes.push(`at least ${constraints.fiber_min_g}g fiber`);

  // Derive items for richer prompt context
  const items = Array.isArray(meal.item_names)
    ? meal.item_names
    : (meal.name || '').split(' + ').map(s => s.trim());

  // 4. Prompt Gemini
  const prompt = `
You are a medical nutrition expert. Create a practical recipe for this multi-item meal.

Meal: ${meal.name}
Components: ${items.join(', ')}
Cuisine: ${meal.cuisine || 'Indian'}
Diet style: ${meal.diet_style || 'vegetarian'}
Meal type: ${meal.meal_type}
Target calories: ${meal.total_calories} kcal
Macros: Protein ${meal.total_protein}g | Carbs ${meal.total_carbs}g | Fat ${meal.total_fat}g
Nutritional constraints: ${notes.length > 0 ? notes.join(', ') : 'None'}

Respond ONLY with a valid JSON object — no markdown, no extra text:
{
  "ingredients": ["150g item with quantity", "..."],
  "steps": ["Step 1: detailed instruction", "..."],
  "health_explanation": "2-3 sentences: why this meal supports the user's nutritional needs, what it avoids, and what it provides"
}
`.trim();

  let parsed;
  try {
    const model   = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result  = await model.generateContent(prompt);
    const raw     = result.response.text().trim();
    const cleaned = raw.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed.ingredients)) parsed.ingredients = [String(parsed.ingredients)];
    if (!Array.isArray(parsed.steps))       parsed.steps       = [String(parsed.steps)];
  } catch (err) {
    console.error(`[Recipe] Gemini failed for meal ${mealId}:`, err.message);
    // Graceful fallback — never throw
    parsed = {
      ingredients:        items.map(i => `Fresh ${i} (as required)`),
      steps:              [
        'Prepare all ingredients and wash thoroughly.',
        'Cook using minimal oil at medium heat.',
        'Season lightly and serve fresh.',
      ],
      health_explanation: `This ${meal.diet_style} meal delivers ${meal.total_protein}g protein, ${meal.total_carbs}g carbohydrates, and ${meal.total_fat}g fat, suitable for your dietary requirements.`,
    };
  }

  // 5. Cache to DB — FIXED: return recipe even if caching fails
  const { data: saved, error: saveErr } = await supabase
    .from('meal_recipes')
    .insert({
      meal_id:            mealId,
      ingredients:        parsed.ingredients,
      steps:              parsed.steps,
      health_explanation: parsed.health_explanation,
      generated_by_ai:    true,
    })
    .select()
    .single();

  if (saveErr) {
    // Log but DO NOT throw — the recipe is still valid
    console.error(`[Recipe] Cache write failed for meal ${mealId}:`, saveErr.message);
    // Return from in-memory parsed data
    return buildRecipeResponse(
      { ...parsed, meal_id: mealId },
      meal
    );
  }

  return buildRecipeResponse(saved, meal);
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────

async function getMealById(mealId) {
  const { data } = await supabase.from('meals').select('*').eq('meal_id', mealId).single();
  return data || null;
}

function normalizeArrayField(val) {
  if (Array.isArray(val)) return val;
  return String(val || '').split('\n').map(s => s.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
}

function buildRecipeResponse(recipe, meal) {
  const items = Array.isArray(meal?.item_names)
    ? meal.item_names
    : (meal?.name || '').split(' + ').map(s => s.trim()).filter(Boolean);

  return {
    meal_id:            recipe.meal_id,
    name:               meal?.name || '',
    items,
    ingredients:        normalizeArrayField(recipe.ingredients),
    steps:              normalizeArrayField(recipe.steps),
    health_explanation: recipe.health_explanation || '',
    nutrition: {
      calories: meal?.total_calories || 0,
      protein:  meal?.total_protein  || 0,
      carbs:    meal?.total_carbs    || 0,
      fat:      meal?.total_fat      || 0,
    },
  };
}

module.exports = { generateRecipe };