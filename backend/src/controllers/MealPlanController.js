const { generateMealPlan } = require("../services/mealOrchestrator");

const getMealPlan = async (req, res) => {
  try {
    const user = {
      id: req.user?.id || "guest",
      conditions: req.user?.conditions || [],
      preferences: req.user?.preferences || {}
    };

    console.log("👉 Generating meal plan for user:", user);

    const result = await generateMealPlan(user);

    // ✅ fallback if result is broken
    if (!result || !result.meals) {
      return res.json({
        success: true,
        data: {
          meals: {
            breakfast: [],
            lunch: [],
            dinner: [],
            snacks: []
          },
          totalNutrition: {}
        }
      });
    }

    return res.json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error("🔥 MealPlan ERROR:", error.message);
    console.error(error.stack);

    return res.status(500).json({
      success: false,
      error: error.message || "Meal generation failed"
    });
  }
};

module.exports = { getMealPlan };