// services/cacheService.js
// BUG-21 fix: Was a competing cache implementation alongside utils/cache.js.
//             Now a thin shim that re-exports the canonical cache from utils/cache.js.
//             Any code that imports cacheService gets the same singleton.

const cache = require('../utils/cache');

module.exports = cache;
