// utils/cache.js
// FIX BUG-13: Imported `node-cache` which was NOT in package.json → startup crash
// FIX BUG-21: Two competing cache implementations — this is now the SINGLE canonical cache
//             (cacheService.js re-exports from here; do not import node-cache anywhere)

const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour

class TTLCache {
  constructor() {
    this._store = new Map();
  }

  /**
   * set(key, value, ttlMs?)
   * Stores a value with an optional TTL (defaults to 1 hour).
   */
  set(key, value, ttlMs = DEFAULT_TTL_MS) {
    const expiresAt = Date.now() + ttlMs;
    this._store.set(key, { value, expiresAt });
  }

  /**
   * get(key)
   * Returns the value if present and not expired, otherwise null.
   */
  get(key) {
    const entry = this._store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this._store.delete(key);
      return null;
    }
    return entry.value;
  }

  /**
   * has(key)
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * delete(key)
   */
  delete(key) {
    this._store.delete(key);
  }

  /**
   * clear()
   */
  clear() {
    this._store.clear();
  }

  /**
   * size — number of non-expired entries
   */
  get size() {
    this._evictExpired();
    return this._store.size;
  }

  _evictExpired() {
    const now = Date.now();
    for (const [key, entry] of this._store.entries()) {
      if (now > entry.expiresAt) this._store.delete(key);
    }
  }
}

// Export a singleton instance
module.exports = new TTLCache();
