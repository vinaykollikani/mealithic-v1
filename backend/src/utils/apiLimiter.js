// backend/src/utils/apiLimiter.js
// NOTE: Redis-backed rate limiting is not available in dev (redis/rate-limit-redis not installed).
// Use middleware/rateLimiter.js instead — it uses express-rate-limit with in-memory store.

const rateLimit = require('express-rate-limit');

// Gemini API rate limiter — simple in-memory store
const geminiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests, please try again later' },
});

// Meal generation limiter — 5 plans/hour (bypassed in dev)
const mealGenerationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 5 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Meal generation limit reached. Please wait before generating another plan.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  skip: (req) => process.env.NODE_ENV !== 'production',
});

module.exports = {
  geminiLimiter,
  mealGenerationLimiter,
};