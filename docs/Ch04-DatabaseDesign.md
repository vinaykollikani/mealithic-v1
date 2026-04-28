# Complete Database Architecture

Your system database will contain **6 main modules**

```text id="db_modules"
User Module
Health & Condition Module
Food & Nutrition Module
Meal Planning Module
AI / ML Module
Admin Module
```

---

# 1. User Module

Stores user accounts and profile information.

## users

Basic authentication.

| column        | type      | description        |
| ------------- | --------- | ------------------ |
| user_id       | PK        | unique user        |
| name          | varchar   | user name          |
| email         | varchar   | login email        |
| password_hash | varchar   | encrypted password |
| created_at    | timestamp | account creation   |

---

## user_profiles

Stores health profile.

| column         | type    | description |
| -------------- | ------- | ----------- |
| profile_id     | PK      |             |
| user_id        | FK      |             |
| age            | int     |             |
| gender         | varchar |             |
| height_cm      | int     |             |
| weight_kg      | int     |             |
| activity_level | varchar |             |
| goal           | varchar |             |

Example goals:

```text id="goals"
weight_loss
muscle_gain
maintain_weight
health_management
```

---

## user_preferences

Diet and cuisine preferences.

| column         | type                        |
| -------------- | --------------------------- |
| pref_id        | PK                          |
| user_id        | FK                          |
| diet_style     | vegetarian / vegan / nonveg |
| cuisine        | indian / global             |
| meal_frequency | 3 / 4 / 5                   |

---

# 2. Health & Condition Module

Stores medical conditions and allergies.

---

## conditions

Master table for all conditions.

| column         | type                  |
| -------------- | --------------------- |
| condition_id   | PK                    |
| name           | varchar               |
| category       | varchar               |
| condition_type | permanent / temporary |

Example:

```text id="conditions_example"
Type 2 Diabetes
Hypertension
PCOS
Diarrhea
```

---

## condition_rules

Stores rule engine constraints.

| column       | type                     |
| ------------ | ------------------------ |
| rule_id      | PK                       |
| condition_id | FK                       |
| severity     | mild / moderate / severe |
| rules_json   | json                     |

Example rule:

```text id="rules_json"
{
 "carbs_max_g": 180,
 "sugar_max_g": 35
}
```

---

## user_conditions

Stores user selected conditions.

| column            | type    |
| ----------------- | ------- |
| user_condition_id | PK      |
| user_id           | FK      |
| condition_id      | FK      |
| severity          | varchar |

---

## allergies

Allergy master table.

| column     | type    |
| ---------- | ------- |
| allergy_id | PK      |
| name       | varchar |

Example:

```text id="allergies"
peanut
gluten
dairy
shellfish
```

---

## user_allergies

| column          | type |
| --------------- | ---- |
| user_allergy_id | PK   |
| user_id         | FK   |
| allergy_id      | FK   |

---

# 3. Food & Nutrition Module

This powers the **nutrition engine**.

---

## foods

Main food dataset.

| column      | type                         |
| ----------- | ---------------------------- |
| food_id     | PK                           |
| name        | varchar                      |
| category    | breakfast/lunch/dinner/snack |
| diet_style  | vegetarian / vegan / nonveg  |
| cuisine     | indian / global              |
| calories    | int                          |
| protein_g   | float                        |
| carbs_g     | float                        |
| fat_g       | float                        |
| fiber_g     | float                        |
| sugar_g     | float                        |
| sodium_mg   | float                        |
| ingredients | text                         |

Dataset size:

```text id="food_dataset_size"
40–60 foods
```

---

## food_tags

Used for filtering.

| column | type    |
| ------ | ------- |
| tag_id | PK      |
| name   | varchar |

Examples:

```text id="food_tags"
low_sodium
high_protein
diabetic_friendly
heart_healthy
```

---

## food_tag_mapping

