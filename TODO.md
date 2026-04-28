# Mealithic — Project TODO
### AI-Assisted Medical Nutrition Planning System
> **Stack:** Next.js · Node.js · PostgreSQL · Python FastAPI · OpenAI
> Track progress by checking off each task as you complete it.

---

## Legend
- 🔧 **Manual** — Requires coding or configuration by hand
- 🎨 **Vibe Coder** — UI to be generated using v0.dev / bolt.new / Lovable

---

## Section 1 — Development Environment Setup
> ⚠️ Complete ALL installations before moving to Section 2.

### 1.1 Core Tools
- [ ] 🔧 Install Node.js v18 or higher (nodejs.org → LTS)
- [ ] 🔧 Verify Node.js installation: `node -v` and `npm -v`
- [ ] 🔧 Install Python 3.10 or higher (python.org/downloads)
- [ ] 🔧 Verify Python installation: `python --version` and `pip --version`
- [ ] 🔧 Install PostgreSQL (postgresql.org/download) — note your postgres password
- [ ] 🔧 Verify PostgreSQL is running on port 5432
- [ ] 🔧 Install Git (git-scm.com/downloads)
- [ ] 🔧 Verify Git installation: `git --version`

### 1.2 VS Code & Extensions
- [ ] 🔧 Install Visual Studio Code (code.visualstudio.com)
- [ ] 🔧 Install VS Code extension: ESLint
- [ ] 🔧 Install VS Code extension: Prettier
- [ ] 🔧 Install VS Code extension: Tailwind CSS IntelliSense
- [ ] 🔧 Install VS Code extension: Python
- [ ] 🔧 Install VS Code extension: Prisma
- [ ] 🔧 Install VS Code extension: REST Client

### 1.3 Optional Tools
- [ ] 🔧 Install Docker Desktop (optional but recommended for containerized setup)
- [ ] 🔧 Install Postman (for API testing GUI)
- [ ] 🔧 Install pgAdmin or DBeaver (for database GUI)

---

## Section 2 — Project Initialization

### 2.1 Repository & Structure
- [ ] 🔧 Create project root folder: `mkdir mealithic && cd mealithic`
- [ ] 🔧 Initialize Git repository: `git init`
- [ ] 🔧 Create README.md with project title
- [ ] 🔧 Create all top-level folders: `frontend/`, `backend/`, `ml-service/`, `datasets/`, `docs/`, `scripts/`
- [ ] 🔧 Create `.gitignore` (exclude: `node_modules/`, `.env`, `.env.local`, `__pycache__/`, `*.pyc`, `venv/`, `.next/`, `dist/`, `*.pkl`)
- [ ] 🔧 Create initial commit: `git add . && git commit -m "project structure init"`
- [ ] 🔧 Create GitHub repository and push: `git remote add origin <url> && git push`

---

## Section 3 — Backend Setup

### 3.1 Initialization & Dependencies
- [ ] 🔧 `cd backend && npm init -y`
- [ ] 🔧 Install core dependencies: `npm install express cors dotenv bcrypt jsonwebtoken`
- [ ] 🔧 Install ORM: `npm install @prisma/client prisma`
- [ ] 🔧 Install utilities: `npm install express-validator axios`
- [ ] 🔧 Install OpenAI SDK: `npm install openai`
- [ ] 🔧 Install dev dependency: `npm install --save-dev nodemon`

### 3.2 Folder Structure
- [ ] 🔧 Create `backend/src/controllers/`
- [ ] 🔧 Create `backend/src/routes/`
- [ ] 🔧 Create `backend/src/services/`
- [ ] 🔧 Create `backend/src/middleware/`
- [ ] 🔧 Create `backend/src/models/`
- [ ] 🔧 Create `backend/src/config/`
- [ ] 🔧 Create `backend/prisma/`

### 3.3 Environment Configuration
- [ ] 🔧 Create `backend/.env` (never commit to git)
- [ ] 🔧 Set `DATABASE_URL` in `.env` (local PostgreSQL connection string)
- [ ] 🔧 Set `JWT_SECRET` in `.env`
- [ ] 🔧 Set `PORT=5000` in `.env`
- [ ] 🔧 Set `OPENAI_API_KEY` in `.env` (get from platform.openai.com)
- [ ] 🔧 Set `ML_SERVICE_URL=http://localhost:8000` in `.env`
- [ ] 🔧 Set `NODE_ENV=development` in `.env`
- [ ] 🔧 Update `backend/package.json` scripts: add `start`, `dev`, `db:migrate`, `db:seed`, `db:studio`

### 3.4 Core Server Files
- [ ] 🔧 Create `backend/src/app.js` — main Express server with all route mounts and CORS
- [ ] 🔧 Add health check endpoint: `GET /health`

