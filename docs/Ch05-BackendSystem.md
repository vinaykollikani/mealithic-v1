Below is the **Complete Backend API Documentation** for your project. It defines **all endpoints, request formats, responses, and system flows**. This is written in a format suitable for:

* project report
* API documentation
* developer implementation guide

The backend is implemented using **Node.js** and **Express.js** with a **PostgreSQL** database.

---

# Backend API Documentation

## API Architecture

The backend follows a **REST API architecture**.

System structure:

```text
Frontend (Next.js)
        │
        ▼
Backend API (Node.js / Express)
        │
        ├── Rule Engine
        ├── Meal Generator
        ├── Smart Meal Swap
        ├── Temporary Condition Engine
        ├── AI Recipe Generator
        ├── AI Chatbot
        └── ML Recommendation Service
```

All endpoints return **JSON responses**.

---

# Authentication APIs

Authentication uses **JSON Web Token**.

Base URL:

```text
/api/auth
```

---

# 1. User Signup

Creates a new user account.

### Endpoint

```http
POST /api/auth/signup
```

### Request

```json
{
  "name": "Vinay",
  "email": "vinay@email.com",
  "password": "password123"
}
```

### Process

```text
Validate input
Hash password
Store user in database
Return authentication token
```

### Response

```json
{
 "token": "jwt_token",
 "user_id": 101
}
```

---

# 2. User Login

Authenticates an existing user.

### Endpoint

```http
POST /api/auth/login
```

### Request

```json
{
 "email": "vinay@email.com",
 "password": "password123"
}
```

### Response

```json
{
 "token": "jwt_token",
 "user_id": 101
}
```

---

# Onboarding APIs

Base route:

```text
/api/onboarding
```

---

# 3. Save User Profile

Stores health and body information.

### Endpoint

```http
POST /api/onboarding/profile
```

### Request

```json
{
 "age": 24,
 "gender": "male",
 "height_cm": 167,
 "weight_kg": 90,
 "activity_level": "moderate",
 "goal": "weight_loss"
}
```

### Response

```json
{
 "message": "Profile saved successfully"
}
```

---

# 4. Save User Preferences

Stores dietary preferences.

### Endpoint

```http
POST /api/onboarding/preferences
```

### Request

```json
{
 "diet_style": "vegetarian",
 "cuisine": "indian",
 "meal_frequency": 4
}
```

---

# 5. Save Medical Conditions

Stores selected conditions.

### Endpoint

```http
POST /api/onboarding/conditions
```

### Request

```json
{
 "conditions": [
   {
     "condition_id": 1,
     "severity": "moderate"
   },
   {
     "condition_id": 19,
     "severity": "moderate"
   }
 ]
}
```

---

# Meal Planning APIs

Base route:

```text
/api/meals
```

---

# 6. Generate Meal Plan

Runs rule engine and meal generator.

### Endpoint

```http
POST /api/meals/generate
```

### Request

```json
{
 "user_id": 101
}
```

### Process

```text
Load user profile
Calculate calories
Load medical rules
Merge rules
Filter foods
Generate candidate meals
Rank meals using ML
Create meal plan
Store plan in database
```

### Response

```json
{
 "meal_plan": {
   "breakfast": "Vegetable Upma",
   "lunch": "Dal Brown Rice",
   "dinner": "Paneer Chapati",
   "snack": "Greek Yogurt"
 }
}
```

---

# 7. Get Weekly Meal Plan

Returns the full weekly plan.

### Endpoint

```http
GET /api/meals/weekly
```

### Response

```json
{
 "week_plan": [
   {
     "day": 1,
     "breakfast": "Vegetable Upma",
     "lunch": "Dal Brown Rice",
     "dinner": "Paneer Chapati",
     "snack": "Yogurt"
   }
 ]
}
```

---

# Meal Swap API

Base route:

```text
/api/swap
```

---

# 8. Swap Meal

Generates alternative meals.

### Endpoint

```http
POST /api/swap/meal
```

### Request

```json
{
 "meal_type": "lunch",
 "current_meal_id": 12
}
```

### Process

```text
Load candidate meals
Remove current meal
Filter using rule engine
Rank using ML model
Return top alternatives
```

### Response

