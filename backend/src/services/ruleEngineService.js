// backend/src/services/ruleEngineService.js

const supabase = require("../config/supabase");

/**
 * Fetch rule for a condition
 */
async function getRule(conditionId) {
  const { data, error } = await supabase
    .from("condition_rules")
    .select("*")
    .eq("condition_id", conditionId)
    .single();

  if (error) {
    console.error("Rule fetch error:", error);
    return null;
  }

  return data;
  return rows[0];
}

/**
 * Merge constraints safely (min/max logic)
 */
function mergeConstraints(base, incoming) {
  if (!incoming) return base;

  for (const key in incoming) {
    const incomingValue = incoming[key];

    if (!base[key]) {
      base[key] = { ...incomingValue };
    } else {
      base[key] = {
        min: Math.max(base[key].min || 0, incomingValue.min || 0),
        max: Math.min(base[key].max || Infinity, incomingValue.max || Infinity),
      };
    }
  }

  return base;
}

/**
 * Apply hard constraints (STRICT rules)
 */
function applyHardConstraints(finalConstraints, rule) {
  if (!rule.hard_constraints) return finalConstraints;

  for (const constraint of rule.hard_constraints) {
    switch (constraint) {
      case "no_high_sodium":
        finalConstraints.sodium = {
          min: finalConstraints.sodium?.min || 0,
          max: Math.min(finalConstraints.sodium?.max || Infinity, 1500),
        };
        break;

      case "low_sugar":
        finalConstraints.sugar = {
          min: finalConstraints.sugar?.min || 0,
          max: Math.min(finalConstraints.sugar?.max || Infinity, 25),
        };
        break;

      case "low_carb":
        finalConstraints.carbs = {
          min: finalConstraints.carbs?.min || 0,
          max: Math.min(finalConstraints.carbs?.max || Infinity, 150),
        };
        break;

      case "high_fiber_required":
        finalConstraints.fiber = {
          min: Math.max(finalConstraints.fiber?.min || 0, 25),
          max: finalConstraints.fiber?.max || Infinity,
        };
        break;

      default:
        break;
    }
  }

  return finalConstraints;
}

/**
 * MAIN FUNCTION
 * Computes final constraints based on conditions
 */
async function computeConstraints(user, prioritizedConditions) {
  let finalConstraints = {};

  for (const condition of prioritizedConditions) {
    const rule = await getRule(condition.id);

    if (!rule) continue;

    // Combine all rule parts
    const combinedConstraints = {
      ...(rule.macronutrient_targets || {}),
      ...(rule.micronutrient_constraints || {}),
      ...(rule.glycemic_controls || {}),
    };

    // Step 1: Merge constraints
    finalConstraints = mergeConstraints(finalConstraints, combinedConstraints);

    // Step 2: Apply hard constraints
    finalConstraints = applyHardConstraints(finalConstraints, rule);
  }

  return finalConstraints;
}

module.exports = {
  computeConstraints,
};
