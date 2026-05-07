// middleware/adminMiddleware.js
// Verifies the authenticated user has admin privileges.
// Schema: user_profiles PK is `id`, admin flag is `is_admin` (boolean)

'use strict';

const { supabase } = require('../config/supabase');

async function requireAdmin(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('is_admin')
      .eq('id', userId)        // FIX: PK is `id` not `user_id`
      .single();

    if (error || !profile) {
      return res.status(403).json({ error: 'Access denied: profile not found' });
    }

    if (!profile.is_admin) {   // FIX: column is `is_admin` (boolean), not `role`
      return res.status(403).json({ error: 'Access denied: admin privileges required' });
    }

    next();
  } catch (err) {
    console.error('[adminMiddleware]', err);
    return res.status(500).json({ error: 'Authorization check failed' });
  }
}

module.exports = { requireAdmin, isAdmin: requireAdmin };