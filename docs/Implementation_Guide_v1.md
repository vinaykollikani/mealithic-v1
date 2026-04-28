# MEALITHIC — Complete Implementation Guide
### AI-Assisted Medical Nutrition Planning System
> **Supabase Auth & Database · Node.js Backend · Next.js Frontend · Python ML · OpenAI**
> **Beginner-Friendly · Every Command Included · Sequenced for Easy Setup**

---

## How to Use This Guide

Follow the sections **in order from top to bottom**. Each section depends on the previous one being complete. Do not skip ahead.

| Section | What You Do | Time Estimate |
|---|---|---|
| 1 | Understand the system and architecture | 10 min |
| 2 | Create Supabase project and get credentials | 15 min |
| 3 | Create all database tables in Supabase SQL Editor | 20 min |
| 4 | Seed database with 100+ foods and 30 conditions | 15 min |
| 5 | Install tools on your computer | 30 min |
| 6 | Create project folder structure | 5 min |
| 7 | Set up and configure the backend | 30 min |
| 8 | Write Supabase auth middleware | 10 min |
| 9 | Write all backend route files | 45 min |
| 10 | Write the Rule Engine service | 20 min |
| 11 | Write the Meal Generator service | 20 min |
| 12 | Write AI Recipe and Chatbot services | 15 min |
| 13 | Set up the Python ML microservice | 30 min |
| 14 | Set up the Next.js frontend | 30 min |
| 15 | Run all services locally | 10 min |
| 16 | Test every API endpoint | 20 min |
| 17 | Deploy to production | 45 min |
| 18 | Troubleshooting reference | Reference |

---

## Section 1 — System Overview

### 1.1 What Mealithic Does

Mealithic generates personalized, medically-safe 7-day meal plans based on a user's health conditions, body metrics, dietary preferences, and lifestyle. It is not a generic meal planner — every meal decision is governed by medical nutrition rules.

**Core capabilities:**
- Collects a full health profile through a 9-step onboarding wizard
- Applies medical nutrition rules for 24 permanent conditions (diabetes, hypertension, kidney disease, etc.) and 6 temporary conditions (fever, diarrhea, food poisoning, etc.)
- Generates a 7-day personalized meal plan using rule-based food filtering + ML preference scoring
- Provides AI-generated recipes with ingredients, step-by-step instructions, and health explanations
- Offers a conversational nutrition chatbot powered by OpenAI
- Allows smart meal swaps that maintain full nutritional compliance
- Displays nutrition dashboards with weekly summaries

### 1.2 Architecture

```
┌──────────────────────────────────────────────────────────┐
│              FRONTEND (Next.js + Tailwind CSS)            │
│  Landing → Onboarding → Dashboard → Chatbot → Recipes    │
└──────────────────┬───────────────────────────────────────┘
                   │  (Supabase JWT in Authorization header)
                   ▼
┌──────────────────────────────────────────────────────────┐
│                   SUPABASE                                │
│  Auth (signup/login/session) + PostgreSQL DB + Storage   │
│  Row Level Security protects all user data automatically  │
└──────────────────┬───────────────────────────────────────┘
                   │  (SERVICE_ROLE key for backend queries)
                   ▼
┌──────────────────────────────────────────────────────────┐
│          BACKEND API  (Node.js + Express.js)              │
│  Rule Engine · Meal Generator · AI Recipe · Chatbot       │
│  Swap Engine · Admin Routes · Temporary Conditions        │
└──────────────────┬───────────────────────────────────────┘
                   │  (HTTP POST for ML scoring)
                   ▼
┌──────────────────────────────────────────────────────────┐
│          ML MICROSERVICE  (Python + FastAPI)              │
│  RandomForest model ranks meals by predicted preference   │
│  Falls back to 0.5 score if unavailable                   │
└──────────────────┬───────────────────────────────────────┘
                   │  (OpenAI API calls)
                   ▼
┌──────────────────────────────────────────────────────────┐
│               AI SERVICES  (OpenAI)                       │
│  GPT-3.5-turbo for recipe generation and chatbot Q&A     │
└──────────────────────────────────────────────────────────┘
```

**Critical architecture rules:**
- Supabase handles ALL authentication — the backend has zero custom JWT logic
- The backend uses the `SUPABASE_SERVICE_ROLE_KEY` which bypasses Row Level Security, enabling it to read and write any user's data for business logic
- The frontend uses the `SUPABASE_ANON_KEY` which respects Row Level Security, so users can only see their own data
- The ML service is optional — meal generation degrades gracefully with a fallback score of `0.5` if the ML service is down

### 1.3 Full Data Flow

```
1. User signs up → Supabase Auth creates entry in auth.users
2. User completes onboarding → profile + conditions saved to Supabase DB
3. User requests meal plan → Backend Rule Engine runs:
     a. Loads user profile (age, weight, height, activity, goal)
     b. Calculates BMR and calorie target using Mifflin-St Jeor formula
     c. Loads all user conditions from user_conditions table
     d. Fetches rules_json for each condition+severity from condition_rules table
     e. Merges all rules using strictest-rule-wins logic
     f. Applies temporary condition overrides (fever, diarrhea, etc.)
     g. Returns final nutrition constraints object
4. Meal Generator runs:
     a. Loads all foods from Supabase foods table
     b. Filters foods against the constraints object
     c. For each of 7 days × 3-5 meal types, assembles candidate meals
     d. Scores each candidate via ML service (or fallback)
     e. Calculates nutrition compliance score
     f. Picks the highest-scoring meal for each slot
     g. Saves the meal plan to Supabase meal_plans + meal_plan_items tables
5. Frontend fetches the plan from Supabase directly and renders it
6. User can request AI recipe for any meal → cached in meal_recipes table
7. User can ask chatbot questions → OpenAI responds using user context
8. User can swap any meal → swap engine finds compliant alternatives
```

### 1.4 Module Reference

| Module | File | Purpose |
|---|---|---|
| Supabase Client | `backend/src/config/supabase.js` | Single admin client shared across all services |
| Auth Middleware | `backend/src/middleware/authMiddleware.js` | Verify Supabase JWT on protected routes |
| Rule Engine | `backend/src/services/ruleEngineService.js` | BMR + constraint merging + temporary overrides |
| Meal Generator | `backend/src/services/mealGeneratorService.js` | 7-day plan generation with ML scoring |
| Recipe Service | `backend/src/services/recipeService.js` | OpenAI recipe generation with caching |
| Chat Service | `backend/src/services/aiChatService.js` | OpenAI chatbot with user context injection |
| ML Service | `ml-service/app/main.py` | FastAPI prediction endpoint |
| ML Training | `ml-service/training/train_model.py` | RandomForest model training |
| Frontend Supabase | `frontend/src/lib/supabase.ts` | Supabase browser client |
| Frontend API | `frontend/src/services/api.ts` | Axios wrapper with auto-token injection |

---

## Section 2 — Supabase Project Setup

> ⚠️ **Do this before writing any code.** You need the Supabase credentials before the backend or frontend can be configured.

### 2.1 Create a Supabase Account

1. Open your browser and go to **https://supabase.com**
2. Click **"Start your project"**
3. Sign up with your GitHub account (recommended) or email
4. If you use email, check your inbox for a verification link and click it

### 2.2 Create a New Project

1. After logging in, you will see the Supabase dashboard
2. Click **"New Project"**
3. Fill in the form:
   - **Organization**: Your personal organization (auto-created)
   - **Project name**: `mealithic`
   - **Database Password**: Create a strong password — **write it down somewhere safe**. You will need it only if you connect to Supabase via `psql` directly.
   - **Region**: Choose the region closest to you. Examples:
     - India / Southeast Asia → `Southeast Asia (Singapore)`
     - Europe → `West EU (Ireland)`
     - US East → `East US (North Virginia)`
4. Click **"Create new project"**
5. Wait 2–3 minutes for the project to provision. You will see a loading screen.

### 2.3 Obtain Your Credentials

Once the project is ready:

1. In the left sidebar, click **"Project Settings"** (gear icon at the bottom)
2. Click **"API"** in the settings menu
3. You will see the following values — copy each one and keep them safe:

| Credential | Where to Find It | What It Is |
|---|---|---|
| `SUPABASE_URL` | "Project URL" box | Your project's API URL (e.g., `https://abcdefgh.supabase.co`) |
| `SUPABASE_ANON_KEY` | "Project API keys" → `anon` `public` | Safe to expose in frontend code |
| `SUPABASE_SERVICE_ROLE_KEY` | "Project API keys" → `service_role` `secret` | Admin key — NEVER expose in frontend |

> ⚠️ **Security Warning**: The `service_role` key bypasses all Row Level Security policies. It can read and modify any user's data. Keep it only in your backend `.env` file. Never put it in frontend code, never commit it to GitHub.

### 2.4 Enable Email Auth

1. In Supabase dashboard, click **"Authentication"** in the left sidebar
2. Click **"Providers"**
3. Make sure **"Email"** is enabled (it is by default)
4. For development, you may want to turn off **"Confirm email"** so users don't need to verify their email before logging in:
   - Go to Authentication → Settings
   - Toggle **"Enable email confirmations"** to OFF
   - Click Save

### 2.5 Configure Storage Buckets (For Images)

1. Click **"Storage"** in the left sidebar
2. Click **"New bucket"**
3. Create a bucket named `recipe-images` — set it to **Public**
4. Create a bucket named `food-images` — set it to **Public**

These buckets will be used for storing food and recipe images uploaded via the admin panel.

---

## Section 3 — Database Schema

> You will run all SQL in the **Supabase SQL Editor**. There is no Prisma. There is no local PostgreSQL. Supabase IS your database.

### 3.1 How to Open the SQL Editor

1. In the Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New query"** (top-right button)
3. Paste the SQL, then click the green **"Run"** button (or press `Ctrl+Enter` / `Cmd+Enter`)
4. You should see `Success. No rows returned` for each block

### 3.2 Create All Tables

Copy the entire block below and paste it into the SQL Editor, then click Run:

```sql
-- ─────────────────────────────────────────────────────────────────────────────
-- USER PROFILES
-- id references Supabase's built-in auth.users table.
-- Do NOT create a separate users table. Supabase Auth manages auth.users.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name       TEXT,
  age             INT,
  gender          TEXT CHECK (gender IN ('male','female','other')),
  height_cm       FLOAT,
  weight_kg       FLOAT,
  activity_level  TEXT CHECK (activity_level IN ('sedentary','light','moderate','active')),
  goal            TEXT CHECK (goal IN ('weight_loss','muscle_gain','maintain')),
  bmi             FLOAT,
  bmr             FLOAT,
  calorie_target  INT,
  diet_style      TEXT,   -- vegan | vegetarian | nonveg
  cuisine         TEXT,   -- indian | global | mediterranean | etc.
  meal_frequency  INT DEFAULT 3,
  cooking_time    TEXT,   -- quick | moderate | elaborate
  onboarding_done BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- CONDITIONS
-- Master list of all 30 medical conditions (24 permanent + 6 temporary).
-- Admin manages this table. Users do not write to it.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conditions (
  condition_id   SERIAL PRIMARY KEY,
  name           TEXT NOT NULL UNIQUE,
  category       TEXT NOT NULL,
  condition_type TEXT NOT NULL CHECK (condition_type IN ('permanent','temporary')),
  description    TEXT
);

-- ─────────────────────────────────────────────────────────────────────────────
-- CONDITION RULES
-- Each condition can have multiple severity levels (mild/moderate/severe).
-- rules_json contains the nutrition constraints for that condition+severity.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS condition_rules (
  rule_id      SERIAL PRIMARY KEY,
  condition_id INT REFERENCES conditions(condition_id) ON DELETE CASCADE,
  severity     TEXT NOT NULL CHECK (severity IN ('mild','moderate','severe')),
  rules_json   JSONB NOT NULL
);

-- ─────────────────────────────────────────────────────────────────────────────
-- USER CONDITIONS
-- Which conditions does a user have, and at what severity?
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_conditions (
  id           SERIAL PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  condition_id INT  NOT NULL REFERENCES conditions(condition_id),
  severity     TEXT NOT NULL DEFAULT 'moderate',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- FOODS
-- The master food database. Admin manages this.
-- 100+ items seeded in Section 4.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS foods (
  food_id      SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL,  -- carbs | veg_protein | nonveg_protein | vegetable | fruit | snack
  diet_style   TEXT NOT NULL,  -- vegan | veg | nonveg
  cuisine      TEXT NOT NULL,  -- indian | global | mediterranean
  calories     INT NOT NULL,
  protein_g    FLOAT NOT NULL DEFAULT 0,
  carbs_g      FLOAT NOT NULL DEFAULT 0,
  fat_g        FLOAT NOT NULL DEFAULT 0,
  fiber_g      FLOAT NOT NULL DEFAULT 0,
  sugar_g      FLOAT NOT NULL DEFAULT 0,
  sodium_mg    FLOAT NOT NULL DEFAULT 0,
  ingredients  TEXT,
  image_url    TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- MEAL TEMPLATES
-- Blueprint patterns for assembling meals (protein + carb + vegetable).
-- Admin manages this. Used by meal generator.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS meal_templates (
  template_id    SERIAL PRIMARY KEY,
  meal_type      TEXT NOT NULL,   -- breakfast | lunch | dinner | snack
  protein_source TEXT,
  carb_source    TEXT,
  vegetable      TEXT,
  extra          TEXT,
  diet_style     TEXT NOT NULL,
  cuisine        TEXT NOT NULL
);

-- ─────────────────────────────────────────────────────────────────────────────
-- MEALS
-- Generated meal instances. Created during meal plan generation.
-- food_ids stores a comma-separated list of food_id values used in this meal.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS meals (
  meal_id        SERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  meal_type      TEXT NOT NULL,
  total_calories INT NOT NULL,
  total_protein  FLOAT NOT NULL DEFAULT 0,
  total_carbs    FLOAT NOT NULL DEFAULT 0,
  total_fat      FLOAT NOT NULL DEFAULT 0,
  total_fiber    FLOAT NOT NULL DEFAULT 0,
  total_sugar    FLOAT NOT NULL DEFAULT 0,
  total_sodium   FLOAT NOT NULL DEFAULT 0,
  cuisine        TEXT,
  diet_style     TEXT,
  food_ids       TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- MEAL PLANS
-- One meal plan per user per week. A new plan is created on each generation.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS meal_plans (
  plan_id        SERIAL PRIMARY KEY,
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  start_date     TIMESTAMPTZ DEFAULT NOW(),
  end_date       TIMESTAMPTZ,
  calorie_target INT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- MEAL PLAN ITEMS
-- The actual daily meal assignments: Day 1 Breakfast = Meal #47, etc.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS meal_plan_items (
  item_id    SERIAL PRIMARY KEY,
  plan_id    INT  NOT NULL REFERENCES meal_plans(plan_id) ON DELETE CASCADE,
  meal_id    INT  NOT NULL REFERENCES meals(meal_id),
  day_number INT  NOT NULL CHECK (day_number BETWEEN 1 AND 7),
  meal_type  TEXT NOT NULL
);

-- ─────────────────────────────────────────────────────────────────────────────
-- MEAL RECIPES
-- AI-generated cooking instructions cached per meal.
-- One recipe per meal_id. Cached so OpenAI is not called twice for the same meal.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS meal_recipes (
  recipe_id          SERIAL PRIMARY KEY,
  meal_id            INT UNIQUE NOT NULL REFERENCES meals(meal_id) ON DELETE CASCADE,
  ingredients        TEXT,
  steps              TEXT,
  health_explanation TEXT,
  generated_by_ai    BOOLEAN DEFAULT TRUE,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- USER MEAL FEEDBACK
-- Tracks which meals users liked, disliked, or swapped.
-- Used to retrain the ML model with real user preference data.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_meal_feedback (
  feedback_id SERIAL PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id     INT  NOT NULL REFERENCES meals(meal_id),
  action      TEXT NOT NULL CHECK (action IN ('liked','disliked','swapped')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────────────────────
-- TEMPORARY CONDITIONS
-- Configuration for the 6 recovery diet modes.
-- Linked to the conditions table (temporary-type conditions only).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS temporary_conditions (
  temp_id         SERIAL PRIMARY KEY,
  condition_id    INT UNIQUE NOT NULL REFERENCES conditions(condition_id),
  duration_days   INT NOT NULL DEFAULT 3,
  rules_json      JSONB NOT NULL,
  preferred_foods TEXT,
  avoid_foods     TEXT
);

-- ─────────────────────────────────────────────────────────────────────────────
-- USER TEMPORARY CONDITIONS
-- Tracks which users have active recovery diet modes and when they expire.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_temporary_conditions (
  id           SERIAL PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  condition_id INT  NOT NULL REFERENCES conditions(condition_id),
  activated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at   TIMESTAMPTZ NOT NULL
);

-- ─────────────────────────────────────────────────────────────────────────────
-- USER NUTRITION CONSTRAINTS
-- Cached output of the Rule Engine for each user.
-- Avoids recomputing constraints on every request.
-- Invalidated (overwritten) whenever the user updates their conditions.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_nutrition_constraints (
  id               SERIAL PRIMARY KEY,
  user_id          UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  constraints_json JSONB NOT NULL,
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.3 Enable Row Level Security

RLS ensures each user can ONLY access their own data, even if they somehow obtained another user's UUID. Run this in a new SQL Editor query:

```sql
-- ── Enable RLS on all user-owned tables ──────────────────────────────────────
ALTER TABLE user_profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_conditions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_items            ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_meal_feedback         ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_temporary_conditions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_nutrition_constraints ENABLE ROW LEVEL SECURITY;