### 3.5 Authentication
- [ ] 🔧 Create `backend/src/middleware/authMiddleware.js` — JWT verify middleware (`protect` function)
- [ ] 🔧 Create `backend/src/controllers/authController.js` — `signup` and `login` functions
- [ ] 🔧 Create `backend/src/routes/authRoutes.js` — `POST /signup`, `POST /login`

### 3.6 Remaining Controllers & Routes
- [ ] 🔧 Create `backend/src/controllers/mealController.js` — `generatePlan` and `getWeekly`
- [ ] 🔧 Create `backend/src/routes/mealRoutes.js` — `POST /generate`, `GET /weekly` (protected)
- [ ] 🔧 Create `backend/src/controllers/chatbotController.js` — `ask` function
- [ ] 🔧 Create `backend/src/routes/chatbotRoutes.js` — `POST /ask` (protected)
- [ ] 🔧 Create `backend/src/routes/onboardingRoutes.js` — `POST /profile`, `/preferences`, `/conditions` (protected)
- [ ] 🔧 Create `backend/src/routes/swapRoutes.js` — `POST /meal` (protected)
- [ ] 🔧 Create `backend/src/routes/recipeRoutes.js` — `POST /generate` (protected)
- [ ] 🔧 Create `backend/src/routes/mlRoutes.js` — `POST /predict` (protected)
- [ ] 🔧 Create `backend/src/routes/adminRoutes.js` — `POST /foods`, `PUT /condition-rule`
- [ ] 🔧 Create `backend/src/routes/temporaryRoutes.js` — `POST /activate` (protected)
- [ ] 🔧 Create matching controllers for onboarding, swap, recipe, admin, and temporary routes

---

## Section 4 — Database Setup

### 4.1 PostgreSQL
- [ ] 🔧 Open `psql` and create database: `CREATE DATABASE mealithic;`
- [ ] 🔧 Verify database exists: `\l` in psql

### 4.2 Prisma Schema (22 tables)
- [ ] 🔧 Create `backend/prisma/schema.prisma` with generator and datasource config
- [ ] 🔧 Add model: `users` (user_id, name, email, password_hash, created_at)
- [ ] 🔧 Add model: `user_profiles` (profile_id, user_id FK, age, gender, height_cm, weight_kg, activity_level, goal, bmi, bmr, calorie_target)
- [ ] 🔧 Add model: `user_preferences` (pref_id, user_id FK, diet_style, cuisine, meal_frequency, cooking_time)
- [ ] 🔧 Add model: `conditions` (condition_id, name, category, condition_type)
- [ ] 🔧 Add model: `condition_rules` (rule_id, condition_id FK, severity, rules_json)
- [ ] 🔧 Add model: `user_conditions` (user_condition_id, user_id FK, condition_id FK, severity)
- [ ] 🔧 Add model: `allergies` (allergy_id, name unique)
- [ ] 🔧 Add model: `user_allergies` (id, user_id FK, allergy_id FK)
- [ ] 🔧 Add model: `foods` (food_id, name, category, diet_style, cuisine, calories, protein_g, carbs_g, fat_g, fiber_g, sugar_g, sodium_mg, ingredients)
- [ ] 🔧 Add model: `food_tags` (tag_id, name unique)
- [ ] 🔧 Add model: `food_tag_mapping` (id, food_id FK, tag_id FK)
- [ ] 🔧 Add model: `meal_templates` (template_id, meal_type, protein_source, carb_source, vegetable, extra, diet_style, cuisine)
- [ ] 🔧 Add model: `meals` (meal_id, name, meal_type, total_calories, total_protein, total_carbs, total_fat, total_fiber, total_sugar, total_sodium, cuisine, diet_style, food_ids)
- [ ] 🔧 Add model: `meal_plans` (plan_id, user_id FK, start_date, end_date, calorie_target)
- [ ] 🔧 Add model: `meal_plan_items` (item_id, plan_id FK, meal_id FK, day_number, meal_type)
- [ ] 🔧 Add model: `meal_recipes` (recipe_id, meal_id FK unique, ingredients, steps, health_explanation, generated_by_ai)
- [ ] 🔧 Add model: `meal_scores` (score_id, meal_id FK unique, nutrition_score, ml_score, final_score)
- [ ] 🔧 Add model: `user_meal_feedback` (feedback_id, user_id FK, meal_id FK, action, timestamp)
- [ ] 🔧 Add model: `temporary_conditions` (temp_id, condition_id FK unique, duration_days, rules_json, preferred_foods, avoid_foods)
- [ ] 🔧 Add model: `user_temporary_conditions` (id, user_id FK, condition_id, activated_at, expires_at)
- [ ] 🔧 Add model: `user_nutrition_constraints` (id, user_id unique, constraints_json, updated_at)
- [ ] 🔧 Verify all foreign key relations and `@relation` annotations are correct

