/**
 * Meal Generation Report Service
 * 
 * CRITICAL FIX #9: Create auditable generation report
 * 
 * Stores comprehensive metadata about meal generation:
 * - Why a meal was selected
 * - Why candidates were rejected
 * - Nutrition breakdown
 * - Condition compatibility
 * - Mapping confidence
 * - Diversity adjustments
 */

/**
 * Create detailed generation report for a single meal
 */
function createMealGenerationReport(meal, context = {}) {
  const report = {
    timestamp: new Date().toISOString(),
    meal_id: meal.meal_id || null,
    meal_name: meal.meal_name,
    meal_type: context.meal_type || 'unknown',

    // Selection reasoning
    selection: {
      reason: context.selection_reason || 'Best candidate after validation',
      rank: context.rank || 1,
      total_candidates: context.total_candidates || 1,
      score: context.score || 0,
      score_breakdown: context.score_breakdown || {}
    },

    // Nutrition details
    nutrition: {
      calories: meal.nutrition?.calories || 0,
      carbs_g: meal.nutrition?.carbs || 0,
      protein_g: meal.nutrition?.protein || 0,
      fat_g: meal.nutrition?.fat || 0,
      fiber_g: meal.nutrition?.fiber || 0,
      sodium_mg: meal.nutrition?.sodium || 0,
      sugar_g: meal.nutrition?.sugar || 0,
      glycemic_index: meal.nutrition?.glycemic_index || 0,
      macro_ratio: calculateMacroRatio(meal.nutrition || {})
    },

    // Condition compatibility
    condition_compatibility: {
      conditions: context.conditions || [],
      compatibility_score: context.condition_compatibility_score || 0,
      validation_result: context.validation_result || {},
      warnings: context.validation_warnings || [],
      passed_hard_constraints: context.passed_hard_constraints || true
    },

    // Ingredient mapping
    ingredient_mapping: {
      total_ingredients: (meal.ingredients || []).length,
      mapping_success_rate: context.mapping_success_rate || 100,
      mapping_log: context.mapping_log || [],
      failed_ingredients: context.failed_ingredients || [],
      avg_mapping_confidence: context.avg_mapping_confidence || 1.0
    },

    // Diversity tracking
    diversity: {
      diversity_score: context.diversity_score || 100,
      is_unique_meal: context.is_unique_meal !== false,
      protein_family: context.protein_family || null,
      carb_family: context.carb_family || null,
      cuisine: meal.cuisine || 'unknown',
      diversity_adjustments: context.diversity_adjustments || []
    },

    // AI template details
    template_generation: {
      template_id: context.template_id || null,
      ai_confidence: context.ai_confidence || 0,
      parsing_method: context.parsing_method || 'unknown',
      parsing_attempts: context.parsing_attempts || 1,
      tags: meal.tags || []
    },

    // Portion scaling
    portion_scaling: {
      scale_factor: context.scale_factor || 1.0,
      original_calories: context.original_calories || null,
      target_calories: context.target_calories || null,
      portion_warnings: context.portion_warnings || [],
      portions_realistic: context.portions_realistic !== false
    },

    // Fallback information
    fallback_info: {
      was_fallback: context.was_fallback || false,
      fallback_reason: context.fallback_reason || null,
      retry_count: context.retry_count || 0
    },

    // Metadata
    metadata: {
      generation_method: context.generation_method || 'hybrid_ai_deterministic',
      user_id: context.user_id || null,
      plan_id: context.plan_id || null,
      request_id: context.request_id || null,
      processing_time_ms: context.processing_time_ms || 0,
      version: '2.0',
      is_medical_approved: context.passed_hard_constraints === true
    }
  };

  return report;
}

/**
 * Calculate macro ratio percentages
 */
function calculateMacroRatio(nutrition) {
  const carbs = nutrition.carbs || 0;
  const protein = nutrition.protein || 0;
  const fat = nutrition.fat || 0;

  const total = carbs + protein + fat;
  if (total === 0) {
    return { carbs_percent: 0, protein_percent: 0, fat_percent: 0 };
  }

  return {
    carbs_percent: Math.round((carbs / total) * 100),
    protein_percent: Math.round((protein / total) * 100),
    fat_percent: Math.round((fat / total) * 100)
  };
}

/**
 * Create report for rejected candidate
 */
function createRejectionReport(candidate, rejectionReason, rejectionDetails = {}) {
  return {
    timestamp: new Date().toISOString(),
    meal_name: candidate.meal_name,
    rejection_reason: rejectionReason,
    rejection_category: categorizeRejection(rejectionReason),
    details: {
      nutrition: candidate.nutrition || {},
      constraints_violated: rejectionDetails.constraints_violated || [],
      mapping_failures: rejectionDetails.mapping_failures || [],
      diversity_conflict: rejectionDetails.diversity_conflict || null,
      other_issues: rejectionDetails.other_issues || []
    }
  };
}

/**
 * Categorize rejection reason
 */
