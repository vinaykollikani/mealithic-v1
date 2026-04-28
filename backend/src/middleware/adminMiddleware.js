// backend/src/middleware/adminMiddleware.js
// Verifies the authenticated user is an admin.
// Must be used AFTER the `protect` middleware.

const { supabase } = require('../config/supabase');

const isAdmin = async (req, res, next) => {
  try {
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('is_admin')
      .eq('id', req.user.id)
      .single();

    if (error || !profile) {
      return res.status(403).json({ error: 'Access denied: profile not found' });
    }

    if (!profile.is_admin) {
      return res.status(403).json({ error: 'Access denied: admin privileges required' });
    }

    next();
  } catch (err) {
    console.error('[isAdmin] Error:', err);
    return res.status(500).json({ error: 'Authorization check failed' });
  }
};

module.exports = { isAdmin };
