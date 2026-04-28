// NEW: backend/src/services/temporaryConditionHandler.js

class TemporaryConditionHandler {
  async handleTemporaryConditions(userId, baseConstraints) {
    // Check for active temporary conditions
    const activeTemporary = await this.getActiveTemporaryConditions(userId);

    if (activeTemporary.length === 0) {
      return baseConstraints; // No temporary conditions
    }

    // Temporary conditions OVERRIDE permanent rules
    console.log(
      `⚠️ Temporary condition detected: ${activeTemporary.map((c) => c.name).join(", ")}`,
    );

    const overriddenConstraints = this.applyTemporaryOverrides(
      baseConstraints,
      activeTemporary,
    );

    return {
      ...overriddenConstraints,
      temporary_conditions_active: activeTemporary.map((c) => c.name),
      override_applied: true,
      restore_date: this.calculateRestoreDate(activeTemporary),
    };
  }

  async getActiveTemporaryConditions(userId) {
    const { data, error } = await supabase
      .from("user_temporary_conditions")
      .select(
        `
                *,
                condition:conditions(*)
            `,
      )
      .eq("user_id", userId)
      .eq("is_active", true)
      .gte("end_date", new Date().toISOString());

    if (error || !data) return [];

    return data.map((tc) => ({
      ...tc.condition,
      started_at: tc.start_date,
      ends_at: tc.end_date,
      severity: tc.severity,
    }));
  }

  applyTemporaryOverrides(baseConstraints, temporaryConditions) {
    let overridden = { ...baseConstraints };

    temporaryConditions.forEach((condition) => {
      switch (condition.name) {
        case "Diarrhea":
          overridden = this.applyDiarrheaOverrides(overridden);
          break;
        case "Constipation":
          overridden = this.applyConstipationOverrides(overridden);
          break;
        case "Fever Recovery":
          overridden = this.applyFeverOverrides(overridden);
          break;
        case "Cold / Flu":
          overridden = this.applyColdFluOverrides(overridden);
          break;
        case "Food Poisoning":
          overridden = this.applyFoodPoisoningOverrides(overridden);
          break;
        case "Dehydration":
          overridden = this.applyDehydrationOverrides(overridden);
          break;
      }
    });

    return overridden;
  }

  applyDiarrheaOverrides(constraints) {
    return {
      ...constraints,
      // CRITICAL OVERRIDES
      fiber_max_g: 10, // LOW fiber temporarily
      fat_max_g: 30, // LOW fat
      avoid_spicy: true,
      high_hydration: true,

      // Override preferred foods
      preferred_foods: [
        "banana",
        "white rice", // Temporarily allow despite diabetes
        "plain yogurt",
        "boiled potato",
        "oatmeal",
        "toast",
      ],

      // Override avoid foods
      avoid_foods: [
        ...constraints.avoid_foods,
        "fried food",
        "spicy food",
        "raw vegetables",
        "dairy (except yogurt)",
        "caffeine",
        "alcohol",
      ],

      // Hydration priority
      hydration_target_ml: 3000,
      ors_recommended: true,

      meal_characteristics: {
        texture: "bland",
        temperature: "room_temperature",
        portion_size: "small_frequent",
      },

      override_reason:
        "DIARRHEA: Low fiber, low fat, bland diet critical for gut recovery",
    };
  }

  applyConstipationOverrides(constraints) {
    return {
      ...constraints,
      // CRITICAL OVERRIDES
      fiber_min_g: 35, // HIGH fiber
      fiber_max_g: 50,
      high_hydration: true,

      preferred_foods: [
        "papaya",
        "guava",
        "prunes",
        "oatmeal",
        "flaxseed",
        "broccoli",
        "whole wheat",
        "beans",
        "lentils",
      ],

      avoid_foods: [
        ...constraints.avoid_foods,
        "white bread",
        "white rice",
        "processed foods",
        "cheese",
        "banana (ripe)",
      ],

      hydration_target_ml: 3500,

      meal_characteristics: {
        fiber_type: "soluble_and_insoluble",
        hydration_with_meals: true,
      },

      override_reason: "CONSTIPATION: High fiber + high water critical",
    };
  }