-- ── Enable RLS on shared tables (read-only for all authenticated users) ───────
ALTER TABLE foods           ENABLE ROW LEVEL SECURITY;
ALTER TABLE conditions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_templates  ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals           ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_recipes    ENABLE ROW LEVEL SECURITY;

-- ── User-owned table policies ─────────────────────────────────────────────────

CREATE POLICY "user_profiles_own"
  ON user_profiles FOR ALL
  USING (auth.uid() = id);

CREATE POLICY "user_conditions_own"
  ON user_conditions FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "meal_plans_own"
  ON meal_plans FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "meal_plan_items_own"
  ON meal_plan_items FOR ALL
  USING (
    plan_id IN (
      SELECT plan_id FROM meal_plans WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "user_meal_feedback_own"
  ON user_meal_feedback FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "user_temp_conditions_own"
  ON user_temporary_conditions FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "user_nutrition_constraints_own"
  ON user_nutrition_constraints FOR ALL
  USING (auth.uid() = user_id);

-- ── Shared tables: read-only for all authenticated users ─────────────────────

CREATE POLICY "foods_read_all"
  ON foods FOR SELECT
  USING (true);

CREATE POLICY "conditions_read_all"
  ON conditions FOR SELECT
  USING (true);

CREATE POLICY "condition_rules_read_all"
  ON condition_rules FOR SELECT
  USING (true);

CREATE POLICY "meal_templates_read_all"
  ON meal_templates FOR SELECT
  USING (true);

CREATE POLICY "meals_read_all"
  ON meals FOR SELECT
  USING (true);

CREATE POLICY "meal_recipes_read_all"
  ON meal_recipes FOR SELECT
  USING (true);
```

> **How RLS works in this system:**
> - Frontend uses `ANON_KEY` → RLS is enforced → user can only see their own data
> - Backend uses `SERVICE_ROLE_KEY` → RLS is bypassed → backend can read/write all data for business logic (meal generation, rule engine, admin operations)

---

## Section 4 — Database Seeding

Run each SQL block in a new SQL Editor query in Supabase.

### 4.1 Seed All 30 Conditions

```sql
INSERT INTO conditions (name, category, condition_type, description) VALUES
-- Metabolic Disorders (permanent)
('Type 2 Diabetes',        'Metabolic',          'permanent', 'Impaired blood sugar regulation requiring carbohydrate control'),
('Prediabetes',            'Metabolic',          'permanent', 'Blood sugar higher than normal but not yet diabetic range'),
('Metabolic Syndrome',     'Metabolic',          'permanent', 'Cluster of conditions increasing heart disease and diabetes risk'),
('Obesity',                'Metabolic',          'permanent', 'BMI over 30 requiring calorie deficit and satiety-focused diet'),
-- Cardiovascular (permanent)
('Hypertension',           'Cardiovascular',     'permanent', 'High blood pressure requiring low sodium and high fiber diet'),
('High Cholesterol',       'Cardiovascular',     'permanent', 'Elevated LDL requiring low saturated fat diet'),
('Heart Disease',          'Cardiovascular',     'permanent', 'Coronary artery disease requiring heart-healthy diet'),
('Stroke Risk',            'Cardiovascular',     'permanent', 'Elevated stroke risk requiring low sodium, high antioxidant diet'),
-- Digestive Health (permanent)
('IBS',                    'Digestive',          'permanent', 'Irritable bowel requiring low FODMAP and controlled fiber'),
('GERD',                   'Digestive',          'permanent', 'Acid reflux requiring low fat and avoidance of trigger foods'),
('Celiac Disease',         'Digestive',          'permanent', 'Autoimmune gluten intolerance requiring strict gluten-free diet'),
('Lactose Intolerance',    'Digestive',          'permanent', 'Dairy sugar intolerance requiring dairy-free alternatives'),
-- Kidney & Liver (permanent)
('Chronic Kidney Disease', 'Kidney & Liver',     'permanent', 'Impaired kidney function requiring low protein and low potassium'),
('Kidney Stones',          'Kidney & Liver',     'permanent', 'Calcium oxalate stones requiring high hydration and low oxalate'),
('Fatty Liver',            'Kidney & Liver',     'permanent', 'Excess liver fat requiring low sugar and low refined carb diet'),
('High Uric Acid (Gout)',  'Kidney & Liver',     'permanent', 'Uric acid crystals requiring low purine diet'),
-- Hormonal Health (permanent)
('Hypothyroidism',         'Hormonal',           'permanent', 'Underactive thyroid requiring iodine-rich and selenium-rich diet'),
('Hyperthyroidism',        'Hormonal',           'permanent', 'Overactive thyroid requiring calcium-rich and calorie-dense diet'),
('PCOS',                   'Hormonal',           'permanent', 'Polycystic ovary syndrome requiring low GI and anti-inflammatory diet'),
('Hormonal Imbalance',     'Hormonal',           'permanent', 'General hormonal disruption requiring balanced macronutrient diet'),
-- Nutrient Deficiencies (permanent)
('Iron Deficiency',        'Nutrient Deficiency','permanent', 'Low iron requiring iron-rich foods and vitamin C for absorption'),
('Vitamin D Deficiency',   'Nutrient Deficiency','permanent', 'Low vitamin D requiring D-rich foods and sun exposure'),
('Vitamin B12 Deficiency', 'Nutrient Deficiency','permanent', 'Low B12 requiring B12-rich animal products or fortified foods'),
('Calcium Deficiency',     'Nutrient Deficiency','permanent', 'Low calcium requiring dairy or calcium-fortified alternatives'),
-- Temporary / Recovery Conditions
('Diarrhea',               'Temporary',          'temporary', 'Loose stools requiring low fiber, low fat, bland diet'),
('Constipation',           'Temporary',          'temporary', 'Infrequent stools requiring high fiber and high hydration'),
('Fever Recovery',         'Temporary',          'temporary', 'Post-fever recovery requiring light, easy-to-digest diet'),
('Cold / Flu',             'Temporary',          'temporary', 'Respiratory infection requiring vitamin C and immune-boosting foods'),
('Food Poisoning',         'Temporary',          'temporary', 'Foodborne illness requiring ultra-bland, easily digestible diet'),
('Dehydration',            'Temporary',          'temporary', 'Fluid depletion requiring electrolyte-rich hydration priority');
```

### 4.2 Seed Condition Rules

```sql
-- ── Type 2 Diabetes (condition_id = 1) ───────────────────────────────────────
INSERT INTO condition_rules (condition_id, severity, rules_json) VALUES
(1, 'mild',     '{"carbs_max_g":200,"sugar_max_g":40,"fiber_min_g":25,"prefer_low_glycemic":true}'),
(1, 'moderate', '{"carbs_max_g":180,"sugar_max_g":35,"fiber_min_g":30,"prefer_low_glycemic":true}'),
(1, 'severe',   '{"carbs_max_g":130,"sugar_max_g":25,"fiber_min_g":35,"prefer_low_glycemic":true}'),

-- ── Prediabetes (2) ───────────────────────────────────────────────────────────
(2, 'mild',     '{"carbs_max_g":220,"sugar_max_g":45,"fiber_min_g":20,"prefer_low_glycemic":true}'),
(2, 'moderate', '{"carbs_max_g":200,"sugar_max_g":40,"fiber_min_g":25,"prefer_low_glycemic":true}'),

-- ── Metabolic Syndrome (3) ────────────────────────────────────────────────────
(3, 'moderate', '{"carbs_max_g":200,"fat_max_g":70,"fiber_min_g":30,"sodium_max_mg":2000}'),
(3, 'severe',   '{"carbs_max_g":180,"fat_max_g":60,"fiber_min_g":35,"sodium_max_mg":1800}'),

-- ── Obesity (4) ───────────────────────────────────────────────────────────────
(4, 'mild',     '{"calorie_deficit_pct":15,"protein_min_g":100,"fat_max_g":70,"sugar_max_g":35}'),
(4, 'moderate', '{"calorie_deficit_pct":20,"protein_min_g":120,"fat_max_g":65,"sugar_max_g":30}'),
(4, 'severe',   '{"calorie_deficit_pct":25,"protein_min_g":130,"fat_max_g":55,"sugar_max_g":25}'),

-- ── Hypertension (5) ──────────────────────────────────────────────────────────
(5, 'mild',     '{"sodium_max_mg":2000,"fat_max_g":70,"fiber_min_g":25}'),
(5, 'moderate', '{"sodium_max_mg":1500,"fat_max_g":65,"fiber_min_g":30}'),
(5, 'severe',   '{"sodium_max_mg":1200,"fat_max_g":55,"fiber_min_g":35}'),

-- ── High Cholesterol (6) ──────────────────────────────────────────────────────
(6, 'mild',     '{"saturated_fat_max_g":20,"cholesterol_max_mg":250,"fiber_min_g":25}'),
(6, 'moderate', '{"saturated_fat_max_g":15,"cholesterol_max_mg":200,"fiber_min_g":30}'),
(6, 'severe',   '{"saturated_fat_max_g":10,"cholesterol_max_mg":150,"fiber_min_g":35}'),

-- ── Heart Disease (7) ─────────────────────────────────────────────────────────
(7, 'moderate', '{"sodium_max_mg":1500,"fat_max_g":60,"cholesterol_max_mg":200,"fiber_min_g":35}'),
(7, 'severe',   '{"sodium_max_mg":1200,"fat_max_g":50,"cholesterol_max_mg":150,"fiber_min_g":40}'),

-- ── Stroke Risk (8) ───────────────────────────────────────────────────────────
(8, 'moderate', '{"sodium_max_mg":1500,"cholesterol_max_mg":200,"fiber_min_g":30}'),

-- ── IBS (9) ───────────────────────────────────────────────────────────────────
(9, 'mild',     '{"fiber_min_g":20,"fiber_max_g":30,"fat_max_g":65,"low_fodmap":true}'),
(9, 'moderate', '{"fiber_min_g":20,"fiber_max_g":25,"fat_max_g":55,"low_fodmap":true}'),

-- ── GERD (10) ─────────────────────────────────────────────────────────────────
(10,'moderate', '{"fat_max_g":60,"avoid_acidic":true,"avoid_spicy":true}'),

-- ── Celiac Disease (11) ───────────────────────────────────────────────────────
(11,'severe',   '{"gluten_free":true}'),

-- ── Lactose Intolerance (12) ──────────────────────────────────────────────────
(12,'moderate', '{"dairy_free":true}'),

-- ── Chronic Kidney Disease (13) ───────────────────────────────────────────────
(13,'mild',     '{"protein_max_g":90,"potassium_max_mg":3000,"sodium_max_mg":2000}'),
(13,'moderate', '{"protein_max_g":70,"potassium_max_mg":2000,"sodium_max_mg":1500}'),
(13,'severe',   '{"protein_max_g":50,"potassium_max_mg":1500,"sodium_max_mg":1200}'),

-- ── Kidney Stones (14) ────────────────────────────────────────────────────────
(14,'moderate', '{"oxalate_low":true,"sodium_max_mg":2000,"high_hydration":true}'),

-- ── Fatty Liver (15) ──────────────────────────────────────────────────────────
(15,'moderate', '{"sugar_max_g":30,"fat_max_g":65,"calorie_deficit_pct":10}'),
(15,'severe',   '{"sugar_max_g":20,"fat_max_g":50,"calorie_deficit_pct":20}'),

-- ── High Uric Acid / Gout (16) ────────────────────────────────────────────────
(16,'moderate', '{"purine_low":true,"protein_max_g":80}'),

-- ── Hypothyroidism (17) ───────────────────────────────────────────────────────
(17,'moderate', '{"fiber_min_g":30,"protein_min_g":100,"iodine_rich":true}'),

-- ── PCOS (19) ─────────────────────────────────────────────────────────────────
(19,'moderate', '{"carbs_max_g":180,"sugar_max_g":35,"protein_min_g":120,"prefer_low_glycemic":true}'),
(19,'severe',   '{"carbs_max_g":150,"sugar_max_g":25,"protein_min_g":130,"prefer_low_glycemic":true}'),

-- ── Iron Deficiency (21) ──────────────────────────────────────────────────────
(21,'moderate', '{"iron_rich":true,"vitamin_c_priority":true}'),

-- ── Vitamin D Deficiency (22) ─────────────────────────────────────────────────
(22,'moderate', '{"vitamin_d_rich":true}'),

-- ── Vitamin B12 Deficiency (23) ───────────────────────────────────────────────
(23,'moderate', '{"b12_rich":true}'),

-- ── Calcium Deficiency (24) ───────────────────────────────────────────────────
(24,'moderate', '{"calcium_rich":true}');
```

### 4.3 Seed Temporary Condition Rules

```sql
-- Get the condition_ids for temporary conditions first (should be 25-30)
-- Then insert into temporary_conditions:

INSERT INTO temporary_conditions (condition_id, duration_days, rules_json, preferred_foods, avoid_foods)
SELECT c.condition_id, t.duration_days, t.rules_json::JSONB, t.preferred_foods, t.avoid_foods
FROM (VALUES
  ('Diarrhea',      3, '{"fiber_max_g":10,"fat_max_g":30,"avoid_spicy":true,"high_hydration":true}',
   'banana,rice,oatmeal,plain yogurt,boiled potato', 'fried food,spicy food,raw vegetables,dairy'),
  ('Constipation',  5, '{"fiber_min_g":35,"high_hydration":true}',
   'papaya,guava,oatmeal,broccoli,flaxseed,prunes', 'processed food,white bread,cheese'),
  ('Fever Recovery',4, '{"fat_max_g":50,"high_hydration":true,"vitamin_support":true,"calorie_deficit_pct":0}',
   'khichdi,fruit juice,coconut water,light soup,banana', 'fried food,heavy meat,spicy food'),
  ('Cold / Flu',    5, '{"vitamin_c_priority":true,"high_hydration":true}',
   'orange,guava,ginger tea,garlic,chicken soup,lemon water', 'cold beverages,fried food,dairy'),
  ('Food Poisoning',3, '{"fat_max_g":25,"fiber_max_g":10,"high_hydration":true,"bland_only":true}',
   'plain rice,banana,toast,boiled potato,coconut water', 'dairy,fried food,spicy food,raw food'),
  ('Dehydration',   3, '{"high_hydration":true,"electrolyte_priority":true}',
   'coconut water,buttermilk,banana,watermelon,electrolyte drinks', 'caffeinated beverages,alcohol,salty snacks')
) AS t(name, duration_days, rules_json, preferred_foods, avoid_foods)
JOIN conditions c ON c.name = t.name;
```

### 4.4 Seed 100+ Foods

```sql
INSERT INTO foods (name, category, diet_style, cuisine, calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg, ingredients) VALUES

-- ═══════════════════════════════════════════════
-- CARBOHYDRATES (20 items)
-- ═══════════════════════════════════════════════
('Brown Rice',              'carbs','vegan','indian',  215, 5.0, 45.0, 1.8, 3.5, 0.7,  10,  'brown rice'),
('White Rice',              'carbs','vegan','indian',  206, 4.3, 44.0, 0.4, 0.6, 0.0,   1,  'white rice'),
('Oatmeal',                 'carbs','vegan','global',  150, 5.0, 27.0, 2.5, 4.0, 1.0,   5,  'rolled oats,water'),
('Quinoa',                  'carbs','vegan','global',  222, 8.1, 39.4, 3.5, 5.2, 1.6,  13,  'quinoa'),
('Whole Wheat Bread',       'carbs','vegan','global',  247,13.2, 41.3, 3.4, 6.0, 5.6, 472,  'whole wheat flour,yeast,salt'),
('Roti (Whole Wheat)',      'carbs','vegan','indian',  120, 4.0, 22.0, 2.5, 3.0, 0.5, 150,  'whole wheat flour,water,salt'),
('Idli (2 pieces)',         'carbs','vegan','indian',  116, 4.0, 23.0, 0.4, 1.0, 0.2, 360,  'rice,urad dal,water'),
('Dosa (plain)',            'carbs','vegan','indian',  120, 2.5, 18.0, 4.0, 1.0, 0.5, 200,  'rice,urad dal,oil'),
('Poha',                    'carbs','vegan','indian',  180, 3.5, 35.0, 2.5, 1.5, 0.8, 120,  'flattened rice,onion,mustard seeds,spices'),
('Upma',                    'carbs','vegan','indian',  200, 5.0, 32.0, 5.0, 2.0, 1.0, 250,  'semolina,onion,vegetables,oil'),
('Sweet Potato (medium)',   'carbs','vegan','global',   86, 1.6, 20.1, 0.1, 3.0, 4.2,  55,  'sweet potato'),
('Barley (cooked)',         'carbs','vegan','global',  193, 3.5, 44.0, 0.7, 6.0, 0.4,   5,  'pearl barley'),
('Corn (boiled)',           'carbs','vegan','global',  132, 4.5, 25.4, 1.8, 2.7, 5.0,  15,  'corn'),
('Bajra Roti',              'carbs','vegan','indian',  110, 3.5, 21.0, 1.5, 2.5, 0.5,  10,  'pearl millet flour,water'),
('Jowar Roti',              'carbs','vegan','indian',  110, 3.5, 21.0, 1.5, 2.5, 0.5,  10,  'sorghum flour,water'),
('Puffed Rice (Murmura)',   'carbs','vegan','indian',  100, 2.0, 23.0, 0.2, 0.5, 0.3,   5,  'puffed rice'),
('Whole Wheat Pasta',       'carbs','vegan','global',  174, 7.5, 37.0, 0.8, 6.3, 1.5,   6,  'whole wheat pasta'),
('Dalia (Broken Wheat)',    'carbs','vegan','indian',  150, 5.5, 32.0, 0.5, 4.0, 0.8,  10,  'broken wheat'),
('Multigrain Bread',        'carbs','vegan','global',  260,12.0, 42.0, 4.0, 7.0, 4.5, 410,  'multigrain flour,seeds,yeast'),
('Millet Khichdi',          'carbs','vegan','indian',  180, 7.0, 34.0, 2.0, 3.5, 0.5, 200,  'millet,moong dal,vegetables'),

-- ═══════════════════════════════════════════════
-- VEGETARIAN PROTEIN (20 items)
-- ═══════════════════════════════════════════════
('Dal (Red Lentils)',       'veg_protein','vegan','indian', 180,12.0,28.0, 2.5, 8.0, 1.5, 120, 'red lentils,onion,tomato,spices'),
('Rajma',                  'veg_protein','vegan','indian', 220,15.0,38.0, 1.5, 9.0, 2.0,  80, 'kidney beans,onion,tomato,spices'),
('Paneer (grilled)',        'veg_protein','veg',  'indian', 265,18.0, 2.0,20.0, 0.0, 2.5, 200, 'paneer'),
('Tofu (firm)',             'veg_protein','vegan','global', 144,15.5, 3.5, 8.7, 2.0, 1.0,  15, 'tofu,soybean'),
('Chole (Chickpea Curry)', 'veg_protein','vegan','indian', 270,14.5,45.0, 4.2,12.5, 8.0, 400, 'chickpeas,onion,tomato,spices'),
('Moong Dal',              'veg_protein','vegan','indian', 147,10.0,25.0, 0.8, 7.6, 1.5,  14, 'yellow moong dal,spices'),
('Chana Dal',              'veg_protein','vegan','indian', 164, 9.0,27.0, 3.0, 8.0, 4.0,   7, 'split chickpeas,spices'),
('Urad Dal (Black Dal)',   'veg_protein','vegan','indian', 189,12.0,34.0, 0.8, 4.4, 0.5,  12, 'black lentils'),
('Soya Chunks Curry',      'veg_protein','vegan','global', 345,52.4,33.0, 0.5,13.0, 0.0,   5, 'soya nuggets,spices'),
('Edamame',                'veg_protein','vegan','global', 121,11.9, 8.9, 5.2, 5.2, 2.2,   6, 'edamame'),
('Greek Yogurt (plain)',   'veg_protein','veg',  'global', 100,17.0, 6.0, 0.7, 0.0, 4.0,  36, 'strained yogurt'),
('Cottage Cheese (low fat)','veg_protein','veg', 'global',  98,11.1, 3.4, 4.3, 0.0, 2.7, 364, 'low fat cottage cheese'),
('Peanut Butter (2 tbsp)', 'veg_protein','vegan','global', 188, 8.0, 7.0,16.0, 2.0, 3.4, 147, 'roasted peanuts,salt'),
('Tempeh',                 'veg_protein','vegan','global', 193,19.0, 9.4,10.8, 0.0, 0.0,   9, 'fermented soybeans'),
('Moong Dal Sprouts',      'veg_protein','vegan','indian',  60, 4.5, 9.0, 0.4, 2.5, 1.5,  10, 'sprouted moong beans'),
('Boiled Egg (whole)',     'veg_protein','veg',  'global',  78, 6.3, 0.6, 5.3, 0.0, 0.6,  62, 'egg'),
('Hummus',                 'veg_protein','vegan','global', 166, 7.9,14.3, 9.6, 6.0, 0.0, 300, 'chickpeas,tahini,lemon,garlic'),
('Mixed Dals',             'veg_protein','vegan','indian', 165,10.5,27.0, 2.0, 7.0, 1.0, 180, 'mixed lentils,spices'),
('Tofu Scramble',          'veg_protein','vegan','global', 120,10.0, 5.0, 6.0, 1.5, 1.0, 200, 'tofu,turmeric,vegetables'),
('Paneer Bhurji',          'veg_protein','veg',  'indian', 220,14.0, 5.0,16.0, 1.0, 3.0, 350, 'scrambled paneer,onion,tomato,spices'),

-- ═══════════════════════════════════════════════
-- NON-VEG PROTEIN (15 items)
-- ═══════════════════════════════════════════════
('Grilled Chicken Breast', 'nonveg_protein','nonveg','global', 165,31.0, 0.0, 3.6, 0.0, 0.0,  74, 'chicken breast,herbs'),
('Chicken Curry',          'nonveg_protein','nonveg','indian', 240,25.0, 5.0,14.0, 1.0, 2.0, 550, 'chicken,onion,tomato,spices'),
('Baked Salmon (100g)',    'nonveg_protein','nonveg','global', 208,28.0, 0.0,10.0, 0.0, 0.0,  59, 'salmon fillet,herbs,lemon'),
('Tuna (canned, 100g)',    'nonveg_protein','nonveg','global', 128,28.0, 0.0, 1.0, 0.0, 0.0, 384, 'tuna,water'),
('Egg Omelette (2 eggs)',  'nonveg_protein','nonveg','global', 154,10.3, 1.0,12.0, 0.0, 1.0, 342, 'eggs,oil,salt'),
('Fish Curry',             'nonveg_protein','nonveg','indian', 220,22.0, 8.0,12.0, 1.0, 2.0, 480, 'fish,onion,tomato,coconut,spices'),
('Egg White Omelette',     'nonveg_protein','nonveg','global',  52,11.0, 0.2, 0.2, 0.0, 0.0, 166, 'egg whites,salt'),
('Grilled Fish',           'nonveg_protein','nonveg','global', 175,25.0, 0.0, 8.0, 0.0, 0.0,  80, 'fish fillet,herbs,lemon,oil'),
('Chicken Clear Soup',     'nonveg_protein','nonveg','global', 120,12.0, 9.0, 3.0, 1.0, 2.0, 920, 'chicken,vegetables,broth'),
('Mutton Curry',           'nonveg_protein','nonveg','indian', 280,22.0, 4.0,20.0, 1.0, 2.0, 420, 'mutton,onion,tomato,spices'),
('Grilled Prawns',         'nonveg_protein','nonveg','global',  99,24.0, 0.0, 0.3, 0.0, 0.0, 111, 'prawns,garlic,herbs,lemon'),
('Turkey Breast',          'nonveg_protein','nonveg','global', 189,28.0, 0.0, 8.0, 0.0, 0.0,  70, 'turkey breast'),
('Sardines (canned)',      'nonveg_protein','nonveg','global', 208,24.6, 0.0,11.4, 0.0, 0.0, 465, 'sardines,olive oil'),
('Chicken Tikka',          'nonveg_protein','nonveg','indian', 180,28.0, 4.0, 6.0, 0.5, 2.0, 380, 'chicken,yogurt,tandoori spices'),
('Keema (Chicken Mince)',  'nonveg_protein','nonveg','indian', 210,22.0, 6.0,11.0, 1.0, 2.0, 360, 'minced chicken,onion,spices'),

-- ═══════════════════════════════════════════════
-- VEGETABLES (20 items)
-- ═══════════════════════════════════════════════
('Spinach (cooked)',       'vegetable','vegan','global',  41, 5.4, 6.8, 0.5, 4.3, 0.4, 126, 'spinach'),
('Broccoli (steamed)',     'vegetable','vegan','global',  55, 3.7,11.2, 0.6, 5.1, 2.6,  33, 'broccoli'),
('Cauliflower (sabzi)',    'vegetable','vegan','indian',  65, 3.0,10.0, 2.0, 3.0, 2.0, 200, 'cauliflower,onion,spices,oil'),
('Cabbage (cooked)',       'vegetable','vegan','global',  25, 1.3, 5.8, 0.1, 2.5, 3.2,  18, 'cabbage'),
('Tomato (raw)',           'vegetable','vegan','global',  18, 0.9, 3.9, 0.2, 1.2, 2.6,   5, 'tomato'),
('Cucumber (raw)',         'vegetable','vegan','global',  16, 0.7, 3.6, 0.1, 0.5, 1.7,   2, 'cucumber'),
('Carrot (raw)',           'vegetable','vegan','global',  41, 0.9, 9.6, 0.2, 2.8, 4.7,  69, 'carrot'),
('Bell Pepper (mixed)',    'vegetable','vegan','global',  31, 1.0, 6.0, 0.3, 2.1, 4.2,   4, 'red,yellow,green pepper'),
('Karela (Bitter Gourd)', 'vegetable','vegan','indian',  17, 1.0, 3.7, 0.2, 2.6, 1.7,  14, 'bitter gourd,oil,spices'),
('Lauki (Bottle Gourd)',  'vegetable','vegan','indian',  14, 0.6, 3.4, 0.0, 0.5, 1.5,   2, 'bottle gourd,spices'),
('Palak Paneer',          'vegetable','veg',  'indian', 180,10.0, 7.0,13.0, 3.0, 2.0, 400, 'spinach,paneer,onion,tomato,spices'),
('Bhindi (Okra)',         'vegetable','vegan','indian',  65, 2.5,10.0, 2.5, 3.2, 2.5, 150, 'okra,onion,spices,oil'),
('Mushroom (sauteed)',    'vegetable','vegan','global',  35, 3.5, 4.5, 0.8, 1.5, 2.0,   8, 'mushrooms,garlic,oil'),
('Zucchini (grilled)',    'vegetable','vegan','global',  25, 1.5, 4.0, 0.5, 1.5, 2.5,  10, 'zucchini,herbs,oil'),
('Green Beans (sabzi)',   'vegetable','vegan','indian',  55, 2.0, 9.0, 1.5, 3.5, 3.0, 120, 'french beans,onion,spices'),
('Matar (Green Peas)',    'vegetable','vegan','indian',  81, 5.4,14.5, 0.4, 5.1, 5.7,   5, 'green peas'),
('Baingan Bharta',        'vegetable','vegan','indian',  90, 2.0,10.0, 5.0, 3.0, 4.0, 200, 'roasted eggplant,onion,tomato,spices'),
('Methi Sabzi',           'vegetable','vegan','indian',  65, 4.0, 8.0, 2.5, 4.0, 0.5, 150, 'fenugreek leaves,onion,spices'),
('Pumpkin Sabzi',         'vegetable','vegan','indian',  55, 1.5,12.0, 1.0, 2.5, 4.0, 100, 'pumpkin,spices,oil'),
('Radish Salad (Mooli)',  'vegetable','vegan','indian',  20, 0.7, 4.0, 0.1, 1.5, 2.5,  20, 'radish,lemon,salt,coriander'),

-- ═══════════════════════════════════════════════
-- FRUITS (15 items)
-- ═══════════════════════════════════════════════
('Apple (medium)',        'fruit','vegan','global',  95, 0.5,25.0, 0.3, 4.4,19.0,   2, 'apple'),
('Banana (medium)',       'fruit','vegan','global', 105, 1.3,27.0, 0.4, 3.1,14.4,   1, 'banana'),
('Orange (medium)',       'fruit','vegan','global',  62, 1.2,15.4, 0.2, 3.1,12.2,   0, 'orange'),
('Papaya (1 cup)',        'fruit','vegan','global',  59, 0.9,15.0, 0.1, 2.5,11.0,   8, 'papaya'),
('Guava (medium)',        'fruit','vegan','global',  68, 2.6,14.3, 1.0, 5.4, 8.9,   2, 'guava'),
('Pomegranate (1/2 cup)','fruit','vegan','global',  83, 1.7,18.7, 1.2, 4.0,13.7,   3, 'pomegranate'),
('Mango (small)',         'fruit','vegan','indian',  99, 1.4,24.7, 0.6, 2.6,22.5,   1, 'mango'),
('Watermelon (1 cup)',    'fruit','vegan','global',  30, 0.6, 7.6, 0.2, 0.4, 6.2,   1, 'watermelon'),
('Grapes (1 cup)',        'fruit','vegan','global', 104, 1.1,27.3, 0.2, 1.4,23.4,   3, 'grapes'),
('Kiwi (medium)',         'fruit','vegan','global',  61, 1.1,14.7, 0.5, 3.0, 9.0,   3, 'kiwi'),
('Strawberries (1 cup)', 'fruit','vegan','global',  32, 0.7, 7.7, 0.3, 2.0, 4.9,   1, 'strawberries'),
('Pear (medium)',         'fruit','vegan','global', 101, 0.6,27.1, 0.2, 5.5,17.4,   2, 'pear'),
('Avocado (half)',        'fruit','vegan','global', 120, 1.5, 6.4,11.0, 5.0, 0.2,   5, 'avocado'),
('Dates (2 pieces)',      'fruit','vegan','global',  83, 0.7,22.4, 0.0, 1.6,18.5,   1, 'medjool dates'),
('Jamun (1 cup)',         'fruit','vegan','indian',  62, 0.7,14.0, 0.2, 0.6,14.0,  26, 'Indian blackberry'),

-- ═══════════════════════════════════════════════
-- SNACKS (10 items)
-- ═══════════════════════════════════════════════
('Roasted Chana',         'snack','vegan','indian', 120, 7.0,20.0, 2.0, 5.0, 2.0,   5, 'roasted chickpeas'),
('Mixed Nuts (25g)',      'snack','vegan','global', 173, 4.3, 7.9,15.5, 1.8, 1.7,  66, 'almonds,cashews,walnuts'),
('Dhokla (2 pieces)',     'snack','vegan','indian', 120, 5.0,20.0, 3.0, 2.0, 2.0, 400, 'chickpea flour,yogurt,spices'),
('Cucumber Raita',        'snack','veg', 'indian',  70, 4.0, 8.0, 2.0, 0.5, 5.0, 120, 'yogurt,cucumber,cumin,salt'),
('Fruit Chaat',           'snack','vegan','indian',  90, 1.5,21.0, 0.5, 3.0,15.0, 200, 'mixed fruits,chaat masala'),
('Roasted Peanuts (25g)', 'snack','vegan','global', 170, 7.7, 6.1,14.7, 2.4, 1.3,   2, 'peanuts'),
('Makhana (Fox Nuts 30g)','snack','vegan','indian', 105, 3.8,21.4, 0.1, 0.4, 0.0,   1, 'lotus seeds'),
('Whole Grain Crackers',  'snack','vegan','global', 120, 3.0,22.0, 3.0, 3.0, 2.0, 180, 'whole grain flour,seeds'),
('Chaas (Buttermilk)',    'snack','veg', 'indian',  45, 3.5, 7.0, 0.5, 0.0, 5.0, 120, 'yogurt,water,cumin,salt'),
('Poha Chivda',           'snack','vegan','indian', 140, 3.0,25.0, 4.0, 1.5, 2.0, 250, 'flattened rice,peanuts,spices');
```

---

## Section 5 — Development Environment Setup

> ⚠️ Complete ALL installations before writing code. These are one-time setup steps.

### 5.1 Install Node.js (v18 or higher)

Node.js runs the backend server. npm (Node Package Manager) installs all backend and frontend libraries.

**Windows:**
1. Go to **https://nodejs.org**
2. Click the **"LTS"** (Long Term Support) button to download the installer
3. Run the `.msi` file and click Next through all steps
4. Open **Command Prompt** (search for "cmd" in Start Menu) and verify:

```bash
node -v
# Expected output: v18.x.x or higher

npm -v
# Expected output: 9.x.x or higher
```

**Mac:**
```bash
# Install Homebrew first (a package manager for Mac)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Then install Node.js
brew install node

# Verify
node -v
npm -v
```

**Linux (Ubuntu / Debian / WSL):**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify
node -v
npm -v
```

### 5.2 Install Python 3.10 or Higher

Python runs the ML microservice.

**Windows:**
1. Go to **https://python.org/downloads**
2. Download Python **3.11** (recommended) or any 3.10+ version
3. Run the installer — **IMPORTANT: Check the box "Add Python to PATH"** before clicking Install
4. Open Command Prompt and verify:

```bash
python --version
# Expected: Python 3.11.x

pip --version
# Expected: pip 23.x.x
```

**Mac:**
```bash
brew install python@3.11
python3 --version
```

**Linux:**
```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip -y
python3 --version
```

### 5.3 Install Git

Git tracks changes to your code and allows you to push to GitHub for deployment.

**Windows:**
1. Go to **https://git-scm.com/download/win**
2. Download and run the installer with all default options

**Mac:**
```bash
brew install git
```

**Linux:**
```bash
sudo apt install git -y
```

**Verify on all platforms:**
```bash
git --version
# Expected: git version 2.x.x
```

### 5.4 Install VS Code

VS Code is the code editor you will use to write all files.

1. Go to **https://code.visualstudio.com**
2. Download the installer for your operating system and install it
3. Open VS Code and install these extensions (click the Extensions icon on the left sidebar, then search for each):
   - **ESLint** — catches JavaScript errors
   - **Prettier - Code formatter** — auto-formats code
   - **Tailwind CSS IntelliSense** — autocomplete for Tailwind classes
   - **Python** — Python language support
   - **REST Client** — test API endpoints from VS Code

### 5.5 Verify Everything is Installed

Before proceeding, confirm all tools work:

```bash
node -v        # Should show v18+
npm -v         # Should show 9+
python --version   # Should show 3.10+ (use python3 on Mac/Linux)
git --version  # Should show 2+
```

---

## Section 6 — Project Folder Structure

### 6.1 Create the Root Project Folder

Open a terminal (Command Prompt on Windows, Terminal on Mac/Linux):

```bash
# Go to wherever you store your projects
# Example on Windows: cd C:\Users\YourName\Projects
# Example on Mac/Linux: cd ~/Projects

mkdir mealithic
cd mealithic
git init
echo "# Mealithic - AI Nutrition Planning System" > README.md
```

### 6.2 Create All Subdirectories

```bash
mkdir frontend
mkdir backend
mkdir ml-service
mkdir datasets
mkdir docs
mkdir scripts
```

**What each folder is for:**

| Folder | Purpose |
|---|---|
| `frontend/` | Next.js web application — all pages, components, and UI |
| `backend/` | Node.js Express API — rule engine, meal generation, AI services |
| `ml-service/` | Python FastAPI ML microservice — model training and scoring |
| `datasets/` | CSV files for food data and ML training data |
| `docs/` | Architecture diagrams and documentation |
| `scripts/` | Utility scripts for reseeding database, retraining ML |

### 6.3 Create a .gitignore File

This prevents sensitive files and generated files from being committed to Git.

**On Mac/Linux:**
```bash
cat > .gitignore << 'EOF'
# Dependencies
node_modules/

# Environment variables (NEVER commit these)
.env
.env.local
.env.production

# Python
__pycache__/
*.pyc
*.pyo
venv/
.venv/

# Next.js build output
.next/
dist/
out/

# ML model files (regenerate with training script)
*.pkl
*.joblib

# OS files
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*
EOF
```

**On Windows:** Create a file called `.gitignore` in VS Code (File → New File, save as `.gitignore`) and paste the contents above.

---

## Section 7 — Backend Setup

### 7.1 Initialize the Node.js Project

```bash
cd backend
npm init -y
```

This creates a `package.json` file. Now install all required packages:

```bash
# Core server and Supabase
npm install express cors dotenv @supabase/supabase-js

# AI and HTTP
npm install openai axios

# Input validation
npm install express-validator

# Development: auto-restart server when files change
npm install --save-dev nodemon
```

**What each package does:**

| Package | Purpose |
|---|---|
| `express` | Web framework — handles HTTP requests and routing |
| `cors` | Allows frontend to call the backend API from a different port |
| `dotenv` | Loads `.env` file into `process.env` |
| `@supabase/supabase-js` | Supabase client for database and auth verification |
| `openai` | Official OpenAI SDK for GPT recipe and chatbot |
| `axios` | HTTP client for calling the ML service |
| `express-validator` | Validates and sanitizes request body inputs |
| `nodemon` | Automatically restarts the server when you save a file |

### 7.2 Create Backend Folder Structure

```bash
# Still inside backend/
mkdir -p src/controllers
mkdir -p src/routes
mkdir -p src/services
mkdir -p src/middleware
mkdir -p src/config

cd ..
```

Your backend folder should now look like:
```
backend/
├── src/
│   ├── config/          <- Supabase client lives here
│   ├── controllers/     <- Request handlers (thin layer calling services)
│   ├── middleware/      <- Auth middleware
│   ├── routes/          <- URL routing files
│   └── services/        <- Business logic (rule engine, meal generator, AI)
├── package.json
└── .env                 <- Created in next step
```

### 7.3 Create the Environment File

> ⚠️ This file contains secret keys. Never commit it to GitHub. The `.gitignore` already excludes it.

Create `backend/.env`:

```bash
# On Mac/Linux:
touch backend/.env

# On Windows: Create the file manually in VS Code
```

Open `backend/.env` in VS Code and paste the following. Replace every placeholder with your actual values:

```env
# ─── Supabase Credentials ─────────────────────────────────────────────────────
# Get these from: Supabase Dashboard → Project Settings → API
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-service-role-key

# ─── OpenAI ───────────────────────────────────────────────────────────────────
# Get from: https://platform.openai.com/api-keys
OPENAI_API_KEY=sk-your-openai-api-key-here

# ─── ML Service ───────────────────────────────────────────────────────────────
# Local development: http://localhost:8000
# After deployment: your Render ML service URL
ML_SERVICE_URL=http://localhost:8000

# ─── Server ───────────────────────────────────────────────────────────────────
PORT=5000
NODE_ENV=development
```

### 7.4 Update package.json Scripts

Open `backend/package.json` in VS Code. Find the `"scripts"` section and replace it entirely:

```json
"scripts": {
  "start": "node src/app.js",
  "dev": "nodemon src/app.js"
},
```

### 7.5 Create the Supabase Admin Client

Create `backend/src/config/supabase.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');

// This client uses the SERVICE_ROLE key.
// It bypasses Row Level Security — only use this in the backend.
// NEVER expose SERVICE_ROLE key in frontend code.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

module.exports = { supabase };
```

### 7.6 Create the Main Server File

Create `backend/src/app.js`:

```javascript
const express        = require('express');
const cors           = require('cors');
require('dotenv').config();

// ── Import all route files ────────────────────────────────────────────────────
const authRoutes       = require('./routes/authRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const mealRoutes       = require('./routes/mealRoutes');
const swapRoutes       = require('./routes/swapRoutes');
const recipeRoutes     = require('./routes/recipeRoutes');
const chatbotRoutes    = require('./routes/chatbotRoutes');
const mlRoutes         = require('./routes/mlRoutes');
const adminRoutes      = require('./routes/adminRoutes');
const temporaryRoutes  = require('./routes/temporaryRoutes');

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL || 'https://your-app.vercel.app'
    : 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/meals',      mealRoutes);
app.use('/api/swap',       swapRoutes);
app.use('/api/recipes',    recipeRoutes);
app.use('/api/chatbot',    chatbotRoutes);
app.use('/api/ml',         mlRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/temporary',  temporaryRoutes);

// ── Health Check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'mealithic-backend',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV
  });
});

// ── 404 Handler ───────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ── Global Error Handler ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Mealithic backend running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

module.exports = app;
```

---

## Section 8 — Authentication Middleware

The backend does NOT implement signup or login. Supabase handles all of that on the frontend. The backend only needs to verify that incoming requests carry a valid Supabase JWT.

### 8.1 How Supabase Auth Works in This System

```
1. User signs up / logs in via the frontend using Supabase client
2. Supabase returns an access_token (a JWT)
3. Frontend stores the token and sends it in every API request:
      Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
4. Backend extracts the token and calls supabase.auth.getUser(token)
5. Supabase verifies the token and returns the user object
6. Backend sets req.user = user, where user.id is the UUID from auth.users
7. All subsequent database queries use user.id (which is a UUID, not an int)
```

### 8.2 Create Auth Middleware

Create `backend/src/middleware/authMiddleware.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');

// Use the ANON key here — we are only verifying the token,
// not performing privileged operations.
const supabaseVerify = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const protect = async (req, res, next) => {
  // 1. Extract the token from the Authorization header
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ error: 'Authorization header missing' });
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Authorization header must be: Bearer <token>' });
  }

  const token = parts[1];

  // 2. Verify the token with Supabase
  const { data: { user }, error } = await supabaseVerify.auth.getUser(token);

  if (error || !user) {
    return res.status(401).json({
      error: 'Invalid or expired token. Please log in again.',
      details: error?.message
    });
  }

  // 3. Attach user to request — use user.id for all database queries
  // user.id is a UUID like "550e8400-e29b-41d4-a716-446655440000"
  req.user = user;
  next();
};

module.exports = { protect };
```

---

## Section 9 — All Backend Route Files

Every route file imported in `app.js` must exist. Create each file below exactly as shown.

### 9.1 Auth Routes

Create `backend/src/routes/authRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');

// Signup and login are handled by Supabase on the frontend.
// This endpoint simply confirms the token is valid and returns user info.
router.get('/me', protect, (req, res) => {
  res.json({
    user_id: req.user.id,
    email:   req.user.email,
    created: req.user.created_at
  });
});

module.exports = router;
```

### 9.2 Onboarding Routes

Create `backend/src/routes/onboardingRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');

// ── Step 1: Save basic health profile ────────────────────────────────────────
router.post('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  const { full_name, age, gender, height_cm, weight_kg, activity_level, goal } = req.body;

  if (!age || !gender || !height_cm || !weight_kg || !activity_level || !goal) {
    return res.status(400).json({ error: 'All fields are required: age, gender, height_cm, weight_kg, activity_level, goal' });
  }

  // Calculate BMI
  const heightM = height_cm / 100;
  const bmi = parseFloat((weight_kg / (heightM * heightM)).toFixed(1));

  try {
    const { error } = await supabase
      .from('user_profiles')
      .upsert({
        id: userId,
        full_name,
        age: parseInt(age),
        gender,
        height_cm: parseFloat(height_cm),
        weight_kg: parseFloat(weight_kg),
        activity_level,
        goal,
        bmi,
        updated_at: new Date().toISOString()
      });

    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, message: 'Health profile saved', bmi });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Step 2: Save dietary preferences ─────────────────────────────────────────
router.post('/preferences', protect, async (req, res) => {
  const userId = req.user.id;
  const { diet_style, cuisine, meal_frequency, cooking_time } = req.body;

  try {
    const { error } = await supabase
      .from('user_profiles')
      .update({
        diet_style,
        cuisine,
        meal_frequency: parseInt(meal_frequency) || 3,
        cooking_time,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId);

    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, message: 'Preferences saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Step 3: Save medical conditions ──────────────────────────────────────────
// conditions = array of { condition_id: 1, severity: "moderate" }
router.post('/conditions', protect, async (req, res) => {
  const userId = req.user.id;
  const { conditions } = req.body;

  try {
    // Delete existing conditions for this user (full replacement)
    await supabase
      .from('user_conditions')
      .delete()
      .eq('user_id', userId);

    // Insert new conditions if any were selected
    if (conditions && conditions.length > 0) {
      const rows = conditions.map(c => ({
        user_id:      userId,
        condition_id: parseInt(c.condition_id),
        severity:     c.severity || 'moderate'
      }));

      const { error } = await supabase
        .from('user_conditions')
        .insert(rows);

      if (error) return res.status(500).json({ error: error.message });
    }

    res.json({ success: true, message: `${conditions?.length || 0} conditions saved` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Step 4: Mark onboarding complete ─────────────────────────────────────────
router.post('/complete', protect, async (req, res) => {
  const { error } = await supabase
    .from('user_profiles')
    .update({ onboarding_done: true, updated_at: new Date().toISOString() })
    .eq('id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Onboarding complete. Redirecting to meal generation.' });
});

// ── Get current profile ───────────────────────────────────────────────────────
router.get('/profile', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', req.user.id)
    .single();

  if (error) return res.status(404).json({ error: 'Profile not found' });
  res.json(data);
});

module.exports = router;
```

### 9.3 Meal Routes

Create `backend/src/routes/mealRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { generateMealPlan } = require('../services/mealGeneratorService');
const { supabase } = require('../config/supabase');

// ── Generate a new 7-day meal plan ────────────────────────────────────────────
router.post('/generate', protect, async (req, res) => {
  try {
    const result = await generateMealPlan(req.user.id);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Meal generation error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── Fetch the most recent meal plan ──────────────────────────────────────────
router.get('/weekly', protect, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('meal_plans')
      .select(`
        *,
        meal_plan_items (
          *,
          meals (*)
        )
      `)
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) return res.status(404).json({ error: 'No meal plan found. Generate one first.' });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Fetch all meal plans for a user (history) ─────────────────────────────────
router.get('/history', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_plans')
    .select('plan_id, start_date, end_date, calorie_target, created_at')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ── Record user meal feedback ─────────────────────────────────────────────────
router.post('/feedback', protect, async (req, res) => {
  const { meal_id, action } = req.body;

  if (!['liked','disliked','swapped'].includes(action)) {
    return res.status(400).json({ error: 'action must be: liked, disliked, or swapped' });
  }

  const { error } = await supabase
    .from('user_meal_feedback')
    .insert({ user_id: req.user.id, meal_id: parseInt(meal_id), action });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Feedback recorded' });
});

module.exports = router;
```

### 9.4 Swap Routes

Create `backend/src/routes/swapRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('../services/ruleEngineService');

// ── Get 3 alternative meals for a plan slot ───────────────────────────────────
router.post('/meal', protect, async (req, res) => {
  const { meal_type, plan_id, item_id } = req.body;

  try {
    // Load constraints to find compliant alternatives
    const constraints = await buildConstraints(req.user.id);

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('diet_style, cuisine')
      .eq('id', req.user.id)
      .single();

    // Load foods and filter
    const { data: foods } = await supabase
      .from('foods')
      .select('*')
      .limit(50);

    const filtered = (foods || []).filter(f => {
      const dietOK = profile?.diet_style === 'nonveg' || f.diet_style !== 'nonveg';
      const carbOK = !constraints.carbs_max_g   || f.carbs_g   <= constraints.carbs_max_g;
      const sodOK  = !constraints.sodium_max_mg || f.sodium_mg <= constraints.sodium_max_mg;
      return dietOK && carbOK && sodOK;
    });

    // Return 3 alternative suggestions
    const alternatives = filtered.slice(0, 3).map(f => ({
      food_id:   f.food_id,
      name:      f.name,
      category:  f.category,
      calories:  f.calories,
      protein_g: f.protein_g,
      carbs_g:   f.carbs_g,
      fat_g:     f.fat_g,
      fiber_g:   f.fiber_g
    }));

    res.json({ alternatives, constraint_summary: {
      calorie_target: constraints.target_calories,
      carbs_max_g:    constraints.carbs_max_g || 'no limit',
      sodium_max_mg:  constraints.sodium_max_mg || 'no limit'
    }});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Confirm a swap (replace item in meal plan) ────────────────────────────────
router.post('/confirm', protect, async (req, res) => {
  const { item_id, new_meal_id } = req.body;

  const { error } = await supabase
    .from('meal_plan_items')
    .update({ meal_id: parseInt(new_meal_id) })
    .eq('item_id', parseInt(item_id));

  if (error) return res.status(500).json({ error: error.message });

  // Record feedback
  await supabase.from('user_meal_feedback').insert({
    user_id: req.user.id,
    meal_id: parseInt(new_meal_id),
    action: 'swapped'
  });

  res.json({ success: true, message: 'Meal swapped successfully' });
});

module.exports = router;
```

### 9.5 Recipe Routes

Create `backend/src/routes/recipeRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { generateRecipe } = require('../services/recipeService');
const { supabase } = require('../config/supabase');

// ── Generate or retrieve cached AI recipe ─────────────────────────────────────
router.post('/generate', protect, async (req, res) => {
  const { meal_id } = req.body;

  if (!meal_id) return res.status(400).json({ error: 'meal_id is required' });

  try {
    const recipe = await generateRecipe(parseInt(meal_id), req.user.id);
    res.json(recipe);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Get all recipes for the user's current meal plan ──────────────────────────
router.get('/plan', protect, async (req, res) => {
  try {
    const { data: plan } = await supabase
      .from('meal_plans')
      .select('plan_id')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!plan) return res.status(404).json({ error: 'No meal plan found' });

    const { data: items } = await supabase
      .from('meal_plan_items')
      .select('meal_id, meals(name), meal_recipes(*)')
      .eq('plan_id', plan.plan_id);

    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

### 9.6 Chatbot Routes

Create `backend/src/routes/chatbotRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { chat } = require('../services/aiChatService');

// ── Ask the nutrition chatbot ─────────────────────────────────────────────────
router.post('/ask', protect, async (req, res) => {
  const { question } = req.body;

  if (!question || question.trim().length === 0) {
    return res.status(400).json({ error: 'question is required' });
  }
  if (question.length > 500) {
    return res.status(400).json({ error: 'question must be under 500 characters' });
  }

  try {
    const result = await chat(req.user.id, question.trim());
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

### 9.7 ML Routes

Create `backend/src/routes/mlRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const axios      = require('axios');

const ML_URL = () => process.env.ML_SERVICE_URL || 'http://localhost:8000';

// ── Proxy a prediction request to the ML service ──────────────────────────────
router.post('/predict', protect, async (req, res) => {
  try {
    const { data } = await axios.post(`${ML_URL()}/predict-meal-score`, req.body, {
      timeout: 5000
    });
    res.json(data);
  } catch {
    // Fallback: return neutral score rather than failing
    res.json({ preference_score: 0.5, source: 'fallback' });
  }
});

// ── Check ML service health ───────────────────────────────────────────────────
router.get('/health', async (req, res) => {
  try {
    const { data } = await axios.get(`${ML_URL()}/health`, { timeout: 5000 });
    res.json(data);
  } catch {
    res.json({ status: 'unavailable', model_loaded: false });
  }
});

module.exports = router;
```

### 9.8 Admin Routes

Create `backend/src/routes/adminRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');

// ── FOODS ─────────────────────────────────────────────────────────────────────

router.get('/foods', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('foods')
    .select('*')
    .order('food_id');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/foods', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('foods')
    .insert(req.body)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

router.put('/foods/:id', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('foods')
    .update(req.body)
    .eq('food_id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/foods/:id', protect, async (req, res) => {
  const { error } = await supabase
    .from('foods')
    .delete()
    .eq('food_id', req.params.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Food deleted' });
});

// ── CONDITION RULES ───────────────────────────────────────────────────────────

router.get('/condition-rules', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .select('*, conditions(name, category)')
    .order('condition_id');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.put('/condition-rule/:id', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('condition_rules')
    .update({ rules_json: req.body.rules_json })
    .eq('rule_id', req.params.id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ── MEAL TEMPLATES ────────────────────────────────────────────────────────────

router.get('/meal-templates', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_templates')
    .select('*')
    .order('template_id');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/meal-templates', protect, async (req, res) => {
  const { data, error } = await supabase
    .from('meal_templates')
    .insert(req.body)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// ── ANALYTICS ─────────────────────────────────────────────────────────────────

router.get('/stats', protect, async (req, res) => {
  const [
    { count: totalUsers },
    { count: totalPlans },
    { count: totalFoods }
  ] = await Promise.all([
    supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
    supabase.from('meal_plans').select('*', { count: 'exact', head: true }),
    supabase.from('foods').select('*', { count: 'exact', head: true })
  ]);

  res.json({
    total_users:      totalUsers  || 0,
    total_meal_plans: totalPlans  || 0,
    total_foods:      totalFoods  || 0
  });
});

module.exports = router;
```

### 9.9 Temporary Condition Routes

Create `backend/src/routes/temporaryRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabase } = require('../config/supabase');

// ── Activate a recovery diet mode ─────────────────────────────────────────────
// Example: user has diarrhea → activate diarrhea recovery diet for 3 days
router.post('/activate', protect, async (req, res) => {
  const { condition_id, duration_days } = req.body;

  if (!condition_id) {
    return res.status(400).json({ error: 'condition_id is required' });
  }

  // Look up default duration if not provided
  let days = parseInt(duration_days);
  if (!days) {
    const { data: tempCondition } = await supabase
      .from('temporary_conditions')
      .select('duration_days')
      .eq('condition_id', parseInt(condition_id))
      .single();
    days = tempCondition?.duration_days || 3;
  }

  const activatedAt = new Date();
  const expiresAt   = new Date(activatedAt.getTime() + days * 24 * 60 * 60 * 1000);

  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .insert({
      user_id:      req.user.id,
      condition_id: parseInt(condition_id),
      activated_at: activatedAt.toISOString(),
      expires_at:   expiresAt.toISOString()
    })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });

  res.json({
    success:    true,
    message:    `Recovery mode activated for ${days} days`,
    expires_at: expiresAt.toISOString(),
    data
  });
});

// ── Get all currently active temporary conditions ─────────────────────────────
router.get('/active', protect, async (req, res) => {
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('user_temporary_conditions')
    .select(`
      *,
      conditions (name, category, description)
    `)
    .eq('user_id', req.user.id)
    .gt('expires_at', now)
    .order('expires_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// ── Deactivate a temporary condition early ────────────────────────────────────
router.delete('/deactivate/:id', protect, async (req, res) => {
  const { error } = await supabase
    .from('user_temporary_conditions')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Recovery mode deactivated' });
});

// ── Get all available temporary conditions ────────────────────────────────────
router.get('/list', async (req, res) => {
  const { data, error } = await supabase
    .from('conditions')
    .select('condition_id, name, description, temporary_conditions(duration_days)')
    .eq('condition_type', 'temporary');

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
```

---

## Section 10 — Rule Engine Service

The rule engine is the core medical logic of Mealithic. It converts a user's conditions into a single merged nutrition constraints object.

### 10.1 How It Works

```
1. Load user profile → calculate BMR using Mifflin-St Jeor formula
2. Apply activity multiplier → calculate maintenance calories
3. Apply goal adjustment → weight_loss = 75%, muscle_gain = 110%
4. Load all permanent user conditions from user_conditions table
5. For each condition, fetch rules_json for the matching severity
6. Merge all rules using STRICTEST-RULE-WINS:
      For all _max constraints: take the SMALLEST value (most restrictive)
      For all _min constraints: take the LARGEST value (most demanding)
      For boolean flags: use OR logic (if any condition requires it, it's required)
7. Apply temporary condition overrides on top (they win over permanent rules)
8. Cache the result in user_nutrition_constraints table
9. Return the constraints object
```

**Example:** User has Diabetes (moderate) + Hypertension (moderate)
- Diabetes: `carbs_max_g: 180, sugar_max_g: 35, fiber_min_g: 30`
- Hypertension: `sodium_max_mg: 1500, fat_max_g: 65, fiber_min_g: 30`
- Merged: `carbs_max_g: 180, sugar_max_g: 35, sodium_max_mg: 1500, fat_max_g: 65, fiber_min_g: 30`

### 10.2 Metabolic Calculations

The Mifflin-St Jeor formula:
- **Men:** BMR = (10 × weight_kg) + (6.25 × height_cm) − (5 × age) + 5
- **Women:** BMR = (10 × weight_kg) + (6.25 × height_cm) − (5 × age) − 161

Activity multipliers:
| Level | Multiplier | Description |
|---|---|---|
| sedentary | 1.2 | Desk job, no exercise |
| light | 1.375 | Light exercise 1–3 days/week |
| moderate | 1.55 | Moderate exercise 3–5 days/week |
| active | 1.725 | Heavy exercise 6–7 days/week |

Goal adjustments:
| Goal | Multiplier |
|---|---|
| weight_loss | × 0.75 (25% deficit) |
| muscle_gain | × 1.10 (10% surplus) |
| maintain | × 1.00 |

### 10.3 Create ruleEngineService.js

Create `backend/src/services/ruleEngineService.js`:

```javascript
const { supabase } = require('../config/supabase');

// ─────────────────────────────────────────────────────────────────────────────
// METABOLIC CALCULATOR
// ─────────────────────────────────────────────────────────────────────────────

function calculateBMR(weight_kg, height_cm, age, gender) {
  // Mifflin-St Jeor formula
  const base = (10 * weight_kg) + (6.25 * height_cm) - (5 * age);
  return gender === 'male' ? base + 5 : base - 161;
}

function calculateCalorieTarget(bmr, activity_level, goal) {
  const activityFactors = {
    sedentary: 1.2,
    light:     1.375,
    moderate:  1.55,
    active:    1.725
  };

  const factor      = activityFactors[activity_level] || 1.375;
  const maintenance = bmr * factor;

  if (goal === 'weight_loss') return Math.round(maintenance * 0.75);
  if (goal === 'muscle_gain') return Math.round(maintenance * 1.10);
  return Math.round(maintenance); // maintain
}

// ─────────────────────────────────────────────────────────────────────────────
// RULE MERGER (strictest-rule-wins logic)
// ─────────────────────────────────────────────────────────────────────────────

function mergeRules(rulesArray) {
  if (!rulesArray || rulesArray.length === 0) return {};

  const merged = {};

  for (const ruleSet of rulesArray) {
    if (!ruleSet || typeof ruleSet !== 'object') continue;

    for (const [key, value] of Object.entries(ruleSet)) {
      if (!(key in merged)) {
        // First time seeing this constraint — just set it
        merged[key] = value;
      } else {
        if (key.endsWith('_max') || key.includes('_max_')) {
          // For maximums: take the SMALLER value (more restrictive)
          merged[key] = Math.min(merged[key], value);
        } else if (key.endsWith('_min') || key.includes('_min_')) {
          // For minimums: take the LARGER value (more demanding)
          merged[key] = Math.max(merged[key], value);
        } else if (typeof value === 'boolean') {
          // For flags: OR logic — if any condition sets it true, it's true
          merged[key] = merged[key] || value;
        } else if (key === 'calorie_deficit_pct') {
          // Take the higher deficit
          merged[key] = Math.max(merged[key], value);
        }
        // For other types: first value wins (e.g., string flags like 'low_fodmap')
      }
    }
  }

  return merged;
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN RULE ENGINE FUNCTION
// ─────────────────────────────────────────────────────────────────────────────

async function buildConstraints(userId) {
  // 1. Load user profile
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (profileError || !profile) {
    throw new Error('User profile not found. Please complete onboarding first.');
  }

  // 2. Calculate BMR and calorie target
  const bmr            = calculateBMR(profile.weight_kg, profile.height_cm, profile.age, profile.gender);
  const calorie_target = calculateCalorieTarget(bmr, profile.activity_level, profile.goal);

  // 3. Load all permanent conditions for this user
  const { data: userConditions, error: condError } = await supabase
    .from('user_conditions')
    .select(`
      severity,
      conditions (
        condition_id,
        name,
        condition_type,
        condition_rules (rule_id, severity, rules_json)
      )
    `)
    .eq('user_id', userId);

  if (condError) throw new Error(`Failed to load conditions: ${condError.message}`);

  // 4. Extract and merge permanent condition rules
  const permanentRulesArray = [];

  for (const uc of (userConditions || [])) {
    const allRules = uc.conditions?.condition_rules || [];

    // Find rule matching user's severity, or fall back to first available
    const matchingRule = allRules.find(r => r.severity === uc.severity)
                      || allRules.find(r => r.severity === 'moderate')
                      || allRules[0];

    if (matchingRule?.rules_json) {
      permanentRulesArray.push(matchingRule.rules_json);
    }
  }

  let mergedConstraints = mergeRules(permanentRulesArray);

  // 5. Apply active temporary condition rules (these override permanent rules)
  const now = new Date().toISOString();

  const { data: activeTempConditions } = await supabase
    .from('user_temporary_conditions')
    .select(`
      *,
      temporary_conditions (rules_json, preferred_foods, avoid_foods)
    `)
    .eq('user_id', userId)
    .gt('expires_at', now);

  if (activeTempConditions && activeTempConditions.length > 0) {
    const tempRulesArray = activeTempConditions
      .filter(tc => tc.temporary_conditions?.rules_json)
      .map(tc => tc.temporary_conditions.rules_json);

    const mergedTempRules = mergeRules(tempRulesArray);

    // Temporary rules OVERRIDE permanent rules (spread overwrites)
    mergedConstraints = { ...mergedConstraints, ...mergedTempRules };

    console.log(`Applied ${activeTempConditions.length} temporary condition overrides`);
  }

  // 6. Apply goal-based adjustments
  if (profile.goal === 'weight_loss') {
    mergedConstraints.calorie_deficit_pct = Math.max(
      mergedConstraints.calorie_deficit_pct || 0,
      20
    );
  }
  if (profile.goal === 'muscle_gain') {
    if (!mergedConstraints.protein_min_g) {
      mergedConstraints.protein_min_g = 120;
    }
  }

  // 7. Build final constraints object
  const finalConstraints = {
    target_calories: calorie_target,
    bmr:             Math.round(bmr),
    bmi:             profile.bmi,
    goal:            profile.goal,
    diet_style:      profile.diet_style,
    ...mergedConstraints
  };

  // 8. Cache in database (upsert — create or replace)
  await supabase
    .from('user_nutrition_constraints')
    .upsert({
      user_id:          userId,
      constraints_json: finalConstraints,
      updated_at:       new Date().toISOString()
    });

  console.log(`Built constraints for ${userId}:`, finalConstraints);
  return finalConstraints;
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────

module.exports = {
  buildConstraints,
  calculateBMR,
  calculateCalorieTarget,
  mergeRules
};
```

---

## Section 11 — Meal Generator Service

The meal generator takes the constraints from the rule engine and builds a complete 7-day meal plan.

### 11.1 How It Works

```
For each of 7 days:
  For each meal type (breakfast, lunch, dinner, [snacks]):
    1. Load all foods from Supabase
    2. Filter by diet style (vegan/vegetarian/nonveg)
    3. Filter by nutritional constraints (carbs, sodium, fat, etc.)
    4. Pick 3 random candidates from the filtered pool
    5. Score each candidate:
         ML score:        0.6 weight (predicted preference)
         Nutrition score: 0.3 weight (how well it fits constraints)
         Cuisine score:   0.1 weight (preferred cuisine match)
    6. Pick the highest-scoring candidate
    7. Save it as a meal and add to the plan
```

### 11.2 Create mealGeneratorService.js

Create `backend/src/services/mealGeneratorService.js`:

```javascript
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('./ruleEngineService');
const axios = require('axios');

const ML_URL = () => process.env.ML_SERVICE_URL || 'http://localhost:8000';

// ─────────────────────────────────────────────────────────────────────────────
// ML SCORING
// Returns a preference score between 0.0 and 1.0
// Falls back to 0.5 if the ML service is unavailable
// ─────────────────────────────────────────────────────────────────────────────

async function scoreMealWithML(meal, userProfile) {
  try {
    const { data } = await axios.post(
      `${ML_URL()}/predict-meal-score`,
      {
        user_features: {
          goal:       userProfile.goal       || 'maintain',
          diet_style: userProfile.diet_style || 'vegetarian'
        },
        meal_features: {
          protein:   meal.total_protein  || 0,
          carbs:     meal.total_carbs    || 0,
          fat:       meal.total_fat      || 0,
          fiber:     meal.total_fiber    || 0,
          calories:  meal.total_calories || 0,
          meal_type: meal.meal_type      || 'lunch',
          cuisine:   meal.cuisine        || 'global'
        }
      },
      { timeout: 3000 }
    );

    return data.preference_score || 0.5;
  } catch {
    // ML service is down — use neutral fallback score
    return 0.5;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// NUTRITION COMPLIANCE SCORE
// Returns 0.0 to 1.0 — higher means better compliance with constraints
// ─────────────────────────────────────────────────────────────────────────────

function calculateNutritionScore(meal, constraints) {
  let score    = 1.0;
  let penalty  = 0;
  let checks   = 0;

  const check = (condition, weight) => {
    checks++;
    if (condition) penalty += weight;
  };

  check(constraints.carbs_max_g   && meal.total_carbs   > constraints.carbs_max_g,   0.30);
  check(constraints.sugar_max_g   && meal.total_sugar   > constraints.sugar_max_g,   0.20);
  check(constraints.sodium_max_mg && meal.total_sodium  > constraints.sodium_max_mg, 0.20);
  check(constraints.fat_max_g     && meal.total_fat     > constraints.fat_max_g,     0.15);
  check(constraints.fiber_min_g   && meal.total_fiber   < constraints.fiber_min_g,   0.10);
  check(constraints.protein_max_g && meal.total_protein > constraints.protein_max_g, 0.05);

  return Math.max(0, 1 - penalty);
}

// ─────────────────────────────────────────────────────────────────────────────
// FOOD HARD FILTER
// Returns false if the food definitively violates a constraint
// ─────────────────────────────────────────────────────────────────────────────

function foodPassesConstraints(food, constraints) {
  // Hard limits: if the food's per-serving amount already exceeds the daily max,
  // it's unlikely to fit in any meal
  if (constraints.carbs_max_g   && food.carbs_g   > constraints.carbs_max_g   * 0.5) return false;
  if (constraints.sugar_max_g   && food.sugar_g   > constraints.sugar_max_g   * 0.5) return false;
  if (constraints.sodium_max_mg && food.sodium_mg > constraints.sodium_max_mg * 0.4) return false;
  if (constraints.fat_max_g     && food.fat_g     > constraints.fat_max_g     * 0.4) return false;
  if (constraints.protein_max_g && food.protein_g > constraints.protein_max_g * 0.5) return false;

  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN MEAL PLAN GENERATOR
// ─────────────────────────────────────────────────────────────────────────────

async function generateMealPlan(userId) {
  console.log(`\nGenerating meal plan for user ${userId}...`);

  // 1. Build nutrition constraints
  const constraints = await buildConstraints(userId);
  console.log('Constraints built:', constraints);

  // 2. Load user profile for preferences
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  const dietStyle    = profile?.diet_style    || 'vegetarian';
  const cuisine      = profile?.cuisine       || 'indian';
  const mealFreq     = profile?.meal_frequency || 3;
  const goal         = profile?.goal          || 'maintain';

  // Determine meal types based on frequency preference
  const mealTypes = mealFreq >= 5
    ? ['breakfast', 'morning_snack', 'lunch', 'evening_snack', 'dinner']
    : mealFreq === 4
    ? ['breakfast', 'lunch', 'evening_snack', 'dinner']
    : ['breakfast', 'lunch', 'dinner'];

  // 3. Load and filter the food database
  const { data: allFoods, error: foodError } = await supabase
    .from('foods')
    .select('*');

  if (foodError) throw new Error(`Failed to load foods: ${foodError.message}`);

  const filteredFoods = (allFoods || []).filter(food => {
    // Diet style filter
    if (dietStyle === 'vegan'       && food.diet_style !== 'vegan') return false;
    if (dietStyle === 'vegetarian'  && food.diet_style === 'nonveg') return false;
    // (if dietStyle === 'nonveg', all foods are allowed)

    // Constraint filter
    return foodPassesConstraints(food, constraints);
  });

  console.log(`Filtered foods: ${filteredFoods.length} / ${allFoods.length} pass constraints`);

  if (filteredFoods.length === 0) {
    throw new Error('No foods match the user\'s dietary constraints. Please review the rule configuration.');
  }

  // 4. Create the meal plan record
  const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: plan, error: planError } = await supabase
    .from('meal_plans')
    .insert({
      user_id:        userId,
      end_date:       endDate,
      calorie_target: constraints.target_calories
    })
    .select()
    .single();

  if (planError) throw new Error(`Failed to create meal plan: ${planError.message}`);

  // 5. Generate meals for each day and slot
  const planItems      = [];
  const caloriesPerMeal = Math.round(constraints.target_calories / mealTypes.length);

  for (let day = 1; day <= 7; day++) {
    for (const mealType of mealTypes) {

      // Prefer foods that match the meal category, fall back to all foods
      const categoryMap = {
        breakfast:       ['carbs', 'veg_protein', 'fruit'],
        morning_snack:   ['snack', 'fruit'],
        lunch:           ['carbs', 'veg_protein', 'nonveg_protein', 'vegetable'],
        evening_snack:   ['snack', 'fruit'],
        dinner:          ['carbs', 'veg_protein', 'nonveg_protein', 'vegetable']
      };

      const preferredCategories = categoryMap[mealType] || [];
      let candidates = filteredFoods.filter(f => preferredCategories.includes(f.category));
      if (candidates.length < 3) candidates = filteredFoods;

      // Shuffle and take up to 5 candidates for scoring
      const shuffled = [...candidates].sort(() => Math.random() - 0.5).slice(0, 5);
      const scoredCandidates = [];

      for (const food of shuffled) {
        const mealCandidate = {
          name:           food.name,
          meal_type:      mealType,
          total_calories: caloriesPerMeal,
          total_protein:  food.protein_g,
          total_carbs:    food.carbs_g,
          total_fat:      food.fat_g,
          total_fiber:    food.fiber_g,
          total_sugar:    food.sugar_g,
          total_sodium:   food.sodium_mg,
          cuisine:        food.cuisine,
          diet_style:     food.diet_style,
          food_ids:       String(food.food_id)
        };

        // Score this candidate
        const mlScore        = await scoreMealWithML(mealCandidate, { goal, diet_style: dietStyle });
        const nutritionScore = calculateNutritionScore(mealCandidate, constraints);
        const cuisineScore   = food.cuisine === cuisine ? 1.0 : 0.5;

        // Weighted final score
        mealCandidate.final_score = (0.6 * mlScore) + (0.3 * nutritionScore) + (0.1 * cuisineScore);
        scoredCandidates.push(mealCandidate);
      }

      // Pick the best candidate
      const best = scoredCandidates.reduce((a, b) =>
        a.final_score > b.final_score ? a : b
      );

      // Remove scoring field before inserting to DB
      const { final_score, ...mealData } = best;

      // Save the meal
      const { data: meal, error: mealError } = await supabase
        .from('meals')
        .insert(mealData)
        .select()
        .single();

      if (mealError) {
        console.error(`Failed to insert meal for day ${day} ${mealType}:`, mealError);
        continue;
      }

      planItems.push({
        plan_id:    plan.plan_id,
        meal_id:    meal.meal_id,
        day_number: day,
        meal_type:  mealType
      });
    }
  }

  // 6. Save all plan items in a single batch insert
  if (planItems.length > 0) {
    const { error: itemsError } = await supabase
      .from('meal_plan_items')
      .insert(planItems);

    if (itemsError) {
      console.error('Failed to insert meal plan items:', itemsError);
    }
  }

  console.log(`\n✅ Meal plan generated: ${planItems.length} meals over 7 days`);
  console.log(`   Calorie target: ${constraints.target_calories} kcal/day`);
  console.log(`   Plan ID: ${plan.plan_id}\n`);

  return {
    plan_id:        plan.plan_id,
    target_calories: constraints.target_calories,
    meals_generated: planItems.length,
    days:            7,
    meal_types:      mealTypes
  };
}

module.exports = { generateMealPlan, scoreMealWithML, calculateNutritionScore };
```

---

## Section 12 — AI Recipe and Chatbot Services

### 12.1 Install OpenAI Package

```bash
cd backend
npm install openai
cd ..
```

### 12.2 Create Recipe Service

Create `backend/src/services/recipeService.js`:

```javascript
const { OpenAI }   = require('openai');
const { supabase } = require('../config/supabase');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function generateRecipe(mealId, userId) {
  // 1. Check cache — if recipe already exists, return it without calling OpenAI
  const { data: existingRecipe } = await supabase
    .from('meal_recipes')
    .select('*')
    .eq('meal_id', mealId)
    .single();

  if (existingRecipe) {
    console.log(`Recipe cache hit for meal_id ${mealId}`);
    return existingRecipe;
  }

  // 2. Load meal details
  const { data: meal, error: mealError } = await supabase
    .from('meals')
    .select('*')
    .eq('meal_id', mealId)
    .single();

  if (mealError || !meal) throw new Error(`Meal not found: meal_id ${mealId}`);

  // 3. Load user constraints for context
  const { data: constraintsRecord } = await supabase
    .from('user_nutrition_constraints')
    .select('constraints_json')
    .eq('user_id', userId)
    .single();

  const constraints     = constraintsRecord?.constraints_json || {};
  const constraintNotes = [];
  if (constraints.carbs_max_g)   constraintNotes.push(`max ${constraints.carbs_max_g}g carbs`);
  if (constraints.sodium_max_mg) constraintNotes.push(`max ${constraints.sodium_max_mg}mg sodium`);
  if (constraints.sugar_max_g)   constraintNotes.push(`max ${constraints.sugar_max_g}g sugar`);
  if (constraints.fiber_min_g)   constraintNotes.push(`at least ${constraints.fiber_min_g}g fiber`);

  // 4. Build the OpenAI prompt
  const prompt = `
You are a medical nutrition expert creating a healthy recipe for a patient.

Recipe details:
- Meal name: ${meal.name}
- Cuisine: ${meal.cuisine}
- Diet style: ${meal.diet_style}
- Meal type: ${meal.meal_type}
- Target calories: ${meal.total_calories} kcal
- Target protein: ${meal.total_protein}g
- Target carbs: ${meal.total_carbs}g
- Target fat: ${meal.total_fat}g

Medical nutrition constraints for this patient:
${constraintNotes.length > 0 ? constraintNotes.join(', ') : 'No specific restrictions'}

Create a detailed recipe that meets these requirements.

Respond ONLY with a valid JSON object in this exact format:
{
  "ingredients": "Complete ingredient list with quantities",
  "steps": "Step 1: ...\nStep 2: ...\nStep 3: ...",
  "health_explanation": "Why this meal is beneficial for the patient's health conditions"
}

Do not include any text before or after the JSON object.
`.trim();

  // 5. Call OpenAI
  let parsed;
  try {
    const response = await openai.chat.completions.create({
      model:       'gpt-3.5-turbo',
      messages:    [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens:  600
    });

    const content = response.choices[0].message.content.trim();
    // Strip markdown fences if OpenAI wraps response in ```json
    const cleaned = content.replace(/^```json\n?/, '').replace(/\n?```$/, '');
    parsed = JSON.parse(cleaned);
  } catch (err) {
    console.warn(`OpenAI recipe generation failed for meal ${mealId}:`, err.message);
    // Graceful fallback
    parsed = {
      ingredients:        `${meal.name} - fresh ingredients as required`,
      steps:              `Step 1: Prepare all ingredients.\nStep 2: Cook using minimal oil.\nStep 3: Season to taste and serve.`,
      health_explanation: `This ${meal.diet_style} meal provides ${meal.total_protein}g protein, ${meal.total_carbs}g carbohydrates, and ${meal.total_fat}g fat. It is designed to support your health goals and medical requirements.`
    };
  }

  // 6. Save to cache and return
  const { data: savedRecipe, error: saveError } = await supabase
    .from('meal_recipes')
    .insert({
      meal_id:            mealId,
      ingredients:        parsed.ingredients,
      steps:              parsed.steps,
      health_explanation: parsed.health_explanation,
      generated_by_ai:    true
    })
    .select()
    .single();

  if (saveError) throw new Error(`Failed to save recipe: ${saveError.message}`);

  return savedRecipe;
}

module.exports = { generateRecipe };
```

### 12.3 Create Chatbot Service

Create `backend/src/services/aiChatService.js`:

```javascript
const { OpenAI }   = require('openai');
const { supabase } = require('../config/supabase');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function chat(userId, question) {
  // 1. Load user context
  const [
    { data: profile },
    { data: conditions },
    { data: constraintsRecord }
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).single(),
    supabase.from('user_conditions').select('*, conditions(name)').eq('user_id', userId),
    supabase.from('user_nutrition_constraints').select('constraints_json').eq('user_id', userId).single()
  ]);

  const conditionNames = (conditions || [])
    .map(uc => uc.conditions?.name)
    .filter(Boolean)
    .join(', ') || 'none reported';

  const constraints    = constraintsRecord?.constraints_json || {};
  const calorieTarget  = constraints.target_calories || 2000;

  // 2. Build detailed system prompt with user context
  const systemPrompt = `
You are Mealithic's personalized AI nutrition assistant.

You know this specific user's health profile:
- Name: ${profile?.full_name || 'User'}
- Age: ${profile?.age || 'unknown'}, Gender: ${profile?.gender || 'unknown'}
- Height: ${profile?.height_cm || 'unknown'} cm, Weight: ${profile?.weight_kg || 'unknown'} kg
- BMI: ${profile?.bmi || 'unknown'}
- Goal: ${profile?.goal || 'maintain weight'}
- Activity level: ${profile?.activity_level || 'moderate'}
- Daily calorie target: ${calorieTarget} kcal
- Diet style: ${profile?.diet_style || 'no specific restriction'}
- Preferred cuisine: ${profile?.cuisine || 'Indian'}

Medical conditions: ${conditionNames}

Active nutrition constraints:
${constraints.carbs_max_g   ? `- Maximum carbohydrates: ${constraints.carbs_max_g}g/day` : ''}
${constraints.sugar_max_g   ? `- Maximum sugar: ${constraints.sugar_max_g}g/day` : ''}
${constraints.sodium_max_mg ? `- Maximum sodium: ${constraints.sodium_max_mg}mg/day` : ''}
${constraints.fat_max_g     ? `- Maximum fat: ${constraints.fat_max_g}g/day` : ''}
${constraints.fiber_min_g   ? `- Minimum fiber: ${constraints.fiber_min_g}g/day` : ''}
${constraints.protein_min_g ? `- Minimum protein: ${constraints.protein_min_g}g/day` : ''}

Guidelines for your responses:
- Always personalize advice to this specific user's conditions and constraints
- Be specific, practical, and evidence-based
- Keep responses concise (under 200 words)
- If suggesting foods, ensure they comply with the user's diet style and restrictions
- Always mention if advice could be affected by their medical conditions
- Never diagnose or prescribe — you are a nutrition guide, not a doctor
`.trim();

  // 3. Call OpenAI
  try {
    const response = await openai.chat.completions.create({
      model:       'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: question }
      ],
      max_tokens:  250,
      temperature: 0.7
    });

    return {
      answer:  response.choices[0].message.content,
      context: { conditions: conditionNames, calorie_target: calorieTarget }
    };
  } catch (err) {
    console.error('OpenAI chatbot error:', err.message);
    return {
      answer: `I'm unable to process your question right now. Please try again later. In the meantime, based on your profile (${conditionNames}), remember to follow your prescribed dietary guidelines.`,
      context: { error: true }
    };
  }
}

