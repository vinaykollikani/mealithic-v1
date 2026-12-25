'use strict';

const { supabase } = require('../config/supabase');

const SAFETY_FIELDS = [
  { key: 'has_kidney_disease', label: 'kidney disease' },
  { key: 'takes_potassium_affecting_meds', label: 'potassium-affecting medications (e.g., ACE inhibitors, ARBs, potassium-sparing diuretics)' },
  { key: 'is_pregnant', label: 'pregnancy' },
  { key: 'is_under_18', label: 'age under 18' },
  { key: 'takes_glucose_lowering_meds', label: 'insulin or glucose-lowering medications' },
  { key: 'has_food_allergies_or_celiac', label: 'food allergies or celiac disease' },
];

const CLINICIAN_MESSAGE =
  'Mealithic cannot generate an automated meal plan for your profile. Please consult a qualified clinician or registered dietitian for individualized nutrition care.';

/**
 * Evaluates whether a user is cleared for automated meal plan generation.
 * Blocks generation if the safety screen is incomplete, if any flag is true,
 * or if user_profiles.age < 18.
 */
async function evaluateSafetyScreen(userId) {
  const [{ data: screen, error: screenErr }, { data: profile, error: profileErr }] = await Promise.all([
    supabase.from('user_safety_screen').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('user_profiles').select('age').eq('id', userId).maybeSingle(),
  ]);

  if (screenErr) throw new Error(`Safety screen lookup failed: ${screenErr.message}`);
  if (profileErr) throw new Error(`Profile lookup failed: ${profileErr.message}`);

  const ageUnder18 = profile?.age != null && Number(profile.age) < 18;

  if (!screen) {
    if (ageUnder18) {
      return {
        allowed: false,
        completed: false,
        reasons: ['age under 18'],
        message: CLINICIAN_MESSAGE,
      };
    }
    return {
      allowed: false,
      completed: false,
      reasons: ['safety screening not completed'],
      message: 'Please complete the health safety screening before generating a meal plan.',
    };
  }

  const reasons = [];
  for (const field of SAFETY_FIELDS) {
    if (screen[field.key] === true) {
      reasons.push(field.label);
    }
  }
  if (ageUnder18 && !reasons.includes('age under 18')) {
    reasons.push('age under 18');
  }

  if (reasons.length > 0) {
    return {
      allowed: false,
      completed: true,
      reasons,
      message: CLINICIAN_MESSAGE,
    };
  }

  return {
    allowed: true,
    completed: true,
    reasons: [],
    message: null,
  };
}

module.exports = {
  SAFETY_FIELDS,
  CLINICIAN_MESSAGE,
  evaluateSafetyScreen,
};