```json
{
 "alternatives": [
   "Rajma Brown Rice",
   "Tofu Quinoa Bowl",
   "Chickpea Millet Bowl"
 ]
}
```

---

# Temporary Condition APIs

Base route:

```text
/api/temporary
```

---

# 9. Activate Temporary Condition

### Endpoint

```http
POST /api/temporary/activate
```

### Request

```json
{
 "condition_id": 25
}
```

Example condition:

```text
Diarrhea
```

### Response

```json
{
 "message": "Temporary recovery diet activated"
}
```

---

# Recipe APIs

Base route:

```text
/api/recipes
```

---

# 10. Generate Recipe

Uses AI to generate a recipe.

### Endpoint

```http
POST /api/recipes/generate
```

### Request

```json
{
 "meal_id": 23
}
```

### Process

```text
Check if recipe exists
If not
Call AI model
Generate recipe
Store in database
Return recipe
```

### Response

```json
{
 "ingredients": [
   "1 cup rajma",
   "1 cup brown rice",
   "spinach"
 ],
 "steps": [
   "Cook rajma",
   "Prepare rice",
   "Serve together"
 ]
}
```

---

# Nutrition Chatbot API

Base route:

```text
/api/chatbot
```

---

# 11. Ask Nutrition Question

### Endpoint

```http
POST /api/chatbot/ask
```

### Request

```json
{
 "question": "Can I eat rice with diabetes?"
}
```

### Process

```text
Build user context
Send prompt to AI model
Return generated response
```

### Response

```json
{
 "answer": "You can eat rice in moderation. Brown rice is recommended because it has a lower glycemic index."
}
```

---

# ML Recommendation APIs

Base route:

```text
/api/ml
```

---

# 12. Predict Meal Preference

Calls ML microservice.

### Endpoint

```http
POST /api/ml/predict
```

### Request

```json
{
 "user_features": {},
 "meal_features": {}
}
```

### Response

```json
{
 "score": 0.82
}
```

---

# Admin APIs

Base route:

```text
/api/admin
```

---

# 13. Add Food Item

### Endpoint

```http
POST /api/admin/foods
```

### Request

```json
{
 "name": "Vegetable Upma",
 "calories": 250,
 "protein_g": 8
}
```

---

# 14. Update Condition Rules

### Endpoint

```http
PUT /api/admin/condition-rule
```

### Request

```json
{
 "condition_id": 1,
 "rules_json": {
   "carbs_max_g": 180
 }
}
```

---

# API Security

Security features:

```text
JWT authentication
password hashing (bcrypt)
input validation
rate limiting
```

Libraries used:

```text
bcrypt
jsonwebtoken
express-validator
```

---

# API Error Handling

Example error response:

```json
{
 "error": "Invalid credentials"
}
```

Standard status codes:

| Code | Meaning      |
| ---- | ------------ |
| 200  | success      |
| 400  | bad request  |
| 401  | unauthorized |
| 500  | server error |

---

# Backend Endpoint Summary

| Endpoint                     | Purpose                |
| ---------------------------- | ---------------------- |
| POST /auth/signup            | create account         |
| POST /auth/login             | login user             |
| POST /onboarding/profile     | save profile           |
| POST /onboarding/preferences | save preferences       |
| POST /onboarding/conditions  | save conditions        |
| POST /meals/generate         | generate meal plan     |
| GET /meals/weekly            | fetch meal plan        |
| POST /swap/meal              | swap meal              |
| POST /temporary/activate     | activate recovery diet |
| POST /recipes/generate       | generate recipe        |
| POST /chatbot/ask            | AI nutrition chat      |
| POST /ml/predict             | ML recommendation      |

---

# Final Backend Workflow

```text
User Login
↓
Onboarding Data
↓
Backend Rule Engine
↓
Food Filtering
↓
Meal Generation
↓
ML Ranking
↓
Meal Plan Creation
↓
User Dashboard
```

---
# Project Root Structure

```text
mealithic/
│
├── frontend/
├── backend/
├── ml-service/
├── datasets/
├── docs/
├── scripts/
└── README.md
```

Each folder serves a different purpose.

---

# 1. Frontend (Next.js)

Frameworks used:

* Next.js
* React
* Tailwind CSS

Structure:

