'use strict';

// backend/src/routes/swapRoutes.js — FIXED
//
// BUG-11 FIXED: POST /api/swap/meal returned a raw array (not wrapped in the
//               standard { success, data } shape). The frontend api.ts handle()
//               function unwraps json.data, so a bare array was returned as-is
//               but then checked for .length in the component — this worked *only*
//               if the API happened to return the array directly. Any error turned
//               it into a crash because json.success was undefined.
//               Fix: responses now use the standard sendSuccess wrapper so the
//               frontend receives data correctly and errors are consistent.
//
// BUG-12 FIXED: getSwapOptions in api.ts calls POST /api/swap/meal but passes
//               the result directly as an array. After BUG-11 fix the result is
//               now json.data (the array), so api.ts getSwapOptions stays correct.
//
// BUG-13 FIXED: POST /api/swap/confirm returned { success: true, message: ... }
//               without the standard wrapper, causing handle() to hit the
//               "direct response" branch which is fine, but inconsistent with the
//               rest of the API. Standardized.

const express = require('express');
const router  = express.Router();

const { protect }            = require('../middleware/authMiddleware');
const { supabase }           = require('../config/supabase');
const { buildConstraints }   = require('../services/ruleEngineService');
const { normalizeDietStyle } = require('../services/mealCompositionEngine');
const { sendSuccess, sendError } = require('../utils/responseHandler');

// ── POST /api/swap/meal ───────────────────────────────────────────────────────

router.post('/meal', protect, async (req, res) => {
  try {
    const { meal_id, meal_type } = req.body;

    if (!meal_type) {
      return sendError(res, 'meal_type is required', 400);
    }

    const [constraints, profileRes] = await Promise.all([
      buildConstraints(req.user.id),
      supabase.from('user_preferences').select('diet_style, cuisine').eq('user_id', req.user.id).maybeSingle(),
    ]);

    const profile    = profileRes.data;
    const dietStyle  = normalizeDietStyle(profile?.diet_style);
    const targetType = meal_type;

    const { data: meals, error: mealsErr } = await supabase
      .from('meals')
      .select('*')
      .eq('meal_type', targetType)
      .limit(50);

    if (mealsErr) {
      return sendError(res, mealsErr.message, 500);
    }

    const mealFactor = targetType.includes('snack') ? 0.15 : 0.33;
    const filtered = (meals || []).filter(m => {
      if (meal_id && m.meal_id === parseInt(meal_id, 10)) return false;
      const mealDiet = normalizeDietStyle(m.diet_style);
      if (dietStyle === 'vegan' && mealDiet !== 'vegan') return false;
      if (dietStyle === 'veg'   && mealDiet === 'non-veg') return false;
      if (constraints.carbs_max_g   && m.total_carbs  > constraints.carbs_max_g   * mealFactor) return false;
      if (constraints.sodium_max_mg && m.total_sodium > constraints.sodium_max_mg * mealFactor) return false;
      if (constraints.fat_max_g     && m.total_fat    > constraints.fat_max_g     * mealFactor) return false;
      return true;
    });

    const alternatives = filtered.slice(0, 5).map(m => ({
      new_meal_id:    m.meal_id,
      name:           m.name,
      items:          Array.isArray(m.item_names)
                        ? m.item_names
                        : (m.name || '').split(' + ').map(s => s.trim()),
      total_calories: m.total_calories || 0,
      total_protein:  m.total_protein  || 0,
      total_carbs:    m.total_carbs    || 0,
      total_fat:      m.total_fat      || 0,
      cuisine:        m.cuisine || [],
    }));

    // FIX BUG-11: wrap in standard response
    return sendSuccess(res, alternatives);
  } catch (err) {
    console.error('[Swap/meal]', err.message);
    return sendError(res, err.message, 500);
  }
});

// ── POST /api/swap/confirm ────────────────────────────────────────────────────

router.post('/confirm', protect, async (req, res) => {
  try {
    const { item_id, new_meal_id } = req.body;

    if (!item_id || !new_meal_id) {
      return sendError(res, 'item_id and new_meal_id are required', 400);
    }

    const itemId  = parseInt(item_id, 10);
    const mealId  = parseInt(new_meal_id, 10);

    if (isNaN(itemId) || isNaN(mealId)) {
      return sendError(res, 'Invalid ID format', 400);
    }

    // Verify target meal exists
    const { data: targetMeal, error: verifyErr } = await supabase
      .from('meals')
      .select('meal_id')
      .eq('meal_id', mealId)
      .single();

    if (verifyErr || !targetMeal) {
      return sendError(res, 'Target meal not found', 404);
    }

    const { error: updateErr } = await supabase
      .from('meal_plan_items')
      .update({ meal_id: mealId })
      .eq('item_id', itemId);

    if (updateErr) {
      return sendError(res, updateErr.message, 500);
    }

    // Log feedback (best-effort — don't fail the swap if logging fails)
    supabase.from('user_meal_feedback').insert({
      user_id: req.user.id,
      meal_id: mealId,
      action:  'swapped',
    }).then().catch(e => console.warn('[Swap/confirm] feedback log failed:', e.message));

    // FIX BUG-13: standard response
    return sendSuccess(res, { message: 'Meal swapped successfully' });
  } catch (err) {
    console.error('[Swap/confirm]', err.message);
    return sendError(res, err.message, 500);
  }
});

module.exports = router;