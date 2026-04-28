// backend/src/services/mealInsightService.js
// NEW: Generates proactive, condition-aware AI insights for each meal.
// Called asynchronously after plan generation — never blocks the response.
// Insights are cached in the meals table (insight column) or a separate table.

'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');
const { supabase }           = require('../config/supabase');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Generate a short, nutritionist-style insight for a meal.
 *
 * @param {object} meal         - The meal record from the meals table
 * @param {string[]} conditions - User's condition names (e.g. ["Type 2 Diabetes", "Hypertension"])
 * @param {object} constraints  - The computed nutrition constraints
 * @returns {Promise<string>}   - 2-3 sentence human insight
 */
async function generateMealInsight(meal, conditions, constraints) {
  const items = Array.isArray(meal.item_names)
    ? meal.item_names
    : (meal.name || '').split(' + ').map(s => s.trim()).filter(Boolean);

  const conditionText = conditions.length > 0
    ? conditions.join(', ')
    : 'no specific medical conditions';

  const avoidances = [];
  if (constraints.sodium_max_mg) avoidances.push(`excess sodium (limit: ${constraints.sodium_max_mg}mg)`);
  if (constraints.sugar_max_g)   avoidances.push(`high sugar (limit: ${constraints.sugar_max_g}g)`);
  if (constraints.carbs_max_g)   avoidances.push(`high carbohydrates (limit: ${constraints.carbs_max_g}g)`);
  if (constraints.fat_max_g)     avoidances.push(`excess fat (limit: ${constraints.fat_max_g}g)`);

  const prompt = `
You are a clinical nutritionist writing a brief meal explanation for a patient.

Patient conditions: ${conditionText}
Meal: ${items.join(' + ')}
Meal type: ${meal.meal_type}
Macros: ${meal.total_calories} kcal | Protein ${meal.total_protein}g | Carbs ${meal.total_carbs}g | Fat ${meal.total_fat}g
Avoided: ${avoidances.length > 0 ? avoidances.join(', ') : 'no specific restrictions apply'}

Write exactly 2 sentences:
1. Why this meal was selected for the patient's conditions (be specific, not generic).
2. One key nutritional benefit and what is being avoided.

Tone: knowledgeable, warm, direct. Not "AI-sounding". No bullet points.
`.trim();

  try {
    const model  = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    console.error('[MealInsight] Gemini error:', err.message);
    // Return a useful fallback rather than empty
    return `This ${meal.meal_type} provides ${meal.total_protein}g of protein and ${meal.total_calories} kcal, chosen to align with your dietary requirements${conditions.length > 0 ? ` for ${conditions[0]}` : ''}.`;
  }
}

/**
 * Generate and cache insights for all meals in a plan.
 * Called asynchronously — does not block the plan generation response.
 */
async function generateInsightsForPlan(planId, userId) {
  try {
    // Load user conditions
    const { data: userConditions } = await supabase
      .from('user_conditions')
      .select('*, conditions(name)')
      .eq('user_id', userId);

    const conditionNames = (userConditions || [])
      .map(uc => uc.conditions?.name)
      .filter(Boolean);

    // Load constraints
    const { data: cr } = await supabase
      .from('user_nutrition_constraints')
      .select('constraints_json')
      .eq('user_id', userId)
      .single();

    const constraints = cr?.constraints_json || {};

    // Load all meals in this plan
    const { data: planItems } = await supabase
      .from('meal_plan_items')
      .select('meal_id, meals(*)')
      .eq('plan_id', planId);

    if (!planItems || planItems.length === 0) return;

    // Generate insights for meals that don't have one yet
    // Process sequentially to respect Gemini rate limits
    for (const item of planItems) {
      const meal = item.meals;
      if (!meal || meal.insight) continue; // skip if insight already cached

      const insight = await generateMealInsight(meal, conditionNames, constraints);

      // Cache in meals table (requires an `insight TEXT` column — see migration note)
      await supabase
        .from('meals')
        .update({ insight })
        .eq('meal_id', meal.meal_id);

      // Brief pause to avoid rate limiting
      await new Promise(r => setTimeout(r, 200));
    }

    console.log(`[MealInsight] Insights generated for plan ${planId}`);
  } catch (err) {
    console.error('[MealInsight] generateInsightsForPlan error:', err.message);
    // Non-fatal — insights are an enhancement, not a requirement
  }
}

module.exports = { generateMealInsight, generateInsightsForPlan };