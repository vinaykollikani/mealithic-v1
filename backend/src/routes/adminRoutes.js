// backend/src/routes/adminRoutes.js
const express      = require('express');
const router       = express.Router();
const { protect }  = require('../middleware/authMiddleware');
const { isAdmin }  = require('../middleware/adminMiddleware');
const { supabase } = require('../config/supabase');

// Every admin route requires: valid JWT AND is_admin = true
const adminGuard = [protect, isAdmin];

// ── FOODS ──────────────────────────────────────────────────────────────────

router.get('/foods', adminGuard, async (req, res) => {
  const { data, error } = await supabase.from('foods').select('*').order('food_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/foods', adminGuard, async (req, res) => {
  const { data, error } = await supabase.from('foods').insert(req.body).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

router.put('/foods/:id', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('foods').update(req.body).eq('food_id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/foods/:id', adminGuard, async (req, res) => {
  const { error } = await supabase.from('foods').delete().eq('food_id', req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
});

// ── CONDITION RULES ────────────────────────────────────────────────────────

router.get('/condition-rules', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .select('*, conditions(name, category)')
    .order('condition_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.put('/condition-rule/:id', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .update({ rules_json: req.body.rules_json })
    .eq('rule_id', req.params.id)
    .select()
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ── MEAL TEMPLATES ─────────────────────────────────────────────────────────

router.get('/meal-templates', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_templates').select('*').order('template_id');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/meal-templates', adminGuard, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_templates').insert(req.body).select().single();
  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// ── STATS ──────────────────────────────────────────────────────────────────

router.get('/stats', adminGuard, async (req, res) => {
  try {
    const [
      { count: u },
      { count: p },
      { count: f },
      { count: ml },
    ] = await Promise.all([
      supabase.from('user_profiles').select('*',   { count: 'exact', head: true }),
      supabase.from('meal_plans').select('*',      { count: 'exact', head: true }),
      supabase.from('foods').select('*',           { count: 'exact', head: true }),
      supabase.from('user_meal_logs').select('*',  { count: 'exact', head: true }),
    ]);

    // Last 7 days meal generation trend
    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data: weeklyPlans } = await supabase
      .from('meal_plans')
      .select('created_at')
      .gte('created_at', sevenDaysAgo)
      .order('created_at');

    // Group by day
    const dayMap = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    (weeklyPlans || []).forEach(plan => {
      const d = new Date(plan.created_at);
      const label = dayNames[d.getDay()];
      dayMap[label] = (dayMap[label] || 0) + 1;
    });
    const chart_data = dayNames.map(d => ({ date: d, meals: dayMap[d] || 0 }));

    res.json({
      total_users:      u || 0,
      total_meal_plans: p || 0,
      total_foods:      f || 0,
      total_logs:       ml || 0,
      chart_data,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;