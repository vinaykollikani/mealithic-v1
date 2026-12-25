'use strict';

const { buildConstraints } = require('./ruleEngineService');
const { buildMealPlan, normalizeDietStyle } = require('./mealCompositionEngine');
const { generateInsightsForPlan } = require('./aiMealService');
const { supabase } = require('../config/supabase');
const cache = require('../utils/cache');

function logToFile(msg) {
  if (process.env.DEBUG_MEAL_GEN === '1') {
    console.debug(`[orchestrator] ${msg}`);
  }
}

const MEAL_TYPES_BY_FREQUENCY = {
  2: ['lunch', 'dinner'],
  3: ['breakfast', 'lunch', 'dinner'],
  4: ['breakfast', 'lunch', 'evening_snack', 'dinner'],
  5: ['breakfast', 'mid_morning_snack', 'lunch', 'evening_snack', 'dinner'],
  6: ['breakfast', 'mid_morning_snack', 'lunch', 'evening_snack', 'dinner', 'post_dinner_snack'],
};

function getMealTypes(frequency) {
  const value = Math.min(Math.max(Number.parseInt(frequency, 10) || 3, 2), 6);
  return MEAL_TYPES_BY_FREQUENCY[value] || MEAL_TYPES_BY_FREQUENCY[3];
}

function emptyMealBuckets() {
  return { breakfast: [], lunch: [], dinner: [], snacks: [] };
}

function bucketForMealType(mealType) {
  if (mealType === 'breakfast') return 'breakfast';
  if (mealType === 'lunch') return 'lunch';
  if (mealType === 'dinner') return 'dinner';
  return 'snacks';
}

function publicMeal(meal, item = {}) {
  return {
    meal_id: meal.meal_id,
    item_id: item.item_id,
    plan_id: item.plan_id,
    day_number: item.day_number,
    meal_type: item.meal_type || meal.meal_type,
    name: meal.name,
    items: Array.isArray(meal.item_names)
      ? meal.item_names
      : String(meal.name || '').split(' + ').map(part => part.trim()).filter(Boolean),
    item_names: Array.isArray(meal.item_names)
      ? meal.item_names
      : String(meal.name || '').split(' + ').map(part => part.trim()).filter(Boolean),
    total_calories: Number(meal.total_calories || 0),
    total_protein: Number(meal.total_protein || 0),
    total_carbs: Number(meal.total_carbs || 0),
    total_fat: Number(meal.total_fat || 0),
    total_fiber: Number(meal.total_fiber || 0),
    total_sugar: Number(meal.total_sugar || 0),
    total_added_sugar: meal.total_added_sugar === null || meal.total_added_sugar === undefined
      ? null
      : Number(meal.total_added_sugar),
    total_sodium: Number(meal.total_sodium || 0),
    cuisine: meal.cuisine || [],
    diet_style: meal.diet_style || '',
    insight: meal.insight || '',
  };
}

function addNutrition(total, meal) {
  total.calories += Number(meal.total_calories || 0);
  total.protein += Number(meal.total_protein || 0);
  total.carbs += Number(meal.total_carbs || 0);
  total.fat += Number(meal.total_fat || 0);
  total.fiber += Number(meal.total_fiber || 0);
  total.sugar += Number(meal.total_sugar || 0);
  total.sodium += Number(meal.total_sodium || 0);
  if (meal.total_added_sugar === null || meal.total_added_sugar === undefined) {
    total.added_sugar = null;
  } else if (total.added_sugar !== null) {
    total.added_sugar += Number(meal.total_added_sugar);
  }
}

function summarizePlan(items, calorieTarget) {
  const meals = emptyMealBuckets();
  const totalNutrition = {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
    sugar: 0,
    added_sugar: 0,
    sodium: 0,
    calorieTarget: calorieTarget || null,
  };

  for (const item of items) {
    const meal = item.meals || item.meal || item;
    if (!meal) continue;
    const normalized = publicMeal(meal, item);
    meals[bucketForMealType(normalized.meal_type)].push(normalized);
    addNutrition(totalNutrition, normalized);
  }

  for (const key of Object.keys(totalNutrition)) {
    if (typeof totalNutrition[key] === 'number') {
      totalNutrition[key] = Math.round(totalNutrition[key] * 10) / 10;
    }
  }

  return { meals, totalNutrition };
}

async function loadPlanItems(planId) {
  const { data, error } = await supabase
    .from('meal_plan_items')
    .select(`
      item_id,
      plan_id,
      meal_id,
      day_number,
      meal_type,
      meals (
        meal_id,
        name,
        meal_type,
        item_names,
        total_calories,
        total_protein,
        total_carbs,
        total_fat,
        total_fiber,
        total_sugar,
        total_added_sugar,
        total_sodium,
        cuisine,
        diet_style,
        insight
      )
    `)
    .eq('plan_id', planId)
    .order('day_number', { ascending: true })
    .order('item_id', { ascending: true });

  if (error) throw new Error(`Failed to load generated plan items: ${error.message}`);
  return data || [];
}

