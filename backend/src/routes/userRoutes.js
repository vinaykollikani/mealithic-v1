const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase'); // FIX: named import, not default
const { buildConstraints } = require('../services/ruleEngineService');

router.get('/profile', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const email  = req.user.email;

    // ── 1. USER PROFILE ──────────────────────────────────
    const { data: profile, error: profileErr } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)   // PK is `id` (uuid from auth.users)
      .maybeSingle();

    if (profileErr) {
      console.error('Profile fetch error:', profileErr);
    }

    // ── 2. USER CONDITIONS ───────────────────────────────
    let conditions = [];

    const { data: uConds } = await supabase
      .from('user_conditions')
      .select('condition_id, severity')
      .eq('user_id', userId);

    if (uConds?.length) {
      const condIds = uConds.map(c => c.condition_id);

      const { data: condData } = await supabase
        .from('conditions')
        .select('condition_id, name')
        .in('condition_id', condIds);

      if (condData) {
        conditions = condData.map(c => {
          const userCond = uConds.find(uc => uc.condition_id === c.condition_id);
          return {
            id:       c.condition_id,
            name:     c.name,
            severity: userCond?.severity || 'moderate',
          };
        });
      }
    }

    // ── 3. USER CONSTRAINTS ──────────────────────────────
    let constraints = {};
    try {
      constraints = await buildConstraints(userId);
    } catch (err) {
      console.warn('[userRoutes] buildConstraints failed:', err.message);
      constraints = {
        calories_target: 2000,
        calories_min: 1800,
        calories_max: 2200,
        protein_min_g: 70,
        fiber_min_g: 25,
      };
    }

    // ── 4. RESPONSE ──────────────────────────────────────
    return res.json({
      success: true,
      data: {
        user: {
          id: userId,
          email: email || profile?.email || '',
        },
        profile: profile || {},
        conditions,
        constraints,
      },
    });

  } catch (error) {
    console.error('User profile error:', error);
    return res.status(500).json({ success: false, error: 'Failed to fetch user profile' });
  }
});

// ── DEBUG ENDPOINT ───────────────────────────────────────────────
// ✅ NEW: /api/user/debug/meal-context
// Shows everything used in meal generation for debugging

router.get('/debug/meal-context', protect, async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Fetch all conditions
    let conditions = [];
    let normalizedConditions = [];

    const { data: uConds } = await supabase
      .from('user_conditions')
      .select('condition_id, severity')
      .eq('user_id', userId);

    if (uConds?.length) {
      const condIds = uConds.map(c => c.condition_id);

      const { data: condData } = await supabase
        .from('conditions')
        .select('condition_id, name')
        .in('condition_id', condIds);

      if (condData) {
        conditions = condData.map(c => {
          const userCond = uConds.find(uc => uc.condition_id === c.condition_id);
          return {
            id:       c.condition_id,
            name:     c.name,
            severity: userCond?.severity || 'moderate',
          };
        });

        // Normalize for internal use (lowercase, underscore)
        normalizedConditions = conditions.map(c => ({
          ...c,
          key: `has_${c.name.toLowerCase().replace(/\s+/g, '_')}`,
        }));
      }
    }

    // 2. Fetch constraints
    let constraints = {};
    try {
      constraints = await buildConstraints(userId);
    } catch (err) {
      console.warn('[debug] buildConstraints failed:', err.message);
    }

    // 3. Fetch profile for preferences
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('diet_style, cuisine, goal, activity_level')
      .eq('id', userId)
      .maybeSingle();

    // 4. Count meal templates (total vs filtered)
    const { data: allTemplates, error: templatesErr } = await supabase
      .from('meal_templates')
      .select('id', { count: 'exact' });

    const totalTemplates = !templatesErr ? (allTemplates?.length || 0) : 0;

    // 5. Try to count templates after diet_style filter
    let filteredTemplates = 0;
    if (profile?.diet_style) {
      const { data: filtered } = await supabase
        .from('meal_templates')
        .select('id', { count: 'exact' })
        .eq('diet_style', profile.diet_style);
      filteredTemplates = filtered?.length || 0;
    }

    const rejectedTemplates = totalTemplates - filteredTemplates;

    // 6. Compile debug context
    const debugContext = {
      user_id: userId,
      timestamp: new Date().toISOString(),
      
      // Conditions
      conditions_count: conditions.length,
      conditions: conditions,
      normalized_conditions: normalizedConditions,
      
      // Constraints
      constraints,
      
      // User preferences
      user_preferences: {
        diet_style: profile?.diet_style || 'not_set',
        cuisine: profile?.cuisine || 'not_set',
        goal: profile?.goal || 'not_set',
        activity_level: profile?.activity_level || 'not_set',
      },
      
      // Template info
      templates: {
        total_count: totalTemplates,
        after_diet_filter: filteredTemplates,
        rejected_count: rejectedTemplates,
      },

      // Warnings
      warnings: [
        !conditions.length && '⚠️ No conditions set',
        !constraints.calories_target && '⚠️ No constraints computed',
        filteredTemplates < 3 && '⚠️ Very few templates after filtering',
        !profile?.diet_style && '⚠️ Diet style not set',
      ].filter(Boolean),
    };

    return res.json({
      success: true,
      data: debugContext,
    });

  } catch (error) {
    console.error('[debug/meal-context] Error:', error);
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

module.exports = router;