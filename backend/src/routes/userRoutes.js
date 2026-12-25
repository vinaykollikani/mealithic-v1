'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');

router.get('/profile', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const email = req.user.email;

    const [
      { data: profile, error: profileErr },
      { data: safetyScreen, error: safetyErr },
      { data: preferences, error: prefErr },
      { data: uConds, error: condErr },
    ] = await Promise.all([
      supabase.from('user_profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_safety_screen').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_conditions').select('condition_id, severity, conditions(condition_id, name, category, is_supported)').eq('user_id', userId),
    ]);

    if (profileErr) return res.status(500).json({ success: false, error: profileErr.message });
    if (safetyErr) return res.status(500).json({ success: false, error: safetyErr.message });
    if (prefErr) return res.status(500).json({ success: false, error: prefErr.message });
    if (condErr) return res.status(500).json({ success: false, error: condErr.message });

    const conditions = (uConds || [])
      .filter(uc => uc.conditions?.is_supported !== false)
      .map(uc => ({
        id: uc.condition_id,
        name: uc.conditions?.name || '',
        category: uc.conditions?.category || '',
        severity: uc.severity || 'moderate',
      }));

    let constraints = null;
    if (profile) {
      constraints = await buildConstraints(userId);
    }

    return res.json({
      success: true,
      data: {
        user: {
          id: userId,
          email: email || '',
        },
        profile: profile || null,
        preferences: preferences || null,
        safety_screen: safetyScreen || null,
        conditions,
        constraints,
      },
    });
  } catch (error) {
    console.error('[userRoutes] GET /profile error:', error.message);
    return res.status(500).json({ success: false, error: 'Failed to fetch user profile' });
  }
});

module.exports = router;