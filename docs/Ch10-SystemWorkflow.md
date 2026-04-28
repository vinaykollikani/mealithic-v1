AI Components
Backend API
Database Architecture
Folder Structure
Machine Learning Model Training
Onboarding System
Rule Engine Algorithm System
SQL Supabase
System Architecture
System Implementation Worklflow
Tech Stack
Chapter 1 — Introduction
Chapter 2 — System Architecture
Chapter 3 — Technology Stack
Chapter 4 — Database Design
Chapter 5 — Backend System
Chapter 6 — Onboarding System
Chapter 7 — Rule Engine
Chapter 8 — AI Components
Chapter 9 — Machine Learning
Chapter 10 — System Workflow
Chapter 11 — Implementation

# System Implementation Workflow

## Overview

The system implements an **AI-assisted nutrition planning platform** that generates personalized diet plans based on:

* user health profile
* medical conditions
* nutrition rules
* food datasets
* machine learning recommendations

The architecture integrates:

```text
Rule-based nutrition engine
Machine learning personalization
AI-powered conversational and recipe systems
```

System components:

```text
Frontend Interface
Backend API
Rule Engine
Database
Machine Learning Service
AI Services
```

---

# High Level System Flow

Complete operational flow:

```text
User Registration
↓
User Onboarding
↓
Health Profile Storage
↓
Metabolic Calculation
↓
Medical Rule Engine
↓
Rule Conflict Resolution
↓
Food Dataset Filtering
↓
Meal Template Selection
↓
Candidate Meal Generation
↓
Machine Learning Ranking
↓
Meal Plan Creation
↓
Recipe Generation
↓
User Dashboard
```

---

# Phase 1: User Registration

Users first create an account through the authentication system.

Authentication uses **JSON Web Token** to maintain secure sessions.

Process:

```text
User submits email and password
↓
Password is hashed using bcrypt
↓
User record stored in database
↓
JWT token issued
```

This token is used for all subsequent API requests.

---

# Phase 2: User Onboarding

After registration, the onboarding process collects user health information.

Data collected:

```text
Age
Gender
Height
Weight
Activity Level
Diet Style
Cuisine Preference
Meal Frequency
Medical Conditions
Allergies
Health Goal
```

Example onboarding input:

```json
{
 "age": 24,
 "gender": "male",
 "height_cm": 167,
 "weight_kg": 90,
 "goal": "weight_loss",
 "diet_style": "vegetarian"
}
```

The data is stored in:

```text
users
user_profiles
user_preferences
user_conditions
```

---

# Phase 3: Metabolic Calculation

The system calculates the user’s calorie requirement using the **Mifflin–St Jeor equation**.

Formula:

```text
BMR = (10 × weight) + (6.25 × height) − (5 × age) + constant
```

Activity level is applied to determine maintenance calories.

Example:

```text
BMR = 1700 kcal
Activity factor = 1.55
Maintenance calories = 2635 kcal
```

Goal adjustment:

```text
Weight loss → reduce calories by 20%
Muscle gain → increase calories by 10%
Maintain → keep same calories
```

Final output:

```text
Daily calorie target
Macronutrient targets
```

---

# Phase 4: Medical Rule Engine

The rule engine converts medical conditions into nutrition constraints.

Example:

| Condition       | Rule             |
| --------------- | ---------------- |
| Type 2 Diabetes | carbs ≤ 180 g    |
| Hypertension    | sodium ≤ 1500 mg |
| PCOS            | sugar ≤ 35 g     |

Each condition produces a **rule set**.

Example rule:

```json
{
 "carbs_max_g": 180,
 "sugar_max_g": 35,
 "fiber_min_g": 30
}
```

---

# Phase 5: Rule Conflict Resolution

Users may have multiple conditions.

Example:

```text
Diabetes → carbs ≤ 180
PCOS → carbs ≤ 170
```

Final rule:

```text
carbs ≤ 170
```

Resolution strategy:

```text
Strictest rule takes priority
```

Algorithm:

```text
For maximum limits → choose smallest value
For minimum limits → choose largest value
```

---

# Phase 6: Food Dataset Filtering

The system filters the food database using rule constraints.

Food dataset example:

| Food           | Sodium | Sugar | Carbs |
| -------------- | ------ | ----- | ----- |
| Vegetable Upma | 300 mg | 3 g   | 40 g  |
| Paneer Curry   | 480 mg | 2 g   | 18 g  |

Filtering conditions:

```text
food.sodium ≤ sodium_limit
food.sugar ≤ sugar_limit
food.carbs ≤ carb_limit
food.diet_style matches user
food.ingredients not in allergies
```

Result:

```text
Filtered food dataset
```

Only safe foods remain.

---

