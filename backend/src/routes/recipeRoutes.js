'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { getCachedRecipe, generateRecipe } = require('../services/recipeService');

// POST /api/recipes/generate - Generate (or return cached) recipe for a meal
router.post('/generate', protect, aiLimiter, async (req, res) => {
  const mealId = Number.parseInt(req.body?.meal_id, 10);
  if (!Number.isInteger(mealId) || mealId <= 0) {
    return res.status(400).json({ success: false, error: 'Valid numeric meal_id is required' });
  }

  try {
    const recipe = await generateRecipe(mealId, req.user.id);
    return res.json({ success: true, data: recipe });
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({ success: false, error: err.message || 'Failed to generate recipe' });
  }
});

// GET /api/recipes/:mealId - Read cached recipe (falls back to AI-limited generation if missing)
router.get('/:mealId', protect, aiLimiter, async (req, res) => {
  const mealId = Number.parseInt(req.params.mealId, 10);
  if (!Number.isInteger(mealId) || mealId <= 0) {
    return res.status(400).json({ success: false, error: 'Valid numeric mealId is required' });
  }

  try {
    const cached = await getCachedRecipe(mealId);
    if (!cached) return res.status(404).json({ success: false, error: 'Meal not found' });
    if (cached.recipe) return res.json({ success: true, data: cached.recipe });

    const recipe = await generateRecipe(mealId, req.user.id);
    return res.json({ success: true, data: recipe });
  } catch (err) {
    const status = err.status || 500;
    return res.status(status).json({ success: false, error: err.message || 'Failed to fetch recipe' });
  }
});

module.exports = router;