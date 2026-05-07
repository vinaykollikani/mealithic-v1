// controllers/MealPlanController.js
// Schema-corrected: plan_id (not id), meal_id (not id)
'use strict';

const { generateMealPlan } = require('../services/mealOrchestrator');
const { supabase } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/responseHandler');

const MealPlanController = {

  async createPlan(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 'User not authenticated', 401);
      }

      const result = await generateMealPlan(userId);
      return sendSuccess(res, result, 201);
    } catch (err) {
      console.error('[MealPlanController.createPlan]', err.message);
      return sendError(res, err, 500);
    }
  },

  async getLatestPlan(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 'User not authenticated', 401);
      }

      const { data: plan, error } = await supabase
        .from('meal_plans')
        .select('plan_id, created_at, calorie_target, start_date, end_date')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('[MealPlanController.getLatestPlan] Query error:', error.message);
        return sendError(res, 'Failed to fetch plan', 500);
      }

      if (!plan) {
        return sendError(res, 'No meal plan found', 404);
      }

      const { count } = await supabase
        .from('meal_plan_items')
        .select('item_id', { count: 'exact', head: true })
        .eq('plan_id', plan.plan_id);

      return sendSuccess(res, {
        plan_id: plan.plan_id,
        meals_generated: count || 0,
        target_calories: plan.calorie_target,
        created_at: plan.created_at,
        start_date: plan.start_date,
        end_date: plan.end_date,
      });
    } catch (err) {
      console.error('[MealPlanController.getLatestPlan]', err.message);
      return sendError(res, err, 500);
    }
  },
};

module.exports = MealPlanController;