// ─── fetchUserContext ─────────────────────────────────────────────────────────

/**
 * FIX BUG-1: The original code queried ONLY user_profiles for diet_style,
 * cuisine and meal_frequency, but those columns live in user_preferences.
 * This function fetches both tables and merges them.
 */
async function fetchUserContext(userId) {
  const [profileRes, prefsRes, conditionsRes] = await Promise.allSettled([
    supabase
      .from('user_profiles')
      .select('goal, calorie_target, weight_kg, height_cm, age, gender, activity_level, diet_style, cuisine, meal_frequency')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('user_preferences')
      // FIX: actual column names per schema.md (not diet_style/cuisine/meal_frequency)
      .select('diet_preference, cuisine_preferences, allergies')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('user_conditions')
      .select('conditions(name)')
      .eq('user_id', userId),
  ]);

  const profile =
    profileRes.status === 'fulfilled' && !profileRes.value.error
      ? profileRes.value.data
      : null;

  const prefs =
    prefsRes.status === 'fulfilled' && !prefsRes.value.error
      ? prefsRes.value.data
      : null;

  if (!profile)
    console.warn('[orchestrator] user_profiles load failed:', profileRes.reason || profileRes.value?.error?.message);
  if (!prefs)
    console.warn('[orchestrator] user_preferences load failed:', prefsRes.reason || prefsRes.value?.error?.message);

  const conditions =
    conditionsRes.status === 'fulfilled' && !conditionsRes.value.error
      ? (conditionsRes.value.data || []).map(c => ({ name: c.conditions?.name }))
      : [];

  return { profile, prefs, conditions };
}

// ─── generateMealPlan ─────────────────────────────────────────────────────────

/**
 * FIX BUG-4: The original implementation pushed ALL 7×N slots into a flat
 * Promise.all(), causing every slot to run concurrently and race over the shared
 * diversityTracker. The tracker was read and mutated simultaneously, so diversity
 * enforcement was completely broken.
 *
 * Now: we iterate days sequentially (1→7). Within a day we still run the
 * meal-type slots in parallel (breakfast/lunch/dinner are independent of each
 * other within the same day, and diversity is per-protein-source not per-slot).
 * After each day finishes we have a stable tracker state before moving on.
 */
