'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/adminMiddleware');
const { supabase } = require('../config/supabase');

// Every admin route requires: valid JWT AND is_admin = true
const adminGuard = [protect, isAdmin];

const ALLOWED_DIET_STYLES = new Set(['veg', 'vegan', 'non-veg']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function pickFoodPayload(body = {}, requireAll = false) {
  const payload = {};
  const strFields = ['name', 'category', 'cuisine', 'ingredients', 'data_source', 'fdc_id', 'source_license', 'source_url'];
  for (const f of strFields) {
    if (body[f] !== undefined && body[f] !== null) {
      payload[f] = String(body[f]).trim();
    }
  }
  if (body.diet_style !== undefined) {
    const d = String(body.diet_style).toLowerCase().trim();
    if (!ALLOWED_DIET_STYLES.has(d)) {
      return { error: 'diet_style must be veg, vegan, or non-veg' };
    }
    payload.diet_style = d;
  }

  const requiredNum = ['calories', 'protein_g', 'carbs_g', 'fat_g', 'fiber_g', 'sugar_g', 'sodium_mg'];
  for (const f of requiredNum) {
    if (body[f] !== undefined && body[f] !== '') {
      const n = Number(body[f]);
      if (!Number.isFinite(n) || n < 0) return { error: `${f} must be a non-negative number` };
      payload[f] = f === 'calories' ? Math.round(n) : n;
    }
  }

  // Nullable nutrient fields — NULL means unknown (never coerced to 0)
  const nullableNum = ['added_sugar_g', 'saturated_fat_g', 'potassium_mg', 'cholesterol_mg'];
  for (const f of nullableNum) {
    if (body[f] !== undefined) {
      if (body[f] === null || body[f] === '') {
        payload[f] = null;
      } else {
        const n = Number(body[f]);
        if (!Number.isFinite(n) || n < 0) return { error: `${f} must be null or a non-negative number` };
        payload[f] = n;
      }
    }
  }

  if (Array.isArray(body.allergens)) {
    payload.allergens = body.allergens.map(a => String(a).toLowerCase().trim()).filter(Boolean);
  }
  if (Array.isArray(body.food_tags)) {
    payload.food_tags = body.food_tags.map(t => String(t).toLowerCase().trim()).filter(Boolean);
  }

  if (requireAll) {
    for (const f of ['name', 'category', 'diet_style', 'cuisine', 'calories']) {
      if (payload[f] === undefined || payload[f] === '') {
        return { error: `Field "${f}" is required` };
      }
    }
  }

  return { payload };
}

// ── FOODS ──────────────────────────────────────────────────────────────────

router.get('/foods', adminGuard, async (_req, res) => {
  const { data, error } = await supabase.from('foods').select('*').order('food_id');
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.json({ success: true, data: data || [] });
});

router.post('/foods', adminGuard, async (req, res) => {
  const { payload, error: valErr } = pickFoodPayload(req.body, true);
  if (valErr) return res.status(400).json({ success: false, error: valErr });

  const { data, error } = await supabase.from('foods').insert(payload).select().single();
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.status(201).json({ success: true, data });
});

router.put('/foods/:id', adminGuard, async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid food ID' });
  }
  const { payload, error: valErr } = pickFoodPayload(req.body, false);
  if (valErr) return res.status(400).json({ success: false, error: valErr });

  const { data, error } = await supabase
    .from('foods')
    .update(payload)
    .eq('food_id', id)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data) return res.status(404).json({ success: false, error: 'Food not found' });
  return res.json({ success: true, data });
});

router.delete('/foods/:id', adminGuard, async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid food ID' });
  }

  const { data, error } = await supabase.from('foods').delete().eq('food_id', id).select('food_id');
  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data || data.length === 0) return res.status(404).json({ success: false, error: 'Food not found' });
  return res.json({ success: true, data: { deleted_id: id } });
});

// ── CONDITION RULES ────────────────────────────────────────────────────────

