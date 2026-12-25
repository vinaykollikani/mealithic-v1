'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const http = require('node:http');
const axios = require('axios');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const {
  getMinCalorieFloor,
  enforceCalorieFloor,
  calculateBMR,
  computeConstraintsFromData,
} = require('../src/services/ruleEngineService');
const { evaluateSafetyScreen } = require('../src/services/safetyScreenService');
const { applyConstraintFilter, scoreMealWithML } = require('../src/services/mealEngine');
const { getIngredientPenalties } = require('../src/services/mealRealismHelper');
const { aiLimiter, mealGenLimiter } = require('../src/middleware/rateLimiter');
const { supabase } = require('../src/config/supabase');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;

function getDbContainer() {
  const out = execFileSync('docker', ['ps', '--format', '{{.Names}}'], { encoding: 'utf8' });
  const name = out.split('\n').map((s) => s.trim()).find((s) => s.startsWith('supabase_db_'));
  if (!name) throw new Error('Local Supabase DB container not running');
  return name;
}

function psql(sql, { role = null, userId = null } = {}) {
  const container = getDbContainer();
  let prefix = '\\set QUIET 1\nSET client_min_messages = warning;\n';
  if (role) {
    prefix += `SET ROLE ${role};\n`;
  }
  if (userId) {
    prefix += `SELECT set_config('request.jwt.claims', '{"sub":"${userId}","role":"${role || 'authenticated'}"}', false) \\g /dev/null\n`;
    prefix += `SELECT set_config('request.jwt.claim.sub', '${userId}', false) \\g /dev/null\n`;
  }
  return execFileSync(
    'docker',
    ['exec', '-i', container, 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres', '-At'],
    { input: `${prefix}${sql}\n`, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
  ).trim();
}

function psqlExpectError(sql, { role = null, userId = null } = {}) {
  assert.throws(
    () => psql(sql, { role, userId }),
    /ERROR:|permission denied|Only service role|row-level security|new row violates/i
  );
}

async function signInTestUser(email, password) {
  const { data } = await axios.post(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    { email, password },
    { headers: { apikey: SUPABASE_ANON_KEY } }
  );
  return data.access_token;
}

async function createConfirmedUser(email, password, { isAdmin = false, age = 35 } = {}) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  const userId = data.user.id;
  const { error: profErr } = await supabase.from('user_profiles').upsert(
    {
      id: userId,
      full_name: email.split('@')[0],
      age,
      gender: 'male',
      height_cm: 175,
      weight_kg: 72,
      activity_level: 'moderate',
      goal: 'maintain',
      diet_style: 'veg',
      cuisine: 'indian',
      meal_frequency: 3,
      onboarding_done: true,
      is_admin: isAdmin,
    },
    { onConflict: 'id' }
  );
  if (profErr) throw profErr;
  const token = await signInTestUser(email, password);
  return { userId, token, email };
}

async function deleteUser(userId) {
  if (!userId) return;
  await supabase.auth.admin.deleteUser(userId).catch(() => {});
}

// ─── 1. UNIT TESTS ───────────────────────────────────────────────────────────

test('sex-specific calorie floors enforce 1200 female / 1500 male & other', () => {
  assert.equal(getMinCalorieFloor('female'), 1200);
  assert.equal(getMinCalorieFloor('Female'), 1200);
  assert.equal(getMinCalorieFloor('male'), 1500);
  assert.equal(getMinCalorieFloor('other'), 1500);
  assert.equal(getMinCalorieFloor(null), 1500);

  assert.deepEqual(enforceCalorieFloor(950, 'female'), { calories: 1200, floor: 1200, wasClamped: true });
  assert.deepEqual(enforceCalorieFloor(1150, 'male'), { calories: 1500, floor: 1500, wasClamped: true });
  assert.deepEqual(enforceCalorieFloor(1350, 'other'), { calories: 1500, floor: 1500, wasClamped: true });
  assert.deepEqual(enforceCalorieFloor(1800, 'female'), { calories: 1800, floor: 1200, wasClamped: false });
});

test('calculateBMR computes Mifflin-St Jeor and returns null when incomplete', () => {
  assert.equal(calculateBMR({ weight_kg: 70 }), null);
  const male = calculateBMR({ weight_kg: 70, height_cm: 175, age: 30, gender: 'male' });
  const female = calculateBMR({ weight_kg: 60, height_cm: 165, age: 30, gender: 'female' });
  assert.equal(Math.round(male), 1649);
  assert.equal(Math.round(female), 1320); // (10*60)+(6.25*165)-(5*30)-161 = 1320.25
});

test('condition rules: T2D + Hypertension combined, no sodium severity split, K+ 3500-5000', () => {
  const baseProfile = {
    weight_kg: 75,
    height_cm: 172,
    age: 42,
    gender: 'female',
    activity_level: 'light',
    goal: 'weight_loss',
  };

  const t2dRule = {
    condition_name: 'Type 2 Diabetes',
    macronutrient_targets: {
      fiber_g_per_1000_kcal: { min: 14 },
      protein_g_per_kg: { min: 0.8, max: 1.5 },
      added_sugar_percent_of_calories: { max: 10 },
    },
    micronutrient_constraints: { sodium_mg: { max: 2300 } },
    source_name: 'ADA 2026',
  };
  const htnRule = {
    condition_name: 'Hypertension',
    macronutrient_targets: {
      fat_percent_of_calories: { max: 27 },
      saturated_fat_percent_of_calories: { max: 6 },
      fiber_g_per_day: { min: 30 },
    },
    micronutrient_constraints: {
      sodium_mg: { max: 2300, ideal_max: 1500 },
      potassium_mg: { min: 3500, max: 5000 },
      cholesterol_mg: { max: 150 },
    },
    source_name: '2025 AHA/ACC & DASH',
  };

  const htnResult = computeConstraintsFromData({ profile: baseProfile, verifiedRules: [htnRule] });
  assert.equal(htnResult.sodium_max_mg, 2300);
  assert.equal(htnResult.sodium_ideal_max_mg, 1500);
  assert.equal(htnResult.potassium_min_mg, 3500);
  assert.equal(htnResult.potassium_max_mg, 5000);

  const combined = computeConstraintsFromData({
    profile: baseProfile,
    verifiedRules: [t2dRule, htnRule],
  });
  assert.ok(combined.calories_target >= 1200);
  assert.equal(combined.sodium_max_mg, 2300);
  assert.equal(combined.potassium_min_mg, 3500);
  assert.equal(combined.potassium_max_mg, 5000);
  assert.ok(combined.fiber_min_g >= 30, 'Strictest fiber minimum (30g DASH) must win');
  assert.ok(combined.protein_min_g >= 60, 'Protein floor 0.8 g/kg * 75 kg = 60g');
  assert.ok(
    combined.added_sugar_max_g > 0 &&
      combined.added_sugar_max_g <= Math.round((combined.calories_target * 0.10) / 4)
  );
  assert.ok(Array.isArray(combined.conflicts));
});

test('applyConstraintFilter reads food_tags & ignores unknown added_sugar_g', () => {
  const foods = [
    { name: 'Bulgur', carbs_g: 18, sugar_g: 20, added_sugar_g: null, sodium_mg: 5, fat_g: 1, protein_g: 3, food_tags: ['whole_grain'], allergens: ['gluten'] },
    { name: 'Quinoa', carbs_g: 21, sugar_g: 20, added_sugar_g: null, sodium_mg: 7, fat_g: 2, protein_g: 4, food_tags: ['whole_grain'], allergens: [] },
    { name: 'Sweet Drink', carbs_g: 25, sugar_g: 25, added_sugar_g: 25, sodium_mg: 5, fat_g: 0, protein_g: 0, food_tags: [], allergens: [] },
  ];
  const filtered = applyConstraintFilter(foods, { gluten_free: true, added_sugar_max_g: 40 });
  assert.deepEqual(filtered.map((f) => f.name), ['Quinoa']);
});

test('mealRealismHelper ignores "without salt" and "sweet potato" false positives', () => {
  assert.equal(
    getIngredientPenalties(['Lentils, cooked, boiled, without salt'], ['Hypertension']).length,
    0
  );
  assert.equal(
    getIngredientPenalties(['Sweet potato, cooked, baked in skin'], ['Diabetes']).length,
    0
  );
  const picklePenalties = getIngredientPenalties(['Pickle, mango, salted'], ['Hypertension']).map((p) => p.flag).sort();
  assert.deepEqual(picklePenalties, ['pickle', 'salt']);
});

test('rate limiters are properly exported and configured', () => {
  assert.equal(typeof aiLimiter, 'function');
  assert.equal(typeof mealGenLimiter, 'function');
});

// ─── 2. REAL POSTGRES DB, SEED, TRIGGER & RLS TESTS ──────────────────────────

test('DB seeds: 2 supported conditions, 43 USDA foods (unknown added_sugar_g), 66 templates', () => {
  const suppCount = Number(psql("SELECT count(*) FROM public.conditions WHERE is_supported = true;"));
  assert.equal(suppCount, 2);

  const foodsBad = Number(psql(
    "SELECT count(*) FROM public.foods WHERE source_license IS NULL OR fdc_id IS NULL OR source_url IS NULL OR added_sugar_g IS NOT NULL;"
  ));
  assert.equal(foodsBad, 0, 'Every seeded food must have provenance and NULL added_sugar_g');

  const foodCount = Number(psql('SELECT count(*) FROM public.foods;'));
  assert.ok(foodCount >= 43);

  const tmplCount = Number(psql('SELECT count(*) FROM public.meal_templates;'));
  assert.ok(tmplCount >= 66);

  const badTemplates = Number(psql(`
    SELECT count(*) FROM public.meal_templates t
    WHERE (t.protein_source IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.foods f WHERE f.name = t.protein_source))
       OR (t.carb_source    IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.foods f WHERE f.name = t.carb_source))
       OR (t.vegetable      IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.foods f WHERE f.name = t.vegetable))
       OR (t.extra          IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.foods f WHERE f.name = t.extra));
  `));
  assert.equal(badTemplates, 0, 'Every template component must match an exact public.foods row');
});

test('DB trigger blocks is_admin self-escalation on BOTH INSERT and UPDATE + RLS isolates users', async () => {
  const suffix = Date.now();
  const { data: u1, error: e1 } = await supabase.auth.admin.createUser({
    email: `rls-insert-${suffix}@mealithic.test`,
    password: 'TestPassword!123',
    email_confirm: true,
  });
  assert.ifError(e1);
  const { data: u2, error: e2 } = await supabase.auth.admin.createUser({
    email: `rls-update-${suffix}@mealithic.test`,
    password: 'TestPassword!123',
    email_confirm: true,
  });
  assert.ifError(e2);

  try {
    // 1. authenticated INSERT with is_admin=true MUST fail
    psqlExpectError(
      `INSERT INTO public.user_profiles (id, full_name, is_admin) VALUES ('${u1.user.id}', 'Attacker', true);`,
      { role: 'authenticated', userId: u1.user.id }
    );

    // 2. anon INSERT with is_admin=true MUST fail
    psqlExpectError(
      `INSERT INTO public.user_profiles (id, full_name, is_admin) VALUES ('${u1.user.id}', 'AnonAttacker', true);`,
      { role: 'anon' }
    );

    // 3. normal authenticated INSERT with is_admin=false succeeds, then UPDATE to true MUST fail
    psql(
      `INSERT INTO public.user_profiles (id, full_name, is_admin) VALUES ('${u2.user.id}', 'Regular', false);`,
      { role: 'authenticated', userId: u2.user.id }
    );
    psqlExpectError(
      `UPDATE public.user_profiles SET is_admin = true WHERE id = '${u2.user.id}';`,
      { role: 'authenticated', userId: u2.user.id }
    );

    // 4. RLS isolation: u2 sees 0 rows for u1's profile
    psql(`INSERT INTO public.user_profiles (id, full_name, is_admin) VALUES ('${u1.user.id}', 'Victim', false);`);
    const leaked = Number(psql(
      `SELECT count(*) FROM public.user_profiles WHERE id = '${u1.user.id}';`,
      { role: 'authenticated', userId: u2.user.id }
    ));
    assert.equal(leaked, 0, 'RLS must prevent user u2 from reading user u1 profile');
  } finally {
    await deleteUser(u1.user.id);
    await deleteUser(u2.user.id);
  }
});

test('safetyScreenService blocks incomplete, age < 18, and every one of the 6 flags against real DB', async () => {
  const suffix = Date.now();
  const adult = await createConfirmedUser(`screen-adult-${suffix}@mealithic.test`, 'TestPassword!123', { age: 30 });
  const minor = await createConfirmedUser(`screen-minor-${suffix}@mealithic.test`, 'TestPassword!123', { age: 16 });
  const clear = {
    has_kidney_disease: false,
    takes_potassium_affecting_meds: false,
    is_pregnant: false,
    is_under_18: false,
    takes_glucose_lowering_meds: false,
    has_food_allergies_or_celiac: false,
  };

  try {
    const incomplete = await evaluateSafetyScreen(adult.userId);
    assert.equal(incomplete.allowed, false);
    assert.equal(incomplete.completed, false);

    // Minor blocked even with clear screen
    await supabase.from('user_safety_screen').upsert({ user_id: minor.userId, ...clear });
    const minorRes = await evaluateSafetyScreen(minor.userId);
    assert.equal(minorRes.allowed, false);
    assert.ok(minorRes.reasons.includes('age under 18'));

    // Every single flag individually blocks
    for (const key of Object.keys(clear)) {
      await supabase.from('user_safety_screen').upsert({ user_id: adult.userId, ...clear, [key]: true });
      const res = await evaluateSafetyScreen(adult.userId);
      assert.equal(res.allowed, false, `Flag ${key} must block`);
      assert.equal(res.completed, true);
    }

    // All false + adult age -> allowed
    await supabase.from('user_safety_screen').upsert({ user_id: adult.userId, ...clear });
    const okRes = await evaluateSafetyScreen(adult.userId);
    assert.equal(okRes.allowed, true);
  } finally {
    await deleteUser(adult.userId);
    await deleteUser(minor.userId);
  }
});

// ─── 3. LIVE EXPRESS API, IDOR, SAFETY GATE, PLAN, SWAP, RECIPES, ML ────────

test('API E2E: auth, RBAC, IDOR, safety screen, calorie floor, plan persistence, swap, recipes, ML fallback', async () => {
  const app = require('../src/app');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const api = axios.create({
    baseURL: `http://127.0.0.1:${port}/api`,
    validateStatus: () => true,
    headers: { Connection: 'close' },
  });

  const suffix = Date.now();
  let userA, userB, admin;

  try {
    userA = await createConfirmedUser(`usera-${suffix}@mealithic.test`, 'TestPassword!123');
    userB = await createConfirmedUser(`userb-${suffix}@mealithic.test`, 'TestPassword!123');
    admin = await createConfirmedUser(`admin-${suffix}@mealithic.test`, 'TestPassword!123', { isAdmin: true });

    const authA = { headers: { Authorization: `Bearer ${userA.token}`, Connection: 'close' } };
    const authB = { headers: { Authorization: `Bearer ${userB.token}`, Connection: 'close' } };
    const authAdmin = { headers: { Authorization: `Bearer ${admin.token}`, Connection: 'close' } };

    // Deleted debug/test endpoints return 404
    for (const p of ['/temporary/test-ai', '/meals/debug-context', '/user/debug/meal-context']) {
      const r = await api.get(p, authA);
      assert.equal(r.status, 404, `Expected 404 for deleted endpoint ${p}, got ${r.status}`);
    }

    // Unauthenticated protected routes return 401
    assert.equal((await api.get('/user/profile')).status, 401);
    assert.equal((await api.get('/meals/weekly')).status, 401);
    assert.equal((await api.get('/admin/stats')).status, 401);

    // RBAC: non-admin rejected (403), admin allowed (200)
    assert.equal((await api.get('/admin/stats', authA)).status, 403);
    assert.equal((await api.get('/admin/foods', authA)).status, 403);
    assert.equal((await api.get('/admin/condition-rules', authA)).status, 403);
    const adminStats = await api.get('/admin/stats', authAdmin);
    assert.equal(adminStats.status, 200);
    assert.ok(adminStats.data.data.total_foods >= 43, `Expected >=43 foods, got ${JSON.stringify(adminStats.data)}`);

    // Supported conditions list requires auth and returns ONLY Type 2 Diabetes and Hypertension
    assert.equal((await api.get('/onboarding/conditions/list')).status, 401);
    const condListRes = await api.get('/onboarding/conditions/list', authA);
    assert.equal(condListRes.status, 200);
    const condNames = condListRes.data.data.map((c) => c.name).sort();
    assert.deepEqual(condNames, ['Hypertension', 'Type 2 Diabetes']);

    // Unsupported condition rejected on POST /onboarding/conditions
    const badCond = await api.post('/onboarding/conditions', {
      conditions: [{ name: 'PCOS', severity: 'moderate' }],
    }, authA);
    assert.equal(badCond.status, 400);

    // Extreme low-weight male profile -> sex floor 1500 enforced by backend
    const profRes = await api.post('/onboarding/profile', {
      full_name: 'User A',
      age: 65,
      gender: 'male',
      height_cm: 150,
      weight_kg: 40,
      activity_level: 'sedentary',
      goal: 'weight_loss',
    }, authA);
    assert.equal(profRes.status, 200);
    assert.ok(profRes.data.data.profile.calorie_target >= 1500, `Expected male floor >= 1500, got ${profRes.data.data.profile.calorie_target}`);

    // Adult female vegan profile with T2D + Hypertension
    assert.equal((await api.post('/onboarding/profile', {
      full_name: 'User A',
      age: 40,
      gender: 'female',
      height_cm: 162,
      weight_kg: 68,
      activity_level: 'light',
      goal: 'weight_loss',
    }, authA)).status, 200);
    assert.equal((await api.post('/onboarding/preferences', {
      diet_style: 'vegan',
      cuisine: 'indian',
      meal_frequency: 3,
    }, authA)).status, 200);
    assert.equal((await api.post('/onboarding/conditions', {
      conditions: [
        { name: 'Type 2 Diabetes', severity: 'moderate' },
        { name: 'Hypertension', severity: 'moderate' },
      ],
    }, authA)).status, 200);

    // Safety screen incomplete -> 428
    const blockedIncomplete = await api.post('/meals/generate', {}, authA);
    assert.equal(blockedIncomplete.status, 428);

    // Safety screen flagged -> 403 CLINICIAN_REQUIRED
    assert.equal((await api.post('/onboarding/safety-screen', {
      has_kidney_disease: true,
      takes_potassium_affecting_meds: false,
      is_pregnant: false,
      is_under_18: false,
      takes_glucose_lowering_meds: false,
      has_food_allergies_or_celiac: false,
    }, authA)).status, 200);
    const blockedFlag = await api.post('/meals/generate', {}, authA);
    assert.equal(blockedFlag.status, 403);
    assert.equal(blockedFlag.data.code, 'CLINICIAN_REQUIRED');

    // Clear safety screen -> generate real 7-day meal plan
    assert.equal((await api.post('/onboarding/safety-screen', {
      has_kidney_disease: false,
      takes_potassium_affecting_meds: false,
      is_pregnant: false,
      is_under_18: false,
      takes_glucose_lowering_meds: false,
      has_food_allergies_or_celiac: false,
    }, authA)).status, 200);

    const genRes = await api.post('/meals/generate', {}, authA);
    assert.ok([200, 201].includes(genRes.status), `Meal generation failed (${genRes.status}): ${JSON.stringify(genRes.data)}`);
    assert.equal(genRes.data.data.meals_generated, 21, `Expected 21 meals generated, got ${JSON.stringify(genRes.data)}`);

    // Verify persistence via GET /api/meals/weekly
    const weeklyA = await api.get('/meals/weekly', authA);
    assert.equal(weeklyA.status, 200);
    const itemsA = weeklyA.data.data.meal_plan_items;
    assert.equal(itemsA.length, 21);
    const firstItemA = itemsA[0];
    assert.equal(firstItemA.meals.total_added_sugar, null, 'Unknown added_sugar_g must remain null');
    assert.equal(firstItemA.meals.diet_style, 'vegan', 'Vegan user must receive vegan meals');

    // API-level IDOR: User B sees NO plan of User A
    const weeklyB = await api.get('/meals/weekly', authB);
    assert.ok(weeklyB.status === 404 || (weeklyB.data?.data?.meal_plan_items?.length ?? 0) === 0);

    // Swap options + confirm for User A works, IDOR from User B returns 403
    const swapOpts = await api.post('/swap/meal', {
      meal_id: firstItemA.meal_id,
      meal_type: firstItemA.meal_type,
    }, authA);
    assert.equal(swapOpts.status, 200);
    const options = swapOpts.data.data?.options ?? swapOpts.data.data ?? [];
    assert.ok(Array.isArray(options), 'swap/meal should return options array');
    if (options.length > 0) {
      const candidate = options[0];
      const idorSwap = await api.post('/swap/confirm', {
        item_id: firstItemA.item_id,
        new_meal_id: candidate.new_meal_id || candidate.meal_id,
      }, authB);
      assert.equal(idorSwap.status, 403, 'User B must be blocked from swapping User A meal item');

      const ownSwap = await api.post('/swap/confirm', {
        item_id: firstItemA.item_id,
        new_meal_id: candidate.new_meal_id || candidate.meal_id,
      }, authA);
      assert.equal(ownSwap.status, 200);
    }

    // Logging validation + duplicate 409
    assert.equal((await api.post('/meals/log', { meal_id: 'not-an-int' }, authA)).status, 400);
    assert.ok([200, 201].includes((await api.post('/meals/log', { meal_id: firstItemA.meal_id }, authA)).status));
    assert.equal((await api.post('/meals/log', { meal_id: firstItemA.meal_id }, authA)).status, 409);

    // Chatbot returns 503 honestly when GROQ_API_KEY is unset
    if (!process.env.GROQ_API_KEY) {
      const chatRes = await api.post('/chatbot/ask', { question: 'What should I eat?' }, authA);
      assert.equal(chatRes.status, 503);
    }

    // Recipe returns deterministic/cached recipe or 503 (never fabricates added_sugar)
    const recipeRes = await api.get(`/recipes/${firstItemA.meal_id}`, authA);
    assert.ok([200, 404, 503].includes(recipeRes.status), `Unexpected recipe status ${recipeRes.status}`);
    if (recipeRes.status === 200 && recipeRes.data.data?.nutrition) {
      assert.equal(recipeRes.data.data.nutrition.added_sugar, null);
    }

    // ML fallback returns 0.5 when ML service is unreachable
    const prevMlUrl = process.env.ML_SERVICE_URL;
    process.env.ML_SERVICE_URL = 'http://127.0.0.1:59999';
    try {
      const fallbackScore = await scoreMealWithML(
        { total_protein: 20, total_carbs: 40, total_fat: 10, total_fiber: 8, total_calories: 350, total_sodium: 50, meal_type: 'lunch', cuisine: 'indian' },
        { goal: 'weight_loss', diet_style: 'vegan' }
      );
      assert.equal(fallbackScore, 0.5);
    } finally {
      process.env.ML_SERVICE_URL = prevMlUrl;
    }

    // User B profile isolation
    const userProfB = await api.get('/user/profile', authB);
    assert.equal(userProfB.status, 200);
    assert.equal(userProfB.data.data.user.id, userB.userId);
    assert.notEqual(userProfB.data.data.user.id, userA.userId);
  } finally {
    server.closeAllConnections?.();
    server.close();
    await deleteUser(userA?.userId);
    await deleteUser(userB?.userId);
    await deleteUser(admin?.userId);
  }
});
