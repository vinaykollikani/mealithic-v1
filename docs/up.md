# MEALITHIC — Complete Implementation Guide (Supabase Edition)

### AI-Assisted Medical Nutrition Planning System

> **Build From Scratch · Beginner-Friendly · Every Command Included**

**Stack:** Next.js · Node.js · Supabase (PostgreSQL + Auth + Storage) · Python FastAPI · OpenAI  
**Modes:** Manual Development + Vibe Coder Assisted

-----

## Table of Contents

1.  [System Overview](https://www.google.com/search?q=%23section-1--system-overview)
2.  [Development Environment Setup](https://www.google.com/search?q=%23section-2--development-environment-setup)
3.  [Project Initialization](https://www.google.com/search?q=%23section-3--project-initialization)
4.  [Supabase Setup (Auth, DB, Storage)](https://www.google.com/search?q=%23section-4--supabase-setup-auth-db-storage)
5.  [Database Schema & Seeding (100+ Foods)](https://www.google.com/search?q=%23section-5--database-schema--seeding-100-foods)
6.  [Backend Setup & Authentication](https://www.google.com/search?q=%23section-6--backend-setup--authentication)
7.  [Rule Engine Implementation](https://www.google.com/search?q=%23section-7--rule-engine-implementation)
8.  [Meal Generation Engine](https://www.google.com/search?q=%23section-8--meal-generation-engine)
9.  [Missing Routes Implementation](https://www.google.com/search?q=%23section-9--missing-routes-implementation)
10. [Machine Learning Service Setup](https://www.google.com/search?q=%23section-10--machine-learning-service-setup)
11. [AI Integration](https://www.google.com/search?q=%23section-11--ai-integration)
12. [Frontend Setup & Supabase Integration](https://www.google.com/search?q=%23section-12--frontend-setup--supabase-integration)
13. [UI Development Using Vibe Coder](https://www.google.com/search?q=%23section-13--ui-development-using-vibe-coder)
14. [Running the System](https://www.google.com/search?q=%23section-14--running-the-system)
15. [Deployment](https://www.google.com/search?q=%23section-15--deployment)

-----

## Section 1 — System Overview

Mealithic is an AI-powered medical nutrition planning system that generates personalized, medically safe 7-day meal plans based on a user's health profile.

### 1.1 Improved Architecture

This architecture offloads authentication and database management to Supabase, keeping the backend completely focused on core business logic (rule engines, meal generation, AI).

**Frontend (Next.js)** ↓ *(Authenticates directly via Supabase SDK)* **Supabase (Auth + Database + Storage)** ↓ *(Frontend sends JWT to Backend API)* **Backend API (Node.js)** *(Verifies JWT via Supabase Admin SDK, processes rules/meals)* ↓ *(Requests ML scoring)* **ML Microservice (FastAPI)** *(Predicts meal preference)* ↓ *(Requests AI recipes)* **AI Services (OpenAI)** *(Generates natural language content)*

-----

## Section 2 — Development Environment Setup

> **⚠️ Complete ALL installations before moving to Section 3.**

### 2.1 Install Node.js (v18 or higher)

  * **Windows / Mac:** Download from `https://nodejs.org`. Run the installer.
  * **Linux:** `curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash - && sudo apt-get install -y nodejs`
  * **Verify:** Open terminal and run `node -v` and `npm -v`.

### 2.2 Install Python 3.10+

  * **Windows / Mac:** Download from `https://python.org/downloads`. (Check "Add Python to PATH" on Windows).
  * **Linux:** `sudo apt update && sudo apt install python3.11 python3.11-venv python3-pip -y`
  * **Verify:** `python --version` (or `python3 --version`).

### 2.3 Install Git & VS Code

  * **Git:** Download from `https://git-scm.com/downloads`.
  * **VS Code:** Download from `https://code.visualstudio.com/`. Install extensions: **ESLint**, **Prettier**, **Python**, **REST Client**.

-----

## Section 3 — Project Initialization

Open a terminal and run the following commands sequentially:

```bash
mkdir mealithic
cd mealithic
git init

# Create the folder structure
mkdir frontend backend ml-service datasets docs scripts

# Create ignore file
cat > .gitignore << 'EOF'
node_modules/
.env
.env.local
__pycache__/
*.pyc
venv/
.next/
dist/
*.pkl
EOF
```

-----

## Section 4 — Supabase Setup (Auth, DB, Storage)

Supabase replaces the need to install local PostgreSQL or write custom JWT login code.

### 4.1 Create a Supabase Project

1.  Go to `https://supabase.com` and create a free account.
2.  Click **New Project**. Name it `mealithic` and set a secure database password.
3.  Wait 1-2 minutes for the project to provision.

### 4.2 Obtain Your Credentials

1.  Go to **Project Settings -\> API** in the Supabase dashboard.
2.  Copy the **Project URL** (This is your `SUPABASE_URL`).
3.  Copy the **anon** public key (This is your `SUPABASE_ANON_KEY`).
4.  Copy the **service\_role** secret key (This is your `SUPABASE_SERVICE_ROLE_KEY` - keep this safe, it bypasses RLS rules\!).

### 4.3 Setup Supabase Storage

1.  In the Supabase dashboard, click **Storage** on the left menu.
2.  Click **New Bucket**. Name it `images`.
3.  Make the bucket **Public**.
    *(You can use this later to store generated recipe pictures or food thumbnails).*

-----

## Section 5 — Database Schema & Seeding (100+ Foods)

We will execute SQL directly in Supabase to build our tables and Row Level Security (RLS) policies.

### 5.1 Create Tables & RLS Policies

In the Supabase dashboard, go to the **SQL Editor** on the left. Click **New Query**, paste the following, and click **Run**.

```sql
-- 1. Create Tables linking to Supabase Auth
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  age INT,
  gender TEXT,
  height_cm INT,
  weight_kg INT,
  activity_level TEXT,
  goal TEXT,
  bmr NUMERIC,
  calorie_target INT
);

CREATE TABLE user_preferences (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  diet_style TEXT,
  cuisine TEXT,
  meal_frequency INT DEFAULT 3,
  cooking_time TEXT
);

CREATE TABLE conditions (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE,
  category TEXT,
  condition_type TEXT
);

CREATE TABLE condition_rules (
  id SERIAL PRIMARY KEY,
  condition_id INT REFERENCES conditions(id),
  severity TEXT,
  rules_json JSONB
);

CREATE TABLE user_conditions (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  condition_id INT REFERENCES conditions(id),
  severity TEXT
);

CREATE TABLE foods (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE,
  category TEXT,
  diet_style TEXT,
  cuisine TEXT,
  calories INT,
  protein_g NUMERIC,
  carbs_g NUMERIC,
  fat_g NUMERIC,
  fiber_g NUMERIC,
  sugar_g NUMERIC,
  sodium_mg NUMERIC,
  ingredients TEXT
);

CREATE TABLE meals (
  id SERIAL PRIMARY KEY,
  name TEXT,
  meal_type TEXT,
  total_calories INT,
  total_protein NUMERIC,
  total_carbs NUMERIC,
  total_fat NUMERIC,
  total_fiber NUMERIC,
  total_sugar NUMERIC,
  total_sodium NUMERIC,
  cuisine TEXT,
  diet_style TEXT,
  food_ids TEXT
);

CREATE TABLE meal_plans (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  start_date TIMESTAMP DEFAULT NOW(),
  end_date TIMESTAMP,
  calorie_target INT
);

CREATE TABLE meal_plan_items (
  id SERIAL PRIMARY KEY,
  plan_id INT REFERENCES meal_plans(id),
  meal_id INT REFERENCES meals(id),
  day_number INT,
  meal_type TEXT
);

CREATE TABLE meal_recipes (
  id SERIAL PRIMARY KEY,
  meal_id INT UNIQUE REFERENCES meals(id),
  ingredients TEXT,
  steps TEXT,
  health_explanation TEXT,
  generated_by_ai BOOLEAN DEFAULT TRUE
);

CREATE TABLE user_nutrition_constraints (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  constraints_json JSONB,
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_conditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_nutrition_constraints ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies (Users can only see/edit their own data)
CREATE POLICY "Users can access their own profile" ON user_profiles FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users can access their own preferences" ON user_preferences FOR ALL USING (auth.uid() = id);
CREATE POLICY "Users can access their own conditions" ON user_conditions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can access their own meal plans" ON meal_plans FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can access their own constraints" ON user_nutrition_constraints FOR ALL USING (auth.uid() = user_id);

-- Foods, Conditions, and Meals are public read-only
ALTER TABLE foods ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read foods" ON foods FOR SELECT USING (true);

ALTER TABLE conditions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read conditions" ON conditions FOR SELECT USING (true);
```

*(RLS automatically ensures users cannot fetch or modify another user's private health data, even if they manipulate API requests).*

### 5.2 Seed Data (Conditions & 100+ Foods)

Open a new SQL Query tab, paste the following, and click **Run**. This populates the core system.

```sql
-- Seed Conditions
INSERT INTO conditions (name, category, condition_type) VALUES 
('Type 2 Diabetes', 'Metabolic Disorders', 'permanent'),
('Hypertension', 'Cardiovascular', 'permanent'),
('PCOS', 'Hormonal Health', 'permanent'),
('Obesity', 'Metabolic Disorders', 'permanent'),
('Celiac Disease', 'Digestive Health', 'permanent');

-- Seed Condition Rules (Example: Diabetes)
INSERT INTO condition_rules (condition_id, severity, rules_json) VALUES 
(1, 'moderate', '{"carbs_max_g": 180, "sugar_max_g": 35, "fiber_min_g": 30, "prefer_low_glycemic": true}');

-- Seed 100+ Food Items (Categorized)
INSERT INTO foods (name, category, diet_style, cuisine, calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg, ingredients) VALUES
-- Carbohydrates (20)
('Brown Rice', 'carb', 'vegan', 'global', 215, 5.0, 45.0, 1.8, 3.5, 0.7, 10, 'brown rice'),
('Quinoa', 'carb', 'vegan', 'global', 222, 8.1, 39.4, 3.5, 5.2, 1.6, 13, 'quinoa'),
('Oats', 'carb', 'vegan', 'global', 150, 5.0, 27.0, 2.5, 4.0, 1.0, 5, 'rolled oats'),
('Sweet Potato', 'carb', 'vegan', 'global', 112, 2.0, 26.0, 0.1, 4.0, 5.0, 36, 'sweet potato'),
('Whole Wheat Pasta', 'carb', 'vegan', 'global', 174, 7.5, 37.0, 0.8, 4.5, 0.8, 4, 'whole wheat'),
('White Rice', 'carb', 'vegan', 'global', 205, 4.2, 44.5, 0.4, 0.6, 0.1, 2, 'white rice'),
('Barley', 'carb', 'vegan', 'global', 193, 3.5, 41.5, 0.7, 6.0, 0.3, 2, 'barley'),
('Millet', 'carb', 'vegan', 'indian', 207, 6.1, 41.2, 1.7, 2.3, 0.2, 3, 'millet'),
('Buckwheat', 'carb', 'vegan', 'global', 155, 5.7, 33.5, 1.0, 4.5, 0.9, 4, 'buckwheat'),
('Couscous', 'carb', 'vegan', 'global', 176, 6.0, 36.5, 0.3, 2.2, 0.1, 8, 'semolina wheat'),
('Bulgur', 'carb', 'vegan', 'global', 151, 5.6, 33.8, 0.4, 8.2, 0.1, 9, 'wheat'),
('Farro', 'carb', 'vegan', 'global', 200, 7.0, 41.0, 1.5, 5.0, 0.0, 0, 'farro wheat'),
('Wild Rice', 'carb', 'vegan', 'global', 166, 6.5, 35.0, 0.6, 3.0, 1.2, 5, 'wild rice'),
('Amaranth', 'carb', 'vegan', 'global', 251, 9.3, 46.0, 3.8, 5.2, 1.7, 14, 'amaranth'),
('Tapioca', 'carb', 'vegan', 'global', 130, 0.2, 31.8, 0.0, 0.1, 3.4, 1, 'tapioca starch'),
('Cornmeal', 'carb', 'vegan', 'global', 110, 2.6, 23.4, 1.1, 2.4, 0.3, 5, 'corn'),
('Sorghum', 'carb', 'vegan', 'global', 329, 10.6, 72.1, 3.5, 6.7, 0.0, 2, 'sorghum'),
('Rice Noodles', 'carb', 'vegan', 'asian', 192, 1.6, 44.1, 0.2, 1.8, 0.0, 33, 'rice flour'),
('Soba Noodles', 'carb', 'vegan', 'asian', 99, 5.1, 21.4, 0.1, 0.0, 0.4, 60, 'buckwheat flour'),
('Rye Bread', 'carb', 'vegan', 'global', 83, 2.7, 15.5, 1.1, 1.9, 1.2, 174, 'rye flour'),

-- Vegetarian Protein (20)
('Red Lentils (Dal)', 'protein', 'vegan', 'indian', 180, 12.0, 28.0, 2.5, 8.0, 1.5, 120, 'red lentils'),
('Paneer', 'protein', 'vegetarian', 'indian', 265, 18.0, 2.0, 20.0, 0.0, 2.5, 200, 'milk'),
('Tofu', 'protein', 'vegan', 'global', 144, 15.5, 3.5, 8.7, 2.0, 1.0, 15, 'soybean'),
('Chickpeas', 'protein', 'vegan', 'global', 269, 14.5, 45.0, 4.2, 12.5, 8.0, 11, 'chickpeas'),
('Kidney Beans (Rajma)', 'protein', 'vegan', 'indian', 225, 15.3, 40.0, 0.9, 13.1, 0.0, 2, 'kidney beans'),
('Black Beans', 'protein', 'vegan', 'global', 227, 15.2, 40.8, 0.9, 15.0, 0.3, 2, 'black beans'),
('Edamame', 'protein', 'vegan', 'asian', 188, 18.4, 13.8, 8.0, 8.0, 3.4, 9, 'soybeans'),
('Tempeh', 'protein', 'vegan', 'global', 193, 18.5, 9.4, 10.8, 0.0, 0.0, 9, 'fermented soybeans'),
('Greek Yogurt', 'protein', 'vegetarian', 'global', 100, 10.0, 3.6, 0.4, 0.0, 3.2, 36, 'milk'),
('Cottage Cheese', 'protein', 'vegetarian', 'global', 98, 11.1, 3.4, 4.3, 0.0, 2.7, 364, 'milk curd'),
('Seitan', 'protein', 'vegan', 'global', 104, 21.0, 4.0, 0.5, 0.2, 0.0, 29, 'wheat gluten'),
('Green Peas', 'protein', 'vegan', 'global', 118, 7.9, 21.0, 0.4, 8.3, 5.7, 7, 'peas'),
('Pinto Beans', 'protein', 'vegan', 'global', 245, 15.4, 44.8, 1.1, 15.4, 0.3, 2, 'pinto beans'),
('Mung Beans', 'protein', 'vegan', 'indian', 212, 14.2, 38.7, 0.8, 15.4, 4.0, 2, 'mung beans'),
('Lentil Soup', 'protein', 'vegan', 'global', 139, 9.0, 22.0, 2.0, 6.0, 2.0, 400, 'lentils, broth'),
('Soy Milk', 'protein', 'vegan', 'global', 105, 6.3, 12.0, 3.6, 1.2, 8.9, 115, 'soybeans, water'),
('Chia Seeds', 'protein', 'vegan', 'global', 138, 4.7, 11.9, 8.7, 9.8, 0.0, 5, 'chia seeds'),
('Hemp Hearts', 'protein', 'vegan', 'global', 166, 9.5, 2.6, 14.6, 1.2, 0.4, 2, 'hemp seeds'),
('Pumpkin Seeds', 'protein', 'vegan', 'global', 151, 7.0, 5.0, 13.0, 1.7, 0.4, 5, 'pumpkin seeds'),
('Almonds', 'protein', 'vegan', 'global', 164, 6.0, 6.1, 14.0, 3.5, 1.2, 0, 'almonds'),

-- Non-Veg Protein (20)
('Chicken Breast', 'protein', 'nonveg', 'global', 165, 31.0, 0.0, 3.6, 0.0, 0.0, 74, 'chicken'),
('Salmon', 'protein', 'pescatarian', 'global', 208, 20.0, 0.0, 13.0, 0.0, 0.0, 59, 'salmon'),
('Eggs (Boiled)', 'protein', 'eggetarian', 'global', 155, 12.6, 1.1, 10.6, 0.0, 1.1, 124, 'eggs'),
('Tuna (Canned)', 'protein', 'pescatarian', 'global', 132, 28.0, 0.0, 1.3, 0.0, 0.0, 315, 'tuna, water'),
('Turkey Breast', 'protein', 'nonveg', 'global', 135, 30.0, 0.0, 1.0, 0.0, 0.0, 100, 'turkey'),
('Lean Beef', 'protein', 'nonveg', 'global', 250, 26.0, 0.0, 15.0, 0.0, 0.0, 65, 'beef'),
('Shrimp', 'protein', 'pescatarian', 'global', 99, 24.0, 0.2, 0.3, 0.0, 0.0, 111, 'shrimp'),
('Cod', 'protein', 'pescatarian', 'global', 82, 17.8, 0.0, 0.7, 0.0, 0.0, 54, 'cod fish'),
('Pork Tenderloin', 'protein', 'nonveg', 'global', 143, 26.2, 0.0, 3.5, 0.0, 0.0, 57, 'pork'),
('Tilapia', 'protein', 'pescatarian', 'global', 96, 20.1, 0.0, 1.7, 0.0, 0.0, 52, 'tilapia'),
('Scallops', 'protein', 'pescatarian', 'global', 111, 20.5, 5.4, 0.8, 0.0, 0.0, 161, 'scallops'),
('Mackerel', 'protein', 'pescatarian', 'global', 205, 19.0, 0.0, 14.0, 0.0, 0.0, 90, 'mackerel'),
('Sardines', 'protein', 'pescatarian', 'global', 208, 24.6, 0.0, 11.4, 0.0, 0.0, 505, 'sardines'),
('Chicken Thigh', 'protein', 'nonveg', 'global', 209, 26.0, 0.0, 10.9, 0.0, 0.0, 87, 'chicken'),
('Bison', 'protein', 'nonveg', 'global', 143, 28.4, 0.0, 2.4, 0.0, 0.0, 57, 'bison'),
('Duck Breast', 'protein', 'nonveg', 'global', 123, 19.5, 0.0, 4.3, 0.0, 0.0, 65, 'duck'),
('Halibut', 'protein', 'pescatarian', 'global', 111, 22.5, 0.0, 1.6, 0.0, 0.0, 68, 'halibut'),
('Crab Meat', 'protein', 'pescatarian', 'global', 83, 18.1, 0.0, 0.7, 0.0, 0.0, 295, 'crab'),
('Venison', 'protein', 'nonveg', 'global', 158, 30.2, 0.0, 3.2, 0.0, 0.0, 54, 'venison'),
('Lamb Chop', 'protein', 'nonveg', 'global', 294, 25.0, 0.0, 21.0, 0.0, 0.0, 72, 'lamb'),

-- Vegetables (20)
('Spinach', 'veg', 'vegan', 'global', 23, 2.9, 3.6, 0.4, 2.2, 0.4, 65, 'spinach'),
('Broccoli', 'veg', 'vegan', 'global', 55, 3.7, 11.2, 0.6, 5.1, 1.5, 33, 'broccoli'),
('Cauliflower', 'veg', 'vegan', 'global', 25, 1.9, 5.0, 0.3, 2.0, 1.9, 30, 'cauliflower'),
('Carrots', 'veg', 'vegan', 'global', 41, 0.9, 9.6, 0.2, 2.8, 4.7, 69, 'carrots'),
('Zucchini', 'veg', 'vegan', 'global', 17, 1.2, 3.1, 0.3, 1.0, 2.5, 8, 'zucchini'),
('Bell Pepper', 'veg', 'vegan', 'global', 31, 1.0, 6.0, 0.3, 2.1, 4.2, 4, 'bell pepper'),
('Tomato', 'veg', 'vegan', 'global', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 5, 'tomato'),
('Cucumber', 'veg', 'vegan', 'global', 15, 0.7, 3.6, 0.1, 0.5, 1.7, 2, 'cucumber'),
('Kale', 'veg', 'vegan', 'global', 33, 2.9, 6.0, 1.5, 4.1, 1.3, 25, 'kale'),
('Asparagus', 'veg', 'vegan', 'global', 20, 2.2, 3.9, 0.1, 2.1, 1.9, 2, 'asparagus'),
('Green Beans', 'veg', 'vegan', 'global', 31, 1.8, 7.0, 0.2, 2.7, 3.3, 6, 'green beans'),
('Mushrooms', 'veg', 'vegan', 'global', 22, 3.1, 3.3, 0.3, 1.0, 2.0, 5, 'mushrooms'),
('Cabbage', 'veg', 'vegan', 'global', 25, 1.3, 5.8, 0.1, 2.5, 3.2, 18, 'cabbage'),
('Brussels Sprouts', 'veg', 'vegan', 'global', 43, 3.4, 9.0, 0.3, 3.8, 2.2, 25, 'brussels sprouts'),
('Eggplant', 'veg', 'vegan', 'global', 25, 1.0, 5.9, 0.2, 3.0, 3.5, 2, 'eggplant'),
('Onion', 'veg', 'vegan', 'global', 40, 1.1, 9.3, 0.1, 1.7, 4.2, 4, 'onion'),
('Garlic', 'veg', 'vegan', 'global', 149, 6.4, 33.1, 0.5, 2.1, 1.0, 17, 'garlic'),
('Celery', 'veg', 'vegan', 'global', 16, 0.7, 3.0, 0.2, 1.6, 1.4, 80, 'celery'),
('Lettuce', 'veg', 'vegan', 'global', 14, 1.2, 2.6, 0.2, 1.1, 0.6, 28, 'lettuce'),
('Radish', 'veg', 'vegan', 'global', 16, 0.7, 3.4, 0.1, 1.6, 1.9, 39, 'radish'),

-- Fruits & Snacks (20)
('Apple', 'snack', 'vegan', 'global', 95, 0.5, 25.0, 0.3, 4.4, 19.0, 2, 'apple'),
('Banana', 'snack', 'vegan', 'global', 105, 1.3, 27.0, 0.3, 3.1, 14.0, 1, 'banana'),
('Orange', 'snack', 'vegan', 'global', 62, 1.2, 15.4, 0.2, 3.1, 12.2, 0, 'orange'),
('Strawberries', 'snack', 'vegan', 'global', 32, 0.7, 7.7, 0.3, 2.0, 4.9, 1, 'strawberries'),
('Blueberries', 'snack', 'vegan', 'global', 84, 1.1, 21.4, 0.5, 3.6, 14.7, 1, 'blueberries'),
('Grapes', 'snack', 'vegan', 'global', 69, 0.7, 18.1, 0.2, 0.9, 15.5, 2, 'grapes'),
('Mango', 'snack', 'vegan', 'global', 99, 1.4, 24.7, 0.6, 2.6, 22.5, 2, 'mango'),
('Pineapple', 'snack', 'vegan', 'global', 82, 0.9, 21.6, 0.2, 2.3, 16.3, 2, 'pineapple'),
('Watermelon', 'snack', 'vegan', 'global', 30, 0.6, 7.6, 0.2, 0.4, 6.2, 1, 'watermelon'),
('Peach', 'snack', 'vegan', 'global', 59, 1.4, 14.3, 0.4, 2.3, 12.6, 0, 'peach'),
('Pear', 'snack', 'vegan', 'global', 101, 0.6, 27.1, 0.3, 5.5, 17.4, 2, 'pear'),
('Avocado', 'snack', 'vegan', 'global', 160, 2.0, 8.5, 14.7, 6.7, 0.7, 7, 'avocado'),
('Mixed Nuts', 'snack', 'vegan', 'global', 607, 20.0, 21.0, 54.0, 7.0, 4.0, 5, 'nuts'),
('Hummus', 'snack', 'vegan', 'global', 166, 7.9, 14.3, 9.6, 6.0, 0.3, 379, 'chickpeas, tahini'),
('Rice Cakes', 'snack', 'vegan', 'global', 35, 0.8, 7.3, 0.3, 0.4, 0.0, 29, 'puffed rice'),
('Popcorn (Air)', 'snack', 'vegan', 'global', 31, 1.0, 6.2, 0.4, 1.2, 0.1, 1, 'corn'),
('Dark Chocolate', 'snack', 'vegetarian', 'global', 170, 2.2, 13.0, 12.0, 3.1, 6.8, 6, 'cocoa'),
('Trail Mix', 'snack', 'vegan', 'global', 462, 13.8, 44.9, 28.6, 6.1, 23.4, 52, 'nuts, dried fruit'),
('Olives', 'snack', 'vegan', 'global', 115, 0.8, 6.3, 10.7, 3.2, 0.0, 735, 'olives'),
('Rice Crackers', 'snack', 'vegan', 'global', 110, 2.0, 24.0, 0.5, 0.5, 0.5, 120, 'rice flour');
```

-----

## Section 6 — Backend Setup & Authentication

### 6.1 Initialize Project & Install Packages

```bash
cd backend
npm init -y

# Core dependencies (Prisma and bcrypt/JWT are removed)
npm install express cors dotenv @supabase/supabase-js openai axios

# Development dependencies
npm install --save-dev nodemon
```

### 6.2 Configure Backend Environment

Create `backend/.env` (DO NOT commit to git):

```env
PORT=5000
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
OPENAI_API_KEY=your_openai_api_key
ML_SERVICE_URL=http://localhost:8000
NODE_ENV=development
```

Update `backend/package.json` scripts:

```json
"scripts": {
  "start": "node src/app.js",
  "dev": "nodemon src/app.js"
}
```

### 6.3 Setup Supabase Client & Authentication Middleware

Create folders: `mkdir -p src/controllers src/routes src/services src/middleware src/config`

Create `backend/src/config/supabase.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Admin client bypasses RLS - used securely on the backend only
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = { supabaseAdmin };
```

Create `backend/src/middleware/authMiddleware.js`:

```javascript
const { supabaseAdmin } = require('../config/supabase');

const protect = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    // Verify JWT token with Supabase Auth
    const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = user; // Attach Supabase user object to request
    next();
  } catch (err) {
    return res.status(500).json({ error: 'Server authentication error' });
  }
};

module.exports = { protect };
```

### 6.4 Create Main Application File

Create `backend/src/app.js`:

```javascript
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const onboardingRoutes = require('./routes/onboardingRoutes');
const mealRoutes = require('./routes/mealRoutes');
const swapRoutes = require('./routes/swapRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const mlRoutes = require('./routes/mlRoutes');
const adminRoutes = require('./routes/adminRoutes');
const temporaryRoutes = require('./routes/temporaryRoutes');

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/swap', swapRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/temporary', temporaryRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'mealithic-backend' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Mealithic backend running on port ${PORT}`));

module.exports = app;
```

-----

## Section 7 — Rule Engine Implementation

Create `backend/src/services/ruleEngineService.js`:

```javascript
const { supabaseAdmin } = require('../config/supabase');

function calculateBMR(weight_kg, height_cm, age, gender) {
  const constant = gender === 'male' ? 5 : -161;
  return (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + constant;
}

function calculateCalorieTarget(bmr, activity_level, goal) {
  const factors = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
  const maintenance = bmr * (factors[activity_level] || 1.375);
  if (goal === 'weight_loss') return Math.round(maintenance * 0.75);
  if (goal === 'muscle_gain') return Math.round(maintenance * 1.10);
  return Math.round(maintenance);
}

function mergeRules(rulesArray) {
  const merged = {};
  for (const rule of rulesArray) {
    for (const [key, value] of Object.entries(rule)) {
      if (!(key in merged)) merged[key] = value;
      else if (key.includes('_max')) merged[key] = Math.min(merged[key], value);
      else if (key.includes('_min')) merged[key] = Math.max(merged[key], value);
      else if (typeof value === 'boolean') merged[key] = merged[key] || value;
    }
  }
  return merged;
}

async function buildConstraints(userId) {
  // 1. Profile
  const { data: profile } = await supabaseAdmin.from('user_profiles').select('*').eq('id', userId).single();
  if (!profile) throw new Error('User profile not found');

  const bmr = calculateBMR(profile.weight_kg, profile.height_cm, profile.age, profile.gender);
  const target_calories = calculateCalorieTarget(bmr, profile.activity_level, profile.goal);

  // 2. Conditions & Rules
  const { data: userConditions } = await supabaseAdmin
    .from('user_conditions')
    .select('severity, conditions(condition_rules(severity, rules_json))')
    .eq('user_id', userId);

  const permanentRules = [];
  userConditions?.forEach(uc => {
    const rules = uc.conditions?.condition_rules || [];
    const match = rules.find(r => r.severity === uc.severity) || rules[0];
    if (match) permanentRules.push(match.rules_json);
  });

  const mergedConstraints = mergeRules(permanentRules);

  const finalConstraints = {
    target_calories,
    bmr: Math.round(bmr),
    ...mergedConstraints
  };

  // 3. Save constraints
  await supabaseAdmin.from('user_nutrition_constraints').upsert({
    user_id: userId,
    constraints_json: finalConstraints,
    updated_at: new Date()
  });

  return finalConstraints;
}

module.exports = { buildConstraints };
```

-----

## Section 8 — Meal Generation Engine

Create `backend/src/services/mealGeneratorService.js`:

```javascript
const { supabaseAdmin } = require('../config/supabase');
const axios = require('axios');
const { buildConstraints } = require('./ruleEngineService');

async function filterFoods(constraints, dietStyle) {
  let query = supabaseAdmin.from('foods').select('*');

  if (constraints.carbs_max_g) query = query.lte('carbs_g', constraints.carbs_max_g);
  if (constraints.sugar_max_g) query = query.lte('sugar_g', constraints.sugar_max_g);
  if (constraints.sodium_max_mg) query = query.lte('sodium_mg', constraints.sodium_max_mg);
  if (constraints.fat_max_g) query = query.lte('fat_g', constraints.fat_max_g);

  const dietMap = {
    vegan: ['vegan'], vegetarian: ['vegan', 'vegetarian'], nonveg: ['vegan', 'vegetarian', 'nonveg']
  };
  query = query.in('diet_style', dietMap[dietStyle] || ['vegan', 'vegetarian', 'nonveg']);

  const { data: foods, error } = await query;
  if (error) throw error;
  return foods;
}

function buildMeal(foods, mealType) {
  const totals = foods.reduce((acc, f) => {
    acc.cal += f.calories; acc.pro += Number(f.protein_g); acc.car += Number(f.carbs_g);
    acc.fat += Number(f.fat_g); acc.fib += Number(f.fiber_g); acc.sug += Number(f.sugar_g);
    acc.sod += Number(f.sodium_mg); return acc;
  }, { cal: 0, pro: 0, car: 0, fat: 0, fib: 0, sug: 0, sod: 0 });

  return {
    name: foods.map(f => f.name).join(' + '),
    meal_type: mealType,
    total_calories: totals.cal,
    total_protein: totals.pro,
    total_carbs: totals.car,
    total_fat: totals.fat,
    total_fiber: totals.fib,
    total_sugar: totals.sug,
    total_sodium: totals.sod,
    cuisine: foods[0].cuisine,
    diet_style: foods[0].diet_style,
    food_ids: foods.map(f => f.id).join(',')
  };
}

function generateCandidateMeal(filteredFoods, mealType) {
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];
  if (mealType === 'snack') {
    const snacks = filteredFoods.filter(f => f.category === 'snack');
    return snacks.length ? buildMeal([rand(snacks)], mealType) : null;
  }
  const proteins = filteredFoods.filter(f => f.category === 'protein');
  const carbs = filteredFoods.filter(f => f.category === 'carb');
  const vegs = filteredFoods.filter(f => f.category === 'veg');

  if (!proteins.length || !carbs.length) return null;
  return buildMeal([rand(proteins), rand(carbs), rand(vegs)].filter(Boolean), mealType);
}

async function generateMealPlan(userId) {
  const constraints = await buildConstraints(userId);
  const { data: profile } = await supabaseAdmin.from('user_profiles').select('goal').eq('id', userId).single();
  const { data: prefs } = await supabaseAdmin.from('user_preferences').select('*').eq('id', userId).single();
  
  const foods = await filterFoods(constraints, prefs.diet_style);
  
  // Create Plan
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 7);
  const { data: plan } = await supabaseAdmin.from('meal_plans').insert({
    user_id: userId, end_date: endDate, calorie_target: constraints.target_calories
  }).select('id').single();

  const planItems = [];

  for (let day = 1; day <= 7; day++) {
    for (const type of ['breakfast', 'lunch', 'dinner', 'snack']) {
      let bestMeal = generateCandidateMeal(foods, type);
      if (!bestMeal) continue;

      // Ensure ML fallback works if python service is down
      try {
        const mlRes = await axios.post(process.env.ML_SERVICE_URL + '/predict', {
            user_features: { goal: profile.goal, diet_style: prefs.diet_style },
            meal_features: { ...bestMeal }
        }, { timeout: 2000 });
        bestMeal.ml_score = mlRes.data.score;
      } catch (e) {
        bestMeal.ml_score = 0.5; // Fallback
      }

      // Insert Meal
      const { data: mealRow } = await supabaseAdmin.from('meals').insert(bestMeal).select('id').single();
      planItems.push({ plan_id: plan.id, meal_id: mealRow.id, day_number: day, meal_type: type });
    }
  }

  await supabaseAdmin.from('meal_plan_items').insert(planItems);
  return { success: true, plan_id: plan.id };
}

module.exports = { generateMealPlan };
```

-----

## Section 9 — Missing Routes Implementation

To ensure your app doesn't crash, create the missing route and controller files.

### 9.1 Meal Routes

Create `backend/src/routes/mealRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { generateMealPlan } = require('../services/mealGeneratorService');
const { supabaseAdmin } = require('../config/supabase');

router.post('/generate', protect, async (req, res) => {
  try {
    const result = await generateMealPlan(req.user.id);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/weekly', protect, async (req, res) => {
  try {
    const { data } = await supabaseAdmin.from('meal_plans')
      .select('*, meal_plan_items(*, meals(*))')
      .eq('user_id', req.user.id)
      .order('start_date', { ascending: false }).limit(1).single();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

### 9.2 Onboarding Routes

Create `backend/src/routes/onboardingRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { supabaseAdmin } = require('../config/supabase');

router.post('/profile', protect, async (req, res) => {
  const { data, error } = await supabaseAdmin.from('user_profiles').upsert({ id: req.user.id, ...req.body });
  if (error) return res.status(400).json({ error: error.message });
  res.json({ success: true });
});

router.post('/preferences', protect, async (req, res) => {
  const { data, error } = await supabaseAdmin.from('user_preferences').upsert({ id: req.user.id, ...req.body });
  if (error) return res.status(400).json({ error: error.message });
  res.json({ success: true });
});

module.exports = router;
```

### 9.3 Placeholder Routes

Create `backend/src/routes/swapRoutes.js`, `recipeRoutes.js`, `mlRoutes.js`, `adminRoutes.js`, `temporaryRoutes.js` using this pattern:

```javascript
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, (req, res) => res.json({ success: true, msg: "Endpoint under construction" }));

module.exports = router;
```

-----

## Section 10 — Machine Learning Service Setup

### 10.1 Setup Python Environment

```bash
cd ../ml-service
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install fastapi uvicorn pydantic scikit-learn pandas numpy joblib
mkdir app
```

### 10.2 Create FastAPI App with Health Check

Create `ml-service/app/main.py`:

```python
from fastapi import FastAPI
from pydantic import BaseModel
import random

app = FastAPI()

class Features(BaseModel):
    user_features: dict
    meal_features: dict

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "mealithic-ml"}

@app.post("/predict")
def predict_score(req: Features):
    # Dummy ML logic for structural integrity. 
    # In production, load your scikit-learn model and predict here.
    base_score = 0.5
    if req.user_features.get('diet_style') == req.meal_features.get('diet_style'):
        base_score += 0.3
    score = min(0.99, max(0.1, base_score + random.uniform(-0.1, 0.1)))
    return {"score": round(score, 2)}
```

-----

## Section 11 — AI Integration

Create `backend/src/routes/recipeRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { OpenAI } = require('openai');
const { supabaseAdmin } = require('../config/supabase');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

router.post('/generate', protect, async (req, res) => {
  const { meal_id } = req.body;
  try {
    const { data: meal } = await supabaseAdmin.from('meals').select('*').eq('id', meal_id).single();
    
    const prompt = `Generate a healthy ${meal.cuisine} recipe for ${meal.name}. Format as JSON: {"ingredients": "...", "steps": "..."}`;
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }]
    });

    const recipe = JSON.parse(completion.choices[0].message.content);
    res.json({ success: true, recipe });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

-----

## Section 12 — Frontend Setup & Supabase Integration

### 12.1 Initialize Next.js

```bash
cd ../frontend
npx create-next-app@latest . --typescript --tailwind --app --no-git
npm install @supabase/supabase-js axios lucide-react
```

### 12.2 Configure Frontend Environment

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 12.3 Initialize Supabase Client

Create `frontend/src/lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### 12.4 Frontend API Service

Create `frontend/src/services/api.ts`:

```typescript
import axios from 'axios';
import { supabase } from '../lib/supabase';

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL });

api.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export const saveProfile = (data: any) => api.post('/onboarding/profile', data);
export const generatePlan = () => api.post('/meals/generate');
export const getWeeklyPlan = () => api.get('/meals/weekly');

export default api;
```

### 12.5 Authentication Example (Login Page)

Create `frontend/src/app/login/page.tsx`:

```tsx
'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
    else window.location.href = '/dashboard';
  };

  const handleSignup = async () => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) alert(error.message);
    else alert('Check your email for the confirmation link.');
  };

  return (
    <div className="flex flex-col gap-4 max-w-sm mx-auto mt-20">
      <input type="email" placeholder="Email" onChange={e => setEmail(e.target.value)} className="border p-2" />
      <input type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} className="border p-2" />
      <button onClick={handleLogin} className="bg-teal-600 text-white p-2">Login</button>
      <button onClick={handleSignup} className="bg-gray-200 p-2">Sign Up</button>
    </div>
  );
}
```

-----

## Section 13 — UI Development Using Vibe Coder

You can use v0.dev or bolt.new to generate beautiful UI code.

**Prompt Example for Dashboard:**

> "Create a Next.js Tailwind user dashboard for Mealithic. It should have a sidebar. The main area should display a greeting, a circular gauge for calories, and 4 meal cards (Breakfast, Lunch, Dinner, Snack). Use Teal (\#0D9488) as the primary color. Make sure to import `supabase` from `@/lib/supabase` to fetch the user's session."

*(Copy the generated React code into your `frontend/src/app/` folders and connect buttons to the `api.ts` functions).*

-----

## Section 14 — Running the System

Open 3 separate terminal windows:

**Terminal 1 — Backend (Node.js)**

```bash
cd backend
npm run dev
```

**Terminal 2 — ML Microservice (FastAPI)**

```bash
cd ml-service
source venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

**Terminal 3 — Frontend (Next.js)**

```bash
cd frontend
npm run dev
```

Verify everything is working:

  * Frontend: `http://localhost:3000`
  * Backend Health: `curl http://localhost:5000/health`
  * ML Health: `curl http://localhost:8000/health`

-----

## Section 15 — Deployment

### 15.1 Supabase

Your database and authentication are already deployed globally via Supabase\! No extra steps needed.

### 15.2 Backend API (Render)

1.  Push your code to GitHub.
2.  Go to Render.com -\> **New Web Service**.
3.  Select your repo, set Root Directory to `backend`.
4.  Build Command: `npm install`
5.  Start Command: `node src/app.js`
6.  Add Environment Variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, etc.).

### 15.3 ML Service (Render)

1.  Create another Render Web Service.
2.  Root Directory: `ml-service`
3.  Build Command: `pip install -r requirements.txt`
4.  Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 8000`

### 15.4 Frontend (Vercel)

1.  Go to https://www.google.com/search?q=Vercel.com -\> **New Project**.
2.  Select your repo, set Root Directory to `frontend`.
3.  Add Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_API_URL` pointing to Render).
4.  Click Deploy.