function categorizeRejection(reason) {
  const lowerReason = String(reason).toLowerCase();

  if (lowerReason.includes('calor')) return 'CALORIE_VIOLATION';
  if (lowerReason.includes('carb')) return 'CARB_VIOLATION';
  if (lowerReason.includes('sodium')) return 'SODIUM_VIOLATION';
  if (lowerReason.includes('sugar')) return 'SUGAR_VIOLATION';
  if (lowerReason.includes('protein')) return 'PROTEIN_VIOLATION';
  if (lowerReason.includes('map')) return 'MAPPING_FAILURE';
  if (lowerReason.includes('diversity')) return 'DIVERSITY_CONFLICT';
  if (lowerReason.includes('condition')) return 'CONDITION_MISMATCH';
  if (lowerReason.includes('medical')) return 'MEDICAL_SAFETY';

  return 'OTHER';
}

/**
 * Create daily generation summary
 */
function createDailyGenerationSummary(meals = [], dayMetadata = {}) {
  const successCount = meals.filter(m => m.generation_report).length;
  const failedCount = (dayMetadata.rejected_candidates || []).length;

  return {
    date: new Date().toISOString(),
    user_id: dayMetadata.user_id,
    day_number: dayMetadata.day_number || 0,

    // Summary statistics
    statistics: {
      total_meals_generated: meals.length,
      successful_generations: successCount,
      failed_candidates: failedCount,
      total_candidates_evaluated: dayMetadata.total_candidates || 0,
      generation_success_rate: meals.length > 0 ? Math.round((successCount / meals.length) * 100) : 0,
      avg_processing_time_ms: calculateAverageTime(meals),
      total_time_ms: dayMetadata.total_time_ms || 0
    },

    // Meal details
    meals: meals.map((meal, index) => ({
      sequence: index + 1,
      meal_type: meal.meal_type,
      meal_name: meal.meal_name,
      score: meal.score || 0,
      report_id: meal.report_id || null
    })),

    // Rejection analysis
    rejections: {
      total_rejected: failedCount,
      by_category: (dayMetadata.rejected_candidates || []).reduce((acc, rej) => {
        const category = categorizeRejection(rej.rejection_reason);
        acc[category] = (acc[category] || 0) + 1;
        return acc;
      }, {}),
      top_rejection_reasons: getTopRejectionReasons(dayMetadata.rejected_candidates || [])
    },

    // Condition satisfaction
    conditions: {
      user_conditions: dayMetadata.user_conditions || [],
      all_meals_passed_validation: dayMetadata.all_passed_validation || false,
      constraint_violations: dayMetadata.constraint_violations || [],
      warnings: dayMetadata.warnings || []
    },

    // Diversity metrics
    diversity: {
      unique_meals: new Set(meals.map(m => m.meal_name)).size,
      unique_cuisines: new Set(meals.map(m => m.cuisine)).size,
      unique_protein_sources: new Set(meals.map(m => m.protein_family).filter(Boolean)).size,
      avg_diversity_score: calculateAverageDiversityScore(meals)
    },

    // Metadata
    metadata: {
      generation_mode: dayMetadata.generation_mode || 'hybrid_ai_deterministic',
      feature_flags: dayMetadata.feature_flags || {},
      fallback_used: dayMetadata.fallback_used || false,
      fallback_count: dayMetadata.fallback_count || 0
    }
  };
}

/**
 * Helper: Calculate average processing time
 */
function calculateAverageTime(meals = []) {
  if (meals.length === 0) return 0;
  const total = meals.reduce((sum, meal) => sum + (meal.processing_time_ms || 0), 0);
  return Math.round(total / meals.length);
}

/**
 * Helper: Get top rejection reasons
 */
function getTopRejectionReasons(rejections = []) {
  const reasons = {};
  rejections.forEach(rej => {
    const reason = rej.rejection_reason || 'Unknown';
    reasons[reason] = (reasons[reason] || 0) + 1;
  });

  return Object.entries(reasons)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([reason, count]) => ({ reason, count }));
}

/**
 * Helper: Calculate average diversity score
 */
function calculateAverageDiversityScore(meals = []) {
  if (meals.length === 0) return 0;
  const total = meals.reduce((sum, meal) => sum + (meal.diversity_score || 0), 0);
  return Math.round(total / meals.length);
}

/**
 * Export report to JSON
 */
function exportReportAsJSON(report) {
  return JSON.stringify(report, null, 2);
}

/**
 * Format report for database storage
 */
function formatReportForDatabase(report) {
  return {
    report_data: report,
    report_type: report.metadata?.report_type || 'meal_generation',
    user_id: report.metadata?.user_id || null,
    plan_id: report.metadata?.plan_id || null,
    created_at: report.timestamp,
    is_medical_approved: report.metadata?.is_medical_approved !== false
  };
}

module.exports = {
  createMealGenerationReport,
  createRejectionReport,
  createDailyGenerationSummary,
  calculateMacroRatio,
  categorizeRejection,
  exportReportAsJSON,
  formatReportForDatabase
};
