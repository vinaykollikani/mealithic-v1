'use strict';

const { generateRecipe: generateRecipeAI, getFallbackRecipe } = require('./recipeGenerationService');
const { supabase } = require('../config/supabase');

/**
 * Main entry point for recipe generation
 * Handles caching, data fetching, and AI generation
 */
async function generateRecipe(mealId, userId) {
  try {
    // 1. Load meal first to check content_hash
    const { data: meal, error: mealErr } = await supabase
      .from('meals')
      .select('*')
      .eq('meal_id', mealId)
      .single();

    if (mealErr || !meal) throw new Error(`Meal not found: ${mealId}`);

    // 2. Cache check (using mealId or content_hash if preferred, sticking to mealId for now)
    const { data: cached } = await supabase
      .from('meal_recipes')
      .select('*')
      .eq('meal_id', mealId)
      .single();

    if (cached && cached.ingredients && cached.steps) {
      console.log(`[RecipeService] Returning cached recipe for meal ${mealId}`);
      return buildRecipeResponse(cached, meal);
    }

    // 3. Load user profile for conditions
    const { data: profile } = await supabase
      .from('profiles')
      .select('conditions')
      .eq('id', userId)
      .single();

    const conditions = Array.isArray(profile?.conditions) ? profile.conditions : [];

    // 4. Generate recipe using the new AI service
    console.log(`[RecipeService] Generating new professional recipe for meal ${mealId}`);
    let recipeData;
    try {
      recipeData = await generateRecipeAI(meal, conditions);
    } catch (aiErr) {
      console.warn(`[RecipeService] AI generation failed, using fallback: ${aiErr.message}`);
      recipeData = getFallbackRecipe(meal);
    }

    // 5. Save to cache
    const { error: saveErr } = await supabase
      .from('meal_recipes')
      .upsert({
        meal_id: mealId,
        title: recipeData.title,
        description: recipeData.description,
        prep_time: recipeData.prep_time,
        difficulty: recipeData.difficulty,
        ingredients: recipeData.ingredients,
        steps: recipeData.steps,
        tips: recipeData.tips,
        health_explanation: recipeData.why_this_works,
        generated_by_ai: true,
      });

    if (saveErr) {
      console.warn(`[RecipeService] Cache write failed:`, saveErr.message);
    }

    return buildRecipeResponse({ ...recipeData, meal_id: mealId }, meal);
  } catch (err) {
    console.error(`[RecipeService] Error:`, err.message);
    // Ultimate fallback
    const { data: meal } = await supabase.from('meals').select('*').eq('meal_id', mealId).single();
    return buildRecipeResponse(getFallbackRecipe(meal || { name: 'Healthy Meal' }), meal);
  }
}

function buildRecipeResponse(recipe, meal) {
  return {
    meal_id: recipe.meal_id,
    title: recipe.title || meal?.name || 'Healthy Meal',
    description: recipe.description || '',
    prep_time: recipe.prep_time || '20 mins',
    difficulty: recipe.difficulty || 'Easy',
    ingredients: recipe.ingredients || [],
    steps: recipe.steps || [],
    tips: recipe.tips || [],
    why_this_works: recipe.health_explanation || recipe.why_this_works || '',
    nutrition: {
      calories: meal?.total_calories || 0,
      protein: meal?.total_protein || 0,
      carbs: meal?.total_carbs || 0,
      fat: meal?.total_fat || 0,
      fiber: meal?.total_fiber || 0,
      sodium: meal?.total_sodium || 0,
    },
  };
}

module.exports = { generateRecipe };
