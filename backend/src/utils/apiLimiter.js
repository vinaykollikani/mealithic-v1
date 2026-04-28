// backend/src/utils/apiLimiter.js

const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');
const redis = require('redis');

const redisClient = redis.createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Gemini API rate limiter
const geminiLimiter = {
    windowMs: 60 * 1000, // 1 minute
    max: 15, // 15 requests per minute
    message: 'Too many AI requests, please try again later'
};

// Meal generation limiter (per user)
const mealGenerationLimiter = rateLimit({
    store: new RedisStore({
        client: redisClient,
        prefix: 'meal_gen_limit:'
    }),
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // 5 meal plans per hour per user
    message: 'Meal generation limit reached. Please wait before generating another plan.',
    keyGenerator: (req) => req.user.id
});

module.exports = {
    geminiLimiter,
    mealGenerationLimiter
};