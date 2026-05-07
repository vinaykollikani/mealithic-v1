/**
 * Enhanced Meal Diversity Engine
 * 
 * Tracks meal diversity across multiple dimensions:
 * - Meal names
 * - Protein families
 * - Carb families
 * - Cuisines
 * - Cooking styles
 * 
 * CRITICAL FIX #6: Prevents repetitive meal patterns
 */

/**
 * Food classification into families for diversity tracking
 */
const FOOD_FAMILY_MAPPING = {
  // Protein families
  chicken: ['chicken', 'poultry', 'turkey', 'duck'],
  fish: ['fish', 'salmon', 'tuna', 'mackerel', 'cod', 'tilapia', 'seafood'],
  meat: ['beef', 'mutton', 'lamb', 'pork'],
  paneer: ['paneer', 'tofu', 'cottage_cheese'],
  legumes: ['dal', 'lentil', 'chickpea', 'beans', 'kidney_bean', 'black_bean'],
  nuts: ['nuts', 'almonds', 'walnuts', 'cashew', 'peanut'],

  // Carb families
  rice: ['rice', 'white_rice', 'brown_rice', 'basmati'],
  wheat: ['wheat', 'roti', 'bread', 'whole_wheat'],
  oats: ['oats', 'oatmeal'],
  millet: ['millet', 'jowar', 'bajra', 'ragi'],
  potato: ['potato', 'sweet_potato', 'yam'],
  pasta: ['pasta', 'noodle', 'macaroni'],

  // Vegetable families
  leafy_green: ['spinach', 'kale', 'lettuce', 'cabbage', 'broccoli', 'greens'],
  root_vegetable: ['carrot', 'beet', 'radish', 'turnip'],
  tomato_based: ['tomato', 'tomato_sauce'],
  leafy_vegetable: ['parsley', 'cilantro', 'mint'],
  allium: ['onion', 'garlic', 'leek'],
  gourd: ['cucumber', 'zucchini', 'bottle_gourd', 'pumpkin']
};

/**
 * Cuisine classifications
 */
const CUISINE_MAPPING = {
  indian: ['dal', 'paneer', 'roti', 'rice', 'masala', 'curry', 'tandoori'],
  chinese: ['soy', 'ginger', 'noodle', 'fried_rice', 'wok'],
  italian: ['pasta', 'olive_oil', 'tomato', 'basil', 'mozzarella'],
  mexican: ['beans', 'corn', 'chili', 'cilantro', 'lime'],
  mediterranean: ['olive', 'feta', 'whole_wheat', 'chickpea', 'herbs'],
  thai: ['coconut', 'curry', 'basil', 'lime', 'chilies'],
  korean: ['gochugaru', 'soy', 'ginger', 'garlic'],
  japanese: ['soy', 'rice', 'seaweed', 'miso', 'sushi']
};

/**
 * Cooking styles
 */
const COOKING_STYLE_MAPPING = {
  grilled: ['grilled', 'tandoori', 'charred'],
  boiled: ['boiled', 'steamed', 'poached'],
  fried: ['fried', 'deep_fried', 'stir_fried'],
  baked: ['baked', 'roasted'],
  raw: ['salad', 'raw', 'fresh'],
  curry: ['curry', 'stew', 'simmered'],
  soup: ['soup', 'broth', 'consomme']
};

/**
 * Initialize diversity tracker for multi-day meal planning
 */
class DiversityTracker {
  constructor(numberOfDays = 7) {
    this.numberOfDays = numberOfDays;
    this.mealHistory = []; // Array of past meals
    this.dayMeals = []; // Current day's meals
    this.resetDailyCounter();
  }

  resetDailyCounter() {
    this.mealNameCounts = {};
    this.proteinFamilyCounts = {};
    this.carbFamilyCounts = {};
    this.cuisineCounts = {};
    this.cookingStyleCounts = {};
  }

