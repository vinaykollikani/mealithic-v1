# Mealithic System Architecture

Purpose:

```text id="arch_goal"
AI-powered diet planning system that generates medically safe
and personalized meal plans based on user health conditions.
```

The system combines:

```text id="arch_components"
Rule-based expert system
Machine learning recommendation
AI conversational assistant
```

---

# High Level Architecture

```text id="arch_flow"
User App
   │
   ▼
Onboarding System
   │
   ▼
User Profile Database
   │
   ▼
Metabolic Calculator
   │
   ▼
Medical Rule Engine
   │
   ▼
Nutrition Constraints
   │
   ▼
Food Filtering Engine
   │
   ▼
Meal Templates
   │
   ▼
Candidate Meal Generator
   │
   ▼
ML Meal Ranking Model
   │
   ▼
Meal Scoring Engine
   │
   ▼
Meal Plan Generator
   │
   ▼
7 Day Diet Plan
   │
   ▼
User Dashboard
```

AI modules run alongside the core engine.

---

# Core System Modules

The architecture consists of **7 core modules**.

---

# 1. Onboarding System

Collects user information required for nutrition planning.

Input fields:

```text id="onboard_inputs"
name
age
gender
height
weight
goal
diet style
cuisine preference
meal frequency
medical conditions
severity
allergies
```

Output:

```text id="onboard_output"
user profile
```

Stored in:

```text id="user_profile_db"
users
user_profiles
user_conditions
```

---

# 2. Metabolic Calculator

Calculates user energy requirements.

Formula used:

```text id="bmr_formula"
Mifflin-St Jeor Equation
```

Example output:

```text id="metabolic_output"
BMR = 1700 kcal
Maintenance = 2200 kcal
Target Calories = 1900 kcal
```

Goal adjustments:

```text id="goal_adjustments"
weight_loss → calorie deficit
muscle_gain → calorie surplus
maintain → baseline calories
```

---

# 3. Medical Rule Engine

Core expert system that converts health conditions into nutrition rules.

Input:

```text id="rule_inputs"
medical conditions
severity
goal
```

Rules example:

```text id="rule_examples"
Diabetes → carbs ≤ 180g
Hypertension → sodium ≤ 1500mg
PCOS → sugar ≤ 35g
```

Rule merging logic:

```text id="rule_merge"
choose strictest constraint
```

Example:

```text id="rule_merge_example"
sodium ≤ 2000
sodium ≤ 1500

final → sodium ≤ 1500
```

Output:

```text id="rule_output"
nutrition constraints
```

---

# 4. Food Database

Stores all foods with nutrition information.

Table:

```text id="foods_table"
foods
```

Columns:

```text id="foods_columns"
food_id
name
category
diet_style
cuisine
calories
protein
carbs
fat
fiber
sugar
sodium
ingredients
```

Dataset currently contains:

```text id="foods_dataset"
40 foods
```

---

# 5. Meal Template Engine

Defines how meals are constructed.

Template structure:

```text id="meal_template"
protein + carb + vegetable + extra
```

Example:

```text id="template_example"
Lunch
Dal + Brown Rice + Spinach + Salad
```

Stored in:

```text id="meal_template_table"
meal_templates
```

---

# 6. Candidate Meal Generator

Combines templates with food database.

Example output:

```text id="candidate_meals"
Dal + Rice + Spinach
Rajma + Rice + Spinach
Chickpeas + Rice + Spinach
Tofu + Quinoa + Vegetables
```

These become **candidate meals**.

---

# 7. ML Meal Recommendation Model

Machine learning ranks candidate meals based on user preference.

Training data:

```text id="ml_training_data"
meal logs
meal swaps
meal likes
```

Features:

```text id="ml_features"
meal nutrition
meal type
cuisine
diet style
user preferences
```

Model examples:

```text id="ml_models"
Random Forest
Logistic Regression
Gradient Boosting
```

Output:

```text id="ml_output"
preference score
```

Example:

| meal          | score |
| ------------- | ----- |
| Rajma + Rice  | 0.85  |
| Tofu + Quinoa | 0.70  |

---

# 8. Meal Scoring Engine

Combines ML score with nutrition score.

Formula:

```text id="meal_score_formula"
final_score =
0.6 × ML_preference
+ 0.3 × nutrition_match
+ 0.1 × cuisine_preference
```

Lowest deviation → best meal.

---

# 9. Meal Plan Generator

Builds daily meal plan.

Meal distribution:

```text id="meal_distribution"
Breakfast → 25%
Lunch → 35%
Dinner → 30%
Snack → 10%
```

Produces:

```text id="meal_plan_output"
7 day meal plan
```

---

# 10. Temporary Condition Engine

