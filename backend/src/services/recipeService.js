'use strict';

const { generateRecipe: generateRecipeAI, getFallbackRecipe } = require('./recipeGenerationService');
const { supabase } = require('../config/supabase');

async function getCachedRecipe(mealId) {
  const { data: meal, error: mealErr } = await supabase
    .from('meals')
    .select('*')
    .eq('meal_id', mealId)
    .maybeSingle();

  if (mealErr) throw new Error(mealErr.message);
  if (!meal) return null;

  const { data: cached, error: cacheErr } = await supabase
    .from('meal_recipes')
    .select('*')
    .eq('meal_id', mealId)
    .maybeSingle();

  if (cacheErr) throw new Error(cacheErr.message);
  if (!cached || !cached.ingredients || !cached.steps) return { meal, recipe: null };

  return { meal, recipe: buildRecipeResponse(cached, meal) };
}

async function generateRecipe(mealId, userId) {
  const { data: meal, error: mealErr } = await supabase
    .from('meals')
    .select('*')
    .eq('meal_id', mealId)
    .maybeSingle();

  if (mealErr) throw new Error(mealErr.message);
  if (!meal) {
    const err = new Error(`Meal not found: ${mealId}`);
    err.status = 404;
    throw err;
  }

  // Return cached recipe when already stored
  const { data: cached } = await supabase
    .from('meal_recipes')
    .select('*')
    .eq('meal_id', mealId)
    .maybeSingle();

  if (cached && cached.ingredients && cached.steps) {
    return buildRecipeResponse(cached, meal);
  }

  // Load supported conditions from user_conditions (NOT non-existent profiles.conditions)
  const { data: uConds } = await supabase
    .from('user_conditions')
    .select('severity, conditions(name, is_supported)')
    .eq('user_id', userId);

  const conditions = (uConds || [])
    .filter(uc => uc.conditions?.is_supported === true && uc.conditions?.name)
    .map(uc => ({ name: uc.conditions.name, severity: uc.severity || 'moderate' }));

  let recipeData;
  let generatedByAi = true;
  try {
    recipeData = await generateRecipeAI(meal, conditions);
  } catch (aiErr) {
    console.warn(`[RecipeService] AI generation failed, using deterministic fallback: ${aiErr.message}`);
    recipeData = getFallbackRecipe(meal);
    generatedByAi = false;
  }

  const { error: saveErr } = await supabase
    .from('meal_recipes')
    .upsert(
      {
        meal_id: mealId,
        title: recipeData.title,
        description: recipeData.description,
        prep_time: recipeData.prep_time,
        difficulty: recipeData.difficulty,
        ingredients: recipeData.ingredients,
        steps: recipeData.steps,
        tips: recipeData.tips || [],
        health_explanation: recipeData.why_this_works,
        generated_by_ai: generatedByAi,
      },
      { onConflict: 'meal_id' }
    );

  if (saveErr) {
    console.warn('[RecipeService] Cache write failed:', saveErr.message);
  }

  return buildRecipeResponse({ ...recipeData, meal_id: mealId, generated_by_ai: generatedByAi }, meal);
}

function buildRecipeResponse(recipe, meal) {
  return {
    meal_id: recipe.meal_id,
    title: recipe.title || meal?.name || 'Meal',
    description: recipe.description || '',
    prep_time: recipe.prep_time || '20 mins',
    difficulty: recipe.difficulty || 'Easy',
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    steps: Array.isArray(recipe.steps) ? recipe.steps : [],
    tips: Array.isArray(recipe.tips) ? recipe.tips : [],
    why_this_works: recipe.health_explanation || recipe.why_this_works || '',
    generated_by_ai: Boolean(recipe.generated_by_ai),
    nutrition: {
      calories: meal?.total_calories ?? 0,
      protein: meal?.total_protein ?? 0,
      carbs: meal?.total_carbs ?? 0,
      fat: meal?.total_fat ?? 0,
      fiber: meal?.total_fiber ?? 0,
      sodium: meal?.total_sodium ?? 0,
      sugar: meal?.total_sugar ?? 0,
      added_sugar: meal?.total_added_sugar ?? null, // null = unknown
    },
  };
}

module.exports = { getCachedRecipe, generateRecipe };
