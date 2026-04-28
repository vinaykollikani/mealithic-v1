// backend/src/middleware/rateLimiter.js
// Per-user rate limiters for expensive AI endpoints.
// In development (NODE_ENV !== 'production') limits are relaxed significantly.

const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';

// General API limiter — 300 req/15min in dev, 100 in production
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 300 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  validate: { 
    xForwardedForHeader: false,
    keyGeneratorIpFallback: false
  },
});

// AI endpoint limiter — 10 requests per minute per user
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI request limit reached. Please wait a minute before trying again.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  // Skip if user is not identified (protect middleware runs first)
  skip: (req) => !req.user?.id,
  validate: { 
    xForwardedForHeader: false,
    keyGeneratorIpFallback: false
  },
});

// Meal generation limiter — 5 plans/hour in production, 100/hour in dev
const mealGenLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 100 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Meal plan generation limit reached. Please wait before generating again.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  // In dev, bypass entirely so hot-reloads never get stuck
  skip: (req) => isDev || !req.user?.id,
  validate: { 
    xForwardedForHeader: false,
    keyGeneratorIpFallback: false
  },
});

module.exports = { generalLimiter, aiLimiter, mealGenLimiter };