### 4.3 Migrations & Seeding
- [ ] 🔧 Run initial migration: `npx prisma migrate dev --name init`
- [ ] 🔧 Verify: "Your database is now in sync with your schema"
- [ ] 🔧 Create `backend/prisma/seed.js`
- [ ] 🔧 Seed all 24 permanent conditions (Metabolic, Cardiovascular, Digestive, Kidney, Hormonal, Deficiency categories)
- [ ] 🔧 Seed all 6 temporary conditions (Diarrhea, Constipation, Fever, Cold/Flu, Food Poisoning, Dehydration)
- [ ] 🔧 Seed condition rules for each condition with mild/moderate/severe severity variants
- [ ] 🔧 Seed sample food dataset (minimum 10 foods across all meal types and diet styles)
- [ ] 🔧 Seed allergy list: peanuts, gluten, dairy, shellfish, tree nuts, soy, eggs
- [ ] 🔧 Run seed: `node prisma/seed.js`
- [ ] 🔧 Verify: "Database seeded successfully!"
- [ ] 🔧 Open Prisma Studio to visually confirm data: `npx prisma studio`

---

## Section 5 — Rule Engine Implementation

### 5.1 Metabolic Calculator
- [ ] 🔧 Implement `calculateBMR(weight_kg, height_cm, age, gender)` — Mifflin-St Jeor equation
- [ ] 🔧 Implement `calculateCalorieTarget(bmr, activity_level, goal)` — activity multipliers + goal adjustment
- [ ] 🔧 Verify: weight_loss → 75% maintenance, muscle_gain → 110%, maintain → 100%

### 5.2 Rule Merging Algorithm
- [ ] 🔧 Implement `mergeRules(rulesArray)` — iterate all rules, apply strictest-rule-wins logic
- [ ] 🔧 Handle `_max` keys: `Math.min()` to keep most restrictive maximum
- [ ] 🔧 Handle `_min` keys: `Math.max()` to keep most demanding minimum
- [ ] 🔧 Handle boolean flags: OR logic (`||`)

### 5.3 Main buildConstraints Function
- [ ] 🔧 Create `backend/src/services/ruleEngineService.js`
- [ ] 🔧 Load user profile and compute BMR + calorie target
- [ ] 🔧 Load all active `user_conditions` with joined `condition_rules`
- [ ] 🔧 Match each condition to the correct severity rule, fall back to first available
- [ ] 🔧 Merge all permanent condition rules using `mergeRules()`
- [ ] 🔧 Load active `user_temporary_conditions` where `expires_at > now`
- [ ] 🔧 Fetch `temporary_conditions` rules and merge on top (temporary overrides permanent)
- [ ] 🔧 Apply goal-based adjustments (calorie_deficit_pct, protein_min_g for muscle gain)
- [ ] 🔧 Upsert final constraints into `user_nutrition_constraints` table
- [ ] 🔧 Export `buildConstraints`, `calculateBMR`, `calculateCalorieTarget`, `mergeRules`

### 5.4 Verify Rule Engine Output
- [ ] 🔧 Test with a user having Type 2 Diabetes (moderate) + Hypertension
- [ ] 🔧 Confirm output: `{ carbs_max_g: 180, sodium_max_mg: 1500, sugar_max_g: 35, fiber_min_g: 30 }`

---

## Section 6 — Meal Generation Engine

### 6.1 Food Filtering
- [ ] 🔧 Create `backend/src/services/mealGeneratorService.js`
- [ ] 🔧 Implement `filterFoods(userId, constraints, dietStyle)` function
- [ ] 🔧 Load user allergies and extract allergen names
- [ ] 🔧 Build Prisma filter conditions for carbs_max_g, sugar_max_g, sodium_max_mg, fat_max_g
- [ ] 🔧 Implement diet style hierarchy filter (vegan ⊂ vegetarian ⊂ eggetarian ⊂ nonveg)
- [ ] 🔧 Filter out any food whose ingredients contain an allergen name

### 6.2 Candidate Meal Generation
- [ ] 🔧 Implement `buildMeal(foods, mealType)` — combine food items, sum all nutritional values, return meal object
- [ ] 🔧 Implement `generateCandidateMeal(filteredFoods, mealType, constraints)` — random protein + carb + vegetable combo
- [ ] 🔧 Handle snack slot: select foods with calories < 150
- [ ] 🔧 Generate 3 candidate meals per slot for diversity

### 6.3 Scoring
- [ ] 🔧 Implement `scoreMealWithML(meal, userProfile)` — POST to ML service, return score with 0.5 fallback
- [ ] 🔧 Implement `calculateNutritionScore(meal, constraints)` — penalize violations
- [ ] 🔧 Implement final_score formula: `0.6 × ML + 0.3 × nutrition + 0.1 × cuisine_match`

