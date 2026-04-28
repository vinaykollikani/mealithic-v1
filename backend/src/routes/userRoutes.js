const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const supabase = require('../config/supabase'); // ✅ FIXED

router.get('/profile', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const email = req.user.email;

    // -------------------------
    // 1. USER PROFILE
    // -------------------------
    const { data: profile, error: profileErr } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle(); // ✅ safer than single()

    if (profileErr) {
      console.error("Profile fetch error:", profileErr);
    }

    // -------------------------
    // 2. USER CONDITIONS
    // -------------------------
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
          const userCond = uConds.find(
            uc => uc.condition_id === c.condition_id
          );

          return {
            id: c.condition_id,
            name: c.name,
            severity: userCond?.severity || 'moderate'
          };
        });
      }
    }

    // -------------------------
    // 3. FINAL RESPONSE 
    // -------------------------
    const responseData = {
      ...(profile || {}),
      email: email || profile?.email || '',
      conditions
    };

    return res.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('User profile error:', error);

    return res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile'
    });
  }
});

module.exports = router;