| column     | type |
| ---------- | ---- |
| mapping_id | PK   |
| food_id    | FK   |
| tag_id     | FK   |

---

# 4. Meal Planning Module

Handles meal construction.

---

## meal_templates

Defines meal structure.

| column         | type                         |
| -------------- | ---------------------------- |
| template_id    | PK                           |
| meal_type      | breakfast/lunch/dinner/snack |
| protein_source | varchar                      |
| carb_source    | varchar                      |
| vegetable      | varchar                      |
| extra          | varchar                      |
| diet_style     | varchar                      |
| cuisine        | varchar                      |

---

## meals

Generated meals.

| column      | type    |
| ----------- | ------- |
| meal_id     | PK      |
| template_id | FK      |
| name        | varchar |
| calories    | int     |
| protein_g   | float   |
| carbs_g     | float   |
| fat_g       | float   |

Example:

```text id="meal_example"
Rajma + Brown Rice + Spinach
```

---

## meal_plans

Stores generated plans.

| column         | type |
| -------------- | ---- |
| plan_id        | PK   |
| user_id        | FK   |
| start_date     | date |
| end_date       | date |
| calorie_target | int  |

---

## meal_plan_items

Meals for each day.

| column     | type    |
| ---------- | ------- |
| item_id    | PK      |
| plan_id    | FK      |
| day_number | int     |
| meal_type  | varchar |
| meal_id    | FK      |

---

# 5. AI / ML Module

Stores data for machine learning.

---

## user_meal_feedback

Used to train ML model.

| column      | type                      |
| ----------- | ------------------------- |
| feedback_id | PK                        |
| user_id     | FK                        |
| meal_id     | FK                        |
| action      | eaten / swapped / skipped |
| timestamp   | datetime                  |

---

## meal_scores

Stores calculated scores.

| column          | type  |
| --------------- | ----- |
| score_id        | PK    |
| meal_id         | FK    |
| nutrition_score | float |
| ml_score        | float |
| final_score     | float |

---

## meal_recipes

Generated using AI.

| column             | type    |
| ------------------ | ------- |
| recipe_id          | PK      |
| meal_id            | FK      |
| ingredients        | text    |
| steps              | text    |
| health_explanation | text    |
| generated_by_ai    | boolean |

---

# 6. Temporary Condition Module

Handles recovery diets.

---

## temporary_conditions

| column          | type |
| --------------- | ---- |
| temp_id         | PK   |
| condition_id    | FK   |
| duration_days   | int  |
| rules_json      | json |
| preferred_foods | text |
| avoid_foods     | text |

---

## user_temporary_conditions

| column       | type      |
| ------------ | --------- |
| user_temp_id | PK        |
| user_id      | FK        |
| condition_id | FK        |
| activated_at | timestamp |
| expires_at   | timestamp |

---

# 7. Admin Module

Admin controls system datasets.

---

## admin_users

| column        | type    |
| ------------- | ------- |
| admin_id      | PK      |
| name          | varchar |
| email         | varchar |
| password_hash | varchar |

---

## system_logs

Tracks system activity.

| column     | type      |
| ---------- | --------- |
| log_id     | PK        |
| action     | text      |
| created_at | timestamp |

---

# Final Database Tables

Total tables:

```text id="tables_list"
users
user_profiles
user_preferences
conditions
condition_rules
user_conditions
allergies
user_allergies
foods
food_tags
food_tag_mapping
meal_templates
meals
meal_plans
meal_plan_items
user_meal_feedback
meal_scores
meal_recipes
temporary_conditions
user_temporary_conditions
admin_users
system_logs
```

Total:

```text id="table_count"
22 tables
```

---

# Dataset Summary

Your project datasets include:

```text id="datasets_summary"
Food dataset
Condition rules dataset
Meal templates dataset
Temporary conditions dataset
Recipe dataset (AI generated)
User interaction dataset (ML training)
```

---

# Suggested Database Technology

For your project:

