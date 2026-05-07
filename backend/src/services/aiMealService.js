'use strict';

const { generateMealSuggestions: generateMealSuggestionsGroq, generateInsight: generateInsightGroq } = require('./groqService');
const { supabase } = require('../config/supabase');
const { mapAIOutputToFoods, validateMappedMeal } = require('./foodMappingService');
const { generateContentHash } = require('../utils/hashUtils');

let aiDisabledUntil = 0;


async function generateMealSuggestions({ profile, constraints, mealTypes }) {
  const suggestions = await generateMealSuggestionsGroq(profile, constraints, mealTypes);
  return suggestions;
}

function mapAIToFoods(aiMealPlan, allFoods) {
  if (!aiMealPlan || typeof aiMealPlan !== 'object' || !Array.isArray(allFoods)) return {};

  const mappedPlan = {};
  for (const [mealType, aiNames] of Object.entries(aiMealPlan)) {
    const mappedFoods = mapAIOutputToFoods(aiNames, allFoods, mealType);
    if (validateMappedMeal(mappedFoods)) {
      mappedPlan[mealType] = mappedFoods;
    } else {
      console.warn(`[aiMealService] AI suggestions for ${mealType} failed validation. Discarding.`);
      mappedPlan[mealType] = [];
    }
  }
  return mappedPlan;
}

/**
 * Asynchronously generates AI meals, maps them safely, and upserts them into the DB
 * for future deterministic cache hits. Does not block the main generation pipeline.
 */
async function generateAndSeedAISuggestions(userId, profile, constraints, mealTypes, allFoods) {
  try {
    const suggestions = await generateMealSuggestions({ profile, constraints, mealTypes });
    if (!suggestions) return;

    const mappedPlan = mapAIToFoods(suggestions, allFoods);

    for (const [mealType, foods] of Object.entries(mappedPlan)) {
      if (!foods || foods.length === 0) continue;

      const foodIds = foods.map(f => f.food_id);
      const totals = foods.reduce((acc, f) => ({
        total_calories: acc.total_calories + (f.calories || 0),
        total_protein: acc.total_protein + (f.protein_g || 0),
        total_carbs: acc.total_carbs + (f.carbs_g || 0),
        total_fat: acc.total_fat + (f.fat_g || 0),
        total_fiber: acc.total_fiber + (f.fiber_g || 0),
        total_sugar: acc.total_sugar + (f.sugar_g || 0),
        total_sodium: acc.total_sodium + (f.sodium_mg || 0),
      }), { total_calories: 0, total_protein: 0, total_carbs: 0, total_fat: 0, total_fiber: 0, total_sugar: 0, total_sodium: 0 });

      const mealData = {
        name: foods.map(f => f.name).join(' + '),
        meal_type: mealType,
        diet_style: profile?.diet_style || 'veg',
        cuisine: foods[0]?.cuisine || ['indian'],
        item_names: foods.map(f => f.name),
        food_ids: foodIds.map(String).join(','),
        ...totals,
        total_calories: Math.round(totals.total_calories),
      };

      mealData.content_hash = generateContentHash(mealData);

      // Safe DB Upsert via Composition Engine (this seeds the cache for future)
      const { supabase } = require('../config/supabase');
      const insertPayload = { ...mealData };
      // FIX: Include content_hash in payload so upsert can use it for conflict detection
      insertPayload.content_hash = mealData.content_hash;
      await supabase.from('meals').upsert(insertPayload, { onConflict: 'content_hash', ignoreDuplicates: false });
      console.log(`[aiMealService] Successfully seeded AI meal for ${mealType} into DB.`);
    }
  } catch (error) {
    console.error('[aiMealService] Background AI seeding failed:', error.message);
  }
}

async function generateInsightsForPlan(planId, userId) {
  if (Date.now() < aiDisabledUntil) return;

  const { data: items, error } = await supabase
    .from('meal_plan_items')
    .select('meal_type, meals(meal_id, name, item_names, total_calories, total_protein, total_carbs, total_fat, total_fiber)')
    .eq('plan_id', planId)
    .limit(12);

  if (error || !items?.length) {
    if (error) console.warn('[aiMealService] insight load failed:', error.message);
    return;
  }

  for (const item of items) {
    const meal = item.meals;
    if (!meal?.meal_id) continue;

    try {
      const insight = await generateInsightGroq(
        meal.name,
        meal.item_names || [],
        {
          calories: meal.total_calories,
          protein: meal.total_protein,
          carbs: meal.total_carbs,
          fat: meal.total_fat,
          fiber: meal.total_fiber,
        }
      );

      if (insight) {
        await supabase
          .from('meals')
          .update({ insight: insight.trim().slice(0, 500) })
          .eq('meal_id', meal.meal_id);
      }
    } catch (err) {
      console.warn('[aiMealService] Failed to generate insight for meal', meal.meal_id, ':', err.message);
    }
  }
}

module.exports = {
  generateMealSuggestions,
  mapAIToFoods,
  generateInsightsForPlan,
  generateAndSeedAISuggestions,
};