Handles short-term health issues.

Conditions:

```text id="temporary_conditions"
Diarrhea
Constipation
Fever
Cold / Flu
Food Poisoning
Dehydration
```

Overrides meal generator with recovery diet.

Example recovery meals:

```text id="recovery_meals"
khichdi
banana
curd rice
vegetable soup
```

Duration:

```text id="temporary_duration"
3–5 days
```

---

# AI Modules

The system includes **3 AI modules**.

---

# 11. AI Recipe Generator

Generates cooking instructions for meals.

Example:

```text id="recipe_example"
Meal: Rajma Brown Rice Bowl
```

AI generates:

```text id="recipe_output"
ingredients
cooking steps
nutrition summary
health explanation
```

Recipes stored in:

```text id="recipe_table"
meal_recipes
```

---

# 12. AI Nutrition Chatbot

Provides conversational assistance.

User queries:

```text id="chatbot_queries"
Can I eat rice with diabetes?
Why is sodium limited?
Suggest a healthy breakfast.
```

Chatbot uses context:

```text id="chatbot_context"
user conditions
diet style
calorie target
meal plan
```

---

# 13. Smart Meal Swap Engine

Allows users to replace meals.

Process:

```text id="swap_process"
generate candidate meals
apply rule filtering
apply temporary condition filter
ML ranking
return top 3 options
```

Example swap result:

```text id="swap_result"
Tofu + Quinoa
Rajma + Rice
Dal + Chapati
```

---

# User Dashboard

Features:

```text id="user_dashboard"
daily meal plan
nutrition progress
meal swap
meal logging
temporary illness activation
recipe viewing
nutrition insights
```

Charts:

```text id="dashboard_charts"
calorie progress
macro breakdown
weekly nutrition graph
```

---

# Admin Dashboard

Admin manages system data.

Capabilities:

```text id="admin_features"
food database management
medical rule editing
meal template management
temporary condition rules
user monitoring
analytics dashboard
```

Admin tables:

```text id="admin_tables"
foods
condition_rules
meal_templates
users
meal_plans
```

---

# Database Architecture

Core tables:

```text id="db_tables"
users
user_profiles
user_conditions
foods
condition_rules
meal_templates
meal_plans
meal_logs
meal_recipes
temporary_conditions
user_meal_feedback
```

---

# Final System Flow

```text id="system_flow"
User Onboarding
↓
Metabolic Calculator
↓
Medical Rule Engine
↓
Nutrition Constraints
↓
Food Filtering
↓
Meal Templates
↓
Candidate Meals
↓
ML Meal Recommendation
↓
Meal Scoring
↓
Meal Plan Generator
↓
7 Day Diet Plan
↓
User Dashboard
```

AI services run alongside:

```text id="ai_services"
AI Recipe Generator
AI Nutrition Chatbot
Smart Meal Swap
```

---

# Final Architecture Summary

Your system now includes:

```text id="final_modules"
Onboarding System
Metabolic Calculator
Medical Rule Engine
Food Database
Meal Template Engine
Candidate Meal Generator
ML Meal Recommendation
Meal Scoring Engine
Meal Plan Generator
Temporary Condition Engine
AI Recipe Generator
AI Nutrition Chatbot
Smart Meal Swap
User Dashboard
Admin Dashboard
```

This architecture represents a **hybrid system combining expert rules, machine learning, and AI services**, suitable for a modern diet planning platform.

---
Great. Below is a **clear technical flow diagram** for your system showing how **Onboarding → Rule Engine → Meal Plan generation** works. This diagram can be used directly in your **project report, architecture section, or presentation slides**.

I’ll present it in **three levels** so it is easy to understand and implement.

---

# 1. High-Level System Flow

This is the **top-level architecture** of the system.

```text
User
 │
 ▼
Frontend (Next.js)
 │
 ▼
Backend API (Node.js / Express)
 │
 ├── Onboarding Service
 │
 ├── Rule Engine
 │
 ├── Meal Generator
 │
 ├── ML Recommendation Service
 │
 ├── Recipe Generator (AI)
 │
 └── Nutrition Chatbot (AI)
 │
 ▼
Database (PostgreSQL)
```

---

# 2. Detailed Onboarding → Rule Engine → Meal Plan Flow

This shows how user data moves through the system.

