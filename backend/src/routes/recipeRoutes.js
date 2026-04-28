// backend/src/routes/recipeRoutes.js
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { generateRecipe } = require('../services/recipeService');

// POST /api/recipes/generate - Generate recipe for a meal
// Expected input: { meal_id: number }
// Returns: { name, ingredients: string[], steps: string[], health_explanation, nutrition: { calories, protein, carbs, fat } }
router.post('/generate', protect, aiLimiter, async (req, res) => {
  const { meal_id } = req.body;
  const userId = req.user?.id;

  if (!meal_id) {
    console.warn('[Recipe Route] Missing meal_id in request body');
    return res.status(400).json({ 
      error: 'meal_id is required',
      details: 'POST body must include { meal_id: number }'
    });
  }

  if (!userId) {
    console.warn('[Recipe Route] Missing user authentication');
    return res.status(401).json({ error: 'User authentication required' });
  }

  try {
    console.log(`[Recipe Route] Processing recipe request for meal_id: ${meal_id}, user_id: ${userId}`);
    const recipe = await generateRecipe(parseInt(meal_id), userId);
    
    console.log(`[Recipe Route] Successfully generated recipe for meal_id: ${meal_id}`);
    res.json(recipe);
  } catch (err) {
    console.error(`[Recipe Route Error] Failed to generate recipe for meal_id ${meal_id}:`, err.message);
    res.status(500).json({ 
      error: 'Failed to generate recipe',
      message: err.message,
      meal_id: meal_id
    });
  }
});

module.exports = router;