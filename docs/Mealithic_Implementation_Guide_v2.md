# MEALITHIC — Final Implementation Guide v2
### AI-Assisted Medical Nutrition Planning System
> **Supabase Auth & Database · Node.js Backend · Next.js Frontend · Python ML · Gemini AI**
> **Beginner-Friendly · Every Command Included · Sequenced for Easy Setup**

---

## How to Use This Guide

Follow sections **in order from top to bottom**. Each section depends on the previous one.

| Section | What You Do | Time |
|---|---|---|
| 1 | System overview and architecture | 10 min |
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
| 12 | Write AI Recipe and Chatbot services (Gemini) | 15 min |
| 13 | Set up the Python ML microservice | 30 min |
| 14 | Set up the Next.js frontend | 30 min |
| 15 | Generate UI pages using Vibe Coder | 60 min |
| 16 | Connect frontend to backend APIs | 20 min |
| 17 | Run all services locally | 10 min |
| 18 | Test every API endpoint | 20 min |
| 19 | Deploy to production | 45 min |
| 20 | Troubleshooting reference | Reference |

---

## Section 1 — System Overview

### 1.1 What Mealithic Does

Mealithic generates personalized, medically-safe 7-day meal plans based on health conditions, body metrics, dietary preferences, and lifestyle. Every meal decision is governed by medical nutrition rules.

**Core capabilities:**
- Collects a full health profile through a 9-step onboarding wizard
- Applies medical nutrition rules for 24 permanent + 6 temporary conditions
- Generates a 7-day personalized meal plan using rule-based filtering + ML preference scoring
- Provides AI-generated recipes with ingredients, step-by-step instructions, and health explanations (powered by Gemini)
- Offers a conversational nutrition chatbot powered by Gemini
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
                   │  (Gemini API calls — FREE)
                   ▼
┌──────────────────────────────────────────────────────────┐
│            AI SERVICES  (Google Gemini API)               │
│  gemini-1.5-flash for recipe generation and chatbot Q&A  │
│  AI responses cached in meal_recipes table               │
└──────────────────────────────────────────────────────────┘
```

**Critical architecture rules:**
- Supabase handles ALL authentication — the backend has zero custom JWT logic
- The backend uses `SUPABASE_SERVICE_ROLE_KEY` which bypasses Row Level Security
- The frontend uses `SUPABASE_ANON_KEY` which respects Row Level Security
- The ML service is optional — meal generation degrades gracefully with fallback score of `0.5`
- **Gemini API is free** — get your key at aistudio.google.com at no cost

### 1.3 Full Data Flow

```
1. User signs up → Supabase Auth creates entry in auth.users
2. User completes onboarding → profile + conditions saved to Supabase DB
3. User requests meal plan → Backend Rule Engine runs:
     a. Loads user profile (age, weight, height, activity, goal)
     b. Calculates BMR and calorie target using Mifflin-St Jeor formula
     c. Loads all user conditions from user_conditions table
     d. Fetches rules_json for each condition+severity from condition_rules
     e. Merges all rules using strictest-rule-wins logic
     f. Applies temporary condition overrides (fever, diarrhea, etc.)
     g. Returns final nutrition constraints object
4. Meal Generator runs:
     a. Loads all foods from Supabase foods table
     b. Filters foods against the constraints object
     c. For each of 7 days × 3–4 meal types, assembles candidate meals
     d. Scores each candidate via ML service (or fallback)
     e. Calculates nutrition compliance score
     f. Picks the highest-scoring meal for each slot
     g. Saves the meal plan to Supabase meal_plans + meal_plan_items tables
5. Frontend fetches the plan from Supabase directly and renders it
6. User can request AI recipe for any meal → Gemini generates it, cached in meal_recipes
7. User can ask chatbot questions → Gemini responds using user context
8. User can swap any meal → swap engine finds compliant alternatives
```

---

## Section 2 — Supabase Project Setup

> ⚠️ **Do this before writing any code.** You need Supabase credentials before backend or frontend can be configured.

### 2.1 Create a Supabase Account

1. Open your browser and go to **https://supabase.com**
2. Click **"Start your project"**
3. Sign up with your GitHub account (recommended) or email

### 2.2 Create a New Project

1. After logging in, click **"New Project"**
2. Fill in the form:
   - **Project name**: `mealithic`
   - **Database Password**: Create a strong password — write it down
   - **Region**: Choose the region closest to you
3. Click **"Create new project"** and wait 2–3 minutes

### 2.3 Obtain Your Credentials

Once the project is ready:
1. In the left sidebar, click **"Project Settings"** (gear icon)
2. Click **"API"**

| Credential | Where to Find It | Usage |
|---|---|---|
| `SUPABASE_URL` | "Project URL" box | Used everywhere |
| `SUPABASE_ANON_KEY` | "Project API keys" → `anon public` | Frontend only |
| `SUPABASE_SERVICE_ROLE_KEY` | "Project API keys" → `service_role secret` | Backend only — never expose |

> ⚠️ The `service_role` key bypasses all Row Level Security. Keep it ONLY in `backend/.env`.

### 2.4 Enable Email Auth

1. Click **"Authentication"** in the left sidebar
2. Click **"Providers"** — Email is enabled by default
3. Go to Authentication → Settings → turn OFF **"Enable email confirmations"** (easier for development)

### 2.5 Configure Storage Buckets

1. Click **"Storage"** in the left sidebar
2. Create bucket: `recipe-images` — set to **Public**
3. Create bucket: `food-images` — set to **Public**

---

## Section 3 — Database Schema

> All SQL runs in the **Supabase SQL Editor**: left sidebar → SQL Editor → New query → paste → Run.

### 3.1 Create All Tables

```sql
-- USER PROFILES
-- id references Supabase's built-in auth.users table.
-- Do NOT create a separate users table.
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
  diet_style      TEXT,
  cuisine         TEXT,
  meal_frequency  INT DEFAULT 3,
  cooking_time    TEXT,
  onboarding_done BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- CONDITIONS (master list of all 30 conditions)
CREATE TABLE IF NOT EXISTS conditions (
  condition_id   SERIAL PRIMARY KEY,
  name           TEXT NOT NULL UNIQUE,
  category       TEXT NOT NULL,
  condition_type TEXT NOT NULL CHECK (condition_type IN ('permanent','temporary')),
  description    TEXT
);

-- CONDITION RULES (nutrition constraints per condition + severity)
CREATE TABLE IF NOT EXISTS condition_rules (
  rule_id      SERIAL PRIMARY KEY,
  condition_id INT REFERENCES conditions(condition_id) ON DELETE CASCADE,
  severity     TEXT NOT NULL CHECK (severity IN ('mild','moderate','severe')),
  rules_json   JSONB NOT NULL
);

