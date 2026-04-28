// backend/src/services/conditionPrioritizationService.js

function prioritize(conditions) {
  return conditions.sort((a, b) => {
    return a.priority_level - b.priority_level;
  });
}
module.exports = {
  prioritize
};