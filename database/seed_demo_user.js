'use strict';

// Idempotent demo user seeder for local Supabase.
// Creates demo@mealithic.local / DemoPass123! with a completed profile,
// Type 2 Diabetes + Hypertension, clear 6-item safety screen, and a ready 7-day plan.

const path = require('node:path');
require(path.join(__dirname, '..', 'backend', 'node_modules', 'dotenv')).config({
  path: path.join(__dirname, '..', 'backend', '.env'),
});

const { createClient } = require(path.join(__dirname, '..', 'backend', 'node_modules', '@supabase', 'supabase-js'));
const { calculateBMR, calculateTDEE, enforceCalorieFloor } = require('../backend/src/services/ruleEngineService');
const { generateMealPlan } = require('../backend/src/services/mealOrchestrator');

const DEMO_EMAIL = process.env.DEMO_USER_EMAIL || 'demo@mealithic.local';
const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD || 'DemoPass123!';

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env');
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Find or create demo user in Supabase Auth
  let userId = null;
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listErr) throw listErr;
  const existing = (listData?.users || []).find((u) => u.email === DEMO_EMAIL);
  if (existing) {
    userId = existing.id;
  } else {
    const { data: created, error: createErr } = await supabase.auth.admin.createUser({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: 'Demo User' },
    });
    if (createErr) throw createErr;
    userId = created.user.id;
  }

  // 2. Profile + BMI/BMR/calorie target
  const heightM = 1.64;
  const weightKg = 62;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  const bmr = calculateBMR({ weight_kg: weightKg, height_cm: 164, age: 34, gender: 'female' });
  const tdee = calculateTDEE(bmr, 'moderate');
  const { calories: calorieTarget } = enforceCalorieFloor(tdee, 'female');

  const { error: profErr } = await supabase.from('user_profiles').upsert(
    {
      id: userId,
      full_name: 'Demo User',
      age: 34,
      gender: 'female',
      height_cm: 164,
      weight_kg: weightKg,
      activity_level: 'moderate',
      goal: 'maintain',
      bmi,
      bmr,
      calorie_target: calorieTarget,
      diet_style: 'vegan',
      cuisine: 'indian',
      meal_frequency: 5,
      onboarding_done: true,
    },
    { onConflict: 'id' }
  );
  if (profErr) throw profErr;

  // 3. Preferences
  const { error: prefErr } = await supabase.from('user_preferences').upsert(
    {
      user_id: userId,
      diet_preference: 'vegan',
      cuisine_preferences: ['indian'],
      allergies: [],
    },
    { onConflict: 'user_id' }
  );
  if (prefErr) throw prefErr;

  // 4. Safety screen (all 6 flags clear)
  const { error: scrErr } = await supabase.from('user_safety_screen').upsert(
    {
      user_id: userId,
      has_kidney_disease: false,
      takes_potassium_affecting_meds: false,
      is_pregnant: false,
      is_under_18: false,
      takes_glucose_lowering_meds: false,
      has_food_allergies_or_celiac: false,
    },
    { onConflict: 'user_id' }
  );
  if (scrErr) throw scrErr;

  // 5. Supported conditions (Type 2 Diabetes + Hypertension)
  const { data: conds, error: condErr } = await supabase
    .from('conditions')
    .select('condition_id, name')
    .eq('is_supported', true);
  if (condErr) throw condErr;

  await supabase.from('user_conditions').delete().eq('user_id', userId);
  const rows = (conds || []).map((c) => ({
    user_id: userId,
    condition_id: c.condition_id,
    severity: 'moderate',
  }));
  if (rows.length > 0) {
    const { error: ucErr } = await supabase.from('user_conditions').insert(rows);
    if (ucErr) throw ucErr;
  }

  // 6. Generate ready 7-day meal plan if none exists yet
  const { data: existingPlan } = await supabase
    .from('meal_plans')
    .select('plan_id')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (!existingPlan) {
    const plan = await generateMealPlan(userId);
    console.log(`Generated demo 7-day plan #${plan.plan_id} (${plan.meals_generated} meals, status=${plan.plan_status})`);
  } else {
    console.log(`Demo 7-day plan already exists (#${existingPlan.plan_id})`);
  }

  console.log(`Demo user ready: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Failed to seed demo user:', err);
    process.exit(1);
  });
