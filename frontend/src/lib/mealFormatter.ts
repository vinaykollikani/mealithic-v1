/**
 * mealFormatter.ts
 * 
 * Converts raw meal backend data into beautifully formatted frontend meal objects.
 * This layer humanizes meal presentation without modifying any backend logic.
 * 
 * All functions use fallback-safe rendering - if any data is missing, the UI
 * gracefully degrades rather than showing broken state.
 */

export interface FormattedMealComponent {
  item: string;
  description: string;
  quantity?: string;
}

export interface FormattedMeal {
  title: string;
  description: string;
  components: FormattedMealComponent[];
  whyItWorks: string;
  tags: string[];
  macros: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
  };
}

// ─── Ingredient to humanized component mapping ────────────────────────────────

const INGREDIENT_DESCRIPTIONS: Record<string, string> = {
  // Grains
  "oats": "bowl of oats",
  "brown rice": "serving of brown rice",
  "white rice": "serving of white rice",
  "ragi": "ragi porridge",
  "jowar": "jowar preparation",
  "wheat": "wheat bread",
  "millet": "millet serving",
  "basmati rice": "basmati rice",
  "sabudana": "sabudana khichdi",
  "amaranth": "amaranth grain",
  "quinoa": "quinoa serving",
  "barley": "barley serving",
  "semolina": "semolina preparation",

  // Proteins
  "paneer": "low-fat paneer",
  "chicken": "lean chicken",
  "fish": "grilled fish fillet",
  "egg": "boiled egg",
  "eggs": "boiled eggs",
  "tofu": "firm tofu",
  "dal": "lentil curry",
  "moong dal": "moong dal",
  "chickpeas": "chickpea curry",
  "peanuts": "peanut butter",
  "almonds": "soaked almonds",
  "walnuts": "walnuts",
  "milk": "low-fat milk",
  "curd": "plain curd",
  "yogurt": "greek yogurt",
  "cottage cheese": "cottage cheese",
  "tempeh": "tempeh",
  "nutritional yeast": "nutritional yeast",

  // Vegetables
  "spinach": "spinach",
  "broccoli": "steamed broccoli",
  "carrots": "carrots",
  "tomato": "tomato",
  "onion": "onion",
  "cucumber": "cucumber",
  "bell pepper": "bell pepper",
  "cabbage": "cabbage",
  "lettuce": "lettuce",
  "beet": "beet",
  "pumpkin": "pumpkin",
  "okra": "okra",
  "mushroom": "mushroom",
  "bottle gourd": "bottle gourd",
  "zucchini": "zucchini",
  "asparagus": "asparagus",
  "green beans": "green beans",
  "peas": "peas",

  // Fruits
  "banana": "banana",
  "apple": "apple",
  "orange": "orange",
  "guava": "guava",
  "papaya": "papaya",
  "watermelon": "watermelon",
  "blueberries": "blueberries",
  "berries": "mixed berries",
  "strawberry": "strawberry",
  "mango": "mango",
  "pineapple": "pineapple",
  "pomegranate": "pomegranate",
  "kiwi": "kiwi",
  "grapes": "grapes",

  // Condiments & Oils
  "olive oil": "olive oil",
  "coconut oil": "coconut oil",
  "ghee": "ghee",
  "butter": "butter",
  "sesame oil": "sesame oil",
  "turmeric": "turmeric",
  "ginger": "fresh ginger",
  "garlic": "garlic",
  "lemon": "lemon juice",
  "salt": "salt",
  "pepper": "black pepper",

  // Beverages
  "tea": "herbal tea",
  "coffee": "black coffee",
  "water": "water",
  "coconut water": "coconut water",
};

// ─── Ingredient to medical properties ──────────────────────────────────────────