  applyFeverOverrides(constraints) {
    return {
      ...constraints,
      // Calorie boost for recovery
      daily_calories_min: constraints.daily_calories_min * 1.1,
      daily_calories_max: constraints.daily_calories_max * 1.1,

      // Light, easily digestible
      fat_max_g: 50,
      high_hydration: true,

      preferred_foods: [
        "khichdi",
        "coconut water",
        "fruit juice",
        "banana",
        "light soup",
        "dal water",
        "curd rice",
      ],

      avoid_foods: [
        ...constraints.avoid_foods,
        "fried food",
        "heavy meat",
        "spicy food",
        "raw salads",
      ],

      hydration_target_ml: 3000 + 500 * 0, // +500ml per degree C above 37

      meal_characteristics: {
        texture: "soft",
        temperature: "warm",
        portion_size: "small_frequent",
      },

      override_reason:
        "FEVER: Light, hydrating, easily digestible foods for recovery",
    };
  }

  applyColdFluOverrides(constraints) {
    return {
      ...constraints,
      vitamin_c_priority: true,
      high_hydration: true,
      immune_support: true,

      preferred_foods: [
        "orange",
        "guava",
        "ginger tea",
        "garlic",
        "turmeric milk",
        "chicken soup",
        "lemon water",
        "honey",
        "warm fluids",
      ],

      avoid_foods: [
        ...constraints.avoid_foods,
        "cold beverages",
        "ice cream",
        "fried food",
        "dairy (optional based on phlegm)",
      ],

      hydration_target_ml: 3000,
      warm_fluids_preferred: true,

      meal_characteristics: {
        temperature: "warm",
        vitamin_c_rich: true,
        anti_inflammatory: true,
      },

      override_reason:
        "COLD/FLU: Vitamin C, hydration, immune-boosting foods priority",
    };
  }

  applyFoodPoisoningOverrides(constraints) {
    return {
      ...constraints,
      // Most restrictive - ultra bland
      fiber_max_g: 10,
      fat_max_g: 25,
      high_hydration: true,
      bland_only: true,

      preferred_foods: [
        "plain rice",
        "banana",
        "toast",
        "boiled potato",
        "coconut water",
        "ORS",
        "apple sauce",
      ],

      avoid_foods: [
        ...constraints.avoid_foods,
        "dairy",
        "fried food",
        "spicy food",
        "raw food",
        "meat",
        "eggs",
        "caffeine",
      ],

      hydration_target_ml: 3500,
      ors_required: true,

      meal_characteristics: {
        texture: "ultra_bland",
        portion_size: "very_small_frequent",
        gut_rest_4h: true,
      },

      override_reason:
        "FOOD POISONING: Gut rest + ORS + ultra bland diet critical",
    };
  }

  applyDehydrationOverrides(constraints) {
    return {
      ...constraints,
      // Hydration is #1 priority
      high_hydration: true,
      electrolyte_priority: true,

      preferred_foods: [
        "coconut water",
        "buttermilk",
        "watermelon",
        "cucumber",
        "ORS",
        "soups",
        "broths",
        "citrus fruits",
      ],

      avoid_foods: [
        ...constraints.avoid_foods,
        "alcohol",
        "caffeinated beverages",
        "very salty snacks",
        "energy drinks",
      ],

      hydration_target_ml: 4000,
      ors_recommended: true,
      electrolyte_replacement: true,

      meal_characteristics: {
        high_water_content: true,
        electrolyte_rich: true,
      },

      override_reason:
        "DEHYDRATION: Fluid + electrolyte replacement is critical priority",
    };
  }

  calculateRestoreDate(temporaryConditions) {
    // Find the latest end date among all temporary conditions
    const endDates = temporaryConditions.map((c) => new Date(c.ends_at));
    const latestDate = new Date(Math.max(...endDates));

    return latestDate.toISOString();
  }

  async deactivateExpiredConditions(userId) {
    const { data, error } = await supabase
      .from("user_temporary_conditions")
      .update({ is_active: false })
      .eq("user_id", userId)
      .lt("expires_at", new Date().toISOString())
      .eq("is_active", true);

    return { deactivated: data?.length || 0 };
  }
}

module.exports = { TemporaryConditionHandler };
