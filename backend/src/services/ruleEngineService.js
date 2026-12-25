'use strict';

const { supabase } = require('../config/supabase');

// Safe minimum daily calorie floors without medical supervision.
// Source: Harvard Health Publishing, "Calorie counting made easy" (April 3, 2024):
// https://www.harvardhealth.org/healthy-aging-and-longevity/calorie-counting-made-easy
// Quote: "However, calorie intake should not fall below 1,200 a day in women or
// 1,500 a day in men, except under the supervision of a health professional."
const CALORIE_FLOOR_FEMALE = 1200;
const CALORIE_FLOOR_MALE_OR_OTHER = 1500;

const CALORIE_FLOOR_SOURCE = {
  source_name: 'Harvard Health Publishing — Calorie counting made easy (Apr 2024)',
  source_url: 'https://www.harvardhealth.org/healthy-aging-and-longevity/calorie-counting-made-easy',
  source_quote:
    'However, calorie intake should not fall below 1,200 a day in women or 1,500 a day in men, except under the supervision of a health professional.',
};

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2,
  light: 1.375,
  lightly_active: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
  extra_active: 1.9,
};

function getMinCalorieFloor(gender = '') {
  return String(gender || '').toLowerCase() === 'female'
    ? CALORIE_FLOOR_FEMALE
    : CALORIE_FLOOR_MALE_OR_OTHER;
}

function enforceCalorieFloor(calories, gender = '') {
  const floor = getMinCalorieFloor(gender);
  const rounded = Math.round(Number(calories));
  if (!Number.isFinite(rounded)) {
    throw new Error('Invalid calorie value');
  }
  return {
    calories: Math.max(rounded, floor),
    floor,
    wasClamped: rounded < floor,
  };
}

function normaliseGoal(rawGoal = '') {
  const goal = String(rawGoal || '').toLowerCase().trim();
  if (goal.includes('loss') || goal.includes('lose') || goal === 'cut') return 'weight_loss';
  if (goal.includes('gain') || goal.includes('bulk') || goal.includes('muscle')) return 'muscle_gain';
  return 'maintain';
}

function normaliseActivity(rawActivity = '') {
  const key = String(rawActivity || '').toLowerCase().trim().replace(/\s+/g, '_');
  if (key === 'lightly_active') return 'light';
  if (ACTIVITY_MULTIPLIERS[key]) return key;
  return 'moderate';
}

function goalCalorieMultiplier(goal) {
  const normalized = normaliseGoal(goal);
  if (normalized === 'weight_loss') return -0.15;
  if (normalized === 'muscle_gain') return 0.10;
  return 0;
}

/**
 * Mifflin-St Jeor equation (returns null if required biometrics are missing).
 */
function calculateBMR({ weight_kg, height_cm, age, gender = '' } = {}) {
  const w = Number(weight_kg);
  const h = Number(height_cm);
  const a = Number(age);
  if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0 || !Number.isFinite(a) || a <= 0) {
    return null;
  }
  const base = 10 * w + 6.25 * h - 5 * a;
  return Math.round(String(gender).toLowerCase() === 'male' ? base + 5 : base - 161);
}

function calculateTDEE(bmr, activityLevel = 'moderate') {
  if (!Number.isFinite(Number(bmr)) || Number(bmr) <= 0) return null;
  const key = normaliseActivity(activityLevel);
  return Math.round(Number(bmr) * (ACTIVITY_MULTIPLIERS[key] || 1.55));
}

function gramsFromPercent(calories, percent, caloriesPerGram) {
  return Math.round((calories * (Number(percent) / 100)) / caloriesPerGram);
}

/**
 * Flatten a verified condition_rules row into numeric daily targets.
 * - NO severity split on sodium (2025 AHA/ACC: < 2,300 mg/day, ideal < 1,500 mg/day).
 * - Added sugar is strictly tracked as added_sugar_max_g (never total sugar_g).
 * - Potassium 3,500–5,000 mg/day per 2025 AHA/ACC guideline.
 */
