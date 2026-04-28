// backend/src/services/aiMealService.js

const supabase = require("../config/supabase");

// If you're using Gemini, install:
// npm install @google/generative-ai
let genAI = null;
try {
  const { GoogleGenerativeAI } = require("@google/generative-ai");
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
} catch (e) {
  console.warn("Gemini SDK not installed. Falling back to DB only.");
}

/**
 * =========================
 * UTIL: Calculate Nutrition
 * =========================
 */
function calculateNutrition(foods) {
  return foods.reduce(
    (acc, f) => {
      acc.calories += f.calories || 0;
      acc.protein += f.protein_g || 0;
      acc.carbs += f.carbs_g || 0;
      acc.fat += f.fat_g || 0;
      acc.fiber += f.fiber_g || 0;
      acc.sodium += f.sodium_mg || 0;
      acc.sugar += f.sugar_g || 0;
      return acc;
    },
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sodium: 0,
      sugar: 0,
    },
  );
}

/**
 * =========================
 * DB: Fetch foods by name list
 * =========================
 */

async function fetchFoodsByNames(names) {
  if (!names || names.length === 0) return [];

  const normalized = names.map((n) => n.toLowerCase().trim());

  const { data: rows, error } = await supabase.from("foods").select("*");

  if (error) {
    console.error("Error fetching foods:", error);
    return [];
  }

  // 🔥 fuzzy match instead of exact match
  const matched = rows.filter((food) =>
    normalized.some((name) => food.name.toLowerCase().includes(name)),
  );

  return matched;
}
/**
 * =========================
 * DB: Fallback meal (templates)
 * =========================
 */
async function getFallbackMeal() {
  const { data: rows, error } = await supabase
    .from("meal_templates")
    .select("*")
    .eq("is_safe_fallback", true)
    .limit(1);

  if (error || !rows || !rows.length) return null;

  const tpl = rows[0];

  // Expect tpl.items = { breakfast: [...], lunch: [...], ... }
  return {
    meals: tpl.items,
    totalNutrition: tpl.nutrition,
  };
}

/**
 * =========================
 * AI: Generate meal using Gemini
 * =========================
 */
async function generateWithAI(user, constraints) {
  if (!genAI || !process.env.GEMINI_API_KEY) {
    throw new Error("AI not configured");
  }

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const prompt = `
You are a clinical nutrition system.

Generate a 1-day meal plan with:
- breakfast, lunch, dinner, snacks
- Each meal must contain multiple items (carb + protein + fiber)

Constraints:
${JSON.stringify(constraints)}

Rules:
- Return ONLY JSON
- Use realistic food names (Indian/global)
- Keep sodium, sugar, carbs within limits

Output format:
{
  "breakfast": ["food1","food2","food3"],
  "lunch": ["food1","food2","food3","food4"],
  "dinner": ["food1","food2","food3","food4"],
  "snacks": ["food1","food2"]
}
`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  // Extract JSON safely
  let parsed = null;
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch ? jsonMatch[0] : text);
  } catch (e) {
    throw new Error("AI response parse failed");
  }

  return parsed;
}

/**
 * =========================
 * Convert AI output → DB foods
 * =========================
 */
async function mapAIToFoods(aiMeals) {
  const mapped = {};
  let allFoods = [];

  for (const mealType of Object.keys(aiMeals)) {
    const names = aiMeals[mealType];
    const foods = await fetchFoodsByNames(names);
    mapped[mealType] = foods;
    allFoods = allFoods.concat(foods);
  }
  mapped[mealType] =
    foods.length > 0
      ? foods
      : names.map((n) => ({
          name: n,
          calories: 100,
          protein: 5,
          carbs: 15,
          fat: 3,
        }));
  console.log("🧠 AI MEALS:", aiMeals);
  console.log("🍽️ MAPPED FOODS:", mapped);
  return {
    meals: mapped,
    totalNutrition: calculateNutrition(allFoods),
  };
}

/**
 * =========================
 * MAIN: Generate Meal (AI + Fallback)
 * =========================
 */
async function generateMealWithAI(user, constraints) {
  try {
    // 1. Try AI
    const aiMeals = await generateWithAI(user, constraints);

    // 2. Map AI output → DB foods
    const mappedMeal = await mapAIToFoods(aiMeals);

    // 3. Basic sanity check

    const isEmpty = Object.values(mappedMeal.meals).every(
      (arr) => !arr || arr.length === 0,
    );

    if (!mappedMeal || isEmpty) {
      throw new Error("AI mapping failed");
    }

    return mappedMeal;
  } catch (error) {
    console.error("⚠️ AI failed, using fallback:", error.message);

    return {
      meals: {
        breakfast: [
          {
            food_id: 1,
            name: "Oats with Milk",
            calories: 250,
            protein: 12,
            carbs: 40,
            fat: 5,
          },
        ],
        lunch: [
          {
            food_id: 2,
            name: "Rice + Dal + Vegetables",
            calories: 550,
            protein: 20,
            carbs: 80,
            fat: 10,
          },
        ],
        dinner: [
          {
            food_id: 3,
            name: "Roti + Paneer Sabzi",
            calories: 450,
            protein: 22,
            carbs: 50,
            fat: 15,
          },
        ],
        snacks: [
          {
            food_id: 4,
            name: "Fruits + Nuts",
            calories: 200,
            protein: 5,
            carbs: 25,
            fat: 8,
          },
        ],
      },
      totalNutrition: {
        calories: 1450,
        protein: 59,
        carbs: 195,
        fat: 38,
      },
    };
  }
}

module.exports = {
  generateMealWithAI,
};
