// backend/src/routes/chatbotRoutes.js
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { chat }     = require('../services/aiChatService');

router.post('/ask', protect, aiLimiter, async (req, res) => {
  const { question, history = [] } = req.body;
  if (!question || question.trim().length === 0)
    return res.status(400).json({ error: 'question is required' });
  if (question.length > 500)
    return res.status(400).json({ error: 'question must be under 500 characters' });

  // history: array of { role: 'user'|'assistant', content: string }
  // Only keep last 10 turns to avoid token bloat
  const trimmedHistory = Array.isArray(history) ? history.slice(-10) : [];

  try {
    const result = await chat(req.user.id, question.trim(), trimmedHistory);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;