### 6.4 7-Day Meal Plan Generator
- [ ] 🔧 Implement `generateMealPlan(userId)` — main orchestrator function
- [ ] 🔧 Call `buildConstraints()` and load user profile + preferences
- [ ] 🔧 Call `filterFoods()` to get safe food pool
- [ ] 🔧 Create `meal_plans` record in database
- [ ] 🔧 Loop days 1–7, slots breakfast/lunch/dinner/snack
- [ ] 🔧 Generate 3 candidates per slot, score all, select highest `final_score`
- [ ] 🔧 Insert selected meal into `meals` table, collect `meal_plan_items`
- [ ] 🔧 Bulk insert all `meal_plan_items` with `createMany`
- [ ] 🔧 Return `{ plan_id, target_calories }` to controller
- [ ] 🔧 Export `generateMealPlan` and `filterFoods`

### 6.5 Smart Meal Swap Service
- [ ] 🔧 Create `backend/src/services/swapService.js`
- [ ] 🔧 Load user constraints and filtered food pool
- [ ] 🔧 Generate 5+ candidate meals for the requested slot
- [ ] 🔧 Remove the current meal from candidates
- [ ] 🔧 Score and rank remaining candidates using ML + nutrition score
- [ ] 🔧 Return top 3 alternatives

### 6.6 Temporary Condition Service
- [ ] 🔧 Create or extend service to handle `POST /api/temporary/activate`
- [ ] 🔧 On activation: set `activated_at = now()` and `expires_at = now() + duration_days`
- [ ] 🔧 Upsert into `user_temporary_conditions` table
- [ ] 🔧 Re-trigger `buildConstraints()` to apply temporary rules immediately

---

## Section 7 — Machine Learning Service

### 7.1 Environment Setup
- [ ] 🔧 `cd ml-service`
- [ ] 🔧 Create Python virtual environment: `python -m venv venv`
- [ ] 🔧 Activate virtual environment (Mac/Linux: `source venv/bin/activate`, Windows: `venv\Scripts\activate`)
- [ ] 🔧 Install dependencies: `pip install fastapi uvicorn pandas scikit-learn joblib numpy`
- [ ] 🔧 Create `ml-service/requirements.txt` (pin exact versions: fastapi 0.104.0, uvicorn 0.24.0, scikit-learn 1.3.0, etc.)
- [ ] 🔧 Create folder structure: `app/`, `models/`, `training/`, `data/`

### 7.2 Training Script
- [ ] 🔧 Create `ml-service/training/train_model.py`
- [ ] 🔧 Implement `generate_synthetic_data(n=500)` — synthetic meal interaction data
- [ ] 🔧 Implement label encoding for `meal_type`, `cuisine`, and `goal` columns
- [ ] 🔧 Define feature set: protein, carbs, fat, fiber, calories, meal_type_enc, cuisine_enc, goal_enc
- [ ] 🔧 Implement 80/20 train/test split
- [ ] 🔧 Train `RandomForestClassifier(n_estimators=100, random_state=42)`
- [ ] 🔧 Print accuracy score
- [ ] 🔧 Save trained model: `joblib.dump(model, '../models/meal_recommendation.pkl')`
- [ ] 🔧 Save label encoders: `joblib.dump(encoders, '../models/label_encoders.pkl')`
- [ ] 🔧 Run training: `python training/train_model.py` — verify accuracy ≥ 0.75 and model saved

### 7.3 FastAPI Prediction Service
- [ ] 🔧 Create `ml-service/app/main.py`
- [ ] 🔧 Load model and encoders at startup with try/except (graceful fallback if model missing)
- [ ] 🔧 Define `UserFeatures` Pydantic model (goal, diet_style)
- [ ] 🔧 Define `MealFeatures` Pydantic model (protein, carbs, fat, fiber, calories, meal_type, cuisine)
- [ ] 🔧 Define `PredictRequest` model combining UserFeatures + MealFeatures
- [ ] 🔧 Implement `GET /health` — return model load status
- [ ] 🔧 Implement `POST /predict-meal-score` — encode features, run `predict_proba`, return score 0–1
- [ ] 🔧 Start service: `uvicorn app.main:app --reload --port 8000`
- [ ] 🔧 Test: `curl http://localhost:8000/health` — verify `{"status":"ok","model_loaded":true}`

---

## Section 8 — AI Integration

