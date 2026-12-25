'use strict';

// portionScaler.js
// Scales per-food portions in grams within realistic per-meal and per-day bounds
// to match each user's calorie target, adds realistic extra dishes when needed,
// and evaluates 3-tier compliance:
//   1. Safety rules (diet, allergens, missing slots, calorie floor, sodium > 2300 mg)
//   2. Plan requirements (calories within ±10% of target, sat fat, total fat, cholesterol, realism)
//   3. Goals (sodium <= 1500 mg, potassium 3500-5000 mg, fiber >= target)

const DIET_RANK = { vegan: 0, veg: 1, 'non-veg': 2 };

// Product-choice daily realism limits (explicitly labeled as product choices)
const REALISM_CAPS = {
  fiber_max_g: 70,               // Product choice base cap (scales up to 25 g/1,000 kcal for >2,800 kcal; IOM sets no UL for food fiber)
  fiber_g_per_1000_kcal_max: 25,
  protein_g_per_kg_max: 2.0,     // Product choice: safe upper range for healthy adults (CKD is blocked)
  protein_fallback_max_g: 160,
  potassium_sanity_max_mg: 6000, // Product choice: upper sanity bound for dietary potassium
  max_food_repeats_per_day: 2,   // Product choice: same non-oil food in at most 2 dishes/day
  max_oil_repeats_per_day: 3,    // Product choice: cooking oil in up to 3 cooked dishes/day
};

const MAX_DAILY_GRAMS_BY_ROLE = {
  oil: 45,
  bran: 30,
  seed: 40,
  nut: 60,
  dried_fruit: 70,
  condiment: 60,
  herb: 30,
  fat_fruit: 150,
  flour: 240,
  dry_grain: 120,
  bread: 180,
  tuber: 400,
  grain: 450,
  egg_white: 200,
  whole_egg: 100,
  milk: 450,
  yogurt: 350,
  legume: 350,
  plant_dairy_protein: 250,
  animal_protein: 250,
  vegetable: 350,
  fruit: 300,
  custom: 300,
};

function round1(v) {
  return Math.round(v * 10) / 10;
}

function roundToStep(val, step) {
  return Math.round(val / step) * step;
}

function inferPrepState(food) {
  const name = String(food?.name || '').toLowerCase();
  const cat = String(food?.category || '').toLowerCase();
  if (
    cat === 'flour' ||
    cat === 'bran' ||
    name.includes(', dry') ||
    name.includes('dried') ||
    name.includes('flaxseed') ||
    name.includes('chia')
  ) {
    return 'dry';
  }
  if (
    name.includes('cooked') ||
    name.includes('boiled') ||
    name.includes('baked') ||
    name.includes('roasted') ||
    name.includes('prepared') ||
    name.includes('canned')
  ) {
    return 'cooked';
  }
  return 'raw';
}

/**
 * Sensible realistic gram bounds per meal for a per-100g USDA food row.
 * Returns { base, min, max, step, role, maxDaily }.
 */
function portionBoundsForFood(food) {
  const tags = Array.isArray(food?.food_tags)
    ? food.food_tags.map(t => String(t).toLowerCase())
    : [];
  if (!tags.includes('per_100g')) {
    return { base: 100, min: 50, max: 200, step: 10, role: 'custom', maxDaily: MAX_DAILY_GRAMS_BY_ROLE.custom };
  }

  const name = String(food.name || '').toLowerCase();
  const cat = String(food.category || '').toLowerCase();

  let b;
  if (cat === 'oil' || name.startsWith('oil,')) {
    b = { base: 8, min: 0, max: 20, step: 2, role: 'oil' };
  } else if (cat === 'bran' || name.includes('wheat bran') || name.includes('oat bran')) {
    b = { base: 15, min: 5, max: 30, step: 5, role: 'bran' };
  } else if (name.includes('chia') || name.includes('flaxseed') || name.includes('sunflower') || name.includes('sesame') || name.includes('pumpkin seed')) {
    b = { base: 15, min: 5, max: 35, step: 5, role: 'seed' };
  } else if (name.includes('almonds') || name.includes('walnuts') || name.includes('pistachio') || name.includes('peanuts')) {
    b = { base: 25, min: 10, max: 45, step: 5, role: 'nut' };
  } else if (tags.includes('dried_fruit') || name.includes('apricots, dried') || name.includes('dates,') || name.includes('figs, dried') || name.includes('prunes')) {
    b = { base: 30, min: 10, max: 60, step: 5, role: 'dried_fruit' };
  } else if (name.includes('tomato') && name.includes('paste')) {
    b = { base: 25, min: 10, max: 50, step: 5, role: 'condiment' };
  } else if (tags.includes('herb') || name.includes('coriander')) {
    b = { base: 15, min: 5, max: 30, step: 5, role: 'herb' };
  } else if (name.includes('avocado')) {
    b = { base: 60, min: 30, max: 120, step: 10, role: 'fat_fruit' };
  } else if (cat === 'flour' || name.includes('flour') || name.includes('cornmeal')) {
    b = { base: 70, min: 30, max: 150, step: 10, role: 'flour' };
  } else if (cat === 'breakfast' && name.includes('dry')) {
    b = { base: 50, min: 30, max: 110, step: 10, role: 'dry_grain' };
  } else if (name.includes('bread') || name.includes('pita')) {
    b = { base: 60, min: 30, max: 120, step: 15, role: 'bread' };
  } else if (name.includes('sweet potato') || name.includes('potatoes,') || name.includes('yam,')) {
    b = { base: 160, min: 80, max: 320, step: 20, role: 'tuber' };
  } else if (cat === 'staple') {
    b = { base: 160, min: 80, max: 350, step: 20, role: 'grain' };
  } else if (name.includes('egg, white')) {
    b = { base: 100, min: 50, max: 200, step: 25, role: 'egg_white' };
  } else if (name.includes('egg, whole')) {
    b = { base: 50, min: 50, max: 100, step: 50, role: 'whole_egg' };
  } else if (cat === 'dairy' || name.includes('milk,') || name.includes('soymilk')) {
    b = { base: 200, min: 100, max: 350, step: 25, role: 'milk' };
  } else if (name.includes('yogurt')) {
    b = { base: 150, min: 75, max: 250, step: 25, role: 'yogurt' };
  } else if (tags.includes('legume')) {
    b = { base: 140, min: 60, max: 260, step: 20, role: 'legume' };
  } else if (name.includes('cottage') || name.includes('tofu') || name.includes('edamame')) {
    b = { base: 120, min: 60, max: 220, step: 20, role: 'plant_dairy_protein' };
  } else if (cat === 'protein') {
    b = { base: 100, min: 50, max: 180, step: 10, role: 'animal_protein' };
  } else if (cat === 'vegetable') {
    b = { base: 120, min: 60, max: 240, step: 20, role: 'vegetable' };
  } else {
    b = { base: 120, min: 60, max: 220, step: 20, role: 'fruit' };
  }

  return {
    ...b,
    maxDaily: MAX_DAILY_GRAMS_BY_ROLE[b.role] || 300,
  };
}