```text
frontend/
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│
├── pages/
│   ├── login.tsx
│   ├── signup.tsx
│   ├── onboarding.tsx
│   ├── dashboard.tsx
│   ├── meal-plan.tsx
│   ├── nutrition-insights.tsx
│   ├── profile.tsx
│   └── admin/
│       ├── dashboard.tsx
│       ├── foods.tsx
│       ├── conditions.tsx
│
├── components/
│   ├── Navbar.tsx
│   ├── MealCard.tsx
│   ├── SwapMealModal.tsx
│   ├── NutritionChart.tsx
│   ├── RecipeModal.tsx
│
├── services/
│   ├── api.ts
│   ├── authService.ts
│   ├── mealService.ts
│
├── hooks/
│   ├── useAuth.ts
│   ├── useMealPlan.ts
│
├── utils/
│   ├── helpers.ts
│   └── constants.ts
│
└── styles/
    └── globals.css
```

Purpose:

```text
frontend responsibilities
```

* onboarding UI
* meal plan display
* meal swap
* nutrition charts
* chatbot UI
* admin dashboard

---

# 2. Backend (Node.js API)

Backend handles:

```text
authentication
rule engine
meal generation
meal swap
temporary condition logic
AI integration
```

Frameworks:

* Node.js
* Express.js
* Prisma

Structure:

```text
backend/
│
├── src/
│
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── mealController.js
│   │   ├── swapController.js
│   │   ├── recipeController.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── mealRoutes.js
│   │   ├── swapRoutes.js
│   │   ├── chatbotRoutes.js
│   │
│   ├── services/
│   │   ├── ruleEngineService.js
│   │   ├── mealGeneratorService.js
│   │   ├── swapService.js
│   │   ├── recipeService.js
│   │   ├── aiChatService.js
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │
│   ├── models/
│   │   ├── userModel.js
│   │   ├── foodModel.js
│   │   ├── mealModel.js
│   │
│   ├── config/
│   │   ├── db.js
│   │   ├── env.js
│   │
│   └── app.js
│
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│
└── server.js
```

---

# 3. Machine Learning Service

This service handles:

```text
meal recommendation
meal ranking
user preference learning
```

Frameworks:

* Python
* FastAPI
* scikit-learn

Structure:

```text
ml-service/
│
├── app/
│   ├── main.py
│   ├── model_loader.py
│
├── models/
│   ├── meal_recommendation.pkl
│
├── training/
│   ├── train_model.py
│
├── data/
│   ├── training_data.csv
│
└── requirements.txt
```

Example API:

```text
POST /predict-meal-score
```

Input:

```json
{
 "user_features": {},
 "meal_features": {}
}
```

Output:

```json
{
 "score": 0.82
}
```

---

# 4. Dataset Folder

All datasets stored here.

```text
datasets/
│
├── foods.csv
├── conditions.csv
├── condition_rules.csv
├── meal_templates.csv
├── temporary_conditions.csv
```

These datasets populate the database.

---

# 5. Documentation

All project documentation.

```text
docs/
│
├── system_architecture.md
├── database_schema.md
├── rule_engine.md
├── ml_model.md
├── api_documentation.md
```

These files help with:

```text
final report
technical documentation
project explanation
```

---

# 6. Scripts

Utility scripts.

```text
scripts/
│
├── seed_database.js
├── generate_meal_plan_test.js
├── train_model.py
```

---

# Final System Architecture

The folder structure supports this architecture:

```text
Next.js Frontend
       │
       ▼
Node.js Backend API
       │
       ├── PostgreSQL Database
       │
       ├── Rule Engine
       │
       ├── Meal Generator
       │
       ├── Smart Meal Swap
       │
       ├── Temporary Condition Engine
       │
       ├── AI Recipe Generator
       │
       └── AI Chatbot
       │
       ▼
ML Service (FastAPI)
       │
       ▼
Meal Ranking Model
```

---

# Final Tech Stack Overview

| Layer           | Technology            |
| --------------- | --------------------- |
| Frontend        | Next.js + React       |
| Backend         | Node.js + Express     |
| Database        | PostgreSQL            |
| ORM             | Prisma                |
| ML              | Python + scikit-learn |
| ML API          | FastAPI               |
| AI              | OpenAI API            |
| Hosting         | Vercel + Render       |
| Version Control | GitHub                |

---