```text id="db_tech"
PostgreSQL
```

or

```text id="db_alt"
MySQL
```

Both work perfectly.

---

# Final System Data Flow

```text id="data_flow"
User onboarding
↓
User profile stored
↓
Conditions loaded
↓
Rule engine generates constraints
↓
Food dataset filtered
↓
Meal templates generate candidate meals
↓
ML model ranks meals
↓
Meal plan stored
↓
User dashboard displays plan
```

---

Below you’ll get **3 things**:

1. **ERD (Entity Relationship Diagram) structure**
2. **Complete SQL schema** to run in Supabase
3. **Guide to set up Supabase Auth and connect users**

You can follow this step-by-step and your backend database will be ready.

---

# 1. System ERD (Entity Relationship Diagram)

This is the **logical structure** of the database.

```
users
   │
   ├── user_profiles
   │
   ├── user_preferences
   │
   ├── user_conditions
   │        │
   │        └── conditions
   │                │
   │                └── condition_rules
   │
   ├── user_allergies
   │        │
   │        └── allergies
   │
   ├── meal_plans
   │        │
   │        └── meal_plan_items
   │                 │
   │                 └── meals
   │                        │
   │                        └── meal_templates
   │
   ├── user_meal_feedback
   │
   └── user_temporary_conditions
             │
             └── temporary_conditions
             
foods
   │
   └── food_tag_mapping
          │
          └── food_tags
          
meals
   │
   └── meal_recipes
```

Total tables:

```
22 tables
```

---

# 2. Supabase Database Setup

## Step 1

Create a project in **Supabase**

Go to:

```
https://supabase.com
```

Create project.

Then open:

```
SQL Editor
```

---

# 3. Core Tables SQL

Run the following queries.

---

# Users Profile

Supabase already provides:

```
auth.users
```

We extend it.

```sql
create table user_profiles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id),
  age int,
  gender text,
  height_cm int,
  weight_kg int,
  activity_level text,
  goal text,
  created_at timestamp default now()
);
```

---

# User Preferences

```sql
create table user_preferences (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id),
  diet_style text,
  cuisine text,
  meal_frequency int
);
```

---

# Conditions Table

```sql
create table conditions (
  id serial primary key,
  name text,
  category text,
  condition_type text
);
```

Example values:

```
Type 2 Diabetes
Hypertension
PCOS
Diarrhea
```

---

# Condition Rules

```sql
create table condition_rules (
  id serial primary key,
  condition_id int references conditions(id),
  severity text,
  rules_json jsonb
);
```

Example rule:

```json
{
 "carbs_max_g":180,
 "sugar_max_g":35
}
```

---

# User Conditions

```sql
create table user_conditions (
  id serial primary key,
  user_id uuid references auth.users(id),
  condition_id int references conditions(id),
  severity text
);
```

---

# Allergies

```sql
create table allergies (
  id serial primary key,
  name text
);
```

---

# User Allergies

```sql
create table user_allergies (
  id serial primary key,
  user_id uuid references auth.users(id),
  allergy_id int references allergies(id)
);
```

---

# Food Dataset

```sql
create table foods (
  id serial primary key,
  name text,
  category text,
  diet_style text,
  cuisine text,
  calories int,
  protein_g float,
  carbs_g float,
  fat_g float,
  fiber_g float,
  sugar_g float,
  sodium_mg float,
  ingredients text
);
```

---

# Food Tags

```sql
create table food_tags (
  id serial primary key,
  name text
);
```

---

# Food Tag Mapping

```sql
create table food_tag_mapping (
  id serial primary key,
  food_id int references foods(id),
  tag_id int references food_tags(id)
);
```

---

# Meal Templates

```sql
create table meal_templates (
  id serial primary key,
  meal_type text,
  protein_source text,
  carb_source text,
  vegetable text,
  extra text,
  diet_style text,
  cuisine text
);
```

---

# Meals

