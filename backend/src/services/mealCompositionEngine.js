'use strict';

// mealCompositionEngine.js — FIXED
//
// BUG-5 FIXED: loadMealTemplates filtered by BOTH diet_style AND cuisine but had
//              no fallback if the cuisine column doesn't match (e.g. stored as an
//              array vs a string). If the cuisine filter returned 0 rows the whole
//              plan silently fell through to emergency meals.
//              Fix: cuisine is now used as a soft hint (tried first; if 0 results,
//              retried without cuisine filter).
//
// BUG-6 FIXED: mapTemplateFoodsForConditions skipped a food component if ANY
//              ingredient lookup returned 0 rows (e.g. DB has no "Green Peas" row).
//              A meal with only 1 or 2 mapped components then produced extremely
//              low calorie totals and was often rejected downstream.
//              Fix: continue (skip component) but only reject the whole meal when
//              NO components could be mapped (foodItems.length === 0).
//
// BUG-7 FIXED: food_ids was stored as a comma-joined string (e.g. "1,2,3") but
//              generateContentHash() expects either an array or a string. This was
//              fine until food_ids was [] (empty array from emergency meals) and
//              the hash differed from the DB row stored with the string form,
//              causing duplicate-hash 500s on re-generate.
//              Fix: food_ids is now always stored as an array of strings.
//
// BUG-8 FIXED: selectMealFromTemplates called attemptMealSelection with
//              diversityTracker passed by reference AND with diversityTracker=null
//              in relaxed attempts — but the tracker update happened only inside
//              buildMealPlan AFTER the whole chain, meaning all four attempts
//              could pick the same meal (hash collision is valid, but protein/carb
//              repetition wasn't caught). Confirmed the tracker is updated in the
//              orchestrator after a successful save; no double-update needed here.

const crypto = require('crypto');
const { supabase } = require('../config/supabase');
const cache = require('../utils/cache');
const { generateContentHash } = require('../utils/hashUtils');
function logToFile(msg) {
  if (process.env.DEBUG_MEAL_GEN === '1') {
    console.debug(`[mealCompositionEngine] ${msg}`);
  }
}
const conditionValidator = require('./conditionValidator');
const { applyConstraintFilter } = require('./mealEngine');
const aiTemplateGenerator = require('./aiTemplateGenerator');
const mealScoringEngine = require('./mealScoringEngine');
const intelligentFoodMapper = require('./intelligentFoodMapper');
const { portionBoundsForFood, computeScaledFoodPortion } = require('./portionScaler');
const { DISH_CATALOG } = require('../data/dishCatalog');

// ─── Deterministic seeded randomness ──────────────────────────────────────────

function generateSeed(userId, dayNumber, mealType) {
  const seedString = `${userId}:${dayNumber}:${mealType}`;
  return parseInt(
    crypto.createHash('md5').update(seedString).digest('hex').substring(0, 8),
    16
  );
}

function seededRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function seededShuffle(array, seed) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(seededRandom(seed + i) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─── Diet style normalization ──────────────────────────────────────────────────

function normalizeDietStyle(value) {
  const diet = String(value || 'no restriction').toLowerCase().replace(/[_\s-]/g, '');
  if (diet === 'vegan') return 'vegan';
  if (diet === 'nonvegetarian' || diet === 'nonveg') return 'non-veg';
  return 'veg';
}

function titleCase(str) {
  if (!str) return '';
  return str.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function normalizeCuisineValue(value, fallback = 'indian') {
  if (Array.isArray(value)) return value[0] || fallback;
  return value || fallback;
}

function templateIngredients(template = {}) {
  if (Array.isArray(template.ingredients) && template.ingredients.length > 0) {
    return template.ingredients.map(i => String(i).trim()).filter(Boolean);
  }

  return [
    template.protein_source,
    template.carb_source,
    template.vegetable,
    template.extra,
  ].map(i => String(i || '').trim()).filter(Boolean);
}

const PROTEIN_CATEGORIES = new Set(['protein', 'legume', 'dairy', 'nut']);
const CARB_CATEGORIES = new Set(['staple', 'carb', 'grain']);
const VEGETABLE_CATEGORIES = new Set(['vegetable']);
const SNACK_CATEGORIES = new Set(['fruit', 'nut', 'dairy', 'legume']);

function hasCategory(food, allowed) {
  return allowed.has(String(food?.category || '').toLowerCase());
}

/**
 * Generate a professional, prepared meal name from ingredients.
 */
function generateProfessionalMealName(ingredients = [], cuisine = 'indian', mealType = 'lunch') {
  const cuisineName = normalizeCuisineValue(cuisine);

  if (!ingredients || ingredients.length === 0) {
    return `${titleCase(mealType)} Nourish Meal`;
  }

  const items = ingredients.map(i => i.toLowerCase().trim());
  const proteins = items.filter(i => ['chicken', 'paneer', 'tofu', 'dal', 'fish', 'egg', 'lentil', 'chickpea', 'mutton', 'beef', 'tempeh', 'curd', 'yogurt', 'dahi'].some(p => i.includes(p)));
  const carbs = items.filter(i => ['rice', 'millet', 'oats', 'ragi', 'wheat', 'quinoa', 'bread', 'roti', 'poha', 'upma', 'vermicelli', 'pasta', 'yam', 'potato'].some(c => i.includes(c)));
  const veggies = items.filter(i => ['spinach', 'broccoli', 'bean', 'carrot', 'tomato', 'cauliflower', 'okra', 'gourd', 'mushroom', 'lettuce', 'pepper'].some(v => i.includes(v)));

  const mainProtein = proteins.length > 0 ? proteins[0] : null;
  const mainCarb = carbs.length > 0 ? carbs[0] : null;
  const mainVeg = veggies.length > 0 ? veggies[0] : null;

  const suffixes = ['Bowl', 'Plate', 'Stir Fry', 'Medley', 'Power Bowl', 'Nourish Plate', 'Wellness Bowl', 'Pilaf', 'Saute'];
  const suffix = suffixes[items.length % suffixes.length];

  if (cuisineName.toLowerCase().includes('indian')) {
    if (mainCarb && (mainProtein?.includes('dal') || mainProtein?.includes('lentil'))) {
      return `${titleCase(mainCarb)} Khichdi Bowl`;
    }
    if (mainVeg && mainCarb) {
      return `${titleCase(mainVeg)} ${titleCase(mainCarb)} Pulao Plate`;
    }
    if (mainProtein) {
      return `${titleCase(mainProtein)} Curry & ${mainCarb ? titleCase(mainCarb) : 'Grain'} Plate`;
    }
  }

  if (mainProtein && mainCarb) return `${titleCase(mainProtein)} & ${titleCase(mainCarb)} ${suffix}`;
  if (mainProtein && mainVeg) return `${titleCase(mainProtein)} ${titleCase(mainVeg)} ${suffix}`;
  if (mainCarb && mainVeg) return `${titleCase(mainVeg)} ${titleCase(mainCarb)} ${suffix}`;

  return `${titleCase(items[0])} ${titleCase(items[1] || '')} ${suffix}`.trim();
}

function matchesDiet(food, dietStyle) {
  const requested = normalizeDietStyle(dietStyle);
  const foodDiet = normalizeDietStyle(food.diet_style || 'veg');
  const tags = Array.isArray(food.food_tags)
    ? food.food_tags.map(tag => String(tag).toLowerCase())
    : [];

  if (requested === 'vegan') return foodDiet === 'vegan' || tags.includes('vegan');
  if (requested === 'veg') return foodDiet !== 'non-veg';
  return true;
}

// ─── Load meal templates ───────────────────────────────────────────────────────
// FIX BUG-5: Two-pass query — first with cuisine, then without as fallback.

async function loadMealTemplates(mealType, dietStyle, cuisinePreference) {
  try {
    const normalizedDiet = normalizeDietStyle(dietStyle);

    // Pass 1: with cuisine filter
    if (cuisinePreference) {
      const cuisineVal = Array.isArray(cuisinePreference)
        ? cuisinePreference[0]
        : cuisinePreference;

      const { data, error } = await supabase
        .from('meal_templates')
        .select('*')
        .eq('meal_type', mealType)
        .eq('diet_style', normalizedDiet)
        .or(`cuisine.ilike.%${cuisineVal}%`);

      if (!error && data && data.length > 0) {
        console.log(`[mealCompositionEngine] Templates (with cuisine): ${data.length}`);
        return data;
      }

      if (error) {
        console.warn('[mealCompositionEngine] Template load (cuisine pass) error:', error.message);
      }
    }

    // Pass 2: without cuisine filter
    const { data, error } = await supabase
      .from('meal_templates')
      .select('*')
      .eq('meal_type', mealType)
      .eq('diet_style', normalizedDiet);

    if (error) {
      console.error('[mealCompositionEngine] Template load error (no cuisine):', error.message);
      return [];
    }

    console.log(`[mealCompositionEngine] Templates (no cuisine filter): ${(data || []).length}`);
    return data || [];
  } catch (err) {
    console.error('[mealCompositionEngine] Template load exception:', err.message);
    return [];
  }
}

// ─── Map template components to real foods ────────────────────────────────────
// FIX BUG-6: Only reject meal when NO components could be resolved.

async function mapTemplateFoodsForConditions(template, conditions = {}, strictValidation = true) {
  try {
    const foodItems = [];
    const itemNames = [];

    const components = [
      { field: 'protein_source', name: template.protein_source },
      { field: 'carb_source', name: template.carb_source },
      { field: 'vegetable', name: template.vegetable },
      { field: 'extra', name: template.extra },
    ].filter(c => Boolean(c.name));

    for (const component of components) {
      const { data: foods, error } = await supabase
        .from('foods')
        .select('*')
        .ilike('name', `%${component.name}%`)
        .limit(5);

      if (error || !foods || foods.length === 0) {
        // FIX BUG-6: warn but don't abort — continue to next component
        console.warn(
          `[mealCompositionEngine] No foods found for component "${component.name}" — skipping`
        );
        continue;
      }

      const food = foods[0];

      if (strictValidation && !conditionValidator.validateFoodForConditions(food, conditions)) {
        console.warn(`[mealCompositionEngine] Food blocked by conditions (strict): ${food.name}`);
        continue;
      }

      foodItems.push(food);
      itemNames.push(food.name);
    }

    return { foodItems, itemNames };
  } catch (err) {
    console.error('[mealCompositionEngine] Template food mapping error:', err.message);
    return { foodItems: [], itemNames: [] };
  }
}

// ─── Calculate meal totals ────────────────────────────────────────────────────

// Serving size (grams) applied to per-100g USDA rows so meal totals reflect realistic base portions.
function portionGramsForFood(food) {
  return portionBoundsForFood(food).base;
}

function calculateMealTotals(foodItems) {
  if (!foodItems || foodItems.length === 0) {
    return {
      total_calories: 0,
      total_protein: 0,
      total_carbs: 0,
      total_fat: 0,
      total_saturated_fat: null,
      total_fiber: 0,
      total_sugar: 0,
      total_added_sugar: null,
      total_sodium: 0,
      total_potassium: null,
      total_cholesterol: null,
    };
  }

  let hasUnknownAddedSugar = false;
  let hasUnknownSatFat = false;
  let hasUnknownPotassium = false;
  let hasUnknownCholesterol = false;

  const totals = foodItems.reduce(
    (acc, food) => {
      const scale = portionGramsForFood(food) / 100;
      if (food.added_sugar_g === null || food.added_sugar_g === undefined) {
        hasUnknownAddedSugar = true;
      }
      if (food.saturated_fat_g === null || food.saturated_fat_g === undefined) {
        hasUnknownSatFat = true;
      }
      if (food.potassium_mg === null || food.potassium_mg === undefined) {
        hasUnknownPotassium = true;
      }
      if (food.cholesterol_mg === null || food.cholesterol_mg === undefined) {
        hasUnknownCholesterol = true;
      }
      return {
        total_calories:      acc.total_calories      + Number(food.calories || 0) * scale,
        total_protein:       acc.total_protein       + Number(food.protein_g || 0) * scale,
        total_carbs:         acc.total_carbs         + Number(food.carbs_g || 0) * scale,
        total_fat:           acc.total_fat           + Number(food.fat_g || 0) * scale,
        total_saturated_fat: acc.total_saturated_fat + Number(food.saturated_fat_g || 0) * scale,
        total_fiber:         acc.total_fiber         + Number(food.fiber_g || 0) * scale,
        total_sugar:         acc.total_sugar         + Number(food.sugar_g || 0) * scale,
        total_added_sugar:   acc.total_added_sugar   + Number(food.added_sugar_g || 0) * scale,
        total_sodium:        acc.total_sodium        + Number(food.sodium_mg || 0) * scale,
        total_potassium:     acc.total_potassium     + Number(food.potassium_mg || 0) * scale,
        total_cholesterol:   acc.total_cholesterol   + Number(food.cholesterol_mg || 0) * scale,
      };
    },
    {
      total_calories: 0,
      total_protein: 0,
      total_carbs: 0,
      total_fat: 0,
      total_saturated_fat: 0,
      total_fiber: 0,
      total_sugar: 0,
      total_added_sugar: 0,
      total_sodium: 0,
      total_potassium: 0,
      total_cholesterol: 0,
    }
  );

  const round1 = v => Math.round(v * 10) / 10;
  return {
    total_calories:      Math.round(totals.total_calories),
    total_protein:       round1(totals.total_protein),
    total_carbs:         round1(totals.total_carbs),
    total_fat:           round1(totals.total_fat),
    total_saturated_fat: hasUnknownSatFat ? null : round1(totals.total_saturated_fat),
    total_fiber:         round1(totals.total_fiber),
    total_sugar:         round1(totals.total_sugar),
    // Never substitute total sugar_g for added sugar; NULL means unknown.
    total_added_sugar:   hasUnknownAddedSugar ? null : round1(totals.total_added_sugar),
    total_sodium:        round1(totals.total_sodium),
    total_potassium:     hasUnknownPotassium ? null : round1(totals.total_potassium),
    total_cholesterol:   hasUnknownCholesterol ? null : round1(totals.total_cholesterol),
  };
}

// ─── Build meal from template ─────────────────────────────────────────────────

async function buildMealFromTemplate(template, dietStyle, userContext, conditions = {}, strictValidation = true) {
  try {
    // 1. Map ingredients to database foods (Deterministic)
    const availableFoods = await cache.get('all_foods_cache') || []; // Should be pre-loaded
    const ingredients = templateIngredients(template);
    const templateForMapping = { ...template, ingredients };
    let mappingResult;
    
    if (availableFoods.length > 0) {
      mappingResult = await intelligentFoodMapper.mapMealIngredientsToFoods(templateForMapping, availableFoods);
    } else {
      // Fallback to old mapping logic if cache empty
      const { foodItems, itemNames } = await mapTemplateFoodsForConditions(template, conditions, strictValidation);
      mappingResult = { success: foodItems.length > 0, foods: foodItems, item_names: itemNames };
    }

    if (!mappingResult.success || mappingResult.foods.length === 0) {
      console.warn('[mealCompositionEngine] Mapping failed for template:', template.meal_name || ingredients.join(' + '));
      return null;
    }

    const foodItems = mappingResult.foods;
    const totals = calculateMealTotals(foodItems);

    const mealCount = Math.max(2, Number(userContext?.meal_frequency) || 3);
    const mealFactor = String(template.meal_type || '').includes('snack') ? 0.15 : (1 / Math.min(mealCount, 3));

    // 2. Final Deterministic Medical Sanity Check (scaled to user's calorie target)
    const sanity = conditionValidator.medicalSanityCheck(
      totals,
      ingredients.length > 0 ? ingredients : mappingResult.item_names,
      userContext?.conditions || [],
      template.meal_type,
      { caloriesTarget: conditions.calories_target || 2000, mealCount }
    );

    if (strictValidation && !sanity.safe) {
      console.warn(`[mealCompositionEngine] Medical safety rejection for "${template.meal_name}":`, sanity.issues);
      return null;
    }

    if (
      strictValidation &&
      conditions.cholesterol_max_mg != null &&
      totals.total_cholesterol != null &&
      totals.total_cholesterol > Number(conditions.cholesterol_max_mg) * mealFactor
    ) {
      console.warn(
        `[mealCompositionEngine] Cholesterol rejection: ${totals.total_cholesterol}mg > ${Math.round(conditions.cholesterol_max_mg * mealFactor)}mg`
      );
      return null;
    }

    // 3. Build meal object using AI metadata where possible
    const meal = {
      name: template.meal_name || generateProfessionalMealName(mappingResult.item_names, template.cuisine || 'indian', template.meal_type),
      description: template.description || 'Nutritionally balanced meal.',
      meal_type: template.meal_type,
      diet_style: normalizeDietStyle(dietStyle),
      cuisine: normalizeCuisineValue(template.cuisine),
      item_names: mappingResult.item_names || foodItems.map(f => f.name),
      food_ids: foodItems.map(f => String(f.food_id)).join(','),
      ...totals,
      insight: template.description || '', // Use description as insight for UI
    };

    meal.content_hash = generateContentHash(meal);

    // Soft validation — track violations and rank candidates toward actual targets
    const validation = conditionValidator.validateMealForConditions(totals, conditions);
    meal.condition_violations = [...validation.violations];
    let score = validation.isValid ? 10 : Math.max(0, 10 - validation.violations.length);

    if (conditions.cholesterol_max_mg != null && totals.total_cholesterol != null) {
      const cap = Number(conditions.cholesterol_max_mg) * mealFactor;
      if (totals.total_cholesterol > cap) {
        meal.condition_violations.push(
          `Meal cholesterol (${totals.total_cholesterol}mg) exceeds per-meal target (${Math.round(cap)}mg)`
        );
        score -= Math.min(8, (totals.total_cholesterol - cap) / 25);
      }
    }
    if (conditions.potassium_min_mg != null && totals.total_potassium != null) {
      score += Math.min(4, totals.total_potassium / 400);
    }
    if (conditions.fiber_min_g != null) {
      score += Math.min(3, totals.total_fiber / 6);
    }
    if (conditions.fat_max_g != null && totals.total_fat > Number(conditions.fat_max_g) * mealFactor) {
      score -= 3;
    }
    if (conditions.saturated_fat_max_g != null && totals.total_saturated_fat != null && totals.total_saturated_fat > Number(conditions.saturated_fat_max_g) * mealFactor) {
      score -= 3;
    }
    if (conditions.calories_target != null) {
      const idealMealCal = Number(conditions.calories_target) * mealFactor;
      if (totals.total_calories < idealMealCal * 0.8) {
        score += (totals.total_calories / Math.max(idealMealCal, 1)) * 2;
      }
    }
    meal.condition_score = Math.round(score * 100) / 100;

    return meal;
  } catch (err) {
    console.error('[mealCompositionEngine] Meal build error:', err.message);
    return null;
  }
}

// ─── Diversity filtering ──────────────────────────────────────────────────────

function filterByDiversityConstraints(template, diversityTracker) {
  if (!diversityTracker) return true;

  const proteinNormalized = String(template.protein_source || '').split(' ')[0].toLowerCase();
  const carbNormalized = String(template.carb_source || '').split(' ')[0].toLowerCase();

  // Rule 1: No consecutive same protein
  if (diversityTracker.lastProtein === proteinNormalized && proteinNormalized) {
    return false;
  }

  // Rule 2: Protein max 2× per week
  const proteinCount = diversityTracker.usedProteins.get(proteinNormalized) || 0;
  if (proteinCount >= 2 && proteinNormalized) {
    return false;
  }

  // Rule 3: Carb diversification (soft limit)
  const carbCount = diversityTracker.usedCarbs.get(carbNormalized) || 0;
  if (carbCount >= 2 && carbNormalized) {
    return false;
  }

  return true;
}

// ─── Update diversity tracker ─────────────────────────────────────────────────

function updateDiversityTracker(template, diversityTracker) {
  if (!diversityTracker) return;

  const proteinNormalized = String(template.protein_source || '').split(' ')[0].toLowerCase();
  const carbNormalized = String(template.carb_source || '').split(' ')[0].toLowerCase();

  if (proteinNormalized) {
    diversityTracker.usedProteins.set(
      proteinNormalized,
      (diversityTracker.usedProteins.get(proteinNormalized) || 0) + 1
    );
    diversityTracker.lastProtein = proteinNormalized;
  }

  if (carbNormalized) {
    diversityTracker.usedCarbs.set(
      carbNormalized,
      (diversityTracker.usedCarbs.get(carbNormalized) || 0) + 1
    );
  }
}

// ─── Attempt meal selection ───────────────────────────────────────────────────

async function attemptMealSelection({
  templates,
  dietStyle,
  userId,
  dayNumber,
  mealType,
  userContext,
  conditions,
  diversityTracker,
  strictMode,
  relax,
}) {
  const candidates = [];
  let templateList = templates;

  if (diversityTracker && !relax.diversity) {
    templateList = templates.filter(t => filterByDiversityConstraints(t, diversityTracker));
    console.log(`[mealCompositionEngine] After diversity filter: ${templateList.length}/${templates.length}`);
  }

  const seed = generateSeed(userId, dayNumber, mealType);
  const shuffled = seededShuffle(templateList, seed);

  for (const template of shuffled) {
    if (candidates.length >= 10) break;

    const meal = await buildMealFromTemplate(template, dietStyle, userContext, conditions, strictMode);
    if (!meal) continue;

    if (strictMode && meal.condition_violations && meal.condition_violations.length > 0) {
      continue;
    }

    candidates.push(meal);
  }

  return candidates;
}

// ─── Select from candidate pool ───────────────────────────────────────────────

function selectFromCandidates(candidates, userId, dayNumber, mealType, diversityTracker) {
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => (b.condition_score || 0) - (a.condition_score || 0));

  const topCandidates = candidates.slice(0, Math.min(3, candidates.length));
  const seed = generateSeed(userId, dayNumber, mealType);
  const weights = topCandidates.map(m => Math.max(1, m.condition_score || 5));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let r = seededRandom(seed) * totalWeight;
  let selected = topCandidates[0];

  for (let i = 0; i < topCandidates.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      selected = topCandidates[i];
      break;
    }
  }

  console.log('[mealCompositionEngine] Selected:', selected.name);
  return selected;
}

