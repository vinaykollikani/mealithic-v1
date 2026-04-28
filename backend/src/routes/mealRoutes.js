const express = require("express");
const router = express.Router();

const { getMealPlan } = require("../controllers/MealPlanController");

// -----------------------------
// MAIN MEAL PLAN (AI)
// -----------------------------
router.get("/plan", getMealPlan);

// -----------------------------
// WEEKLY PLAN (TEMP MOCK)
// -----------------------------
router.get("/weekly", async (req, res) => {
  return res.json({
    success: true,
    data: {
      meal_plan_items: []
    }
  });
});

// -----------------------------
// LOGGED MEALS (TEMP MOCK)
// -----------------------------
router.get("/logged", async (req, res) => {
  return res.json({
    success: true,
    data: []
  });
});

module.exports = router;