```sql
create table meals (
  id serial primary key,
  template_id int references meal_templates(id),
  name text,
  calories int,
  protein_g float,
  carbs_g float,
  fat_g float
);
```

---

# Meal Plans

```sql
create table meal_plans (
  id serial primary key,
  user_id uuid references auth.users(id),
  start_date date,
  end_date date,
  calorie_target int
);
```

---

# Meal Plan Items

```sql
create table meal_plan_items (
  id serial primary key,
  plan_id int references meal_plans(id),
  day_number int,
  meal_type text,
  meal_id int references meals(id)
);
```

---

# ML Feedback Table

```sql
create table user_meal_feedback (
  id serial primary key,
  user_id uuid references auth.users(id),
  meal_id int references meals(id),
  action text,
  created_at timestamp default now()
);
```

Possible values:

```
eaten
skipped
swapped
```

---

# AI Generated Recipes

```sql
create table meal_recipes (
  id serial primary key,
  meal_id int references meals(id),
  ingredients text,
  steps text,
  health_explanation text,
  generated_by_ai boolean default true
);
```

---

# Temporary Conditions

```sql
create table temporary_conditions (
  id serial primary key,
  condition_id int references conditions(id),
  duration_days int,
  rules_json jsonb,
  preferred_foods text,
  avoid_foods text
);
```

---

# User Temporary Conditions

```sql
create table user_temporary_conditions (
  id serial primary key,
  user_id uuid references auth.users(id),
  condition_id int references conditions(id),
  activated_at timestamp,
  expires_at timestamp
);
```

---

# Admin Users

```sql
create table admin_users (
  id serial primary key,
  email text,
  role text
);
```

---

# System Logs

```sql
create table system_logs (
  id serial primary key,
  action text,
  created_at timestamp default now()
);
```

---

# 4. Supabase Authentication Setup

Supabase already provides authentication.

Uses:

```
auth.users
```

---

# Enable Email Auth

Go to:

```
Authentication → Providers
```

Enable:

```
Email
```

---

# Signup Example

Using Supabase JS:

```javascript
const { data, error } = await supabase.auth.signUp({
  email: "user@email.com",
  password: "password123"
})
```

---

# Login Example

```javascript
const { data, error } = await supabase.auth.signInWithPassword({
  email: "user@email.com",
  password: "password123"
})
```

---

# Get Logged User

```javascript
const { data } = await supabase.auth.getUser()
```

---

# Insert User Profile

```sql
insert into user_profiles (
 user_id,
 age,
 gender,
 height_cm,
 weight_kg
)
values (...)
```

---

# Example Query (Load User Conditions)

```sql
select c.name, uc.severity
from user_conditions uc
join conditions c
on uc.condition_id = c.id
where uc.user_id = 'USER_ID';
```

---

# Example Query (Filter Foods)

```sql
select *
from foods
where sodium_mg <= 1500
and sugar_g <= 35;
```

---

# Example Query (Get Meal Plan)

```sql
select m.name
from meal_plan_items mpi
join meals m on mpi.meal_id = m.id
where mpi.plan_id = 1
order by day_number;
```

---

# Recommended Supabase Features

Use these built-in features.

| Feature            | Purpose       |
| ------------------ | ------------- |
| Auth               | user login    |
| Postgres           | database      |
| Edge Functions     | backend logic |
| Storage            | images        |
| Row Level Security | security      |

---

# Final Backend Stack

```
Frontend
React / Next.js

Backend
Supabase

Database
PostgreSQL

ML
Python (scikit-learn)

AI
OpenAI / Llama
```

---

# Project Architecture (Final)

```
Frontend App
      │
      ▼
Supabase Auth
      │
      ▼
PostgreSQL Database
      │
      ▼
Rule Engine
      │
      ▼
Meal Generator
      │
      ▼
ML Ranking Model
      │
      ▼
AI Recipe Generator
      │
      ▼
User Dashboard
```

