// backend/src/app.js
const express        = require('express');
const cors           = require('cors');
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

const corsOptions = {
  origin: 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));

// Apply general rate limiter to all API routes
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

app.get('/health', (req, res) => res.json({
  status: 'ok', service: 'mealithic-backend',
  timestamp: new Date().toISOString(), environment: process.env.NODE_ENV,
}));

app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} not found` }));
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// Port 5000 is reserved by macOS AirPlay. Use 5001 instead.
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`\n🚀 Mealithic backend running on port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

module.exports = app;