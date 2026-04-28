// backend/src/services/mealCompositionEngine.js

const supabase = require("../config/supabase");

/**
 * Fetch foods by tags / filters
 */
async function getFoodsByCategory(category) {
  const { data: rows, error } = await supabase
    .from("foods")
    .select("*")
    .eq("category", category)
    .limit(10);
    
  if (error) {
    console.error("Error fetching foods:", error);
    return [];
  }
  return rows;
}

/**
 * Pick random items
 */
function pickRandom(arr, count) {
  return arr.sort(() => 0.5 - Math.random()).slice(0, count);
}

/**
 * Calculate nutrition totals
 */
function calculateNutrition(foods) {
  return foods.reduce(
    (acc, food) => {
      acc.calories += food.calories || 0;
      acc.protein += food.protein_g || 0;
      acc.carbs += food.carbs_g || 0;
      acc.fat += food.fat_g || 0;
      acc.fiber += food.fiber_g || 0;
      acc.sodium += food.sodium_mg || 0;
      acc.sugar += food.sugar_g || 0;
      return acc;
    },
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sodium: 0,
      sugar: 0
    }
  );
}
/**
 * Build a single meal
 */
async function buildMeal(type) {
  let carbs = await getFoodsByCategory("carb");
  let protein = await getFoodsByCategory("protein");
  let fiber = await getFoodsByCategory("fiber");
  let fat = await getFoodsByCategory("fat");

  const selectedFoods = [
    ...pickRandom(carbs, 1),
    ...pickRandom(protein, 1),
    ...pickRandom(fiber, 1),
    ...pickRandom(fat, 1)
  ];

  return {
    type,
    items: selectedFoods,
    nutrition: calculateNutrition(selectedFoods)
  };
}

/**
 * Compose full day meals
 */
async function composeFullDayMeal(user, constraints) {
  const breakfast = await buildMeal("breakfast");
  const lunch = await buildMeal("lunch");
  const dinner = await buildMeal("dinner");
  const snacks = await buildMeal("snack");

  const fullDay = {
    breakfast,
    lunch,
    dinner,
    snacks
  };

  return {
    meals: fullDay,
    totalNutrition: calculateNutrition([
      ...breakfast.items,
      ...lunch.items,
      ...dinner.items,
      ...snacks.items
    ])
  };
}

/**
 * Recompose meal if validation fails
 */
async function recomposeMeal(user, constraints, errors) {
  console.log("Recomposing meal due to:", errors);

  return await composeFullDayMeal(user, constraints);
}

module.exports = {
  composeFullDayMeal,
  recomposeMeal
};