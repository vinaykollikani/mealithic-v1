// backend/src/services/mealEngine.js
// ─────────────────────────────────────────────────────────────────────────────
// FIXED: Single source of truth for meal generation.
// Replaces both the old mealEngine.js and mealGeneratorService.js.
// ─────────────────────────────────────────────────────────────────────────────

'use strict';

const crypto                  = require('crypto');
const { supabase }            = require('../config/supabase');
const { buildConstraints }    = require('./ruleEngineService');
const { normaliseGoal }       = require('./ruleEngineService');
const axios                   = require('axios');

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function hashMeal(foodIds, mealType) {
  return crypto
    .createHash('md5')
    .update(`${mealType}:${foodIds.map(String).sort().join(',')}`)
    .digest('hex');
}

function getRandom(arr) {
  if (!arr || arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomExcluding(arr, usedIds = []) {
  const pool = arr.filter(f => !usedIds.includes(f.food_id));
  return getRandom(pool);
}

function sumMacros(items) {
  let hasUnknownAddedSugar = false;
  const totals = items.reduce(
    (acc, item) => {
      if (item.added_sugar_g === null || item.added_sugar_g === undefined) {
        hasUnknownAddedSugar = true;
      }
      return {
        total_calories: acc.total_calories + Number(item.calories  || 0),
        total_protein:  acc.total_protein  + Number(item.protein_g || 0),
        total_carbs:    acc.total_carbs    + Number(item.carbs_g   || 0),
        total_fat:      acc.total_fat      + Number(item.fat_g     || 0),
        total_fiber:    acc.total_fiber    + Number(item.fiber_g   || 0),
        total_sugar:    acc.total_sugar    + Number(item.sugar_g   || 0),
        total_added_sugar: acc.total_added_sugar + Number(item.added_sugar_g || 0),
        total_sodium:   acc.total_sodium   + Number(item.sodium_mg || 0),
      };
    },
    { total_calories: 0, total_protein: 0, total_carbs: 0,
      total_fat: 0, total_fiber: 0, total_sugar: 0, total_added_sugar: 0, total_sodium: 0 }
  );
  totals.total_calories = Math.round(totals.total_calories);
  // Never substitute total sugar_g for added sugar; NULL means unknown.
  if (hasUnknownAddedSugar || items.length === 0) {
    totals.total_added_sugar = null;
  }
  return totals;
}

// ─── RULE ENGINE FILTER ───────────────────────────────────────────────────────
// Operates on numeric constraint keys from buildConstraints().

function applyConstraintFilter(foods, constraints = {}) {
  return foods.filter(food => {
    if (constraints.carbs_max_g       && food.carbs_g > constraints.carbs_max_g * 0.50) return false;
    if (constraints.added_sugar_max_g && food.added_sugar_g != null && food.added_sugar_g > constraints.added_sugar_max_g * 0.40) return false;
    if (constraints.sodium_max_mg     && food.sodium_mg > constraints.sodium_max_mg * 0.40) return false;
    if (constraints.fat_max_g         && food.fat_g > constraints.fat_max_g * 0.50) return false;
    if (constraints.protein_max_g     && food.protein_g > constraints.protein_max_g * 0.60) return false;

    const tags = Array.isArray(food.food_tags)
      ? food.food_tags.map(t => String(t).toLowerCase())
      : (Array.isArray(food.tags) ? food.tags.map(t => String(t).toLowerCase()) : []);
    const allergens = Array.isArray(food.allergens)
      ? food.allergens.map(a => String(a).toLowerCase())
      : [];

    if (constraints.gluten_free   && (tags.includes('gluten') || allergens.includes('gluten') || allergens.includes('wheat'))) return false;
    if (constraints.low_fodmap    && tags.includes('high_fodmap')) return false;
    if (constraints.avoid_acidic  && tags.includes('acidic'))      return false;
    if (constraints.avoid_spicy   && tags.includes('spicy'))       return false;
    if (constraints.avoid_dairy   && (tags.includes('dairy') || allergens.includes('dairy'))) return false;

    return true;
  });
}

// ─── DIET FILTER ─────────────────────────────────────────────────────────────
function normaliseDietStyle(raw) {
  if (!raw) return 'veg';
  const s = raw.toLowerCase().replace(/[_\s-]/g, '');
  if (s === 'nonveg' || s === 'nonvegetarian') return 'non-veg';
  if (s === 'vegan')   return 'vegan';
  return 'veg'; // vegetarian / veg / eggetarian all treated as veg
}

function matchesDiet(food, dietStyle) {
  const foodDiet = normaliseDietStyle(food.diet_style);
  const d        = normaliseDietStyle(dietStyle || 'veg');
  if (d === 'vegan'      && foodDiet !== 'vegan')  return false;
  if (d === 'veg'        && foodDiet === 'non-veg') return false;
  return true;
}

function getByCategory(foods, category, dietStyle) {
  return foods.filter(f => f.category === category && matchesDiet(f, dietStyle));
}

// ─── MEAL CANDIDATES ─────────────────────────────────────────────────────────
// Generates up to CANDIDATE_COUNT candidate meals for a given meal type.
// FIXED: Implements staple+protein+vegetable+side for lunch/dinner;
// main+side for breakfast; single item for snacks.

const CANDIDATE_COUNT = 6;

function buildCandidates(mealType, filteredFoods, dietStyle) {
  const candidates = [];

  const staples    = getByCategory(filteredFoods, 'staple',    dietStyle);
  const proteins   = getByCategory(filteredFoods, 'protein',   dietStyle);
  const vegetables = getByCategory(filteredFoods, 'vegetable', dietStyle);
  const sides      = getByCategory(filteredFoods, 'side',      dietStyle);
  const breakfasts = getByCategory(filteredFoods, 'breakfast', dietStyle);
  const snacks     = getByCategory(filteredFoods, 'snack',     dietStyle);

  for (let i = 0; i < CANDIDATE_COUNT; i++) {
    let components = [];

    if (mealType === 'breakfast') {
      const main = getRandom(breakfasts) || getRandom(staples);
      if (!main) continue;
      components.push(main);
      // Optional side — 70% chance, must be different food
      if (Math.random() > 0.3) {
        const side = getRandomExcluding(sides, [main.food_id]);
        if (side) components.push(side);
      }

    } else if (mealType.includes('snack')) {
      const item = getRandom(snacks) || getRandom(sides);
      if (!item) continue;
      components.push(item);

    } else {
      // lunch / dinner: staple + protein + vegetable + optional side
      const usedIds = [];

      const staple = getRandom(staples);
      if (staple) { components.push(staple); usedIds.push(staple.food_id); }

      const protein = getRandomExcluding(proteins, usedIds);
      if (protein) { components.push(protein); usedIds.push(protein.food_id); }

      const vegetable = getRandomExcluding(vegetables, usedIds);
      if (vegetable) { components.push(vegetable); usedIds.push(vegetable.food_id); }

      if (Math.random() > 0.4) {
        const side = getRandomExcluding(sides, usedIds);
        if (side) components.push(side);
      }

      // Must have at least staple + one more
      if (components.length < 2) continue;
    }

    const macros = sumMacros(components);

    candidates.push({
      // Human-readable composite name
      name:     components.map(c => c.name).join(' + '),
      // Store the item names and IDs for structured display
      item_names: components.map(c => c.name),
      food_ids:   components.map(c => c.food_id).join(','),
      meal_type:  mealType,
      cuisine:    components[0].cuisine || ['indian'],
      diet_style: dietStyle,
      ...macros,
    });
  }

  return candidates;
}

// ─── ML SCORING ──────────────────────────────────────────────────────────────

async function scoreMealWithML(meal, userContext) {
  const ML_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
  try {
    const { data } = await axios.post(
      `${ML_URL}/predict-meal-score`,
      {
        user_features: { goal: userContext.goal || 'maintain', diet_style: userContext.diet_style || 'vegetarian' },
        meal_features: {
          protein:   meal.total_protein   || 0,
          carbs:     meal.total_carbs     || 0,
          fat:       meal.total_fat       || 0,
          fiber:     meal.total_fiber     || 0,
          calories:  meal.total_calories  || 1,
          sodium:    meal.total_sodium    || 0,
          meal_type: meal.meal_type       || 'lunch',
          cuisine:   (Array.isArray(meal.cuisine) ? meal.cuisine[0] : meal.cuisine) || 'global',
        },
      },
      { timeout: 3000 }
    );
    return data.preference_score ?? 0.5;
  } catch {
    return 0.5;
  }
}

// ─── NUTRITION SCORE ─────────────────────────────────────────────────────────

function nutritionScore(meal, constraints) {
  let penalty = 0;
  const f = meal.meal_type?.includes('snack') ? 0.15 : 0.33;

  if (constraints.carbs_max_g   && meal.total_carbs   > constraints.carbs_max_g   * f) penalty += 0.30;
  if (constraints.sugar_max_g   && meal.total_sugar   > constraints.sugar_max_g   * f) penalty += 0.20;
  if (constraints.sodium_max_mg && meal.total_sodium  > constraints.sodium_max_mg * f) penalty += 0.30;
  if (constraints.fat_max_g     && meal.total_fat     > constraints.fat_max_g     * f) penalty += 0.15;
  if (constraints.fiber_min_g   && meal.total_fiber   < constraints.fiber_min_g   * f) penalty += 0.10;

  return Math.max(0, 1 - penalty);
}

// ─── MEAL TYPES BY FREQUENCY ─────────────────────────────────────────────────
// FIXED: Correctly maps all supported meal_frequency values.

const MEAL_TYPES_BY_FREQUENCY = {
  2: ['lunch', 'dinner'],
  3: ['breakfast', 'lunch', 'dinner'],
  4: ['breakfast', 'lunch', 'evening_snack', 'dinner'],
  5: ['breakfast', 'mid_morning_snack', 'lunch', 'evening_snack', 'dinner'],
  6: ['breakfast', 'mid_morning_snack', 'lunch', 'evening_snack', 'dinner', 'post_dinner_snack'],
};

// ─── MAIN ENTRY POINT ─────────────────────────────────────────────────────────
// FIXED: Accepts only userId (string). The old mealController was passing the
// full user object — the controller now passes userId only.

async function generateMealPlan(userId) {
  // 1. Build constraints (also caches them to user_nutrition_constraints)
  const constraints = await buildConstraints(userId);

  // 2. Load profile for preferences
  const { data: profile } = await supabase
    .from('user_profiles').select('*').eq('id', userId).single();

  if (!profile) throw new Error('User profile not found. Complete onboarding first.');

  const dietStyle  = normaliseDietStyle(profile.diet_style);
  const cuisine    = Array.isArray(profile.cuisine) ? profile.cuisine : ['indian'];
  const mealFreq   = Math.min(Math.max(parseInt(profile.meal_frequency) || 3, 2), 6);
  const goal       = normaliseGoal(profile.goal);
  const mealTypes  = MEAL_TYPES_BY_FREQUENCY[mealFreq] || MEAL_TYPES_BY_FREQUENCY[3];

  // 3. Load and filter food pool
  const { data: allFoods, error: foodsErr } = await supabase.from('foods').select('*');
  if (foodsErr || !allFoods || allFoods.length === 0) {
    throw new Error('Foods database is empty. Seed the foods table first.');
  }

  // Apply constraint filter then diet filter
  const filteredFoods = applyConstraintFilter(allFoods, constraints)
    .filter(f => matchesDiet(f, dietStyle));

  // Safety: fall back to diet-filtered if constraint filter empties the pool
  const foodPool = filteredFoods.length >= 5 ? filteredFoods
    : allFoods.filter(f => matchesDiet(f, dietStyle));

  // 4. Create meal plan record
  const startDate = new Date().toISOString();
  const endDate   = new Date(Date.now() + 7 * 86_400_000).toISOString();

  const { data: plan, error: planErr } = await supabase
    .from('meal_plans')
    .insert({ user_id: userId, start_date: startDate, end_date: endDate, calorie_target: constraints.calories_target })
    .select().single();

  if (planErr) throw new Error(`Failed to create meal plan: ${planErr.message}`);

  // 5. Generate 7 days × mealTypes
  const planItems         = [];
  const usedSignatures    = new Set();

  for (let day = 1; day <= 7; day++) {
    for (const mealType of mealTypes) {
      const candidates = buildCandidates(mealType, foodPool, dietStyle);
      if (candidates.length === 0) continue;

      // Score all candidates in parallel
      const mlScores = await Promise.all(
        candidates.map(c => scoreMealWithML(c, { goal, diet_style: dietStyle }))
      );

      const scored = candidates.map((c, i) => ({
        ...c,
        _score: (0.50 * mlScores[i])
               + (0.30 * nutritionScore(c, constraints))
               + (0.20 * ((c.cuisine || []).some(cu => cuisine.includes(cu)) ? 1.0 : 0.5))
               - (usedSignatures.has(c.food_ids) ? 0.35 : 0),   // variety penalty
      }));

      scored.sort((a, b) => b._score - a._score);
      const best = scored[0];

      usedSignatures.add(best.food_ids);

      // ── Insert meal (simple insert with duplicate handling) ──────────
      const { _score, ...mealData } = best;
      const mealContentHash = hashMeal(mealData.food_ids.split(',').map(Number), mealType);

      console.log(`[MealEngine] Inserting meal for day=${day} type=${mealType}:`, {
        name: mealData.name,
        content_hash: mealContentHash,
      });

      const { data: meal, error: mealErr } = await supabase
        .from('meals')
        .insert({
          name:              mealData.name,
          item_names:        mealData.item_names,
          food_ids:          mealData.food_ids,
          meal_type:         mealType,
          cuisine:           Array.isArray(mealData.cuisine) ? (mealData.cuisine[0] || 'indian') : (mealData.cuisine || 'indian'),
          diet_style:        dietStyle,
          total_calories:    Math.round(mealData.total_calories || 0),
          total_protein:     mealData.total_protein,
          total_carbs:       mealData.total_carbs,
          total_fat:         mealData.total_fat,
          total_fiber:       mealData.total_fiber,
          total_sugar:       mealData.total_sugar,
          total_added_sugar: mealData.total_added_sugar ?? null,
          total_sodium:      mealData.total_sodium,
        })
        .select()
        .single();

      if (!mealErr) {
        console.log(`[MealEngine] Meal inserted successfully for day=${day}:`, { meal_id: meal.meal_id });
        planItems.push({
          plan_id:    plan.plan_id,
          meal_id:    meal.meal_id,
          day_number: day,
          meal_type:  mealType,
        });
        continue;
      }

      // If insert fails (e.g., duplicate), try to find existing similar meal
      if (mealErr.code === '23505' || mealErr.message.includes('duplicate')) {
        console.log(`[MealEngine] Duplicate detected for day=${day} type=${mealType}, fetching existing...`);
        
        // Try by content_hash first
        const { data: byHash } = await supabase
          .from('meals')
          .select('*')
          .eq('content_hash', mealContentHash)
          .maybeSingle();
        
        if (byHash) {
          console.log(`[MealEngine] Found existing meal by content_hash for day=${day}:`, { meal_id: byHash.meal_id });
          planItems.push({
            plan_id:    plan.plan_id,
            meal_id:    byHash.meal_id,
            day_number: day,
            meal_type:  mealType,
          });
          continue;
        }
        
        // Fallback: fetch by meal_type + diet_style
        const { data: byType } = await supabase
          .from('meals')
          .select('*')
          .eq('meal_type', mealType)
          .eq('diet_style', dietStyle)
          .maybeSingle();
        
        if (byType) {
          console.log(`[MealEngine] Found existing meal by meal_type+diet_style for day=${day}:`, { meal_id: byType.meal_id });
          planItems.push({
            plan_id:    plan.plan_id,
            meal_id:    byType.meal_id,
            day_number: day,
            meal_type:  mealType,
          });
          continue;
        }
      }

      console.error(`[MealEngine] Insert failed day=${day} type=${mealType}:`, {
        error_code: mealErr.code,
        error_message: mealErr.message,
      });
    }
  }

  if (planItems.length > 0) {
    const { error: itemsErr } = await supabase.from('meal_plan_items').insert(planItems);
    if (itemsErr) throw new Error(`Failed to insert plan items: ${itemsErr.message}`);
  }

  console.log(`[MealEngine] Plan ${plan.plan_id} created: ${planItems.length} meals for user ${userId}`);

  return {
    plan_id:         plan.plan_id,
    target_calories: constraints.target_calories,
    meals_generated: planItems.length,
  };
}

module.exports = { generateMealPlan, applyConstraintFilter, nutritionScore, scoreMealWithML, generateSingleMeal };

// ─── SINGLE MEAL GENERATION ───────────────────────────────────────────────────
// Used by POST /api/meals/regenerate-meal to replace one slot in an existing plan.

async function generateSingleMeal(userId, mealType, constraints) {
  const { data: profile } = await supabase
    .from('user_profiles').select('*').eq('id', userId).single();
  if (!profile) return null;

  const { data: allFoods } = await supabase.from('foods').select('*');
  const filteredFoods = applyConstraintFilter(allFoods || [], constraints)
    .filter(f => matchesDiet(f, profile.diet_style || 'veg'));

  const candidates = buildCandidates(mealType, filteredFoods, profile.diet_style || 'veg');
  if (candidates.length === 0) return null;

  const mlScores = await Promise.all(
    candidates.map(c => scoreMealWithML(c, { goal: profile.goal, diet_style: profile.diet_style }))
  );

  const scored = candidates.map((c, i) => ({
    ...c,
    _score: 0.60 * mlScores[i] + 0.40 * nutritionScore(c, constraints),
  }));
  scored.sort((a, b) => b._score - a._score);

  const { _score, ...best } = scored[0];

  return {
    name:           best.name,
    item_names:     best.item_names,
    food_ids:       best.food_ids,
    meal_type:      mealType,
    cuisine:        best.cuisine || ['indian'],
    diet_style:     normaliseDietStyle(profile.diet_style),
    total_calories:    Math.round(best.total_calories || 0),
    total_protein:     best.total_protein,
    total_carbs:       best.total_carbs,
    total_fat:         best.total_fat,
    total_fiber:       best.total_fiber,
    total_sugar:       best.total_sugar,
    total_added_sugar: best.total_added_sugar ?? null,
    total_sodium:      best.total_sodium,
  };
}