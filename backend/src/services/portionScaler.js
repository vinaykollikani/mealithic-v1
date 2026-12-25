'use strict';

// portionScaler.js
// Scales per-food portions in grams within realistic min/max bounds to match the
// user's daily calorie target while respecting clinical guideline caps.
// Adds extra snack/side dishes from seeded foods when portions alone cannot hit
// calorie, potassium, or fiber targets. Never loosens any guideline limit and
// preserves NULL for unknown nutrients (especially added_sugar_g).

const DIET_RANK = { vegan: 0, veg: 1, 'non-veg': 2 };

function round1(v) {
  return Math.round(v * 10) / 10;
}

function roundToStep(val, step) {
  return Math.round(val / step) * step;
}

/**
 * Sensible realistic gram bounds per meal for a per-100g USDA food row.
 * Returns { base, min, max, step, role }.
 */
function portionBoundsForFood(food) {
  const tags = Array.isArray(food?.food_tags)
    ? food.food_tags.map(t => String(t).toLowerCase())
    : [];
  if (!tags.includes('per_100g')) {
    return { base: 100, min: 50, max: 200, step: 10, role: 'custom' };
  }

  const name = String(food.name || '').toLowerCase();
  const cat = String(food.category || '').toLowerCase();

  // Cooking oils (1 tsp ≈ 5g, 1 tbsp ≈ 14g)
  if (cat === 'oil' || name.startsWith('oil,')) {
    return { base: 8, min: 0, max: 20, step: 2, role: 'oil' };
  }
  // Brans (dense fiber & potassium boosters stirred into oats/yogurt/roti)
  if (cat === 'bran' || name.includes('wheat bran') || name.includes('oat bran')) {
    return { base: 15, min: 5, max: 30, step: 5, role: 'bran' };
  }
  // Seeds
  if (name.includes('chia') || name.includes('flaxseed') || name.includes('sunflower') || name.includes('sesame') || name.includes('pumpkin seed')) {
    return { base: 15, min: 5, max: 35, step: 5, role: 'seed' };
  }
  // Nuts & peanuts
  if (name.includes('almonds') || name.includes('walnuts') || name.includes('pistachio') || name.includes('peanuts')) {
    return { base: 25, min: 10, max: 50, step: 5, role: 'nut' };
  }
  // Dried fruits (dense K+ & calories)
  if (tags.includes('dried_fruit') || name.includes('apricots, dried') || name.includes('dates,') || name.includes('figs, dried') || name.includes('prunes')) {
    return { base: 30, min: 10, max: 65, step: 5, role: 'dried_fruit' };
  }
  // Tomato paste (concentrated K+, no salt)
  if (name.includes('tomato') && name.includes('paste')) {
    return { base: 25, min: 10, max: 50, step: 5, role: 'condiment' };
  }
  // Fresh herbs
  if (tags.includes('herb') || name.includes('coriander')) {
    return { base: 15, min: 5, max: 30, step: 5, role: 'herb' };
  }
  // Avocado
  if (name.includes('avocado')) {
    return { base: 60, min: 30, max: 120, step: 10, role: 'fat_fruit' };
  }
  // Whole-grain dry flours (atta, besan, jowar, makki — dry weight for roti/chilla/bhakri)
  if (cat === 'flour' || name.includes('flour') || name.includes('cornmeal')) {
    return { base: 60, min: 30, max: 150, step: 10, role: 'flour' };
  }
  // Dry oats (40g = ~1/2 cup dry, 120g = generous bowl for 3,800 kcal)
  if (cat === 'breakfast' && name.includes('dry')) {
    return { base: 50, min: 30, max: 120, step: 10, role: 'dry_grain' };
  }
  // Bread / pita
  if (name.includes('bread') || name.includes('pita')) {
    return { base: 60, min: 30, max: 120, step: 15, role: 'bread' };
  }
  // Tubers (high K+ whole-food carbs)
  if (name.includes('sweet potato') || name.includes('potatoes,') || name.includes('yam,')) {
    return { base: 160, min: 80, max: 360, step: 20, role: 'tuber' };
  }
  // Cooked grains / pasta staples
  if (cat === 'staple') {
    return { base: 150, min: 80, max: 350, step: 20, role: 'grain' };
  }
  // Egg white vs whole egg
  if (name.includes('egg, white')) {
    return { base: 100, min: 50, max: 200, step: 25, role: 'egg_white' };
  }
  if (name.includes('egg, whole')) {
    return { base: 50, min: 50, max: 100, step: 50, role: 'whole_egg' };
  }
  // Milk / soymilk
  if (cat === 'dairy' || name.includes('milk,') || name.includes('soymilk')) {
    return { base: 200, min: 100, max: 400, step: 25, role: 'milk' };
  }
  // Yogurt
  if (name.includes('yogurt')) {
    return { base: 150, min: 75, max: 300, step: 25, role: 'yogurt' };
  }
  // Legumes / dals / beans (cooked)
  if (tags.includes('legume')) {
    return { base: 140, min: 60, max: 280, step: 20, role: 'legume' };
  }
  // Cottage cheese / tofu
  if (name.includes('cottage') || name.includes('tofu') || name.includes('edamame')) {
    return { base: 120, min: 60, max: 240, step: 20, role: 'plant_dairy_protein' };
  }
  // Meat / poultry / fish
  if (cat === 'protein') {
    return { base: 100, min: 50, max: 180, step: 10, role: 'animal_protein' };
  }
  // Vegetables
  if (cat === 'vegetable') {
    return { base: 120, min: 60, max: 260, step: 20, role: 'vegetable' };
  }
  // Fresh fruits / snacks
  return { base: 120, min: 60, max: 240, step: 20, role: 'fruit' };
}

