'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const {
  ACTIVITY_MULTIPLIERS,
  CALORIE_FLOOR_SOURCE,
  buildConstraints,
  calculateBMR,
  calculateTDEE,
  enforceCalorieFloor,
  goalCalorieMultiplier,
  normaliseActivity,
  normaliseGoal,
} = require('../services/ruleEngineService');

router.get('/explanation', protect, async (req, res) => {
  try {
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', req.user.id)
      .maybeSingle();

    if (profileError) return res.status(500).json({ success: false, error: profileError.message });
    if (!profile) {
      return res.status(404).json({ success: false, error: 'User profile not found' });
    }

    const [{ data: userConditions }, { data: activeTempConditions }] = await Promise.all([
      supabase
        .from('user_conditions')
        .select('severity, conditions(name, category, is_supported)')
        .eq('user_id', req.user.id),
      supabase
        .from('user_temporary_conditions')
        .select('expires_at, conditions(name, is_supported)')
        .eq('user_id', req.user.id)
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString()),
    ]);

    const constraints = await buildConstraints(req.user.id);
    const bmr = calculateBMR(profile);
    const actKey = normaliseActivity(profile.activity_level);
    const mult = ACTIVITY_MULTIPLIERS[actKey] || 1.55;
    const tdee = calculateTDEE(bmr, actKey);
    const goal = normaliseGoal(profile.goal);
    const goalPct = goalCalorieMultiplier(goal);
    const rawTarget = Math.round(tdee * (1 + goalPct));
    const floored = enforceCalorieFloor(
      profile.calorie_target != null ? profile.calorie_target : rawTarget,
      profile.gender
    );

    const adjustments = [];
    if (goal === 'weight_loss') {
      const impact = Math.round(tdee * goalPct);
      adjustments.push({
        name: 'Weight Loss Goal (15% deficit)',
        impact,
        explanation: 'Reduces estimated TDEE by 15%, clamped to the sex-specific safe minimum floor.',
      });
    } else if (goal === 'muscle_gain') {
      const impact = Math.round(tdee * goalPct);
      adjustments.push({
        name: 'Muscle Gain Goal (10% surplus)',
        impact,
        explanation: 'Adds a 10% energy surplus above estimated TDEE.',
      });
    }
    if (floored.wasClamped) {
      adjustments.push({
        name: 'Safe Minimum Calorie Floor Applied',
        impact: floored.calories - rawTarget,
        explanation: `Target raised to ${floored.floor} kcal/day minimum (${CALORIE_FLOOR_SOURCE.source_name}).`,
      });
    }

    const supportedConditions = (userConditions || []).filter(uc => uc.conditions?.is_supported === true);
    const supportedTemp = (activeTempConditions || []).filter(tc => tc.conditions?.is_supported === true);

    return res.json({
      success: true,
      data: {
        base_calculation: {
          bmr,
          bmr_formula: 'Mifflin-St Jeor',
          activity_level: actKey,
          activity_multiplier: mult,
          tdee,
          explanation: `BMR is ${bmr} kcal/day. At ${actKey} activity (×${mult}), estimated TDEE is ${tdee} kcal/day.`,
        },
        adjustments,
        final_calorie_target: constraints.calories_target,
        calorie_floor: floored.floor,
        calorie_floor_source: CALORIE_FLOOR_SOURCE,
        active_conditions: supportedConditions.map(uc => ({
          name: uc.conditions?.name,
          category: uc.conditions?.category,
          severity: uc.severity,
        })),
        active_temporary_conditions: supportedTemp.map(tc => ({
          name: tc.conditions?.name,
          expires_at: tc.expires_at,
        })),
        dietary_constraints: {
          sodium_max_mg: constraints.sodium_max_mg ?? null,
          sodium_ideal_max_mg: constraints.sodium_ideal_max_mg ?? null,
          potassium_min_mg: constraints.potassium_min_mg ?? null,
          potassium_max_mg: constraints.potassium_max_mg ?? null,
          fiber_min_g: constraints.fiber_min_g ?? null,
          fat_max_g: constraints.fat_max_g ?? null,
          saturated_fat_max_g: constraints.saturated_fat_max_g ?? null,
          cholesterol_max_mg: constraints.cholesterol_max_mg ?? null,
          protein_min_g: constraints.protein_min_g ?? null,
          protein_max_g: constraints.protein_max_g ?? null,
          added_sugar_max_g: constraints.added_sugar_max_g ?? null,
          conflicts: constraints.conflicts || [],
        },
        sources: constraints.applied_sources || [],
      },
    });
  } catch (err) {
    console.error('[nutritionRoutes] error:', err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;