  /**
   * Check if meal can be added (not too repetitive)
   */
  canAddMeal(meal) {
    if (!meal) return false;

    const issues = [];

    // Check meal name repetition
    const mealNameHash = this.computeMealHash(meal);
    if (this.mealNameCounts[mealNameHash] >= 1) {
      issues.push(`Meal "${meal.meal_name}" already in current plan`);
    }

    // Check protein repetition (max 2 same protein family per day, max 3 in week)
    const proteinFamily = this.getProteinFamily(meal);
    if (proteinFamily) {
      const dailyCount = this.proteinFamilyCounts[proteinFamily] || 0;
      const weeklyCount = this.countInHistory(meal, 'protein_family');

      if (dailyCount >= 2) {
        issues.push(`${proteinFamily} protein already 2x today`);
      }
      if (weeklyCount >= 3) {
        issues.push(`${proteinFamily} protein already 3x this week`);
      }
    }

    // Check carb repetition (max 2 same carb family per day, max 3 in week)
    const carbFamily = this.getCarbFamily(meal);
    if (carbFamily) {
      const dailyCount = this.carbFamilyCounts[carbFamily] || 0;
      const weeklyCount = this.countInHistory(meal, 'carb_family');

      if (dailyCount >= 2) {
        issues.push(`${carbFamily} carb already 2x today`);
      }
      if (weeklyCount >= 3) {
        issues.push(`${carbFamily} carb already 3x this week`);
      }
    }

    // Check cuisine repetition (max 3 same cuisine in week)
    const cuisine = this.detectCuisine(meal);
    if (cuisine) {
      const weeklyCount = this.countInHistory(meal, 'cuisine');
      if (weeklyCount >= 3) {
        issues.push(`${cuisine} cuisine already 3x this week`);
      }
    }

    return {
      canAdd: issues.length === 0,
      issues,
      diversityScore: this.computeDiversityScore(meal)
    };
  }

  /**
   * Add meal to tracker
   */
  addMeal(meal) {
    if (!meal) return false;

    const mealNameHash = this.computeMealHash(meal);
    this.mealNameCounts[mealNameHash] = (this.mealNameCounts[mealNameHash] || 0) + 1;

    const proteinFamily = this.getProteinFamily(meal);
    if (proteinFamily) {
      this.proteinFamilyCounts[proteinFamily] = (this.proteinFamilyCounts[proteinFamily] || 0) + 1;
    }

    const carbFamily = this.getCarbFamily(meal);
    if (carbFamily) {
      this.carbFamilyCounts[carbFamily] = (this.carbFamilyCounts[carbFamily] || 0) + 1;
    }

    const cuisine = this.detectCuisine(meal);
    if (cuisine) {
      this.cuisineCounts[cuisine] = (this.cuisineCounts[cuisine] || 0) + 1;
    }

    const cookingStyle = this.detectCookingStyle(meal);
    if (cookingStyle) {
      this.cookingStyleCounts[cookingStyle] = (this.cookingStyleCounts[cookingStyle] || 0) + 1;
    }

    this.dayMeals.push(meal);
    return true;
  }

  /**
   * Add day's meals to history
   */
  finalizeDayAndAdvance() {
    this.mealHistory = this.mealHistory.concat(this.dayMeals);
    this.dayMeals = [];
    this.resetDailyCounter();

    // Keep only last N days
    if (this.mealHistory.length > this.numberOfDays * 6) {
      this.mealHistory = this.mealHistory.slice(-this.numberOfDays * 6);
    }
  }

  /**
   * Get protein family of meal
   */
  getProteinFamily(meal) {
    if (!meal.ingredients) return null;

    for (const ingredient of meal.ingredients) {
      const ingredientName = (ingredient.food_name || '').toLowerCase();
      for (const [family, keywords] of Object.entries(FOOD_FAMILY_MAPPING)) {
        if (family.startsWith('chicken') || family.startsWith('fish') || 
            family.startsWith('meat') || family.startsWith('paneer') || 
            family.startsWith('legumes') || family.startsWith('nuts')) {
          for (const keyword of keywords) {
            if (ingredientName.includes(keyword)) {
              return family;
            }
          }
        }
      }
    }

    return null;
  }

  /**
   * Get carb family of meal
   */
  getCarbFamily(meal) {
    if (!meal.ingredients) return null;

    for (const ingredient of meal.ingredients) {
      const ingredientName = (ingredient.food_name || '').toLowerCase();
      for (const [family, keywords] of Object.entries(FOOD_FAMILY_MAPPING)) {
        if (family.startsWith('rice') || family.startsWith('wheat') || 
            family.startsWith('oats') || family.startsWith('millet') || 
            family.startsWith('potato') || family.startsWith('pasta')) {
          for (const keyword of keywords) {
            if (ingredientName.includes(keyword)) {
              return family;
            }
          }
        }
      }
    }

    return null;
  }