module.exports = { chat };
```

---

## Section 13 — ML Microservice (Python FastAPI)

### 13.1 Set Up Python Virtual Environment

```bash
cd ml-service

# Create a virtual environment
# This isolates Python packages for this project
python -m venv venv

# Activate on Mac/Linux:
source venv/bin/activate

# Activate on Windows (Command Prompt):
venv\Scripts\activate

# Activate on Windows (PowerShell):
.\venv\Scripts\Activate.ps1

# Your terminal prompt should now show (venv) at the start
```

### 13.2 Install Dependencies

```bash
# Make sure you are inside the virtual environment (venv)
pip install fastapi uvicorn pandas scikit-learn joblib numpy

cd ..
```

### 13.3 Create requirements.txt

Create `ml-service/requirements.txt`:

```
fastapi==0.104.0
uvicorn==0.24.0
pandas==2.1.0
scikit-learn==1.3.0
joblib==1.3.0
numpy==1.24.0
```

### 13.4 Create Folder Structure

```bash
cd ml-service
mkdir app models training data
```

### 13.5 Create the Training Script

Create `ml-service/training/train_model.py`:

```python
"""
Mealithic ML Model Training Script

This script trains a RandomForest classifier to predict meal preference.
Input features: meal nutrition (protein, carbs, fat, fiber, calories),
                meal type, cuisine, user goal
Output: binary preference label (1 = liked, 0 = not preferred)

In production, training data comes from the user_meal_feedback table.
For initial deployment, we generate synthetic training data based on
known nutritional preferences.
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, classification_report
import joblib
import os


def generate_synthetic_data(n: int = 2000) -> pd.DataFrame:
    """
    Generates synthetic training data.

    Rules encoded in synthetic data:
    - High protein (>15g) + moderate calories (<450) + high fiber (>3g) = preferred
    - Very high sodium (>600mg) = less preferred
    - Meals matching user's goal are preferred:
        weight_loss + low calorie = preferred
        muscle_gain + high protein = preferred
    - 10% noise to prevent overfitting
    """
    np.random.seed(42)
    data = []

    for _ in range(n):
        protein   = np.random.uniform(2, 45)
        carbs     = np.random.uniform(5, 90)
        fat       = np.random.uniform(1, 35)
        fiber     = np.random.uniform(0, 18)
        calories  = np.random.randint(100, 700)
        sodium    = np.random.uniform(0, 800)
        meal_type = np.random.choice(['breakfast', 'lunch', 'dinner', 'snack'])
        cuisine   = np.random.choice(['indian', 'global'])
        goal      = np.random.choice(['weight_loss', 'muscle_gain', 'maintain'])

        # Base preference rule
        nutritious     = protein > 15 and calories < 450 and fiber > 3
        low_sodium     = sodium < 400
        goal_match     = (
            (goal == 'weight_loss'  and calories < 400) or
            (goal == 'muscle_gain'  and protein  > 20) or
            (goal == 'maintain'     and 300 < calories < 550)
        )

        # Compute label
        prefer = 1 if (nutritious and low_sodium and goal_match) else 0

        # Add noise
        if np.random.random() < 0.10:
            prefer = 1 - prefer

        data.append({
            'protein':   protein,
            'carbs':     carbs,
            'fat':       fat,
            'fiber':     fiber,
            'calories':  calories,
            'sodium':    sodium,
            'meal_type': meal_type,
            'cuisine':   cuisine,
            'goal':      goal,
            'label':     prefer
        })

    return pd.DataFrame(data)


def train():
    print("Generating synthetic training data...")
    df = generate_synthetic_data(n=2000)
    print(f"Dataset: {len(df)} rows, {df['label'].sum()} positive labels ({df['label'].mean():.1%} positive rate)")

    # Encode categorical features
    le_meal    = LabelEncoder().fit(['breakfast', 'lunch', 'dinner', 'snack'])
    le_cuisine = LabelEncoder().fit(['indian', 'global'])
    le_goal    = LabelEncoder().fit(['weight_loss', 'muscle_gain', 'maintain'])

    df['meal_type_enc'] = le_meal.transform(df['meal_type'])
    df['cuisine_enc']   = le_cuisine.transform(df['cuisine'])
    df['goal_enc']      = le_goal.transform(df['goal'])

    features = ['protein', 'carbs', 'fat', 'fiber', 'calories', 'sodium',
                'meal_type_enc', 'cuisine_enc', 'goal_enc']

    X = df[features]
    y = df['label']

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    print("\nTraining RandomForest classifier...")
    model = RandomForestClassifier(
        n_estimators=150,
        max_depth=8,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train, y_train)

    # Evaluate
    y_pred = model.predict(X_test)
    print(f"\nModel Accuracy: {accuracy_score(y_test, y_pred):.3f}")
    print("\nClassification Report:")
    print(classification_report(y_test, y_pred, target_names=['Not Preferred', 'Preferred']))

    # Feature importance
    importances = sorted(zip(features, model.feature_importances_), key=lambda x: -x[1])
    print("\nFeature Importances:")
    for feat, imp in importances:
        print(f"  {feat:<20} {imp:.3f}")

    # Save model and encoders
    models_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
    os.makedirs(models_dir, exist_ok=True)

    model_path   = os.path.join(models_dir, 'meal_recommendation.pkl')
    encoder_path = os.path.join(models_dir, 'label_encoders.pkl')

    joblib.dump(model, model_path)
    joblib.dump({
        'meal_type': le_meal,
        'cuisine':   le_cuisine,
        'goal':      le_goal
    }, encoder_path)

    print(f"\n✅ Model saved to: {model_path}")
    print(f"✅ Encoders saved to: {encoder_path}")


if __name__ == '__main__':
    train()
```

**Run the training:**
```bash
cd ml-service/training
python train_model.py

# Expected output:
# Dataset: 2000 rows, XXX positive labels
# Training RandomForest classifier...
# Model Accuracy: 0.820
# ✅ Model saved to: ../models/meal_recommendation.pkl
```

### 13.6 Create the FastAPI Prediction Service

Create `ml-service/app/main.py`:

```python
"""
Mealithic ML Microservice