### 8.1 AI Recipe Generator
- [ ] 🔧 Create `backend/src/services/recipeService.js`
- [ ] 🔧 Initialize OpenAI client with `process.env.OPENAI_API_KEY`
- [ ] 🔧 Implement `generateRecipe(mealId, userId)` function
- [ ] 🔧 Check `meal_recipes` table first — return cached recipe if exists (avoid duplicate API calls)
- [ ] 🔧 Load meal data and user nutrition constraints
- [ ] 🔧 Build structured prompt: meal name, diet style, nutrition targets, constraints
- [ ] 🔧 Request JSON response format: `{ ingredients, steps, health_explanation }`
- [ ] 🔧 Parse JSON response with try/catch — use fallback text if parse fails
- [ ] 🔧 Store result in `meal_recipes` table with `generated_by_ai: true`
- [ ] 🔧 Return saved recipe record

### 8.2 Nutrition Chatbot Service
- [ ] 🔧 Create `backend/src/services/aiChatService.js`
- [ ] 🔧 Initialize OpenAI client
- [ ] 🔧 Implement `chat(userId, question)` function
- [ ] 🔧 Load user profile, preferences, active conditions, and nutrition constraints
- [ ] 🔧 Build system prompt with user context: goal, conditions, diet style, calorie target
- [ ] 🔧 Call `gpt-3.5-turbo` with system prompt + user question, max_tokens: 200
- [ ] 🔧 Return `{ answer: response.content }`

### 8.3 OpenAI Account Setup
- [ ] 🔧 Create account at platform.openai.com
- [ ] 🔧 Navigate to API Keys → Create new secret key
- [ ] 🔧 Add key to `backend/.env` as `OPENAI_API_KEY=sk-...`
- [ ] 🔧 Verify account has available credits

---

## Section 9 — Frontend Setup (Manual)

### 9.1 Initialize Next.js
- [ ] 🔧 From project root: `npx create-next-app@latest frontend --typescript --tailwind --app --no-git`
- [ ] 🔧 Verify: TypeScript, Tailwind, App Router, ESLint all selected
- [ ] 🔧 `cd frontend`

### 9.2 Install Frontend Dependencies
- [ ] 🔧 `npm install axios recharts`
- [ ] 🔧 `npm install @radix-ui/react-dialog @radix-ui/react-progress`
- [ ] 🔧 `npm install lucide-react`
- [ ] 🔧 Run `npx shadcn-ui@latest init` (choose Default style, slate, yes to CSS variables)
- [ ] 🔧 Add shadcn components: `button card input label badge dialog progress tabs select`

### 9.3 Environment & API Layer
- [ ] 🔧 Create `frontend/.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:5000/api`
- [ ] 🔧 Create `frontend/src/services/api.ts` — Axios instance with base URL and JWT interceptor
- [ ] 🔧 Export: `signup`, `login`, `saveProfile`, `savePreferences`, `saveConditions`
- [ ] 🔧 Export: `generateMealPlan`, `getWeeklyPlan`, `swapMeal`
- [ ] 🔧 Export: `getRecipe`, `askChatbot`

### 9.4 Auth Utilities
- [ ] 🔧 Create `frontend/src/hooks/useAuth.ts` — manage token in localStorage, expose user state
- [ ] 🔧 Create `frontend/src/utils/helpers.ts` — common utility functions
- [ ] 🔧 Create `frontend/src/utils/constants.ts` — API base URL, condition categories, etc.

---

## Section 10 — UI Development (Vibe Coder)
> Use **v0.dev**, **bolt.new**, or **Lovable**. Paste each prompt, download the generated code, and place it in the matching file path.

### 10.1 Landing Page
- [ ] 🎨 Generate Landing Page UI using Vibe Coder
  - Prompt covers: dark/teal design, hero section, 6 feature cards, How It Works (3 steps), responsive navbar
  - Place generated code in: `frontend/src/app/page.tsx` (or `frontend/src/pages/index.tsx`)
- [ ] 🔧 Replace any mock data or placeholder links with real routes

### 10.2 Authentication Pages
- [ ] 🎨 Generate Login Page UI using Vibe Coder
  - Form fields: email, password; Login button; link to signup
  - Place in: `frontend/src/pages/login.tsx`
- [ ] 🎨 Generate Signup Page UI using Vibe Coder
  - Form fields: name, email, password, confirm password
  - Place in: `frontend/src/pages/signup.tsx`
- [ ] 🔧 Wire Login form to `login()` API call, store JWT token in localStorage
- [ ] 🔧 Wire Signup form to `signup()` API call, redirect to onboarding on success

### 10.3 Onboarding Wizard (9 Steps)
- [ ] 🎨 Generate Onboarding Wizard UI using Vibe Coder
  - Prompt covers all 9 steps: Account → Metrics (live BMI) → Goal → Categories → Conditions → Follow-up → Temporary → Lifestyle → Review
  - Progress bar showing current step, Previous/Next navigation, teal color scheme
  - Place in: `frontend/src/pages/onboarding.tsx`
