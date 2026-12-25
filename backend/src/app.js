// backend/src/app.js — FIXED
//
// BUG-9 FIXED: CORS was hard-coded to 'http://localhost:3000'. Any request from
//              a different port (e.g. 3001 during tests) or a deployed frontend
//              was rejected with a CORS error. Now reads FRONTEND_URL from env
//              and falls back to localhost:3000.
//
// BUG-10 FIXED: Global error handler was not sending { success: false } format,
//               breaking the frontend handle() function which expected that shape.

'use strict';

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes       = require('./routes/authRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const mealRoutes       = require('./routes/mealRoutes');
const swapRoutes       = require('./routes/swapRoutes');
const recipeRoutes     = require('./routes/recipeRoutes');
const chatbotRoutes    = require('./routes/chatbotRoutes');
const mlRoutes         = require('./routes/mlRoutes');
const adminRoutes      = require('./routes/adminRoutes');
const temporaryRoutes  = require('./routes/temporaryRoutes');
const userRoutes       = require('./routes/userRoutes');
const nutritionRoutes  = require('./routes/nutritionRoutes');

const { generalLimiter } = require('./middleware/rateLimiter');

const app = express();

// FIX BUG-9: Allow multiple origins; read from env for deploy flexibility
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3001',
  'http://localhost:3002',
];

const corsOptions = {
  origin(origin, callback) {
    // Allow requests with no origin (e.g. curl, Postman, mobile apps)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions)); // pre-flight for all routes

app.use(express.json({ limit: '10mb' }));

// Rate limiter on all /api routes
app.use('/api', generalLimiter);

app.use('/api/auth',       authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/meals',      mealRoutes);
app.use('/api/swap',       swapRoutes);
app.use('/api/recipes',    recipeRoutes);
app.use('/api/chatbot',    chatbotRoutes);
app.use('/api/ml',         mlRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/temporary',  temporaryRoutes);
app.use('/api/user',       userRoutes);
app.use('/api/nutrition',  nutritionRoutes);

app.get('/health', (_req, res) =>
  res.json({
    status: 'ok',
    service: 'mealithic-backend',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  })
);

// 404 handler
app.use((req, res) =>
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.path} not found`,
  })
);

// FIX BUG-10: Global error handler now returns { success: false } shape
// so frontend handle() can parse it correctly instead of crashing.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('[app] Unhandled error:', err.message || err);
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    error: err.message || 'Internal server error',
  });
});

// Port 5000 is reserved by macOS AirPlay — use 5001 by default
const PORT = process.env.PORT || 5001;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🚀 Mealithic backend running on port ${PORT}`);
    console.log(`   Health check : http://localhost:${PORT}/health`);
    console.log(`   Allowed CORS : ${allowedOrigins.join(', ')}\n`);
  });
}

module.exports = app;