const INGREDIENT_PROPERTIES: Record<string, string[]> = {
  // High fiber / Low GI
  "oats": ["high-fiber", "low-gi"],
  "brown rice": ["high-fiber", "low-gi"],
  "dal": ["high-fiber", "high-protein"],
  "spinach": ["high-fiber", "nutrient-dense"],
  "broccoli": ["high-fiber", "nutrient-dense"],
  "apple": ["high-fiber", "low-gi"],
  "banana": ["potassium", "moderate-gi"],
  "basmati rice": ["low-gi"],
  "chickpeas": ["low-gi", "high-protein"],

  // High protein
  "chicken": ["high-protein", "lean"],
  "fish": ["high-protein", "heart-healthy", "omega3"],
  "egg": ["high-protein", "complete-protein"],
  "paneer": ["high-protein", "calcium"],
  "tofu": ["high-protein", "complete-protein"],
  "moong dal": ["high-protein", "high-fiber"],

  // Heart healthy
  "olive oil": ["heart-healthy", "anti-inflammatory"],
  "nuts": ["heart-healthy", "omega3"],
  "almonds": ["heart-healthy"],

  // Low sodium
  "vegetables": ["low-sodium"],
  "fruits": ["low-sodium"],
};

// ─── Condition-specific meal naming patterns ───────────────────────────────────

const CUISINE_NAMES: Record<string, string> = {
  indian: "Indian",
  continental: "Continental",
  asian: "Asian",
  mediterranean: "Mediterranean",
  italian: "Italian",
  mixed: "Mixed",
  fusion: "Fusion",
};

const MEAL_TYPE_EMOJIS: Record<string, string> = {
  breakfast: "🌅",
  mid_morning_snack: "☕",
  lunch: "🍽️",
  evening_snack: "🍽️",
  dinner: "🌙",
  post_dinner_snack: "🌙",
};

const MEAL_TYPE_DESCRIPTORS: Record<string, string> = {
  breakfast: "Morning",
  mid_morning_snack: "Mid-Morning",
  lunch: "Afternoon",
  evening_snack: "Evening",
  dinner: "Dinner",
  post_dinner_snack: "Light",
};

// ─── Generate professional prepared meal titles ───────────────────────────────

/**
 * Generates a human-readable, professional meal title.
 * Prevents "ingredient1 + ingredient2" formatting.
 */
export function generatePreparedMealTitle(
  ingredients: string[],
  cuisine: string = "indian",
  mealType: string = "lunch",
  tags: string[] = []
): string {
  if (!ingredients || ingredients.length === 0) {
    return `${MEAL_TYPE_DESCRIPTORS[mealType] || "Nourishing"} ${mealType.includes("snack") ? "Snack" : "Meal"}`;
  }

  // Normalize ingredients
  const items = ingredients.map(i => i.toLowerCase().trim().replace(/^[0-9g\s]+/, ""));
  
  // Identify key components
  const proteins = items.filter(i => ["chicken", "paneer", "tofu", "dal", "fish", "egg", "lentil", "chickpea", "mutton", "beef", "tempeh", "curd", "yogurt", "dahi"].some(p => i.includes(p)));
  const carbs = items.filter(i => ["rice", "millet", "oats", "ragi", "wheat", "quinoa", "bread", "roti", "poha", "upma", "vermicelli", "pasta", "yam", "potato"].some(c => i.includes(c)));
  const veggies = items.filter(i => ["spinach", "broccoli", "bean", "carrot", "tomato", "cauliflower", "okra", "gourd", "mushroom", "lettuce", "pepper"].some(v => i.includes(v)));

  const mainProtein = proteins.length > 0 ? proteins[0] : null;
  const mainCarb = carbs.length > 0 ? carbs[0] : null;
  const mainVeg = veggies.length > 0 ? veggies[0] : null;

  // 1. CUISINE-SPECIFIC NAMING (INDIAN)
  if (cuisine.toLowerCase().includes("indian")) {
    if (mainCarb?.includes("millet") || mainCarb?.includes("rice")) {
      if (mainProtein?.includes("dal") || mainProtein?.includes("lentil")) {
        const types = ["Khichdi", "Dal Rice Bowl", "Nourish Bowl", "Comfort Meal"];
        return `${titleCase(mainCarb)} ${types[items.length % types.length]}`;
      }
      if (mainVeg) {
        const types = ["Pulao", "Veggie Bowl", "Rice Plate", "Biryani-style Bowl"];
        return `${titleCase(mainVeg)} ${titleCase(mainCarb)} ${types[items.length % types.length]}`;
      }
    }
    
    if (mainCarb?.includes("upma") || mainCarb?.includes("poha")) {
      return `${titleCase(mainCarb)} Wellness Plate`;
    }

    if (mainProtein?.includes("paneer") || mainProtein?.includes("chicken")) {
      return `${titleCase(mainProtein)} ${mainCarb ? titleCase(mainCarb) : ""} Curry Plate`;
    }
    
    if (mainProtein?.includes("yogurt") || mainProtein?.includes("dahi") || mainProtein?.includes("curd")) {
      return `${titleCase(mainCarb || "Grain")} Yogurt Nourish Bowl`;
    }
  }

  // 2. MEAL-TYPE SPECIFIC NAMING
  if (mealType === "breakfast") {
    const breakfastSuffixes = ["Breakfast Bowl", "Morning Plate", "Morning Start", "Power Breakfast", "Wellness Start"];
    const base = mainCarb || mainProtein || items[0];
    return `${titleCase(base)} ${breakfastSuffixes[items.length % breakfastSuffixes.length]}`;
  }

  if (mealType.includes("snack")) {
    const snackSuffixes = ["Energy Snack", "Light Bite", "Protein Snack", "Quick Nourish", "Healthy Refresh"];
    const base = mainProtein || items[0];
    return `${titleCase(base)} ${snackSuffixes[items.length % snackSuffixes.length]}`;
  }

  // 3. GENERAL SMART NAMING (GLOBAL/DEFAULT)
  const suffixes = ["Bowl", "Plate", "Stir Fry", "Medley", "Power Bowl", "Nourish Plate", "Wellness Bowl", "Pilaf", "Saute"];
  const suffix = suffixes[items.length % suffixes.length];

  if (mainProtein && mainCarb) {
    return `${titleCase(mainProtein)} & ${titleCase(mainCarb)} ${suffix}`;
  }

  if (mainProtein && mainVeg) {
    return `${titleCase(mainProtein)} ${titleCase(mainVeg)} ${suffix}`;
  }

  if (mainCarb && mainVeg) {
    return `${titleCase(mainVeg)} ${titleCase(mainCarb)} ${suffix}`;
  }

  // Fallback to first two significant items
  const baseName = items.slice(0, 2).map(i => titleCase(i)).join(" ");
  return `${baseName} ${suffix}`;
}

