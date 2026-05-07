// services/fallbackSystem.js
// Three-tier fallback: DB meals → composed from foods → hardcoded emergency
'use strict';
const { supabase } = require('../config/supabase');

const EMERGENCY_MEALS = {
  breakfast: {
    name: 'Oats + Banana + Milk', item_names: ['Oats', 'Banana', 'Milk'],
    meal_type: 'breakfast', diet_style: 'veg', cuisine: ['indian'],
    total_calories: 350, total_protein: 12, total_carbs: 55, total_fat: 8,
    total_fiber: 6, total_sugar: 18, total_sodium: 80,
  },
  lunch: {
    name: 'Rice + Dal + Mixed Vegetable Sabzi', item_names: ['Brown Rice', 'Dal Tadka', 'Mixed Vegetable Sabzi'],
    meal_type: 'lunch', diet_style: 'veg', cuisine: ['indian'],
    total_calories: 520, total_protein: 18, total_carbs: 72, total_fat: 14,
    total_fiber: 8, total_sugar: 6, total_sodium: 450,
  },
  dinner: {
    name: 'Roti + Paneer Curry + Salad', item_names: ['Whole Wheat Roti', 'Paneer Curry', 'Green Salad'],
    meal_type: 'dinner', diet_style: 'veg', cuisine: ['indian'],
    total_calories: 480, total_protein: 22, total_carbs: 50, total_fat: 18,
    total_fiber: 7, total_sugar: 5, total_sodium: 400,
  },
  snack: {
    name: 'Roasted Chana + Buttermilk', item_names: ['Roasted Chana', 'Buttermilk'],
    meal_type: 'snack', diet_style: 'veg', cuisine: ['indian'],
    total_calories: 180, total_protein: 10, total_carbs: 22, total_fat: 4,
    total_fiber: 5, total_sugar: 4, total_sodium: 120,
  },
  morning_snack: {
    name: 'Mixed Fruit Bowl', item_names: ['Apple', 'Banana', 'Pomegranate'],
    meal_type: 'morning_snack', diet_style: 'vegan', cuisine: ['indian'],
    total_calories: 150, total_protein: 2, total_carbs: 35, total_fat: 1,
    total_fiber: 4, total_sugar: 25, total_sodium: 5,
  },
  evening_snack: {
    name: 'Sprouts Chaat', item_names: ['Sprouts', 'Onion', 'Lemon'],
    meal_type: 'evening_snack', diet_style: 'vegan', cuisine: ['indian'],
    total_calories: 160, total_protein: 9, total_carbs: 24, total_fat: 2,
    total_fiber: 6, total_sugar: 3, total_sodium: 60,
  },
};

async function getFallbackMeals({ mealType, dietStyle, constraints, limit = 3 }) {
  try {
    let query = supabase.from('meals').select('*').eq('meal_type', mealType).limit(limit);
    if (dietStyle) query = query.eq('diet_style', dietStyle);
    const { data: meals, error } = await query;
    if (error) { console.error('[fallbackSystem] DB error:', error.message); return []; }
    if (meals && meals.length > 0) return meals;
    const { data: anyMeals } = await supabase.from('meals').select('*').eq('meal_type', mealType).limit(limit);
    return anyMeals || [];
  } catch (err) { console.error('[fallbackSystem] error:', err.message); return []; }
}

async function getFallbackMeal({ mealType, dietStyle, constraints }) {
  console.log('[fallbackSystem] getFallbackMeal:', {
    mealType,
    dietStyle,
    target_calories: constraints?.calories_target,
  });

  const meals = await getFallbackMeals({ mealType, dietStyle, constraints, limit: 5 });
  
  if (meals.length === 0) {
    console.warn('[fallbackSystem] No fallback meals found for:', { mealType, dietStyle });
    return null;
  }

  const target = constraints?.calories_target ? constraints.calories_target / 3 : 600;
  const best = meals.sort((a, b) =>
    Math.abs((a.total_calories || 0) - target) - Math.abs((b.total_calories || 0) - target)
  )[0];

  console.log('[fallbackSystem] Selected fallback meal:', {
    meal_id: best.meal_id,
    name: best.name,
    calories: best.total_calories,
  });

  return best;
}

function buildEmergencyMeal(mealType, allFoods, dietStyle) {
  if (!allFoods || allFoods.length === 0) return null;
  let pool = dietStyle
    ? allFoods.filter(f => {
        const ds = (f.diet_style || '').toLowerCase();
        if (dietStyle === 'vegan') return ds === 'vegan';
        if (dietStyle === 'veg') return ds !== 'non-veg';
        return true;
      })
    : allFoods;
  if (pool.length === 0) pool = allFoods;

  const templateMap = {
    breakfast: ['breakfast', 'side'], lunch: ['staple', 'protein', 'vegetable'],
    dinner: ['staple', 'protein', 'vegetable'], snack: ['snack'],
    morning_snack: ['snack'], evening_snack: ['snack', 'side'],
  };
  const categories = templateMap[mealType] || ['staple', 'protein'];
  const selected = [];
  const usedIds = new Set();

  for (const cat of categories) {
    const catFoods = pool.filter(f => f.category === cat && !usedIds.has(f.food_id));
    if (catFoods.length > 0) {
      const pick = catFoods[Math.floor(Math.random() * catFoods.length)];
      selected.push(pick);
      usedIds.add(pick.food_id);
    }
  }
  if (selected.length === 0) {
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(2, shuffled.length); i++) selected.push(shuffled[i]);
  }
  if (selected.length === 0) return null;

  const totals = selected.reduce((acc, f) => ({
    total_calories: acc.total_calories + (f.calories || 0),
    total_protein: acc.total_protein + (f.protein_g || 0),
    total_carbs: acc.total_carbs + (f.carbs_g || 0),
    total_fat: acc.total_fat + (f.fat_g || 0),
    total_fiber: acc.total_fiber + (f.fiber_g || 0),
    total_sugar: acc.total_sugar + (f.sugar_g || 0),
    total_sodium: acc.total_sodium + (f.sodium_mg || 0),
  }), { total_calories: 0, total_protein: 0, total_carbs: 0, total_fat: 0, total_fiber: 0, total_sugar: 0, total_sodium: 0 });

  return {
    name: selected.map(f => f.name).join(' + '),
    item_names: selected.map(f => f.name),
    food_ids: selected.map(f => String(f.food_id)).join(','),
    meal_type: mealType, diet_style: dietStyle || 'veg',
    cuisine: selected[0].cuisine || ['indian'], ...totals,
  };
}

function getHardcodedMeal(mealType) {
  const normalized = mealType.includes('snack') && !EMERGENCY_MEALS[mealType] ? 'snack' : mealType;
  return { ...(EMERGENCY_MEALS[normalized] || EMERGENCY_MEALS.lunch) };
}

async function isSystemHealthy() {
  try { const { error } = await supabase.from('foods').select('food_id').limit(1); return !error; }
  catch { return false; }
}

module.exports = { getFallbackMeals, getFallbackMeal, buildEmergencyMeal, getHardcodedMeal, isSystemHealthy, EMERGENCY_MEALS };
