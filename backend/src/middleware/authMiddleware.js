const { createClient } = require('@supabase/supabase-js');

// Use ANON key here — only verifying the token, not doing admin operations
const supabaseVerify = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const protect = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header missing' });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Format: Bearer <token>' });
  }

  const { data: { user }, error } = await supabaseVerify.auth.getUser(parts[1]);

  if (error || !user) {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }

  req.user = user; // user.id is a UUID from auth.users
  next();
};

module.exports = { protect };