---
Great. Below is a **ready-to-use Supabase migration + seed dataset** so you can populate the database quickly. You can paste these into the **SQL Editor in Supabase** and run them.

I’ll give you:

1. **Migration order** (important so foreign keys don’t fail)
2. **Seed data for conditions (24 + 6 temporary)**
3. **Seed data for foods**
4. **Seed data for meal templates**
5. **Example meals**

---

# 1. Migration Execution Order

Run tables in this order:

```text id="migration_order"
1 users (supabase auth already exists)
2 user_profiles
3 user_preferences
4 conditions
5 condition_rules
6 allergies
7 foods
8 food_tags
9 meal_templates
10 meals
11 meal_plans
12 meal_plan_items
13 temporary_conditions
14 meal_recipes
```

This prevents FK conflicts.

---

# 2. Seed Medical Conditions

Insert **24 permanent + 6 temporary conditions**

```sql id="seed_conditions"
insert into conditions (name, category, condition_type) values
('Type 2 Diabetes','Metabolic','permanent'),
('Prediabetes','Metabolic','permanent'),
('Metabolic Syndrome','Metabolic','permanent'),
('Obesity','Metabolic','permanent'),

('Hypertension','Cardiovascular','permanent'),
('High Cholesterol','Cardiovascular','permanent'),
('Heart Disease','Cardiovascular','permanent'),
('Stroke Risk','Cardiovascular','permanent'),

('IBS','Digestive','permanent'),
('GERD','Digestive','permanent'),
('Celiac Disease','Digestive','permanent'),
('Lactose Intolerance','Digestive','permanent'),

('Chronic Kidney Disease','Kidney','permanent'),
('Kidney Stones','Kidney','permanent'),
('Fatty Liver','Liver','permanent'),
('High Uric Acid','Kidney','permanent'),

('Hypothyroidism','Hormonal','permanent'),
('Hyperthyroidism','Hormonal','permanent'),
('PCOS','Hormonal','permanent'),
('Hormonal Imbalance','Hormonal','permanent'),

('Iron Deficiency','Deficiency','permanent'),
('Vitamin D Deficiency','Deficiency','permanent'),
('Vitamin B12 Deficiency','Deficiency','permanent'),
('Calcium Deficiency','Deficiency','permanent'),

('Diarrhea','Temporary','temporary'),
('Constipation','Temporary','temporary'),
('Fever','Temporary','temporary'),
('Cold Flu','Temporary','temporary'),
('Food Poisoning','Temporary','temporary'),
('Dehydration','Temporary','temporary');
```

---

# 3. Seed Condition Rules

Example rules:

```sql id="seed_rules"
insert into condition_rules (condition_id,severity,rules_json) values
(1,'moderate','{"carbs_max_g":180,"sugar_max_g":35}'),
(5,'moderate','{"sodium_max_mg":1500}'),
(19,'moderate','{"sugar_max_g":35,"carbs_max_g":180}'),
(15,'moderate','{"sugar_max_g":30}');
```

You can expand rules later.

---

# 4. Seed Food Dataset

Example foods.

```sql id="seed_foods"
insert into foods
(name,category,diet_style,cuisine,calories,protein_g,carbs_g,fat_g,fiber_g,sugar_g,sodium_mg,ingredients)
values
('Vegetable Upma','breakfast','vegetarian','indian',250,8,40,7,5,3,300,'semolina, vegetables'),
('Idli Sambar','breakfast','vegetarian','indian',280,10,45,5,6,3,350,'rice, lentils'),
('Oats Porridge','breakfast','vegetarian','global',220,7,35,5,4,4,120,'oats, milk'),

('Dal Tadka','lunch','vegetarian','indian',320,18,40,10,12,3,450,'lentils, spices'),
('Rajma Curry','lunch','vegetarian','indian',350,20,45,12,10,3,500,'kidney beans'),
('Grilled Chicken','lunch','nonveg','global',300,35,5,15,0,0,250,'chicken breast'),

('Paneer Curry','dinner','vegetarian','indian',400,22,18,28,4,2,480,'paneer, tomato'),
('Tofu Stir Fry','dinner','vegan','global',300,18,20,15,5,2,250,'tofu, vegetables'),

('Greek Yogurt','snack','vegetarian','global',200,15,10,8,1,6,80,'yogurt'),
('Roasted Chickpeas','snack','vegan','indian',180,9,28,4,6,3,200,'chickpeas');
```

