'use strict';

const { supabase } = require('../config/supabase');

const SEVERITY_ORDER = { mild: 1, moderate: 2, severe: 3 };

function normaliseGoal(rawGoal = '') {
  const goal = String(rawGoal || '').toLowerCase();
  if (goal.includes('loss') || goal.includes('lose') || goal === 'cut') return 'weight_loss';
  if (goal.includes('gain') || goal.includes('bulk') || goal.includes('muscle')) return 'weight_gain';
  return 'maintenance';
}

function goalCalorieMultiplier(goal) {
  if (goal === 'weight_loss') return -0.15;
  if (goal === 'weight_gain') return 0.10;
  return 0;
}

function calculateBMR({ weight_kg, height_cm, age, gender = 'male' }) {
  if (!weight_kg || !height_cm || !age) return 2000;
  const base = 10 * Number(weight_kg) + 6.25 * Number(height_cm) - 5 * Number(age);
  return String(gender).toLowerCase() === 'female' ? base - 161 : base + 5;
}

function calculateTDEE(bmr, activityLevel = 'sedentary') {
  const key = String(activityLevel || '').toLowerCase().replace(/\s+/g, '_');
  const multipliers = {
    sedentary: 1.2,
    light: 1.375,
    lightly_active: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
    extra_active: 1.9,
  };
  return bmr * (multipliers[key] || 1.2);
}

function gramsFromPercent(calories, percent, caloriesPerGram) {
  return Math.round((calories * (Number(percent) / 100)) / caloriesPerGram);
}

function flattenRule(rule, caloriesTarget, profile) {
  const flat = {};
  const macros = rule?.macronutrient_targets || {};
  const micros = rule?.micronutrient_constraints || {};
  const flags = rule?.boolean_flags || {};
  const glycemic = rule?.glycemic_controls || {};

  for (const [key, value] of Object.entries(macros)) {
    if (value == null) continue;

    if (key === 'calories_kcal_per_day' && typeof value === 'object') {
      if (value.min != null) flat.calories_min = Number(value.min);
      if (value.max != null) flat.calories_max = Number(value.max);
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

    if (key === 'protein_g_per_kg' && typeof value === 'object') {
      const weight = Number(profile?.weight_kg || 70);
      if (value.min != null) flat.protein_min_g = Math.round(weight * Number(value.min));
      if (value.max != null) flat.protein_max_g = Math.round(weight * Number(value.max));
      continue;
    }

    if (key === 'fiber_g_per_day' && typeof value === 'object') {
      if (value.min != null) flat.fiber_min_g = Number(value.min);
      if (value.max != null) flat.fiber_max_g = Number(value.max);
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
    if (key.includes('low') || key.includes('gi')) flat.low_gi_only = Boolean(value);
    else flat[key] = value;
  }

  return flat;
}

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
  return merged;
}

async function getConditionRows(userId) {
  const { data, error } = await supabase
    .from('user_conditions')
    .select('condition_id, severity, conditions(condition_id, name, category)')
    .eq('user_id', userId);

  if (error) {
    console.warn('[ruleEngine] user_conditions query failed:', error.message);
    return [];
  }

  return data || [];
}

async function getActiveTemporaryRules(userId) {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .select('severity, expires_at, is_active, conditions(name, temporary_conditions(rules_json))')
    .eq('user_id', userId)
    .eq('is_active', true)
    .gt('expires_at', now);

  if (error) {
    console.warn('[ruleEngine] temporary condition query failed:', error.message);
    return [];
  }

  return (data || []).map(row => {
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
    .maybeSingle();

  if (error) {
    console.warn(`[ruleEngine] condition rule lookup failed for ${conditionName}:`, error.message);
    return null;
  }

  return data || null;
}

async function buildConstraints(userId) {
  const { data: profile, error: profileErr } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (profileErr || !profile) {
    console.warn('[ruleEngine] Profile not found. Using defaults for user:', userId);
    return {
      calories_target: 2000,
      calories_min: 1800,
      calories_max: 2200,
      protein_min_g: 70,
      fiber_min_g: 25,
    };
  }

  const bmr = calculateBMR(profile);
  const tdee = calculateTDEE(bmr, profile.activity_level);
  const goal = normaliseGoal(profile.goal);
  const targetCalories = Number(profile.calorie_target) || Math.round(tdee * (1 + goalCalorieMultiplier(goal)));

  let constraints = {
    calories_target: targetCalories,
    calories_min: Math.round(targetCalories * 0.9),
    calories_max: Math.round(targetCalories * 1.1),
    protein_min_g: Math.round((targetCalories * 0.20) / 4),
    carbs_max_g: Math.round((targetCalories * 0.55) / 4),
    fat_max_g: Math.round((targetCalories * 0.35) / 9),
    fiber_min_g: 25,
    sodium_max_mg: 2300,
  };

  const permanentConditions = await getConditionRows(userId);
  const sortedConditions = [...permanentConditions].sort(
    (a, b) => (SEVERITY_ORDER[String(b.severity || '').toLowerCase()] || 0) -
      (SEVERITY_ORDER[String(a.severity || '').toLowerCase()] || 0)
  );

  for (const row of sortedConditions) {
    const rule = await findConditionRule(row.conditions?.name);
    if (!rule) continue;
    constraints = mergeConstraints(constraints, flattenRule(rule, targetCalories, profile));
  }

  const temporaryRules = await getActiveTemporaryRules(userId);
  for (const row of temporaryRules) {
    constraints = mergeConstraints(constraints, row.rules);
  }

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

  if (error) console.warn('[ruleEngine] saveConstraints failed:', error.message);
}

async function getStoredConstraints(userId) {
  const { data } = await supabase
    .from('user_nutrition_constraints')
    .select('constraints_json')
    .eq('user_id', userId)
    .maybeSingle();
  return data?.constraints_json || null;
}

async function recalculateAfterSettingsChange(userId) {
  return buildConstraints(userId);
}

module.exports = {
  buildConstraints,
  calculateBMR,
  calculateTDEE,
  normaliseGoal,
  getStoredConstraints,
  saveConstraints,
  recalculateAfterSettingsChange,
  computeConstraints: buildConstraints,
};