# Phase 7: Meal Template Selection

Meals follow predefined templates.

Example templates:

```text
Breakfast → Carb + Protein + Fruit
Lunch → Protein + Carb + Vegetable + Extra
Dinner → Protein + Vegetable + Carb
Snack → Light Protein / Fruit
```

Example lunch template:

```text
Protein + Carb + Vegetable
```

---

# Phase 8: Candidate Meal Generation

The system generates meals by combining filtered foods with templates.

Example:

```text
Protein → Dal
Carb → Brown Rice
Vegetable → Spinach
```

Generated meal:

```text
Dal + Brown Rice + Spinach
```

Multiple candidate meals are generated for each meal type.

---

# Phase 9: Machine Learning Ranking

Candidate meals are ranked using a machine learning model built with **scikit-learn**.

The model predicts user preference based on historical interactions.

Example dataset:

| Meal         | Action  |
| ------------ | ------- |
| Rajma Rice   | eaten   |
| Paneer Curry | swapped |

Prediction example:

| Meal         | Preference Score |
| ------------ | ---------------- |
| Rajma Rice   | 0.82             |
| Paneer Curry | 0.71             |

Ranking formula:

```text
final_score =
0.6 × ML_score
+ 0.3 × nutrition_match
+ 0.1 × cuisine_match
```

Top-ranked meals are selected.

---

# Phase 10: Meal Plan Creation

The system creates a daily meal plan.

Calorie distribution:

```text
Breakfast → 25%
Lunch → 35%
Dinner → 30%
Snack → 10%
```

Example daily plan:

```text
Breakfast → Vegetable Upma
Lunch → Dal Brown Rice
Dinner → Paneer Chapati
Snack → Greek Yogurt
```

A **7-day meal plan** is generated and stored in the database.

---

# Phase 11: Recipe Generation

When the user opens a meal, the system generates a recipe using an AI model such as **OpenAI API**.

Input:

```text
Meal name
Ingredients
Diet style
Medical conditions
```

Output:

```text
Ingredients list
Cooking instructions
Health explanation
```

Example:

```text
Rajma Brown Rice Bowl
Ingredients:
rajma, brown rice, spinach
Steps:
cook rajma, prepare rice, combine with vegetables
```

The recipe is stored in the database.

---

# Phase 12: Nutrition Chatbot

Users can interact with a chatbot powered by an AI model.

Example query:

```text
Can I eat rice with diabetes?
```

The chatbot receives context:

```text
User conditions
Diet style
Calorie target
```

Example response:

```text
You can eat rice in moderation. Brown rice is preferred due to its lower glycemic index and higher fiber content.
```

---

# Phase 13: Smart Meal Swap

Users can replace a meal.

Process:

```text
User selects meal to swap
↓
Generate alternative meals
↓
Apply rule filtering
↓
Rank alternatives using ML
↓
Return top options
```

Example alternatives:

```text
Tofu Quinoa Bowl
Rajma Brown Rice
Chickpea Millet Bowl
```

---

# Phase 14: Temporary Condition Override

Temporary health issues override normal rules.

Example:

```text
Condition: Diarrhea
```

System response:

```text
reduce fiber
reduce fat
increase hydration
```

Recovery meals:

```text
Khichdi
Banana
Curd rice
Vegetable soup
```

Temporary rules expire automatically.

---

# Phase 15: User Dashboard

The dashboard displays:

```text
Today's meal plan
Weekly meal plan
Nutrition progress
Recipes
Meal swap options
Health insights
```

Charts display:

```text
Calories consumed
Protein intake
Carbohydrate distribution
```

---

# End-to-End System Flow

Complete system pipeline:

```text
User Signup
↓
User Onboarding
↓
Metabolic Calculation
↓
Medical Rule Engine
↓
Rule Conflict Resolution
↓
Food Filtering
↓
Meal Template Matching
↓
Candidate Meal Generation
↓
Machine Learning Ranking
↓
Meal Plan Creation
↓
AI Recipe Generation
↓
User Dashboard
```

---

# Final System Architecture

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
        │
        ├── AI Recipe Generator
        ├── Nutrition Chatbot
        │
        └── ML Recommendation Service
                │
                ▼
            Trained ML Model
```

---

# Summary

The system integrates multiple technologies and algorithms to deliver a personalized nutrition planning platform.

Core technologies used:

* Node.js
* Express.js
* PostgreSQL
* scikit-learn
* OpenAI API

This architecture ensures that the system is:

```text
personalized
data-driven
AI-assisted
medically aware
```

---

If you'd like, I can also create the **final deliverable most projects include**:

**Complete Project Report Structure (40–60 page outline with all chapters)** so you can directly convert all this documentation into your **final semester project report.**