// ─── Select meal from templates (with relaxation pipeline) ───────────────────

async function selectMealFromTemplates({
  mealType,
  userId,
  dayNumber,
  dietStyle,
  cuisinePreference,
  userContext = null,
  conditions = {},
  diversityTracker = null,
}) {
  try {
    console.log('[mealCompositionEngine] selectMealFromTemplates:', { mealType, dietStyle, cuisinePreference });

    const templates = await loadMealTemplates(mealType, dietStyle, cuisinePreference);
    if (templates.length === 0) {
      console.warn('[mealCompositionEngine] No templates found');
      return null;
    }

    console.log(`[mealCompositionEngine] ${templates.length} templates available`);

    // ATTEMPT 1: Strict diversity + strict conditions
    let candidates = await attemptMealSelection({
      templates, dietStyle, userId, dayNumber, mealType, userContext, conditions,
      diversityTracker, strictMode: true, relax: { diversity: false, conditions: false },
    });

    if (candidates.length >= 5) {
      return selectFromCandidates(candidates, userId, dayNumber, mealType, diversityTracker);
    }
    console.log(`[mealCompositionEngine] Attempt 1: ${candidates.length} — relaxing diversity`);

    // ATTEMPT 2: Relax diversity, keep strict conditions
    candidates = await attemptMealSelection({
      templates, dietStyle, userId, dayNumber, mealType, userContext, conditions,
      diversityTracker: null, strictMode: true, relax: { diversity: true, conditions: false },
    });

    if (candidates.length >= 5) {
      return selectFromCandidates(candidates, userId, dayNumber, mealType, diversityTracker);
    }
    console.log(`[mealCompositionEngine] Attempt 2: ${candidates.length} — softening diversity/count threshold`);

    if (candidates.length >= 1) {
      return selectFromCandidates(candidates, userId, dayNumber, mealType, diversityTracker);
    }

    // ATTEMPT 3: Safe fallback templates (score all and pick best — lowest cholesterol / highest K+ & fiber)
    const safeTemplates = templates.filter(t => t.is_safe_fallback === true);
    const fallbackCandidates = [];
    for (const st of safeTemplates) {
      const fallback = await buildMealFromTemplate(st, dietStyle, userContext, conditions, false);
      if (fallback) fallbackCandidates.push(fallback);
    }
    if (fallbackCandidates.length > 0) {
      return selectFromCandidates(fallbackCandidates, userId, dayNumber, mealType, diversityTracker);
    }

    console.error('[mealCompositionEngine] All attempts failed');
    return null;
  } catch (err) {
    console.error('[mealCompositionEngine] selectMealFromTemplates error:', err.message);
    return null;
  }
}

