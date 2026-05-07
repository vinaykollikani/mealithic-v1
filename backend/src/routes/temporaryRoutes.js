// backend/src/routes/temporaryRoutes.js
const express     = require('express');
const router      = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');



router.post('/activate', protect, async (req, res) => {
  const { condition_id, duration_days, confirmed } = req.body;
  if (!condition_id) return res.status(400).json({ error: 'condition_id is required' });

  let days = parseInt(duration_days);
  if (!days) {
    const { data: t } = await supabase
      .from('temporary_conditions')
      .select('duration_days')
      .eq('condition_id', parseInt(condition_id))
      .single();
    days = t?.duration_days || 3;
  }

  const { data: tempCond, error: fetchError } = await supabase
    .from('temporary_conditions')
    .select('rules_json, preferred_foods, avoid_foods')
    .eq('condition_id', parseInt(condition_id))
    .single();

  if (fetchError) return res.status(500).json({ error: fetchError.message });

  if (!confirmed) {
    return res.json({
      requires_confirmation: true,
      preview: {
        condition_id,
        duration_days: days,
        rules_applied:   tempCond?.rules_json,
        preferred_foods: tempCond?.preferred_foods,
        avoid_foods:     tempCond?.avoid_foods,
        message: 'This will temporarily override your permanent medical diet rules.',
      },
    });
  }

  const activatedAt = new Date();
  const expiresAt   = new Date(activatedAt.getTime() + days * 86400000);

  const activationPayload = {
    user_id:      req.user.id,
    condition_id: parseInt(condition_id),
    activated_at: activatedAt.toISOString(),
    expires_at:   expiresAt.toISOString(),
    start_date:   activatedAt.toISOString().slice(0, 10),
    end_date:     expiresAt.toISOString().slice(0, 10),
    is_active:    true,
  };

  const { error } = await supabase
    .from('user_temporary_conditions')
    .insert(activationPayload);

  if (error) {
    console.error('[temporary.activate] insert failed:', error);
    return res.status(500).json({
      error: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
  }
  res.json({
    success: true,
    message: `Recovery mode activated for ${days} days`,
    expires_at: expiresAt.toISOString(),
    data: activationPayload,
  });
});

router.get('/active', protect, async (req, res) => {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .select(`
      *,
      conditions (
        name,
        category,
        description,
        temporary_conditions (duration_days, rules_json, preferred_foods, avoid_foods)
      )
    `)
    .eq('user_id', req.user.id)
    .eq('is_active', true)
    .gt('expires_at', now)
    .order('expires_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });

  const normalized = (data || []).map((row) => {
    const conditionDetails = row.conditions || null;
    const temporaryDetails = conditionDetails?.temporary_conditions;

    return {
      ...row,
      conditions: conditionDetails
        ? {
            name: conditionDetails.name,
            category: conditionDetails.category,
            description: conditionDetails.description,
          }
        : null,
      temporary_conditions: Array.isArray(temporaryDetails)
        ? temporaryDetails[0] || null
        : temporaryDetails || null,
    };
  });

  res.json(normalized);
});

router.delete('/deactivate/:id', protect, async (req, res) => {
  const { error } = await supabase
    .from('user_temporary_conditions')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Recovery mode deactivated' });
});

// FIX C-05: Added `protect` middleware — was missing before
router.get('/list', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('conditions')
    .select('condition_id, name, description, temporary_conditions(duration_days)')
    .eq('condition_type', 'temporary');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ─── AI TEST ROUTE ────────────────────────────────────────────────────────
// Temporary test route to verify Groq API integration
router.get('/test-ai', async (req, res) => {
  try {
    const { generateAIResponse } = require('../services/groqService');
    
    const response = await generateAIResponse(
      'You are a medical nutrition expert. Respond with exactly 2 sentences about why balanced nutrition matters.',
      { max_tokens: 200 }
    );

    if (!response) {
      return res.json({
        success: false,
        message: 'AI response was null (possible API key issue)',
        status: 'fallback',
      });
    }

    res.json({
      success: true,
      message: 'Groq AI is working',
      response: response.trim(),
      status: 'operational',
    });
  } catch (error) {
    console.error('[test-ai] Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
      status: 'error',
    });
  }
});

module.exports = router;
