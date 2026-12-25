'use strict';

// Full 72-profile x 7-day (504 days) nutrition compliance matrix test.
// Uses real public.foods rows (USDA SR Legacy per 100g) and real scaleDayToConstraints()
// with sensible min/max gram bounds and automatic extra snacks/dishes when needed.
// Does NOT loosen any clinical guideline limit. Prints every unmet limit honestly.
// Also prints 3 full sample days (including the 3,800 kcal profile) with exact grams.
//
// NOTE: Hard-limit vs goal exit-code gating is intentionally paused pending user
// approval of the guideline-cited split.

const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const { supabase } = require('../src/config/supabase');
const { computeConstraintsFromData } = require('../src/services/ruleEngineService');
const { buildMealPlan, normalizeDietStyle } = require('../src/services/mealCompositionEngine');
const { scaleDayToConstraints } = require('../src/services/portionScaler');
const { evaluateDailyWarnings } = require('../src/services/mealOrchestrator');
const cache = require('../src/utils/cache');

const MEAL_TYPES_3 = ['breakfast', 'lunch', 'dinner'];
const MEAL_TYPES_5 = ['breakfast', 'mid_morning_snack', 'lunch', 'evening_snack', 'dinner'];

const SAMPLE_KEYS = new Set([
  'vegan/indian/BOTH/male/high',
  'non-veg/indian/BOTH/female/low',
  'veg/global/T2D/female/high',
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

  const checkCounts = {
    days: 0,
    cal_below_min: 0,
    cal_above_max: 0,
    sodium_over_2300: 0,
    sodium_over_1500: 0,
    potassium_below_3500: 0,
    potassium_above_5000: 0,
    fiber_below_min: 0,
    fat_over_max: 0,
    sat_fat_over_max: 0,
    chol_over_150: 0,
    added_sugar_unknown: 0,
    missing_slots: 0,
    diet_violations: 0,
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

            const planItems = [];
            const comboFails = new Set();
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
                  checkCounts.missing_slots++;
                  comboFails.add(`missing:${mt}`);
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
              });
              checkCounts.extra_dishes_added += scaled.added_extra_count;

              for (const sm of scaled.meals) {
                for (const p of sm.food_portions || []) {
                  const f = foodById.get(String(p.food_id));
                  if (f && DIET_RANK[f.diet_style] > DIET_RANK[diet]) {
                    checkCounts.diet_violations++;
                    comboFails.add(`diet:${f.name}`);
                  }
                }
                planItems.push({
                  day_number: day,
                  meal_type: sm.meal_type,
                  food_portions: sm.food_portions,
                  portion_scale: sm.portion_scale,
                  is_extra_slot: sm.is_extra_slot,
                  meals: sm,
                });
              }

              if (day === 1 && SAMPLE_KEYS.has(comboKey)) {
                samples.push({
                  comboKey,
                  constraints,
                  scaled,
                });
              }
            }

            const compliance = evaluateDailyWarnings(planItems, foodById, constraints);
            const avg = { cal: 0, na: 0, k: 0, fib: 0, fat: 0, sat: 0, chol: 0 };
            for (const d of compliance.days) {
              checkCounts.days++;
              avg.cal += d.calories / 7;
              avg.na += d.sodium_mg / 7;
              avg.k += d.potassium_mg / 7;
              avg.fib += d.fiber_g / 7;
              avg.fat += d.fat_g / 7;
              avg.sat += d.saturated_fat_g / 7;
              avg.chol += d.cholesterol_mg / 7;
              if (d.added_sugar_status === 'unknown') checkCounts.added_sugar_unknown++;
              if (d.calories < constraints.calories_min) { checkCounts.cal_below_min++; comboFails.add('cal_low'); }
              if (d.calories > constraints.calories_max) { checkCounts.cal_above_max++; comboFails.add('cal_high'); }
              if (constraints.sodium_max_mg != null && d.sodium_mg > constraints.sodium_max_mg) { checkCounts.sodium_over_2300++; comboFails.add('Na>2300'); }
              if (constraints.sodium_ideal_max_mg != null && d.sodium_mg > constraints.sodium_ideal_max_mg) { checkCounts.sodium_over_1500++; comboFails.add('Na>1500'); }
              if (constraints.potassium_min_mg != null && d.potassium_mg < constraints.potassium_min_mg) { checkCounts.potassium_below_3500++; comboFails.add('K<3500'); }
              if (constraints.potassium_max_mg != null && d.potassium_mg > constraints.potassium_max_mg) { checkCounts.potassium_above_5000++; comboFails.add('K>5000'); }
              if (constraints.fiber_min_g != null && d.fiber_g < constraints.fiber_min_g) { checkCounts.fiber_below_min++; comboFails.add('fib_low'); }
              if (constraints.fat_max_g != null && d.fat_g > constraints.fat_max_g) { checkCounts.fat_over_max++; comboFails.add('fat_high'); }
              if (constraints.saturated_fat_max_g != null && d.saturated_fat_g > constraints.saturated_fat_max_g) { checkCounts.sat_fat_over_max++; comboFails.add('sat_high'); }
              if (constraints.cholesterol_max_mg != null && d.cholesterol_mg > constraints.cholesterol_max_mg) { checkCounts.chol_over_150++; comboFails.add('chol>150'); }
            }

            summary.push({
              combo: comboKey,
              tgt: constraints.calories_target,
              cal: Math.round(avg.cal),
              na: Math.round(avg.na),
              k: Math.round(avg.k),
              fib: Math.round(avg.fib),
              fat: Math.round(avg.fat),
              fatMax: constraints.fat_max_g ?? '-',
              sat: Math.round(avg.sat * 10) / 10,
              satMax: constraints.saturated_fat_max_g ?? '-',
              chol: Math.round(avg.chol),
              fails: [...comboFails].join(','),
            });
          }
        }
      }
    }
  }

  console.log = origLog;
  console.warn = origWarn;

  console.log(`=== MATRIX TOTALS (72 profiles x 7 days = ${checkCounts.days} days) ===`);
  console.log(JSON.stringify(checkCounts, null, 2));

  console.log('\n=== PER-COMBO 7-DAY AVERAGES ===');
  for (const s of summary) {
    console.log(
      `${s.combo.padEnd(32)} tgt=${String(s.tgt).padStart(4)} cal=${String(s.cal).padStart(4)} ` +
      `Na=${String(s.na).padStart(4)} K=${String(s.k).padStart(4)} fib=${String(s.fib).padStart(2)} ` +
      `fat=${String(s.fat).padStart(2)}/${String(s.fatMax).padStart(3)} sat=${String(s.sat).padStart(4)}/${String(s.satMax).padStart(2)} ` +
      `chol=${String(s.chol).padStart(3)} | ${s.fails || 'PASS'}`
    );
  }

  console.log('\n=== 3 SAMPLE DAYS WITH EXACT GRAM PORTIONS ===');
  for (const smp of samples) {
    const t = smp.scaled.totals;
    const c = smp.constraints;
    console.log(`\n--- ${smp.comboKey} | target=${c.calories_target} kcal (min ${c.calories_min}, max ${c.calories_max}) ---`);
    console.log(
      `Totals: cal=${t.calories} kcal, P=${t.protein_g}g, C=${t.carbs_g}g, F=${t.fat_g}g (max ${c.fat_max_g ?? '-'}), ` +
      `Sat=${t.saturated_fat_g}g (max ${c.saturated_fat_max_g ?? '-'}), Fib=${t.fiber_g}g (min ${c.fiber_min_g ?? '-'}), ` +
      `Na=${t.sodium_mg}mg (max ${c.sodium_max_mg ?? '-'}), K=${t.potassium_mg}mg (min ${c.potassium_min_mg ?? '-'}, max ${c.potassium_max_mg ?? '-'}), ` +
      `Chol=${t.cholesterol_mg}mg (max ${c.cholesterol_max_mg ?? '-'}), AddedSugar=unknown`
    );
    if (smp.scaled.issues.length > 0) {
      console.log('Unmet:', smp.scaled.issues.map(i => i.message).join(' | '));
    }
    for (const m of smp.scaled.meals) {
      const tag = m.is_extra_slot ? ' [ADDED EXTRA]' : '';
      console.log(`  [${m.meal_type}] ${m.name}${tag} (${m.total_calories} kcal)`);
      for (const p of m.food_portions || []) {
        console.log(`    - ${String(p.grams).padStart(3)} g  ${p.name} (${p.calories} kcal, K=${p.potassium_mg ?? '?'}mg, fib=${p.fiber_g}g)`);
      }
    }
  }

  if (checkCounts.missing_slots > 0 || checkCounts.diet_violations > 0) {
    process.exit(1);
  }
}

main().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); });
