'use strict';

const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabase');
const mealController = require('../controllers/mealController');
const MealPlanController = require('../controllers/MealPlanController');
const { summarizePlan, evaluateDailyWarnings } = require('../services/mealOrchestrator');
const { mealGenLimiter } = require('../middleware/rateLimiter');
const { sendSuccess, sendError, asyncHandler } = require('../utils/responseHandler');

const authModule = require('../middleware/authMiddleware');
const authenticateUser =
  typeof authModule === 'function' ? authModule :
  authModule.protect || authModule.authenticateUser || authModule.authenticate;

if (!authenticateUser) {
  throw new Error('[mealRoutes] Cannot resolve auth middleware export.');
}

router.use(authenticateUser);

function computeWeeklyStats(items) {
  const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const stats = dayNames.map(day => ({ day, calories: 0, protein: 0, carbs: 0, fat: 0 }));

  for (const item of items || []) {
    const idx = Math.max(0, Math.min(6, Number(item.day_number || 1) - 1));
    const meal = item.meals || {};
    if (Array.isArray(item.food_portions) && item.food_portions.length > 0) {
      for (const p of item.food_portions) {
        stats[idx].calories += Number(p.calories || 0);
        stats[idx].protein += Number(p.protein_g || 0);
        stats[idx].carbs += Number(p.carbs_g || 0);
        stats[idx].fat += Number(p.fat_g || 0);
      }
    } else {
      stats[idx].calories += Number(meal.total_calories || 0);
      stats[idx].protein += Number(meal.total_protein || 0);
      stats[idx].carbs += Number(meal.total_carbs || 0);
      stats[idx].fat += Number(meal.total_fat || 0);
    }
  }

  return stats.map(row => ({
    ...row,
    calories: Math.round(row.calories),
    protein: Math.round(row.protein * 10) / 10,
    carbs: Math.round(row.carbs * 10) / 10,
    fat: Math.round(row.fat * 10) / 10,
  }));
}

async function getLatestPlanForUser(userId) {
  const { data: plan, error } = await supabase
    .from('meal_plans')
    .select('plan_id, created_at, calorie_target, start_date, end_date, constraints_used, generation_metadata, plan_status, unmet_days')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch latest plan: ${error.message}`);
  return plan;
}

async function getPlanItems(planId) {
  const { data: items, error } = await supabase
    .from('meal_plan_items')
    .select(`
      item_id,
      plan_id,
      meal_id,
      day_number,
      meal_type,
      food_portions,
      portion_scale,
      is_extra_slot,
      meals (
        meal_id,
        name,
        meal_type,
        item_names,
        total_calories,
        total_protein,
        total_carbs,
        total_fat,
        total_fiber,
        total_sugar,
        total_added_sugar,
        total_sodium,
        food_ids,
        cuisine,
        diet_style,
        insight
      )
    `)
    .eq('plan_id', planId)
    .order('day_number', { ascending: true })
    .order('item_id', { ascending: true });

  if (error) throw new Error(`Failed to fetch plan items: ${error.message}`);
  return items || [];
}

router.post('/generate', mealGenLimiter, (req, res) => mealController.generatePlan(req, res));
router.get('/plan', (req, res) => MealPlanController.getLatestPlan(req, res));

router.get('/weekly', asyncHandler(async (req, res) => {
  const plan = await getLatestPlanForUser(req.user.id);
  if (!plan) {
    return sendError(res, 'No meal plan found. Generate one first.', 404);
  }

  const items = await getPlanItems(plan.plan_id);
  const summary = summarizePlan(items, plan.calorie_target);

  const uniqueFoodIds = [
    ...new Set(
      items
        .flatMap(it => String(it.meals?.food_ids || '').split(','))
        .map(s => Number.parseInt(s.trim(), 10))
        .filter(n => Number.isInteger(n) && n > 0)
    ),
  ];
  let foodsById = new Map();
  if (uniqueFoodIds.length > 0) {
    const { data: foods } = await supabase
      .from('foods')
      .select('food_id, category, name, food_tags, calories, sodium_mg, potassium_mg, fiber_g, fat_g, saturated_fat_g, cholesterol_mg, added_sugar_g')
      .in('food_id', uniqueFoodIds);
    foodsById = new Map((foods || []).map(f => [String(f.food_id), f]));
  }
  const compliance = evaluateDailyWarnings(items, foodsById, plan.constraints_used || {});

  return sendSuccess(res, {
    plan_id: plan.plan_id,
    plan_status: compliance.plan_status,
    unmet_days: compliance.unmet_days,
    calorie_target: plan.calorie_target,
    target_calories: plan.calorie_target,
    start_date: plan.start_date,
    end_date: plan.end_date,
    created_at: plan.created_at,
    meal_plan_items: items,
    meals: summary.meals,
    totalNutrition: summary.totalNutrition,
    weekly_stats: computeWeeklyStats(items),
    constraints_used: plan.constraints_used,
    generation_metadata: plan.generation_metadata,
    added_sugar_status: compliance.added_sugar_status,
    added_sugar_notice: compliance.added_sugar_notice,
    daily_nutrition: compliance.days,
    daily_warnings: compliance.warnings,
    goal_progress: compliance.goal_progress,
  });
}));

router.post('/log', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const mealId = Number.parseInt(req.body?.meal_id, 10);

  if (!Number.isInteger(mealId) || mealId <= 0) {
    return sendError(res, 'Valid numeric meal_id is required', 400);
  }

  const { data: meal, error: mealError } = await supabase
    .from('meals')
    .select('meal_id, total_calories, total_protein, total_carbs, total_fat')
    .eq('meal_id', mealId)
    .maybeSingle();

  if (mealError) throw new Error(mealError.message);
  if (!meal) {
    return sendError(res, 'Meal not found', 404);
  }

  const nowIso = new Date().toISOString();
  const { data: log, error: logError } = await supabase
    .from('user_meal_logs')
    .insert({
      user_id: userId,
      meal_id: meal.meal_id,
      logged_date: nowIso,
      calories: meal.total_calories || 0,
      protein: meal.total_protein || 0,
      carbs: meal.total_carbs || 0,
      fat: meal.total_fat || 0,
    })
    .select()
    .single();

  if (logError) {
    if (logError.code === '23505') {
      return sendError(res, 'Meal already logged today', 409);
    }
    throw new Error(logError.message);
  }

  return sendSuccess(res, { message: 'Meal logged', log }, 201);
}));

router.get('/logged', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const tomorrowUtc = new Date(todayUtc.getTime() + 86400000);

  const { data: logs, error } = await supabase
    .from('user_meal_logs')
    .select('id, meal_id, logged_date, calories, protein, carbs, fat')
    .eq('user_id', userId)
    .gte('logged_date', todayUtc.toISOString())
    .lt('logged_date', tomorrowUtc.toISOString())
    .order('logged_date', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const totals = (logs || []).reduce((acc, log) => ({
    calories: acc.calories + Number(log.calories || 0),
    protein: acc.protein + Number(log.protein || 0),
    carbs: acc.carbs + Number(log.carbs || 0),
    fat: acc.fat + Number(log.fat || 0),
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  return sendSuccess(res, { logs: logs || [], totals });
}));

router.get('/insights/:mealId', asyncHandler(async (req, res) => {
  const { data: meal, error } = await supabase
    .from('meals')
    .select('meal_id, name, insight')
    .eq('meal_id', req.params.mealId)
    .maybeSingle();

  if (error || !meal) {
    return sendError(res, 'Meal not found', 404);
  }

  return sendSuccess(res, { meal_id: meal.meal_id, name: meal.name, insight: meal.insight });
}));

module.exports = router;
