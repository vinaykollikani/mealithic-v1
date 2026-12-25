'use strict';

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const {
  calculateBMR,
  calculateTDEE,
  enforceCalorieFloor,
  getMinCalorieFloor,
  goalCalorieMultiplier,
  normaliseActivity,
  normaliseGoal,
  recalculateAfterSettingsChange,
} = require('../services/ruleEngineService');
const { normalizeDietStyle } = require('../services/mealCompositionEngine');
const { SAFETY_FIELDS } = require('../services/safetyScreenService');

const ALLOWED_GENDERS = new Set(['male', 'female', 'other']);
const ALLOWED_SEVERITIES = new Set(['mild', 'moderate', 'severe']);

router.post('/profile', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const {
      full_name, age, gender, height_cm, weight_kg, activity_level, goal, calorie_target,
    } = req.body || {};

    const profileData = { id: userId, updated_at: new Date().toISOString() };

    if (full_name !== undefined) {
      const cleanName = String(full_name).trim();
      if (cleanName.length === 0 || cleanName.length > 120) {
        return res.status(400).json({ success: false, error: 'Full name must be 1–120 characters' });
      }
      profileData.full_name = cleanName;
    }

    if (age !== undefined && age !== '') {
      const parsedAge = Number.parseInt(age, 10);
      if (!Number.isInteger(parsedAge) || parsedAge < 12 || parsedAge > 120) {
        return res.status(400).json({ success: false, error: 'Age must be an integer between 12 and 120' });
      }
      profileData.age = parsedAge;
    }

    if (gender !== undefined && gender !== '') {
      const g = String(gender).toLowerCase().trim();
      if (!ALLOWED_GENDERS.has(g)) {
        return res.status(400).json({ success: false, error: 'Gender must be male, female, or other' });
      }
      profileData.gender = g;
    }

    if (height_cm !== undefined && height_cm !== '') {
      const h = Number(height_cm);
      if (!Number.isFinite(h) || h < 100 || h > 250) {
        return res.status(400).json({ success: false, error: 'Height must be between 100 and 250 cm' });
      }
      profileData.height_cm = h;
    }

    if (weight_kg !== undefined && weight_kg !== '') {
      const w = Number(weight_kg);
      if (!Number.isFinite(w) || w < 25 || w > 350) {
        return res.status(400).json({ success: false, error: 'Weight must be between 25 and 350 kg' });
      }
      profileData.weight_kg = w;
    }

    if (activity_level !== undefined && activity_level !== '') {
      profileData.activity_level = normaliseActivity(activity_level);
    }

    if (goal !== undefined && goal !== '') {
      profileData.goal = normaliseGoal(goal);
    }

    // Load existing profile so partial updates still enforce sex-based calorie floor & compute BMI/BMR
    const { data: existing } = await supabase
      .from('user_profiles')
      .select('age, gender, height_cm, weight_kg, activity_level, goal')
      .eq('id', userId)
      .maybeSingle();

    const effective = { ...existing, ...profileData };

    if (effective.height_cm && effective.weight_kg) {
      const heightM = Number(effective.height_cm) / 100;
      profileData.bmi = Number((Number(effective.weight_kg) / (heightM * heightM)).toFixed(1));
    }

    const bmr = calculateBMR(effective);
    if (bmr != null) {
      profileData.bmr = bmr;
    }

    if (calorie_target !== undefined && calorie_target !== '' && calorie_target !== null) {
      const parsedCal = Number.parseInt(calorie_target, 10);
      const minFloor = getMinCalorieFloor(effective.gender);
      if (!Number.isInteger(parsedCal) || parsedCal < minFloor || parsedCal > 6000) {
        return res.status(400).json({
          success: false,
          error: `Daily calorie target must be between ${minFloor} and 6000 kcal for your profile (Harvard Health minimum).`,
        });
      }
      profileData.calorie_target = parsedCal;
    } else if (bmr != null) {
      const tdee = calculateTDEE(bmr, effective.activity_level);
      const rawTarget = Math.round(tdee * (1 + goalCalorieMultiplier(effective.goal)));
      profileData.calorie_target = enforceCalorieFloor(rawTarget, effective.gender).calories;
    }

    // Explicitly disallow client setting is_admin
    delete profileData.is_admin;

    const { data: saved, error } = await supabase
      .from('user_profiles')
      .upsert(profileData)
      .select('*')
      .single();

    if (error) return res.status(500).json({ success: false, error: error.message });

    let constraints = null;
    if (bmr != null) {
      constraints = await recalculateAfterSettingsChange(userId);
    }

    return res.json({
      success: true,
      data: {
        message: 'Profile updated',
        profile: saved,
        constraints,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/preferences', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { diet_style, cuisine, meal_frequency, allergies } = req.body || {};

    const freq = Number.parseInt(meal_frequency, 10);
    if (meal_frequency !== undefined && (!Number.isInteger(freq) || freq < 2 || freq > 6)) {
      return res.status(400).json({ success: false, error: 'meal_frequency must be between 2 and 6' });
    }

    const cuisineList = Array.isArray(cuisine)
      ? cuisine.map(c => String(c).toLowerCase().trim()).filter(Boolean)
      : typeof cuisine === 'string' && cuisine.trim()
        ? [cuisine.toLowerCase().trim()]
        : ['indian'];

    const normalizedDiet = normalizeDietStyle(diet_style);
    const primaryCuisine = cuisineList[0] || 'indian';

    const { error: profileErr } = await supabase
      .from('user_profiles')
      .update({
        diet_style: normalizedDiet,
        cuisine: primaryCuisine, // text column per schema.md
        meal_frequency: Number.isInteger(freq) ? freq : 3,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (profileErr) return res.status(500).json({ success: false, error: profileErr.message });

    const cleanAllergies = Array.isArray(allergies)
      ? allergies.map(a => String(a).toLowerCase().trim()).filter(Boolean)
      : [];

    const { error: prefErr } = await supabase
      .from('user_preferences')
      .upsert(
        {
          user_id: userId,
          diet_preference: normalizedDiet,
          cuisine_preferences: cuisineList,
          allergies: cleanAllergies,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );

    if (prefErr) return res.status(500).json({ success: false, error: prefErr.message });

    // Rebuild constraints only if biometrics already exist
    const { data: p } = await supabase
      .from('user_profiles')
      .select('age, height_cm, weight_kg')
      .eq('id', userId)
      .maybeSingle();

    if (p?.age && p?.height_cm && p?.weight_kg) {
      await recalculateAfterSettingsChange(userId);
    }

    return res.json({ success: true, data: { message: 'Preferences saved' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/conditions', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const { conditions } = req.body || {};

    if (!Array.isArray(conditions)) {
      return res.status(400).json({ success: false, error: 'conditions must be an array' });
    }

    const normalised = conditions.map(c =>
      typeof c === 'string'
        ? { name: c.trim(), severity: 'moderate' }
        : { name: String(c?.name || '').trim(), severity: String(c?.severity || 'moderate').toLowerCase() }
    );

    for (const c of normalised) {
      if (!c.name) return res.status(400).json({ success: false, error: 'Condition name is required' });
      if (!ALLOWED_SEVERITIES.has(c.severity)) {
        return res.status(400).json({ success: false, error: `Invalid severity: ${c.severity}` });
      }
    }

    let rowsToInsert = [];
    if (normalised.length > 0) {
      const names = [...new Set(normalised.map(c => c.name))];
      const { data: condRows, error: lookupErr } = await supabase
        .from('conditions')
        .select('condition_id, name, is_supported')
        .in('name', names)
        .eq('is_supported', true);

      if (lookupErr) return res.status(500).json({ success: false, error: lookupErr.message });

      const nameToId = new Map((condRows || []).map(r => [r.name, r.condition_id]));
      const unsupported = names.filter(n => !nameToId.has(n));
      if (unsupported.length > 0) {
        return res.status(400).json({
          success: false,
          error: `Unsupported condition(s): ${unsupported.join(', ')}`,
        });
      }

      rowsToInsert = normalised.map(c => ({
        user_id: userId,
        condition_id: nameToId.get(c.name),
        severity: c.severity,
      }));
    }

    // Only replace existing rows AFTER validation succeeded
    const { error: delErr } = await supabase.from('user_conditions').delete().eq('user_id', userId);
    if (delErr) return res.status(500).json({ success: false, error: delErr.message });

    if (rowsToInsert.length > 0) {
      const { error: insErr } = await supabase.from('user_conditions').insert(rowsToInsert);
      if (insErr) return res.status(500).json({ success: false, error: insErr.message });
    }

    const { data: p } = await supabase
      .from('user_profiles')
      .select('age, height_cm, weight_kg')
      .eq('id', userId)
      .maybeSingle();

    if (p?.age && p?.height_cm && p?.weight_kg) {
      await recalculateAfterSettingsChange(userId);
    }

    return res.json({ success: true, data: { message: `${rowsToInsert.length} conditions saved` } });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/safety-screen', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const payload = { user_id: userId, screened_at: new Date().toISOString(), updated_at: new Date().toISOString() };

    for (const field of SAFETY_FIELDS) {
      if (typeof req.body?.[field.key] !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: `Field "${field.key}" must be explicitly true or false`,
        });
      }
      payload[field.key] = req.body[field.key];
    }

    if (req.body?.notes !== undefined) {
      payload.notes = String(req.body.notes).slice(0, 500);
    }

    const { data, error } = await supabase
      .from('user_safety_screen')
      .upsert(payload, { onConflict: 'user_id' })
      .select('*')
      .single();

    if (error) return res.status(500).json({ success: false, error: error.message });

    const flagged = SAFETY_FIELDS.filter(f => data[f.key] === true).map(f => f.label);

    return res.json({
      success: true,
      data: {
        safety_screen: data,
        cleared: flagged.length === 0,
        flagged_reasons: flagged,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/safety-screen', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('user_safety_screen')
    .select('*')
    .eq('user_id', req.user.id)
    .maybeSingle();
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.json({ success: true, data: data || null });
});

router.post('/complete', protect, async (req, res) => {
  const { error } = await supabase
    .from('user_profiles')
    .update({ onboarding_done: true, updated_at: new Date().toISOString() })
    .eq('id', req.user.id);
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.json({ success: true, data: { message: 'Onboarding complete' } });
});

router.get('/conditions/list', protect, async (_req, res) => {
  const { data, error } = await supabase
    .from('conditions')
    .select('condition_id, name, category, condition_type, description, is_supported')
    .eq('condition_type', 'chronic')
    .eq('is_supported', true)
    .order('category')
    .order('name');
  if (error) return res.status(500).json({ success: false, error: error.message });
  return res.json({ success: true, data: data || [] });
});

router.get('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  try {
    const { data: profile, error } = await supabase
      .from('user_profiles')
      .select('*, user_conditions(*, conditions(name, category, is_supported))')
      .eq('id', userId)
      .maybeSingle();

    if (error) return res.status(500).json({ success: false, error: error.message });
    if (!profile) {
      return res.status(404).json({ success: false, error: 'Profile not found. Please complete onboarding.' });
    }

    const result = {
      ...profile,
      email: req.user.email || '',
      conditions: (profile.user_conditions || [])
        .filter(uc => uc.conditions?.is_supported === true)
        .map(uc => ({
          id: uc.condition_id,
          name: uc.conditions?.name || '',
          severity: uc.severity,
          category: uc.conditions?.category || '',
        })),
    };

    return res.json({ success: true, data: result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;