'use strict';

const express = require('express');
const router = express.Router();

const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');
const { evaluateSafetyScreen } = require('../services/safetyScreenService');
const { normalizeDietStyle } = require('../services/mealCompositionEngine');
const { sendSuccess, sendError } = require('../utils/responseHandler');

function fitsMealConstraints(meal, dietStyle, constraints, mealType) {
  const mealDiet = normalizeDietStyle(meal.diet_style);
  if (dietStyle === 'vegan' && mealDiet !== 'vegan') return false;
  if (dietStyle === 'veg' && mealDiet === 'non-veg') return false;

  const mealFactor = String(mealType || '').includes('snack') ? 0.15 : 0.33;
  if (constraints.carbs_max_g != null && Number(meal.total_carbs || 0) > constraints.carbs_max_g * mealFactor) {
    return false;
  }
  if (constraints.sodium_max_mg != null && Number(meal.total_sodium || 0) > constraints.sodium_max_mg * mealFactor) {
    return false;
  }
  if (constraints.fat_max_g != null && Number(meal.total_fat || 0) > constraints.fat_max_g * mealFactor) {
    return false;
  }
  // Never substitute total sugar_g for added_sugar_g; only enforce cap when added sugar is known
  if (
    constraints.added_sugar_max_g != null &&
    meal.total_added_sugar != null &&
    Number(meal.total_added_sugar) > constraints.added_sugar_max_g * mealFactor
  ) {
    return false;
  }
  return true;
}

// ── POST /api/swap/meal ───────────────────────────────────────────────────────
router.post('/meal', protect, async (req, res) => {
  try {
    const { meal_id, meal_type } = req.body || {};

    if (!meal_type || typeof meal_type !== 'string') {
      return sendError(res, 'meal_type is required', 400);
    }

    const safety = await evaluateSafetyScreen(req.user.id);
    if (!safety.allowed) {
      return res.status(safety.completed ? 403 : 428).json({
        success: false,
        error: safety.message,
        code: safety.completed ? 'CLINICIAN_REQUIRED' : 'SAFETY_SCREEN_REQUIRED',
        reasons: safety.reasons,
      });
    }

    // FIX: read diet_style and cuisine from user_profiles (not user_preferences)
    const [constraints, profileRes] = await Promise.all([
      buildConstraints(req.user.id),
      supabase.from('user_profiles').select('diet_style, cuisine').eq('id', req.user.id).maybeSingle(),
    ]);

    if (profileRes.error) return sendError(res, profileRes.error.message, 500);

    const dietStyle = normalizeDietStyle(profileRes.data?.diet_style);
    const currentMealId = meal_id != null ? Number.parseInt(meal_id, 10) : null;

    const { data: meals, error: mealsErr } = await supabase
      .from('meals')
      .select('*')
      .eq('meal_type', meal_type)
      .limit(100);

    if (mealsErr) return sendError(res, mealsErr.message, 500);

    const filtered = (meals || []).filter(m => {
      if (currentMealId && m.meal_id === currentMealId) return false;
      return fitsMealConstraints(m, dietStyle, constraints, meal_type);
    });

    const alternatives = filtered.slice(0, 5).map(m => ({
      new_meal_id: m.meal_id,
      name: m.name,
      items: Array.isArray(m.item_names)
        ? m.item_names
        : (m.name || '').split(' + ').map(s => s.trim()).filter(Boolean),
      total_calories: m.total_calories || 0,
      total_protein: m.total_protein || 0,
      total_carbs: m.total_carbs || 0,
      total_fat: m.total_fat || 0,
      total_sodium: m.total_sodium || 0,
      total_added_sugar: m.total_added_sugar ?? null, // null = unknown
      cuisine: m.cuisine || '',
    }));

    return sendSuccess(res, alternatives);
  } catch (err) {
    console.error('[Swap/meal]', err.message);
    return sendError(res, err.message, 500);
  }
});

// ── POST /api/swap/confirm ────────────────────────────────────────────────────
router.post('/confirm', protect, async (req, res) => {
  try {
    const itemId = Number.parseInt(req.body?.item_id, 10);
    const mealId = Number.parseInt(req.body?.new_meal_id, 10);

    if (!Number.isInteger(itemId) || itemId <= 0 || !Number.isInteger(mealId) || mealId <= 0) {
      return sendError(res, 'Valid numeric item_id and new_meal_id are required', 400);
    }

    // FIX IDOR: verify meal_plan_items belongs to a meal_plan owned by req.user.id
    const { data: planItem, error: itemErr } = await supabase
      .from('meal_plan_items')
      .select('item_id, plan_id, meal_type, meal_plans!inner(user_id)')
      .eq('item_id', itemId)
      .maybeSingle();

    if (itemErr) return sendError(res, itemErr.message, 500);
    if (!planItem) {
      return sendError(res, 'Meal plan item not found', 404);
    }
    if (planItem.meal_plans?.user_id !== req.user.id) {
      return sendError(res, 'Forbidden: you do not own this meal plan item', 403);
    }

    // Verify target meal exists and satisfies user diet/constraints
    const { data: targetMeal, error: verifyErr } = await supabase
      .from('meals')
      .select('*')
      .eq('meal_id', mealId)
      .maybeSingle();

    if (verifyErr) return sendError(res, verifyErr.message, 500);
    if (!targetMeal) return sendError(res, 'Target meal not found', 404);

    const [constraints, profileRes] = await Promise.all([
      buildConstraints(req.user.id),
      supabase.from('user_profiles').select('diet_style').eq('id', req.user.id).maybeSingle(),
    ]);
    const dietStyle = normalizeDietStyle(profileRes.data?.diet_style);

    if (!fitsMealConstraints(targetMeal, dietStyle, constraints, planItem.meal_type)) {
      return sendError(res, 'Selected meal does not meet your diet style or condition limits', 400);
    }

    let freshPortions = null;
    const fids = String(targetMeal.food_ids || '').split(',').map(s => Number.parseInt(s.trim(), 10)).filter(n => Number.isInteger(n) && n > 0);
    if (fids.length > 0) {
      const { portionBoundsForFood, computeScaledFoodPortion } = require('../services/portionScaler');
      const { data: foods } = await supabase.from('foods').select('*').in('food_id', fids);
      if (Array.isArray(foods) && foods.length > 0) {
        freshPortions = foods.map(f => computeScaledFoodPortion(f, portionBoundsForFood(f).base));
      }
    }

    const { error: updateErr } = await supabase
      .from('meal_plan_items')
      .update({ meal_id: mealId, food_portions: freshPortions, portion_scale: 1 })
      .eq('item_id', itemId);

    if (updateErr) return sendError(res, updateErr.message, 500);

    // Best-effort feedback log
    const { error: fbErr } = await supabase.from('user_meal_feedback').insert({
      user_id: req.user.id,
      meal_id: mealId,
      action: 'swapped',
    });
    if (fbErr) console.warn('[Swap/confirm] feedback log failed:', fbErr.message);

    return sendSuccess(res, { message: 'Meal swapped successfully' });
  } catch (err) {
    console.error('[Swap/confirm]', err.message);
    return sendError(res, err.message, 500);
  }
});

module.exports = router;