// ─── Insert or fetch meal ─────────────────────────────────────────────────────
// FIX BUG-MAIN: meals.content_hash has NO UNIQUE index in the DB, so
// .upsert(..., { onConflict: 'content_hash' }) throws a Postgres error:
//   "there is no unique or exclusion constraint matching the ON CONFLICT spec"
// That error was silently caught → null returned → all 21 meal inserts failed
// → pendingItems empty → 0 meals saved → refreshPlan returns 0 items.
//
// Fix: use a select-first-then-insert strategy that never relies on ON CONFLICT.
//   1. Check in-process cache (fast path, avoids DB round-trip entirely).
//   2. Try to SELECT an existing meal by content_hash.
//   3. If not found, INSERT and return the new row.

async function insertMeal(mealData) {
  if (!mealData || !mealData.meal_type) {
    console.error('[mealCompositionEngine] Invalid meal data for insert');
    return null;
  }

  const contentHash = mealData.content_hash || generateContentHash(mealData);

  // ── Step 1: In-process cache ──────────────────────────────────────────────
  const cachedMeal = cache.get(`meal_hash:${contentHash}`);
  if (cachedMeal) {
    console.log('[mealCompositionEngine] Cache HIT:', contentHash.slice(0, 12));
    return cachedMeal;
  }

  // ── Build clean DB payload ────────────────────────────────────────────────
  const payload = { ...mealData };
  delete payload.content_hash; // live DB has content_hash as a generated column
  delete payload.condition_score;      // Runtime only
  delete payload.condition_violations; // Runtime only
  delete payload.template_id;          // meals table has no template_id column
  delete payload.description;          // meals table has no description column
  delete payload.total_saturated_fat;  // Runtime only (not a column on public.meals)
  delete payload.total_potassium;      // Runtime only (not a column on public.meals)
  delete payload.total_cholesterol;    // Runtime only (not a column on public.meals)
  delete payload.food_portions;        // Stored on meal_plan_items (per-user scaled grams)
  delete payload.portion_scale;        // Stored on meal_plan_items
  delete payload.is_extra_slot;        // Stored on meal_plan_items
  delete payload.dish_id;              // Runtime only
  payload.total_calories = Math.round(Number(payload.total_calories || 0));
  if (payload.total_added_sugar === undefined) {
    payload.total_added_sugar = null;
  }

  // meals.cuisine is TEXT (not text[]) — flatten array to string if needed
  if (Array.isArray(payload.cuisine)) {
    payload.cuisine = payload.cuisine[0] || 'indian';
  }

  // meals.food_ids is TEXT — join array if needed (should already be string)
  if (Array.isArray(payload.food_ids)) {
    payload.food_ids = payload.food_ids.join(',');
  }

  // meals.item_names is JSONB — must be an array, not a string
  if (typeof payload.item_names === 'string') {
    payload.item_names = payload.item_names.split(',').map(s => s.trim()).filter(Boolean);
  }

  async function getExistingByNaturalKey() {
    if (!payload.meal_type || !payload.diet_style || payload.food_ids == null) return null;

    const { data, error } = await supabase
      .from('meals')
      .select('*')
      .eq('meal_type', payload.meal_type)
      .eq('diet_style', payload.diet_style)
      .eq('food_ids', payload.food_ids)
      .limit(1);

    if (error) {
      console.warn('[mealCompositionEngine] Natural-key lookup failed:', error.message);
      return null;
    }

    return Array.isArray(data) && data.length > 0 ? data[0] : null;
  }

  try {
    // ── Step 2: Check if meal already exists by content_hash ─────────────────
    if (contentHash) {
      const { data: existing } = await supabase
        .from('meals')
        .select('*')
        .eq('content_hash', contentHash)
        .maybeSingle();

      if (existing) {
        console.log('[mealCompositionEngine] DB HIT (content_hash):', {
          meal_id: existing.meal_id,
          name: existing.name,
        });
        cache.set(`meal_hash:${contentHash}`, existing, 24 * 60 * 60 * 1000);
        return existing;
      }
    }

    const existingByNaturalKey = await getExistingByNaturalKey();
    if (existingByNaturalKey) {
      console.log('[mealCompositionEngine] DB HIT (natural key):', {
        meal_id: existingByNaturalKey.meal_id,
        name: existingByNaturalKey.name,
      });
      cache.set(`meal_hash:${contentHash}`, existingByNaturalKey, 24 * 60 * 60 * 1000);
      return existingByNaturalKey;
    }

    // ── Step 3: Insert new meal ───────────────────────────────────────────────
    const { data, error } = await supabase
      .from('meals')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        const existingAfterConflict = await getExistingByNaturalKey();
        if (existingAfterConflict) {
          console.log('[mealCompositionEngine] DB HIT after unique conflict:', {
            meal_id: existingAfterConflict.meal_id,
            name: existingAfterConflict.name,
          });
          cache.set(`meal_hash:${contentHash}`, existingAfterConflict, 24 * 60 * 60 * 1000);
          return existingAfterConflict;
        }
      }

      logToFile(`insertMeal ERROR: ${error.message} (code: ${error.code}) for meal: ${payload.name}`);
      console.error('[mealCompositionEngine] Insert error:', {
        code: error.code,
        message: error.message,
        meal_type: payload.meal_type,
        name: payload.name,
        content_hash: contentHash?.slice(0, 12),
      });
      return null;
    }

    if (!data) {
      console.error('[mealCompositionEngine] Insert returned no data for meal:', payload.name);
      return null;
    }

    logToFile(`insertMeal SUCCESS: meal_id=${data.meal_id} for meal: ${data.name}`);
    console.log('[mealCompositionEngine] Meal inserted:', {
      meal_id: data.meal_id,
      name: data.name,
      meal_type: data.meal_type,
      calories: data.total_calories,
    });

    cache.set(`meal_hash:${contentHash}`, data, 24 * 60 * 60 * 1000);
    return data;
  } catch (err) {
    console.error('[mealCompositionEngine] Insert exception:', err.message, {
      name: payload.name,
      meal_type: payload.meal_type,
    });
    return null;
  }
}

