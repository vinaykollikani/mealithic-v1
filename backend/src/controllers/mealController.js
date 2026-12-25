'use strict';

const { generateMealPlan } = require('../services/mealOrchestrator');
const { evaluateSafetyScreen } = require('../services/safetyScreenService');
const { supabase } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/responseHandler');

const mealController = {
  async generatePlan(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 'Not authenticated', 401);
      }

      // Clinical contraindication gate: block plan generation if incomplete or flagged
      const safety = await evaluateSafetyScreen(userId);
      if (!safety.allowed) {
        const status = safety.completed ? 403 : 428;
        return res.status(status).json({
          success: false,
          error: safety.message,
          code: safety.completed ? 'CLINICIAN_REQUIRED' : 'SAFETY_SCREEN_REQUIRED',
          reasons: safety.reasons,
        });
      }

      const result = await generateMealPlan(userId);
      if (!result) {
        return sendError(res, 'Meal plan generation failed', 500);
      }

      return sendSuccess(res, result, 201);
    } catch (err) {
      console.error('[mealController.generatePlan] Error:', err.message);
      return sendError(res, err.message || 'Failed to generate plan, try again later', 500);
    }
  },

  async getMeal(req, res) {
    try {
      const mealId = Number.parseInt(req.params.mealId, 10);
      if (!Number.isInteger(mealId) || mealId <= 0) {
        return sendError(res, 'Invalid meal ID', 400);
      }

      const { data: meal, error } = await supabase
        .from('meals')
        .select('*')
        .eq('meal_id', mealId)
        .maybeSingle();

      if (error) return sendError(res, error.message, 500);
      if (!meal) return sendError(res, 'Meal not found', 404);

      return sendSuccess(res, meal);
    } catch (err) {
      console.error('[mealController.getMeal] Error:', err.message);
      return sendError(res, 'Failed to fetch meal', 500);
    }
  },
};

module.exports = mealController;