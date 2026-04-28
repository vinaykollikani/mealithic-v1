// backend/src/services/cacheService.js

const cache = new Map();

/**
 * Create a cache key from user + constraints
 */
function createKey(userId, constraints) {
  return `${userId}_${JSON.stringify(constraints)}`;
}

/**
 * Get cached data
 */
function get(key) {
  const entry = cache.get(key);

  if (!entry) return null;

  // Expire after 1 hour
  if (Date.now() > entry.expiry) {
    cache.delete(key);
    return null;
  }

  entry.hits++;
  return entry.data;
}

/**
 * Set cache
 */
function set(key, data, ttl = 60 * 60 * 1000) {
  cache.set(key, {
    data,
    expiry: Date.now() + ttl,
    hits: 0
  });
}

module.exports = {
  createKey,
  get,
  set
};