function computeScaledFoodPortion(food, grams, prepState = null) {
  const g = Math.max(0, Math.round(Number(grams) || 0));
  const scale = g / 100;
  const opt = (v, r = 1) => {
    if (v === null || v === undefined) return null;
    return r === 0 ? Math.round(Number(v) * scale) : Math.round(Number(v) * scale * 10) / 10;
  };
  return {
    food_id: String(food.food_id),
    fdc_id: food.fdc_id ? String(food.fdc_id) : undefined,
    name: food.name,
    category: food.category || '',
    prep_state: prepState || inferPrepState(food),
    grams: g,
    calories: Math.round(Number(food.calories || 0) * scale),
    protein_g: round1(Number(food.protein_g || 0) * scale),
    carbs_g: round1(Number(food.carbs_g || 0) * scale),
    fat_g: round1(Number(food.fat_g || 0) * scale),
    saturated_fat_g: opt(food.saturated_fat_g),
    fiber_g: round1(Number(food.fiber_g || 0) * scale),
    sugar_g: round1(Number(food.sugar_g || 0) * scale),
    added_sugar_g: opt(food.added_sugar_g),
    sodium_mg: Math.round(Number(food.sodium_mg || 0) * scale),
    potassium_mg: opt(food.potassium_mg, 0),
    cholesterol_mg: opt(food.cholesterol_mg, 0),
  };
}

