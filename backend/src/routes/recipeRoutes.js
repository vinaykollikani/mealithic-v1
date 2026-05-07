// backend/src/routes/recipeRoutes.js
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { generateRecipe } = require('../services/recipeService');

// POST /api/recipes/generate - Generate recipe for a meal
router.post('/generate', protect, aiLimiter, async (req, res) => {
  const { meal_id } = req.body;
  const userId = req.user?.id;

  if (!meal_id) {
    return res.status(400).json({ error: 'meal_id is required' });
  }

  try {
    const recipe = await generateRecipe(parseInt(meal_id), userId);
    res.json(recipe);
  } catch (err) {
    console.error(`[Recipe Route Error]`, err.message);
    res.status(500).json({ error: 'Failed to generate recipe', message: err.message });
  }
});

// GET /api/recipes/:mealId - Get recipe for a meal
router.get('/:mealId', protect, async (req, res) => {
  const { mealId } = req.params;
  const userId = req.user?.id;

  try {
    const recipe = await generateRecipe(parseInt(mealId), userId);
    res.json(recipe);
  } catch (err) {
    console.error(`[Recipe Route Error]`, err.message);
    res.status(500).json({ error: 'Failed to fetch recipe', message: err.message });
  }
});

module.exports = router;