---

# 5. Food Tags

```sql id="seed_food_tags"
insert into food_tags (name) values
('high_protein'),
('low_carb'),
('low_sodium'),
('diabetic_friendly'),
('heart_healthy');
```

---

# 6. Meal Templates

```sql id="seed_templates"
insert into meal_templates
(meal_type,protein_source,carb_source,vegetable,extra,diet_style,cuisine)
values
('breakfast','eggs','toast','tomato','fruit','eggetarian','global'),
('breakfast','sprouts','poha','onion','peanuts','vegan','indian'),

('lunch','dal','brown rice','spinach','salad','vegetarian','indian'),
('lunch','chicken','chapati','vegetables','salad','nonveg','indian'),

('dinner','paneer','chapati','vegetables','salad','vegetarian','indian'),
('dinner','tofu','quinoa','broccoli','soup','vegan','global'),

('snack','yogurt','fruit',null,'nuts','vegetarian','global'),
('snack','chickpeas',null,null,'tea','vegan','indian');
```

---

# 7. Seed Meals

```sql id="seed_meals"
insert into meals
(template_id,name,calories,protein_g,carbs_g,fat_g)
values
(3,'Dal Brown Rice Spinach',520,25,70,12),
(4,'Chicken Chapati Veg',550,35,50,18),
(5,'Paneer Chapati Veg',540,30,45,20),
(6,'Tofu Quinoa Bowl',500,28,40,15);
```

---

# 8. Temporary Condition Rules

```sql id="seed_temp_conditions"
insert into temporary_conditions
(condition_id,duration_days,rules_json,preferred_foods,avoid_foods)
values
(25,3,'{"fiber_max_g":10,"fat_max_g":30}','rice, banana, curd','spicy foods'),
(26,5,'{"fiber_min_g":35}','oats, fruits','processed foods'),
(27,5,'{"fat_max_g":50}','soup, dal','fried foods'),
(28,5,'{"vitamin_c_priority":true}','citrus fruits','cold drinks'),
(29,3,'{"fat_max_g":25}','rice, toast','oily foods'),
(30,3,'{"hydration_priority":true}','coconut water','alcohol');
```

---

# 9. Example Meal Plan

```sql id="seed_meal_plan"
insert into meal_plans (user_id,start_date,end_date,calorie_target)
values
('USER_ID','2026-04-01','2026-04-07',1900);
```

Then add items.

```sql id="seed_meal_items"
insert into meal_plan_items
(plan_id,day_number,meal_type,meal_id)
values
(1,1,'breakfast',1),
(1,1,'lunch',2),
(1,1,'dinner',3),
(1,1,'snack',4);
```

---

# 10. Row Level Security (Important)

Enable RLS so users only access their data.

```sql id="enable_rls"
alter table user_profiles enable row level security;
```

Policy example:

```sql id="rls_policy"
create policy "Users can read own profile"
on user_profiles
for select
using (auth.uid() = user_id);
```

---

# 11. Example Supabase Query

Fetch meal plan.

```sql id="fetch_plan"
select m.name, mpi.meal_type
from meal_plan_items mpi
join meals m on mpi.meal_id = m.id
where mpi.plan_id = 1;
```

---

# Final Database Seed Result

After running seeds you will have:

```text id="seed_result"
30 conditions
10 foods
8 templates
4 meals
temporary condition rules
```

Enough for full system demo.

---
