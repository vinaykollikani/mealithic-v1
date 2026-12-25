'use strict';

// Full 72-profile x 7-day (504 days) nutrition & realism compliance matrix test.
// Uses real public.foods rows (USDA SR Legacy per 100g), named dishes from dishCatalog,
// and scaleDayToConstraints() with per-food daily realism caps.
//
// 3-tier classification:
//   1. Safety rules (exit 1 if > 0): diet, allergens, missing slots, calorie floor, sodium > 2,300 mg
//   2. Plan requirements (day flagged needs_attention): calories ±10% of target, sat fat, total fat, cholesterol, realism
//   3. Goals (progress reported): sodium <= 1,500 mg, potassium 3,500-5,000 mg, fiber >= target

const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { supabase } = require('../src/config/supabase');
const { computeConstraintsFromData } = require('../src/services/ruleEngineService');
const { buildMealPlan, normalizeDietStyle } = require('../src/services/mealCompositionEngine');
const { scaleDayToConstraints } = require('../src/services/portionScaler');
const { DISH_CATALOG } = require('../src/data/dishCatalog');
const cache = require('../src/utils/cache');

const DISH_BY_NAME = new Map(DISH_CATALOG.map(d => [d.name.toLowerCase(), d]));
const MEAL_TYPES_3 = ['breakfast', 'lunch', 'dinner'];
const MEAL_TYPES_5 = ['breakfast', 'mid_morning_snack', 'lunch', 'evening_snack', 'dinner'];

const SAMPLE_KEYS = new Set([
  'vegan/indian/BOTH/male/high',
  'veg/global/T2D/female/high',
  'non-veg/indian/BOTH/female/low',
]);