async function generateMealPlan(userId) {
  if (!userId || typeof userId !== 'string') {
    throw new Error('generateMealPlan requires a userId string');
  }

  const startedAt = Date.now();
  console.log('[orchestrator] start', { userId });

  // ── 1. Load constraints & user context in parallel ───────────────────────
  logToFile(`Starting meal generation for user ${userId}`);
  const [constraintsResult, userContextResult] = await Promise.allSettled([
    buildConstraints(userId),
    fetchUserContext(userId),
  ]);

  let constraints = { calories_target: 2000, calories_min: 1800, calories_max: 2200 };
  if (constraintsResult.status === 'fulfilled' && constraintsResult.value) {
    constraints = constraintsResult.value;
  } else {
    console.warn('[orchestrator] buildConstraints failed, using defaults:', constraintsResult.reason);
  }

  const { profile, prefs, conditions } =
    userContextResult.status === 'fulfilled'
      ? userContextResult.value
      : { profile: null, prefs: null, conditions: [] };

  // FIX: user_preferences has diet_preference + cuisine_preferences (text[]), not diet_style/cuisine
  const dietStyle = normalizeDietStyle(prefs?.diet_preference || profile?.diet_style);
  const mealFrequency = profile?.meal_frequency || 3; // meal_frequency lives in user_profiles only
  const mealTypes = getMealTypes(mealFrequency);
  // cuisine_preferences is text[] in DB; profile.cuisine is plain text
  const cuisinePreference = prefs?.cuisine_preferences || (profile?.cuisine ? [profile.cuisine] : ['indian']);

  logToFile(`Context loaded: diet=${dietStyle}, freq=${mealFrequency}, cuisine=${JSON.stringify(cuisinePreference)}`);
  console.log(`[orchestrator] Context loaded: diet=${dietStyle}, freq=${mealFrequency}, cuisine=${JSON.stringify(cuisinePreference)}`);

  const userContext = {
    user_id: userId,
    goal: profile?.goal || 'maintain',
    conditions,
    diet_style: dietStyle,
    cuisine: cuisinePreference,
  };

  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + 6 * 86400000);

  const diversityTracker = {
    usedHashes: new Map(),
    usedProteins: new Map(),
    usedCarbs: new Map(),
    usedCuisines: new Map(),
    lastProtein: null,
  };

  // ── 2. Create the plan record & load foods in parallel ───────────────────
  const [planRes, foodsRes] = await Promise.all([
    supabase
      .from('meal_plans')
      .insert({
        user_id: userId,
        calorie_target: constraints.calories_target || 2000,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        constraints_used: constraints,
        generation_metadata: {
          strategy: 'db_first_ai_optional',
          meal_types: mealTypes,
          ai_required: false,
        },
      })
      .select('plan_id, calorie_target, start_date, end_date, created_at')
      .single(),
    supabase
      .from('foods')
      .select(
        'food_id, name, category, diet_style, cuisine, calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg, glycemic_index, allergens, food_tags'
      ),
  ]);

  if (planRes.error) throw new Error(`Failed to create meal plan: ${planRes.error.message}`);
  const plan = planRes.data;

  const foodsAvailable =
    !foodsRes.error && Array.isArray(foodsRes.data) && foodsRes.data.length > 0;
  if (foodsRes.error) {
    console.warn('[orchestrator] foods load failed:', foodsRes.error.message);
  } else {
    console.log('[orchestrator] foods loaded:', foodsRes.data?.length || 0);
    // Cache foods for intelligent mapper
    cache.set('all_foods_cache', foodsRes.data, 60 * 60 * 1000); // 1 hour
  }

  // ── 3. Generate meals day-by-day (sequential) to keep diversityTracker stable
  //        Within each day, all meal slots run in parallel (independent of tracker).
  const pendingItems = [];
  let fallbackCount = 0;
  let normalCount = 0;

  if (!foodsAvailable) {
    throw new Error('Foods database is empty. Seed the foods table before generating a meal plan.');
  }

  for (let day = 1; day <= 7; day += 1) {
    const dayResults = await Promise.all(
      mealTypes.map(async (mealType) => {
        try {
          console.log(`[orchestrator] Building ${mealType} for day ${day}...`, {
            conditions: userContext.conditions.map(c => c.name || c),
          });
          const meal = await buildMealPlan({
            mealType,
            userId,
            dayNumber: day,
            userContext,
            conditions: constraints,
            diversityTracker,
          });
          if (meal && meal.meal_id) {
            normalCount++;
            logToFile(`Added meal ${meal.name} (ID: ${meal.meal_id}) for day ${day}, ${mealType}`);
            return { plan_id: plan.plan_id, meal_id: meal.meal_id, day_number: day, meal_type: mealType };
          }
          fallbackCount++;
          console.error(`[orchestrator] No compliant meal could be generated for ${mealType} day ${day}`);
        } catch (err) {
          fallbackCount++;
          console.error(`[orchestrator] Error for ${mealType} day ${day}:`, err.message);
        }
        return null;
      })
    );

    for (const item of dayResults) {
      if (item) pendingItems.push(item);
    }
  }

  console.log('[orchestrator] Meal generation complete:', {
    total_meals: pendingItems.length,
    normal_meals: normalCount,
    failed_slots: fallbackCount,
  });

  if (pendingItems.length === 0) {
    await supabase.from('meal_plans').delete().eq('plan_id', plan.plan_id);
    const errMsg = [
      `All ${mealTypes.length * 7} meal generation attempts failed (0 meals saved).`,
      `diet=${dietStyle}, freq=${mealFrequency}.`,
      'Check that meal_templates and foods tables are seeded and match the user conditions.',
    ].join(' ');
    logToFile(`FATAL: ${errMsg}`);
    console.error('[orchestrator] FATAL —', errMsg);
    throw new Error(errMsg);
  }

  const { error: itemError } = await supabase.from('meal_plan_items').insert(pendingItems);
  if (itemError) throw new Error(`Failed to insert meal plan items: ${itemError.message}`);

  const planItems = await loadPlanItems(plan.plan_id);
  const summary = summarizePlan(planItems, plan.calorie_target);

  if (Object.values(summary.meals).every(bucket => bucket.length === 0)) {
    throw new Error('Generated plan loaded with empty meal buckets');
  }

  cache.delete(`meal_plan:${userId}`);

  // Async insight generation — fire and forget
  generateInsightsForPlan(plan.plan_id, userId).catch(err => {
    console.warn('[orchestrator] async insight generation failed:', err.message);
  });

  // FIX BUG-3: Wrap generation log in try/catch — table may not exist yet
  try {
    await supabase.from('meal_generation_logs').insert({
      user_id: userId,
      user_constraints: constraints,
      generation_params: { meal_types: mealTypes, diet_style: dietStyle },
      ai_model_used: process.env.GEMINI_MODEL || null,
      validation_passed: true,
      validation_errors: [],
      final_meal_plan: summary,
      generation_duration_ms: Date.now() - startedAt,
    });
  } catch (logErr) {
    console.warn('[orchestrator] meal_generation_logs insert skipped (table may not exist):', logErr.message);
  }

  console.log(`[orchestrator] complete in ${Date.now() - startedAt}ms — ${planItems.length} items`);

  return {
    plan_id: plan.plan_id,
    start_date: plan.start_date,
    end_date: plan.end_date,
    meals_generated: planItems.length,
    target_calories: plan.calorie_target,
    calorie_target: plan.calorie_target,
    meals: summary.meals,
    totalNutrition: summary.totalNutrition,
  };
}

module.exports = {
  generateMealPlan,
  summarizePlan,
  publicMeal,
  getMealTypes,
};
