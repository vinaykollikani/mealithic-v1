// backend/src/middleware/rateLimiter.js
// Per-user rate limiters for API and expensive AI endpoints.

'use strict';

const rateLimit = require('express-rate-limit');

const isDev = process.env.NODE_ENV !== 'production';

// General API limiter — 300 req/15min in dev, 100 in production
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 300 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' },
  keyGenerator: (req) => req.user?.id || req.ip,
});

// AI endpoint limiter — 10 requests per minute per user
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'AI request limit reached (10/min). Please wait a minute before trying again.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  skip: (req) => !req.user?.id,
});

// Meal generation limiter — 5 plans/hour in production, 100/hour in dev
const mealGenLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: isDev ? 100 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Meal plan generation limit reached. Please wait before generating again.' },
  keyGenerator: (req) => req.user?.id || req.ip,
  skip: (req) => !req.user?.id,
});

module.exports = { generalLimiter, aiLimiter, mealGenLimiter };