-- USER CONDITIONS (which conditions a user has)
CREATE TABLE IF NOT EXISTS user_conditions (
  id           SERIAL PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  condition_id INT  NOT NULL REFERENCES conditions(condition_id),
  severity     TEXT NOT NULL DEFAULT 'moderate',
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- FOODS (master food database — 100+ items)
CREATE TABLE IF NOT EXISTS foods (
  food_id      SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL,
  diet_style   TEXT NOT NULL,
  cuisine      TEXT NOT NULL,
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

-- MEAL TEMPLATES (Protein + Carb + Veg blueprints)
CREATE TABLE IF NOT EXISTS meal_templates (
  template_id    SERIAL PRIMARY KEY,
  meal_type      TEXT NOT NULL,
  protein_source TEXT,
  carb_source    TEXT,
  vegetable      TEXT,
  extra          TEXT,
  diet_style     TEXT NOT NULL,
  cuisine        TEXT NOT NULL
);

-- MEALS (generated meal instances)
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

-- MEAL PLANS (one per user per week)
CREATE TABLE IF NOT EXISTS meal_plans (
  plan_id        SERIAL PRIMARY KEY,
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  start_date     TIMESTAMPTZ DEFAULT NOW(),
  end_date       TIMESTAMPTZ,
  calorie_target INT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- MEAL PLAN ITEMS (Day 1 Breakfast = Meal #47, etc.)
CREATE TABLE IF NOT EXISTS meal_plan_items (
  item_id    SERIAL PRIMARY KEY,
  plan_id    INT  NOT NULL REFERENCES meal_plans(plan_id) ON DELETE CASCADE,
  meal_id    INT  NOT NULL REFERENCES meals(meal_id),
  day_number INT  NOT NULL CHECK (day_number BETWEEN 1 AND 7),
  meal_type  TEXT NOT NULL
);

-- MEAL RECIPES (AI-generated, cached per meal — Gemini)
CREATE TABLE IF NOT EXISTS meal_recipes (
  recipe_id          SERIAL PRIMARY KEY,
  meal_id            INT UNIQUE NOT NULL REFERENCES meals(meal_id) ON DELETE CASCADE,
  ingredients        TEXT,
  steps              TEXT,
  health_explanation TEXT,
  generated_by_ai    BOOLEAN DEFAULT TRUE,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);

-- USER MEAL FEEDBACK (for ML model training)
CREATE TABLE IF NOT EXISTS user_meal_feedback (
  feedback_id SERIAL PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_id     INT  NOT NULL REFERENCES meals(meal_id),
  action      TEXT NOT NULL CHECK (action IN ('liked','disliked','swapped')),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- TEMPORARY CONDITIONS (6 recovery diet configurations)
CREATE TABLE IF NOT EXISTS temporary_conditions (
  temp_id         SERIAL PRIMARY KEY,
  condition_id    INT UNIQUE NOT NULL REFERENCES conditions(condition_id),
  duration_days   INT NOT NULL DEFAULT 3,
  rules_json      JSONB NOT NULL,
  preferred_foods TEXT,
  avoid_foods     TEXT
);

-- USER TEMPORARY CONDITIONS (active recovery modes per user)
CREATE TABLE IF NOT EXISTS user_temporary_conditions (
  id           SERIAL PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  condition_id INT  NOT NULL REFERENCES conditions(condition_id),
  activated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at   TIMESTAMPTZ NOT NULL
);

-- USER NUTRITION CONSTRAINTS (cached rule engine output)
CREATE TABLE IF NOT EXISTS user_nutrition_constraints (
  id               SERIAL PRIMARY KEY,
  user_id          UUID UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  constraints_json JSONB NOT NULL,
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.2 Enable Row Level Security

Run this in a new SQL Editor query:

```sql
-- Enable RLS on all user-owned tables
ALTER TABLE user_profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_conditions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plan_items            ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_meal_feedback         ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_temporary_conditions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_nutrition_constraints ENABLE ROW LEVEL SECURITY;

-- Enable RLS on shared tables (read-only for all authenticated users)
ALTER TABLE foods           ENABLE ROW LEVEL SECURITY;
ALTER TABLE conditions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE condition_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_templates  ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals           ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_recipes    ENABLE ROW LEVEL SECURITY;

-- User-owned table policies
CREATE POLICY "user_profiles_own"   ON user_profiles   FOR ALL USING (auth.uid() = id);
CREATE POLICY "user_conditions_own" ON user_conditions  FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "meal_plans_own"      ON meal_plans       FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_feedback_own"   ON user_meal_feedback FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_temp_own"       ON user_temporary_conditions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "user_constraints_own" ON user_nutrition_constraints FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "meal_plan_items_own" ON meal_plan_items FOR ALL
  USING (plan_id IN (SELECT plan_id FROM meal_plans WHERE user_id = auth.uid()));

-- Shared tables: authenticated users can read
CREATE POLICY "foods_read_all"      ON foods           FOR SELECT USING (true);
CREATE POLICY "conditions_read_all" ON conditions      FOR SELECT USING (true);
CREATE POLICY "rules_read_all"      ON condition_rules FOR SELECT USING (true);
CREATE POLICY "templates_read_all"  ON meal_templates  FOR SELECT USING (true);
CREATE POLICY "meals_read_all"      ON meals           FOR SELECT USING (true);
CREATE POLICY "recipes_read_all"    ON meal_recipes    FOR SELECT USING (true);
```

> **How RLS works:** Frontend uses `ANON_KEY` → RLS enforced → users see only their data. Backend uses `SERVICE_ROLE_KEY` → RLS bypassed → backend can manage all data.

---

## Section 4 — Database Seeding

Run each SQL block in a new SQL Editor query.

### 4.1 Seed All 30 Conditions

```sql
INSERT INTO conditions (name, category, condition_type, description) VALUES
('Type 2 Diabetes',        'Metabolic',          'permanent', 'Impaired blood sugar regulation requiring carbohydrate control'),
('Prediabetes',            'Metabolic',          'permanent', 'Blood sugar higher than normal but not yet diabetic range'),
('Metabolic Syndrome',     'Metabolic',          'permanent', 'Cluster of conditions increasing heart disease and diabetes risk'),
('Obesity',                'Metabolic',          'permanent', 'BMI over 30 requiring calorie deficit and satiety-focused diet'),
('Hypertension',           'Cardiovascular',     'permanent', 'High blood pressure requiring low sodium and high fiber diet'),
('High Cholesterol',       'Cardiovascular',     'permanent', 'Elevated LDL requiring low saturated fat diet'),
('Heart Disease',          'Cardiovascular',     'permanent', 'Coronary artery disease requiring heart-healthy diet'),
('Stroke Risk',            'Cardiovascular',     'permanent', 'Elevated stroke risk requiring low sodium, high antioxidant diet'),
('IBS',                    'Digestive',          'permanent', 'Irritable bowel requiring low FODMAP and controlled fiber'),
('GERD',                   'Digestive',          'permanent', 'Acid reflux requiring low fat and avoidance of trigger foods'),
('Celiac Disease',         'Digestive',          'permanent', 'Autoimmune gluten intolerance requiring strict gluten-free diet'),
('Lactose Intolerance',    'Digestive',          'permanent', 'Dairy sugar intolerance requiring dairy-free alternatives'),
('Chronic Kidney Disease', 'Kidney & Liver',     'permanent', 'Impaired kidney function requiring low protein and low potassium'),
('Kidney Stones',          'Kidney & Liver',     'permanent', 'Calcium oxalate stones requiring high hydration and low oxalate'),
('Fatty Liver',            'Kidney & Liver',     'permanent', 'Excess liver fat requiring low sugar and low refined carb diet'),
('High Uric Acid (Gout)',  'Kidney & Liver',     'permanent', 'Uric acid crystals requiring low purine diet'),
('Hypothyroidism',         'Hormonal',           'permanent', 'Underactive thyroid requiring iodine-rich and selenium-rich diet'),
('Hyperthyroidism',        'Hormonal',           'permanent', 'Overactive thyroid requiring calcium-rich and calorie-dense diet'),
('PCOS',                   'Hormonal',           'permanent', 'Polycystic ovary syndrome requiring low GI and anti-inflammatory diet'),
('Hormonal Imbalance',     'Hormonal',           'permanent', 'General hormonal disruption requiring balanced macronutrient diet'),
('Iron Deficiency',        'Nutrient Deficiency','permanent', 'Low iron requiring iron-rich foods and vitamin C for absorption'),
('Vitamin D Deficiency',   'Nutrient Deficiency','permanent', 'Low vitamin D requiring D-rich foods and sun exposure'),
('Vitamin B12 Deficiency', 'Nutrient Deficiency','permanent', 'Low B12 requiring B12-rich animal products or fortified foods'),
('Calcium Deficiency',     'Nutrient Deficiency','permanent', 'Low calcium requiring dairy or calcium-fortified alternatives'),
('Diarrhea',               'Temporary',          'temporary', 'Loose stools requiring low fiber, low fat, bland diet'),
('Constipation',           'Temporary',          'temporary', 'Infrequent stools requiring high fiber and high hydration'),
('Fever Recovery',         'Temporary',          'temporary', 'Post-fever recovery requiring light, easy-to-digest diet'),
('Cold / Flu',             'Temporary',          'temporary', 'Respiratory infection requiring vitamin C and immune-boosting foods'),
('Food Poisoning',         'Temporary',          'temporary', 'Foodborne illness requiring ultra-bland, easily digestible diet'),
('Dehydration',            'Temporary',          'temporary', 'Fluid depletion requiring electrolyte-rich hydration priority');
```

### 4.2 Seed Condition Rules

```sql
INSERT INTO condition_rules (condition_id, severity, rules_json) VALUES
-- Type 2 Diabetes (1)
(1,'mild',     '{"carbs_max_g":200,"sugar_max_g":40,"fiber_min_g":25,"prefer_low_glycemic":true}'),
(1,'moderate', '{"carbs_max_g":180,"sugar_max_g":35,"fiber_min_g":30,"prefer_low_glycemic":true}'),
(1,'severe',   '{"carbs_max_g":130,"sugar_max_g":25,"fiber_min_g":35,"prefer_low_glycemic":true}'),
-- Prediabetes (2)
(2,'mild',     '{"carbs_max_g":220,"sugar_max_g":45,"fiber_min_g":20,"prefer_low_glycemic":true}'),
(2,'moderate', '{"carbs_max_g":200,"sugar_max_g":40,"fiber_min_g":25,"prefer_low_glycemic":true}'),
-- Metabolic Syndrome (3)
(3,'moderate', '{"carbs_max_g":200,"fat_max_g":70,"fiber_min_g":30,"sodium_max_mg":2000}'),
(3,'severe',   '{"carbs_max_g":180,"fat_max_g":60,"fiber_min_g":35,"sodium_max_mg":1800}'),
-- Obesity (4)
(4,'mild',     '{"calorie_deficit_pct":15,"protein_min_g":100,"fat_max_g":70,"sugar_max_g":35}'),
(4,'moderate', '{"calorie_deficit_pct":20,"protein_min_g":120,"fat_max_g":65,"sugar_max_g":30}'),
(4,'severe',   '{"calorie_deficit_pct":25,"protein_min_g":130,"fat_max_g":55,"sugar_max_g":25}'),
-- Hypertension (5)
(5,'mild',     '{"sodium_max_mg":2000,"fat_max_g":70,"fiber_min_g":25}'),
(5,'moderate', '{"sodium_max_mg":1500,"fat_max_g":65,"fiber_min_g":30}'),
(5,'severe',   '{"sodium_max_mg":1200,"fat_max_g":55,"fiber_min_g":35}'),
-- High Cholesterol (6)
(6,'mild',     '{"saturated_fat_max_g":20,"cholesterol_max_mg":250,"fiber_min_g":25}'),
(6,'moderate', '{"saturated_fat_max_g":15,"cholesterol_max_mg":200,"fiber_min_g":30}'),
(6,'severe',   '{"saturated_fat_max_g":10,"cholesterol_max_mg":150,"fiber_min_g":35}'),
-- Heart Disease (7)
(7,'moderate', '{"sodium_max_mg":1500,"fat_max_g":60,"cholesterol_max_mg":200,"fiber_min_g":35}'),
(7,'severe',   '{"sodium_max_mg":1200,"fat_max_g":50,"cholesterol_max_mg":150,"fiber_min_g":40}'),
-- Stroke Risk (8)
(8,'moderate', '{"sodium_max_mg":1500,"cholesterol_max_mg":200,"fiber_min_g":30}'),
-- IBS (9)
(9,'mild',     '{"fiber_min_g":20,"fiber_max_g":30,"fat_max_g":65,"low_fodmap":true}'),
(9,'moderate', '{"fiber_min_g":20,"fiber_max_g":25,"fat_max_g":55,"low_fodmap":true}'),
-- GERD (10)
(10,'moderate','{"fat_max_g":60,"avoid_acidic":true,"avoid_spicy":true}'),
-- Celiac Disease (11)
(11,'severe',  '{"gluten_free":true}'),
-- Lactose Intolerance (12)
(12,'moderate','{"dairy_free":true}'),
-- Chronic Kidney Disease (13)
(13,'mild',    '{"protein_max_g":90,"potassium_max_mg":3000,"sodium_max_mg":2000}'),
(13,'moderate','{"protein_max_g":70,"potassium_max_mg":2000,"sodium_max_mg":1500}'),
(13,'severe',  '{"protein_max_g":50,"potassium_max_mg":1500,"sodium_max_mg":1200}'),
-- Kidney Stones (14)
(14,'moderate','{"oxalate_low":true,"sodium_max_mg":2000,"high_hydration":true}'),
-- Fatty Liver (15)
(15,'moderate','{"sugar_max_g":30,"fat_max_g":65,"calorie_deficit_pct":10}'),
(15,'severe',  '{"sugar_max_g":20,"fat_max_g":50,"calorie_deficit_pct":20}'),
-- High Uric Acid / Gout (16)
(16,'moderate','{"purine_low":true,"protein_max_g":80}'),
-- Hypothyroidism (17)
(17,'moderate','{"fiber_min_g":30,"protein_min_g":100,"iodine_rich":true}'),
-- PCOS (19)
(19,'moderate','{"carbs_max_g":180,"sugar_max_g":35,"protein_min_g":120,"prefer_low_glycemic":true}'),
(19,'severe',  '{"carbs_max_g":150,"sugar_max_g":25,"protein_min_g":130,"prefer_low_glycemic":true}'),
-- Iron Deficiency (21)
(21,'moderate','{"iron_rich":true,"vitamin_c_priority":true}'),
-- Vitamin D Deficiency (22)
(22,'moderate','{"vitamin_d_rich":true}'),
-- Vitamin B12 Deficiency (23)
(23,'moderate','{"b12_rich":true}'),
-- Calcium Deficiency (24)
(24,'moderate','{"calcium_rich":true}');
```

### 4.3 Seed Temporary Condition Rules

```sql
INSERT INTO temporary_conditions (condition_id, duration_days, rules_json, preferred_foods, avoid_foods)
SELECT c.condition_id, t.duration_days, t.rules_json::JSONB, t.preferred_foods, t.avoid_foods
FROM (VALUES
  ('Diarrhea',      3, '{"fiber_max_g":10,"fat_max_g":30,"avoid_spicy":true,"high_hydration":true}',
   'banana,rice,oatmeal,plain yogurt,boiled potato', 'fried food,spicy food,raw vegetables,dairy'),
  ('Constipation',  5, '{"fiber_min_g":35,"high_hydration":true}',
   'papaya,guava,oatmeal,broccoli,flaxseed,prunes', 'processed food,white bread,cheese'),
  ('Fever Recovery',4, '{"fat_max_g":50,"high_hydration":true,"vitamin_support":true}',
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
-- CARBOHYDRATES (20 items)
('Brown Rice',            'carbs','vegan','indian', 215,5.0,45.0,1.8,3.5,0.7, 10,'brown rice'),
('White Rice',            'carbs','vegan','indian', 206,4.3,44.0,0.4,0.6,0.0,  1,'white rice'),
('Oatmeal',               'carbs','vegan','global', 150,5.0,27.0,2.5,4.0,1.0,  5,'rolled oats,water'),
('Quinoa',                'carbs','vegan','global', 222,8.1,39.4,3.5,5.2,1.6, 13,'quinoa'),
('Whole Wheat Bread',     'carbs','vegan','global', 247,13.2,41.3,3.4,6.0,5.6,472,'whole wheat flour,yeast,salt'),
('Roti (Whole Wheat)',    'carbs','vegan','indian', 120,4.0,22.0,2.5,3.0,0.5,150,'whole wheat flour,water,salt'),
('Idli (2 pieces)',       'carbs','vegan','indian', 116,4.0,23.0,0.4,1.0,0.2,360,'rice,urad dal,water'),
('Dosa (plain)',          'carbs','vegan','indian', 120,2.5,18.0,4.0,1.0,0.5,200,'rice,urad dal,oil'),
('Poha',                  'carbs','vegan','indian', 180,3.5,35.0,2.5,1.5,0.8,120,'flattened rice,onion,mustard seeds'),
('Upma',                  'carbs','vegan','indian', 200,5.0,32.0,5.0,2.0,1.0,250,'semolina,onion,vegetables,oil'),
('Sweet Potato',          'carbs','vegan','global',  86,1.6,20.1,0.1,3.0,4.2, 55,'sweet potato'),
('Barley (cooked)',       'carbs','vegan','global', 193,3.5,44.0,0.7,6.0,0.4,  5,'pearl barley'),
('Corn (boiled)',         'carbs','vegan','global', 132,4.5,25.4,1.8,2.7,5.0, 15,'corn'),
('Bajra Roti',            'carbs','vegan','indian', 110,3.5,21.0,1.5,2.5,0.5, 10,'pearl millet flour,water'),
('Jowar Roti',            'carbs','vegan','indian', 110,3.5,21.0,1.5,2.5,0.5, 10,'sorghum flour,water'),
('Whole Wheat Pasta',     'carbs','vegan','global', 174,7.5,37.0,0.8,6.3,1.5,  6,'whole wheat pasta'),
('Dalia (Broken Wheat)',  'carbs','vegan','indian', 150,5.5,32.0,0.5,4.0,0.8, 10,'broken wheat'),
('Multigrain Bread',      'carbs','vegan','global', 260,12.0,42.0,4.0,7.0,4.5,410,'multigrain flour,seeds,yeast'),
('Millet Khichdi',        'carbs','vegan','indian', 180,7.0,34.0,2.0,3.5,0.5,200,'millet,moong dal,vegetables'),
('Puffed Rice',           'carbs','vegan','indian', 100,2.0,23.0,0.2,0.5,0.3,  5,'puffed rice'),
-- VEGETARIAN PROTEIN (20 items)
('Dal (Red Lentils)',     'veg_protein','vegan','indian', 180,12.0,28.0,2.5,8.0,1.5,120,'red lentils,onion,tomato,spices'),
('Rajma',                 'veg_protein','vegan','indian', 220,15.0,38.0,1.5,9.0,2.0, 80,'kidney beans,onion,tomato,spices'),
('Paneer (grilled)',      'veg_protein','veg', 'indian', 265,18.0,2.0,20.0,0.0,2.5,200,'paneer'),
('Tofu (firm)',           'veg_protein','vegan','global', 144,15.5,3.5,8.7,2.0,1.0, 15,'tofu,soybean'),
('Chole (Chickpea Curry)','veg_protein','vegan','indian', 270,14.5,45.0,4.2,12.5,8.0,400,'chickpeas,onion,tomato,spices'),
('Moong Dal',             'veg_protein','vegan','indian', 147,10.0,25.0,0.8,7.6,1.5, 14,'yellow moong dal,spices'),
('Chana Dal',             'veg_protein','vegan','indian', 164,9.0,27.0,3.0,8.0,4.0,  7,'split chickpeas,spices'),
('Urad Dal',              'veg_protein','vegan','indian', 189,12.0,34.0,0.8,4.4,0.5, 12,'black lentils'),
('Soya Chunks Curry',     'veg_protein','vegan','global', 345,52.4,33.0,0.5,13.0,0.0,  5,'soya nuggets,spices'),
('Edamame',               'veg_protein','vegan','global', 121,11.9,8.9,5.2,5.2,2.2,  6,'edamame'),
('Greek Yogurt (plain)',  'veg_protein','veg', 'global', 100,17.0,6.0,0.7,0.0,4.0, 36,'strained yogurt'),
('Cottage Cheese',        'veg_protein','veg', 'global',  98,11.1,3.4,4.3,0.0,2.7,364,'low fat cottage cheese'),
('Peanut Butter',         'veg_protein','vegan','global', 188,8.0,7.0,16.0,2.0,3.4,147,'roasted peanuts,salt'),
('Tempeh',                'veg_protein','vegan','global', 193,19.0,9.4,10.8,0.0,0.0,  9,'fermented soybeans'),
('Moong Dal Sprouts',     'veg_protein','vegan','indian',  60,4.5,9.0,0.4,2.5,1.5, 10,'sprouted moong beans'),
('Boiled Egg',            'veg_protein','veg', 'global',  78,6.3,0.6,5.3,0.0,0.6, 62,'egg'),
('Hummus',                'veg_protein','vegan','global', 166,7.9,14.3,9.6,6.0,0.0,300,'chickpeas,tahini,lemon,garlic'),
('Mixed Dals',            'veg_protein','vegan','indian', 165,10.5,27.0,2.0,7.0,1.0,180,'mixed lentils,spices'),
('Tofu Scramble',         'veg_protein','vegan','global', 120,10.0,5.0,6.0,1.5,1.0,200,'tofu,turmeric,vegetables'),
('Paneer Bhurji',         'veg_protein','veg', 'indian', 220,14.0,5.0,16.0,1.0,3.0,350,'scrambled paneer,onion,tomato,spices'),
-- NON-VEG PROTEIN (15 items)
('Grilled Chicken Breast','nonveg_protein','nonveg','global',165,31.0,0.0,3.6,0.0,0.0, 74,'chicken breast,herbs'),
('Chicken Curry',         'nonveg_protein','nonveg','indian',240,25.0,5.0,14.0,1.0,2.0,550,'chicken,onion,tomato,spices'),
('Baked Salmon',          'nonveg_protein','nonveg','global',208,28.0,0.0,10.0,0.0,0.0, 59,'salmon fillet,herbs,lemon'),
('Tuna (canned)',         'nonveg_protein','nonveg','global',128,28.0,0.0,1.0,0.0,0.0,384,'tuna,water'),
('Egg Omelette (2 eggs)', 'nonveg_protein','nonveg','global',154,10.3,1.0,12.0,0.0,1.0,342,'eggs,oil,salt'),
('Fish Curry',            'nonveg_protein','nonveg','indian',220,22.0,8.0,12.0,1.0,2.0,480,'fish,onion,tomato,coconut,spices'),
('Egg White Omelette',    'nonveg_protein','nonveg','global', 52,11.0,0.2,0.2,0.0,0.0,166,'egg whites,salt'),
('Grilled Fish',          'nonveg_protein','nonveg','global',175,25.0,0.0,8.0,0.0,0.0, 80,'fish fillet,herbs,lemon,oil'),
('Chicken Clear Soup',    'nonveg_protein','nonveg','global',120,12.0,9.0,3.0,1.0,2.0,920,'chicken,vegetables,broth'),
('Mutton Curry',          'nonveg_protein','nonveg','indian',280,22.0,4.0,20.0,1.0,2.0,420,'mutton,onion,tomato,spices'),
('Grilled Prawns',        'nonveg_protein','nonveg','global', 99,24.0,0.0,0.3,0.0,0.0,111,'prawns,garlic,herbs,lemon'),
('Turkey Breast',         'nonveg_protein','nonveg','global',189,28.0,0.0,8.0,0.0,0.0, 70,'turkey breast'),
('Sardines (canned)',     'nonveg_protein','nonveg','global',208,24.6,0.0,11.4,0.0,0.0,465,'sardines,olive oil'),
('Chicken Tikka',         'nonveg_protein','nonveg','indian',180,28.0,4.0,6.0,0.5,2.0,380,'chicken,yogurt,tandoori spices'),
('Chicken Keema',         'nonveg_protein','nonveg','indian',210,22.0,6.0,11.0,1.0,2.0,360,'minced chicken,onion,spices'),
-- VEGETABLES (20 items)
('Spinach (cooked)',      'vegetable','vegan','global', 41,5.4,6.8,0.5,4.3,0.4,126,'spinach'),
('Broccoli (steamed)',    'vegetable','vegan','global', 55,3.7,11.2,0.6,5.1,2.6, 33,'broccoli'),
('Cauliflower sabzi',     'vegetable','vegan','indian', 65,3.0,10.0,2.0,3.0,2.0,200,'cauliflower,onion,spices,oil'),
('Cabbage (cooked)',      'vegetable','vegan','global', 25,1.3,5.8,0.1,2.5,3.2, 18,'cabbage'),
('Tomato (raw)',          'vegetable','vegan','global', 18,0.9,3.9,0.2,1.2,2.6,  5,'tomato'),
('Cucumber (raw)',        'vegetable','vegan','global', 16,0.7,3.6,0.1,0.5,1.7,  2,'cucumber'),
('Carrot (raw)',          'vegetable','vegan','global', 41,0.9,9.6,0.2,2.8,4.7, 69,'carrot'),
('Bell Pepper (mixed)',   'vegetable','vegan','global', 31,1.0,6.0,0.3,2.1,4.2,  4,'red,yellow,green pepper'),
('Karela (Bitter Gourd)', 'vegetable','vegan','indian', 17,1.0,3.7,0.2,2.6,1.7, 14,'bitter gourd,oil,spices'),
('Lauki (Bottle Gourd)',  'vegetable','vegan','indian', 14,0.6,3.4,0.0,0.5,1.5,  2,'bottle gourd,spices'),
('Palak Paneer',          'vegetable','veg', 'indian',180,10.0,7.0,13.0,3.0,2.0,400,'spinach,paneer,onion,tomato,spices'),
('Bhindi (Okra)',         'vegetable','vegan','indian', 65,2.5,10.0,2.5,3.2,2.5,150,'okra,onion,spices,oil'),
('Mushroom (sauteed)',    'vegetable','vegan','global', 35,3.5,4.5,0.8,1.5,2.0,  8,'mushrooms,garlic,oil'),
('Zucchini (grilled)',    'vegetable','vegan','global', 25,1.5,4.0,0.5,1.5,2.5, 10,'zucchini,herbs,oil'),
('Green Beans sabzi',     'vegetable','vegan','indian', 55,2.0,9.0,1.5,3.5,3.0,120,'french beans,onion,spices'),
('Matar (Green Peas)',    'vegetable','vegan','indian', 81,5.4,14.5,0.4,5.1,5.7,  5,'green peas'),
('Baingan Bharta',        'vegetable','vegan','indian', 90,2.0,10.0,5.0,3.0,4.0,200,'roasted eggplant,onion,tomato,spices'),
('Methi Sabzi',           'vegetable','vegan','indian', 65,4.0,8.0,2.5,4.0,0.5,150,'fenugreek leaves,onion,spices'),
('Pumpkin Sabzi',         'vegetable','vegan','indian', 55,1.5,12.0,1.0,2.5,4.0,100,'pumpkin,spices,oil'),
('Radish Salad',          'vegetable','vegan','indian', 20,0.7,4.0,0.1,1.5,2.5, 20,'radish,lemon,salt,coriander'),
-- FRUITS (15 items)
('Apple (medium)',        'fruit','vegan','global', 95,0.5,25.0,0.3,4.4,19.0,  2,'apple'),
('Banana (medium)',       'fruit','vegan','global',105,1.3,27.0,0.4,3.1,14.4,  1,'banana'),
('Orange (medium)',       'fruit','vegan','global', 62,1.2,15.4,0.2,3.1,12.2,  0,'orange'),
('Papaya (1 cup)',        'fruit','vegan','global', 59,0.9,15.0,0.1,2.5,11.0,  8,'papaya'),
('Guava (medium)',        'fruit','vegan','global', 68,2.6,14.3,1.0,5.4,8.9,  2,'guava'),
('Pomegranate',           'fruit','vegan','global', 83,1.7,18.7,1.2,4.0,13.7,  3,'pomegranate'),
('Mango (small)',         'fruit','vegan','indian', 99,1.4,24.7,0.6,2.6,22.5,  1,'mango'),
('Watermelon (1 cup)',    'fruit','vegan','global', 30,0.6,7.6,0.2,0.4,6.2,  1,'watermelon'),
('Grapes (1 cup)',        'fruit','vegan','global',104,1.1,27.3,0.2,1.4,23.4,  3,'grapes'),
('Kiwi (medium)',         'fruit','vegan','global', 61,1.1,14.7,0.5,3.0,9.0,  3,'kiwi'),
('Strawberries (1 cup)', 'fruit','vegan','global', 32,0.7,7.7,0.3,2.0,4.9,  1,'strawberries'),
('Pear (medium)',         'fruit','vegan','global',101,0.6,27.1,0.2,5.5,17.4,  2,'pear'),
('Avocado (half)',        'fruit','vegan','global',120,1.5,6.4,11.0,5.0,0.2,  5,'avocado'),
('Dates (2 pieces)',      'fruit','vegan','global', 83,0.7,22.4,0.0,1.6,18.5,  1,'medjool dates'),
('Jamun (1 cup)',         'fruit','vegan','indian', 62,0.7,14.0,0.2,0.6,14.0, 26,'Indian blackberry'),
-- SNACKS (10 items)
('Roasted Chana',         'snack','vegan','indian',120,7.0,20.0,2.0,5.0,2.0,  5,'roasted chickpeas'),
('Mixed Nuts (25g)',      'snack','vegan','global',173,4.3,7.9,15.5,1.8,1.7, 66,'almonds,cashews,walnuts'),
('Dhokla (2 pieces)',     'snack','vegan','indian',120,5.0,20.0,3.0,2.0,2.0,400,'chickpea flour,yogurt,spices'),
('Cucumber Raita',        'snack','veg', 'indian', 70,4.0,8.0,2.0,0.5,5.0,120,'yogurt,cucumber,cumin,salt'),
('Fruit Chaat',           'snack','vegan','indian', 90,1.5,21.0,0.5,3.0,15.0,200,'mixed fruits,chaat masala'),
('Roasted Peanuts (25g)', 'snack','vegan','global',170,7.7,6.1,14.7,2.4,1.3,  2,'peanuts'),
('Makhana (Fox Nuts)',    'snack','vegan','indian',105,3.8,21.4,0.1,0.4,0.0,  1,'lotus seeds'),
('Whole Grain Crackers',  'snack','vegan','global',120,3.0,22.0,3.0,3.0,2.0,180,'whole grain flour,seeds'),
('Chaas (Buttermilk)',    'snack','veg', 'indian', 45,3.5,7.0,0.5,0.0,5.0,120,'yogurt,water,cumin,salt'),
('Poha Chivda',           'snack','vegan','indian',140,3.0,25.0,4.0,1.5,2.0,250,'flattened rice,peanuts,spices');
```

---

## Section 5 — Development Environment Setup

### 5.1 Install Node.js v18+

**Windows:** Download LTS from https://nodejs.org, run installer, verify:
```bash
node -v    # Expected: v18.x.x or higher
npm -v     # Expected: 9.x.x or higher
```

**Mac:**
```bash
brew install node
node -v && npm -v
```

**Linux:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
node -v && npm -v
```

### 5.2 Install Python 3.10+

**Windows:** Download from https://python.org/downloads — check **"Add Python to PATH"**
```bash
python --version   # Expected: Python 3.10+
pip --version
```

**Mac:**
```bash
brew install python@3.11
python3 --version
```

**Linux:**
```bash
sudo apt install python3.11 python3.11-venv python3-pip -y
python3 --version
```

### 5.3 Install Git and VS Code

**Git:**
```bash
# Mac: brew install git
# Linux: sudo apt install git -y
# Windows: download from git-scm.com/download/win
git --version
```

**VS Code:** Download from https://code.visualstudio.com and install these extensions: ESLint, Prettier, Tailwind CSS IntelliSense, Python, REST Client.

---

## Section 6 — Project Folder Structure

```bash
mkdir mealithic && cd mealithic
git init
echo "# Mealithic - AI Nutrition Planning System" > README.md

mkdir frontend backend ml-service datasets docs scripts

# Create .gitignore
cat > .gitignore << 'EOF'
node_modules/
.env
.env.local
.env.production
__pycache__/
*.pyc
venv/
.venv/
.next/
dist/
out/
*.pkl
*.joblib
.DS_Store
Thumbs.db
*.log
EOF
```

---

## Section 7 — Backend Setup

### 7.1 Initialize and Install Dependencies

```bash
cd backend
npm init -y

# Core server + Supabase
npm install express cors dotenv @supabase/supabase-js

# Gemini AI (free replacement for OpenAI)
npm install @google/generative-ai

# Utilities
npm install axios express-validator
npm install --save-dev nodemon

cd ..
```

### 7.2 Create Backend Folder Structure

```bash
cd backend
mkdir -p src/controllers src/routes src/services src/middleware src/config
cd ..
```

### 7.3 Environment Configuration

Create `backend/.env`:

```env
# ── Supabase ──────────────────────────────────────────────────────────────────
# Get from: Supabase Dashboard → Project Settings → API
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-service-role-key

# ── Gemini AI (FREE) ──────────────────────────────────────────────────────────
# Get free API key from: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=AIzaSy...your-gemini-api-key

# ── ML Service ────────────────────────────────────────────────────────────────
ML_SERVICE_URL=http://localhost:8000

# ── Server ────────────────────────────────────────────────────────────────────
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

### 7.4 Update package.json Scripts

Open `backend/package.json`, find `"scripts"` and replace:

```json
"scripts": {
  "start": "node src/app.js",
  "dev":   "nodemon src/app.js"
},
```

### 7.5 Create Supabase Admin Client

Create `backend/src/config/supabase.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');

// SERVICE_ROLE key — bypasses RLS — backend only, NEVER expose in frontend
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

module.exports = { supabase };
```

### 7.6 Create Main Server File

Create `backend/src/app.js`:

```javascript
const express        = require('express');
const cors           = require('cors');
require('dotenv').config();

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

app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL || 'https://your-app.vercel.app'
    : 'http://localhost:3000',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth',       authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/meals',      mealRoutes);
app.use('/api/swap',       swapRoutes);
app.use('/api/recipes',    recipeRoutes);
app.use('/api/chatbot',    chatbotRoutes);
app.use('/api/ml',         mlRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/temporary',  temporaryRoutes);

app.get('/health', (req, res) => res.json({
  status: 'ok', service: 'mealithic-backend',
  timestamp: new Date().toISOString(), environment: process.env.NODE_ENV
}));

app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} not found` }));
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Mealithic backend running on port ${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health\n`);
});

module.exports = app;
```

---

## Section 8 — Authentication Middleware

Supabase handles all signup and login on the frontend. The backend only verifies incoming JWTs.

Create `backend/src/middleware/authMiddleware.js`:

```javascript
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
```

---

## Section 9 — All Backend Route Files

### 9.1 Auth Routes

Create `backend/src/routes/authRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');

router.get('/me', protect, (req, res) => {
  res.json({ user_id: req.user.id, email: req.user.email, created: req.user.created_at });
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

router.post('/profile', protect, async (req, res) => {
  const userId = req.user.id;
  const { full_name, age, gender, height_cm, weight_kg, activity_level, goal } = req.body;

  if (!age || !gender || !height_cm || !weight_kg || !activity_level || !goal) {
    return res.status(400).json({ error: 'All fields required: age, gender, height_cm, weight_kg, activity_level, goal' });
  }

  const heightM = height_cm / 100;
  const bmi = parseFloat((weight_kg / (heightM * heightM)).toFixed(1));

  const { error } = await supabase.from('user_profiles').upsert({
    id: userId, full_name, age: parseInt(age), gender,
    height_cm: parseFloat(height_cm), weight_kg: parseFloat(weight_kg),
    activity_level, goal, bmi, updated_at: new Date().toISOString()
  });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Health profile saved', bmi });
});

router.post('/preferences', protect, async (req, res) => {
  const { diet_style, cuisine, meal_frequency, cooking_time } = req.body;
  const { error } = await supabase.from('user_profiles').update({
    diet_style, cuisine, meal_frequency: parseInt(meal_frequency) || 3,
    cooking_time, updated_at: new Date().toISOString()
  }).eq('id', req.user.id);

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Preferences saved' });
});

router.post('/conditions', protect, async (req, res) => {
  const { conditions } = req.body;
  await supabase.from('user_conditions').delete().eq('user_id', req.user.id);

  if (conditions && conditions.length > 0) {
    const rows = conditions.map(c => ({
      user_id: req.user.id, condition_id: parseInt(c.condition_id), severity: c.severity || 'moderate'
    }));
    const { error } = await supabase.from('user_conditions').insert(rows);
    if (error) return res.status(500).json({ error: error.message });
  }

  res.json({ success: true, message: `${conditions?.length || 0} conditions saved` });
});

router.post('/complete', protect, async (req, res) => {
  const { error } = await supabase.from('user_profiles')
    .update({ onboarding_done: true, updated_at: new Date().toISOString() })
    .eq('id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Onboarding complete' });
});

router.get('/profile', protect, async (req, res) => {
  const { data, error } = await supabase.from('user_profiles').select('*').eq('id', req.user.id).single();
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

router.post('/generate', protect, async (req, res) => {
  try {
    const result = await generateMealPlan(req.user.id);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Meal generation error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/weekly', protect, async (req, res) => {
  const { data, error } = await supabase.from('meal_plans')
    .select('*, meal_plan_items(*, meals(*))')
    .eq('user_id', req.user.id)
    .order('created_at', { ascending: false })
    .limit(1).single();

  if (error) return res.status(404).json({ error: 'No meal plan found. Generate one first.' });
  res.json(data);
});

router.get('/history', protect, async (req, res) => {
  const { data, error } = await supabase.from('meal_plans')
    .select('plan_id, start_date, end_date, calorie_target, created_at')
    .eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.post('/feedback', protect, async (req, res) => {
  const { meal_id, action } = req.body;
  if (!['liked','disliked','swapped'].includes(action)) {
    return res.status(400).json({ error: 'action must be: liked, disliked, or swapped' });
  }
  const { error } = await supabase.from('user_meal_feedback')
    .insert({ user_id: req.user.id, meal_id: parseInt(meal_id), action });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true });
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

router.post('/meal', protect, async (req, res) => {
  try {
    const constraints = await buildConstraints(req.user.id);
    const { data: profile } = await supabase.from('user_profiles').select('diet_style, cuisine').eq('id', req.user.id).single();
    const { data: foods } = await supabase.from('foods').select('*').limit(50);

    const filtered = (foods || []).filter(f => {
      const dietOK = profile?.diet_style === 'nonveg' || f.diet_style !== 'nonveg';
      const carbOK = !constraints.carbs_max_g   || f.carbs_g   <= constraints.carbs_max_g;
      const sodOK  = !constraints.sodium_max_mg || f.sodium_mg <= constraints.sodium_max_mg;
      return dietOK && carbOK && sodOK;
    });

    const alternatives = filtered.slice(0, 3).map(f => ({
      food_id: f.food_id, name: f.name, category: f.category,
      calories: f.calories, protein_g: f.protein_g, carbs_g: f.carbs_g,
      fat_g: f.fat_g, fiber_g: f.fiber_g
    }));

    res.json({ alternatives });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/confirm', protect, async (req, res) => {
  const { item_id, new_meal_id } = req.body;
  const { error } = await supabase.from('meal_plan_items')
    .update({ meal_id: parseInt(new_meal_id) }).eq('item_id', parseInt(item_id));
  if (error) return res.status(500).json({ error: error.message });
  await supabase.from('user_meal_feedback').insert({ user_id: req.user.id, meal_id: parseInt(new_meal_id), action: 'swapped' });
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

module.exports = router;
```

### 9.6 Chatbot Routes

Create `backend/src/routes/chatbotRoutes.js`:

```javascript
const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { chat } = require('../services/aiChatService');

router.post('/ask', protect, async (req, res) => {
  const { question } = req.body;
  if (!question || question.trim().length === 0) return res.status(400).json({ error: 'question is required' });
  if (question.length > 500) return res.status(400).json({ error: 'question must be under 500 characters' });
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
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const axios   = require('axios');

const ML_URL = () => process.env.ML_SERVICE_URL || 'http://localhost:8000';

router.post('/predict', protect, async (req, res) => {
  try {
    const { data } = await axios.post(`${ML_URL()}/predict-meal-score`, req.body, { timeout: 5000 });
    res.json(data);
  } catch {
    res.json({ preference_score: 0.5, source: 'fallback' });
  }
});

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

// FOODS
router.get('/foods',    protect, async (req, res) => { const { data, error } = await supabase.from('foods').select('*').order('food_id'); if (error) return res.status(500).json({ error: error.message }); res.json(data); });
router.post('/foods',   protect, async (req, res) => { const { data, error } = await supabase.from('foods').insert(req.body).select().single(); if (error) return res.status(500).json({ error: error.message }); res.status(201).json(data); });
router.put('/foods/:id',protect, async (req, res) => { const { data, error } = await supabase.from('foods').update(req.body).eq('food_id', req.params.id).select().single(); if (error) return res.status(500).json({ error: error.message }); res.json(data); });
router.delete('/foods/:id',protect, async (req, res) => { const { error } = await supabase.from('foods').delete().eq('food_id', req.params.id); if (error) return res.status(500).json({ error: error.message }); res.json({ success: true }); });

// CONDITION RULES
router.get('/condition-rules', protect, async (req, res) => { const { data, error } = await supabase.from('condition_rules').select('*, conditions(name, category)').order('condition_id'); if (error) return res.status(500).json({ error: error.message }); res.json(data); });
router.put('/condition-rule/:id', protect, async (req, res) => { const { data, error } = await supabase.from('condition_rules').update({ rules_json: req.body.rules_json }).eq('rule_id', req.params.id).select().single(); if (error) return res.status(500).json({ error: error.message }); res.json(data); });

// MEAL TEMPLATES
router.get('/meal-templates',  protect, async (req, res) => { const { data, error } = await supabase.from('meal_templates').select('*').order('template_id'); if (error) return res.status(500).json({ error: error.message }); res.json(data); });
router.post('/meal-templates', protect, async (req, res) => { const { data, error } = await supabase.from('meal_templates').insert(req.body).select().single(); if (error) return res.status(500).json({ error: error.message }); res.status(201).json(data); });

// STATS
router.get('/stats', protect, async (req, res) => {
  const [{ count: u }, { count: p }, { count: f }] = await Promise.all([
    supabase.from('user_profiles').select('*', { count: 'exact', head: true }),
    supabase.from('meal_plans').select('*',    { count: 'exact', head: true }),
    supabase.from('foods').select('*',         { count: 'exact', head: true })
  ]);
  res.json({ total_users: u || 0, total_meal_plans: p || 0, total_foods: f || 0 });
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

router.post('/activate', protect, async (req, res) => {
  const { condition_id, duration_days } = req.body;
  if (!condition_id) return res.status(400).json({ error: 'condition_id is required' });

  let days = parseInt(duration_days);
  if (!days) {
    const { data: t } = await supabase.from('temporary_conditions').select('duration_days').eq('condition_id', parseInt(condition_id)).single();
    days = t?.duration_days || 3;
  }

  const activatedAt = new Date();
  const expiresAt   = new Date(activatedAt.getTime() + days * 86400000);

  const { data, error } = await supabase.from('user_temporary_conditions').insert({
    user_id: req.user.id, condition_id: parseInt(condition_id),
    activated_at: activatedAt.toISOString(), expires_at: expiresAt.toISOString()
  }).select().single();

  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: `Recovery mode activated for ${days} days`, expires_at: expiresAt.toISOString(), data });
});

router.get('/active', protect, async (req, res) => {
  const { data, error } = await supabase.from('user_temporary_conditions')
    .select('*, conditions(name, category, description)')
    .eq('user_id', req.user.id).gt('expires_at', new Date().toISOString())
    .order('expires_at', { ascending: true });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

router.delete('/deactivate/:id', protect, async (req, res) => {
  const { error } = await supabase.from('user_temporary_conditions').delete()
    .eq('id', req.params.id).eq('user_id', req.user.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ success: true, message: 'Recovery mode deactivated' });
});

router.get('/list', async (req, res) => {
  const { data, error } = await supabase.from('conditions')
    .select('condition_id, name, description, temporary_conditions(duration_days)')
    .eq('condition_type', 'temporary');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
```

---

## Section 10 — Rule Engine Service

Create `backend/src/services/ruleEngineService.js`:

```javascript
const { supabase } = require('../config/supabase');

function calculateBMR(weight_kg, height_cm, age, gender) {
  const base = (10 * weight_kg) + (6.25 * height_cm) - (5 * age);
  return gender === 'male' ? base + 5 : base - 161;
}

function calculateCalorieTarget(bmr, activity_level, goal) {
  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
  const maintenance = bmr * (factors[activity_level] || 1.375);
  if (goal === 'weight_loss') return Math.round(maintenance * 0.75);
  if (goal === 'muscle_gain') return Math.round(maintenance * 1.10);
  return Math.round(maintenance);
}

function mergeRules(rulesArray) {
  if (!rulesArray || rulesArray.length === 0) return {};
  const merged = {};
  for (const ruleSet of rulesArray) {
    if (!ruleSet || typeof ruleSet !== 'object') continue;
    for (const [key, value] of Object.entries(ruleSet)) {
      if (!(key in merged)) {
        merged[key] = value;
      } else if (key.endsWith('_max') || key.includes('_max_')) {
        merged[key] = Math.min(merged[key], value);       // stricter max
      } else if (key.endsWith('_min') || key.includes('_min_')) {
        merged[key] = Math.max(merged[key], value);       // stricter min
      } else if (typeof value === 'boolean') {
        merged[key] = merged[key] || value;               // OR logic for flags
      } else if (key === 'calorie_deficit_pct') {
        merged[key] = Math.max(merged[key], value);       // higher deficit wins
      }
    }
  }
  return merged;
}

async function buildConstraints(userId) {
  const { data: profile, error: pErr } = await supabase
    .from('user_profiles').select('*').eq('id', userId).single();
  if (pErr || !profile) throw new Error('User profile not found. Please complete onboarding first.');

  const bmr            = calculateBMR(profile.weight_kg, profile.height_cm, profile.age, profile.gender);
  const calorie_target = calculateCalorieTarget(bmr, profile.activity_level, profile.goal);

  const { data: userConditions } = await supabase
    .from('user_conditions')
    .select('severity, conditions(condition_id, name, condition_type, condition_rules(rule_id, severity, rules_json))')
    .eq('user_id', userId);

  const permanentRules = [];
  for (const uc of (userConditions || [])) {
    const allRules = uc.conditions?.condition_rules || [];
    const rule = allRules.find(r => r.severity === uc.severity)
              || allRules.find(r => r.severity === 'moderate')
              || allRules[0];
    if (rule?.rules_json) permanentRules.push(rule.rules_json);
  }

  let merged = mergeRules(permanentRules);

  // Apply temporary condition overrides
  const { data: activeTempConditions } = await supabase
    .from('user_temporary_conditions')
    .select('*, temporary_conditions(rules_json)')
    .eq('user_id', userId).gt('expires_at', new Date().toISOString());

  if (activeTempConditions && activeTempConditions.length > 0) {
    const tempRules = activeTempConditions
      .filter(tc => tc.temporary_conditions?.rules_json)
      .map(tc => tc.temporary_conditions.rules_json);
    merged = { ...merged, ...mergeRules(tempRules) };
  }

  if (profile.goal === 'weight_loss') merged.calorie_deficit_pct = Math.max(merged.calorie_deficit_pct || 0, 20);
  if (profile.goal === 'muscle_gain' && !merged.protein_min_g) merged.protein_min_g = 120;

  const finalConstraints = {
    target_calories: calorie_target, bmr: Math.round(bmr),
    bmi: profile.bmi, goal: profile.goal, diet_style: profile.diet_style,
    ...merged
  };

  await supabase.from('user_nutrition_constraints').upsert({
    user_id: userId, constraints_json: finalConstraints, updated_at: new Date().toISOString()
  });

  return finalConstraints;
}

module.exports = { buildConstraints, calculateBMR, calculateCalorieTarget, mergeRules };
```

---

## Section 11 — Meal Generator Service

Create `backend/src/services/mealGeneratorService.js`:

```javascript
const { supabase } = require('../config/supabase');
const { buildConstraints } = require('./ruleEngineService');
const axios = require('axios');

const ML_URL = () => process.env.ML_SERVICE_URL || 'http://localhost:8000';

async function scoreMealWithML(meal, userProfile) {
  try {
    const { data } = await axios.post(`${ML_URL()}/predict-meal-score`, {
      user_features: { goal: userProfile.goal || 'maintain', diet_style: userProfile.diet_style || 'vegetarian' },
      meal_features: {
        protein: meal.total_protein || 0, carbs: meal.total_carbs || 0,
        fat: meal.total_fat || 0, fiber: meal.total_fiber || 0,
        calories: meal.total_calories || 0, sodium: meal.total_sodium || 0,
        meal_type: meal.meal_type || 'lunch', cuisine: meal.cuisine || 'global'
      }
    }, { timeout: 3000 });
    return data.preference_score || 0.5;
  } catch { return 0.5; }
}

function calculateNutritionScore(meal, constraints) {
  let penalty = 0;
  if (constraints.carbs_max_g   && meal.total_carbs   > constraints.carbs_max_g)   penalty += 0.30;
  if (constraints.sugar_max_g   && meal.total_sugar   > constraints.sugar_max_g)   penalty += 0.20;
  if (constraints.sodium_max_mg && meal.total_sodium  > constraints.sodium_max_mg) penalty += 0.20;
  if (constraints.fat_max_g     && meal.total_fat     > constraints.fat_max_g)     penalty += 0.15;
  if (constraints.fiber_min_g   && meal.total_fiber   < constraints.fiber_min_g)   penalty += 0.10;
  return Math.max(0, 1 - penalty);
}

function foodPassesConstraints(food, constraints) {
  if (constraints.carbs_max_g   && food.carbs_g   > constraints.carbs_max_g   * 0.6) return false;
  if (constraints.sugar_max_g   && food.sugar_g   > constraints.sugar_max_g   * 0.6) return false;
  if (constraints.sodium_max_mg && food.sodium_mg > constraints.sodium_max_mg * 0.5) return false;
  if (constraints.fat_max_g     && food.fat_g     > constraints.fat_max_g     * 0.5) return false;
  if (constraints.protein_max_g && food.protein_g > constraints.protein_max_g * 0.6) return false;
  return true;
}

async function generateMealPlan(userId) {
  const constraints = await buildConstraints(userId);
  const { data: profile } = await supabase.from('user_profiles').select('*').eq('id', userId).single();

  const dietStyle = profile?.diet_style || 'vegetarian';
  const cuisine   = profile?.cuisine    || 'indian';
  const mealFreq  = profile?.meal_frequency || 3;
  const goal      = profile?.goal       || 'maintain';

  const mealTypes = mealFreq >= 4
    ? ['breakfast', 'lunch', 'evening_snack', 'dinner']
    : ['breakfast', 'lunch', 'dinner'];

  const { data: allFoods } = await supabase.from('foods').select('*');

  const filteredFoods = (allFoods || []).filter(food => {
    if (dietStyle === 'vegan'       && food.diet_style !== 'vegan')   return false;
    if (dietStyle === 'vegetarian'  && food.diet_style === 'nonveg')  return false;
    return foodPassesConstraints(food, constraints);
  });

  if (filteredFoods.length === 0) throw new Error('No foods match user constraints. Check condition rules.');

  const endDate = new Date(Date.now() + 7 * 86400000).toISOString();
  const { data: plan, error: planError } = await supabase.from('meal_plans')
    .insert({ user_id: userId, end_date: endDate, calorie_target: constraints.target_calories })
    .select().single();
  if (planError) throw new Error(`Failed to create meal plan: ${planError.message}`);

  const planItems = [];
  const categoryMap = {
    breakfast:      ['carbs', 'veg_protein', 'fruit'],
    morning_snack:  ['snack', 'fruit'],
    lunch:          ['carbs', 'veg_protein', 'nonveg_protein', 'vegetable'],
    evening_snack:  ['snack', 'fruit'],
    dinner:         ['carbs', 'veg_protein', 'nonveg_protein', 'vegetable']
  };

  for (let day = 1; day <= 7; day++) {
    for (const mealType of mealTypes) {
      const preferred = filteredFoods.filter(f => (categoryMap[mealType] || []).includes(f.category));
      const pool = preferred.length >= 3 ? preferred : filteredFoods;
      const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);

      const scored = [];
      for (const food of shuffled) {
        const candidate = {
          name: food.name, meal_type: mealType, total_calories: food.calories,
          total_protein: food.protein_g, total_carbs: food.carbs_g, total_fat: food.fat_g,
          total_fiber: food.fiber_g, total_sugar: food.sugar_g, total_sodium: food.sodium_mg,
          cuisine: food.cuisine, diet_style: food.diet_style, food_ids: String(food.food_id)
        };
        const mlScore        = await scoreMealWithML(candidate, { goal, diet_style: dietStyle });
        const nutritionScore = calculateNutritionScore(candidate, constraints);
        const cuisineScore   = food.cuisine === cuisine ? 1.0 : 0.5;
        candidate.final_score = (0.6 * mlScore) + (0.3 * nutritionScore) + (0.1 * cuisineScore);
        scored.push(candidate);
      }

      const best = scored.reduce((a, b) => a.final_score > b.final_score ? a : b);
      const { final_score, ...mealData } = best;

      const { data: meal, error: mealError } = await supabase.from('meals').insert(mealData).select().single();
      if (mealError) { console.error(`Meal insert failed day ${day} ${mealType}:`, mealError); continue; }

      planItems.push({ plan_id: plan.plan_id, meal_id: meal.meal_id, day_number: day, meal_type: mealType });
    }
  }

  if (planItems.length > 0) {
    await supabase.from('meal_plan_items').insert(planItems);
  }

  console.log(`✅ Meal plan ${plan.plan_id} generated: ${planItems.length} meals`);
  return { plan_id: plan.plan_id, target_calories: constraints.target_calories, meals_generated: planItems.length };
}

module.exports = { generateMealPlan, scoreMealWithML, calculateNutritionScore };
```

---

## Section 12 — AI Services Using Gemini (Free)

> **Why Gemini instead of OpenAI?** Gemini API is free through Google AI Studio with generous rate limits. No billing required. The quality is equivalent for recipe and chatbot use cases.

### 12.1 Get Your Free Gemini API Key

1. Go to **https://aistudio.google.com/app/apikey**
2. Sign in with your Google account
3. Click **"Create API key"**
4. Copy the key (starts with `AIzaSy...`)
5. Add it to `backend/.env`: `GEMINI_API_KEY=AIzaSy...`

> ✅ The key is free. No credit card required.

### 12.2 AI Recipe Generator Service (Gemini + Caching)

Create `backend/src/services/recipeService.js`:

```javascript
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { supabase } = require('../config/supabase');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function generateRecipe(mealId, userId) {
  // 1. Check cache first — avoid calling Gemini twice for the same meal
  const { data: cached } = await supabase
    .from('meal_recipes').select('*').eq('meal_id', mealId).single();

  if (cached) {
    console.log(`Recipe cache hit for meal_id ${mealId}`);
    return cached;
  }

  // 2. Load meal details
  const { data: meal, error: mealError } = await supabase
    .from('meals').select('*').eq('meal_id', mealId).single();
  if (mealError || !meal) throw new Error(`Meal not found: meal_id ${mealId}`);

  // 3. Load user constraints for personalization
  const { data: cr } = await supabase
    .from('user_nutrition_constraints').select('constraints_json').eq('user_id', userId).single();
  const constraints = cr?.constraints_json || {};

  const constraintNotes = [];
  if (constraints.carbs_max_g)   constraintNotes.push(`max ${constraints.carbs_max_g}g carbs`);
  if (constraints.sodium_max_mg) constraintNotes.push(`max ${constraints.sodium_max_mg}mg sodium`);
  if (constraints.sugar_max_g)   constraintNotes.push(`max ${constraints.sugar_max_g}g sugar`);
  if (constraints.fiber_min_g)   constraintNotes.push(`at least ${constraints.fiber_min_g}g fiber`);

  // 4. Build prompt for Gemini
  const prompt = `
You are a medical nutrition expert creating a healthy recipe for a patient.

Meal: ${meal.name}
Cuisine: ${meal.cuisine}
Diet style: ${meal.diet_style}
Type: ${meal.meal_type}
Target calories: ${meal.total_calories} kcal
Target protein: ${meal.total_protein}g
Target carbs: ${meal.total_carbs}g
Target fat: ${meal.total_fat}g
Nutrition constraints: ${constraintNotes.length > 0 ? constraintNotes.join(', ') : 'None'}

Respond ONLY with a valid JSON object in this exact format (no extra text, no markdown):
{
  "ingredients": "Complete ingredient list with quantities",
  "steps": "Step 1: ...\\nStep 2: ...\\nStep 3: ...",
  "health_explanation": "Why this meal benefits the patient's health conditions"
}
`.trim();

  // 5. Call Gemini
  let parsed;
  try {
    const model   = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result  = await model.generateContent(prompt);
    const content = result.response.text().trim();
    // Strip markdown fences if Gemini wraps response
    const cleaned = content.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    parsed = JSON.parse(cleaned);
  } catch (err) {
    console.warn(`Gemini recipe generation failed for meal ${mealId}:`, err.message);
    // Graceful fallback
    parsed = {
      ingredients:        `${meal.name} — fresh ingredients as required`,
      steps:              `Step 1: Prepare all ingredients.\nStep 2: Cook using minimal oil.\nStep 3: Season to taste and serve hot.`,
      health_explanation: `This ${meal.diet_style} meal provides ${meal.total_protein}g protein, ${meal.total_carbs}g carbohydrates, and ${meal.total_fat}g fat per serving.`
    };
  }

  // 6. Cache in database and return
  const { data: saved, error: saveError } = await supabase.from('meal_recipes').insert({
    meal_id:            mealId,
    ingredients:        parsed.ingredients,
    steps:              parsed.steps,
    health_explanation: parsed.health_explanation,
    generated_by_ai:    true
  }).select().single();

  if (saveError) throw new Error(`Failed to cache recipe: ${saveError.message}`);
  return saved;
}

module.exports = { generateRecipe };
```

### 12.3 Nutrition Chatbot Service (Gemini)

Create `backend/src/services/aiChatService.js`:

```javascript
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { supabase } = require('../config/supabase');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function chat(userId, question) {
  // Load user context in parallel
  const [
    { data: profile },
    { data: conditions },
    { data: cr }
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).single(),
    supabase.from('user_conditions').select('*, conditions(name)').eq('user_id', userId),
    supabase.from('user_nutrition_constraints').select('constraints_json').eq('user_id', userId).single()
  ]);

  const conditionNames = (conditions || []).map(uc => uc.conditions?.name).filter(Boolean).join(', ') || 'none reported';
  const constraints    = cr?.constraints_json || {};
  const calorieTarget  = constraints.target_calories || 2000;

  const systemContext = `
You are Mealithic's personalized AI nutrition assistant.

User profile:
- Name: ${profile?.full_name || 'User'}
- Age: ${profile?.age || 'unknown'}, Gender: ${profile?.gender || 'unknown'}
- Height: ${profile?.height_cm || 'unknown'} cm, Weight: ${profile?.weight_kg || 'unknown'} kg
- Goal: ${profile?.goal || 'maintain weight'}
- Activity level: ${profile?.activity_level || 'moderate'}
- Daily calorie target: ${calorieTarget} kcal
- Diet style: ${profile?.diet_style || 'no restriction'}
- Preferred cuisine: ${profile?.cuisine || 'Indian'}
- Medical conditions: ${conditionNames}

Active constraints:
${constraints.carbs_max_g   ? `- Max carbohydrates: ${constraints.carbs_max_g}g/day` : ''}
${constraints.sugar_max_g   ? `- Max sugar: ${constraints.sugar_max_g}g/day` : ''}
${constraints.sodium_max_mg ? `- Max sodium: ${constraints.sodium_max_mg}mg/day` : ''}
${constraints.fat_max_g     ? `- Max fat: ${constraints.fat_max_g}g/day` : ''}
${constraints.fiber_min_g   ? `- Min fiber: ${constraints.fiber_min_g}g/day` : ''}
${constraints.protein_min_g ? `- Min protein: ${constraints.protein_min_g}g/day` : ''}

Guidelines:
- Personalize advice to this specific user's conditions
- Be specific, practical, and evidence-based
- Keep responses under 200 words
- Ensure food suggestions comply with diet style and constraints
- Never diagnose or prescribe medications — you are a nutrition guide only
`.trim();

  const fullPrompt = `${systemContext}\n\nUser question: ${question}`;

  try {
    const model  = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(fullPrompt);
    return {
      answer:  result.response.text(),
      context: { conditions: conditionNames, calorie_target: calorieTarget }
    };
  } catch (err) {
    console.error('Gemini chatbot error:', err.message);
    return {
      answer:  `I'm unable to process your question right now. Based on your profile (${conditionNames}), please follow your prescribed dietary guidelines and consult your nutritionist.`,
      context: { error: true }
    };
  }
}

module.exports = { chat };
```

---

## Section 13 — ML Microservice (Python FastAPI)

### 13.1 Setup

```bash
cd ml-service
python -m venv venv

# Activate:
source venv/bin/activate       # Mac/Linux
# venv\Scripts\activate        # Windows CMD
# .\venv\Scripts\Activate.ps1  # Windows PowerShell

pip install fastapi uvicorn pandas scikit-learn joblib numpy
mkdir app models training data
cd ..
```

Create `ml-service/requirements.txt`:
```
fastapi==0.104.0
uvicorn==0.24.0
pandas==2.1.0
scikit-learn==1.3.0
joblib==1.3.0
numpy==1.24.0
```

### 13.2 Training Script

Create `ml-service/training/train_model.py`:

```python
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score
import joblib
import os

def generate_synthetic_data(n=2000):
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

        nutritious = protein > 15 and calories < 450 and fiber > 3
        low_sodium  = sodium < 400
        goal_match  = (
            (goal == 'weight_loss' and calories < 400) or
            (goal == 'muscle_gain' and protein  > 20) or
            (goal == 'maintain'    and 300 < calories < 550)
        )
        prefer = 1 if (nutritious and low_sodium and goal_match) else 0
        if np.random.random() < 0.10:
            prefer = 1 - prefer   # 10% noise

        data.append({ 'protein': protein, 'carbs': carbs, 'fat': fat, 'fiber': fiber,
                       'calories': calories, 'sodium': sodium, 'meal_type': meal_type,
                       'cuisine': cuisine, 'goal': goal, 'label': prefer })
    return pd.DataFrame(data)

def train():
    print("Generating training data...")
    df = generate_synthetic_data(n=2000)

    le_meal    = LabelEncoder().fit(['breakfast', 'lunch', 'dinner', 'snack'])
    le_cuisine = LabelEncoder().fit(['indian', 'global'])
    le_goal    = LabelEncoder().fit(['weight_loss', 'muscle_gain', 'maintain'])

    df['meal_type_enc'] = le_meal.transform(df['meal_type'])
    df['cuisine_enc']   = le_cuisine.transform(df['cuisine'])
    df['goal_enc']      = le_goal.transform(df['goal'])

    features = ['protein', 'carbs', 'fat', 'fiber', 'calories', 'sodium',
                'meal_type_enc', 'cuisine_enc', 'goal_enc']
    X, y = df[features], df['label']
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    model = RandomForestClassifier(n_estimators=150, max_depth=8, min_samples_leaf=5, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)

    print(f"Model Accuracy: {accuracy_score(y_test, model.predict(X_test)):.3f}")

    models_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
    os.makedirs(models_dir, exist_ok=True)
    joblib.dump(model, os.path.join(models_dir, 'meal_recommendation.pkl'))
    joblib.dump({'meal_type': le_meal, 'cuisine': le_cuisine, 'goal': le_goal},
                os.path.join(models_dir, 'label_encoders.pkl'))
    print("✅ Model saved to models/meal_recommendation.pkl")

if __name__ == '__main__':
    train()
```

Run training:
```bash
cd ml-service/training
python train_model.py
# Expected: Model Accuracy: 0.82+
```

### 13.3 FastAPI Prediction Service

Create `ml-service/app/main.py`:

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Optional
import joblib
import numpy as np
import os

app = FastAPI(title="Mealithic ML Service", version="1.0.0")

BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH   = os.path.join(BASE_DIR, '..', 'models', 'meal_recommendation.pkl')
ENCODER_PATH = os.path.join(BASE_DIR, '..', 'models', 'label_encoders.pkl')

model = encoders = None
try:
    model    = joblib.load(MODEL_PATH)
    encoders = joblib.load(ENCODER_PATH)
    print(f"✅ ML model loaded")
except Exception as e:
    print(f"⚠️  Model not loaded: {e}")
    print("   Run: cd ml-service/training && python train_model.py")

class UserFeatures(BaseModel):
    goal:       str   = Field(default='maintain')
    diet_style: Optional[str] = Field(default='vegetarian')

class MealFeatures(BaseModel):
    protein:   float = Field(..., ge=0)
    carbs:     float = Field(..., ge=0)
    fat:       float = Field(..., ge=0)
    fiber:     float = Field(default=0, ge=0)
    calories:  float = Field(..., gt=0)
    sodium:    float = Field(default=0, ge=0)
    meal_type: str   = Field(default='lunch')
    cuisine:   str   = Field(default='global')

class PredictRequest(BaseModel):
    user_features: UserFeatures
    meal_features: MealFeatures

@app.get('/health')
def health():
    return { 'status': 'ok' if model else 'degraded', 'model_loaded': model is not None, 'service': 'mealithic-ml' }

@app.post('/predict-meal-score')
def predict(request: PredictRequest):
    if model is None:
        return { 'preference_score': 0.5, 'source': 'fallback' }
    try:
        mf = request.meal_features
        uf = request.user_features
        types   = ['breakfast', 'lunch', 'dinner', 'snack']
        cuisines = ['indian', 'global']
        goals   = ['weight_loss', 'muscle_gain', 'maintain']
        features = np.array([[
            mf.protein, mf.carbs, mf.fat, mf.fiber, mf.calories, mf.sodium,
            types.index(mf.meal_type)   if mf.meal_type in types    else 1,
            cuisines.index(mf.cuisine)  if mf.cuisine  in cuisines  else 1,
            goals.index(uf.goal)        if uf.goal     in goals     else 2
        ]])
        prob = model.predict_proba(features)[0]
        return { 'preference_score': round(float(prob[1]) if len(prob) > 1 else 0.5, 3), 'source': 'model' }
    except Exception as e:
        print(f"Prediction error: {e}")
        return { 'preference_score': 0.5, 'source': 'fallback' }
```

---

## Section 14 — Frontend Setup (Manual)

### 14.1 Initialize Next.js

```bash
cd mealithic
npx create-next-app@latest frontend --typescript --tailwind --app --no-git
cd frontend
```

Choose: TypeScript ✅ ESLint ✅ Tailwind ✅ `src/` directory ✅ App Router ✅

### 14.2 Install Dependencies

```bash
npm install @supabase/supabase-js axios recharts lucide-react
npm install @radix-ui/react-dialog @radix-ui/react-progress @radix-ui/react-tabs

npx shadcn-ui@latest init
# Choose: Default style, Slate, Yes to CSS variables

npx shadcn-ui@latest add button card input label badge dialog progress tabs select
```

### 14.3 Environment File

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...your-anon-key
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 14.4 Supabase Browser Client

Create `frontend/src/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnon) {
  throw new Error('Missing Supabase environment variables. Check .env.local');
}

const supabase = createClient(supabaseUrl, supabaseAnon, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

export default supabase;
```

### 14.5 Auth Helper Functions

Create `frontend/src/lib/auth.ts`:

```typescript
import supabase from './supabase';

export async function signUp(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { data: { full_name: fullName } }
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}
```

### 14.6 Backend API Service Layer

Create `frontend/src/services/api.ts`:

```typescript
import axios from 'axios';
import supabase from '@/lib/supabase';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  timeout: 30000
});

// Auto-attach Supabase JWT to every backend request
api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const getMe = () => api.get('/auth/me');

// Onboarding
export const saveProfile     = (data: any) => api.post('/onboarding/profile',     data);
export const savePreferences = (data: any) => api.post('/onboarding/preferences', data);
export const saveConditions  = (data: any) => api.post('/onboarding/conditions',  data);
export const completeOnboard = ()          => api.post('/onboarding/complete');
export const getProfile      = ()          => api.get('/onboarding/profile');

// Meals
export const generateMealPlan = ()          => api.post('/meals/generate');
export const getWeeklyPlan    = ()          => api.get('/meals/weekly');
export const getMealHistory   = ()          => api.get('/meals/history');
export const submitFeedback   = (data: any) => api.post('/meals/feedback', data);

// Swap
export const getSwapOptions = (data: any) => api.post('/swap/meal',    data);
export const confirmSwap    = (data: any) => api.post('/swap/confirm', data);

// Recipes
export const generateRecipe = (meal_id: number) => api.post('/recipes/generate', { meal_id });

// Chatbot
export const askChatbot = (question: string) => api.post('/chatbot/ask', { question });

// Temporary conditions
export const listTempConditions      = ()           => api.get('/temporary/list');
export const getActiveTempConditions = ()           => api.get('/temporary/active');
export const activateTempCondition   = (data: any)  => api.post('/temporary/activate', data);
export const deactivateTempCondition = (id: number) => api.delete(`/temporary/deactivate/${id}`);

// Admin
export const adminGetFoods            = ()                      => api.get('/admin/foods');
export const adminAddFood             = (data: any)             => api.post('/admin/foods', data);
export const adminUpdateFood          = (id: number, data: any) => api.put(`/admin/foods/${id}`, data);
export const adminDeleteFood          = (id: number)            => api.delete(`/admin/foods/${id}`);
export const adminGetConditionRules   = ()                      => api.get('/admin/condition-rules');
export const adminUpdateConditionRule = (id: number, data: any) => api.put(`/admin/condition-rule/${id}`, data);
export const adminGetStats            = ()                      => api.get('/admin/stats');

export default api;
```

---

## Section 15 — UI Development Using Vibe Coder

> Vibe Coder tools (v0.dev, bolt.new, Lovable) generate complete UI code from text prompts.
> **How to use:** Go to v0.dev (free tier) → click New Project → paste one prompt → download the code → place it in the matching file.
> After generating, replace mock/hardcoded data with real API calls from `api.ts`.

### Prompt 1 — Landing Page

```
Create a modern health-tech landing page for Mealithic — an AI-powered medical nutrition planning system.

Design:
- Primary color: #22C55E (green), background: #F8FAFC
- Font: Poppins for headings, Inter for body
- Full responsive layout

Sections:
1. Navbar: Logo "Mealithic", links: Product, Conditions, Recipes, Docs, Login, "Get Started" button
2. Hero: Headline "AI-Powered Nutrition Plans Built Around Your Health", subheadline "Personalized diet plans designed for your medical conditions, lifestyle, and nutrition goals.", two CTA buttons: "Get Started" (green) and "View Demo" (outlined), dashboard screenshot placeholder on right
3. Problem section: "Why Most Diet Apps Fail" — 4 cards: Ignore Medical Conditions, No Nutritional Deficiency Check, Generic Plans, No Lifestyle Adaptation
4. Solution section: "Meet Mealithic" — 5 feature cards with icons: Medical Rule Engine, AI Meal Recommendations, Smart Meal Swapping, AI Recipe Generator, Nutrition Insights
5. How It Works: numbered steps: 1 Create health profile, 2 Select medical conditions, 3 System generates rules, 4 AI creates personalized meals, 5 Smart recommendations adapt
6. Example meal plan card showing Monday: Breakfast Vegetable Oats Bowl, Lunch Dal Brown Rice, Dinner Paneer Spinach Chapati, Snack Greek Yogurt
7. CTA section: "Start Your Personalized Nutrition Journey", "Get Started" button
8. Footer with links

Framework: Next.js + Tailwind CSS
```

**Place generated code in:** `frontend/src/app/page.tsx`

---

### Prompt 2 — Login Page

```
Create a clean login page for Mealithic health app.

Layout: centered card on light green/white background

Card contains:
- "Mealithic" logo at top with green leaf icon
- Title: "Welcome Back"
- Subtitle: "Sign in to your nutrition plan"
- Email input with label
- Password input with label (with show/hide toggle)
- "Remember me" checkbox
- "Forgot password?" link
- "Sign In" button (green, full width)
- Divider: "or"
- "Continue with Google" button (outlined)
- Footer text: "Don't have an account? Sign up"

Color scheme: #22C55E primary green, white card, #F8FAFC background
Framework: Next.js + Tailwind CSS + shadcn/ui
```

**Place in:** `frontend/src/app/login/page.tsx`

**Wire it up:**
```typescript
import { signIn } from '@/lib/auth';

const handleLogin = async (email: string, password: string) => {
  try {
    await signIn(email, password);
    router.push('/dashboard');
  } catch (err) {
    setError('Invalid email or password');
  }
};
```

---

### Prompt 3 — Signup Page

```
Create a signup page for Mealithic medical nutrition app.

Layout: centered card, light background

Card contains:
- "Mealithic" logo at top
- Title: "Create Your Account"
- Subtitle: "Start your personalized nutrition journey"
- Full Name input
- Email input
- Password input (show/hide, min 8 chars hint)
- Confirm Password input
- "Create Account" button (green, full width)
- Divider: "or"
- "Continue with Google" button
- Footer: "Already have an account? Sign in"
- Terms note: "By signing up, you agree to our Terms and Privacy Policy"

Color scheme: #22C55E primary, white card, #F8FAFC background
Framework: Next.js + Tailwind CSS + shadcn/ui
```

**Place in:** `frontend/src/app/signup/page.tsx`

**Wire it up:**
```typescript
import { signUp } from '@/lib/auth';

const handleSignup = async (name: string, email: string, password: string) => {
  await signUp(email, password, name);
  router.push('/onboarding');
};
```

---

### Prompt 4 — Onboarding Wizard (9 Steps)

```
Create a multi-step onboarding form for Mealithic medical nutrition app.

9 steps total with a progress bar showing current step.

Step 1 — Account Details: Show welcome message and basic account confirmation
Step 2 — Body Metrics: Age (number), Gender (radio: Male/Female/Other), Height (cm input with unit toggle), Weight (kg input). Show real-time BMI calculation below.
Step 3 — Health Goal: Large card selection grid — "Lose Weight", "Maintain Weight", "Gain Muscle", "Improve Health", "Manage Condition". Each card has an icon and description.
Step 4 — Medical Categories: Checkbox card grid with 6 categories: Metabolic Disorders, Cardiovascular, Digestive Health, Kidney & Liver, Hormonal Health, Nutrient Deficiencies
Step 5 — Condition Selection: Expandable lists per selected category, 4 conditions each with checkboxes
Step 6 — Severity Assessment: For each selected condition, show severity selector (Mild / Moderate / Severe / Not Sure)
Step 7 — Temporary Conditions: Optional selection — Diarrhea, Constipation, Fever, Cold/Flu, Food Poisoning, Dehydration. Note: "These apply recovery diets temporarily."
Step 8 — Lifestyle & Diet: Activity level (4 cards), Diet type (5 cards: No restriction/Vegetarian/Vegan/Eggetarian/Pescatarian), Cooking time preference, Allergies (checkboxes)
Step 9 — Review & Confirm: Summary of all inputs with "Edit" buttons per section, large "Generate My Meal Plan" button

Design: progress bar top, Previous/Next buttons bottom, teal/green theme
Framework: Next.js + Tailwind CSS + shadcn/ui
```

**Place in:** `frontend/src/app/onboarding/page.tsx`

**Wire key steps:**
```typescript
// On step 2-3 completion:
await saveProfile({ age, gender, height_cm, weight_kg, activity_level, goal });
await savePreferences({ diet_style, cuisine, meal_frequency });
// On step 5-6 completion:
await saveConditions({ conditions: selectedConditions });
// On final confirm:
await completeOnboard();
const { data } = await generateMealPlan();
router.push('/dashboard');
```

---

### Prompt 5 — User Dashboard

```
Create a nutrition planning dashboard for Mealithic.

Layout: Left sidebar (220px) + main content area

Sidebar links (with icons): Dashboard, My Meal Plan, Recipes, Nutrition Insights, AI Assistant, Temporary Conditions, Settings. User avatar and name at bottom.

Main dashboard:
1. Header: "Good morning, [Name]! Here is your plan for today." with current date
2. Stats row (4 cards): Calorie Target 1900 kcal, Protein 85g, Carbohydrates 210g, Fat 60g — each with icon and colored accent
3. Calorie progress: large circular gauge showing 1340/1900 kcal consumed
4. Today's meals (4 cards in grid): Breakfast / Lunch / Dinner / Snack — each shows meal name, calorie count, "View Recipe" and "Swap" buttons
5. Macro progress bars: Protein 45/85g (blue), Carbs 140/210g (green), Fat 38/60g (orange)
6. Weekly overview: 7-column grid, each day shows total calories vs target
7. Active conditions badges: e.g., "Type 2 Diabetes", "Hypertension" in colored badges

Design: teal #0D9488 and green #22C55E accents, white cards, #F8FAFC background
Framework: Next.js + Tailwind CSS + Recharts
```

**Place in:** `frontend/src/app/dashboard/page.tsx`

**Wire it:**
```typescript
const { data } = await getWeeklyPlan();
// Map data.meal_plan_items to today's meals
// Display data.calorie_target in stats cards
```

---

### Prompt 6 — Weekly Meal Plan Page

```
Create a weekly meal plan page for Mealithic nutrition app.

Layout: full page with sidebar (same as dashboard)

Top section: 7-day tab strip (Mon Tue Wed Thu Fri Sat Sun), currently selected day highlighted

Selected day content: 4 meal cards in a 2x2 grid

Each meal card contains:
- Meal type badge (BREAKFAST / LUNCH / DINNER / SNACK)
- Meal name in bold (e.g., "Dal + Brown Rice + Spinach")
- Nutrition chips: 450 kcal, 25g protein, 68g carbs, 12g fat
- "View Recipe" button → opens recipe modal
- "Swap Meal" button → opens swap panel

Recipe Modal (dialog):
- Meal name as title
- Ingredients section with bullet list
- Cooking Steps as numbered list
- Health Benefits section with green background
- Close button

Swap Panel (slide-in from right):
- Title "Choose an Alternative"
- 3 alternative meal cards each with nutrition info and "Select This Meal" button

Design: green and white, shadcn/ui components, smooth transitions
Framework: Next.js + Tailwind CSS + shadcn/ui
```

**Place in:** `frontend/src/app/meal-plan/page.tsx`

**Wire it:**
```typescript
// On "View Recipe" click:
const { data: recipe } = await generateRecipe(meal.meal_id);
// On "Swap Meal" click:
const { data } = await getSwapOptions({ meal_type: 'lunch', plan_id });
// On "Select This Meal":
await confirmSwap({ item_id, new_meal_id });
```

---

### Prompt 7 — Nutrition Charts Page

```
Create a nutrition insights and analytics page for Mealithic.

Layout: same sidebar as dashboard

Charts section:
1. Calorie Trend (line chart, 7 days): daily calories consumed vs target line (1900 kcal). X-axis: Mon-Sun, Y-axis: 0-2500 kcal
2. Macro Distribution (donut chart): Protein 28%, Carbs 55%, Fat 17% — with legend
3. Weekly Nutrition Bar Chart: grouped bars per day showing protein, carbs, fat in different colors
4. Goal Progress card: large circular percentage gauge "78% of weekly goal achieved"

Info cards row:
- Active Nutrition Constraints: list of limits (Sodium ≤ 1500mg, Carbs ≤ 180g, etc.)
- Nutrient Checklist: Fiber ✓, Vitamin C ✓, Protein ✓, Iron ✗ with colored indicators
- Weekly Insight: "Your protein intake increased by 18% this week. Great progress!"

Design: teal/green accents, Recharts library, white cards
Framework: Next.js + Tailwind CSS + Recharts
```

**Place in:** `frontend/src/app/insights/page.tsx`

---

### Prompt 8 — AI Nutrition Chatbot Page

```
Create a full-page AI nutrition chatbot interface for Mealithic.

Layout: same sidebar, full-height chat area on right

Header: "AI Nutrition Assistant" title, robot/sparkle icon, subtitle "Powered by Gemini"

Chat area:
- Scrollable message container
- User messages: right-aligned, green (#22C55E) bubble, white text
- Bot messages: left-aligned, white bubble with soft shadow, avatar icon
- Typing indicator: animated 3 dots while loading

First bot message (pre-filled):
"Hello! I'm your Mealithic nutrition assistant. I know your health profile including your conditions and dietary preferences. How can I help you today?"

Quick question pill buttons below first message:
"Can I eat rice with diabetes?" | "What foods are high in iron?" | "Best high-protein breakfast?"

Bottom input area:
- Text input: "Ask anything about nutrition..."
- Send button with arrow icon
- Auto-scroll to latest message

Design: clean white/light gray, green accents, professional health chat
Framework: Next.js + Tailwind CSS
```

**Place in:** `frontend/src/app/chatbot/page.tsx`

**Wire it:**
```typescript
const handleSend = async (message: string) => {
  setMessages(prev => [...prev, { role: 'user', content: message }]);
  setLoading(true);
  try {
    const { data } = await askChatbot(message);
    setMessages(prev => [...prev, { role: 'assistant', content: data.answer }]);
  } catch {
    setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not process your question right now.' }]);
  } finally {
    setLoading(false);
  }
};
```

---

### Prompt 9 — Admin Dashboard

```
Create an admin dashboard for Mealithic nutrition platform.

Layout: dark sidebar (left, 240px) + white content area

Sidebar sections: Food Database, Condition Rules, Meal Templates, Users, Analytics
Dark sidebar with green active state.

Food Database section (default view):
- Page title "Food Database" + "Add Food" button (top right)
- Search bar and filter dropdown (category, diet_style)
- Data table with columns: Name, Category, Diet Style, Calories, Protein, Carbs, Fat, Actions
- Row actions: Edit (pencil icon), Delete (trash icon)
- "Add Food" modal form with all food fields

Condition Rules section:
- Table: Condition Name, Category, Severity, Rules (JSON display), Edit button
- Clicking Edit opens a form with a JSON text area to modify rules_json

Analytics section:
- 3 stat cards: Total Users, Meals Generated, Total Foods in database
- Simple bar chart of meals generated per day (last 7 days)

Design: dark sidebar (#1F2937), white content, green (#22C55E) accents, shadcn/ui tables and modals
Framework: Next.js + Tailwind CSS + shadcn/ui
```

**Place in:** `frontend/src/app/admin/page.tsx`

---

## Section 16 — Connect Frontend to Backend APIs

After generating UI pages, replace all hardcoded mock data with real API calls. Here are the key wiring patterns:

### Auth Guard (protect dashboard pages)

Create `frontend/src/components/AuthGuard.tsx`:

```typescript
'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import supabase from '@/lib/supabase';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) router.push('/login');
      else setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  return <>{children}</>;
}
```

Wrap dashboard pages:
```typescript
export default function DashboardPage() {
  return (
    <AuthGuard>
      {/* your dashboard content */}
    </AuthGuard>
  );
}
```

### Fetch Weekly Meal Plan

```typescript
import { getWeeklyPlan } from '@/services/api';

const [plan, setPlan] = useState(null);

useEffect(() => {
  getWeeklyPlan().then(({ data }) => setPlan(data)).catch(console.error);
}, []);
```

### Full API Endpoint Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Backend health check |
| GET | `/api/auth/me` | Yes | Verify token |
| POST | `/api/onboarding/profile` | Yes | Save health profile |
| POST | `/api/onboarding/preferences` | Yes | Save diet preferences |
| POST | `/api/onboarding/conditions` | Yes | Save medical conditions |
| POST | `/api/onboarding/complete` | Yes | Mark onboarding done |
| GET | `/api/onboarding/profile` | Yes | Get current profile |
| POST | `/api/meals/generate` | Yes | Generate 7-day meal plan |
| GET | `/api/meals/weekly` | Yes | Fetch most recent plan |
| GET | `/api/meals/history` | Yes | All meal plan history |
| POST | `/api/meals/feedback` | Yes | Record liked/disliked/swapped |
| POST | `/api/swap/meal` | Yes | Get 3 alternative meals |
| POST | `/api/swap/confirm` | Yes | Confirm a swap |
| POST | `/api/recipes/generate` | Yes | Generate/retrieve AI recipe |
| POST | `/api/chatbot/ask` | Yes | Ask Gemini nutrition chatbot |
| GET | `/api/temporary/list` | No | List temporary conditions |
| GET | `/api/temporary/active` | Yes | User's active recovery modes |
| POST | `/api/temporary/activate` | Yes | Activate recovery diet |
| DELETE | `/api/temporary/deactivate/:id` | Yes | Deactivate recovery mode |
| GET | `/api/admin/foods` | Yes | List all foods |
| POST | `/api/admin/foods` | Yes | Add food |
| PUT | `/api/admin/foods/:id` | Yes | Update food |
| DELETE | `/api/admin/foods/:id` | Yes | Delete food |
| GET | `/api/admin/condition-rules` | Yes | List condition rules |
| PUT | `/api/admin/condition-rule/:id` | Yes | Update condition rule |
| GET | `/api/admin/stats` | Yes | System statistics |
| GET | `/api/ml/health` | No | ML service health |
| POST | `/api/ml/predict` | Yes | ML preference score |

---

## Section 17 — Running the System Locally

Open **three terminal windows**:

**Terminal 1 — Backend:**
```bash
cd mealithic/backend
npm run dev
# Expected: 🚀 Mealithic backend running on port 5000
```

**Terminal 2 — ML Service:**
```bash
cd mealithic/ml-service
source venv/bin/activate    # Mac/Linux
# venv\Scripts\activate     # Windows

# Train model first (one time only):
cd training && python train_model.py && cd ..

uvicorn app.main:app --reload --port 8000
# Expected: ✅ ML model loaded, Uvicorn running on http://127.0.0.1:8000
```

**Terminal 3 — Frontend:**
```bash
cd mealithic/frontend
npm run dev
# Expected: Local: http://localhost:3000
```

**Verify all three:**
```bash
curl http://localhost:5000/health
# {"status":"ok","service":"mealithic-backend",...}

curl http://localhost:8000/health
# {"status":"ok","model_loaded":true,"service":"mealithic-ml"}

# Open http://localhost:3000 in browser
```

---

## Section 18 — Testing All Endpoints

### 18.1 Get a Test JWT Token

1. Open `http://localhost:3000`, sign up, log in
2. Open DevTools (F12) → Application → Local Storage → `http://localhost:3000`
3. Find the key starting with `sb-` containing `session` → copy the `access_token`

```bash
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 18.2 Test Auth
```bash
curl http://localhost:5000/api/auth/me -H "Authorization: Bearer $TOKEN"
# {"user_id":"...","email":"you@example.com"}
```

### 18.3 Test Onboarding
```bash
curl -X POST http://localhost:5000/api/onboarding/profile \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"full_name":"Test User","age":30,"gender":"female","height_cm":165,"weight_kg":72,"activity_level":"moderate","goal":"weight_loss"}'
# {"success":true,"message":"Health profile saved","bmi":26.4}

curl -X POST http://localhost:5000/api/onboarding/preferences \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"diet_style":"vegetarian","cuisine":"indian","meal_frequency":3}'

curl -X POST http://localhost:5000/api/onboarding/conditions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"conditions":[{"condition_id":1,"severity":"moderate"},{"condition_id":5,"severity":"mild"}]}'

curl -X POST http://localhost:5000/api/onboarding/complete -H "Authorization: Bearer $TOKEN"
```

### 18.4 Test Meal Generation
```bash
curl -X POST http://localhost:5000/api/meals/generate -H "Authorization: Bearer $TOKEN"
# {"success":true,"plan_id":1,"target_calories":1425,"meals_generated":21}

curl http://localhost:5000/api/meals/weekly -H "Authorization: Bearer $TOKEN"
```

### 18.5 Test AI Recipe (Gemini)
```bash
curl -X POST http://localhost:5000/api/recipes/generate \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"meal_id":1}'
# Returns ingredients, steps, health_explanation

# Call again — returns cached version instantly, no Gemini API call:
curl -X POST http://localhost:5000/api/recipes/generate \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"meal_id":1}'
```

### 18.6 Test Chatbot (Gemini)
```bash
curl -X POST http://localhost:5000/api/chatbot/ask \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"question":"Can I eat rice if I have Type 2 Diabetes?"}'
# {"answer":"For Type 2 Diabetes at moderate severity...","context":{...}}
```

### 18.7 Test ML Service
```bash
curl -X POST http://localhost:8000/predict-meal-score \
  -H "Content-Type: application/json" \
  -d '{"user_features":{"goal":"weight_loss","diet_style":"vegetarian"},"meal_features":{"protein":22,"carbs":38,"fat":8,"fiber":9,"calories":380,"sodium":180,"meal_type":"lunch","cuisine":"indian"}}'
# {"preference_score":0.82,"source":"model"}
```

### 18.8 Test Temporary Conditions
```bash
# View available
curl http://localhost:5000/api/temporary/list

# Activate diarrhea recovery (condition_id 25)
curl -X POST http://localhost:5000/api/temporary/activate \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"condition_id":25,"duration_days":3}'

# Re-generate plan — it now applies recovery rules
curl -X POST http://localhost:5000/api/meals/generate -H "Authorization: Bearer $TOKEN"
```

---

## Section 19 — Deployment

### 19.1 Database (Already Live)
Your Supabase database is already in production. The SQL you ran is your live database. No additional steps needed.

### 19.2 Push Code to GitHub
```bash
cd mealithic
git add .
git commit -m "feat: complete Mealithic implementation"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/mealithic.git
git push -u origin main
```

> ⚠️ Check `git status` before pushing — ensure no `.env` files appear.

### 19.3 Deploy Backend — Render.com

1. Go to https://render.com → New Web Service → connect GitHub repo

| Setting | Value |
|---|---|
| Root Directory | `backend` |
| Build Command | `npm install` |
| Start Command | `node src/app.js` |
| Instance Type | Free |

Add environment variables:

| Key | Value |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_ANON_KEY` | Your anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your service role key |
| `GEMINI_API_KEY` | Your Gemini API key |
| `ML_SERVICE_URL` | (add after ML deployment) |
| `NODE_ENV` | `production` |
| `FRONTEND_URL` | (add after frontend deployment) |

Copy backend URL: e.g., `https://mealithic-backend.onrender.com`

### 19.4 Deploy ML Service — Render.com

New Web Service (same repo):

| Setting | Value |
|---|---|
| Root Directory | `ml-service` |
| Environment | Python 3 |
| Build Command | `pip install -r requirements.txt && python training/train_model.py` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port 8000` |

Copy ML service URL. Then update backend's `ML_SERVICE_URL` environment variable.

### 19.5 Deploy Frontend — Vercel

1. Go to https://vercel.com → New Project → import GitHub repo

| Setting | Value |
|---|---|
| Root Directory | `frontend` |
| Framework | Next.js (auto-detected) |

Add environment variables:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your anon key |
| `NEXT_PUBLIC_API_URL` | `https://mealithic-backend.onrender.com/api` |

Click Deploy. Update backend's `FRONTEND_URL` with your Vercel URL.

### 19.6 Verify Production

```bash
curl https://mealithic-backend.onrender.com/health
curl https://mealithic-ml.onrender.com/health
# Then open https://your-project.vercel.app
```

> ℹ️ Render free tier spins down after 15 minutes of inactivity. First cold-start request takes 30–60 seconds. Upgrade to $7/month for always-on.

---

## Section 20 — Troubleshooting

### Supabase Errors

**`new row violates row-level security policy`**
Cause: backend is using ANON key instead of SERVICE_ROLE key.
Fix: verify `backend/src/config/supabase.js` uses `SUPABASE_SERVICE_ROLE_KEY`.

**`Cannot read properties of undefined (reading 'from')`**
Cause: Supabase env vars missing.
Fix: check `backend/.env` — no spaces around `=`, correct values.

### Auth Errors

**`Authorization header missing`**
Fix: verify `api.ts` interceptor adds `Authorization: Bearer <token>` header.

**`Invalid or expired token`**
Fix: log out and log in again. Tokens expire every 60 minutes; `autoRefreshToken: true` handles this automatically.

### CORS Errors

Fix in `backend/src/app.js`:
```javascript
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
```
In production, set to your Vercel URL.

### Meal Generation Errors

**`No foods match user constraints`**
Fix: the constraint per-serving filter may be too strict. In `mealGeneratorService.js`, change `0.6` to `0.7`:
```javascript
if (constraints.carbs_max_g && food.carbs_g > constraints.carbs_max_g * 0.7) return false;
```

### Gemini API Errors

**`API key not valid`**
Fix: verify `GEMINI_API_KEY` in `.env` starts with `AIzaSy`. Get a new key at aistudio.google.com.

**`quota exceeded`**
Fix: Gemini free tier allows 60 requests/minute. Recipe caching prevents repeated calls for the same meal. If you hit limits, add a 1-second delay between recipe generation calls.

### ML Service Errors

**`Model not found`**
```bash
cd ml-service/training
python train_model.py
ls ../models/   # Should show meal_recommendation.pkl
```

**Returns `preference_score: 0.5`**
This is the expected fallback — meal generation still works normally using nutrition score and cuisine match.

### Quick Fix Reference

| Problem | Fix |
|---|---|
| Backend won't start | `cd backend && npm install && npm run dev` |
| Port 5000 in use (Mac/Linux) | `kill $(lsof -t -i:5000)` |
| ML model missing | `cd ml-service/training && python train_model.py` |
| venv not active | `cd ml-service && source venv/bin/activate` |
| Frontend build error | `cd frontend && rm -rf .next && npm run dev` |
| Supabase tables missing | Re-run schema SQL from Section 3 |
| Foods missing | Re-run seed SQL from Section 4.4 |
| Conditions missing | Re-run seed SQL from Section 4.1 |
| User profile not found | Complete onboarding first |
| Token expired | Log out and log in again |
| Verify all services | `curl localhost:5000/health && curl localhost:8000/health` |

---

## Complete File Structure Reference

```
mealithic/
├── .gitignore
├── README.md
│
├── backend/
│   ├── .env                              ← Secret keys (never commit)
│   ├── package.json
│   └── src/
│       ├── app.js                        ← Main Express server
│       ├── config/
│       │   └── supabase.js               ← Supabase admin client (SERVICE_ROLE)
│       ├── middleware/
│       │   └── authMiddleware.js         ← Supabase JWT verification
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
│           ├── ruleEngineService.js      ← Medical constraint engine (BMR + merge)
│           ├── mealGeneratorService.js   ← 7-day plan generator + ML scoring
│           ├── recipeService.js          ← Gemini recipe generation + caching
│           └── aiChatService.js          ← Gemini chatbot with user context
│
├── ml-service/
│   ├── requirements.txt
│   ├── venv/                             ← Python virtual environment
│   ├── app/
│   │   └── main.py                       ← FastAPI prediction service
│   ├── models/
│   │   ├── meal_recommendation.pkl       ← Trained RandomForest model
│   │   └── label_encoders.pkl            ← Label encoders
│   └── training/
│       └── train_model.py                ← Model training script
│
└── frontend/
    ├── .env.local                        ← Public Supabase keys (never commit)
    ├── package.json
    └── src/
        ├── app/                          ← Next.js App Router pages
        │   ├── page.tsx                  ← Landing page (Vibe Coder)
        │   ├── login/page.tsx            ← Login (Vibe Coder)
        │   ├── signup/page.tsx           ← Signup (Vibe Coder)
        │   ├── onboarding/page.tsx       ← 9-step wizard (Vibe Coder)
        │   ├── dashboard/page.tsx        ← User dashboard (Vibe Coder)
        │   ├── meal-plan/page.tsx        ← Weekly plan (Vibe Coder)
        │   ├── insights/page.tsx         ← Nutrition charts (Vibe Coder)
        │   ├── chatbot/page.tsx          ← AI chatbot (Vibe Coder)
        │   └── admin/page.tsx            ← Admin dashboard (Vibe Coder)
        ├── components/
        │   └── AuthGuard.tsx             ← Route protection component
        ├── lib/
        │   ├── supabase.ts               ← Supabase browser client (ANON key)
        │   └── auth.ts                   ← Auth helper functions
        └── services/
            └── api.ts                    ← Axios backend API client
```

---

> **MEALITHIC — Final Implementation Guide v2 Complete**
>
> **Stack Summary:**
> - ✅ Supabase handles auth (no custom JWT) — free tier
> - ✅ Supabase PostgreSQL with RLS protects all user data
> - ✅ Gemini API replaces OpenAI — **completely free**
> - ✅ AI responses cached in meal_recipes — no duplicate Gemini calls
> - ✅ 100+ foods seeded across 6 categories
> - ✅ 30 medical conditions with multi-severity rules
> - ✅ All 9 route files implemented (zero missing modules)
> - ✅ ML service with graceful 0.5 fallback
> - ✅ 9 Vibe Coder prompts for full UI generation
> - ✅ Frontend wiring examples for every page
> - ✅ Deployed on Supabase + Render + Vercel (all free tiers)
