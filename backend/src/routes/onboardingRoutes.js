// backend/src/routes/onboardingRoutes.js
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { recalculateAfterSettingsChange } = require('../services/userSettingsService');
const { normalizeDietStyle } = require('../services/mealCompositionEngine');

const GOAL_MAP = {
  'lose weight':      'weight_loss',
  'maintain weight':  'maintain',
  'gain muscle':      'muscle_gain',
  'improve health':   'maintain',
  'manage condition': 'maintain',
};

function normaliseGoalForDB(rawGoal) {
  return GOAL_MAP[(rawGoal || '').toLowerCase()] || 'maintain';
}

router.post('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  const {
    full_name, age, gender, height_cm, weight_kg, activity_level, goal,
    calorie_target, recipe_detail, chatbot_style,
    meal_reminders, water_reminders, weekly_report,
  } = req.body;

  const profileData = { id: userId, updated_at: new Date().toISOString() };

  if (age)            profileData.age           = parseInt(age);
  if (gender)         profileData.gender        = gender.toLowerCase();
  if (height_cm)      profileData.height_cm     = parseFloat(height_cm);
  if (weight_kg)      profileData.weight_kg     = parseFloat(weight_kg);
  if (activity_level) profileData.activity_level = activity_level.toLowerCase();
  if (goal)           profileData.goal          = normaliseGoalForDB(goal);
  if (full_name)      profileData.full_name     = full_name;
  if (calorie_target !== undefined) profileData.calorie_target = parseInt(calorie_target);
  if (recipe_detail)  profileData.recipe_detail = recipe_detail;
  if (chatbot_style)  profileData.chatbot_style = chatbot_style;
  if (meal_reminders  !== undefined) profileData.meal_reminders  = !!meal_reminders;
  if (water_reminders !== undefined) profileData.water_reminders = !!water_reminders;
  if (weekly_report   !== undefined) profileData.weekly_report   = !!weekly_report;

  if (height_cm && weight_kg) {
    const heightM = parseFloat(height_cm) / 100;
    profileData.bmi = parseFloat((parseFloat(weight_kg) / (heightM * heightM)).toFixed(1));
  }

  const { error } = await supabase.from('user_profiles').upsert(profileData);
  if (error) return res.status(500).json({ error: error.message });

  // FIX M-10: Rebuild constraints after profile update (non-blocking)
  recalculateAfterSettingsChange(userId);

  res.json({ success: true, message: 'Profile updated', bmi: profileData.bmi });
});

router.post('/preferences', protect, async (req, res) => {
  const { diet_style, cuisine, meal_frequency } = req.body;
  
  let formattedCuisine = ['indian'];
  if (Array.isArray(cuisine)) {
    formattedCuisine = cuisine.map(c => String(c).toLowerCase().trim());
  } else if (typeof cuisine === 'string') {
    formattedCuisine = [cuisine.toLowerCase().trim()];
  }

  const { error } = await supabase.from('user_profiles').update({
    diet_style:     normalizeDietStyle(diet_style),
    cuisine:        formattedCuisine,
    meal_frequency: parseInt(meal_frequency) || 3,
    updated_at:     new Date().toISOString(),
  }).eq('id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });

  // FIX M-10: Rebuild constraints after preferences update
  recalculateAfterSettingsChange(req.user.id);

  res.json({ success: true, message: 'Preferences saved' });
});

router.post('/conditions', protect, async (req, res) => {
  const { conditions } = req.body;
  await supabase.from('user_conditions').delete().eq('user_id', req.user.id);

  if (conditions && conditions.length > 0) {
    const normalised = conditions.map(c =>
      typeof c === 'string'
        ? { name: c, severity: 'moderate' }
        : { name: c.name, severity: c.severity || 'moderate' }
    );

    const names = normalised.map(c => c.name);
    const { data: condRows, error: lookupErr } = await supabase
      .from('conditions').select('condition_id, name').in('name', names);
    if (lookupErr) return res.status(500).json({ error: lookupErr.message });

    const nameToId = {};
    (condRows || []).forEach(r => { nameToId[r.name] = r.condition_id; });

    const rows = normalised
      .filter(c => nameToId[c.name])
      .map(c => ({ user_id: req.user.id, condition_id: nameToId[c.name], severity: c.severity }));

    if (rows.length > 0) {
      const { error } = await supabase.from('user_conditions').insert(rows);
      if (error) return res.status(500).json({ error: error.message });
    }
  }

  // FIX M-10: Rebuild constraints after conditions change
  recalculateAfterSettingsChange(req.user.id);

  res.json({ success: true, message: `${conditions?.length || 0} conditions saved` });
});

router.post('/complete', protect, async (req, res) => {
  const { error } = await supabase.from('user_profiles')
    .update({ onboarding_done: true, updated_at: new Date().toISOString() })
    .eq('id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Onboarding complete' });
});

router.get('/conditions/list', protect, async (req, res) => {
  const { data, error } = await supabase.from('conditions').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.get('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  try {
    // Fetch profile from user_profiles
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('*, user_conditions(*, conditions(name, category))')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return res.status(404).json({ error: 'Profile not found. Please complete onboarding.' });
    }

    // FIXED: attach email from auth.users — req.user.email is set by Supabase auth
    const result = {
      ...profile,
      email: req.user.email || '',     // req.user comes from supabaseVerify.auth.getUser()
      conditions: (profile.user_conditions || []).map(uc => ({
        id:       uc.condition_id,
        name:     uc.conditions?.name     || '',
        severity: uc.severity,
        category: uc.conditions?.category || '',
      })),
    };

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
module.exports = router;