function flattenRule(rule, caloriesTarget, profile) {
  const flat = {};
  const macros = rule?.macronutrient_targets || {};
  const micros = rule?.micronutrient_constraints || {};
  const flags = rule?.boolean_flags || {};
  const glycemic = rule?.glycemic_controls || {};
  const weight = Number(profile?.weight_kg || 0);

  for (const [key, value] of Object.entries(macros)) {
    if (value == null) continue;

    if (key === 'calories_kcal_per_day' && typeof value === 'object') {
      if (value.min != null) flat.calories_min = Number(value.min);
      if (value.max != null) flat.calories_max = Number(value.max);
      continue;
    }

    if (key === 'fiber_g_per_1000_kcal' && typeof value === 'object') {
      if (value.min != null) {
        flat.fiber_min_g = Math.ceil((caloriesTarget / 1000) * Number(value.min));
      }
      continue;
    }

    if (key === 'fiber_g_per_day' && typeof value === 'object') {
      if (value.min != null) flat.fiber_min_g = Number(value.min);
      if (value.max != null) flat.fiber_max_g = Number(value.max);
      continue;
    }

    if (key === 'added_sugar_percent_of_calories' && typeof value === 'object') {
      if (value.max != null) flat.added_sugar_max_g = gramsFromPercent(caloriesTarget, value.max, 4);
      continue;
    }

    if (key === 'carbs_percent_of_calories' && typeof value === 'object') {
      if (value.min != null) flat.carbs_min_g = gramsFromPercent(caloriesTarget, value.min, 4);
      if (value.max != null) flat.carbs_max_g = gramsFromPercent(caloriesTarget, value.max, 4);
      continue;
    }

    if (key === 'fat_percent_of_calories' && typeof value === 'object') {
      if (value.min != null) flat.fat_min_g = gramsFromPercent(caloriesTarget, value.min, 9);
      if (value.max != null) flat.fat_max_g = gramsFromPercent(caloriesTarget, value.max, 9);
      continue;
    }

    if (key === 'saturated_fat_percent_of_calories' && typeof value === 'object') {
      if (value.max != null) flat.saturated_fat_max_g = gramsFromPercent(caloriesTarget, value.max, 9);
      continue;
    }

    if (key === 'protein_g_per_kg' && typeof value === 'object' && weight > 0) {
      if (value.min != null) flat.protein_min_g = Math.round(weight * Number(value.min) * 10) / 10;
      if (value.max != null) flat.protein_max_g = Math.round(weight * Number(value.max) * 10) / 10;
      continue;
    }

    if (typeof value === 'object') {
      if (value.min != null) flat[`${key}_min`] = Number(value.min);
      if (value.max != null) flat[`${key}_max`] = Number(value.max);
    } else {
      flat[key] = value;
    }
  }

  for (const [key, value] of Object.entries(micros)) {
    if (value == null) continue;

    if (key === 'sodium_mg' && typeof value === 'object') {
      if (value.max != null) flat.sodium_max_mg = Number(value.max);
      if (value.ideal_max != null) flat.sodium_ideal_max_mg = Number(value.ideal_max);
      continue;
    }

    if (key === 'potassium_mg' && typeof value === 'object') {
      if (value.min != null) flat.potassium_min_mg = Number(value.min);
      if (value.max != null) flat.potassium_max_mg = Number(value.max);
      continue;
    }

    if (key === 'cholesterol_mg' && typeof value === 'object') {
      if (value.max != null) flat.cholesterol_max_mg = Number(value.max);
      continue;
    }

    if (typeof value === 'object') {
      if (value.min != null) flat[`${key}_min`] = Number(value.min);
      if (value.max != null) flat[`${key}_max`] = Number(value.max);
    } else {
      flat[key] = value;
    }
  }

  for (const [key, value] of Object.entries(flags)) {
    flat[key] = Boolean(value);
  }

  for (const [key, value] of Object.entries(glycemic)) {
    flat[key] = value;
  }

  return flat;
}

/**
 * Strictest-limit-wins merger:
 * - Upper bounds (_max): Math.min
 * - Lower bounds (_min): Math.max
 * - Booleans: logical OR
 * Records conflicts when a lower bound exceeds an upper bound.
 */
function mergeConstraints(base, incoming) {
  const merged = { ...base };
  for (const [key, value] of Object.entries(incoming || {})) {
    if (value == null) continue;
    if (merged[key] == null) {
      merged[key] = value;
    } else if (key.includes('_max')) {
      merged[key] = Math.min(Number(merged[key]), Number(value));
    } else if (key.includes('_min')) {
      merged[key] = Math.max(Number(merged[key]), Number(value));
    } else if (typeof value === 'boolean') {
      merged[key] = Boolean(merged[key]) || value;
    } else {
      merged[key] = value;
    }
  }

  const conflicts = [];
  const pairs = [
    ['calories_min', 'calories_max', 'calories'],
    ['protein_min_g', 'protein_max_g', 'protein_g'],
    ['carbs_min_g', 'carbs_max_g', 'carbs_g'],
    ['fat_min_g', 'fat_max_g', 'fat_g'],
    ['fiber_min_g', 'fiber_max_g', 'fiber_g'],
    ['potassium_min_mg', 'potassium_max_mg', 'potassium_mg'],
  ];
  for (const [minKey, maxKey, label] of pairs) {
    if (merged[minKey] != null && merged[maxKey] != null && Number(merged[minKey]) > Number(merged[maxKey])) {
      conflicts.push(`${label}: minimum (${merged[minKey]}) exceeds maximum (${merged[maxKey]})`);
    }
  }
  merged.conflicts = conflicts;
  return merged;
}

