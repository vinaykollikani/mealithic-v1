// backend/src/routes/nutritionRoutes.js
const express     = require('express');
const router      = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');

router.get('/explanation', protect, async (req, res) => {
  try {
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ error: 'User profile not found' });
    }

    const { data: userConditions } = await supabase
      .from('user_conditions')
      .select('*, conditions(name, category)')
      .eq('user_id', req.user.id);

    const now = new Date().toISOString();
    const { data: activeTempConditions } = await supabase
      .from('user_temporary_conditions')
      .select('*, conditions(name, temporary_conditions(rules_json))')
      .eq('user_id', req.user.id)
      .gt('expires_at', now);

    const constraints = await buildConstraints(req.user.id);

    // FIX M-02: Use Mifflin-St Jeor (same as ruleEngineService)
    const bmr = profile.bmr || calculateBMR_MifflinStJeor(
      profile.weight_kg, profile.height_cm, profile.age, profile.gender
    );

    const activityMultipliers = {
      sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, 'very active': 1.9,
    };

    const tdee = bmr * (activityMultipliers[profile.activity_level] || 1.55);
    let baseCalories = Math.round(tdee);
    let adjustedCalories = baseCalories;
    const adjustments = [];

    if (profile.goal === 'weight_loss') {
      // FIX M-02: Use 25% (matching ruleEngineService * 0.75)
      const deficit = Math.round(baseCalories * 0.25);
      adjustedCalories -= deficit;
      adjustments.push({
        name: 'Weight Loss Goal (25% deficit)',
        impact: -deficit,
        explanation: 'To lose ~0.5–1 kg per week, we reduced your TDEE by 25%',
      });
    } else if (profile.goal === 'muscle_gain') {
      // FIX M-02: Use 10% (matching ruleEngineService * 1.10)
      const surplus = Math.round(baseCalories * 0.10);
      adjustedCalories += surplus;
      adjustments.push({
        name: 'Muscle Gain Goal (10% surplus)',
        impact: +surplus,
        explanation: 'To support muscle growth, we added a 10% caloric surplus',
      });
    }

    if (activeTempConditions && activeTempConditions.length > 0) {
      activeTempConditions.forEach((tempCond) => {
        adjustments.push({
          name: `Active Recovery: ${tempCond.conditions?.name}`,
          impact: 0,
          explanation: 'Dietary rules have been temporarily adjusted for this condition',
        });
      });
    }

    const macroBreakdown = {
      protein: {
        percentage: 30,
        grams: Math.round((adjustedCalories * 0.3) / 4),
        calories: Math.round(adjustedCalories * 0.3),
        explanation: 'High-quality proteins for muscle maintenance and satiety',
      },
      carbohydrates: {
        percentage: 40,
        grams: Math.round((adjustedCalories * 0.4) / 4),
        calories: Math.round(adjustedCalories * 0.4),
        explanation: 'Complex carbs for sustained energy and fiber',
      },
      fat: {
        percentage: 30,
        grams: Math.round((adjustedCalories * 0.3) / 9),
        calories: Math.round(adjustedCalories * 0.3),
        explanation: 'Healthy fats for hormone balance and nutrient absorption',
      },
    };

    const explanation = {
      base_calculation: {
        bmr,
        bmr_formula: 'Mifflin-St Jeor (age, weight, height, gender)',
        activity_level: profile.activity_level,
        activity_multiplier: activityMultipliers[profile.activity_level] || 1.55,
        tdee: baseCalories,
        explanation: `Your BMR is ${bmr} kcal/day. With a ${profile.activity_level} activity level, your TDEE is ${baseCalories} kcal/day.`,
      },
      adjustments,
      final_calorie_target: adjustedCalories,
      macro_distribution: macroBreakdown,
      active_conditions: (userConditions || []).map(uc => ({
        name:     uc.conditions?.name,
        category: uc.conditions?.category,
        severity: uc.severity,
      })),
      active_temporary_conditions: (activeTempConditions || []).map(atc => ({
        name: atc.conditions?.name,
      })),
      dietary_constraints: {
        max_sodium_mg:  constraints?.sodium_max_mg  || 'No limit',
        max_sugar_g:    constraints?.sugar_max_g    || 'No specific limit',
        max_carbs_g:    constraints?.carbs_max_g    || 'No specific limit',
        max_fat_g:      constraints?.fat_max_g      || 'No specific limit',
        min_protein_g:  constraints?.protein_min_g  || 'No specific minimum',
        min_fiber_g:    constraints?.fiber_min_g    || 'No specific minimum',
      },
    };

    res.json(explanation);
  } catch (err) {
    console.error('Nutrition explanation error:', err);
    res.status(500).json({ error: err.message });
  }
});

// FIX M-02: Mifflin-St Jeor (matches ruleEngineService.js)
function calculateBMR_MifflinStJeor(weight, height, age, gender) {
  const base = (10 * weight) + (6.25 * height) - (5 * age);
  return Math.round((gender || '').toLowerCase() === 'male' ? base + 5 : base - 161);
}

module.exports = router;