function computeScaledFoodPortion(food, grams) {
  const g = Math.max(0, Math.round(Number(grams) || 0));
  const scale = g / 100;
  const opt = (v, r = 1) => {
    if (v === null || v === undefined) return null;
    return r === 0 ? Math.round(Number(v) * scale) : Math.round(Number(v) * scale * 10) / 10;
  };
  return {
    food_id: String(food.food_id),
    name: food.name,
    category: food.category || '',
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

/**
 * Sum daily totals directly from per-food scaled portions.
 * Note: for saturated_fat_g / potassium_mg / cholesterol_mg, sums all KNOWN values
 * while tracking which foods had NULL entries so we never silently invent 0s.
 */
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

function evaluateLimitsForTotals(dayNumber, totals, constraints = {}) {
  const issues = [];
  if (constraints.calories_min != null && totals.calories < Number(constraints.calories_min)) {
    issues.push({
      key: 'calories_min',
      message: `Day ${dayNumber}: calories (${totals.calories} kcal) below minimum (${constraints.calories_min} kcal) even at maximum realistic portions${totals.fat_g >= (constraints.fat_max_g ?? Infinity) - 2 ? ' and fat cap' : ''}`,
    });
  }
  if (constraints.calories_max != null && totals.calories > Number(constraints.calories_max)) {
    issues.push({
      key: 'calories_max',
      message: `Day ${dayNumber}: calories (${totals.calories} kcal) above maximum (${constraints.calories_max} kcal)`,
    });
  }
  if (constraints.sodium_max_mg != null && totals.sodium_mg > Number(constraints.sodium_max_mg)) {
    issues.push({
      key: 'sodium_max_mg',
      message: `Day ${dayNumber}: sodium (${totals.sodium_mg} mg) exceeds ${constraints.sodium_max_mg} mg limit`,
    });
  }
  if (constraints.sodium_ideal_max_mg != null && totals.sodium_mg > Number(constraints.sodium_ideal_max_mg)) {
    issues.push({
      key: 'sodium_ideal_max_mg',
      message: `Day ${dayNumber}: sodium (${totals.sodium_mg} mg) exceeds ideal ${constraints.sodium_ideal_max_mg} mg goal`,
    });
  }
  if (constraints.potassium_min_mg != null && totals.potassium_mg < Number(constraints.potassium_min_mg)) {
    issues.push({
      key: 'potassium_min_mg',
      message: `Day ${dayNumber}: potassium (${totals.potassium_mg} mg) below ${constraints.potassium_min_mg} mg target inside calorie/fat caps`,
    });
  }
  if (constraints.potassium_max_mg != null && totals.potassium_mg > Number(constraints.potassium_max_mg)) {
    issues.push({
      key: 'potassium_max_mg',
      message: `Day ${dayNumber}: potassium (${totals.potassium_mg} mg) exceeds ${constraints.potassium_max_mg} mg limit`,
    });
  }
  if (constraints.fiber_min_g != null && totals.fiber_g < Number(constraints.fiber_min_g)) {
    issues.push({
      key: 'fiber_min_g',
      message: `Day ${dayNumber}: fiber (${totals.fiber_g} g) below ${constraints.fiber_min_g} g target`,
    });
  }
  if (constraints.fat_max_g != null && totals.fat_g > Number(constraints.fat_max_g)) {
    issues.push({
      key: 'fat_max_g',
      message: `Day ${dayNumber}: total fat (${totals.fat_g} g) exceeds ${constraints.fat_max_g} g limit`,
    });
  }
  if (constraints.saturated_fat_max_g != null && totals.saturated_fat_g > Number(constraints.saturated_fat_max_g)) {
    issues.push({
      key: 'saturated_fat_max_g',
      message: `Day ${dayNumber}: saturated fat (${totals.saturated_fat_g} g) exceeds ${constraints.saturated_fat_max_g} g limit`,
    });
  }
  if (constraints.cholesterol_max_mg != null && totals.cholesterol_mg > Number(constraints.cholesterol_max_mg)) {
    issues.push({
      key: 'cholesterol_max_mg',
      message: `Day ${dayNumber}: cholesterol (${totals.cholesterol_mg} mg) exceeds ${constraints.cholesterol_max_mg} mg limit`,
    });
  }
  return issues;
}

function wouldViolateUpperCaps(totals, deltaPortion, constraints, { allowCaloriesOverTarget = false } = {}) {
  const nextCal = totals.calories + Number(deltaPortion.calories || 0);
  const nextNa = totals.sodium_mg + Number(deltaPortion.sodium_mg || 0);
  const nextK = totals.potassium_mg + Number(deltaPortion.potassium_mg || 0);
  const nextFat = totals.fat_g + Number(deltaPortion.fat_g || 0);
  const nextSat = totals.saturated_fat_g + Number(deltaPortion.saturated_fat_g || 0);
  const nextChol = totals.cholesterol_mg + Number(deltaPortion.cholesterol_mg || 0);

  if (constraints.calories_max != null && nextCal > Number(constraints.calories_max)) return true;
  if (!allowCaloriesOverTarget && constraints.calories_target != null && nextCal > Number(constraints.calories_target) * 1.07) {
    return true;
  }
  if (constraints.sodium_max_mg != null && nextNa > Number(constraints.sodium_max_mg)) return true;
  if (constraints.potassium_max_mg != null && nextK > Number(constraints.potassium_max_mg)) return true;
  if (constraints.fat_max_g != null && nextFat > Number(constraints.fat_max_g)) return true;
  if (constraints.saturated_fat_max_g != null && nextSat > Number(constraints.saturated_fat_max_g)) return true;
  if (constraints.cholesterol_max_mg != null && nextChol > Number(constraints.cholesterol_max_mg)) return true;
  return false;
}

function findFoodMatch(foods, prefix) {
  const low = prefix.toLowerCase();
  return foods.find(f => String(f.name || '').toLowerCase().startsWith(low)) || null;
}

/**
 * Curated realistic extra snack/side combos built strictly from seeded USDA foods
 * for closing calorie, potassium, or fiber gaps when base portions hit their bounds.
 */
function buildExtraSnackCandidates({ allFoods, dietStyle, cuisine }) {
  const allowed = allFoods.filter(f => (DIET_RANK[f.diet_style] ?? 1) <= (DIET_RANK[dietStyle] ?? 1));
  const f = (p) => findFoodMatch(allowed, p);
  const isIndian = String(Array.isArray(cuisine) ? cuisine[0] : cuisine || '').toLowerCase().includes('indian');

  const specs = isIndian
    ? [
        { name: 'Whole-Wheat Atta Roti & Toor Dal Bowl', meal_type: 'evening_snack', prefixes: ['Wheat flour, whole-grain', 'Pigeon peas (red gram)', 'Oil, mustard'], baseScale: 1 },
        { name: 'Roasted Potatoes & White Beans Plate', meal_type: 'post_dinner_snack', prefixes: ['Potatoes, baked, flesh and skin', 'Beans, white, mature seeds', 'Spinach, cooked'], baseScale: 1 },
        { name: 'Guava, Dried Apricots & Pistachios Snack', meal_type: 'mid_morning_snack', prefixes: ['Guavas, common, raw', 'Apricots, dried', 'Nuts, pistachio nuts'], baseScale: 1 },
        { name: 'Banana & Whole-Grain Oats Bowl', meal_type: 'evening_snack', prefixes: ['Cereals, oats, regular and quick, not fortified, dry', 'Bananas, raw', 'Wheat bran, crude'], baseScale: 1 },
        { name: 'Medjool Dates & Peanuts Energy Snack', meal_type: 'post_dinner_snack', prefixes: ['Dates, medjool', 'Peanuts, all types, dry-roasted', 'Guavas, common, raw'], baseScale: 1 },
        { name: 'Boiled Yam & Drumstick Leaves Side', meal_type: 'evening_snack', prefixes: ['Yam, cooked, boiled', 'Drumstick leaves, cooked', 'Tomato products, canned, paste, without salt'], baseScale: 1 },
        { name: 'Besan Chilla & Cilantro Side', meal_type: 'mid_morning_snack', prefixes: ['Chickpea flour (besan)', 'Spinach, cooked', 'Tomatoes, red, ripe, raw'], baseScale: 1 },
        { name: 'Millet & Canola Oil Energy Bowl', meal_type: 'post_dinner_snack', prefixes: ['Millet, cooked', 'Cereals, oats, regular and quick, not fortified, dry', 'Oil, canola'], baseScale: 1 },
        { name: 'Whole-Wheat Atta & Brown Rice Side', meal_type: 'evening_snack', prefixes: ['Wheat flour, whole-grain', 'Rice, brown, long-grain, cooked', 'Oil, mustard'], baseScale: 1 },
      ]
    : [
        { name: 'Baked Potato, White Beans & Spinach Bowl', meal_type: 'evening_snack', prefixes: ['Potatoes, baked, flesh and skin', 'Beans, white, mature seeds', 'Spinach, cooked'], baseScale: 1 },
        { name: 'Oats, Wheat Bran & Banana Bowl', meal_type: 'mid_morning_snack', prefixes: ['Cereals, oats, regular and quick, not fortified, dry', 'Wheat bran, crude', 'Bananas, raw'], baseScale: 1 },
        { name: 'Dried Apricots, Prunes & Pistachios Snack', meal_type: 'evening_snack', prefixes: ['Apricots, dried', 'Plums, dried (prunes)', 'Nuts, pistachio nuts'], baseScale: 1 },
        { name: 'Sweet Potato & Pinto Beans Side', meal_type: 'post_dinner_snack', prefixes: ['Sweet potato, cooked, baked in skin', 'Beans, pinto, mature seeds', 'Tomato products, canned, paste, without salt'], baseScale: 1 },
        { name: 'Whole-Wheat Pasta & Olive Oil Bowl', meal_type: 'evening_snack', prefixes: ['Pasta, whole-wheat, cooked', 'Oil, olive, salad or cooking', 'Bulgur, cooked'], baseScale: 1 },
        { name: 'Oats, Barley & Olive Oil Bowl', meal_type: 'post_dinner_snack', prefixes: ['Cereals, oats, regular and quick, not fortified, dry', 'Barley, pearled, cooked', 'Oil, olive, salad or cooking'], baseScale: 1 },
      ];

  // Fallback cross-cuisine extras if any needed
  const fallbackSpecs = [
    { name: 'Guava & Dried Apricots Snack', meal_type: 'snack', prefixes: ['Guavas, common, raw', 'Apricots, dried'], baseScale: 1 },
    { name: 'Baked Potato & Spinach Side', meal_type: 'snack', prefixes: ['Potatoes, baked, flesh and skin', 'Spinach, cooked', 'Tomato products, canned, paste, without salt'], baseScale: 1 },
    { name: 'Oats, Wheat Bran & Dates Bowl', meal_type: 'snack', prefixes: ['Cereals, oats, regular and quick, not fortified, dry', 'Wheat bran, crude', 'Dates, medjool'], baseScale: 1 },
  ];

  const results = [];
  for (const spec of [...specs, ...fallbackSpecs]) {
    const items = spec.prefixes.map(f).filter(Boolean);
    if (items.length === 0) continue;
    results.push({
      name: spec.name,
      meal_type: spec.meal_type,
      cuisine: isIndian ? 'indian' : 'global',
      diet_style: dietStyle,
      foods: items,
    });
  }
  return results;
}

function updateMealFromPortions(entry) {
  const activePortions = entry.portions
    .map(p => computeScaledFoodPortion(p.food, p.grams))
    .filter(p => p.grams > 0);
  const totals = computeMealTotalsFromPortions(activePortions);
  const baseCalories = entry.portions.reduce(
    (s, p) => s + Number(p.food.calories || 0) * (p.bounds.base / 100),
    0
  );
  const meal = {
    ...entry.meal,
    item_names: activePortions.map(p => p.name),
    food_ids: activePortions.map(p => p.food_id).join(','),
    food_portions: activePortions,
    portion_scale: baseCalories > 0 ? Math.round((totals.total_calories / baseCalories) * 100) / 100 : 1,
    ...totals,
  };
  entry.meal = meal;
}

/**
 * Scales a day's meal list to the user's calorie target within realistic per-food
 * gram bounds, trims any upper-bound violations, boosts calories/K+/fiber while
 * respecting all upper caps, and appends up to 2 realistic extra snacks/dishes
 * when portions alone cannot hit the targets.
 */
function scaleDayToConstraints({
  dayNumber,
  meals,
  allFoods = [],
  foodsById = new Map(),
  dietStyle = 'veg',
  cuisine = 'indian',
  constraints = {},
}) {
  const entries = [];
  for (const meal of meals) {
    const ids = String(meal.food_ids || '').split(',').map(s => s.trim()).filter(Boolean);
    const items = ids.map(id => foodsById.get(id)).filter(Boolean);
    if (!items.length) continue;
    const portions = items.map(food => {
      const bounds = portionBoundsForFood(food);
      return { food, bounds, grams: bounds.base };
    });
    entries.push({ meal, portions, is_extra_slot: false });
  }

  // ── 1. Initial proportional scale per meal toward its daily calorie share ───
  const shares = slotCalorieShares(entries.map(e => e.meal.meal_type));
  const dailyTarget = Number(constraints.calories_target || 2000);
  entries.forEach((entry, idx) => {
    const mealTargetCal = dailyTarget * shares[idx];
    const baseCal = entry.portions.reduce(
      (s, p) => s + Number(p.food.calories || 0) * (p.bounds.base / 100),
      0
    );
    if (baseCal > 0) {
      const ratio = mealTargetCal / baseCal;
      for (const p of entry.portions) {
        const raw = roundToStep(p.bounds.base * ratio, p.bounds.step);
        p.grams = Math.min(p.bounds.max, Math.max(p.bounds.min, raw));
      }
    }
    updateMealFromPortions(entry);
  });

  const getTotals = () => computeDayTotals(entries.map(e => e.meal));

  // ── 2. Trim pass to eliminate upper-bound violations ────────────────────────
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

  // Cholesterol first (most restrictive for non-veg/veg HTN)
  if (constraints.cholesterol_max_mg != null) {
    trimNutrient(
      t => t.cholesterol_mg > Number(constraints.cholesterol_max_mg),
      f => Number(f.cholesterol_mg || 0)
    );
  }
  if (constraints.sodium_max_mg != null) {
    trimNutrient(
      t => t.sodium_mg > Number(constraints.sodium_max_mg),
      f => Number(f.sodium_mg || 0)
    );
  }
  if (constraints.saturated_fat_max_g != null) {
    trimNutrient(
      t => t.saturated_fat_g > Number(constraints.saturated_fat_max_g),
      f => Number(f.saturated_fat_g || 0)
    );
  }
  if (constraints.fat_max_g != null) {
    trimNutrient(
      t => t.fat_g > Number(constraints.fat_max_g),
      f => Number(f.fat_g || 0)
    );
  }
  if (constraints.potassium_max_mg != null) {
    trimNutrient(
      t => t.potassium_mg > Number(constraints.potassium_max_mg),
      f => Number(f.potassium_mg || 0) / Math.max(10, Number(f.calories || 10))
    );
  }
  if (constraints.calories_max != null) {
    trimNutrient(
      t => t.calories > Number(constraints.calories_max),
      f => Number(f.calories || 0)
    );
  }

  // ── 3. Boost pass (calories -> potassium -> fiber), re-checking ALL caps ────
  function boostNutrient(checkFn, scoreFn, allowOverTarget = false) {
    for (let iter = 0; iter < 150; iter++) {
      const totals = getTotals();
      if (!checkFn(totals)) break;
      let best = null;
      let bestScore = -Infinity;
      for (const entry of entries) {
        for (const p of entry.portions) {
          const nextG = p.grams + p.bounds.step;
          if (nextG > p.bounds.max) continue;
          const delta = computeScaledFoodPortion(p.food, p.bounds.step);
          if (wouldViolateUpperCaps(totals, delta, constraints, { allowCaloriesOverTarget: allowOverTarget })) {
            continue;
          }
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

  // Step 3a: Boost calories up toward target (never stop below calories_min)
  const calGoal = Math.max(
    Number(constraints.calories_min || 0),
    constraints.calories_target != null ? Number(constraints.calories_target) * 0.98 : 0
  );
  boostNutrient(
    t => t.calories < calGoal,
    (f, d, t) => {
      if (d.calories <= 0) return -1;
      const kBonus = constraints.potassium_min_mg != null && t.potassium_mg < Number(constraints.potassium_min_mg)
        ? (Number(d.potassium_mg || 0) / 100) * 0.5
        : 0;
      const kMaxPenalty = constraints.potassium_max_mg != null
        ? (Number(d.potassium_mg || 0) / Math.max(50, Number(constraints.potassium_max_mg) - t.potassium_mg)) * 120
        : 0;
      const fibBonus = constraints.fiber_min_g != null && t.fiber_g < Number(constraints.fiber_min_g)
        ? Number(d.fiber_g || 0) * 2
        : 0;
      const fatPenalty = constraints.fat_max_g != null
        ? (Number(d.fat_g || 0) / Math.max(1, Number(constraints.fat_max_g) - t.fat_g)) * 10
        : 0;
      return d.calories + kBonus + fibBonus - fatPenalty - kMaxPenalty;
    },
    false
  );

  // Step 3b: Boost potassium (prefer high K+ per calorie so low-cal users can hit 3,500 mg!)
  if (constraints.potassium_min_mg != null) {
    boostNutrient(
      t => t.potassium_mg < Number(constraints.potassium_min_mg),
      (f, d) => {
        const k = Number(d.potassium_mg || 0);
        if (k <= 0) return -1;
        return k / Math.max(10, Number(d.calories || 10));
      },
      true
    );
  }

  // Step 3c: Boost fiber (prefer high fiber per calorie)
  if (constraints.fiber_min_g != null) {
    boostNutrient(
      t => t.fiber_g < Number(constraints.fiber_min_g),
      (f, d) => {
        const fib = Number(d.fiber_g || 0);
        if (fib <= 0) return -1;
        return (fib * 10) / Math.max(10, Number(d.calories || 10));
      },
      true
    );
  }

  // ── 4. Add up to 2 extra realistic snacks/dishes if targets still unmet ────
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

    let bestExtra = null;
    let bestScore = 0;

    for (const cand of extraPool) {
      if (existingNames.has(cand.name)) continue;
      // Start candidate with sensible portions (min-to-base based on calorie room)
      const calRoom = constraints.calories_max != null ? Number(constraints.calories_max) - totals.calories : 1000;
      if (calRoom < 80) break;

      const candPortions = cand.foods.map(food => {
        const bounds = portionBoundsForFood(food);
        // Pick smaller portion if we only need K+/fiber, larger if we need calories
        const g = needCal ? bounds.base : bounds.min;
        return { food, bounds, grams: Math.max(bounds.min, g) };
      });
      // Trim oil/nuts inside candidate if fat or sat fat is tight
      const snap = candPortions.map(p => computeScaledFoodPortion(p.food, p.grams));
      const snapTotals = computeMealTotalsFromPortions(snap);
      const delta = {
        calories: snapTotals.total_calories,
        sodium_mg: snapTotals.total_sodium,
        potassium_mg: snapTotals.total_potassium || 0,
        fat_g: snapTotals.total_fat,
        saturated_fat_g: snapTotals.total_saturated_fat || 0,
        cholesterol_mg: snapTotals.total_cholesterol || 0,
      };
      if (wouldViolateUpperCaps(totals, delta, constraints, { allowCaloriesOverTarget: !needCal })) {
        continue;
      }

      let score = 0;
      if (needCal) score += Math.min(Number(constraints.calories_target || 2000) - totals.calories, delta.calories) / 50;
      if (needK) score += Math.min(Number(constraints.potassium_min_mg) - totals.potassium_mg, delta.potassium_mg) / 100;
      if (needFib) score += Math.min(Number(constraints.fiber_min_g) - totals.fiber_g, snapTotals.total_fiber) * 1.5;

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
        insight: 'Added automatically to help reach your daily calorie, potassium, or fiber target within safety caps.',
      },
      portions: bestExtra.candPortions,
      is_extra_slot: true,
    };
    updateMealFromPortions(newEntry);
    entries.push(newEntry);
    existingNames.add(bestExtra.cand.name);
    addedExtraCount++;

    // Re-run boost pass so the new extra dish also scales cleanly inside [min, max]!
    boostNutrient(
      t => t.calories < calGoal,
      (f, d) => Number(d.calories || 0),
      false
    );
    if (constraints.potassium_min_mg != null) {
      boostNutrient(
        t => t.potassium_mg < Number(constraints.potassium_min_mg),
        (f, d) => Number(d.potassium_mg || 0) / Math.max(10, Number(d.calories || 10)),
        true
      );
    }
    if (constraints.fiber_min_g != null) {
      boostNutrient(
        t => t.fiber_g < Number(constraints.fiber_min_g),
        (f, d) => (Number(d.fiber_g || 0) * 10) / Math.max(10, Number(d.calories || 10)),
        true
      );
    }
  }

  // ── 5. Final exact recalculation + limit evaluation (no loosened limits!) ───
  for (const entry of entries) {
    updateMealFromPortions(entry);
  }
  const totals = getTotals();
  const issues = evaluateLimitsForTotals(dayNumber, totals, constraints);

  return {
    day_number: dayNumber,
    meals: entries.map(e => ({ ...e.meal, is_extra_slot: e.is_extra_slot })),
    totals,
    added_extra_count: addedExtraCount,
    issues,
    added_sugar_status: totals.added_sugar_status,
  };
}

module.exports = {
  portionBoundsForFood,
  computeScaledFoodPortion,
  computeMealTotalsFromPortions,
  computeDayTotals,
  slotCalorieShares,
  evaluateLimitsForTotals,
  scaleDayToConstraints,
};
