'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { chat } = require('../services/aiChatService');

router.post('/ask', protect, aiLimiter, async (req, res) => {
  const { question, history = [] } = req.body || {};
  if (!question || typeof question !== 'string' || question.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'question is required' });
  }
  if (question.length > 500) {
    return res.status(400).json({ success: false, error: 'question must be under 500 characters' });
  }

  const trimmedHistory = Array.isArray(history)
    ? history
        .slice(-10)
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .map(m => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : [];

  try {
    const result = await chat(req.user.id, question.trim(), trimmedHistory);
    if (!result.answer) {
      return res.status(503).json({
        success: false,
        error: result.error || 'AI assistant is currently unavailable',
        context: result.context,
      });
    }
    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;