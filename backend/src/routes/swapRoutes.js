// backend/src/routes/swapRoutes.js
// FIXED: Was returning raw `food` records with food_id as new_meal_id.
// The confirm endpoint updates meal_plan_items.meal_id (FK → meals.meal_id).
// Passing a food_id there causes a FK violation.
//
// Now: query the meals table, filter by user constraints and diet preference,
// return real meal records. The new_meal_id is a valid meal_id.

'use strict';

const express          = require('express');
const router           = express.Router();
const { protect }      = require('../middleware/authMiddleware');
const { supabase }     = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');

// ── POST /api/swap/meal ───────────────────────────────────────────────────────
// Returns up to 5 alternative meals suitable for the user.

router.post('/meal', protect, async (req, res) => {
  try {
    const { meal_id, meal_type } = req.body;

    const [constraints, { data: profile }] = await Promise.all([
      buildConstraints(req.user.id),
      supabase.from('user_profiles').select('diet_style, cuisine').eq('id', req.user.id).single(),
    ]);

    const dietStyle = (profile?.diet_style || 'no restriction').toLowerCase();
    const targetType = meal_type || 'lunch';

    // Query real meals matching the meal_type and diet_style
    let query = supabase
      .from('meals')
      .select('*')
      .eq('meal_type', targetType)
      .eq('diet_style', dietStyle)
      .limit(50);

    const { data: meals, error: mealsErr } = await query;
    if (mealsErr) return res.status(500).json({ error: mealsErr.message });

    // Apply constraint filtering at the meal level
    const mealFactor = targetType.includes('snack') ? 0.15 : 0.33;
    const filtered = (meals || []).filter(m => {
      if (m.meal_id === parseInt(meal_id)) return false; // exclude current meal
      if (constraints.carbs_max_g   && m.total_carbs   > constraints.carbs_max_g   * mealFactor) return false;
      if (constraints.sodium_max_mg && m.total_sodium  > constraints.sodium_max_mg * mealFactor) return false;
      if (constraints.fat_max_g     && m.total_fat     > constraints.fat_max_g     * mealFactor) return false;
      return true;
    });

    // Return up to 5 alternatives with structured items[]
    const alternatives = filtered.slice(0, 5).map(m => ({
      new_meal_id:    m.meal_id,      // ← real meal_id, FK-safe
      name:           m.name,
      items:          Array.isArray(m.item_names)
                        ? m.item_names
                        : (m.name || '').split(' + ').map(s => s.trim()),
      total_calories: m.total_calories || 0,
      total_protein:  m.total_protein  || 0,
      total_carbs:    m.total_carbs    || 0,
      total_fat:      m.total_fat      || 0,
      cuisine:        m.cuisine || '',
    }));

    res.json(alternatives);
  } catch (err) {
    console.error('[Swap/meal]', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── POST /api/swap/confirm ────────────────────────────────────────────────────
// Replaces the meal in a plan item. new_meal_id must be a meals.meal_id.

router.post('/confirm', protect, async (req, res) => {
  const { item_id, new_meal_id } = req.body;
  if (!item_id || !new_meal_id) {
    return res.status(400).json({ error: 'item_id and new_meal_id are required' });
  }

  const itemId = parseInt(item_id);
  const mealId = parseInt(new_meal_id);

  if (isNaN(itemId) || isNaN(mealId)) {
    return res.status(400).json({ error: 'Invalid ID format' });
  }

  // Verify the target meal exists
  const { data: targetMeal, error: verifyErr } = await supabase
    .from('meals').select('meal_id').eq('meal_id', mealId).single();

  if (verifyErr || !targetMeal) {
    return res.status(404).json({ error: 'Target meal not found' });
  }

  const { error: updateErr } = await supabase
    .from('meal_plan_items')
    .update({ meal_id: mealId })
    .eq('item_id', itemId);

  if (updateErr) return res.status(500).json({ error: updateErr.message });

  // Log feedback
  await supabase.from('user_meal_feedback').insert({
    user_id: req.user.id,
    meal_id: mealId,
    action:  'swapped',
  });

  res.json({ success: true, message: 'Meal swapped successfully' });
});

module.exports = router;