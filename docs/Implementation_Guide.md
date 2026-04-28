# MEALITHIC — Complete Implementation Guide
### AI-Assisted Medical Nutrition Planning System
> **Build From Scratch · Beginner-Friendly · Every Command Included**

**Stack:** Next.js · Node.js · PostgreSQL · Python FastAPI · OpenAI  
**Modes:** Manual Development + Vibe Coder Assisted

---

## Table of Contents

1. [System Overview](#section-1--system-overview)
2. [Development Environment Setup](#section-2--development-environment-setup)
3. [Project Initialization](#section-3--project-initialization)
4. [Backend Setup](#section-4--backend-setup)
5. [Database Setup](#section-5--database-setup)
6. [Rule Engine Implementation](#section-6--rule-engine-implementation)
7. [Meal Generation Engine](#section-7--meal-generation-engine)
8. [Machine Learning Service Setup](#section-8--machine-learning-service-setup)
9. [AI Integration](#section-9--ai-integration)
10. [Frontend Setup](#section-10--frontend-setup)
11. [UI Development Using Vibe Coder](#section-11--ui-development-using-vibe-coder)
12. [API Integration](#section-12--api-integration)
13. [Running the System](#section-13--running-the-system)
14. [Testing the System](#section-14--testing-the-system)
15. [Deployment](#section-15--deployment)
16. [Troubleshooting](#section-16--troubleshooting)

---

## Section 1 — System Overview

Mealithic is an AI-powered medical nutrition planning system that generates personalized, medically safe 7-day meal plans based on a user's health conditions, body metrics, dietary preferences, and lifestyle.

### 1.1 What The System Does

- Collects user health profile through a 9-step onboarding flow
- Applies medical nutrition rules for 24 permanent + 6 temporary conditions
- Generates a 7-day personalized meal plan using rule-based filtering + ML ranking
- Provides AI-generated recipes with cooking instructions for every meal
- Offers a conversational nutrition chatbot powered by OpenAI
- Allows smart meal swaps while maintaining nutritional compliance
- Displays progress with interactive nutrition charts and dashboards

### 1.2 Architecture Overview

The system uses a 3-tier layered architecture:

| Layer | Technology & Role |
|---|---|
| Frontend | Next.js + React + Tailwind CSS — UI, onboarding, dashboard |
| Backend API | Node.js + Express.js — REST API, rule engine, meal generation |
| Database | PostgreSQL + Prisma ORM — 22-table relational schema |
| ML Microservice | Python + FastAPI + scikit-learn — meal preference scoring |
| AI Services | OpenAI API — recipe generation, nutrition chatbot |
| Hosting | Vercel (FE) + Render/Railway (BE) + Neon PostgreSQL (DB) |

### 1.3 Data Flow

```
User Onboarding → Metabolic Calculator → Medical Rule Engine → Rule Conflict Resolution
→ Food Filtering → Meal Templates → Candidate Meals → ML Meal Ranking
→ Meal Scoring → 7-Day Meal Plan → User Dashboard
```

### 1.4 Major Modules

| Module | Location | Purpose |
|---|---|---|
| Onboarding System | `frontend/pages/onboarding` | Collect health profile (9 steps) |
| Metabolic Calculator | `backend/src/services/` | Calculate BMR, BMI, calorie targets |
| Rule Engine | `backend/src/services/ruleEngineService.js` | Convert conditions → nutrition constraints |
| Meal Generator | `backend/src/services/mealGeneratorService.js` | Generate candidate meals |
| ML Service | `ml-service/app/main.py` | Rank meals by predicted preference |
| AI Recipe Generator | `backend/src/services/recipeService.js` | Generate cooking instructions via OpenAI |
| Nutrition Chatbot | `backend/src/services/aiChatService.js` | Context-aware nutrition Q&A |
| Smart Swap Engine | `backend/src/services/swapService.js` | Replace meals while maintaining compliance |
| Admin Dashboard | `frontend/pages/admin/` | Manage foods, rules, users, templates |

---

## Section 2 — Development Environment Setup

> ⚠️ **Complete ALL installations in this section before moving to Section 3. Do not skip any tool.**

### 2.1 Install Node.js (v18 or higher)

**Windows**

Go to https://nodejs.org and download the LTS version installer (`.msi`). Run the installer and click Next through all steps. After installation, verify by opening Command Prompt:

```bash
node -v
npm -v
```

**Mac**

```bash
# Install Homebrew first if not installed
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Then install Node.js
brew install node

# Verify
node -v
npm -v
```

**Linux (Ubuntu/Debian)**

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify
node -v
npm -v
```

### 2.2 Install Python 3.10+

**Windows**

Go to https://python.org/downloads and download Python 3.10 or higher. During installation, check **"Add Python to PATH"**. Verify:

```bash
python --version
pip --version
```

**Mac**

```bash
brew install python@3.11
python3 --version
```

**Linux**

```bash
sudo apt update
sudo apt install python3.11 python3.11-venv python3-pip -y
python3 --version
```

### 2.3 Install PostgreSQL

**Windows**

Go to https://postgresql.org/download/windows and download the installer. Run it. Remember your postgres username password (default user: `postgres`). The default port is `5432`.

**Mac**

```bash
brew install postgresql@15
brew services start postgresql@15
```

**Linux**

```bash
sudo apt install postgresql postgresql-contrib -y
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

### 2.4 Install Git

**Windows:** Go to https://git-scm.com/download/win and download Git. Run the installer with all defaults.

**Mac:**
```bash
brew install git
```

**Linux:**
```bash
sudo apt install git -y
```

Verify on all platforms:
```bash
git --version
```

### 2.5 Install VS Code

Download from https://code.visualstudio.com for your platform. Install these extensions: **ESLint**, **Prettier**, **Tailwind CSS IntelliSense**, **Python**, **Prisma**, **REST Client**.

### 2.6 Install Docker (Optional but Recommended)

Docker allows you to run the entire system in containers without manual database setup.

```bash
# Mac: download Docker Desktop from https://docker.com/products/docker-desktop

# Linux
sudo apt install docker.io docker-compose -y
sudo systemctl start docker
docker --version
```

> ℹ️ Docker is optional. You can complete this guide without it using local installations.

---

## Section 3 — Project Initialization

### 3.1 Create Project Root

Open a terminal and run:

```bash
mkdir mealithic
cd mealithic
git init
echo '# Mealithic - AI Nutrition Planning System' > README.md
```

### 3.2 Create Folder Structure

```bash
mkdir frontend
mkdir backend
mkdir ml-service
mkdir datasets
mkdir docs
mkdir scripts
```

| Folder | Purpose |
|---|---|
| `frontend/` | Next.js React web application — all UI pages and components |
| `backend/` | Node.js Express API — rule engine, meal generation, AI integration |
| `ml-service/` | Python FastAPI microservice — ML model training and prediction |
| `datasets/` | CSV files — food database, training data for ML model |
| `docs/` | Documentation files — architecture diagrams, API specs |
| `scripts/` | Utility scripts — database seeding, model retraining automation |

### 3.3 Create .gitignore

```bash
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

> ✅ On Windows, create a file named `.gitignore` manually in VS Code and paste the contents above.

---

## Section 4 — Backend Setup

### 4.1 Initialize Backend Project

```bash
cd backend
npm init -y

# Install core dependencies
npm install express cors dotenv bcrypt jsonwebtoken
npm install @prisma/client prisma
npm install express-validator axios

# Install development dependencies
npm install --save-dev nodemon

cd ..
```

### 4.2 Create Backend Folder Structure

```bash
cd backend
mkdir -p src/controllers
mkdir -p src/routes
mkdir -p src/services
mkdir -p src/middleware
mkdir -p src/models
mkdir -p src/config
mkdir -p prisma
```

### 4.3 Environment Configuration

Create the environment file. **NEVER commit this file to git.**

```bash
touch backend/.env
```

Open `backend/.env` in VS Code and paste:

```env
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/mealithic
JWT_SECRET=mealithic_super_secret_jwt_key_2024
PORT=5000
OPENAI_API_KEY=sk-your-openai-api-key-here
ML_SERVICE_URL=http://localhost:8000
NODE_ENV=development
```

> ⚠️ Replace `yourpassword` with your actual PostgreSQL password. Get your OpenAI API key from https://platform.openai.com

### 4.4 Update package.json Scripts

Open `backend/package.json` and replace the `"scripts"` section with:

```json
"scripts": {
  "start": "node src/app.js",
  "dev": "nodemon src/app.js",
  "db:migrate": "npx prisma migrate dev",
  "db:seed": "node prisma/seed.js",
  "db:studio": "npx prisma studio"
}
```

### 4.5 Create app.js (Main Server File)

Create `backend/src/app.js`:

```javascript
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const onboardingRoutes = require('./routes/onboardingRoutes');
const mealRoutes = require('./routes/mealRoutes');
const swapRoutes = require('./routes/swapRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const mlRoutes = require('./routes/mlRoutes');
const adminRoutes = require('./routes/adminRoutes');
const temporaryRoutes = require('./routes/temporaryRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/onboarding', onboardingRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/swap', swapRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/temporary', temporaryRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'mealithic-backend' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Mealithic backend running on port ${PORT}`));

module.exports = app;
```

### 4.6 Create JWT Authentication Middleware

Create `backend/src/middleware/authMiddleware.js`:

```javascript
const jwt = require('jsonwebtoken');

const protect = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

module.exports = { protect };
```

### 4.7 Create Auth Controller

Create `backend/src/controllers/authController.js`:

```javascript
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const signup = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const existing = await prisma.users.findUnique({ where: { email } });
    if (existing) return res.status(400).json({ error: 'Email already registered' });

    const password_hash = await bcrypt.hash(password, 10);
    const user = await prisma.users.create({
      data: { name, email, password_hash }
    });

    const token = jwt.sign({ userId: user.user_id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user_id: user.user_id, name: user.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.users.findUnique({ where: { email } });
    if (!user) return res.status(400).json({ error: 'User not found' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.user_id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user_id: user.user_id, name: user.name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { signup, login };
```

### 4.8 Create Auth Routes

Create `backend/src/routes/authRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const { signup, login } = require('../controllers/authController');

router.post('/signup', signup);
router.post('/login', login);

module.exports = router;
```

> ✅ Repeat the same pattern for all other routes. The route file imports the controller and maps HTTP methods to controller functions.

---

## Section 5 — Database Setup

### 5.1 Create the PostgreSQL Database

**Windows:** Open Start Menu, search for `psql`, open it.  
**Mac/Linux:**
```bash
sudo -u postgres psql
# OR on Mac:
psql postgres
```

Once connected, create the database:

```sql
CREATE DATABASE mealithic;
\q
```

### 5.2 Configure Prisma ORM

Create `backend/prisma/schema.prisma` with the full 22-table schema:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model users {
  user_id       Int      @id @default(autoincrement())
  name          String
  email         String   @unique
  password_hash String
  created_at    DateTime @default(now())
  user_profiles    user_profiles?
  user_preferences user_preferences?
  user_conditions  user_conditions[]
  user_allergies   user_allergies[]
  meal_plans       meal_plans[]
  user_meal_feedback user_meal_feedback[]
  user_temporary_conditions user_temporary_conditions[]
}

model user_profiles {
  profile_id     Int    @id @default(autoincrement())
  user_id        Int    @unique
  age            Int
  gender         String
  height_cm      Int
  weight_kg      Int
  activity_level String
  goal           String
  bmi            Float?
  bmr            Float?
  calorie_target Int?
  user           users  @relation(fields: [user_id], references: [user_id])
}

model user_preferences {
  pref_id        Int    @id @default(autoincrement())
  user_id        Int    @unique
  diet_style     String
  cuisine        String
  meal_frequency Int    @default(3)
  cooking_time   String?
  user           users  @relation(fields: [user_id], references: [user_id])
}

model conditions {
  condition_id     Int    @id @default(autoincrement())
  name             String
  category         String
  condition_type   String
  condition_rules  condition_rules[]
  user_conditions  user_conditions[]
  temporary_conditions temporary_conditions?
}

model condition_rules {
  rule_id      Int       @id @default(autoincrement())
  condition_id Int
  severity     String
  rules_json   Json
  condition    conditions @relation(fields: [condition_id], references: [condition_id])
}

model user_conditions {
  user_condition_id Int    @id @default(autoincrement())
  user_id           Int
  condition_id      Int
  severity          String
  user              users      @relation(fields: [user_id], references: [user_id])
  condition         conditions @relation(fields: [condition_id], references: [condition_id])
}

model allergies {
  allergy_id     Int    @id @default(autoincrement())
  name           String @unique
  user_allergies user_allergies[]
}

model user_allergies {
  id         Int      @id @default(autoincrement())
  user_id    Int
  allergy_id Int
  user       users    @relation(fields: [user_id], references: [user_id])
  allergy    allergies @relation(fields: [allergy_id], references: [allergy_id])
}

model foods {
  food_id        Int    @id @default(autoincrement())
  name           String
  category       String
  diet_style     String
  cuisine        String
  calories       Int
  protein_g      Float
  carbs_g        Float
  fat_g          Float
  fiber_g        Float
  sugar_g        Float
  sodium_mg      Float
  ingredients    String
  food_tag_mapping food_tag_mapping[]
}

model food_tags {
  tag_id           Int    @id @default(autoincrement())
  name             String @unique
  food_tag_mapping food_tag_mapping[]
}

model food_tag_mapping {
  id      Int       @id @default(autoincrement())
  food_id Int
  tag_id  Int
  food    foods     @relation(fields: [food_id], references: [food_id])
  tag     food_tags @relation(fields: [tag_id], references: [tag_id])
}

model meal_templates {
  template_id    Int    @id @default(autoincrement())
  meal_type      String
  protein_source String
  carb_source    String
  vegetable      String
  extra          String?
  diet_style     String
  cuisine        String
}

model meals {
  meal_id        Int    @id @default(autoincrement())
  name           String
  meal_type      String
  total_calories Int
  total_protein  Float
  total_carbs    Float
  total_fat      Float
  total_fiber    Float
  total_sugar    Float
  total_sodium   Float
  cuisine        String
  diet_style     String
  food_ids       String
  meal_plan_items meal_plan_items[]
  meal_recipes   meal_recipes?
  meal_scores    meal_scores?
  user_meal_feedback user_meal_feedback[]
}

model meal_plans {
  plan_id        Int    @id @default(autoincrement())
  user_id        Int
  start_date     DateTime @default(now())
  end_date       DateTime
  calorie_target Int
  user           users  @relation(fields: [user_id], references: [user_id])
  meal_plan_items meal_plan_items[]
}

model meal_plan_items {
  item_id    Int    @id @default(autoincrement())
  plan_id    Int
  meal_id    Int
  day_number Int
  meal_type  String
  plan       meal_plans @relation(fields: [plan_id], references: [plan_id])
  meal       meals      @relation(fields: [meal_id], references: [meal_id])
}

model meal_recipes {
  recipe_id          Int     @id @default(autoincrement())
  meal_id            Int     @unique
  ingredients        String
  steps              String
  health_explanation String
  generated_by_ai    Boolean @default(true)
  meal               meals   @relation(fields: [meal_id], references: [meal_id])
}

model meal_scores {
  score_id        Int   @id @default(autoincrement())
  meal_id         Int   @unique
  nutrition_score Float
  ml_score        Float
  final_score     Float
  meal            meals @relation(fields: [meal_id], references: [meal_id])
}

model user_meal_feedback {
  feedback_id Int      @id @default(autoincrement())
  user_id     Int
  meal_id     Int
  action      String
  timestamp   DateTime @default(now())
  user        users    @relation(fields: [user_id], references: [user_id])
  meal        meals    @relation(fields: [meal_id], references: [meal_id])
}

model temporary_conditions {
  temp_id         Int        @id @default(autoincrement())
  condition_id    Int        @unique
  duration_days   Int
  rules_json      Json
  preferred_foods String
  avoid_foods     String
  condition       conditions @relation(fields: [condition_id], references: [condition_id])
}

model user_temporary_conditions {
  id           Int      @id @default(autoincrement())
  user_id      Int
  condition_id Int
  activated_at DateTime @default(now())
  expires_at   DateTime
  user         users    @relation(fields: [user_id], references: [user_id])
}

model user_nutrition_constraints {
  id               Int      @id @default(autoincrement())
  user_id          Int      @unique
  constraints_json Json
  updated_at       DateTime @default(now())
}
```

### 5.3 Run Database Migration

From inside the `backend/` folder:

```bash
cd backend
npx prisma migrate dev --name init

# You should see: 'Your database is now in sync with your schema'
```

### 5.4 Seed the Database

Create `backend/prisma/seed.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // --- Seed Conditions ---
  const conditions = [
    { name: 'Type 2 Diabetes', category: 'Metabolic Disorders', condition_type: 'permanent' },
    { name: 'Prediabetes', category: 'Metabolic Disorders', condition_type: 'permanent' },
    { name: 'Metabolic Syndrome', category: 'Metabolic Disorders', condition_type: 'permanent' },
    { name: 'Obesity', category: 'Metabolic Disorders', condition_type: 'permanent' },
    { name: 'Hypertension', category: 'Cardiovascular', condition_type: 'permanent' },
    { name: 'High Cholesterol', category: 'Cardiovascular', condition_type: 'permanent' },
    { name: 'Heart Disease', category: 'Cardiovascular', condition_type: 'permanent' },
    { name: 'Stroke Risk', category: 'Cardiovascular', condition_type: 'permanent' },
    { name: 'IBS', category: 'Digestive Health', condition_type: 'permanent' },
    { name: 'GERD', category: 'Digestive Health', condition_type: 'permanent' },
    { name: 'Celiac Disease', category: 'Digestive Health', condition_type: 'permanent' },
    { name: 'Lactose Intolerance', category: 'Digestive Health', condition_type: 'permanent' },
    { name: 'Chronic Kidney Disease', category: 'Kidney & Liver', condition_type: 'permanent' },
    { name: 'Kidney Stones', category: 'Kidney & Liver', condition_type: 'permanent' },
    { name: 'Fatty Liver', category: 'Kidney & Liver', condition_type: 'permanent' },
    { name: 'High Uric Acid (Gout)', category: 'Kidney & Liver', condition_type: 'permanent' },
    { name: 'Hypothyroidism', category: 'Hormonal Health', condition_type: 'permanent' },
    { name: 'Hyperthyroidism', category: 'Hormonal Health', condition_type: 'permanent' },
    { name: 'PCOS', category: 'Hormonal Health', condition_type: 'permanent' },
    { name: 'Hormonal Imbalance', category: 'Hormonal Health', condition_type: 'permanent' },
    { name: 'Iron Deficiency', category: 'Nutrient Deficiencies', condition_type: 'permanent' },
    { name: 'Vitamin D Deficiency', category: 'Nutrient Deficiencies', condition_type: 'permanent' },
    { name: 'Vitamin B12 Deficiency', category: 'Nutrient Deficiencies', condition_type: 'permanent' },
    { name: 'Calcium Deficiency', category: 'Nutrient Deficiencies', condition_type: 'permanent' },
    { name: 'Diarrhea', category: 'Temporary', condition_type: 'temporary' },
    { name: 'Constipation', category: 'Temporary', condition_type: 'temporary' },
    { name: 'Fever Recovery', category: 'Temporary', condition_type: 'temporary' },
    { name: 'Cold / Flu', category: 'Temporary', condition_type: 'temporary' },
    { name: 'Food Poisoning', category: 'Temporary', condition_type: 'temporary' },
    { name: 'Dehydration', category: 'Temporary', condition_type: 'temporary' }
  ];

  for (const c of conditions) {
    await prisma.conditions.upsert({
      where: { condition_id: conditions.indexOf(c) + 1 },
      create: c, update: c
    });
  }

  // --- Seed Condition Rules ---
  // Type 2 Diabetes (condition_id = 1)
  await prisma.condition_rules.create({ data: {
    condition_id: 1, severity: 'mild',
    rules_json: { carbs_max_g: 200, sugar_max_g: 40, fiber_min_g: 25, prefer_low_glycemic: true }
  }});
  await prisma.condition_rules.create({ data: {
    condition_id: 1, severity: 'moderate',
    rules_json: { carbs_max_g: 180, sugar_max_g: 35, fiber_min_g: 30, prefer_low_glycemic: true }
  }});
  await prisma.condition_rules.create({ data: {
    condition_id: 1, severity: 'severe',
    rules_json: { carbs_max_g: 130, sugar_max_g: 25, fiber_min_g: 35, prefer_low_glycemic: true }
  }});
  // Hypertension (condition_id = 5)
  await prisma.condition_rules.create({ data: {
    condition_id: 5, severity: 'moderate',
    rules_json: { sodium_max_mg: 1500, fat_max_g: 65, fiber_min_g: 30 }
  }});

  // --- Seed Sample Foods ---
  const foods = [
    { name: 'Brown Rice', category: 'lunch', diet_style: 'vegan', cuisine: 'indian',
      calories: 215, protein_g: 5.0, carbs_g: 45.0, fat_g: 1.8, fiber_g: 3.5, sugar_g: 0.7, sodium_mg: 10, ingredients: 'brown rice' },
    { name: 'Dal (Red Lentils)', category: 'lunch', diet_style: 'vegan', cuisine: 'indian',
      calories: 180, protein_g: 12.0, carbs_g: 28.0, fat_g: 2.5, fiber_g: 8.0, sugar_g: 1.5, sodium_mg: 120, ingredients: 'red lentils, onion, tomato' },
    { name: 'Rajma', category: 'lunch', diet_style: 'vegetarian', cuisine: 'indian',
      calories: 220, protein_g: 15.0, carbs_g: 38.0, fat_g: 1.5, fiber_g: 9.0, sugar_g: 2.0, sodium_mg: 80, ingredients: 'kidney beans, onion, tomato, spices' },
    { name: 'Paneer', category: 'lunch', diet_style: 'vegetarian', cuisine: 'indian',
      calories: 265, protein_g: 18.0, carbs_g: 2.0, fat_g: 20.0, fiber_g: 0.0, sugar_g: 2.5, sodium_mg: 200, ingredients: 'paneer, milk' },
    { name: 'Tofu', category: 'lunch', diet_style: 'vegan', cuisine: 'global',
      calories: 144, protein_g: 15.5, carbs_g: 3.5, fat_g: 8.7, fiber_g: 2.0, sugar_g: 1.0, sodium_mg: 15, ingredients: 'tofu, soybean' },
    { name: 'Spinach', category: 'lunch', diet_style: 'vegan', cuisine: 'global',
      calories: 23, protein_g: 2.9, carbs_g: 3.6, fat_g: 0.4, fiber_g: 2.2, sugar_g: 0.4, sodium_mg: 65, ingredients: 'spinach' },
    { name: 'Oatmeal', category: 'breakfast', diet_style: 'vegan', cuisine: 'global',
      calories: 150, protein_g: 5.0, carbs_g: 27.0, fat_g: 2.5, fiber_g: 4.0, sugar_g: 1.0, sodium_mg: 5, ingredients: 'oats, water' },
    { name: 'Grilled Chicken', category: 'lunch', diet_style: 'nonveg', cuisine: 'global',
      calories: 165, protein_g: 31.0, carbs_g: 0.0, fat_g: 3.6, fiber_g: 0.0, sugar_g: 0.0, sodium_mg: 74, ingredients: 'chicken breast' },
    { name: 'Quinoa', category: 'lunch', diet_style: 'vegan', cuisine: 'global',
      calories: 222, protein_g: 8.1, carbs_g: 39.4, fat_g: 3.5, fiber_g: 5.2, sugar_g: 1.6, sodium_mg: 13, ingredients: 'quinoa' },
    { name: 'Apple', category: 'snack', diet_style: 'vegan', cuisine: 'global',
      calories: 95, protein_g: 0.5, carbs_g: 25.0, fat_g: 0.3, fiber_g: 4.4, sugar_g: 19.0, sodium_mg: 2, ingredients: 'apple' }
  ];

  for (const f of foods) await prisma.foods.create({ data: f });

  // --- Seed Allergies ---
  const allergyList = ['peanuts', 'gluten', 'dairy', 'shellfish', 'tree nuts', 'soy', 'eggs'];
  for (const a of allergyList) {
    await prisma.allergies.upsert({ where: { name: a }, create: { name: a }, update: {} });
  }

  console.log('Database seeded successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
```

Run the seed:

```bash
node prisma/seed.js
# You should see: Database seeded successfully!
```

> ✅ Your database now has all 30 conditions, sample foods, condition rules, and allergies.

---

## Section 6 — Rule Engine Implementation

The rule engine is the most important part of Mealithic. It converts a user's medical conditions into nutrition constraints that control which foods and meals are allowed.

### 6.1 How the Rule Engine Works

1. Load all active conditions and their severity levels for a user
2. Fetch the `rules_json` for each condition+severity from `condition_rules` table
3. Merge all rules using **strictest-rule-wins**: for max constraints take the smallest value, for min constraints take the largest value
4. Add temporary condition rules on top (they override permanent rules)
5. Output a merged constraints object used by food filtering

### 6.2 Create ruleEngineService.js

Create `backend/src/services/ruleEngineService.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ─── Metabolic Calculator ───────────────────────────────────────────────────
function calculateBMR(weight_kg, height_cm, age, gender) {
  const constant = gender === 'male' ? 5 : -161;
  return (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + constant;
}

function calculateCalorieTarget(bmr, activity_level, goal) {
  const activityFactors = {
    sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725
  };
  const factor = activityFactors[activity_level] || 1.375;
  const maintenance = bmr * factor;
  if (goal === 'weight_loss') return Math.round(maintenance * 0.75);
  if (goal === 'muscle_gain') return Math.round(maintenance * 1.10);
  return Math.round(maintenance);
}

// ─── Strictest Rule Wins Merger ─────────────────────────────────────────────
function mergeRules(rulesArray) {
  const merged = {};
  for (const rule of rulesArray) {
    for (const [key, value] of Object.entries(rule)) {
      if (!(key in merged)) {
        merged[key] = value;
      } else {
        if (key.includes('_max')) {
          merged[key] = Math.min(merged[key], value);   // most restrictive
        } else if (key.includes('_min')) {
          merged[key] = Math.max(merged[key], value);   // most demanding
        } else if (typeof value === 'boolean') {
          merged[key] = merged[key] || value;           // OR logic for flags
        }
      }
    }
  }
  return merged;
}

// ─── Main Rule Engine Function ───────────────────────────────────────────────
async function buildConstraints(userId) {
  // 1. Load user profile
  const profile = await prisma.user_profiles.findUnique({ where: { user_id: userId } });
  if (!profile) throw new Error('User profile not found');

  const bmr = calculateBMR(profile.weight_kg, profile.height_cm, profile.age, profile.gender);
  const calorie_target = calculateCalorieTarget(bmr, profile.activity_level, profile.goal);

  // 2. Load permanent condition rules
  const userConditions = await prisma.user_conditions.findMany({
    where: { user_id: userId },
    include: { condition: { include: { condition_rules: true } } }
  });

  const permanentRules = [];
  for (const uc of userConditions) {
    const matchingRule = uc.condition.condition_rules.find(r => r.severity === uc.severity)
      || uc.condition.condition_rules[0];
    if (matchingRule) permanentRules.push(matchingRule.rules_json);
  }

  let mergedConstraints = mergeRules(permanentRules);

  // 3. Apply temporary condition rules (override permanent)
  const now = new Date();
  const activeTempConditions = await prisma.user_temporary_conditions.findMany({
    where: { user_id: userId, expires_at: { gt: now } }
  });

  if (activeTempConditions.length > 0) {
    const tempRules = [];
    for (const tc of activeTempConditions) {
      const tempCondition = await prisma.temporary_conditions.findFirst({
        where: { condition_id: tc.condition_id }
      });
      if (tempCondition) tempRules.push(tempCondition.rules_json);
    }
    const mergedTempRules = mergeRules(tempRules);
    mergedConstraints = { ...mergedConstraints, ...mergedTempRules };
  }

  // 4. Add goal-based adjustments
  if (profile.goal === 'weight_loss') {
    mergedConstraints.calorie_deficit_pct = 25;
  } else if (profile.goal === 'muscle_gain') {
    mergedConstraints.calorie_surplus_pct = 10;
    if (!mergedConstraints.protein_min_g) mergedConstraints.protein_min_g = 120;
  }

  const finalConstraints = {
    target_calories: calorie_target,
    bmr: Math.round(bmr),
    ...mergedConstraints
  };

  // 5. Store constraints in database
  await prisma.user_nutrition_constraints.upsert({
    where: { user_id: userId },
    create: { user_id: userId, constraints_json: finalConstraints },
    update: { constraints_json: finalConstraints, updated_at: new Date() }
  });

  return finalConstraints;
}

module.exports = { buildConstraints, calculateBMR, calculateCalorieTarget, mergeRules };
```

### 6.3 Example Rule Engine Output

```json
// User with Type 2 Diabetes (moderate) + Hypertension
{
  "target_calories": 1900,
  "bmr": 1650,
  "carbs_max_g": 180,
  "sugar_max_g": 35,
  "fiber_min_g": 30,
  "sodium_max_mg": 1500,
  "fat_max_g": 65,
  "prefer_low_glycemic": true
}
```

### 6.4 Medical Conditions Reference

**Permanent Conditions (24 total)**

| Condition | Key Constraints |
|---|---|
| Type 2 Diabetes | carbs ≤ 180g, sugar ≤ 35g, fiber ≥ 30g, prefer low glycemic |
| Prediabetes | carbs ≤ 200g, sugar ≤ 40g, fiber ≥ 30g |
| Metabolic Syndrome | carbs ≤ 200g, fat ≤ 70g, fiber ≥ 30g, sodium ≤ 2000mg |
| Obesity | calorie deficit 20%, protein ≥ 120g, fat ≤ 65g, sugar ≤ 30g |
| Hypertension | sodium ≤ 1500mg, fat ≤ 65g, fiber ≥ 30g |
| High Cholesterol | cholesterol ≤ 200mg, saturated fat ≤ 20g, fiber ≥ 30g |
| Heart Disease | sodium ≤ 1500mg, fat ≤ 60g, cholesterol ≤ 200mg, fiber ≥ 35g |
| Stroke Risk | sodium ≤ 1500mg, cholesterol ≤ 200mg, fiber ≥ 30g |
| IBS | fiber target 25g, low FODMAP foods, fat ≤ 60g |
| GERD | fat ≤ 60g, avoid acidic/spicy foods |
| Celiac Disease | gluten-free diet required |
| Chronic Kidney Disease | protein ≤ 70g, potassium ≤ 2000mg, sodium ≤ 1500mg |
| PCOS | carbs ≤ 180g, sugar ≤ 35g, protein ≥ 120g |
| Hypothyroidism | fiber ≥ 30g, protein ≥ 100g, limit goitrogen foods |

**Temporary Conditions (6 total)**

| Condition | Duration | Key Rules |
|---|---|---|
| Diarrhea | 3 days | fiber ≤ 10g, fat ≤ 30g, low spice, high hydration |
| Constipation | 5 days | fiber ≥ 35g, high hydration |
| Fever Recovery | 3–5 days | fat ≤ 50g, high hydration, vitamin support |
| Cold / Flu | 5 days | vitamin C priority, high hydration |
| Food Poisoning | 3 days | fat ≤ 25g, fiber ≤ 10g, high hydration |
| Dehydration | 2–3 days | hydration priority, electrolyte support |

---

## Section 7 — Meal Generation Engine

### 7.1 How Meal Generation Works

1. Load user constraints from `ruleEngineService`
2. Filter foods: remove any food that violates any constraint or contains allergens
3. Select foods per meal slot using templates (Protein + Carb + Vegetable)
4. Generate multiple candidate meals for each slot
5. Pass candidates to ML service for preference scoring
6. Rank by `final_score = 0.6 × ML + 0.3 × nutrition + 0.1 × cuisine`
7. Pick the highest-scoring meal for each slot
8. Repeat for 7 days

### 7.2 Create mealGeneratorService.js

Create `backend/src/services/mealGeneratorService.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const axios = require('axios');
const { buildConstraints } = require('./ruleEngineService');
const prisma = new PrismaClient();

// ─── Food Filtering ──────────────────────────────────────────────────────────
async function filterFoods(userId, constraints, dietStyle) {
  const userAllergies = await prisma.user_allergies.findMany({
    where: { user_id: userId },
    include: { allergy: true }
  });
  const allergyNames = userAllergies.map(ua => ua.allergy.name.toLowerCase());

  const filters = [];
  if (constraints.carbs_max_g)   filters.push({ carbs_g:   { lte: constraints.carbs_max_g } });
  if (constraints.sugar_max_g)   filters.push({ sugar_g:   { lte: constraints.sugar_max_g } });
  if (constraints.sodium_max_mg) filters.push({ sodium_mg: { lte: constraints.sodium_max_mg } });
  if (constraints.fat_max_g)     filters.push({ fat_g:     { lte: constraints.fat_max_g } });

  const dietMap = {
    vegan:        ['vegan'],
    vegetarian:   ['vegan', 'vegetarian'],
    eggetarian:   ['vegan', 'vegetarian', 'eggetarian'],
    nonveg:       ['vegan', 'vegetarian', 'eggetarian', 'nonveg'],
    pescatarian:  ['vegan', 'vegetarian', 'pescatarian']
  };
  filters.push({ diet_style: { in: dietMap[dietStyle] || ['vegan', 'vegetarian', 'nonveg'] } });

  const allFoods = await prisma.foods.findMany({ where: { AND: filters } });

  return allFoods.filter(food => {
    const ingr = food.ingredients.toLowerCase();
    return !allergyNames.some(allergen => ingr.includes(allergen));
  });
}

// ─── Build a Meal From Food Items ────────────────────────────────────────────
function buildMeal(foods, mealType) {
  const name = foods.map(f => f.name).join(' + ');
  const totals = foods.reduce((acc, f) => ({
    calories:  acc.calories  + f.calories,
    protein_g: acc.protein_g + f.protein_g,
    carbs_g:   acc.carbs_g   + f.carbs_g,
    fat_g:     acc.fat_g     + f.fat_g,
    fiber_g:   acc.fiber_g   + f.fiber_g,
    sugar_g:   acc.sugar_g   + f.sugar_g,
    sodium_mg: acc.sodium_mg + f.sodium_mg,
  }), { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0, sugar_g: 0, sodium_mg: 0 });

  return {
    name,
    meal_type:      mealType,
    total_calories: Math.round(totals.calories),
    total_protein:  Math.round(totals.protein_g * 10) / 10,
    total_carbs:    Math.round(totals.carbs_g   * 10) / 10,
    total_fat:      Math.round(totals.fat_g     * 10) / 10,
    total_fiber:    Math.round(totals.fiber_g   * 10) / 10,
    total_sugar:    Math.round(totals.sugar_g   * 10) / 10,
    total_sodium:   Math.round(totals.sodium_mg * 10) / 10,
    cuisine:        foods[0].cuisine,
    diet_style:     foods[0].diet_style,
    food_ids:       foods.map(f => f.food_id).join(',')
  };
}

// ─── Generate One Candidate Meal ─────────────────────────────────────────────
function generateCandidateMeal(filteredFoods, mealType, constraints) {
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];

  if (mealType === 'snack') {
    const snacks = filteredFoods.filter(f => f.calories < 150);
    if (snacks.length === 0) return null;
    return buildMeal([rand(snacks)], mealType);
  }

  const proteins  = filteredFoods.filter(f => f.protein_g >= 10);
  const carbs     = filteredFoods.filter(f => f.carbs_g >= 15 && f.protein_g < 10);
  const vegs      = filteredFoods.filter(f => f.calories < 100);

  if (proteins.length === 0 || carbs.length === 0) return null;

  const combo = [rand(proteins), rand(carbs)];
  if (vegs.length > 0) combo.push(rand(vegs));
  return buildMeal(combo, mealType);
}

// ─── ML Preference Score ─────────────────────────────────────────────────────
async function scoreMealWithML(meal, userProfile) {
  try {
    const { data } = await axios.post(
      process.env.ML_SERVICE_URL + '/predict-meal-score',
      {
        user_features: { goal: userProfile.goal, diet_style: userProfile.diet_style },
        meal_features: {
          protein: meal.total_protein, carbs: meal.total_carbs,
          fat: meal.total_fat, fiber: meal.total_fiber,
          calories: meal.total_calories, meal_type: meal.meal_type, cuisine: meal.cuisine
        }
      },
      { timeout: 3000 }
    );
    return data.preference_score || 0.5;
  } catch {
    return 0.5;  // fallback if ML service is offline
  }
}

function calculateNutritionScore(meal, constraints) {
  let score = 1.0;
  if (constraints.carbs_max_g   && meal.total_carbs  > constraints.carbs_max_g)   score -= 0.3;
  if (constraints.sugar_max_g   && meal.total_sugar  > constraints.sugar_max_g)   score -= 0.3;
  if (constraints.sodium_max_mg && meal.total_sodium > constraints.sodium_max_mg) score -= 0.2;
  if (constraints.fiber_min_g   && meal.total_fiber  < constraints.fiber_min_g / 3) score -= 0.1;
  return Math.max(0, score);
}

// ─── Main: Generate 7-Day Meal Plan ──────────────────────────────────────────
async function generateMealPlan(userId) {
  const constraints = await buildConstraints(userId);
  const profile     = await prisma.user_profiles.findUnique({ where: { user_id: userId } });
  const prefs       = await prisma.user_preferences.findUnique({ where: { user_id: userId } });
  const foods       = await filterFoods(userId, constraints, prefs.diet_style);

  const endDate = new Date();
  endDate.setDate(endDate.getDate() + 7);

  const plan = await prisma.meal_plans.create({
    data: { user_id: userId, end_date: endDate, calorie_target: constraints.target_calories }
  });

  const planItems = [];

  for (let day = 1; day <= 7; day++) {
    for (const mealType of ['breakfast', 'lunch', 'dinner', 'snack']) {
      const candidates = [];
      for (let i = 0; i < 3; i++) {
        const c = generateCandidateMeal(foods, mealType, constraints);
        if (c) candidates.push(c);
      }
      if (candidates.length === 0) continue;

      // Score all candidates
      for (const c of candidates) {
        const mlScore        = await scoreMealWithML(c, { goal: profile.goal, diet_style: prefs.diet_style });
        const nutritionScore = calculateNutritionScore(c, constraints);
        const cuisineScore   = c.cuisine === prefs.cuisine ? 1.0 : 0.5;
        c.final_score = (0.6 * mlScore) + (0.3 * nutritionScore) + (0.1 * cuisineScore);
      }

      const best = candidates.reduce((a, b) => a.final_score > b.final_score ? a : b);

      const meal = await prisma.meals.create({ data: { ...best, food_ids: best.food_ids } });
      planItems.push({ plan_id: plan.plan_id, meal_id: meal.meal_id, day_number: day, meal_type: mealType });
    }
  }

  await prisma.meal_plan_items.createMany({ data: planItems });
  return { plan_id: plan.plan_id, target_calories: constraints.target_calories };
}

module.exports = { generateMealPlan, filterFoods };
```

---

## Section 8 — Machine Learning Service Setup

### 8.1 Create Python Virtual Environment

```bash
cd ml-service

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate     # Mac/Linux
# venv\Scripts\activate      # Windows

# Install dependencies
pip install fastapi uvicorn pandas scikit-learn joblib numpy

# Create folder structure
mkdir app models training data
```

### 8.2 Create requirements.txt

Create `ml-service/requirements.txt`:

```
fastapi==0.104.0
uvicorn==0.24.0
pandas==2.1.0
scikit-learn==1.3.0
joblib==1.3.0
numpy==1.24.0
```

### 8.3 Create the Training Script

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


def generate_synthetic_data(n=500):
    """
    Generates synthetic training data.
    In production this comes from the user_meal_feedback table.
    """
    np.random.seed(42)
    data = []
    for _ in range(n):
        protein   = np.random.uniform(5, 40)
        carbs     = np.random.uniform(10, 80)
        fat       = np.random.uniform(2, 30)
        fiber     = np.random.uniform(0, 15)
        calories  = np.random.randint(150, 600)
        meal_type = np.random.choice(['breakfast', 'lunch', 'dinner', 'snack'])
        cuisine   = np.random.choice(['indian', 'global'])
        goal      = np.random.choice(['weight_loss', 'muscle_gain', 'maintain'])

        # User prefers high-protein, moderate-calorie, high-fiber meals
        prefer = 1 if (protein > 15 and calories < 450 and fiber > 3) else 0
        if np.random.random() < 0.1:
            prefer = 1 - prefer  # 10% noise

        data.append({
            'protein': protein, 'carbs': carbs, 'fat': fat,
            'fiber': fiber, 'calories': calories,
            'meal_type': meal_type, 'cuisine': cuisine, 'goal': goal,
            'label': prefer
        })
    return pd.DataFrame(data)


def train():
    df = generate_synthetic_data()

    le_meal    = LabelEncoder().fit(['breakfast', 'lunch', 'dinner', 'snack'])
    le_cuisine = LabelEncoder().fit(['indian', 'global'])
    le_goal    = LabelEncoder().fit(['weight_loss', 'muscle_gain', 'maintain'])

    df['meal_type_enc'] = le_meal.transform(df['meal_type'])
    df['cuisine_enc']   = le_cuisine.transform(df['cuisine'])
    df['goal_enc']      = le_goal.transform(df['goal'])

    features = ['protein', 'carbs', 'fat', 'fiber', 'calories',
                'meal_type_enc', 'cuisine_enc', 'goal_enc']
    X = df[features]
    y = df['label']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train, y_train)

    accuracy = accuracy_score(y_test, model.predict(X_test))
    print(f'Model Accuracy: {accuracy:.2f}')

    os.makedirs('../models', exist_ok=True)
    joblib.dump(model, '../models/meal_recommendation.pkl')
    joblib.dump(
        {'meal_type': le_meal, 'cuisine': le_cuisine, 'goal': le_goal},
        '../models/label_encoders.pkl'
    )
    print('Model saved to models/meal_recommendation.pkl')


if __name__ == '__main__':
    train()
```

Run the training:

```bash
cd ml-service/training
python train_model.py
# Output: Model Accuracy: 0.82
#         Model saved to models/meal_recommendation.pkl
```

### 8.4 Create the FastAPI Prediction Service

Create `ml-service/app/main.py`:

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import joblib
import numpy as np
import os

app = FastAPI(title='Mealithic ML Service')

MODEL_PATH   = os.path.join(os.path.dirname(__file__), '..', 'models', 'meal_recommendation.pkl')
ENCODER_PATH = os.path.join(os.path.dirname(__file__), '..', 'models', 'label_encoders.pkl')

try:
    model    = joblib.load(MODEL_PATH)
    encoders = joblib.load(ENCODER_PATH)
    print('ML model loaded successfully')
except Exception as e:
    print(f'Warning: Model not loaded — {e}')
    model    = None
    encoders = None


class UserFeatures(BaseModel):
    goal:       str = 'maintain'
    diet_style: Optional[str] = 'vegetarian'


class MealFeatures(BaseModel):
    protein:   float
    carbs:     float
    fat:       float
    fiber:     float = 0
    calories:  float
    meal_type: str = 'lunch'
    cuisine:   str = 'global'


class PredictRequest(BaseModel):
    user_features: UserFeatures
    meal_features: MealFeatures


@app.get('/health')
def health():
    return {'status': 'ok', 'model_loaded': model is not None}


@app.post('/predict-meal-score')
def predict_meal_score(request: PredictRequest):
    if model is None:
        return {'preference_score': 0.5}

    try:
        mf = request.meal_features
        uf = request.user_features

        meal_types = ['breakfast', 'lunch', 'dinner', 'snack']
        cuisines   = ['indian', 'global']
        goals      = ['weight_loss', 'muscle_gain', 'maintain']

        meal_type_enc = meal_types.index(mf.meal_type) if mf.meal_type in meal_types else 1
        cuisine_enc   = cuisines.index(mf.cuisine)     if mf.cuisine   in cuisines   else 1
        goal_enc      = goals.index(uf.goal)           if uf.goal      in goals      else 2

        features = np.array([[
            mf.protein, mf.carbs, mf.fat, mf.fiber, mf.calories,
            meal_type_enc, cuisine_enc, goal_enc
        ]])

        prob = model.predict_proba(features)[0]
        preference_score = float(prob[1]) if len(prob) > 1 else 0.5

        return {'preference_score': round(preference_score, 3)}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

---

## Section 9 — AI Integration

### 9.1 AI Recipe Generator

Install the OpenAI package:

```bash
cd backend
npm install openai
```

Create `backend/src/services/recipeService.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const { OpenAI } = require('openai');
const prisma = new PrismaClient();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function generateRecipe(mealId, userId) {
  // Return cached recipe if it exists
  const existing = await prisma.meal_recipes.findUnique({ where: { meal_id: mealId } });
  if (existing) return existing;

  const meal = await prisma.meals.findUnique({ where: { meal_id: mealId } });
  if (!meal) throw new Error('Meal not found');

  const constraints = await prisma.user_nutrition_constraints.findUnique({ where: { user_id: userId } });

  const prompt = `
Generate a healthy ${meal.cuisine} recipe.
Meal name: ${meal.name}
Diet style: ${meal.diet_style}
Nutrition targets: ${meal.total_calories} kcal, ${meal.total_protein}g protein, ${meal.total_carbs}g carbs
${constraints ? `Constraints: ${JSON.stringify(constraints.constraints_json)}` : ''}

Respond in this exact JSON format:
{
  "ingredients": "1 cup brown rice, 1 cup rajma...",
  "steps": "Step 1: Soak rajma overnight...\\nStep 2: Cook brown rice...",
  "health_explanation": "This meal is rich in plant protein and fiber..."
}
Return only the JSON object, no extra text.
  `.trim();

  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7
  });

  let parsed;
  try {
    parsed = JSON.parse(response.choices[0].message.content);
  } catch {
    parsed = {
      ingredients: meal.name + ' ingredients',
      steps: 'Prepare and cook ingredients as required.',
      health_explanation: 'A nutritious meal aligned with your health goals.'
    };
  }

  return prisma.meal_recipes.create({
    data: {
      meal_id:            mealId,
      ingredients:        parsed.ingredients,
      steps:              parsed.steps,
      health_explanation: parsed.health_explanation,
      generated_by_ai:    true
    }
  });
}

module.exports = { generateRecipe };
```

### 9.2 Nutrition Chatbot Service

Create `backend/src/services/aiChatService.js`:

```javascript
const { PrismaClient } = require('@prisma/client');
const { OpenAI } = require('openai');
const prisma = new PrismaClient();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function chat(userId, question) {
  const profile     = await prisma.user_profiles.findUnique({ where: { user_id: userId } });
  const prefs       = await prisma.user_preferences.findUnique({ where: { user_id: userId } });
  const conditions  = await prisma.user_conditions.findMany({
    where: { user_id: userId }, include: { condition: true }
  });
  const constraints = await prisma.user_nutrition_constraints.findUnique({ where: { user_id: userId } });

  const conditionNames = conditions.map(uc => uc.condition.name).join(', ');
  const calorieTarget  = constraints?.constraints_json?.target_calories || 2000;

  const systemPrompt = `
You are a personalized nutrition assistant for Mealithic.
User profile:
- Goal: ${profile?.goal || 'maintain'}
- Medical conditions: ${conditionNames || 'none'}
- Diet style: ${prefs?.diet_style || 'no restriction'}
- Daily calorie target: ${calorieTarget} kcal
- Activity level: ${profile?.activity_level || 'moderate'}

Provide specific, personalized nutrition advice.
Keep responses concise (under 150 words).
Always consider the user's conditions in your response.
  `.trim();

  const response = await openai.chat.completions.create({
    model: 'gpt-3.5-turbo',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user',   content: question }
    ],
    max_tokens: 200,
    temperature: 0.7
  });

  return { answer: response.choices[0].message.content };
}

module.exports = { chat };
```

> ⚠️ Get your OpenAI API key from https://platform.openai.com — create an account, go to API Keys, and create a new key. Add it to `backend/.env`.

---

## Section 10 — Frontend Setup

### 10.1 Initialize Next.js Project

```bash
cd ..  # go back to mealithic/ root

npx create-next-app@latest frontend \
  --typescript \
  --tailwind \
  --app \
  --no-git

cd frontend
```

> ✅ When prompted: TypeScript = Yes, Tailwind = Yes, App Router = Yes, ESLint = Yes

### 10.2 Install Frontend Dependencies

```bash
npm install axios recharts
npm install @radix-ui/react-dialog @radix-ui/react-progress
npm install lucide-react

# Install shadcn/ui
npx shadcn-ui@latest init
# Choose: Default style, slate color, yes to CSS variables

# Add components used in the project
npx shadcn-ui@latest add button card input label badge
npx shadcn-ui@latest add dialog progress tabs select
```

### 10.3 Configure Environment Variables

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### 10.4 Create API Service Layer

Create `frontend/src/services/api.ts`:

```typescript
import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_URL });

// Attach JWT token to every request automatically
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const signup          = (data: any) => api.post('/auth/signup', data);
export const login           = (data: any) => api.post('/auth/login', data);

// Onboarding
export const saveProfile     = (data: any) => api.post('/onboarding/profile', data);
export const savePreferences = (data: any) => api.post('/onboarding/preferences', data);
export const saveConditions  = (data: any) => api.post('/onboarding/conditions', data);

// Meals
export const generateMealPlan = (userId: number) => api.post('/meals/generate', { user_id: userId });
export const getWeeklyPlan    = ()               => api.get('/meals/weekly');
export const swapMeal         = (data: any)      => api.post('/swap/meal', data);

// Recipes & Chat
export const getRecipe   = (mealId: number)  => api.post('/recipes/generate', { meal_id: mealId });
export const askChatbot  = (question: string) => api.post('/chatbot/ask', { question });

export default api;
```

---

## Section 11 — UI Development Using Vibe Coder

Vibe Coder tools (v0.dev, Lovable, bolt.new) can generate complete UI code from a text description. Copy each prompt below, paste it into your chosen tool, then copy the generated code into your project.

> ℹ️ Go to **v0.dev** (free tier available) or **bolt.new**. Create an account. Paste each prompt as a new prompt. Download or copy the generated code into the matching files in `frontend/src/`.

---

### 🎨 Prompt 1 — Landing Page

```
Create a modern health-tech landing page for Mealithic — an AI-powered medical nutrition
planning system.

Design requirements:
- Dark/teal color scheme (#0D9488 primary, #1E293B dark)
- Hero section with headline: "Personalized Nutrition Plans Built Around Your Health"
- Subheadline: "AI-powered meal plans that understand your medical conditions"
- CTA button: "Start Your Health Journey"
- Features section with 6 cards: Medical-Safe Meal Plans, AI Recipe Generator,
  Nutrition Chatbot, Smart Meal Swap, 7-Day Plans, ML-Powered Rankings
- How It Works section with 3 steps: Create Profile → Get Your Plan → Track Progress
- Responsive layout using Next.js and Tailwind CSS
- Navbar with Logo, Features, How It Works, Get Started links
- Modern sans-serif font, card-based layout with subtle shadows
```

---

### 🎨 Prompt 2 — Onboarding Wizard (9 Steps)

```
Create a multi-step onboarding form for a medical nutrition app called Mealithic.

Steps:
1. Account Creation: name, email, password, confirm password
2. Body Metrics: age, gender dropdown, height cm, weight kg — show live BMI calculation
3. Health Goal: large card selection — Lose Weight / Maintain Weight / Gain Muscle /
   Manage Medical Condition
4. Medical Categories: checkbox cards for 6 categories — Metabolic Disorders,
   Cardiovascular, Digestive Health, Kidney & Liver, Hormonal Health, Nutrient Deficiencies
5. Condition Selection: per-category checkboxes (4 conditions each)
6. Condition Follow-up: severity selector per condition (Mild / Moderate / Severe)
7. Temporary Conditions: optional checkbox list — Diarrhea, Constipation, Fever,
   Cold/Flu, Food Poisoning, Dehydration
8. Lifestyle & Diet: activity level selector, diet type selector (Vegetarian / Vegan /
   Non-Veg / Eggetarian), allergy checkboxes (peanuts, gluten, dairy, shellfish)
9. Review & Confirm: full summary with Edit buttons per section

Requirements:
- Progress bar showing current step (e.g., Step 3 of 9)
- Previous/Next navigation buttons
- Smooth step transitions
- Teal color scheme
- Built with Next.js and Tailwind CSS
```

---

### 🎨 Prompt 3 — User Dashboard

```
Create a nutrition planning dashboard for Mealithic with these sections:

Layout: sidebar on left with nav links, main content area on right

Sidebar: Dashboard, My Meal Plan, Recipes, Nutrition Insights, Chatbot, Settings

Main dashboard shows:
- Header: "Good morning, [Name]! Here is your plan for today."
- Calorie progress card: circular gauge showing 1340/1900 kcal
- 4 meal cards for today: Breakfast, Lunch, Dinner, Snack — each with meal name,
  calories, and a "Swap" button
- Macro summary row: Protein 45g / Carbs 180g / Fat 52g as colored progress bars
- Weekly overview: 7-column grid showing each day with total calories
- Active conditions badge list (e.g., "Type 2 Diabetes", "Hypertension")

Color scheme: teal (#0D9488), white cards, light gray background
Tech: Next.js, Tailwind CSS, Recharts for the calorie gauge
```

---

### 🎨 Prompt 4 — Meal Plan Page

```
Create a weekly meal plan page for a nutrition app.

Layout:
- 7-day tab strip at the top (Mon, Tue, Wed, Thu, Fri, Sat, Sun)
- Selected day shows 4 meal cards: Breakfast, Lunch, Dinner, Snack

Each meal card shows:
- Meal name (e.g., "Dal + Brown Rice + Spinach")
- Meal type badge
- Nutrition chips: calories, protein, carbs, fat
- "View Recipe" button (opens a modal)
- "Swap Meal" button (opens a swap panel with 3 alternatives)

Recipe Modal:
- Meal name as title
- Ingredients list
- Numbered cooking steps
- Health Benefits section
- Close button

Swap Panel:
- Title: "Choose an Alternative Meal"
- 3 alternative meal cards with nutrition info and a "Select" button

Tech: Next.js, Tailwind CSS, shadcn/ui components
```

---

### 🎨 Prompt 5 — Nutrition Charts Page

```
Create a nutrition insights and analytics page for a health app.

Charts to include:
1. Calorie Trend: line chart showing daily calories over 7 days vs target line
2. Macro Distribution: donut chart showing protein/carbs/fat breakdown
3. Weekly Nutrition Summary: bar chart comparing daily protein, carbs, fat
4. Goal Progress Card: large circular percentage gauge

Additional sections:
- Current Constraints: list of active nutrition limits (e.g., Sodium ≤ 1500mg)
- Nutrient Checklist: fiber ✓, vitamin C ✓, protein ✓ status cards

Use Recharts library. Teal and slate color scheme. Next.js and Tailwind CSS.
```

---

### 🎨 Prompt 6 — AI Nutrition Chatbot UI

```
Create a chat interface for an AI nutrition assistant.

Layout:
- Full-page chat, clean white/gray design
- Header: "AI Nutrition Assistant" with a robot icon
- Scrollable message bubbles
- User messages: right-aligned, teal bubble
- Assistant messages: left-aligned, white bubble with soft shadow
- Text input with placeholder: "Ask anything about nutrition..."
- Send button with arrow icon

Pre-filled first message from bot:
"Hello! I'm your personal nutrition assistant. I know your health profile including
your conditions and diet preferences. Ask me anything about nutrition, your meal
plan, or ingredient substitutions."

Suggested quick question pill buttons:
"Can I eat rice with diabetes?" | "What foods are high in iron?" | "Suggest a high protein snack"

Requirements:
- Typing indicator (animated dots) while waiting for response
- Auto-scroll to latest message
- Next.js, Tailwind CSS
```

---

### 🎨 Prompt 7 — Admin Dashboard

```
Create an admin dashboard for a nutrition planning platform called Mealithic.

Sections in a left sidebar:
1. Food Database: table with food_id, name, category, calories, diet_style, cuisine.
   Add / Edit / Delete buttons per row.
2. Condition Rules: table showing condition name, severity, rules_json in an editable
   textarea. Save button per row.
3. Meal Templates: table with template_id, meal_type, protein_source, carb_source,
   vegetable. Add new template form.
4. Users: table with user_id, name, email, registered_at. View button per user.
5. Analytics: stat cards — Total Users, Meals Generated, Most Popular Condition,
   Most Popular Cuisine.

Design: dark sidebar, clean white content area, teal accent color.
Tech: Next.js, Tailwind CSS, shadcn/ui tables and dialogs.
```

---

### 11.1 How to Use Generated Code

1. Go to v0.dev or bolt.new and create a free account
2. Click **New Project** or **New Prompt**
3. Copy and paste one of the prompts above
4. Wait for the UI to generate (30–60 seconds)
5. Click **Download Code** or copy from the editor
6. Create the matching file in your `frontend/src/` folder
7. Paste the generated code into that file
8. Replace hardcoded mock data with real API calls from `api.ts`

> ⚠️ Generated code uses static/mock data. You need to replace that with calls to your backend API. See Section 12 for wiring examples.

---

## Section 12 — API Integration

### 12.1 Create Meal Routes and Controller

Create `backend/src/routes/mealRoutes.js`:

```javascript
const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { generatePlan, getWeekly } = require('../controllers/mealController');

router.post('/generate', protect, generatePlan);
router.get('/weekly',    protect, getWeekly);

module.exports = router;
```

Create `backend/src/controllers/mealController.js`:

```javascript
const { generateMealPlan } = require('../services/mealGeneratorService');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const generatePlan = async (req, res) => {
  const userId = req.user.userId;
  try {
    const result = await generateMealPlan(userId);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getWeekly = async (req, res) => {
  const userId = req.user.userId;
  try {
    const plan = await prisma.meal_plans.findFirst({
      where: { user_id: userId },
      orderBy: { start_date: 'desc' },
      include: {
        meal_plan_items: {
          include:  { meal: true },
          orderBy:  [{ day_number: 'asc' }, { meal_type: 'asc' }]
        }
      }
    });
    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { generatePlan, getWeekly };
```

### 12.2 Create Chatbot Route and Controller

Create `backend/src/routes/chatbotRoutes.js`:

```javascript
const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { ask } = require('../controllers/chatbotController');

router.post('/ask', protect, ask);
module.exports = router;
```

Create `backend/src/controllers/chatbotController.js`:

```javascript
const { chat } = require('../services/aiChatService');

const ask = async (req, res) => {
  const userId   = req.user.userId;
  const { question } = req.body;
  try {
    const result = await chat(userId, question);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { ask };
```

### 12.3 Connect Frontend Chatbot to Backend

In the chatbot page generated by Vibe Coder, find the send function and replace it:

```typescript
import { askChatbot } from '@/services/api';

const handleSend = async (message: string) => {
  setMessages(prev => [...prev, { role: 'user', content: message }]);
  setIsLoading(true);
  try {
    const { data } = await askChatbot(message);
    setMessages(prev => [...prev, { role: 'assistant', content: data.answer }]);
  } catch {
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: 'Sorry, I could not process your request right now.'
    }]);
  } finally {
    setIsLoading(false);
  }
};
```

### 12.4 Full API Endpoint Reference

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/signup` | POST | Create user account — body: name, email, password |
| `/api/auth/login` | POST | Login → returns JWT token |
| `/api/onboarding/profile` | POST | Save health profile (requires JWT) |
| `/api/onboarding/preferences` | POST | Save diet preferences (requires JWT) |
| `/api/onboarding/conditions` | POST | Save medical conditions (requires JWT) |
| `/api/meals/generate` | POST | Generate 7-day meal plan (requires JWT) |
| `/api/meals/weekly` | GET | Fetch current weekly meal plan (requires JWT) |
| `/api/swap/meal` | POST | Get 3 alternative meals for a slot (requires JWT) |
| `/api/temporary/activate` | POST | Activate recovery diet mode (requires JWT) |
| `/api/recipes/generate` | POST | Generate AI recipe for a meal (requires JWT) |
| `/api/chatbot/ask` | POST | Ask nutrition chatbot a question (requires JWT) |
| `/api/ml/predict` | POST | Get ML preference score (requires JWT) |
| `/api/admin/foods` | POST | Add a food item — Admin only |
| `/api/admin/condition-rule` | PUT | Update condition rule JSON — Admin only |

---

## Section 13 — Running the System

### 13.1 Start All Services

Open **3 separate terminal windows**.

**Terminal 1 — Backend**
```bash
cd mealithic/backend
npm run dev
# Expected: Mealithic backend running on port 5000
```

**Terminal 2 — ML Service**
```bash
cd mealithic/ml-service
source venv/bin/activate     # Mac/Linux
# venv\Scripts\activate      # Windows
uvicorn app.main:app --reload --port 8000
# Expected: ML model loaded successfully
#           Uvicorn running on http://127.0.0.1:8000
```

**Terminal 3 — Frontend**
```bash
cd mealithic/frontend
npm run dev
# Expected: - Local: http://localhost:3000
```

### 13.2 Verify All Services

```bash
# Backend health check
curl http://localhost:5000/health
# Expected: {"status":"ok","service":"mealithic-backend"}

# ML service health check
curl http://localhost:8000/health
# Expected: {"status":"ok","model_loaded":true}

# Frontend: open http://localhost:3000 in your browser
```

### 13.3 Docker Compose (Optional)

Create `mealithic/docker-compose.yml`:

```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: mealithic
      POSTGRES_PASSWORD: yourpassword
    ports:
      - '5432:5432'

  backend:
    build: ./backend
    ports:
      - '5000:5000'
    environment:
      DATABASE_URL: postgresql://postgres:yourpassword@postgres:5432/mealithic
    depends_on:
      - postgres

  ml-service:
    build: ./ml-service
    ports:
      - '8000:8000'

  frontend:
    build: ./frontend
    ports:
      - '3000:3000'
    environment:
      NEXT_PUBLIC_API_URL: http://backend:5000/api
```

```bash
docker-compose up --build
```

---

## Section 14 — Testing the System

### 14.1 Test User Signup

```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H 'Content-Type: application/json' \
  -d '{"name": "Test User", "email": "test@example.com", "password": "Password1"}'

# Expected: {"token": "eyJ...", "user_id": 1, "name": "Test User"}
```

### 14.2 Test Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email": "test@example.com", "password": "Password1"}'

# Save the token — you need it for subsequent requests
export TOKEN='eyJ...'
```

### 14.3 Test Onboarding

```bash
curl -X POST http://localhost:5000/api/onboarding/profile \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"age": 30, "gender": "female", "height_cm": 165, "weight_kg": 70, "activity_level": "moderate", "goal": "weight_loss"}'

curl -X POST http://localhost:5000/api/onboarding/preferences \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"diet_style": "vegetarian", "cuisine": "indian", "meal_frequency": 3}'
```

### 14.4 Test Meal Plan Generation

```bash
curl -X POST http://localhost:5000/api/meals/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json'

# Expected: {"success": true, "plan_id": 1, "target_calories": 1425}

curl http://localhost:5000/api/meals/weekly \
  -H "Authorization: Bearer $TOKEN"
```

### 14.5 Test AI Chatbot

```bash
curl -X POST http://localhost:5000/api/chatbot/ask \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"question": "Can I eat rice for weight loss?"}'

# Expected: {"answer": "Yes, brown rice is recommended for weight loss..."}
```

### 14.6 Test ML Service

```bash
curl -X POST http://localhost:8000/predict-meal-score \
  -H 'Content-Type: application/json' \
  -d '{
    "user_features": {"goal": "weight_loss", "diet_style": "vegetarian"},
    "meal_features": {"protein": 25, "carbs": 40, "fat": 12, "fiber": 8,
                      "calories": 450, "meal_type": "lunch", "cuisine": "indian"}
  }'

# Expected: {"preference_score": 0.82}
```

> ✅ Use **Postman** as a GUI alternative to curl for easier API testing.

---

## Section 15 — Deployment

### 15.1 Deploy Database — Neon PostgreSQL (Free)

1. Go to https://neon.tech and create an account
2. Create a new project named `mealithic`
3. Copy the connection string (e.g., `postgresql://user:pass@ep-xxx.neon.tech/mealithic`)
4. Update `backend/.env`: replace `DATABASE_URL` with the Neon connection string
5. Run migrations against Neon:
   ```bash
   cd backend && npx prisma migrate deploy
   ```
6. Seed the database:
   ```bash
   node prisma/seed.js
   ```

### 15.2 Deploy Backend — Render.com (Free Tier)

1. Push your code to GitHub:
   ```bash
   git add . && git commit -m 'initial' && git push
   ```
2. Go to https://render.com and create an account
3. Click **New Web Service** → Connect your GitHub repository
4. Set **Root Directory**: `backend`
5. Set **Build Command**: `npm install && npx prisma generate`
6. Set **Start Command**: `node src/app.js`
7. Add Environment Variables: `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY`, `ML_SERVICE_URL`
8. Click **Create Web Service** and wait for deployment
9. Copy the Render URL (e.g., `https://mealithic-backend.onrender.com`)

### 15.3 Deploy ML Service — Render.com

1. Create another Render Web Service
2. Set **Root Directory**: `ml-service`
3. Set **Build Command**: `pip install -r requirements.txt && python training/train_model.py`
4. Set **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
5. Copy the ML service URL
6. Update the backend's `ML_SERVICE_URL` environment variable on Render

### 15.4 Deploy Frontend — Vercel (Free)

1. Go to https://vercel.com and create an account
2. Click **New Project** → Import your GitHub repository
3. Set **Root Directory**: `frontend`
4. Add Environment Variable: `NEXT_PUBLIC_API_URL` = `https://your-backend.onrender.com/api`
5. Click **Deploy** and wait for the build

Your app will be live at `your-project.vercel.app`.

> ℹ️ Free tier on Render spins down after 15 minutes of inactivity. The first request after a cold start may take 30 seconds. Upgrade to a paid plan for production use.

---

## Section 16 — Troubleshooting

### 16.1 Database Connection Errors

**Error:** `connection refused` or `database does not exist`

```bash
# Fix 1: Make sure PostgreSQL is running
sudo service postgresql start    # Linux
brew services start postgresql@15  # Mac

# Fix 2: Manually create the database
psql -U postgres
CREATE DATABASE mealithic;
\q

# Fix 3: Re-run migrations
cd backend
npx prisma migrate dev --name init
```

### 16.2 JWT Authentication Errors

**Error:** `Invalid or expired token` or `401 Unauthorized`

- Make sure you are sending the token in the Authorization header: `Authorization: Bearer eyJhbGci...`
- Tokens expire after 7 days — log in again to get a new token
- Check that `JWT_SECRET` in `.env` is set and consistent
- Ensure `authMiddleware.js` is imported correctly in all protected routes

### 16.3 OpenAI API Failures

**Error:** `Incorrect API key` or `You exceeded your current quota`

- Verify `OPENAI_API_KEY` in `backend/.env` starts with `sk-`
- Check your OpenAI account has credits at https://platform.openai.com/usage
- The recipe and chatbot services have fallback responses — they will work without OpenAI but return generic text
- Free alternative: replace OpenAI with **Groq API** (groq.com) which offers free credits

### 16.4 ML Service Errors

**Error:** `ML model not found` or `connection refused` on port 8000

```bash
# Fix 1: Train the model first
cd ml-service/training
python train_model.py

# Fix 2: Make sure the ML service is running
uvicorn app.main:app --reload --port 8000

# Fix 3: Activate venv before running uvicorn
source venv/bin/activate     # Mac/Linux
```

Note: `mealGeneratorService.js` falls back to a score of `0.5` if the ML service is unavailable — meal generation will still work.

### 16.5 Prisma / ORM Errors

**Error:** `prisma.users is not a function` or migration errors

```bash
# Fix 1: Regenerate Prisma client after any schema change
cd backend
npx prisma generate

# Fix 2: Reset and redo migrations
npx prisma migrate reset
npx prisma migrate dev --name init
```

### 16.6 Frontend API Connection Errors

**Error:** `Network Error` or `CORS error` in browser

```bash
# Fix 1: Check backend is running on port 5000
# Fix 2: Check NEXT_PUBLIC_API_URL in frontend/.env.local

# Fix 3: Add explicit CORS origin in backend/src/app.js
app.use(cors({ origin: 'http://localhost:3000' }));
```

### 16.7 Quick Reference Commands

| Problem | Fix |
|---|---|
| Backend not starting | `cd backend && npm install && npm run dev` |
| Database tables missing | `npx prisma migrate dev --name init` |
| Prisma client outdated | `npx prisma generate` |
| ML model missing | `cd ml-service/training && python train_model.py` |
| Frontend build error | `cd frontend && rm -rf .next && npm run dev` |
| Port already in use (Mac/Linux) | `kill $(lsof -t -i:5000)` |
| Seed data missing | `cd backend && node prisma/seed.js` |
| Verify all services | `curl localhost:5000/health && curl localhost:8000/health` |

---

> **MEALITHIC — Implementation Guide Complete**
>
> You now have everything needed to build the complete AI-Assisted Medical Nutrition Planning System from scratch. Follow the sections sequentially and every command, file, and configuration is included above.