Provides a meal preference scoring endpoint used by the
Node.js backend during meal plan generation.

Endpoints:
  GET  /health               - Service health check
  POST /predict-meal-score   - Predict preference score for a meal
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
import joblib
import numpy as np
import os

app = FastAPI(
    title="Mealithic ML Service",
    description="Meal preference prediction API",
    version="1.0.0"
)

# ── Load model on startup ─────────────────────────────────────────────────────
BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH   = os.path.join(BASE_DIR, '..', 'models', 'meal_recommendation.pkl')
ENCODER_PATH = os.path.join(BASE_DIR, '..', 'models', 'label_encoders.pkl')

model    = None
encoders = None

try:
    model    = joblib.load(MODEL_PATH)
    encoders = joblib.load(ENCODER_PATH)
    print(f"✅ ML model loaded from {MODEL_PATH}")
except FileNotFoundError:
    print(f"⚠️  Model not found at {MODEL_PATH}")
    print("   Run: cd ml-service/training && python train_model.py")
except Exception as e:
    print(f"⚠️  Failed to load model: {e}")

# ── Request/Response Models ───────────────────────────────────────────────────

class UserFeatures(BaseModel):
    goal:       str = Field(default='maintain', description="User's goal: weight_loss | muscle_gain | maintain")
    diet_style: Optional[str] = Field(default='vegetarian', description="vegan | vegetarian | nonveg")


