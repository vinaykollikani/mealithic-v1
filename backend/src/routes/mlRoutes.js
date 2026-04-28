const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const axios   = require('axios');

const ML_URL = () => process.env.ML_SERVICE_URL || 'http://localhost:8000';

router.post('/predict', protect, async (req, res) => {
  try {
    const { data } = await axios.post(`${ML_URL()}/predict-meal-score`, req.body, { timeout: 5000 });
    res.json(data);
  } catch {
    res.json({ preference_score: 0.5, source: 'fallback' });
  }
});

router.get('/health', async (req, res) => {
  try {
    const { data } = await axios.get(`${ML_URL()}/health`, { timeout: 5000 });
    res.json(data);
  } catch {
    res.json({ status: 'unavailable', model_loaded: false });
  }
});

module.exports = router;