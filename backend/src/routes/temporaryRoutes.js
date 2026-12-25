'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { recalculateAfterSettingsChange } = require('../services/userSettingsService');
const { sendSuccess, sendError } = require('../utils/responseHandler');

// Note: GET /api/temporary/test-ai (unauthenticated) was removed.
// Only temporary conditions marked is_supported = true are exposed or activatable.

router.post('/activate', protect, async (req, res) => {
  try {
    const conditionId = Number.parseInt(req.body?.condition_id, 10);
    const confirmed = Boolean(req.body?.confirmed);

    if (!Number.isInteger(conditionId) || conditionId <= 0) {
      return sendError(res, 'Valid condition_id is required', 400);
    }

    const { data: conditionRow, error: condErr } = await supabase
      .from('conditions')
      .select('condition_id, name, condition_type, is_supported')
      .eq('condition_id', conditionId)
      .eq('condition_type', 'temporary')
      .eq('is_supported', true)
      .maybeSingle();

    if (condErr) return sendError(res, condErr.message, 500);
    if (!conditionRow) {
      return sendError(res, 'Temporary condition is not supported or does not exist', 404);
    }

    const { data: tempCond, error: fetchError } = await supabase
      .from('temporary_conditions')
      .select('duration_days, rules_json, preferred_foods, avoid_foods')
      .eq('condition_id', conditionId)
      .maybeSingle();

    if (fetchError) return sendError(res, fetchError.message, 500);
    if (!tempCond) {
      return sendError(res, 'No verified rule data found for this temporary condition', 404);
    }

    let days = req.body?.duration_days !== undefined
      ? Number.parseInt(req.body.duration_days, 10)
      : tempCond.duration_days;

    if (!Number.isInteger(days) || days < 1 || days > 30) {
      return sendError(res, 'duration_days must be an integer between 1 and 30', 400);
    }

    if (!confirmed) {
      return sendSuccess(res, {
        requires_confirmation: true,
        preview: {
          condition_id: conditionId,
          name: conditionRow.name,
          duration_days: days,
          rules_applied: tempCond.rules_json,
          preferred_foods: tempCond.preferred_foods,
          avoid_foods: tempCond.avoid_foods,
          message: 'This will temporarily adjust your nutrition constraints until expiry.',
        },
      });
    }

    const activatedAt = new Date();
    const expiresAt = new Date(activatedAt.getTime() + days * 86400000);

    const { data: inserted, error } = await supabase
      .from('user_temporary_conditions')
      .insert({
        user_id: req.user.id,
        condition_id: conditionId,
        activated_at: activatedAt.toISOString(),
        expires_at: expiresAt.toISOString(),
        start_date: activatedAt.toISOString().slice(0, 10),
        end_date: expiresAt.toISOString().slice(0, 10),
        is_active: true,
      })
      .select()
      .single();

    if (error) return sendError(res, error.message, 500);

    await recalculateAfterSettingsChange(req.user.id);

    return sendSuccess(res, {
      message: `Temporary condition activated for ${days} days`,
      expires_at: expiresAt.toISOString(),
      item: inserted,
    }, 201);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

router.get('/active', protect, async (req, res) => {
  try {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('user_temporary_conditions')
      .select(`
        *,
        conditions (
          name,
          category,
          description,
          is_supported,
          temporary_conditions (duration_days, rules_json, preferred_foods, avoid_foods)
        )
      `)
      .eq('user_id', req.user.id)
      .eq('is_active', true)
      .gt('expires_at', now)
      .order('expires_at', { ascending: true });

    if (error) return sendError(res, error.message, 500);

    const normalized = (data || [])
      .filter(row => row.conditions?.is_supported === true)
      .map((row) => {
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

    return sendSuccess(res, normalized);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

router.delete('/deactivate/:id', protect, async (req, res) => {
  try {
    const rowId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(rowId) || rowId <= 0) {
      return sendError(res, 'Valid numeric id is required', 400);
    }

    const { data, error } = await supabase
      .from('user_temporary_conditions')
      .delete()
      .eq('id', rowId)
      .eq('user_id', req.user.id)
      .select('id');

    if (error) return sendError(res, error.message, 500);
    if (!data || data.length === 0) {
      return sendError(res, 'Active temporary condition not found', 404);
    }

    await recalculateAfterSettingsChange(req.user.id);
    return sendSuccess(res, { message: 'Temporary condition deactivated' });
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

router.get('/list', protect, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('conditions')
      .select('condition_id, name, description, temporary_conditions(duration_days)')
      .eq('condition_type', 'temporary')
      .eq('is_supported', true);

    if (error) return sendError(res, error.message, 500);
    return sendSuccess(res, data || []);
  } catch (err) {
    return sendError(res, err.message, 500);
  }
});

module.exports = router;