class MealFeatures(BaseModel):
    protein:   float = Field(..., ge=0, description="Protein in grams")
    carbs:     float = Field(..., ge=0, description="Carbohydrates in grams")
    fat:       float = Field(..., ge=0, description="Fat in grams")
    fiber:     float = Field(default=0, ge=0, description="Fiber in grams")
    calories:  float = Field(..., gt=0, description="Total calories")
    sodium:    float = Field(default=0, ge=0, description="Sodium in mg")
    meal_type: str   = Field(default='lunch', description="breakfast | lunch | dinner | snack")
    cuisine:   str   = Field(default='global', description="indian | global")


class PredictRequest(BaseModel):
    user_features: UserFeatures
    meal_features: MealFeatures


class PredictResponse(BaseModel):
    preference_score: float
    source: str  # 'model' or 'fallback'

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get('/health')
def health_check():
    return {
        'status':       'ok' if model is not None else 'degraded',
        'model_loaded': model is not None,
        'service':      'mealithic-ml'
    }


@app.post('/predict-meal-score', response_model=PredictResponse)
def predict_meal_score(request: PredictRequest):
    """
    Returns a preference_score between 0.0 (not preferred) and 1.0 (highly preferred).
    Falls back to 0.5 (neutral) if the model is not loaded.
    """
    if model is None:
        return PredictResponse(preference_score=0.5, source='fallback')

    try:
        mf = request.meal_features
        uf = request.user_features

        # Encode categorical features
        valid_meal_types = ['breakfast', 'lunch', 'dinner', 'snack']
        valid_cuisines   = ['indian', 'global']
        valid_goals      = ['weight_loss', 'muscle_gain', 'maintain']

        meal_type_enc = valid_meal_types.index(mf.meal_type) if mf.meal_type in valid_meal_types else 1
        cuisine_enc   = valid_cuisines.index(mf.cuisine)     if mf.cuisine   in valid_cuisines   else 1
        goal_enc      = valid_goals.index(uf.goal)           if uf.goal      in valid_goals       else 2

        # Build feature vector (must match training feature order)
        features = np.array([[
            mf.protein,
            mf.carbs,
            mf.fat,
            mf.fiber,
            mf.calories,
            mf.sodium,
            meal_type_enc,
            cuisine_enc,
            goal_enc
        ]])

        # Get probability of preferred class (class index 1)
        probabilities = model.predict_proba(features)[0]
        score = float(probabilities[1]) if len(probabilities) > 1 else 0.5

        return PredictResponse(
            preference_score=round(score, 3),
            source='model'
        )

    except Exception as e:
        # Log but don't crash — return fallback
        print(f"Prediction error: {e}")
        return PredictResponse(preference_score=0.5, source='fallback')