- [ ] 🔧 Wire Step 1 form to `signup()` API call
- [ ] 🔧 Wire Step 2–3 data to `saveProfile()` API call
- [ ] 🔧 Wire Step 5–6 conditions to `saveConditions()` API call
- [ ] 🔧 Wire Step 8 preferences to `savePreferences()` API call
- [ ] 🔧 On Step 9 confirm: trigger `generateMealPlan()` and redirect to dashboard

### 10.4 User Dashboard
- [ ] 🎨 Generate Dashboard UI using Vibe Coder
  - Sidebar, calorie gauge (Recharts), today's 4 meal cards with Swap buttons, macro progress bars, weekly 7-day grid, conditions badges
  - Place in: `frontend/src/pages/dashboard.tsx`
- [ ] 🔧 Wire to `getWeeklyPlan()` API call on page load
- [ ] 🔧 Display real user name from auth context
- [ ] 🔧 Wire Swap buttons to swap modal

### 10.5 Meal Plan Page
- [ ] 🎨 Generate Meal Plan Page UI using Vibe Coder
  - 7-day tab strip, meal cards with nutrition chips, View Recipe button (modal), Swap Meal button (panel with 3 alternatives)
  - Place in: `frontend/src/pages/meal-plan.tsx`
- [ ] 🔧 Wire View Recipe button to `getRecipe(mealId)` API call
- [ ] 🔧 Wire Swap button to `swapMeal({ meal_type, current_meal_id })` API call
- [ ] 🔧 Populate swap panel with 3 returned alternatives

### 10.6 Nutrition Charts Page
- [ ] 🎨 Generate Nutrition Insights Page UI using Vibe Coder
  - Recharts: line chart (calorie trend vs target), donut chart (macro split), bar chart (weekly nutrition), circular progress gauge, constraint list, nutrient checklist
  - Place in: `frontend/src/pages/nutrition-insights.tsx`
- [ ] 🔧 Wire charts to weekly meal plan data from `getWeeklyPlan()`
- [ ] 🔧 Display active nutrition constraints from user profile

### 10.7 AI Nutrition Chatbot UI
- [ ] 🎨 Generate AI Chatbot UI using Vibe Coder
  - Full-page chat, right-aligned user bubbles (teal), left-aligned bot bubbles (white), typing indicator, quick question pills, auto-scroll
  - Place in: `frontend/src/pages/chatbot.tsx`
- [ ] 🔧 Wire send button to `askChatbot(question)` API call
- [ ] 🔧 Display returned `answer` as bot message
- [ ] 🔧 Show animated typing indicator while awaiting response

### 10.8 Admin Dashboard
- [ ] 🎨 Generate Admin Dashboard UI using Vibe Coder
  - Dark sidebar, 5 sections: Food Database table (Add/Edit/Delete), Condition Rules table (editable rules_json), Meal Templates table, Users table, Analytics stat cards
  - Place in: `frontend/src/pages/admin/dashboard.tsx`
- [ ] 🔧 Wire Food table to `POST /api/admin/foods` for adding foods
- [ ] 🔧 Wire Condition Rules save to `PUT /api/admin/condition-rule`
- [ ] 🔧 Protect admin routes (redirect non-admins)

---

## Section 11 — API Integration & Wiring

### 11.1 Protected Route Guard
- [ ] 🔧 Create auth guard component/HOC that redirects to `/login` if no JWT token found
- [ ] 🔧 Apply guard to: dashboard, meal-plan, nutrition-insights, chatbot, admin pages

### 11.2 Onboarding API Controller
- [ ] 🔧 Create `backend/src/controllers/onboardingController.js`
- [ ] 🔧 Implement `saveProfile` — upsert into `user_profiles` with BMI/BMR calculation
- [ ] 🔧 Implement `savePreferences` — upsert into `user_preferences`
- [ ] 🔧 Implement `saveConditions` — bulk upsert into `user_conditions`

### 11.3 Swap & Temporary Controllers
- [ ] 🔧 Create `backend/src/controllers/swapController.js` — call `swapService.js`, return 3 alternatives
- [ ] 🔧 Create `backend/src/controllers/temporaryController.js` — activate condition, set expiry, rebuild constraints

### 11.4 Recipe & ML Controllers
- [ ] 🔧 Create `backend/src/controllers/recipeController.js` — call `recipeService.generateRecipe()`
- [ ] 🔧 Create `backend/src/controllers/mlController.js` — proxy request to FastAPI ML service

---

## Section 12 — Running the System Locally

- [ ] 🔧 Open Terminal 1 — start backend: `cd backend && npm run dev` — verify port 5000
- [ ] 🔧 Open Terminal 2 — start ML service: activate venv → `uvicorn app.main:app --reload --port 8000` — verify model loaded
- [ ] 🔧 Open Terminal 3 — start frontend: `cd frontend && npm run dev` — verify port 3000
- [ ] 🔧 Backend health check: `curl http://localhost:5000/health` → `{"status":"ok"}`
- [ ] 🔧 ML health check: `curl http://localhost:8000/health` → `{"model_loaded":true}`
- [ ] 🔧 Open `http://localhost:3000` in browser — verify landing page loads