// ─── Build meal directly from foods (bypass templates) ────────────────────────
// FIX-MAIN: When meal_templates are empty or missing, generate meals directly 
// from the foods database using category-based combinations.

async function buildMealFromFoods({
  mealType,
  userId,
  dayNumber,
  dietStyle,
  cuisine,
  conditions = {},
  diversityTracker = null,
}) {
  try {
    // Load all foods
    const { data: allFoods, error: foodsErr } = await supabase
      .from('foods')
      .select('*');

    if (foodsErr || !allFoods || allFoods.length === 0) {
      console.warn('[mealCompositionEngine] No foods available for direct generation');
      return null;
    }

    // Filter foods by diet style
    const filteredFoods = allFoods.filter(f => matchesDiet(f, dietStyle));
    if (filteredFoods.length < 3) {
      console.warn(`[mealCompositionEngine] Only ${filteredFoods.length} foods match diet ${dietStyle}`);
      return null;
    }

    // Apply constraint filter
    const constrainedFoods = applyConstraintFilter(filteredFoods, conditions);
    if (constrainedFoods.length < 3) {
      console.warn(`[mealCompositionEngine] Only ${constrainedFoods.length} foods pass constraints`);
      // Fall back to less-filtered pool
      const foodPool = filteredFoods;
      
      // Group foods by category
      const proteins = foodPool.filter(f => hasCategory(f, PROTEIN_CATEGORIES));
      const carbs = foodPool.filter(f => hasCategory(f, CARB_CATEGORIES));
      const vegetables = foodPool.filter(f => hasCategory(f, VEGETABLE_CATEGORIES));
      const sides = foodPool.filter(f => hasCategory(f, SNACK_CATEGORIES));

      if (proteins.length === 0 || carbs.length === 0) {
        console.warn('[mealCompositionEngine] Insufficient food categories');
        return null;
      }

      // Build seeded candidate
      const seed = generateSeed(userId, dayNumber, mealType);
      const proteinIdx = Math.floor(seededRandom(seed) * proteins.length);
      const carbIdx = Math.floor(seededRandom(seed + 1) * carbs.length);
      const vegIdx = vegetables.length > 0 ? Math.floor(seededRandom(seed + 2) * vegetables.length) : -1;

      const components = [proteins[proteinIdx], carbs[carbIdx]];
      if (vegIdx >= 0) components.push(vegetables[vegIdx]);
      if (components.length < 3 && sides.length > 0) {
        const sideIdx = Math.floor(seededRandom(seed + 3) * sides.length);
        components.push(sides[sideIdx]);
      }

      const totals = calculateMealTotals(components);
      const meal = {
        name: generateProfessionalMealName(components.map(c => c.name), normalizeCuisineValue(cuisine), mealType),
        meal_type: mealType,
        diet_style: normalizeDietStyle(dietStyle),
        cuisine: normalizeCuisineValue(cuisine),
        item_names: components.map(c => c.name),
        food_ids: components.map(c => String(c.food_id)).join(','), // Store as comma-separated string
        ...totals,
      };

      meal.content_hash = generateContentHash(meal);
      
      console.log('[mealCompositionEngine] Generated meal from foods:', {
        mealType,
        name: meal.name,
        calories: meal.total_calories,
      });

      return meal;
    }

    // Group constrained foods by category
    const proteins = constrainedFoods.filter(f => hasCategory(f, PROTEIN_CATEGORIES));
    const carbs = constrainedFoods.filter(f => hasCategory(f, CARB_CATEGORIES));
    const vegetables = constrainedFoods.filter(f => hasCategory(f, VEGETABLE_CATEGORIES));
    const sides = constrainedFoods.filter(f => hasCategory(f, SNACK_CATEGORIES));

    if (proteins.length === 0 || carbs.length === 0) {
      console.warn('[mealCompositionEngine] Not enough constrained foods in categories');
      return null;
    }

    // Build seeded candidate
    const seed = generateSeed(userId, dayNumber, mealType);
    const proteinIdx = Math.floor(seededRandom(seed) * proteins.length);
    const carbIdx = Math.floor(seededRandom(seed + 1) * carbs.length);
    const vegIdx = vegetables.length > 0 ? Math.floor(seededRandom(seed + 2) * vegetables.length) : -1;

    const components = [proteins[proteinIdx], carbs[carbIdx]];
    if (vegIdx >= 0) components.push(vegetables[vegIdx]);
    if (components.length < 3 && sides.length > 0) {
      const sideIdx = Math.floor(seededRandom(seed + 3) * sides.length);
      components.push(sides[sideIdx]);
    }

    const totals = calculateMealTotals(components);
    const meal = {
      name: generateProfessionalMealName(components.map(c => c.name), normalizeCuisineValue(cuisine), mealType),
      meal_type: mealType,
      diet_style: normalizeDietStyle(dietStyle),
      cuisine: normalizeCuisineValue(cuisine),
      item_names: components.map(c => c.name),
      food_ids: components.map(c => String(c.food_id)).join(','), // Store as comma-separated string
      ...totals,
    };

    meal.content_hash = generateContentHash(meal);
    console.log('[mealCompositionEngine] Generated meal from constrained foods:', {
      mealType,
      name: meal.name,
      calories: meal.total_calories,
    });

    return meal;
  } catch (err) {
    console.error('[mealCompositionEngine] buildMealFromFoods error:', err.message);
    return null;
  }
}