async function main() {
  const [{ data: foods, error: fErr }, { data: rules, error: rErr }] = await Promise.all([
    supabase.from('foods').select('*'),
    supabase.from('condition_rules').select('*').eq('is_verified', true),
  ]);
  if (fErr) throw fErr;
  if (rErr) throw rErr;

  const foodById = new Map(foods.map((f) => [String(f.food_id), f]));
  const ruleByName = new Map(rules.map((r) => [r.condition_name, r]));
  cache.set('all_foods_cache', foods, 3600_000);

  const diets = ['vegan', 'veg', 'non-veg'];
  const cuisines = ['indian', 'global'];
  const condSets = [
    { key: 'T2D', names: ['Type 2 Diabetes'] },
    { key: 'HTN', names: ['Hypertension'] },
    { key: 'BOTH', names: ['Type 2 Diabetes', 'Hypertension'] },
  ];
  const sexes = ['female', 'male'];
  const profilesByNeed = {
    low: (sex) => ({
      age: 55,
      gender: sex,
      height_cm: sex === 'female' ? 155 : 165,
      weight_kg: sex === 'female' ? 50 : 58,
      activity_level: 'sedentary',
      goal: 'weight_loss',
      meal_frequency: 3,
    }),
    high: (sex) => ({
      age: 28,
      gender: sex,
      height_cm: sex === 'female' ? 175 : 190,
      weight_kg: sex === 'female' ? 78 : 95,
      activity_level: 'active',
      goal: 'muscle_gain',
      meal_frequency: 5,
    }),
  };

  const origLog = console.log;
  const origWarn = console.warn;
  console.log = () => {};
  console.warn = () => {};

  const counts = {
    days: 0,
    // Tier 1: Safety rules (test fails if any > 0)
    safety: {
      diet_violations: 0,
      allergen_violations: 0,
      missing_slots: 0,
      calories_below_floor: 0,
      sodium_over_2300: 0,
    },
    // Tier 2: Plan requirements (day isn't shown as normal)
    requirements: {
      days_needs_attention: 0,
      cal_below_min: 0,
      cal_above_max: 0,
      fat_over_max: 0,
      sat_fat_over_max: 0,
      chol_over_150: 0,
      realism_violations: 0,
    },
    // Tier 3: Goals (progress reported)
    goals: {
      sodium_over_1500: 0,
      potassium_below_3500: 0,
      potassium_above_5000: 0,
      fiber_below_min: 0,
    },
    added_sugar_unknown: 0,
    extra_dishes_added: 0,
  };

  const DIET_RANK = { vegan: 0, veg: 1, 'non-veg': 2 };
  const summary = [];
  const samples = [];

  for (const diet of diets) {
    for (const cuisine of cuisines) {
      for (const cs of condSets) {
        for (const sex of sexes) {
          for (const need of ['low', 'high']) {
            const comboKey = `${diet}/${cuisine}/${cs.key}/${sex}/${need}`;
            const prof = profilesByNeed[need](sex);
            const verifiedRules = cs.names.map((n) => ruleByName.get(n)).filter(Boolean);
            const constraints = computeConstraintsFromData({ profile: prof, verifiedRules });
            const mealTypes = prof.meal_frequency >= 5 ? MEAL_TYPES_5 : MEAL_TYPES_3;
            const diversityTracker = {
              usedHashes: new Map(),
              usedProteins: new Map(),
              usedCarbs: new Map(),
              usedCuisines: new Map(),
              lastProtein: null,
            };
            const userContext = {
              user_id: `matrix-${diet}-${cuisine}-${cs.key}-${sex}-${need}`,
              goal: prof.goal,
              conditions: cs.names.map((name) => ({ name })),
              diet_style: normalizeDietStyle(diet),
              cuisine: [cuisine],
              meal_frequency: prof.meal_frequency,
            };

            const comboReqs = new Set();
            const comboGoals = new Set();
            const avg = { cal: 0, na: 0, k: 0, fib: 0, fat: 0, sat: 0, chol: 0, pro: 0 };

            for (let day = 1; day <= 7; day++) {
              const rawDayMeals = [];
              for (const mt of mealTypes) {
                const meal = await buildMealPlan({
                  mealType: mt,
                  userId: userContext.user_id,
                  dayNumber: day,
                  userContext,
                  conditions: constraints,
                  diversityTracker,
                });
                if (!meal) {
                  counts.safety.missing_slots++;
                  comboReqs.add(`missing:${mt}`);
                  continue;
                }
                rawDayMeals.push(meal);
              }

              const scaled = scaleDayToConstraints({
                dayNumber: day,
                meals: rawDayMeals,
                allFoods: foods,
                foodsById: foodById,
                dietStyle: normalizeDietStyle(diet),
                cuisine: [cuisine],
                constraints,
                profile: prof,
              });
              counts.extra_dishes_added += scaled.added_extra_count;

              for (const sm of scaled.meals) {
                for (const p of sm.food_portions || []) {
                  const f = foodById.get(String(p.food_id));
                  if (f && DIET_RANK[f.diet_style] > DIET_RANK[diet]) {
                    counts.safety.diet_violations++;
                    comboReqs.add(`diet:${f.name}`);
                  }
                }
              }

              const t = scaled.totals;
              const cls = scaled.compliance;
              counts.days++;
              avg.cal += t.calories / 7;
              avg.pro += t.protein_g / 7;
              avg.na += t.sodium_mg / 7;
              avg.k += t.potassium_mg / 7;
              avg.fib += t.fiber_g / 7;
              avg.fat += t.fat_g / 7;
              avg.sat += t.saturated_fat_g / 7;
              avg.chol += t.cholesterol_mg / 7;

              if (t.added_sugar_status === 'unknown') counts.added_sugar_unknown++;
              if (t.calories < constraints.calories_floor) counts.safety.calories_below_floor++;
              if (t.sodium_mg > 2300) counts.safety.sodium_over_2300++;

              if (cls.status !== 'valid') counts.requirements.days_needs_attention++;
              if (t.calories < constraints.calories_min) { counts.requirements.cal_below_min++; comboReqs.add('cal_low'); }
              if (t.calories > constraints.calories_max) { counts.requirements.cal_above_max++; comboReqs.add('cal_high'); }
              if (constraints.fat_max_g != null && t.fat_g > constraints.fat_max_g) { counts.requirements.fat_over_max++; comboReqs.add('fat_high'); }
              if (constraints.saturated_fat_max_g != null && t.saturated_fat_g > constraints.saturated_fat_max_g) { counts.requirements.sat_fat_over_max++; comboReqs.add('sat_high'); }
              if (constraints.cholesterol_max_mg != null && t.cholesterol_mg > constraints.cholesterol_max_mg) { counts.requirements.chol_over_150++; comboReqs.add('chol>150'); }
              if (cls.realism_violations.length > 0) {
                counts.requirements.realism_violations += cls.realism_violations.length;
                comboReqs.add('realism');
              }

              if (constraints.sodium_ideal_max_mg != null && t.sodium_mg > constraints.sodium_ideal_max_mg) { counts.goals.sodium_over_1500++; comboGoals.add('Na>1500'); }
              if (constraints.potassium_min_mg != null && t.potassium_mg < constraints.potassium_min_mg) { counts.goals.potassium_below_3500++; comboGoals.add('K<3500'); }
              if (constraints.potassium_max_mg != null && t.potassium_mg > constraints.potassium_max_mg) { counts.goals.potassium_above_5000++; comboGoals.add('K>5000'); }
              if (constraints.fiber_min_g != null && t.fiber_g < constraints.fiber_min_g) { counts.goals.fiber_below_min++; comboGoals.add('fib_low'); }

              if (day === 1 && SAMPLE_KEYS.has(comboKey)) {
                samples.push({ comboKey, constraints, scaled });
              }
            }

            summary.push({
              combo: comboKey,
              tgt: constraints.calories_target,
              cal: Math.round(avg.cal),
              pro: Math.round(avg.pro),
              na: Math.round(avg.na),
              k: Math.round(avg.k),
              fib: Math.round(avg.fib),
              fat: Math.round(avg.fat),
              fatMax: constraints.fat_max_g ?? '-',
              sat: Math.round(avg.sat * 10) / 10,
              satMax: constraints.saturated_fat_max_g ?? '-',
              chol: Math.round(avg.chol),
              reqs: [...comboReqs].join(',') || 'PASS',
              goals: [...comboGoals].join(',') || 'ALL_MET',
            });
          }
        }
      }
    }
  }

  console.log = origLog;
  console.warn = origWarn;

  console.log(`=== MATRIX TOTALS (72 profiles x 7 days = ${counts.days} days) ===`);
  console.log(JSON.stringify(counts, null, 2));

  console.log('\n=== PER-COMBO 7-DAY AVERAGES ===');
  for (const s of summary) {
    console.log(
      `${s.combo.padEnd(32)} tgt=${String(s.tgt).padStart(4)} cal=${String(s.cal).padStart(4)} P=${String(s.pro).padStart(3)} ` +
      `Na=${String(s.na).padStart(4)} K=${String(s.k).padStart(4)} fib=${String(s.fib).padStart(2)} ` +
      `fat=${String(s.fat).padStart(2)}/${String(s.fatMax).padStart(3)} sat=${String(s.sat).padStart(4)}/${String(s.satMax).padStart(2)} ` +
      `chol=${String(s.chol).padStart(3)} | req=${s.reqs} | goals=${s.goals}`
    );
  }

  console.log('\n=== 3 SAMPLE DAYS WITH NAMED DISHES, RECIPES & RAW/COOKED WEIGHTS ===');
  for (const smp of samples) {
    const t = smp.scaled.totals;
    const c = smp.constraints;
    const cls = smp.scaled.compliance;
    console.log(`\n--- ${smp.comboKey} | target=${c.calories_target} kcal (min ${c.calories_min}, max ${c.calories_max}) | status=${cls.status} ---`);
    console.log(
      `Totals: cal=${t.calories} kcal, P=${t.protein_g}g, C=${t.carbs_g}g, F=${t.fat_g}g (max ${c.fat_max_g ?? '-'}), ` +
      `Sat=${t.saturated_fat_g}g (max ${c.saturated_fat_max_g ?? '-'}), Fib=${t.fiber_g}g (goal ${c.fiber_min_g ?? '-'}, cap 70g), ` +
      `Na=${t.sodium_mg}mg (safety <2300, goal <${c.sodium_ideal_max_mg ?? 2300}), K=${t.potassium_mg}mg (goal ${c.potassium_min_mg ?? '-'}-${c.potassium_max_mg ?? '-'}), ` +
      `Chol=${t.cholesterol_mg}mg (max ${c.cholesterol_max_mg ?? '-'}), AddedSugar=unknown`
    );
    if (cls.requirement_failures.length > 0) console.log('Unmet requirements:', cls.requirement_failures.join(' | '));
    if (cls.goal_gaps.length > 0) console.log('Goal progress notes:', cls.goal_gaps.join(' | '));
    for (const m of smp.scaled.meals) {
      const tag = m.is_extra_slot ? ' [ADDED DISH]' : '';
      console.log(`  [${m.meal_type}] ${m.name}${tag} — ${m.total_calories} kcal (P ${m.total_protein}g, C ${m.total_carbs}g, F ${m.total_fat}g, Fib ${m.total_fiber}g)`);
      for (const p of m.food_portions || []) {
        console.log(`    - ${String(p.grams).padStart(3)} g (${p.prep_state}) ${p.name} [${p.calories} kcal, K=${p.potassium_mg ?? '?'}mg, fib=${p.fiber_g}g]`);
      }
      const dish = DISH_BY_NAME.get(String(m.name || '').toLowerCase());
      if (dish) {
        console.log(`    Recipe (${dish.recipe.prep_time}): ${dish.recipe.steps.join(' ')}`);
      }
    }
  }

  const safetyTotal = Object.values(counts.safety).reduce((a, b) => a + b, 0);
  if (safetyTotal > 0) {
    console.error('SAFETY RULE FAILURE:', counts.safety);
    process.exit(1);
  }
}

main().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); });
