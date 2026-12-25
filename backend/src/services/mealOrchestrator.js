'use strict';

const { buildConstraints } = require('./ruleEngineService');
const { buildMealPlan, insertMeal, normalizeDietStyle, portionGramsForFood } = require('./mealCompositionEngine');
const { scaleDayToConstraints, computeMealTotalsFromPortions } = require('./portionScaler');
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
  const portions = Array.isArray(item.food_portions) && item.food_portions.length > 0
    ? item.food_portions
    : null;
  const scaledTotals = portions ? computeMealTotalsFromPortions(portions) : null;

  return {
    meal_id: meal.meal_id,
    item_id: item.item_id,
    plan_id: item.plan_id,
    day_number: item.day_number,
    meal_type: item.meal_type || meal.meal_type,
    is_extra_slot: Boolean(item.is_extra_slot),
    portion_scale: item.portion_scale != null ? Number(item.portion_scale) : 1,
    food_portions: portions || [],
    name: meal.name,
    items: portions
      ? portions.map(p => p.name)
      : Array.isArray(meal.item_names)
        ? meal.item_names
        : String(meal.name || '').split(' + ').map(part => part.trim()).filter(Boolean),
    item_names: portions
      ? portions.map(p => p.name)
      : Array.isArray(meal.item_names)
        ? meal.item_names
        : String(meal.name || '').split(' + ').map(part => part.trim()).filter(Boolean),
    total_calories: scaledTotals ? scaledTotals.total_calories : Number(meal.total_calories || 0),
    total_protein: scaledTotals ? scaledTotals.total_protein : Number(meal.total_protein || 0),
    total_carbs: scaledTotals ? scaledTotals.total_carbs : Number(meal.total_carbs || 0),
    total_fat: scaledTotals ? scaledTotals.total_fat : Number(meal.total_fat || 0),
    total_fiber: scaledTotals ? scaledTotals.total_fiber : Number(meal.total_fiber || 0),
    total_sugar: scaledTotals ? scaledTotals.total_sugar : Number(meal.total_sugar || 0),
    total_added_sugar: scaledTotals
      ? scaledTotals.total_added_sugar
      : meal.total_added_sugar === null || meal.total_added_sugar === undefined
        ? null
        : Number(meal.total_added_sugar),
    total_sodium: scaledTotals ? scaledTotals.total_sodium : Number(meal.total_sodium || 0),
    total_potassium: scaledTotals ? scaledTotals.total_potassium : null,
    total_cholesterol: scaledTotals ? scaledTotals.total_cholesterol : null,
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
      food_portions,
      portion_scale,
      is_extra_slot,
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
        food_ids,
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

/**
 * Evaluates each day (1..7) against guideline limits using real portion-scaled
 * public.foods values. Never loosens limits and always reports unknown added sugar.
 */
function evaluateDailyWarnings(planItems = [], foodsById = new Map(), constraints = {}) {
  const byDay = new Map();
  for (const item of planItems) {
    const day = Number(item.day_number) || 1;
    if (!byDay.has(day)) {
      byDay.set(day, {
        day_number: day,
        calories: 0,
        sodium_mg: 0,
        potassium_mg: 0,
        fiber_g: 0,
        fat_g: 0,
        saturated_fat_g: 0,
        cholesterol_mg: 0,
        added_sugar_unknown: false,
        warnings: [],
      });
    }
    const d = byDay.get(day);
    const meal = item.meals || item.meal || {};
    const scaledPortions = Array.isArray(item.food_portions) && item.food_portions.length > 0
      ? item.food_portions
      : null;

    if (scaledPortions) {
      for (const p of scaledPortions) {
        if ((p.grams || 0) <= 0) continue;
        d.calories += Number(p.calories || 0);
        d.sodium_mg += Number(p.sodium_mg || 0);
        d.potassium_mg += Number(p.potassium_mg || 0);
        d.fiber_g += Number(p.fiber_g || 0);
        d.fat_g += Number(p.fat_g || 0);
        d.saturated_fat_g += Number(p.saturated_fat_g || 0);
        d.cholesterol_mg += Number(p.cholesterol_mg || 0);
        if (p.added_sugar_g == null) d.added_sugar_unknown = true;
      }
      continue;
    }

    const ids = String(meal.food_ids || '').split(',').map(s => s.trim()).filter(Boolean);
    if (ids.length === 0) {
      d.calories += Number(meal.total_calories || 0);
      d.sodium_mg += Number(meal.total_sodium || 0);
      d.fiber_g += Number(meal.total_fiber || 0);
      d.fat_g += Number(meal.total_fat || 0);
      if (meal.total_added_sugar == null) d.added_sugar_unknown = true;
      continue;
    }
    for (const id of ids) {
      const f = foodsById.get(id);
      if (!f) continue;
      const scale = portionGramsForFood(f) / 100;
      d.calories += Number(f.calories || 0) * scale;
      d.sodium_mg += Number(f.sodium_mg || 0) * scale;
      d.potassium_mg += Number(f.potassium_mg || 0) * scale;
      d.fiber_g += Number(f.fiber_g || 0) * scale;
      d.fat_g += Number(f.fat_g || 0) * scale;
      d.saturated_fat_g += Number(f.saturated_fat_g || 0) * scale;
      d.cholesterol_mg += Number(f.cholesterol_mg || 0) * scale;
      if (f.added_sugar_g == null) d.added_sugar_unknown = true;
    }
  }

  let anyAddedSugarUnknown = false;
  const days = [];
  const allWarnings = [];
  const unmetDays = [];
  const r1 = (v) => Math.round(v * 10) / 10;

  for (const [, d] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
    const cal = Math.round(d.calories);
    const na = Math.round(d.sodium_mg);
    const k = Math.round(d.potassium_mg);
    const fib = r1(d.fiber_g);
    const fat = r1(d.fat_g);
    const sat = r1(d.saturated_fat_g);
    const chol = Math.round(d.cholesterol_mg);

    const w = [];
    if (constraints.calories_min != null && cal < Number(constraints.calories_min)) {
      w.push(`Day ${d.day_number}: calories (${cal} kcal) below minimum (${constraints.calories_min} kcal)`);
    }
    if (constraints.calories_max != null && cal > Number(constraints.calories_max)) {
      w.push(`Day ${d.day_number}: calories (${cal} kcal) above maximum (${constraints.calories_max} kcal)`);
    }
    if (constraints.sodium_max_mg != null && na > Number(constraints.sodium_max_mg)) {
      w.push(`Day ${d.day_number}: sodium (${na} mg) exceeds ${constraints.sodium_max_mg} mg limit`);
    }
    if (constraints.potassium_min_mg != null && k < Number(constraints.potassium_min_mg)) {
      w.push(`Day ${d.day_number}: potassium (${k} mg) below ${constraints.potassium_min_mg} mg target`);
    }
    if (constraints.potassium_max_mg != null && k > Number(constraints.potassium_max_mg)) {
      w.push(`Day ${d.day_number}: potassium (${k} mg) above ${constraints.potassium_max_mg} mg limit`);
    }
    if (constraints.fiber_min_g != null && fib < Number(constraints.fiber_min_g)) {
      w.push(`Day ${d.day_number}: fiber (${fib} g) below ${constraints.fiber_min_g} g target`);
    }
    if (constraints.fat_max_g != null && fat > Number(constraints.fat_max_g)) {
      w.push(`Day ${d.day_number}: total fat (${fat} g) above ${constraints.fat_max_g} g limit`);
    }
    if (constraints.saturated_fat_max_g != null && sat > Number(constraints.saturated_fat_max_g)) {
      w.push(`Day ${d.day_number}: saturated fat (${sat} g) above ${constraints.saturated_fat_max_g} g limit`);
    }
    if (constraints.cholesterol_max_mg != null && chol > Number(constraints.cholesterol_max_mg)) {
      w.push(`Day ${d.day_number}: cholesterol (${chol} mg) above ${constraints.cholesterol_max_mg} mg limit`);
    }
    if (d.added_sugar_unknown) {
      anyAddedSugarUnknown = true;
    }

    const dayStatus = w.length === 0 ? 'valid' : 'needs_attention';
    if (w.length > 0) {
      unmetDays.push({ day_number: d.day_number, reasons: w });
    }

    days.push({
      day_number: d.day_number,
      status: dayStatus,
      calories: cal,
      sodium_mg: na,
      potassium_mg: k,
      fiber_g: fib,
      fat_g: fat,
      saturated_fat_g: sat,
      cholesterol_mg: chol,
      added_sugar_g: d.added_sugar_unknown ? null : 0,
      added_sugar_status: d.added_sugar_unknown ? 'unknown' : 'known',
      warnings: w,
    });
    allWarnings.push(...w);
  }

  return {
    plan_status: unmetDays.length === 0 ? 'valid' : 'needs_attention',
    unmet_days: unmetDays,
    added_sugar_status: anyAddedSugarUnknown ? 'unknown' : 'known',
    added_sugar_notice: anyAddedSugarUnknown
      ? 'Added sugar is unknown for seeded USDA SR Legacy foods — this limit cannot be verified as met.'
      : null,
    days,
    warnings: allWarnings,
  };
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

  if (constraintsResult.status !== 'fulfilled' || !constraintsResult.value) {
    const reason = constraintsResult.status === 'rejected'
      ? constraintsResult.reason?.message || String(constraintsResult.reason)
      : 'empty constraints returned';
    throw new Error(`Failed to compute nutrition constraints: ${reason}`);
  }
  const constraints = constraintsResult.value;

  if (userContextResult.status !== 'fulfilled' || !userContextResult.value) {
    const reason = userContextResult.status === 'rejected'
      ? userContextResult.reason?.message || String(userContextResult.reason)
      : 'empty user context returned';
    throw new Error(`Failed to load user context: ${reason}`);
  }
  const { profile, prefs, conditions } = userContextResult.value;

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
    meal_frequency: mealFrequency,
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
        calorie_target: constraints.calories_target,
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
        'food_id, name, category, diet_style, cuisine, calories, protein_g, carbs_g, fat_g, saturated_fat_g, fiber_g, sugar_g, added_sugar_g, sodium_mg, potassium_mg, cholesterol_mg, glycemic_index, allergens, food_tags'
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

  const foodsById = new Map((foodsRes.data || []).map(f => [String(f.food_id), f]));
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
            return meal;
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

    const dayMeals = dayResults.filter(Boolean);
    if (dayMeals.length === 0) continue;

    // Scale portions to user's calorie target within realistic gram bounds + add snacks/dishes if needed
    const scaledDay = scaleDayToConstraints({
      dayNumber: day,
      meals: dayMeals,
      allFoods: foodsRes.data || [],
      foodsById,
      dietStyle,
      cuisine: cuisinePreference,
      constraints,
    });

    for (const sm of scaledDay.meals) {
      let mealId = sm.meal_id;
      if (!mealId) {
        // Extra snack/dish added by portionScaler — persist in public.meals first
        const savedExtra = await insertMeal(sm);
        if (!savedExtra || !savedExtra.meal_id) continue;
        mealId = savedExtra.meal_id;
      }
      pendingItems.push({
        plan_id: plan.plan_id,
        meal_id: mealId,
        day_number: day,
        meal_type: sm.meal_type,
        food_portions: sm.food_portions || null,
        portion_scale: sm.portion_scale != null ? Number(sm.portion_scale) : 1,
        is_extra_slot: Boolean(sm.is_extra_slot),
      });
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
  const compliance = evaluateDailyWarnings(planItems, foodsById, constraints);

  if (Object.values(summary.meals).every(bucket => bucket.length === 0)) {
    throw new Error('Generated plan loaded with empty meal buckets');
  }

  await supabase
    .from('meal_plans')
    .update({
      plan_status: compliance.plan_status,
      unmet_days: compliance.unmet_days,
    })
    .eq('plan_id', plan.plan_id);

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
      ai_model_used: process.env.GROQ_MODEL || null,
      validation_passed: compliance.plan_status === 'valid',
      validation_errors: compliance.warnings,
      final_meal_plan: summary,
      generation_duration_ms: Date.now() - startedAt,
    });
  } catch (logErr) {
    console.warn('[orchestrator] meal_generation_logs insert skipped (table may not exist):', logErr.message);
  }

  console.log(`[orchestrator] complete in ${Date.now() - startedAt}ms — ${planItems.length} items (${compliance.plan_status})`);

  return {
    plan_id: plan.plan_id,
    plan_status: compliance.plan_status,
    unmet_days: compliance.unmet_days,
    start_date: plan.start_date,
    end_date: plan.end_date,
    meals_generated: planItems.length,
    target_calories: plan.calorie_target,
    calorie_target: plan.calorie_target,
    meals: summary.meals,
    totalNutrition: summary.totalNutrition,
    added_sugar_status: compliance.added_sugar_status,
    added_sugar_notice: compliance.added_sugar_notice,
    daily_nutrition: compliance.days,
    daily_warnings: compliance.warnings,
  };
}

module.exports = {
  generateMealPlan,
  summarizePlan,
  publicMeal,
  getMealTypes,
  evaluateDailyWarnings,
};