export function generateMealTitle(items: string[], mealType?: string): string {
  // Use the new prepared meal title generator instead of raw join
  return generatePreparedMealTitle(items, "indian", mealType || "lunch");
}

// ─── Generate meal description ─────────────────────────────────────────────────

export function generateMealDescription(
  items: string[],
  mealType: string,
  conditions?: string[]
): string {
  const mealContext = MEAL_TYPE_DESCRIPTORS[mealType] || "This";
  const hasProtein = items.some((i) =>
    ["chicken", "fish", "egg", "paneer", "tofu", "dal", "paneer"].some((p) =>
      i.toLowerCase().includes(p)
    )
  );
  const hasFiber = items.some((i) =>
    ["oats", "brown rice", "dal", "spinach", "broccoli", "apple"].some((f) =>
      i.toLowerCase().includes(f)
    )
  );

  // Generate based on meal type and content
  if (mealType === "breakfast") {
    if (hasProtein && hasFiber) {
      return `${mealContext} meal provides sustained energy with protein and fiber for a stable morning.`;
    }
    if (hasProtein) {
      return `${mealContext} protein-rich meal keeps you energized through the morning.`;
    }
    if (hasFiber) {
      return `${mealContext} high-fiber meal supports digestive health and stable energy.`;
    }
    return `${mealContext} balanced meal to start your day right.`;
  }

  if (mealType === "lunch") {
    if (hasProtein && hasFiber) {
      return `${mealContext} balanced meal with protein and fiber for sustained afternoon energy.`;
    }
    if (hasProtein) {
      return `${mealContext} protein-rich meal supports muscle health and satiety.`;
    }
    return `${mealContext} meal designed for balanced nutrition throughout the day.`;
  }

  if (
    mealType === "evening_snack" ||
    mealType === "mid_morning_snack" ||
    mealType === "post_dinner_snack"
  ) {
    if (hasProtein) {
      return `${mealContext} light snack with protein for sustained energy without heaviness.`;
    }
    return `${mealContext} light, nutritious snack to bridge meals.`;
  }

  if (mealType === "dinner") {
    if (hasProtein && hasFiber) {
      return `${mealContext} balanced meal with protein and fiber for restful digestion.`;
    }
    if (hasProtein) {
      return `${mealContext} protein-rich meal designed for quality sleep and recovery.`;
    }
    return `${mealContext} easily digestible meal for a good night's rest.`;
  }

  return `${mealContext} meal designed for optimal nutrition and health.`;
}