router.get('/condition-rules', adminGuard, async (_req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .select('*, conditions!condition_rules_condition_pk_fkey(name, category, is_supported)')
    .order('condition_id');
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.json({ success: true, data: data || [] });
});

router.put('/condition-rule/:id', adminGuard, async (req, res) => {
  const ruleId = String(req.params.id || '');
  if (!UUID_RE.test(ruleId)) {
    return res.status(400).json({ success: false, error: 'Invalid condition rule UUID' });
  }

  const allowedFields = [
    'macronutrient_targets',
    'micronutrient_constraints',
    'glycemic_controls',
    'boolean_flags',
    'hard_constraints',
    'priority_tracking_nutrients',
    'source_name',
    'source_url',
    'source_quote',
    'guideline_notes',
    'is_verified',
  ];

  const updatePayload = {};
  for (const field of allowedFields) {
    if (req.body?.[field] !== undefined) {
      updatePayload[field] = req.body[field];
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    return res.status(400).json({ success: false, error: 'No valid rule fields provided' });
  }

  const { data, error } = await supabase
    .from('condition_rules')
    .update(updatePayload)
    .eq('id', ruleId)
    .select()
    .maybeSingle();

  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data) return res.status(404).json({ success: false, error: 'Condition rule not found' });
  return res.json({ success: true, data });
});

// ── MEAL TEMPLATES ─────────────────────────────────────────────────────────

router.get('/meal-templates', adminGuard, async (_req, res) => {
  const { data, error } = await supabase
    .from('meal_templates')
    .select('*')
    .order('template_id');
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.json({ success: true, data: data || [] });
});

router.post('/meal-templates', adminGuard, async (req, res) => {
  const { meal_type, diet_style, cuisine, protein_source, carb_source, vegetable, extra, is_safe_fallback } = req.body || {};
  if (!meal_type || !diet_style || !cuisine) {
    return res.status(400).json({ success: false, error: 'meal_type, diet_style, and cuisine are required' });
  }
  const normDiet = String(diet_style).toLowerCase().trim();
  if (!ALLOWED_DIET_STYLES.has(normDiet)) {
    return res.status(400).json({ success: false, error: 'diet_style must be veg, vegan, or non-veg' });
  }

  const { data, error } = await supabase
    .from('meal_templates')
    .insert({
      meal_type: String(meal_type).trim(),
      diet_style: normDiet,
      cuisine: String(cuisine).trim().toLowerCase(),
      protein_source: protein_source ? String(protein_source).trim() : null,
      carb_source: carb_source ? String(carb_source).trim() : null,
      vegetable: vegetable ? String(vegetable).trim() : null,
      extra: extra ? String(extra).trim() : null,
      is_safe_fallback: Boolean(is_safe_fallback),
    })
    .select()
    .single();

  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.status(201).json({ success: true, data });
});

// ── STATS ──────────────────────────────────────────────────────────────────

router.get('/stats', adminGuard, async (_req, res) => {
  try {
    const [
      { count: u },
      { count: p },
      { count: f },
      { count: ml },
    ] = await Promise.all([
      supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
      supabase.from('meal_plans').select('*', { count: 'exact', head: true }),
      supabase.from('foods').select('*', { count: 'exact', head: true }),
      supabase.from('user_meal_logs').select('*', { count: 'exact', head: true }),
    ]);

    const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    const { data: weeklyPlans } = await supabase
      .from('meal_plans')
      .select('created_at')
      .gte('created_at', sevenDaysAgo)
      .order('created_at');

    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const dayMap = {};
    (weeklyPlans || []).forEach(plan => {
      const d = new Date(plan.created_at);
      const label = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
      dayMap[label] = (dayMap[label] || 0) + 1;
    });
    const chart_data = dayNames.map(d => ({ date: d, meals: dayMap[d] || 0 }));

    return res.json({
      success: true,
      data: {
        total_users: u || 0,
        total_meal_plans: p || 0,
        total_foods: f || 0,
        total_logs: ml || 0,
        chart_data,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;