  /**
   * Detect meal cuisine
   */
  detectCuisine(meal) {
    if (!meal.cuisine) return null;

    const cuisineName = meal.cuisine.toLowerCase();
    for (const [cuisine, keywords] of Object.entries(CUISINE_MAPPING)) {
      for (const keyword of keywords) {
        if (cuisineName.includes(keyword)) {
          return cuisine;
        }
      }
    }

    return meal.cuisine || null;
  }

  /**
   * Detect cooking style
   */
  detectCookingStyle(meal) {
    const mealText = `${meal.meal_name || ''} ${meal.description || ''}`.toLowerCase();

    for (const [style, keywords] of Object.entries(COOKING_STYLE_MAPPING)) {
      for (const keyword of keywords) {
        if (mealText.includes(keyword)) {
          return style;
        }
      }
    }

    return null;
  }

  /**
   * Compute meal hash to detect exact duplicates
   */
  computeMealHash(meal) {
    const ingredients = (meal.ingredients || [])
      .map(i => (i.food_id || i.food_name || '').toLowerCase())
      .sort()
      .join('|');

    return `${(meal.meal_name || '').toLowerCase()}|${ingredients}`;
  }

  /**
   * Count occurrences in history
   */
  countInHistory(meal, dimension) {
    if (dimension === 'protein_family') {
      const family = this.getProteinFamily(meal);
      return this.mealHistory.filter(m => this.getProteinFamily(m) === family).length;
    }

    if (dimension === 'carb_family') {
      const family = this.getCarbFamily(meal);
      return this.mealHistory.filter(m => this.getCarbFamily(m) === family).length;
    }

    if (dimension === 'cuisine') {
      const cuisine = this.detectCuisine(meal);
      return this.mealHistory.filter(m => this.detectCuisine(m) === cuisine).length;
    }

    return 0;
  }

  /**
   * Compute diversity score (0–100)
   * Higher = more diverse from history
   */
  computeDiversityScore(meal) {
    let score = 100;

    // Protein family diversity (40 points)
    const proteinFamily = this.getProteinFamily(meal);
    if (proteinFamily) {
      const weeklyCount = this.countInHistory(meal, 'protein_family');
      score -= weeklyCount * 10; // -10 per occurrence
    }

    // Carb family diversity (30 points)
    const carbFamily = this.getCarbFamily(meal);
    if (carbFamily) {
      const weeklyCount = this.countInHistory(meal, 'carb_family');
      score -= weeklyCount * 8; // -8 per occurrence
    }

    // Cuisine diversity (20 points)
    const cuisine = this.detectCuisine(meal);
    if (cuisine) {
      const weeklyCount = this.countInHistory(meal, 'cuisine');
      score -= weeklyCount * 5; // -5 per occurrence
    }

    // Meal name uniqueness (10 points)
    const mealHash = this.computeMealHash(meal);
    if (this.mealNameCounts[mealHash] >= 1) {
      score -= 10;
    }

    return Math.max(0, score);
  }

  /**
   * Get diversity statistics
   */
  getStats() {
    return {
      total_meals_planned: this.dayMeals.length,
      total_in_history: this.mealHistory.length,
      daily_stats: {
        meal_names: Object.keys(this.mealNameCounts).length,
        protein_families: Object.keys(this.proteinFamilyCounts),
        carb_families: Object.keys(this.carbFamilyCounts),
        cuisines: Object.keys(this.cuisineCounts),
        cooking_styles: Object.keys(this.cookingStyleCounts)
      },
      balance: {
        protein_families: Object.values(this.proteinFamilyCounts),
        carb_families: Object.values(this.carbFamilyCounts),
        cuisines: Object.values(this.cuisineCounts)
      }
    };
  }
}

module.exports = {
  DiversityTracker,
  FOOD_FAMILY_MAPPING,
  CUISINE_MAPPING,
  COOKING_STYLE_MAPPING
};