// ─── Generate "why this works" explanation ────────────────────────────────────

export function generateWhyThisWorks(
  items: string[],
  conditions?: string[],
  macros?: { protein: number; carbs: number; fiber?: number }
): string {
  const explanations: string[] = [];

  if (!items || items.length === 0) {
    return "This meal is carefully selected to support your nutritional needs.";
  }

  // Protein focus
  const hasHighProtein = macros && macros.protein >= 20;
  if (hasHighProtein) {
    explanations.push("high protein supports muscle maintenance and satiety");
  }

  // Fiber focus
  const hasHighFiber = macros && (macros.fiber || 0) >= 7;
  if (hasHighFiber) {
    explanations.push("rich fiber aids digestion and blood sugar stability");
  }

  // Low GI ingredients
  const hasLowGI = items.some(
    (i) =>
      i.toLowerCase().includes("oats") ||
      i.toLowerCase().includes("brown rice") ||
      i.toLowerCase().includes("dal") ||
      i.toLowerCase().includes("ragi")
  );
  if (hasLowGI) {
    explanations.push("low glycemic index helps prevent blood sugar spikes");
  }

  // Condition-specific
  if (conditions && conditions.length > 0) {
    if (
      conditions.some(
        (c) =>
          c.toLowerCase().includes("diabetes") ||
          c.toLowerCase().includes("glucose")
      )
    ) {
      explanations.push("ingredients selected for stable blood glucose levels");
    }
    if (conditions.some((c) => c.toLowerCase().includes("hypertension"))) {
      explanations.push("low sodium choices support healthy blood pressure");
    }
    if (
      conditions.some(
        (c) =>
          c.toLowerCase().includes("heart") || c.toLowerCase().includes("cardiac")
      )
    ) {
      explanations.push("heart-healthy fats and lean proteins for cardiovascular support");
    }
  }

  if (explanations.length === 0) {
    return "This meal balances essential nutrients for optimal health.";
  }

  // Join explanations with proper grammar
  if (explanations.length === 1) {
    return titleCase(explanations[0]) + ".";
  }

  if (explanations.length === 2) {
    return titleCase(explanations[0]) + " and " + explanations[1] + ".";
  }

  return (
    explanations
      .slice(0, -1)
      .map((e) => titleCase(e))
      .join(", ") +
    ", and " +
    explanations[explanations.length - 1] +
    "."
  );
}

// ─── Format meal components ────────────────────────────────────────────────────

export function formatMealComponents(items: string[]): FormattedMealComponent[] {
  if (!items || items.length === 0) {
    return [];
  }

  return items
    .filter((item) => item && item.trim())
    .map((item) => {
      const cleanItem = item.toLowerCase().trim();
      const description = INGREDIENT_DESCRIPTIONS[cleanItem] || cleanItem;

      // Extract quantity if present (e.g., "100g rice" -> "100g")
      const quantityMatch = item.match(/(\d+\s*(?:g|ml|cup|bowl|spoon|tbsp))/i);
      const quantity = quantityMatch ? quantityMatch[1] : undefined;

      return {
        item: titleCase(cleanItem),
        description: titleCase(description),
        quantity: quantity,
      };
    });
}

// ─── Generate condition-aware tags ────────────────────────────────────────────