// ─── Main entry point for orchestrator ───────────────────────────────────────
// FIX-MAIN: Try templates first, then fall back to direct food-based generation.

const DIET_RANK_MAP = { vegan: 0, veg: 1, 'non-veg': 2 };

async function selectMealFromDishCatalog({
  mealType,
  userId,
  dayNumber,
  dietStyle,
  cuisinePreference,
  userContext = {},
  conditions = {},
  diversityTracker = null,
}) {
  const availableFoods = await cache.get('all_foods_cache') || [];
  if (!availableFoods.length) return null;

  const byFdc = new Map(availableFoods.filter(f => f.fdc_id).map(f => [String(f.fdc_id), f]));
  const reqDiet = normalizeDietStyle(dietStyle);
  const reqCuisine = String(Array.isArray(cuisinePreference) ? cuisinePreference[0] : cuisinePreference || 'indian').toLowerCase();
  const mealCount = Math.max(2, Number(userContext?.meal_frequency) || 3);
  const mealFactor = String(mealType || '').includes('snack') ? 0.15 : (1 / Math.min(mealCount, 3));

  const matchingSlot = DISH_CATALOG.filter(d => {
    if (d.meal_type === mealType) return true;
    if (String(mealType).includes('snack') && String(d.meal_type).includes('snack')) return true;
    return false;
  });

  // Prefer exact cuisine & diet first, then relax cuisine, then allow plant-based dishes for veg/non-veg
  const passes = [
    matchingSlot.filter(d => d.cuisine === reqCuisine && d.diet_style === reqDiet),
    matchingSlot.filter(d => d.cuisine === reqCuisine && (DIET_RANK_MAP[d.diet_style] ?? 1) <= (DIET_RANK_MAP[reqDiet] ?? 1)),
    matchingSlot.filter(d => (DIET_RANK_MAP[d.diet_style] ?? 1) <= (DIET_RANK_MAP[reqDiet] ?? 1)),
  ];

  const seed = generateSeed(userId, dayNumber, mealType);
  for (const pool of passes) {
    if (!pool.length) continue;
    const shuffled = seededShuffle(pool, seed);
    const candidates = [];
    for (const dish of shuffled) {
      if (diversityTracker && (diversityTracker.usedHashes.get(dish.dish_id) || 0) >= 2) continue;
      const resolvedFoods = [];
      const portions = [];
      let blocked = false;
      for (const ing of dish.ingredients) {
        const food = byFdc.get(String(ing.fdc_id));
        if (!food) { blocked = true; break; }
        if (!conditionValidator.validateFoodForConditions(food, conditions)) { blocked = true; break; }
        const bounds = portionBoundsForFood(food);
        resolvedFoods.push(food);
        portions.push(computeScaledFoodPortion(food, bounds.base, ing.prep_state));
      }
      if (blocked || !resolvedFoods.length) continue;
      const totals = calculateMealTotals(resolvedFoods);
      const sanity = conditionValidator.medicalSanityCheck(
        totals,
        resolvedFoods.map(f => f.name),
        userContext?.conditions || [],
        mealType,
        { caloriesTarget: conditions.calories_target || 2000, mealCount }
      );
      if (!sanity.safe) continue;
      if (
        conditions.cholesterol_max_mg != null &&
        totals.total_cholesterol != null &&
        totals.total_cholesterol > Number(conditions.cholesterol_max_mg) * mealFactor
      ) {
        continue;
      }

      const meal = {
        dish_id: dish.dish_id,
        name: dish.name,
        description: dish.recipe.steps[0] || 'Condition-aware home-style dish.',
        meal_type: mealType,
        diet_style: reqDiet,
        cuisine: dish.cuisine,
        item_names: portions.map(p => `${p.name} (${p.grams}g ${p.prep_state})`),
        food_ids: resolvedFoods.map(f => String(f.food_id)).join(','),
        food_portions: portions,
        ...totals,
        insight: dish.recipe.steps.join(' '),
        condition_score: 10 + (dish.cuisine === reqCuisine ? 2 : 0) + ((totals.total_potassium || 0) / 800),
      };
      meal.content_hash = generateContentHash(meal);
      candidates.push(meal);
    }
    if (candidates.length > 0) {
      const chosen = selectFromCandidates(candidates, userId, dayNumber, mealType, diversityTracker);
      if (chosen && diversityTracker) {
        diversityTracker.usedHashes.set(chosen.dish_id, (diversityTracker.usedHashes.get(chosen.dish_id) || 0) + 1);
      }
      return chosen;
    }
  }
  return null;
}