```

---

## Section 14 — Frontend Setup

### 14.1 Initialize Next.js

```bash
cd mealithic  # make sure you're in the root folder

npx create-next-app@latest frontend \
  --typescript \
  --tailwind \
  --app \
  --no-git

cd frontend
```

When prompted during setup, choose:
- TypeScript: **Yes**
- ESLint: **Yes**
- Tailwind CSS: **Yes**
- `src/` directory: **Yes** (recommended)
- App Router: **Yes**
- Import alias: **Yes** (keep default `@/*`)

### 14.2 Install All Dependencies

```bash
# Supabase client
npm install @supabase/supabase-js

# HTTP client for backend API calls
npm install axios

# Charts and icons
npm install recharts lucide-react

# UI component library base
npm install @radix-ui/react-dialog @radix-ui/react-progress @radix-ui/react-tabs

# shadcn/ui setup
npx shadcn-ui@latest init
# Choose: Default style, Slate color scheme, Yes to CSS variables

# Add UI components
npx shadcn-ui@latest add button card input label badge dialog progress tabs select
```

### 14.3 Create Environment File

Create `frontend/.env.local`:

```env
# Supabase (public keys — safe to expose in frontend)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-anon-key

# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

> Replace the values with your actual credentials from Section 2.3.

### 14.4 Create the Supabase Browser Client

Create `frontend/src/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnon) {
  throw new Error('Missing Supabase environment variables. Check your .env.local file.');
}

const supabase = createClient(supabaseUrl, supabaseAnon, {
  auth: {
    persistSession:    true,  // saves session to localStorage
    autoRefreshToken:  true,  // auto-refreshes token before it expires
    detectSessionInUrl: true  // handles email confirmation redirects
  }
});

export default supabase;
```

### 14.5 Create Authentication Functions

Create `frontend/src/lib/auth.ts`:

```typescript
import supabase from './supabase';

// ── Signup ────────────────────────────────────────────────────────────────────
export async function signUp(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }  // stored in user metadata
    }
  });

  if (error) throw new Error(error.message);
  return data;
}

// ── Login ─────────────────────────────────────────────────────────────────────
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) throw new Error(error.message);
  return data;
}

// ── Logout ────────────────────────────────────────────────────────────────────
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

// ── Get Current Session ───────────────────────────────────────────────────────
export async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return session;
}

// ── Get Current User ──────────────────────────────────────────────────────────
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) return null;
  return user;
}

// ── Listen for Auth State Changes ────────────────────────────────────────────
export function onAuthStateChange(callback: (event: string, session: any) => void) {
  return supabase.auth.onAuthStateChange(callback);
}
```

### 14.6 Create the Backend API Service Layer

Create `frontend/src/services/api.ts`:

```typescript
import axios, { AxiosInstance } from 'axios';
import supabase from '@/lib/supabase';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000  // 30 second timeout (meal generation can be slow)
});

// ── Auto-attach Supabase JWT to every request ─────────────────────────────────
api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

// ── Handle 401 responses ──────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired — try to refresh
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        // No session — redirect to login
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// AUTH
// ─────────────────────────────────────────────────────────────────────────────
export const getMe = () => api.get('/auth/me');

// ─────────────────────────────────────────────────────────────────────────────
// ONBOARDING
// ─────────────────────────────────────────────────────────────────────────────
export const saveProfile     = (data: any) => api.post('/onboarding/profile',     data);
export const savePreferences = (data: any) => api.post('/onboarding/preferences', data);
export const saveConditions  = (data: any) => api.post('/onboarding/conditions',  data);
export const completeOnboard = ()          => api.post('/onboarding/complete');
export const getProfile      = ()          => api.get('/onboarding/profile');

// ─────────────────────────────────────────────────────────────────────────────
// MEALS
// ─────────────────────────────────────────────────────────────────────────────
export const generateMealPlan  = ()           => api.post('/meals/generate');
export const getWeeklyPlan     = ()           => api.get('/meals/weekly');
export const getMealHistory    = ()           => api.get('/meals/history');
export const submitFeedback    = (data: any)  => api.post('/meals/feedback', data);

// ─────────────────────────────────────────────────────────────────────────────
// SWAP
// ─────────────────────────────────────────────────────────────────────────────
export const getSwapOptions = (data: any) => api.post('/swap/meal',    data);
export const confirmSwap    = (data: any) => api.post('/swap/confirm', data);

// ─────────────────────────────────────────────────────────────────────────────
// RECIPES
// ─────────────────────────────────────────────────────────────────────────────
export const generateRecipe  = (meal_id: number) => api.post('/recipes/generate', { meal_id });
export const getPlanRecipes  = ()                 => api.get('/recipes/plan');

// ─────────────────────────────────────────────────────────────────────────────
// CHATBOT
// ─────────────────────────────────────────────────────────────────────────────
export const askChatbot = (question: string) => api.post('/chatbot/ask', { question });

// ─────────────────────────────────────────────────────────────────────────────
// TEMPORARY CONDITIONS
// ─────────────────────────────────────────────────────────────────────────────
export const listTempConditions     = ()            => api.get('/temporary/list');
export const getActiveTempConditions = ()           => api.get('/temporary/active');
export const activateTempCondition  = (data: any)  => api.post('/temporary/activate',    data);
export const deactivateTempCondition = (id: number) => api.delete(`/temporary/deactivate/${id}`);

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN
// ─────────────────────────────────────────────────────────────────────────────
export const adminGetFoods           = ()           => api.get('/admin/foods');
export const adminAddFood            = (data: any)  => api.post('/admin/foods',              data);
export const adminUpdateFood         = (id: number, data: any) => api.put(`/admin/foods/${id}`, data);
export const adminDeleteFood         = (id: number) => api.delete(`/admin/foods/${id}`);
export const adminGetConditionRules  = ()           => api.get('/admin/condition-rules');
export const adminUpdateConditionRule = (id: number, data: any) => api.put(`/admin/condition-rule/${id}`, data);
export const adminGetStats           = ()           => api.get('/admin/stats');

export default api;
```

### 14.7 Query Supabase Directly from Frontend

For read-only shared data (conditions list, foods), the frontend can query Supabase directly without going through the backend:

```typescript
// frontend/src/lib/queries.ts
import supabase from './supabase';

// Get all permanent conditions (for onboarding step)
export async function getAllConditions() {
  const { data, error } = await supabase
    .from('conditions')
    .select('condition_id, name, category, description')
    .eq('condition_type', 'permanent')
    .order('category');

  if (error) throw new Error(error.message);
  return data;
}

// Get user's current meal plan
export async function getUserMealPlan(userId: string) {
  const { data, error } = await supabase
    .from('meal_plans')
    .select(`
      plan_id,
      start_date,
      end_date,
      calorie_target,
      meal_plan_items (
        item_id,
        day_number,
        meal_type,
        meals (
          meal_id,
          name,
          total_calories,
          total_protein,
          total_carbs,
          total_fat,
          total_fiber,
          cuisine,
          diet_style
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error) return null;
  return data;
}

// Get user profile
export async function getUserProfile(userId: string) {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) return null;
  return data;
}

// Get user's active conditions
export async function getUserConditions(userId: string) {
  const { data, error } = await supabase
    .from('user_conditions')
    .select('*, conditions(name, category, description)')
    .eq('user_id', userId);

  if (error) return [];
  return data;
}
```

---

## Section 15 — Running the System Locally

Open **three separate terminal windows** and run one service in each.

### Terminal 1 — Start the Backend

```bash
cd mealithic/backend
npm run dev

# Expected output:
# 🚀 Mealithic backend running on port 5000
#    Environment: development
#    Health check: http://localhost:5000/health
```

If you see any errors:
- `Cannot find module './routes/someRoutes'` → that route file is missing, create it from Section 9
- `SUPABASE_URL is not defined` → check your `backend/.env` file exists and has the values
- `Error: listen EADDRINUSE :::5000` → port 5000 is already in use. Kill the process: `kill $(lsof -t -i:5000)` (Mac/Linux) or find and end the process in Task Manager (Windows)

### Terminal 2 — Start the ML Service

```bash
cd mealithic/ml-service

# Activate virtual environment
source venv/bin/activate        # Mac/Linux
# venv\Scripts\activate         # Windows CMD
# .\venv\Scripts\Activate.ps1   # Windows PowerShell

# Train the model first (only needs to run once)
cd training
python train_model.py
cd ..

# Start the FastAPI server
uvicorn app.main:app --reload --port 8000

# Expected output:
# ✅ ML model loaded from .../models/meal_recommendation.pkl
# INFO:     Uvicorn running on http://127.0.0.1:8000
```

### Terminal 3 — Start the Frontend

```bash
cd mealithic/frontend
npm run dev

# Expected output:
# ▲ Next.js 14.x.x
# - Local:        http://localhost:3000
# - Ready in 2.5s
```

### Verify All Three Services

Open a fourth terminal and run:

```bash
# Backend health
curl http://localhost:5000/health
# Expected: {"status":"ok","service":"mealithic-backend","timestamp":"...","environment":"development"}

# ML service health
curl http://localhost:8000/health
# Expected: {"status":"ok","model_loaded":true,"service":"mealithic-ml"}

# Frontend
# Open http://localhost:3000 in your browser
```

---

## Section 16 — Testing All API Endpoints

### 16.1 Get a Test JWT Token

The easiest way to get a token for testing:

1. Open `http://localhost:3000` in your browser
2. Sign up for an account
3. Open browser **DevTools** (F12 on Windows, Cmd+Option+I on Mac)
4. Go to **Application** → **Local Storage** → `http://localhost:3000`
5. Find the key that starts with `sb-` and contains `session` — the `access_token` value is your JWT

```bash
# Export as environment variable for easy use in curl commands
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 16.2 Test Auth

```bash
# Verify your token is valid
curl http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer $TOKEN"

# Expected:
# {"user_id":"550e8400-...","email":"you@example.com","created":"2024-..."}
```

### 16.3 Test Onboarding

```bash
# Step 1: Save health profile
curl -X POST http://localhost:5000/api/onboarding/profile \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Test User",
    "age": 32,
    "gender": "female",
    "height_cm": 165,
    "weight_kg": 72,
    "activity_level": "moderate",
    "goal": "weight_loss"
  }'

# Expected: {"success":true,"message":"Health profile saved","bmi":26.4}

# Step 2: Save preferences
curl -X POST http://localhost:5000/api/onboarding/preferences \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "diet_style": "vegetarian",
    "cuisine": "indian",
    "meal_frequency": 3,
    "cooking_time": "moderate"
  }'

# Step 3: Save conditions (condition_id 1 = Type 2 Diabetes, 5 = Hypertension)
curl -X POST http://localhost:5000/api/onboarding/conditions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "conditions": [
      {"condition_id": 1, "severity": "moderate"},
      {"condition_id": 5, "severity": "mild"}
    ]
  }'

# Step 4: Mark complete
curl -X POST http://localhost:5000/api/onboarding/complete \
  -H "Authorization: Bearer $TOKEN"
```

### 16.4 Test Meal Plan Generation

```bash
# Generate 7-day meal plan (may take 10-30 seconds)
curl -X POST http://localhost:5000/api/meals/generate \
  -H "Authorization: Bearer $TOKEN"

# Expected:
# {"success":true,"plan_id":1,"target_calories":1425,"meals_generated":21,"days":7,"meal_types":["breakfast","lunch","dinner"]}

# Fetch the generated plan
curl http://localhost:5000/api/meals/weekly \
  -H "Authorization: Bearer $TOKEN"

# Expected: full meal plan JSON with 7 days × 3 meals each
```

### 16.5 Test Recipes

```bash
# Generate AI recipe for meal_id 1 (replace with actual ID from weekly plan)
curl -X POST http://localhost:5000/api/recipes/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"meal_id": 1}'

# Expected:
# {"recipe_id":1,"meal_id":1,"ingredients":"...","steps":"Step 1:...","health_explanation":"..."}

# Call again — should return cached version instantly (no new OpenAI call)
curl -X POST http://localhost:5000/api/recipes/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"meal_id": 1}'
```

### 16.6 Test Chatbot

```bash
curl -X POST http://localhost:5000/api/chatbot/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question": "Can I eat rice if I have Type 2 Diabetes?"}'

# Expected: {"answer":"For Type 2 Diabetes at moderate severity...","context":{"conditions":"Type 2 Diabetes, Hypertension",...}}

curl -X POST http://localhost:5000/api/chatbot/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the best high-protein breakfast for my goal?"}'
```

### 16.7 Test Temporary Conditions

```bash
# View available temporary conditions
curl http://localhost:5000/api/temporary/list

# Activate diarrhea recovery mode (condition_id 25)
curl -X POST http://localhost:5000/api/temporary/activate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"condition_id": 25, "duration_days": 3}'

# Expected: {"success":true,"message":"Recovery mode activated for 3 days","expires_at":"..."}

# Check active temporary conditions
curl http://localhost:5000/api/temporary/active \
  -H "Authorization: Bearer $TOKEN"

# Regenerate meal plan — it will now apply diarrhea recovery rules
curl -X POST http://localhost:5000/api/meals/generate \
  -H "Authorization: Bearer $TOKEN"
```

### 16.8 Test ML Service Directly

```bash
curl -X POST http://localhost:8000/predict-meal-score \
  -H "Content-Type: application/json" \
  -d '{
    "user_features": {
      "goal": "weight_loss",
      "diet_style": "vegetarian"
    },
    "meal_features": {
      "protein": 22,
      "carbs": 38,
      "fat": 8,
      "fiber": 9,
      "calories": 380,
      "sodium": 180,
      "meal_type": "lunch",
      "cuisine": "indian"
    }
  }'

# Expected: {"preference_score":0.82,"source":"model"}
```

### 16.9 Full API Endpoint Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Backend health check |
| GET | `/api/auth/me` | Yes | Verify token, get user info |
| POST | `/api/onboarding/profile` | Yes | Save age, weight, height, activity, goal |
| POST | `/api/onboarding/preferences` | Yes | Save diet style, cuisine, meal frequency |
| POST | `/api/onboarding/conditions` | Yes | Save medical conditions with severities |
| POST | `/api/onboarding/complete` | Yes | Mark onboarding as done |
| GET | `/api/onboarding/profile` | Yes | Get current profile |
| POST | `/api/meals/generate` | Yes | Generate 7-day meal plan |
| GET | `/api/meals/weekly` | Yes | Fetch most recent meal plan |
| GET | `/api/meals/history` | Yes | Fetch all meal plan history |
| POST | `/api/meals/feedback` | Yes | Record liked/disliked/swapped action |
| POST | `/api/swap/meal` | Yes | Get 3 alternative meals for a slot |
| POST | `/api/swap/confirm` | Yes | Confirm a meal swap |
| POST | `/api/recipes/generate` | Yes | Generate (or retrieve cached) AI recipe |
| GET | `/api/recipes/plan` | Yes | Get all recipes for current plan |
| POST | `/api/chatbot/ask` | Yes | Ask nutrition chatbot a question |
| GET | `/api/temporary/list` | No | List all available temporary conditions |
| GET | `/api/temporary/active` | Yes | Get user's active recovery modes |
| POST | `/api/temporary/activate` | Yes | Activate a recovery diet mode |
| DELETE | `/api/temporary/deactivate/:id` | Yes | Deactivate a recovery mode early |
| GET | `/api/admin/foods` | Yes | List all foods |
| POST | `/api/admin/foods` | Yes | Add a food item |
| PUT | `/api/admin/foods/:id` | Yes | Update a food item |
| DELETE | `/api/admin/foods/:id` | Yes | Delete a food item |
| GET | `/api/admin/condition-rules` | Yes | List all condition rules |
| PUT | `/api/admin/condition-rule/:id` | Yes | Update a condition rule JSON |
| GET | `/api/admin/stats` | Yes | Get system statistics |
| GET | `/api/ml/health` | No | ML service health proxy |
| POST | `/api/ml/predict` | Yes | ML preference score proxy |

---

## Section 17 — Deployment

### 17.1 Database (Supabase — Already Live)

Your Supabase database is already in production. The SQL you ran in the SQL Editor is your live production database. No additional steps are needed for the database.

### 17.2 Push Code to GitHub

Before deploying, push your code:

```bash
cd mealithic
git add .
git commit -m "feat: initial implementation with Supabase auth"
git branch -M main

# Create a new repo on https://github.com/new (name: mealithic)
git remote add origin https://github.com/YOUR_USERNAME/mealithic.git
git push -u origin main
```

> ⚠️ Your `.gitignore` already excludes `.env` files. Double-check that no `.env` files appear in `git status` output before pushing.

### 17.3 Deploy Backend — Render.com

1. Go to **https://render.com** and create an account
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub account and select the `mealithic` repository
4. Configure the service:

| Setting | Value |
|---|---|
| **Name** | `mealithic-backend` |
| **Root Directory** | `backend` |
| **Environment** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node src/app.js` |
| **Instance Type** | Free |

5. Click **"Advanced"** → **"Add Environment Variable"** and add ALL of these:

| Key | Value |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Your Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |
| `OPENAI_API_KEY` | Your OpenAI API key |
| `ML_SERVICE_URL` | Leave empty for now (add after ML deployment) |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | Leave empty for now (add after frontend deployment) |

6. Click **"Create Web Service"**
7. Wait 3–5 minutes for the first deployment to complete
8. Copy the URL shown (e.g., `https://mealithic-backend.onrender.com`)

### 17.4 Deploy ML Service — Render.com

1. Click **"New +"** → **"Web Service"** again
2. Select the same repository
3. Configure:

| Setting | Value |
|---|---|
| **Name** | `mealithic-ml` |
| **Root Directory** | `ml-service` |
| **Environment** | `Python 3` |
| **Build Command** | `pip install -r requirements.txt && python training/train_model.py` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port 8000` |
| **Instance Type** | Free |

4. No environment variables needed for the ML service
5. Click **"Create Web Service"**
6. Copy the ML service URL (e.g., `https://mealithic-ml.onrender.com`)

7. **Update the backend** with the ML service URL:
   - Go to your `mealithic-backend` service on Render
   - Click **"Environment"**
   - Update `ML_SERVICE_URL` to the ML service URL above
   - Render will auto-redeploy

### 17.5 Deploy Frontend — Vercel

1. Go to **https://vercel.com** and create an account
2. Click **"New Project"**
3. Import your `mealithic` GitHub repository
4. Configure:

| Setting | Value |
|---|---|
| **Project Name** | `mealithic` |
| **Framework Preset** | Next.js (auto-detected) |
| **Root Directory** | `frontend` |

5. Click **"Environment Variables"** and add:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |
| `NEXT_PUBLIC_API_URL` | Your Render backend URL + `/api` (e.g., `https://mealithic-backend.onrender.com/api`) |

6. Click **"Deploy"**
7. Your app will be live at `https://mealithic.vercel.app` (or similar)

8. **Update the backend** with the frontend URL:
   - Go to `mealithic-backend` on Render → Environment
   - Update `FRONTEND_URL` to your Vercel URL
   - Render auto-redeploys

### 17.6 Post-Deployment Verification

```bash
# Test production backend
curl https://mealithic-backend.onrender.com/health

# Test production ML service
curl https://mealithic-ml.onrender.com/health

# Visit your live site
# https://your-project.vercel.app
```

> ℹ️ **Free tier note**: Render free tier services spin down after 15 minutes of inactivity. The first request after a cold start can take 30–60 seconds. Upgrade to a paid plan ($7/month) for always-on production deployments.

---

## Section 18 — Troubleshooting

### 18.1 Supabase Errors

**Error:** `TypeError: Cannot read properties of undefined (reading 'from')`

Cause: Supabase client not initialized — the env variables are missing or wrong.

```bash
# Check .env file exists
cat backend/.env

# Ensure variables are set
echo $SUPABASE_URL   # should print your URL

# In the .env file, make sure there are no spaces around =
# ❌ WRONG: SUPABASE_URL = https://...
# ✅ RIGHT: SUPABASE_URL=https://...
```

**Error:** `new row violates row-level security policy`

Cause: RLS policy blocked the insert. This happens when:
- The backend is using the ANON key instead of SERVICE_ROLE key
- Frontend is trying to write to a table it doesn't own

Fix: Verify that `backend/src/config/supabase.js` uses `SUPABASE_SERVICE_ROLE_KEY`, not `SUPABASE_ANON_KEY`.

### 18.2 Authentication Errors

**Error:** `Invalid or expired token. Please log in again.`

Supabase access tokens expire every 60 minutes. The frontend should auto-refresh via `autoRefreshToken: true` in the Supabase client config.

If the issue persists:
- Clear localStorage in the browser and log in again
- Verify `authMiddleware.js` uses `SUPABASE_ANON_KEY` (not SERVICE_ROLE) for token verification
- Check the token is being sent: look at Network tab in DevTools — the Authorization header should be present

**Error:** `Authorization header missing`

The frontend is not sending the token. Check:
```typescript
// In api.ts, the interceptor should be adding the token
api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});
```

### 18.3 CORS Errors

**Error:** `Access to XMLHttpRequest at 'http://localhost:5000/...' has been blocked by CORS policy`

Fix in `backend/src/app.js`:
```javascript
app.use(cors({
  origin: 'http://localhost:3000',  // Must match exactly — no trailing slash
  credentials: true
}));
```

For production, update to your actual Vercel URL.

### 18.4 Meal Generation Errors

**Error:** `No foods match the user's dietary constraints`

The constraint values from conditions are too strict for the food database. Fix:
1. Go to Supabase SQL Editor
2. Run: `SELECT * FROM condition_rules WHERE condition_id = YOUR_ID;`
3. Check if the constraints are realistic
4. The food filter in `mealGeneratorService.js` uses 50% of daily max — adjust if too strict:

```javascript
// In foodPassesConstraints(), change 0.5 to 0.7 for more flexibility
if (constraints.carbs_max_g && food.carbs_g > constraints.carbs_max_g * 0.7) return false;
```

**Error:** Meal generation returns successfully but plan is empty

Check if `meal_plan_items` were inserted. Run in Supabase SQL Editor:
```sql
SELECT * FROM meal_plan_items ORDER BY plan_id DESC LIMIT 21;
```

If empty, add more logging to `mealGeneratorService.js` to find where it's failing.

### 18.5 OpenAI Errors

**Error:** `Incorrect API key provided`

- Verify `OPENAI_API_KEY` starts with `sk-`
- Check at https://platform.openai.com/api-keys that the key is active

**Error:** `You exceeded your current quota`

- Check billing at https://platform.openai.com/usage
- The recipe and chatbot services have fallback responses — the system continues working without OpenAI, returning generic text

**Free alternative:** Replace OpenAI with **Groq API** (free tier available at groq.com):
```javascript
// In recipeService.js and aiChatService.js:
const openai = new OpenAI({
  apiKey:  process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1'
});
// Change model to: 'llama3-8b-8192'
```

### 18.6 ML Service Errors

**Error:** `Model not found at .../models/meal_recommendation.pkl`

```bash
# Train the model first
cd ml-service
source venv/bin/activate  # Mac/Linux
cd training
python train_model.py

# Confirm the file exists
ls ../models/
# Should show: label_encoders.pkl  meal_recommendation.pkl
```

**Error:** ML service returns `{"preference_score": 0.5, "source": "fallback"}`

This is the expected fallback behavior — meal generation still works normally. A neutral 0.5 score means the ML model is not loaded, but the nutrition score and cuisine score still work.

### 18.7 Quick Fix Reference

| Problem | Command / Fix |
|---|---|
| Backend won't start | `cd backend && npm install && npm run dev` |
| Port 5000 in use (Mac/Linux) | `kill $(lsof -t -i:5000)` |
| Port 5000 in use (Windows) | Task Manager → End the `node` process |
| ML model missing | `cd ml-service/training && python train_model.py` |
| ML venv not active | `cd ml-service && source venv/bin/activate` |
| Frontend build error | `cd frontend && rm -rf .next && npm run dev` |
| Supabase tables missing | Re-run schema SQL from Section 3.2 in SQL Editor |
| Food database empty | Re-run seed SQL from Section 4.4 in SQL Editor |
| Conditions missing | Re-run seed SQL from Section 4.1 in SQL Editor |
| User profile not found error | Complete onboarding first (profile, preferences, conditions) |
| Token expired | Log out and log in again in the browser |
| Verify all services | `curl localhost:5000/health && curl localhost:8000/health` |

---

## Complete File Structure Reference

After completing this guide, your project structure should look like this:

```
mealithic/
├── .gitignore
├── README.md
│
├── backend/
│   ├── .env                          ← Secret keys (never commit)
│   ├── package.json
│   └── src/
│       ├── app.js                    ← Main server entry point
│       ├── config/
│       │   └── supabase.js           ← Supabase admin client
│       ├── middleware/
│       │   └── authMiddleware.js     ← JWT verification
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── onboardingRoutes.js
│       │   ├── mealRoutes.js
│       │   ├── swapRoutes.js
│       │   ├── recipeRoutes.js
│       │   ├── chatbotRoutes.js
│       │   ├── mlRoutes.js
│       │   ├── adminRoutes.js
│       │   └── temporaryRoutes.js
│       └── services/
│           ├── ruleEngineService.js  ← Medical constraint engine
│           ├── mealGeneratorService.js ← 7-day plan generator
│           ├── recipeService.js      ← OpenAI recipe generation
│           └── aiChatService.js      ← OpenAI chatbot
│
├── ml-service/
│   ├── requirements.txt
│   ├── venv/                         ← Python virtual environment
│   ├── app/
│   │   └── main.py                   ← FastAPI prediction service
│   ├── models/
│   │   ├── meal_recommendation.pkl   ← Trained model (generated)
│   │   └── label_encoders.pkl        ← Encoders (generated)
│   └── training/
│       └── train_model.py            ← Training script
│
└── frontend/
    ├── .env.local                    ← Public keys (never commit)
    ├── package.json
    └── src/
        ├── app/                      ← Next.js App Router pages
        ├── lib/
        │   ├── supabase.ts           ← Supabase browser client
        │   ├── auth.ts               ← Auth helper functions
        │   └── queries.ts            ← Direct Supabase queries
        └── services/
            └── api.ts                ← Axios backend API client
```

---

> **MEALITHIC — Implementation Guide Complete**
>
> You now have everything needed to build and deploy the complete AI-Assisted Medical Nutrition Planning System.
> Follow the sections sequentially and every command, file, SQL query, and configuration is included above.
>
> **Stack Summary:**
> - ✅ Supabase handles auth (no custom JWT)
> - ✅ Supabase PostgreSQL with RLS protects all user data
> - ✅ 100+ foods seeded across 6 categories
> - ✅ 30 medical conditions with multi-severity rules
> - ✅ All 9 route files implemented (no missing modules)
> - ✅ ML service with graceful fallback
> - ✅ AI recipes cached (no duplicate OpenAI calls)
> - ✅ Deployed on Supabase + Render + Vercel (free tier)
