// backend/src/controllers/mealController.js
// UPDATED: After generating the meal plan, fires async insight generation
// without blocking the HTTP response.

'use strict';

const { generateMealPlan }          = require('../services/mealEngine');
const { generateInsightsForPlan }   = require('../services/mealInsightService');

exports.generatePlan = async (req, res) => {
  const userId = req.user.id;

  try {
    // 1. Generate the meal plan (synchronous — must complete before responding)
    const result = await generateMealPlan(userId);

    // 2. Respond immediately — don't make the user wait for AI insights
    res.json({
      success:         true,
      plan_id:         result.plan_id,
      target_calories: result.target_calories,
      meals_generated: result.meals_generated,
      message:         `${result.meals_generated} meals generated. AI insights are being prepared and will appear shortly.`,
    });

    // 3. Fire insight generation asynchronously (after response is sent)
    //    Errors here are non-fatal and fully contained.
    setImmediate(() => {
      generateInsightsForPlan(result.plan_id, userId).catch(err => {
        console.error('[MealController] Async insight generation failed:', err.message);
      });
    });

  } catch (err) {
    console.error('[MealController] generatePlan error:', err.message);

    const statusCode =
      err.message.includes('profile not found')  ? 400 :
      err.message.includes('empty')              ? 503 :
      500;

    res.status(statusCode).json({ error: err.message });
  }
};