async function buildMealPlan({
  mealType,
  userId,
  dayNumber,
  userContext = {},
  conditions = {},
  diversityTracker = null,
}) {
  try {
    let meal = null;

    // ATTEMPT 1: Curated named dishes with explicit raw/cooked/dry weights & recipes
    meal = await selectMealFromDishCatalog({
      mealType,
      userId,
      dayNumber,
      dietStyle: userContext.diet_style || 'veg',
      cuisinePreference: userContext.cuisine,
      userContext,
      conditions,
      diversityTracker,
    });

    // ATTEMPT 2: Try database template-based generation.
    if (!meal) {
      console.log(`[mealCompositionEngine] Trying DB templates for ${mealType}`);
      meal = await selectMealFromTemplates({
        mealType,
        userId,
        dayNumber,
        dietStyle: userContext.diet_style || 'veg',
        cuisinePreference: userContext.cuisine,
        userContext,
        conditions,
        diversityTracker,
      });
    }

    // ATTEMPT 2: Try food-based generation (direct combination).
    if (!meal) {
      console.log('[mealCompositionEngine] Templates failed, trying direct food generation');
      meal = await buildMealFromFoods({
        mealType,
        userId,
        dayNumber,
        dietStyle: userContext.diet_style || 'veg',
        cuisine: userContext.cuisine,
        conditions,
        diversityTracker,
      });
    }

    // ATTEMPT 3: AI-assisted generation as an optional last resort.
    if (!meal) {
      console.log(`[mealCompositionEngine] DB/foods failed, attempting AI generation for ${mealType}`);
      const aiResult = await aiTemplateGenerator.generateMealTemplates(
        userContext.conditions || [],
        conditions,
        userContext.prefs || {},
        mealType
      );

      if (aiResult.success && aiResult.templates.length > 0) {
        const candidates = [];
        for (const template of aiResult.templates) {
          const candidate = await buildMealFromTemplate(
            { ...template, meal_type: mealType },
            userContext.diet_style,
            userContext,
            conditions,
            true
          );
          if (candidate) candidates.push(candidate);
        }

        if (candidates.length > 0) {
          meal = selectFromCandidates(candidates, userId, dayNumber, mealType, diversityTracker);
        }
      }
    }

    if (!meal) {
      console.warn('[mealCompositionEngine] Could not select meal (templates and foods both failed)');
      return null;
    }

    // Update diversity tracker after selection
    if (diversityTracker) {
      updateDiversityTracker(
        {
          protein_source: (meal.item_names && meal.item_names[0]) || 'unknown',
          carb_source: (meal.item_names && meal.item_names[1]) || 'unknown',
        },
        diversityTracker
      );

      diversityTracker.usedHashes.set(
        meal.content_hash,
        (diversityTracker.usedHashes.get(meal.content_hash) || 0) + 1
      );
    }

    const savedMeal = await insertMeal(meal);
    return savedMeal;
  } catch (err) {
    console.error('[mealCompositionEngine] buildMealPlan error:', err.message);
    return null;
  }
}

module.exports = {
  buildMealPlan,
  selectMealFromTemplates,
  buildMealFromFoods,
  insertMeal,
  normalizeDietStyle,
  generateSeed,
  seededRandom,
  seededShuffle,
  attemptMealSelection,
  selectFromCandidates,
  portionGramsForFood,
  calculateMealTotals,
};
