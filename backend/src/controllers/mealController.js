// controllers/mealController.js
// Schema-corrected: meal_id (not id)

const { generateMealPlan } = require('../services/mealOrchestrator');
const { supabase } = require('../config/supabase');
const { sendSuccess, sendError } = require('../utils/responseHandler');

const mealController = {

  async generatePlan(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        console.warn('[mealController.generatePlan] Missing user ID');
        return sendError(res, 'Not authenticated', 401);
      }

      console.log('[mealController.generatePlan] Starting for user:', userId);
      
      const result = await generateMealPlan(userId);
      
      if (!result) {
        console.error('[mealController.generatePlan] Null result even from safe version');
        return sendError(res, 'Meal plan generation failed', 500);
      }

      console.log('[mealController.generatePlan] Success, generated', result.meals_generated, 'meals');
      return sendSuccess(res, result, 201);
    } catch (err) {
      console.error('[mealController.generatePlan] Error:', err.message, err.stack);
      return sendError(res, err.message || 'Failed to generate plan, try again later', 500);
    }
  },

  async getMeal(req, res) {
    try {
      const { data: meal, error } = await supabase
        .from('meals')
        .select('*')
        .eq('meal_id', req.params.mealId)
        .single();

      if (error || !meal) {
        return sendError(res, 'Meal not found', 404);
      }

      return sendSuccess(res, meal);
    } catch (err) {
      console.error('[mealController.getMeal] Error:', err);
      return sendError(res, 'Failed to fetch meal', 500);
    }
  },

  async getDebugContext(req, res) {
    try {
      const userId = req.user.id;
      
      // 1. Fetch Profile
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      // 2. Fetch Conditions
      const { data: uConds } = await supabase
        .from('user_conditions')
        .select('*, conditions(name)')
        .eq('user_id', userId);

      // 3. Fetch Stored Constraints
      const { data: constraintsRow } = await supabase
        .from('user_nutrition_constraints')
        .select('constraints_json')
        .eq('user_id', userId)
        .maybeSingle();

      // 4. Count available templates
      const { count: templateCount } = await supabase
        .from('meal_templates')
        .select('*', { count: 'exact', head: true });

      const debugData = {
        user_id: userId,
        profile: {
          goal: profile?.goal,
          diet_style: profile?.diet_style,
          cuisine: profile?.cuisine,
          meal_frequency: profile?.meal_frequency,
        },
        conditions: (uConds || []).map(uc => ({
          name: uc.conditions?.name,
          severity: uc.severity
        })),
        constraints: constraintsRow?.constraints_json || {},
        templates_available: templateCount || 0,
        warnings: [
          !profile && 'Profile missing',
          !constraintsRow && 'Nutrition constraints not calculated',
          templateCount === 0 && 'No meal templates found in DB'
        ].filter(Boolean)
      };

      return sendSuccess(res, debugData);
    } catch (err) {
      console.error('[mealController.getDebugContext] Error:', err);
      return sendError(res, err.message, 500);
    }
  }
};

module.exports = mealController;