async function getConditionRows(userId) {
  const { data, error } = await supabase
    .from('user_conditions')
    .select('condition_id, severity, conditions(condition_id, name, category, is_supported)')
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Failed to fetch user_conditions: ${error.message}`);
  }

  return (data || []).filter(row => row.conditions?.is_supported === true);
}

async function getActiveTemporaryRules(userId) {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .select('severity, expires_at, is_active, conditions(name, is_supported, temporary_conditions(rules_json))')
    .eq('user_id', userId)
    .eq('is_active', true)
    .gt('expires_at', now);

  if (error) {
    throw new Error(`Failed to fetch active temporary conditions: ${error.message}`);
  }

  return (data || [])
    .filter(row => row.conditions?.is_supported === true)
    .map(row => {
      const temporaryDetails = row.conditions?.temporary_conditions;
      const temporaryRule = Array.isArray(temporaryDetails)
        ? temporaryDetails[0]
        : temporaryDetails;

      return {
        severity: row.severity || 'moderate',
        name: row.conditions?.name || 'Temporary condition',
        rules: temporaryRule?.rules_json || {},
      };
    });
}

async function findConditionRule(conditionName) {
  if (!conditionName) return null;
  const { data, error } = await supabase
    .from('condition_rules')
    .select('*')
    .ilike('condition_name', conditionName)
    .eq('is_verified', true)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load condition rule for ${conditionName}: ${error.message}`);
  }

  return data || null;
}

/**
 * Pure helper for unit-testing rule combination + calorie floors without DB.
 */
function computeConstraintsFromData({ profile, verifiedRules = [], temporaryRules = [] }) {
  const bmr = calculateBMR(profile);
  if (bmr == null) {
    throw new Error('Complete age, height, and weight in your profile to calculate nutrition targets.');
  }
  const tdee = calculateTDEE(bmr, profile.activity_level);
  const goal = normaliseGoal(profile.goal);
  const rawTarget = profile.calorie_target != null
    ? Number(profile.calorie_target)
    : Math.round(tdee * (1 + goalCalorieMultiplier(goal)));

  const { calories: targetCalories, floor: calorieFloor, wasClamped } = enforceCalorieFloor(
    rawTarget,
    profile.gender
  );

  // Baseline general adult limits (WHO Healthy Diet Fact Sheet, Jan 2026 & DGA 2025-2030)
  let constraints = {
    bmr,
    tdee,
    calories_target: targetCalories,
    calories_floor: calorieFloor,
    calories_floor_applied: wasClamped,
    calories_floor_source: CALORIE_FLOOR_SOURCE,
    calories_min: Math.max(calorieFloor, Math.round(targetCalories * 0.9)),
    calories_max: Math.round(targetCalories * 1.1),
    sodium_max_mg: 2300,
    saturated_fat_max_g: gramsFromPercent(targetCalories, 10, 9),
    added_sugar_max_g: gramsFromPercent(targetCalories, 10, 4),
    added_sugar_note: 'Measured against added_sugar_g only; foods with NULL added_sugar_g are marked unknown.',
    applied_sources: [],
    conflicts: [],
  };

  for (const rule of verifiedRules) {
    constraints = mergeConstraints(constraints, flattenRule(rule, targetCalories, profile));
    if (rule.source_name) {
      constraints.applied_sources.push({
        condition: rule.condition_name,
        source_name: rule.source_name,
        source_url: rule.source_url,
      });
    }
  }

  for (const temp of temporaryRules) {
    constraints = mergeConstraints(constraints, temp.rules);
  }

  // Re-enforce sex-specific calorie floor even after condition merges
  if (constraints.calories_min < calorieFloor) {
    constraints.calories_min = calorieFloor;
    constraints.calories_floor_applied = true;
  }

  return constraints;
}

async function buildConstraints(userId) {
  const { data: profile, error: profileErr } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (profileErr) {
    throw new Error(`Failed to fetch user profile: ${profileErr.message}`);
  }
  if (!profile) {
    throw new Error('User profile not found. Complete onboarding first.');
  }

  const permanentConditions = await getConditionRows(userId);
  const verifiedRules = [];
  for (const row of permanentConditions) {
    const rule = await findConditionRule(row.conditions?.name);
    if (rule) verifiedRules.push(rule);
  }

  const temporaryRules = await getActiveTemporaryRules(userId);
  const constraints = computeConstraintsFromData({ profile, verifiedRules, temporaryRules });

  await saveConstraints(userId, constraints);
  return constraints;
}

async function saveConstraints(userId, constraints) {
  const { error } = await supabase
    .from('user_nutrition_constraints')
    .upsert(
      { user_id: userId, constraints_json: constraints, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );

  if (error) {
    throw new Error(`Failed to save user_nutrition_constraints: ${error.message}`);
  }
}

async function getStoredConstraints(userId) {
  const { data, error } = await supabase
    .from('user_nutrition_constraints')
    .select('constraints_json')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.constraints_json || null;
}

async function recalculateAfterSettingsChange(userId) {
  return buildConstraints(userId);
}

module.exports = {
  ACTIVITY_MULTIPLIERS,
  CALORIE_FLOOR_FEMALE,
  CALORIE_FLOOR_MALE_OR_OTHER,
  CALORIE_FLOOR_SOURCE,
  getMinCalorieFloor,
  enforceCalorieFloor,
  buildConstraints,
  computeConstraintsFromData,
  flattenRule,
  mergeConstraints,
  calculateBMR,
  calculateTDEE,
  normaliseGoal,
  normaliseActivity,
  goalCalorieMultiplier,
  getStoredConstraints,
  saveConstraints,
  recalculateAfterSettingsChange,
  computeConstraints: buildConstraints,
};