function computeMealTotalsFromPortions(portions = []) {
  if (!portions.length) {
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
  let unkAddSug = false;
  let unkSat = false;
  let unkK = false;
  let unkChol = false;
  let cal = 0, pro = 0, carb = 0, fat = 0, sat = 0, fib = 0, sug = 0, addSug = 0, na = 0, k = 0, chol = 0;

  for (const p of portions) {
    if (p.grams <= 0) continue;
    cal += Number(p.calories || 0);
    pro += Number(p.protein_g || 0);
    carb += Number(p.carbs_g || 0);
    fat += Number(p.fat_g || 0);
    fib += Number(p.fiber_g || 0);
    sug += Number(p.sugar_g || 0);
    na += Number(p.sodium_mg || 0);
    if (p.added_sugar_g === null || p.added_sugar_g === undefined) unkAddSug = true;
    else addSug += Number(p.added_sugar_g);
    if (p.saturated_fat_g === null || p.saturated_fat_g === undefined) unkSat = true;
    else sat += Number(p.saturated_fat_g);
    if (p.potassium_mg === null || p.potassium_mg === undefined) unkK = true;
    else k += Number(p.potassium_mg);
    if (p.cholesterol_mg === null || p.cholesterol_mg === undefined) unkChol = true;
    else chol += Number(p.cholesterol_mg);
  }

  return {
    total_calories: Math.round(cal),
    total_protein: round1(pro),
    total_carbs: round1(carb),
    total_fat: round1(fat),
    total_saturated_fat: unkSat ? null : round1(sat),
    total_fiber: round1(fib),
    total_sugar: round1(sug),
    total_added_sugar: unkAddSug ? null : round1(addSug),
    total_sodium: Math.round(na),
    total_potassium: unkK ? null : Math.round(k),
    total_cholesterol: unkChol ? null : Math.round(chol),
  };
}

function computeDayTotals(dayMeals = []) {
  let calories = 0, protein_g = 0, carbs_g = 0, fat_g = 0, saturated_fat_g = 0;
  let fiber_g = 0, sugar_g = 0, sodium_mg = 0, potassium_mg = 0, cholesterol_mg = 0;
  let added_sugar_unknown = false;
  const nullNutrients = new Set();

  for (const m of dayMeals) {
    const portions = m.food_portions || [];
    for (const p of portions) {
      if ((p.grams || 0) <= 0) continue;
      calories += Number(p.calories || 0);
      protein_g += Number(p.protein_g || 0);
      carbs_g += Number(p.carbs_g || 0);
      fat_g += Number(p.fat_g || 0);
      fiber_g += Number(p.fiber_g || 0);
      sugar_g += Number(p.sugar_g || 0);
      sodium_mg += Number(p.sodium_mg || 0);
      if (p.added_sugar_g == null) { added_sugar_unknown = true; nullNutrients.add('added_sugar_g'); }
      if (p.saturated_fat_g == null) nullNutrients.add('saturated_fat_g');
      else saturated_fat_g += Number(p.saturated_fat_g);
      if (p.potassium_mg == null) nullNutrients.add('potassium_mg');
      else potassium_mg += Number(p.potassium_mg);
      if (p.cholesterol_mg == null) nullNutrients.add('cholesterol_mg');
      else cholesterol_mg += Number(p.cholesterol_mg);
    }
  }

  return {
    calories: Math.round(calories),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
    saturated_fat_g: round1(saturated_fat_g),
    fiber_g: round1(fiber_g),
    sugar_g: round1(sugar_g),
    sodium_mg: Math.round(sodium_mg),
    potassium_mg: Math.round(potassium_mg),
    cholesterol_mg: Math.round(cholesterol_mg),
    added_sugar_g: added_sugar_unknown ? null : 0,
    added_sugar_status: added_sugar_unknown ? 'unknown' : 'known',
    null_nutrients: [...nullNutrients],
  };
}

function getFiberUpperCap(constraints = {}) {
  const cal = Number(constraints.calories_target || 2000);
  return Math.max(REALISM_CAPS.fiber_max_g, Math.round((cal / 1000) * REALISM_CAPS.fiber_g_per_1000_kcal_max));
}

function getProteinUpperCap(constraints = {}, profile = null) {
  const w = Number(profile?.weight_kg || 0);
  if (w > 0) return Math.round(w * REALISM_CAPS.protein_g_per_kg_max);
  if (constraints.protein_min_g != null) {
    // protein_min_g is 0.8 g/kg; so 2.0 g/kg = protein_min_g * 2.5
    return Math.round(Number(constraints.protein_min_g) * 2.5);
  }
  return REALISM_CAPS.protein_fallback_max_g;
}

/**
 * Checks per-day realism invariants:
 * - max grams per food per day
 * - max repetitions of a food per day
 * - upper sanity bounds for fiber, protein (2.0g/kg), potassium (6000mg)
 */
function checkDailyRealism(dayNumber, dayMeals = [], totals, foodsById = new Map(), constraints = {}, profile = null) {
  const violations = [];
  const gramsByFood = new Map();
  const countByFood = new Map();

  for (const m of dayMeals) {
    const seenInMeal = new Set();
    for (const p of m.food_portions || []) {
      if ((p.grams || 0) <= 0) continue;
      const fid = String(p.food_id);
      gramsByFood.set(fid, (gramsByFood.get(fid) || 0) + Number(p.grams));
      if (!seenInMeal.has(fid)) {
        seenInMeal.add(fid);
        countByFood.set(fid, (countByFood.get(fid) || 0) + 1);
      }
    }
  }

  for (const [fid, totalG] of gramsByFood.entries()) {
    const food = foodsById.get(fid);
    if (!food) continue;
    const bounds = portionBoundsForFood(food);
    if (totalG > bounds.maxDaily) {
      violations.push(`Day ${dayNumber}: ${food.name} (${totalG}g) exceeds daily realism cap (${bounds.maxDaily}g)`);
    }
  }

  for (const [fid, cnt] of countByFood.entries()) {
    const food = foodsById.get(fid);
    if (!food) continue;
    const bounds = portionBoundsForFood(food);
    const maxRep = bounds.role === 'oil' ? REALISM_CAPS.max_oil_repeats_per_day : REALISM_CAPS.max_food_repeats_per_day;
    if (cnt > maxRep) {
      violations.push(`Day ${dayNumber}: ${food.name} repeated ${cnt}x (max ${maxRep}x/day)`);
    }
  }

  const fibCap = getFiberUpperCap(constraints);
  if (totals.fiber_g > fibCap) {
    violations.push(`Day ${dayNumber}: fiber (${totals.fiber_g}g) exceeds realism upper bound (${fibCap}g)`);
  }
  const protCap = getProteinUpperCap(constraints, profile);
  if (totals.protein_g > protCap) {
    violations.push(`Day ${dayNumber}: protein (${totals.protein_g}g) exceeds realism upper bound (${protCap}g)`);
  }
  if (totals.potassium_mg > REALISM_CAPS.potassium_sanity_max_mg) {
    violations.push(`Day ${dayNumber}: potassium (${totals.potassium_mg}mg) exceeds realism upper bound (${REALISM_CAPS.potassium_sanity_max_mg}mg)`);
  }

  return violations;
}

/**
 * 3-tier classification:
 *   1. safety_violations (test fails): diet, allergens, missing slots, calorie floor, sodium > 2300
 *   2. requirement_failures (day isn't normal): calories ±10%, sat fat, total fat, cholesterol, realism
 *   3. goal_progress (informational): sodium <= 1500, potassium 3500-5000, fiber >= target
 */
function classifyDayCompliance(dayNumber, totals, dayMeals = [], foodsById = new Map(), constraints = {}, profile = null) {
  const safety_violations = [];
  const requirement_failures = [];
  const goal_gaps = [];

  const floor = Number(constraints.calories_floor || 1200);
  if (totals.calories < floor) {
    safety_violations.push(`Day ${dayNumber}: calories (${totals.calories} kcal) below clinical floor (${floor} kcal)`);
  }
  if (totals.sodium_mg > 2300) {
    safety_violations.push(`Day ${dayNumber}: sodium (${totals.sodium_mg} mg) exceeds 2,300 mg safety limit`);
  }

  // Plan requirements (day isn't shown as normal)
  if (constraints.calories_min != null && totals.calories < Number(constraints.calories_min)) {
    requirement_failures.push(
      `Day ${dayNumber}: calories (${totals.calories} kcal) below -10% target (${constraints.calories_min} kcal)`
    );
  }
  if (constraints.calories_max != null && totals.calories > Number(constraints.calories_max)) {
    requirement_failures.push(
      `Day ${dayNumber}: calories (${totals.calories} kcal) above +10% target (${constraints.calories_max} kcal)`
    );
  }
  if (constraints.fat_max_g != null && totals.fat_g > Number(constraints.fat_max_g)) {
    requirement_failures.push(
      `Day ${dayNumber}: total fat (${totals.fat_g} g) exceeds ${constraints.fat_max_g} g limit`
    );
  }
  if (constraints.saturated_fat_max_g != null && totals.saturated_fat_g > Number(constraints.saturated_fat_max_g)) {
    requirement_failures.push(
      `Day ${dayNumber}: saturated fat (${totals.saturated_fat_g} g) exceeds ${constraints.saturated_fat_max_g} g limit`
    );
  }
  if (constraints.cholesterol_max_mg != null && totals.cholesterol_mg > Number(constraints.cholesterol_max_mg)) {
    requirement_failures.push(
      `Day ${dayNumber}: cholesterol (${totals.cholesterol_mg} mg) exceeds ${constraints.cholesterol_max_mg} mg limit`
    );
  }

  const realism_violations = checkDailyRealism(dayNumber, dayMeals, totals, foodsById, constraints, profile);
  requirement_failures.push(...realism_violations);

  // Goals (show progress, do not fail plan)
  if (constraints.sodium_ideal_max_mg != null && totals.sodium_mg > Number(constraints.sodium_ideal_max_mg)) {
    goal_gaps.push(`Day ${dayNumber}: sodium (${totals.sodium_mg} mg) above ideal ${constraints.sodium_ideal_max_mg} mg goal`);
  }
  if (constraints.potassium_min_mg != null && totals.potassium_mg < Number(constraints.potassium_min_mg)) {
    goal_gaps.push(`Day ${dayNumber}: potassium (${totals.potassium_mg} mg) below ${constraints.potassium_min_mg} mg goal`);
  }
  if (constraints.potassium_max_mg != null && totals.potassium_mg > Number(constraints.potassium_max_mg)) {
    goal_gaps.push(`Day ${dayNumber}: potassium (${totals.potassium_mg} mg) above ${constraints.potassium_max_mg} mg goal`);
  }
  if (constraints.fiber_min_g != null && totals.fiber_g < Number(constraints.fiber_min_g)) {
    goal_gaps.push(`Day ${dayNumber}: fiber (${totals.fiber_g} g) below ${constraints.fiber_min_g} g goal`);
  }

  const isNormalValid = safety_violations.length === 0 && requirement_failures.length === 0;
  return {
    status: isNormalValid ? 'valid' : 'needs_attention',
    safety_violations,
    requirement_failures,
    realism_violations,
    goal_gaps,
  };
}

function slotCalorieShares(mealTypes = []) {
  const raw = mealTypes.map((mt) => {
    const t = String(mt || '');
    if (t === 'breakfast') return 0.25;
    if (t === 'lunch') return 0.32;
    if (t === 'dinner') return 0.28;
    if (t.includes('snack')) return 0.11;
    return 0.2;
  });
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((w) => w / sum);
}

function findFoodMatch(foods, prefix) {
  const low = prefix.toLowerCase();
  return foods.find(f => String(f.name || '').toLowerCase().startsWith(low)) || null;
}

/**
 * Calorie-dense & potassium-smart extra dishes built strictly from seeded USDA foods
 * with explicit prep_state ('raw' | 'cooked' | 'dry') and recipes.
 */
function buildExtraSnackCandidates({ allFoods, dietStyle, cuisine }) {
  const allowed = allFoods.filter(f => (DIET_RANK[f.diet_style] ?? 1) <= (DIET_RANK[dietStyle] ?? 1));
  const f = (p) => findFoodMatch(allowed, p);
  const isIndian = String(Array.isArray(cuisine) ? cuisine[0] : cuisine || '').toLowerCase().includes('indian');

  const specs = isIndian
    ? [
        {
          name: 'Whole-Wheat Roti & Mustard-Oil Jeera Rice Bowl',
          meal_type: 'evening_snack',
          items: [
            ['Wheat flour, whole-grain', 'dry'],
            ['Rice, brown, long-grain, cooked', 'cooked'],
            ['Oil, mustard', 'raw'],
          ],
        },
        {
          name: 'Sorghum Bhakri & Canola Oil Side',
          meal_type: 'post_dinner_snack',
          items: [
            ['Sorghum flour, whole-grain', 'dry'],
            ['Millet, cooked', 'cooked'],
            ['Oil, canola', 'raw'],
          ],
        },
        {
          name: 'Guava, Dried Apricots & Pistachios Snack',
          meal_type: 'mid_morning_snack',
          items: [
            ['Guavas, common, raw', 'raw'],
            ['Apricots, dried', 'dry'],
            ['Nuts, pistachio nuts', 'raw'],
          ],
        },
        {
          name: 'Whole-Grain Makki Roti & Peanuts Snack',
          meal_type: 'evening_snack',
          items: [
            ['Cornmeal, whole-grain, yellow', 'dry'],
            ['Peanuts, all types, dry-roasted', 'raw'],
            ['Oil, peanut, salad or cooking', 'raw'],
          ],
        },
      ]
    : [
        {
          name: 'Whole-Wheat Pasta & Olive Oil Side',
          meal_type: 'evening_snack',
          items: [
            ['Pasta, whole-wheat, cooked', 'cooked'],
            ['Bulgur, cooked', 'cooked'],
            ['Oil, olive, salad or cooking', 'raw'],
          ],
        },
        {
          name: 'Whole-Wheat Pita & Avocado Plate',
          meal_type: 'post_dinner_snack',
          items: [
            ['Bread, pita, whole-wheat', 'raw'],
            ['Avocados, raw', 'raw'],
          ],
        },
        {
          name: 'Oats, Barley & Olive Oil Bowl',
          meal_type: 'mid_morning_snack',
          items: [
            ['Cereals, oats, regular and quick, not fortified, dry', 'dry'],
            ['Barley, pearled, cooked', 'cooked'],
            ['Oil, olive, salad or cooking', 'raw'],
          ],
        },
        {
          name: 'Dried Apricots, Prunes & Pistachios Snack',
          meal_type: 'evening_snack',
          items: [
            ['Apricots, dried', 'dry'],
            ['Plums, dried (prunes)', 'dry'],
            ['Nuts, pistachio nuts', 'raw'],
          ],
        },
      ];

  const results = [];
  for (const spec of specs) {
    const resolved = [];
    for (const [prefix, state] of spec.items) {
      const food = f(prefix);
      if (food) resolved.push({ food, prep_state: state });
    }
    if (resolved.length === 0) continue;
    results.push({
      name: spec.name,
      meal_type: spec.meal_type,
      cuisine: isIndian ? 'indian' : 'global',
      diet_style: dietStyle,
      resolved,
    });
  }
  return results;
}

function updateMealFromPortions(entry) {
  const activePortions = entry.portions
    .map(p => computeScaledFoodPortion(p.food, p.grams, p.prep_state))
    .filter(p => p.grams > 0);
  const totals = computeMealTotalsFromPortions(activePortions);
  const baseCalories = entry.portions.reduce(
    (s, p) => s + Number(p.food.calories || 0) * (p.bounds.base / 100),
    0
  );
  entry.meal = {
    ...entry.meal,
    item_names: activePortions.map(p => `${p.name} (${p.grams}g ${p.prep_state})`),
    food_ids: activePortions.map(p => p.food_id).join(','),
    food_portions: activePortions,
    portion_scale: baseCalories > 0 ? Math.round((totals.total_calories / baseCalories) * 100) / 100 : 1,
    ...totals,
  };
}

/**
 * Scales a day's meal list to the user's calorie target within per-meal AND per-day
 * realism caps, trims any upper-cap/sanity violations, boosts calories/K+/fiber,
 * and appends up to 2 extra calorie-dense or nutrient-dense dishes if needed.
 */
function scaleDayToConstraints({
  dayNumber,
  meals,
  allFoods = [],
  foodsById = new Map(),
  dietStyle = 'veg',
  cuisine = 'indian',
  constraints = {},
  profile = null,
}) {
  const entries = [];
  for (const meal of meals) {
    const existingPortions = Array.isArray(meal.food_portions) && meal.food_portions.length > 0
      ? meal.food_portions
      : null;

    let portions = [];
    if (existingPortions) {
      portions = existingPortions
        .map(ep => {
          const food = foodsById.get(String(ep.food_id));
          if (!food) return null;
          const bounds = portionBoundsForFood(food);
          return { food, bounds, grams: bounds.base, prep_state: ep.prep_state || inferPrepState(food) };
        })
        .filter(Boolean);
    } else {
      const ids = String(meal.food_ids || '').split(',').map(s => s.trim()).filter(Boolean);
      const items = ids.map(id => foodsById.get(id)).filter(Boolean);
      portions = items.map(food => {
        const bounds = portionBoundsForFood(food);
        return { food, bounds, grams: bounds.base, prep_state: inferPrepState(food) };
      });
    }
    if (!portions.length) continue;
    entries.push({ meal, portions, is_extra_slot: false });
  }

  // Enforce per-day repeat limits across slots before scaling
  const foodCount = new Map();
  for (const entry of entries) {
    for (const p of entry.portions) {
      const fid = String(p.food.food_id);
      const maxRep = p.bounds.role === 'oil' ? REALISM_CAPS.max_oil_repeats_per_day : REALISM_CAPS.max_food_repeats_per_day;
      const cur = foodCount.get(fid) || 0;
      const activeCount = entry.portions.filter(x => x.grams > 0).length;
      if (cur >= maxRep && activeCount > 1) {
        p.grams = 0;
      } else {
        foodCount.set(fid, cur + 1);
      }
    }
  }

  // ── 1. Initial proportional scale per meal toward its daily calorie share ───
  const shares = slotCalorieShares(entries.map(e => e.meal.meal_type));
  const dailyTarget = Number(constraints.calories_target || 2000);
  entries.forEach((entry, idx) => {
    const mealTargetCal = dailyTarget * shares[idx];
    const baseCal = entry.portions.reduce(
      (s, p) => (p.grams > 0 ? s + Number(p.food.calories || 0) * (p.bounds.base / 100) : s),
      0
    );
    if (baseCal > 0) {
      const ratio = mealTargetCal / baseCal;
      for (const p of entry.portions) {
        if (p.grams === 0) continue;
        const raw = roundToStep(p.bounds.base * ratio, p.bounds.step);
        p.grams = Math.min(p.bounds.max, Math.max(p.bounds.min, raw));
      }
    }
    updateMealFromPortions(entry);
  });

  const getTotals = () => computeDayTotals(entries.map(e => e.meal));
  const getDailyGramsMap = () => {
    const m = new Map();
    for (const e of entries) {
      for (const p of e.portions) {
        const fid = String(p.food.food_id);
        m.set(fid, (m.get(fid) || 0) + p.grams);
      }
    }
    return m;
  };
  const protCap = getProteinUpperCap(constraints, profile);
  const fibCap = getFiberUpperCap(constraints);
  const kSanityCap = REALISM_CAPS.potassium_sanity_max_mg;

  // Enforce daily per-food gram caps immediately after initial scaling
  for (let pass = 0; pass < 3; pass++) {
    const dm = getDailyGramsMap();
    for (const [fid, totalG] of dm.entries()) {
      const food = foodsById.get(fid);
      if (!food) continue;
      const bounds = portionBoundsForFood(food);
      if (totalG <= bounds.maxDaily) continue;
      let excess = totalG - bounds.maxDaily;
      for (const entry of entries) {
        for (const p of entry.portions) {
          if (String(p.food.food_id) !== fid || excess <= 0) continue;
          const reducible = Math.max(0, p.grams - p.bounds.min);
          const cut = Math.min(reducible, roundToStep(excess, p.bounds.step));
          if (cut > 0) {
            p.grams -= cut;
            excess -= cut;
            updateMealFromPortions(entry);
          }
        }
      }
    }
  }

  // ── 2. Trim pass for upper limits & realism upper sanity bounds ─────────────
  function trimNutrient(checkFn, metricFn) {
    for (let iter = 0; iter < 300; iter++) {
      const totals = getTotals();
      if (!checkFn(totals)) break;
      let best = null;
      let bestScore = 0;
      for (const entry of entries) {
        for (const p of entry.portions) {
          const nextG = p.grams - p.bounds.step;
          if (nextG < p.bounds.min) continue;
          const score = metricFn(p.food) * (p.bounds.step / 100);
          if (score > bestScore) {
            bestScore = score;
            best = { entry, p, nextG };
          }
        }
      }
      if (!best) break;
      best.p.grams = best.nextG;
      updateMealFromPortions(best.entry);
    }
  }

  if (constraints.cholesterol_max_mg != null) {
    trimNutrient(t => t.cholesterol_mg > Number(constraints.cholesterol_max_mg), f => Number(f.cholesterol_mg || 0));
  }
  if (constraints.sodium_max_mg != null) {
    trimNutrient(t => t.sodium_mg > Number(constraints.sodium_max_mg), f => Number(f.sodium_mg || 0));
  }
  if (constraints.saturated_fat_max_g != null) {
    trimNutrient(t => t.saturated_fat_g > Number(constraints.saturated_fat_max_g), f => Number(f.saturated_fat_g || 0));
  }
  if (constraints.fat_max_g != null) {
    trimNutrient(t => t.fat_g > Number(constraints.fat_max_g), f => Number(f.fat_g || 0));
  }
  trimNutrient(t => t.fiber_g > fibCap, f => Number(f.fiber_g || 0) / Math.max(10, Number(f.calories || 10)));
  trimNutrient(t => t.protein_g > protCap, f => Number(f.protein_g || 0) / Math.max(10, Number(f.calories || 10)));
  trimNutrient(t => t.potassium_mg > kSanityCap, f => Number(f.potassium_mg || 0) / Math.max(10, Number(f.calories || 10)));
  if (constraints.calories_max != null) {
    trimNutrient(t => t.calories > Number(constraints.calories_max), f => Number(f.calories || 0));
  }

  function canAddDelta(totals, dailyMap, food, delta, allowOverTarget = false) {
    const fid = String(food.food_id);
    const bounds = portionBoundsForFood(food);
    if ((dailyMap.get(fid) || 0) + delta.grams > bounds.maxDaily) return false;

    const nextCal = totals.calories + Number(delta.calories || 0);
    if (constraints.calories_max != null && nextCal > Number(constraints.calories_max)) return false;
    if (!allowOverTarget && constraints.calories_target != null && nextCal > Number(constraints.calories_target) * 1.07) return false;
    if (constraints.sodium_max_mg != null && totals.sodium_mg + Number(delta.sodium_mg || 0) > Number(constraints.sodium_max_mg)) return false;
    if (constraints.fat_max_g != null && totals.fat_g + Number(delta.fat_g || 0) > Number(constraints.fat_max_g)) return false;
    if (constraints.saturated_fat_max_g != null && totals.saturated_fat_g + Number(delta.saturated_fat_g || 0) > Number(constraints.saturated_fat_max_g)) return false;
    if (constraints.cholesterol_max_mg != null && totals.cholesterol_mg + Number(delta.cholesterol_mg || 0) > Number(constraints.cholesterol_max_mg)) return false;
    if (totals.fiber_g + Number(delta.fiber_g || 0) > fibCap) return false;
    if (totals.protein_g + Number(delta.protein_g || 0) > protCap) return false;
    if (totals.potassium_mg + Number(delta.potassium_mg || 0) > kSanityCap) return false;
    return true;
  }

  // ── 3. Boost pass (calories -> potassium goal -> fiber goal) ─────────────────
  function boostNutrient(checkFn, scoreFn, allowOverTarget = false) {
    for (let iter = 0; iter < 200; iter++) {
      const totals = getTotals();
      if (!checkFn(totals)) break;
      const dailyMap = getDailyGramsMap();
      let best = null;
      let bestScore = -Infinity;
      for (const entry of entries) {
        for (const p of entry.portions) {
          const nextG = p.grams + p.bounds.step;
          if (nextG > p.bounds.max) continue;
          const delta = computeScaledFoodPortion(p.food, p.bounds.step, p.prep_state);
          if (!canAddDelta(totals, dailyMap, p.food, delta, allowOverTarget)) continue;
          const score = scoreFn(p.food, delta, totals);
          if (score > bestScore) {
            bestScore = score;
            best = { entry, p, nextG };
          }
        }
      }
      if (!best || bestScore <= 0) break;
      best.p.grams = best.nextG;
      updateMealFromPortions(best.entry);
    }
  }

  const calGoal = Math.max(
    Number(constraints.calories_min || 0),
    constraints.calories_target != null ? Number(constraints.calories_target) * 0.98 : 0
  );
  boostNutrient(
    t => t.calories < calGoal,
    (f, d, t) => {
      if (d.calories <= 0) return -1;
      const kGoalBonus = constraints.potassium_min_mg != null && t.potassium_mg < Number(constraints.potassium_min_mg)
        ? (Number(d.potassium_mg || 0) / 100) * 0.4
        : 0;
      // Softly steer away from high-K foods once K approaches 5,000 mg goal on HTN, without blocking calories
      const kGoalPenalty = constraints.potassium_max_mg != null && t.potassium_mg > 4200
        ? (Number(d.potassium_mg || 0) / 100) * 1.5
        : 0;
      const fatPenalty = constraints.fat_max_g != null
        ? (Number(d.fat_g || 0) / Math.max(1, Number(constraints.fat_max_g) - t.fat_g)) * 8
        : 0;
      return d.calories + kGoalBonus - fatPenalty - kGoalPenalty;
    },
    false
  );

  if (constraints.potassium_min_mg != null) {
    boostNutrient(
      t => t.potassium_mg < Number(constraints.potassium_min_mg),
      (f, d) => (Number(d.potassium_mg || 0) > 0 ? Number(d.potassium_mg) / Math.max(10, Number(d.calories || 10)) : -1),
      true
    );
  }
  if (constraints.fiber_min_g != null) {
    boostNutrient(
      t => t.fiber_g < Number(constraints.fiber_min_g),
      (f, d) => (Number(d.fiber_g || 0) > 0 ? (Number(d.fiber_g) * 10) / Math.max(10, Number(d.calories || 10)) : -1),
      true
    );
  }

  // ── 4. Add up to 2 extra realistic calorie-dense or nutrient-dense dishes ───
  const MAX_EXTRAS = 2;
  let addedExtraCount = 0;
  const existingNames = new Set(entries.map(e => e.meal.name));
  const extraPool = buildExtraSnackCandidates({ allFoods, dietStyle, cuisine });

  while (addedExtraCount < MAX_EXTRAS) {
    const totals = getTotals();
    const needCal = constraints.calories_min != null && totals.calories < Number(constraints.calories_min);
    const needK = constraints.potassium_min_mg != null && totals.potassium_mg < Number(constraints.potassium_min_mg);
    const needFib = constraints.fiber_min_g != null && totals.fiber_g < Number(constraints.fiber_min_g);
    if (!needCal && !needK && !needFib) break;

    const dailyMap = getDailyGramsMap();
    const dailyCounts = new Map();
    for (const e of entries) {
      const seen = new Set();
      for (const p of e.portions) {
        const fid = String(p.food.food_id);
        if (!seen.has(fid)) {
          seen.add(fid);
          dailyCounts.set(fid, (dailyCounts.get(fid) || 0) + 1);
        }
      }
    }

    let bestExtra = null;
    let bestScore = 0;

    for (const cand of extraPool) {
      if (existingNames.has(cand.name)) continue;
      const candPortions = [];
      let repeatBlocked = false;
      for (const { food, prep_state } of cand.resolved) {
        const bounds = portionBoundsForFood(food);
        const fid = String(food.food_id);
        const maxRep = bounds.role === 'oil' ? REALISM_CAPS.max_oil_repeats_per_day : REALISM_CAPS.max_food_repeats_per_day;
        if ((dailyCounts.get(fid) || 0) >= maxRep) {
          repeatBlocked = true;
          break;
        }
        const roomG = Math.max(0, bounds.maxDaily - (dailyMap.get(fid) || 0));
        if (roomG < bounds.min) {
          repeatBlocked = true;
          break;
        }
        const g = Math.min(roomG, needCal ? bounds.max : bounds.base);
        candPortions.push({ food, bounds, grams: Math.max(bounds.min, g), prep_state });
      }
      if (repeatBlocked || candPortions.length === 0) continue;

      const snap = candPortions.map(p => computeScaledFoodPortion(p.food, p.grams, p.prep_state));
      const snapTotals = computeMealTotalsFromPortions(snap);
      const nextCal = totals.calories + snapTotals.total_calories;
      if (constraints.calories_max != null && nextCal > Number(constraints.calories_max)) continue;
      if (constraints.sodium_max_mg != null && totals.sodium_mg + snapTotals.total_sodium > Number(constraints.sodium_max_mg)) continue;
      if (constraints.fat_max_g != null && totals.fat_g + snapTotals.total_fat > Number(constraints.fat_max_g)) continue;
      if (constraints.saturated_fat_max_g != null && totals.saturated_fat_g + (snapTotals.total_saturated_fat || 0) > Number(constraints.saturated_fat_max_g)) continue;
      if (constraints.cholesterol_max_mg != null && totals.cholesterol_mg + (snapTotals.total_cholesterol || 0) > Number(constraints.cholesterol_max_mg)) continue;
      if (totals.fiber_g + snapTotals.total_fiber > fibCap) continue;
      if (totals.protein_g + snapTotals.total_protein > protCap) continue;
      if (totals.potassium_mg + (snapTotals.total_potassium || 0) > kSanityCap) continue;

      let score = 0;
      if (needCal) score += snapTotals.total_calories / 40;
      if (needK) score += (snapTotals.total_potassium || 0) / 100;
      if (needFib) score += snapTotals.total_fiber * 1.5;

      if (score > bestScore) {
        bestScore = score;
        bestExtra = { cand, candPortions };
      }
    }

    if (!bestExtra) break;

    const newEntry = {
      meal: {
        name: bestExtra.cand.name,
        meal_type: bestExtra.cand.meal_type,
        diet_style: dietStyle,
        cuisine: bestExtra.cand.cuisine,
        insight: 'Added automatically to meet your daily calorie or nutrient targets within realism caps.',
      },
      portions: bestExtra.candPortions,
      is_extra_slot: true,
    };
    updateMealFromPortions(newEntry);
    entries.push(newEntry);
    existingNames.add(bestExtra.cand.name);
    addedExtraCount++;

    boostNutrient(t => t.calories < calGoal, (f, d) => Number(d.calories || 0), false);
  }

  for (const entry of entries) {
    updateMealFromPortions(entry);
  }
  const totals = getTotals();
  const finalMeals = entries.map(e => ({ ...e.meal, is_extra_slot: e.is_extra_slot }));
  const compliance = classifyDayCompliance(dayNumber, totals, finalMeals, foodsById, constraints, profile);

  return {
    day_number: dayNumber,
    meals: finalMeals,
    totals,
    added_extra_count: addedExtraCount,
    compliance,
    added_sugar_status: totals.added_sugar_status,
  };
}

module.exports = {
  REALISM_CAPS,
  MAX_DAILY_GRAMS_BY_ROLE,
  portionBoundsForFood,
  computeScaledFoodPortion,
  computeMealTotalsFromPortions,
  computeDayTotals,
  checkDailyRealism,
  classifyDayCompliance,
  slotCalorieShares,
  scaleDayToConstraints,
};
