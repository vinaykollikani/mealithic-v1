// middleware/authMiddleware.js
// Verifies the Supabase JWT from the Authorization header and attaches
// the decoded user to req.user.  Works as a drop-in for any express route.

const { supabase } = require('../config/supabase');

/**
 * authenticateUser
 * Express middleware — validates Bearer token via Supabase and sets req.user.
 */
async function authenticateUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return res.status(401).json({ error: 'Missing authorization token' });
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = data.user;   // { id, email, ... }
    next();
  } catch (err) {
    console.error('[authMiddleware]', err);
    return res.status(500).json({ error: 'Authentication check failed' });
  }
}

// Export both named styles so any require pattern works:
//   const { authenticateUser } = require('./authMiddleware')
//   const authMiddleware = require('./authMiddleware')  → use as authMiddleware.authenticateUser
module.exports = authenticateUser;
module.exports.authenticateUser = authenticateUser;
module.exports.protect = authenticateUser;   // alias used by authRoutes.js