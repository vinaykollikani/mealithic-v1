// backend/src/services/mealOrchestrator.js

const prioritizer = require("./conditionPrioritizationService");
const ruleEngine = require("./ruleEngineService");
const composer = require("./mealCompositionEngine");
const validator = require("./mealValidator");
const insightsService = require("./mealInsightService");
const aiService = require("./aiMealService");
const cache = require("./cacheService");

/**
 * Main entry point for meal generation
 */

async function generateMealPlan(user) {
  try {
    const conditions = user.conditions || [];

    const prioritized = prioritizer.prioritize(conditions);

    const constraints = await ruleEngine.computeConstraints(user, prioritized);

    const cacheKey = cache.createKey(user.id, constraints);

    const cached = cache.get(cacheKey);
    if (cached) {
      console.log("⚡ Cache hit");
      return cached;
    }

    let mealPlan = await aiService.generateMealWithAI(user, constraints);

    const validation = validator.validateMealPlan(mealPlan, constraints);

    if (!validation.isValid) {
      mealPlan = await aiService.generateMealWithAI(user, constraints);
    }

    // 🚨 SAFETY FIX
    if (
      !mealPlan?.meals ||
      Object.values(mealPlan.meals).every((arr) => !arr || arr.length === 0)
    ) {
      console.warn("⚠️ Empty meal plan detected, using fallback");

      mealPlan = {
        meals: {
          breakfast: [{ name: "Oats with Milk" }],
          lunch: [{ name: "Rice + Dal + Vegetables" }],
          dinner: [{ name: "Roti + Paneer Sabzi" }],
          snacks: [{ name: "Fruits + Nuts" }],
        },
        totalNutrition: {
          calories: 1450,
          protein: 60,
          carbs: 190,
          fat: 40,
        },
      };
    }

    // async insights
    if (mealPlan?.plan_id) {
      setTimeout(() => {
        insightsService.generateInsightsForPlan(mealPlan.plan_id, user.id);
      }, 0);
    }

    const finalResult = {
      meals: mealPlan.meals,
      totalNutrition: mealPlan.totalNutrition,
      constraints,
    };

    console.log("🧠 FINAL MEAL PLAN:", JSON.stringify(finalResult, null, 2));

    cache.set(cacheKey, finalResult);

    return finalResult;
  } catch (error) {
    console.error("Meal generation error:", error);
    throw error;
  }
}
module.exports = {
  generateMealPlan,
};