```text
START
 │
 ▼
User Registration
 │
 ▼
STEP 1 — Account Creation
 │
 ▼
User Profile Stored
(users table)
 │
 ▼
STEP 2 — Body Metrics
 │
 ▼
BMI + BMR Calculation
 │
 ▼
STEP 3 — Health Goal Selection
 │
 ▼
Calorie Target Adjustment
 │
 ▼
STEP 4 — Medical Category Selection
 │
 ▼
STEP 5 — Condition Selection
 │
 ▼
STEP 6 — Condition Follow-up Questions
 │
 ▼
STEP 7 — Temporary Conditions
 │
 ▼
STEP 8 — Lifestyle + Diet Preferences
 │
 ▼
STEP 9 — Review & Confirm
 │
 ▼
ONBOARDING COMPLETE
 │
 ▼
Trigger Rule Engine
```

---

# 3. Rule Engine Internal Flow

Once onboarding finishes, the rule engine starts.

```text
Load User Profile
 │
 ▼
Load User Conditions
 │
 ▼
Fetch Condition Rules
(condition_rules table)
 │
 ▼
Merge All Rules
 │
 ▼
Generate Nutrition Constraints
 │
 ▼
Constraints Example
```

Example output:

```text
calories = 1900
carbs ≤ 170g
fat ≤ 65g
sodium ≤ 1500mg
sugar ≤ 35g
fiber ≥ 30g
```

These are stored in:

```text
user_nutrition_constraints
```

---

# 4. Food Filtering Pipeline

After rules are generated, foods are filtered.

```text
Load Food Dataset
(foods table)
 │
 ▼
Filter by Diet Style
 │
 ▼
Filter by Medical Rules
 │
 ▼
Filter by Allergies
 │
 ▼
Filter by Temporary Conditions
 │
 ▼
Filtered Foods Dataset
```

Example remaining foods:

```text
Brown Rice
Dal
Spinach
Tofu
Greek Yogurt
```

---

# 5. Meal Generation Engine

Meals are generated using **templates**.

Templates:

```text
Breakfast → Carb + Protein + Fruit
Lunch → Protein + Carb + Vegetable
Dinner → Protein + Vegetable + Carb
Snack → Light Protein
```

Example generation:

```text
Protein = Dal
Carb = Brown Rice
Vegetable = Spinach
```

Meal created:

```text
Dal + Brown Rice + Spinach
```

System generates multiple candidate meals.

---

# 6. ML Meal Ranking

Candidate meals are ranked using a machine learning model built with **scikit-learn**.

Input features:

```text
meal nutrition
meal type
cuisine
user goal
user preferences
```

Example ranking:

```text
Rajma Rice        score = 0.82
Paneer Curry      score = 0.76
Tofu Quinoa Bowl  score = 0.70
```

Top meals are selected.

---

# 7. Meal Plan Construction

The system constructs a daily meal plan.

Calorie distribution:

```text
Breakfast 25%
Lunch 35%
Dinner 30%
Snack 10%
```

Example daily plan:

```text
Breakfast → Vegetable Upma
Lunch → Dal Brown Rice
Dinner → Paneer Chapati
Snack → Greek Yogurt
```

Then the system generates a **7-day meal plan**.

Stored in:

```text
meal_plans
meal_plan_items
```

---

# 8. AI Components Execution

After the meal plan is generated, AI features activate.

### Recipe Generator

Uses **OpenAI API** to generate cooking instructions.

```text
Meal → AI → Ingredients + Steps
```

Example:

```text
Rajma Brown Rice Bowl
Ingredients:
rajma, brown rice, spinach
Steps:
cook rajma
prepare rice
combine with vegetables
```

---

### Nutrition Chatbot

User questions:

```text
Can I eat rice with diabetes?
Suggest a healthy breakfast
```

Flow:

```text
User Question
 │
 ▼
Backend API
 │
 ▼
AI Model
 │
 ▼
Response Returned
```

---

# 9. Final User Dashboard

User dashboard shows:

```text
Today's Meal Plan
Weekly Plan
Nutrition Targets
Recipes
Meal Swap Options
Health Insights
```

Charts:

```text
Calories consumed
Protein intake
Carbohydrate distribution
```

---

# Complete System Flow Diagram

```text
User
 │
 ▼
Onboarding System
 │
 ▼
User Profile Database
 │
 ▼
Metabolic Calculator
 │
 ▼
Medical Rule Engine
 │
 ▼
Rule Conflict Resolution
 │
 ▼
Food Filtering Engine
 │
 ▼
Meal Template Engine
 │
 ▼
Candidate Meal Generator
 │
 ▼
ML Meal Ranking
 │
 ▼
Meal Plan Generator
 │
 ▼
7-Day Meal Plan
 │
 ▼
User Dashboard
 │
 ├── AI Recipe Generator
 └── AI Nutrition Chatbot
```

---

# Why This Architecture Is Strong

This system combines:

```text
Expert Rule System
Machine Learning Personalization
AI Assistance
```

Which makes the application:

```text
personalized
medical-condition aware
AI-assisted
data-driven
```

---
