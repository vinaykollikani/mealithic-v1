const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');

router.get('/me', protect, (req, res) => {
  res.json({ user_id: req.user.id, email: req.user.email, created: req.user.created_at });
});

module.exports = router;