export function generateMealTags(
  items: string[],
  macros?: {
    calories?: number;
    protein?: number;
    carbs?: number;
    fat?: number;
    fiber?: number;
  },
  conditions?: string[]
): string[] {
  const tags: Set<string> = new Set();

  if (!items) items = [];

  // Macro-based tags
  if (macros) {
    if (macros.protein && macros.protein >= 25) tags.add("High Protein");
    if (macros.fiber && macros.fiber >= 8) tags.add("High Fiber");
    if (macros.fat && macros.fat <= 5) tags.add("Low Fat");
    if (macros.carbs && macros.carbs <= 30) tags.add("Low Carb");
    if (macros.calories && macros.calories <= 300) tags.add("Light Meal");
  }

  // Ingredient-based tags
  const hasLowGI = items.some((i) =>
    ["oats", "brown rice", "dal", "ragi", "millets"].some((lg) =>
      i.toLowerCase().includes(lg)
    )
  );
  if (hasLowGI) tags.add("Low GI");

  const hasOmega3 = items.some((i) =>
    ["fish", "walnut", "flax"].some((o3) => i.toLowerCase().includes(o3))
  );
  if (hasOmega3) tags.add("Omega-3");

  const isVegetarian = items.every(
    (i) =>
      !["chicken", "fish", "meat", "beef", "lamb", "mutton"].some((m) =>
        i.toLowerCase().includes(m)
      )
  );
  if (isVegetarian) tags.add("Vegetarian");

  // Condition-based tags
  if (conditions) {
    if (conditions.some((c) => c.toLowerCase().includes("diabetes"))) {
      tags.add("Diabetes Friendly");
    }
    if (conditions.some((c) => c.toLowerCase().includes("hypertension"))) {
      tags.add("Heart Healthy");
    }
    if (conditions.some((c) => c.toLowerCase().includes("weight"))) {
      tags.add("Weight Loss");
    }
  }

  return Array.from(tags).slice(0, 5); // Return max 5 tags
}

// ─── Utility functions ─────────────────────────────────────────────────────────

function titleCase(str: string): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

// ─── Main formatter function ──────────────────────────────────────────────────

interface RawMealInput {
  meal_name?: string;
  meal_type?: string;
  cuisine?: string;
  explanation?: string;
  description?: string;
  items?: Array<string | { food_name?: string; name?: string }> | string;
  total_nutrition?: {
    calories?: number;
    protein_g?: number;
    carbs_g?: number;
    fat_g?: number;
    fiber_g?: number;
  };
  total_calories?: number;
  total_protein?: number;
  protein_g?: number;
  total_carbs?: number;
  carbs_g?: number;
  total_fat?: number;
  fat_g?: number;
  total_fiber?: number;
  fiber_g?: number;
}

export function formatMeal(
  rawMeal: RawMealInput,
  conditions?: string[]
): FormattedMeal {
  // Extract data with fallbacks
  const items = Array.isArray(rawMeal.items)
    ? rawMeal.items.map((i) =>
        typeof i === "string" ? i : i.food_name || i.name || ""
      )
    : typeof rawMeal.items === "string"
      ? [rawMeal.items]
      : [];

  const mealType = rawMeal.meal_type || "lunch";

  const macros = {
    calories: rawMeal.total_nutrition?.calories || rawMeal.total_calories || 0,
    protein:
      rawMeal.total_nutrition?.protein_g ||
      rawMeal.total_protein ||
      rawMeal.protein_g ||
      0,
    carbs:
      rawMeal.total_nutrition?.carbs_g ||
      rawMeal.total_carbs ||
      rawMeal.carbs_g ||
      0,
    fat:
      rawMeal.total_nutrition?.fat_g || rawMeal.total_fat || rawMeal.fat_g || 0,
    fiber:
      rawMeal.total_nutrition?.fiber_g ||
      rawMeal.total_fiber ||
      rawMeal.fiber_g ||
      undefined,
  };

  return {
    title:
      (!rawMeal.meal_name || rawMeal.meal_name.includes(" + "))
        ? generatePreparedMealTitle(items, rawMeal.cuisine || "indian", mealType)
        : rawMeal.meal_name,
    description:
      rawMeal.explanation ||
      rawMeal.description ||
      generateMealDescription(items, mealType, conditions),
    components: formatMealComponents(items),
    whyItWorks: generateWhyThisWorks(items, conditions, macros),
    tags: generateMealTags(items, macros, conditions),
    macros: macros,
  };
}

// ─── Batch format meals ────────────────────────────────────────────────────────

export function formatMeals(
  rawMeals: RawMealInput[],
  conditions?: string[]
): FormattedMeal[] {
  return rawMeals.map((meal) => formatMeal(meal, conditions));
}
