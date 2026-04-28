// backend/src/services/userSettingsService.js
// Call this after any settings save to keep constraints current.

const { buildConstraints } = require('./ruleEngineService');

async function recalculateAfterSettingsChange(userId) {
  try {
    await buildConstraints(userId);
    console.log(`[Settings] Constraints recalculated for user ${userId}`);
  } catch (err) {
    // Non-fatal — log and continue. Constraints will rebuild on next meal generation.
    console.error(`[Settings] Failed to recalculate constraints for user ${userId}:`, err.message);
  }
}

module.exports = { recalculateAfterSettingsChange };