### (Optional) Docker Compose
- [ ] 🔧 Create `mealithic/docker-compose.yml` with services: postgres, backend, ml-service, frontend
- [ ] 🔧 Test full stack with Docker: `docker-compose up --build`

---

## Section 13 — System Testing

### 13.1 Authentication
- [ ] 🔧 Test `POST /api/auth/signup` — verify returns `{ token, user_id, name }`
- [ ] 🔧 Test `POST /api/auth/login` — verify returns JWT token
- [ ] 🔧 Test protected route without token — verify 401 response
- [ ] 🔧 Test protected route with valid token — verify 200 response

### 13.2 Onboarding Flow
- [ ] 🔧 Test `POST /api/onboarding/profile` — verify profile stored in DB
- [ ] 🔧 Test `POST /api/onboarding/preferences` — verify preferences stored
- [ ] 🔧 Test `POST /api/onboarding/conditions` — verify conditions linked to user

### 13.3 Rule Engine
- [ ] 🔧 Add Type 2 Diabetes (moderate) to test user
- [ ] 🔧 Trigger `buildConstraints()` — verify `carbs_max_g: 180` in output
- [ ] 🔧 Add Hypertension — verify merged constraints include `sodium_max_mg: 1500`
- [ ] 🔧 Activate Diarrhea temporary condition — verify `fiber_max_g: 10` overrides permanent rules
- [ ] 🔧 Verify constraints saved to `user_nutrition_constraints` table

### 13.4 Meal Plan Generation
- [ ] 🔧 Test `POST /api/meals/generate` — verify `{ success: true, plan_id, target_calories }` returned
- [ ] 🔧 Test `GET /api/meals/weekly` — verify 7 days × 4 meals in response
- [ ] 🔧 Open Prisma Studio and confirm `meal_plans` and `meal_plan_items` records exist
- [ ] 🔧 Verify no meal in the plan violates the user's active constraints

### 13.5 Meal Swap
- [ ] 🔧 Test `POST /api/swap/meal` with `meal_type: "lunch"` — verify 3 alternative meals returned
- [ ] 🔧 Verify alternatives all satisfy nutrition constraints
- [ ] 🔧 Test swap UI button on meal plan page — verify panel shows 3 options

### 13.6 AI Features
- [ ] 🔧 Test `POST /api/recipes/generate` — verify ingredients, steps, health_explanation returned
- [ ] 🔧 Request same recipe again — verify it comes from cache (no duplicate API call)
- [ ] 🔧 Test `POST /api/chatbot/ask` with "Can I eat rice with diabetes?" — verify relevant answer
- [ ] 🔧 Test chatbot includes user condition context in response

### 13.7 ML Service
- [ ] 🔧 Test `POST http://localhost:8000/predict-meal-score` with sample features — verify score 0–1
- [ ] 🔧 Verify meal plan generation still works when ML service is offline (fallback score 0.5)

### 13.8 Frontend UI
- [ ] 🔧 Complete full onboarding flow in browser — verify all 9 steps work
- [ ] 🔧 Verify dashboard loads with today's meal plan
- [ ] 🔧 Verify nutrition charts render correctly
- [ ] 🔧 Verify chatbot sends and receives messages
- [ ] 🔧 Verify recipe modal opens with correct data
- [ ] 🔧 Verify meal swap panel shows 3 alternatives and selecting one updates the plan

---

## Section 14 — Deployment

### 14.1 Prepare for Deployment
- [ ] 🔧 Ensure all sensitive keys are in `.env` files (not committed to git)
- [ ] 🔧 Commit all code: `git add . && git commit -m "ready for deployment"`
- [ ] 🔧 Push to GitHub: `git push origin main`

### 14.2 Database — Neon PostgreSQL (Free)
- [ ] 🔧 Create account at neon.tech
- [ ] 🔧 Create new project named `mealithic`
- [ ] 🔧 Copy Neon connection string
- [ ] 🔧 Update `backend/.env`: set `DATABASE_URL` to Neon connection string
- [ ] 🔧 Run migrations against Neon: `npx prisma migrate deploy`
- [ ] 🔧 Seed Neon database: `node prisma/seed.js`
- [ ] 🔧 Verify data in Neon dashboard

