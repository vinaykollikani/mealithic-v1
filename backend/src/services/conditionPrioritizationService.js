// services/conditionPrioritizationService.js
// FIX BUG-08: sort() used `a.priority_level - b.priority_level`
//             but the objects have `severity` (string), not `priority_level`
//             → NaN - NaN = NaN → sort produced random order

const SEVERITY_RANK = {
  severe:   3,
  moderate: 2,
  mild:     1,
  unknown:  0,
};

/**
 * Sorts user conditions by severity, descending (severe first).
 * This ensures that when merging nutrition constraints, the strictest
 * (most severe) conditions are applied last and therefore win.
 *
 * @param {Array} conditions - Array of user condition objects with a `severity` string field
 * @returns {Array} Sorted copy (original is not mutated)
 */
function prioritizeConditions(conditions) {
  if (!Array.isArray(conditions) || conditions.length === 0) return [];

  return [...conditions].sort((a, b) => {
    // BUG-08 fix: use `severity` string field, not `priority_level`
    const rankA = SEVERITY_RANK[a.severity?.toLowerCase()] ?? 0;
    const rankB = SEVERITY_RANK[b.severity?.toLowerCase()] ?? 0;
    return rankB - rankA; // descending: severe(3) first
  });
}

/**
 * Groups conditions by body system / type for display purposes
 */
function groupConditionsByType(conditions) {
  return conditions.reduce((groups, condition) => {
    const type = condition.condition_type || 'other';
    if (!groups[type]) groups[type] = [];
    groups[type].push(condition);
    return groups;
  }, {});
}

/**
 * Returns the most severe condition from a list
 */
function getMostSevereCondition(conditions) {
  if (!conditions || conditions.length === 0) return null;
  return prioritizeConditions(conditions)[0];
}

module.exports = {
  prioritizeConditions,
  groupConditionsByType,
  getMostSevereCondition,
};