### 14.3 Backend — Render.com (Free Tier)
- [ ] 🔧 Create account at render.com
- [ ] 🔧 Click New Web Service → connect GitHub repo
- [ ] 🔧 Set Root Directory: `backend`
- [ ] 🔧 Set Build Command: `npm install && npx prisma generate`
- [ ] 🔧 Set Start Command: `node src/app.js`
- [ ] 🔧 Add environment variables: `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY`, `ML_SERVICE_URL`, `NODE_ENV=production`
- [ ] 🔧 Deploy and wait for build to complete
- [ ] 🔧 Copy Render backend URL (e.g., `https://mealithic-backend.onrender.com`)
- [ ] 🔧 Test: `curl https://mealithic-backend.onrender.com/health`

### 14.4 ML Service — Render.com
- [ ] 🔧 Create another Render Web Service
- [ ] 🔧 Set Root Directory: `ml-service`
- [ ] 🔧 Set Build Command: `pip install -r requirements.txt && python training/train_model.py`
- [ ] 🔧 Set Start Command: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
- [ ] 🔧 Deploy and copy ML service URL
- [ ] 🔧 Update backend's `ML_SERVICE_URL` environment variable on Render with new ML URL
- [ ] 🔧 Test: `curl https://mealithic-ml.onrender.com/health`

### 14.5 Frontend — Vercel (Free)
- [ ] 🔧 Create account at vercel.com
- [ ] 🔧 Click New Project → import GitHub repository
- [ ] 🔧 Set Root Directory: `frontend`
- [ ] 🔧 Add environment variable: `NEXT_PUBLIC_API_URL=https://your-backend.onrender.com/api`
- [ ] 🔧 Click Deploy and wait for build
- [ ] 🔧 Copy Vercel project URL (e.g., `https://mealithic.vercel.app`)

---

## Section 15 — Final Verification

- [ ] 🔧 Open production URL in browser — verify landing page loads
- [ ] 🔧 Complete full signup and onboarding flow on production
- [ ] 🔧 Verify meal plan is generated correctly with real constraints
- [ ] 🔧 Verify nutrition constraints are applied (no violations in generated meals)
- [ ] 🔧 Test AI recipe generation on a real meal
- [ ] 🔧 Test nutrition chatbot with a condition-specific question
- [ ] 🔧 Test meal swap returns 3 valid alternatives
- [ ] 🔧 Verify all nutrition charts load on the insights page
- [ ] 🔧 Verify admin dashboard is accessible and functional
- [ ] 🔧 Test the full system with a second test user account
- [ ] 🔧 Check backend logs on Render for any runtime errors

---

## Troubleshooting Quick Reference

| Problem | Fix |
|---|---|
| Backend not starting | `cd backend && npm install && npm run dev` |
| Database connection refused | Start PostgreSQL service, verify `DATABASE_URL` in `.env` |
| Tables missing | `npx prisma migrate dev --name init` |
| Prisma client outdated | `npx prisma generate` |
| Seed data missing | `node prisma/seed.js` |
| ML model file missing | `cd ml-service/training && python train_model.py` |
| ML service offline | Meal generation falls back to score 0.5 — still works |
| OpenAI quota exceeded | Check credits at platform.openai.com/usage; fallback text will be used |
| Frontend build error | `cd frontend && rm -rf .next && npm run dev` |
| CORS error in browser | Add `app.use(cors({ origin: 'http://localhost:3000' }))` in `app.js` |
| JWT 401 errors | Re-login to get fresh token; verify `JWT_SECRET` is consistent |
| Port already in use | `kill $(lsof -t -i:5000)` (Mac/Linux) |
| Venv not active | `source venv/bin/activate` before running uvicorn |

---

## Progress Summary

| Section | Tasks | Status |
|---|---|---|
| 1 — Environment Setup | 14 tasks | ⬜ Not started |
| 2 — Project Init | 7 tasks | ⬜ Not started |
| 3 — Backend Setup | 26 tasks | ⬜ Not started |
| 4 — Database Setup | 34 tasks | ⬜ Not started |
| 5 — Rule Engine | 14 tasks | ⬜ Not started |
| 6 — Meal Generation | 20 tasks | ⬜ Not started |
| 7 — ML Service | 18 tasks | ⬜ Not started |
| 8 — AI Integration | 15 tasks | ⬜ Not started |
| 9 — Frontend Setup | 12 tasks | ⬜ Not started |
| 10 — UI (Vibe Coder) | 24 tasks | ⬜ Not started |
| 11 — API Wiring | 8 tasks | ⬜ Not started |
| 12 — Local Run | 8 tasks | ⬜ Not started |
| 13 — Testing | 24 tasks | ⬜ Not started |
| 14 — Deployment | 22 tasks | ⬜ Not started |
| 15 — Final Verification | 11 tasks | ⬜ Not started |
| **Total** | **~257 tasks** | |

---

> **Mealithic** — Built with Next.js · Node.js · PostgreSQL · Python FastAPI · OpenAI
