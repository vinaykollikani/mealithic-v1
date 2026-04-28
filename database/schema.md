# DATABASE SCHEMA

> **Source:** `information_schema.columns` export (authoritative) + constraints table.
> All columns, types, nullability, and defaults are exact. No inferences.
> CHECK constraint conditions remain partially anonymous where DDL was not provided.

---

## Table: user_profiles

| Column           | Type             | Nullable | Default   | Notes                        |
| ---------------- | ---------------- | -------- | --------- | ---------------------------- |
| id               | uuid             | NO       | —         | PK, FK → auth.users(id)      |
| full_name        | text             | YES      | null      |                              |
| age              | integer          | YES      | null      |                              |
| gender           | text             | YES      | null      | CHECK (male/female/other)    |
| height_cm        | double precision | YES      | null      |                              |
| weight_kg        | double precision | YES      | null      |                              |
| activity_level   | text             | YES      | null      | CHECK (sedentary → extra_active) |
| goal             | text             | YES      | null      | CHECK (lose/maintain/gain)   |
| bmi              | double precision | YES      | null      |                              |
| bmr              | double precision | YES      | null      |                              |
| calorie_target   | integer          | YES      | null      |                              |
| diet_style       | text             | YES      | null      |                              |
| cuisine          | text             | YES      | null      |                              |
| meal_frequency   | integer          | YES      | 3         |                              |
| cooking_time     | text             | YES      | null      |                              |
| onboarding_done  | boolean          | YES      | false     |                              |
| is_admin         | boolean          | NO       | false     |                              |
| created_at       | timestamptz      | YES      | now()     |                              |
| updated_at       | timestamptz      | YES      | now()     |                              |

---

## Table: conditions

| Column                  | Type    | Nullable | Default       | Notes                           |
| ----------------------- | ------- | -------- | ------------- | ------------------------------- |
| condition_id            | integer | NO       | nextval(...)  | PK                              |
| name                    | text    | NO       | null          | UNIQUE                          |
| category                | text    | NO       | null          |                                 |
| condition_type          | text    | NO       | null          | CHECK (chronic/temporary/dietary/allergy) |
| description             | text    | YES      | null          |                                 |
| conflict_rules          | jsonb   | YES      | null          | Conflicts with other conditions |
| temporary_duration_days | integer | YES      | null          | Only set for temporary types    |

---

## Table: user_conditions

| Column       | Type    | Nullable | Default      | Notes                                   |
| ------------ | ------- | -------- | ------------ | --------------------------------------- |
| id           | integer | NO       | nextval(...) | PK                                      |
| user_id      | uuid    | NO       | null         | FK → auth.users(id), UNIQUE(user_id, condition_id) |
| condition_id | integer | NO       | null         | FK → conditions(condition_id), UNIQUE(user_id, condition_id) |
| severity     | text    | NO       | 'moderate'   |                                         |
| created_at   | timestamptz | YES  | now()        |                                         |

---

## Table: temporary_conditions

| Column          | Type    | Nullable | Default      | Notes                              |
| --------------- | ------- | -------- | ------------ | ---------------------------------- |
| temp_id         | integer | NO       | nextval(...) | PK                                 |
| condition_id    | integer | NO       | null         | FK → conditions(condition_id), UNIQUE |
| duration_days   | integer | NO       | 3            |                                    |
| rules_json      | jsonb   | NO       | null         | Dietary rules for this condition   |
| preferred_foods | text    | YES      | null         |                                    |
| avoid_foods     | text    | YES      | null         |                                    |

---

## Table: user_temporary_conditions

| Column       | Type        | Nullable | Default      | Notes                           |
| ------------ | ----------- | -------- | ------------ | ------------------------------- |
| id           | integer     | NO       | nextval(...) | PK                              |
| user_id      | uuid        | NO       | null         | FK → auth.users(id)             |
| condition_id | integer     | NO       | null         | FK → conditions(condition_id)   |
| activated_at | timestamptz | YES      | now()        |                                 |
| expires_at   | timestamptz | NO       | null         |                                 |
| is_active    | boolean     | YES      | true         |                                 |
| start_date   | date        | YES      | CURRENT_DATE |                                 |
| end_date     | date        | YES      | null         |                                 |
| severity     | text        | YES      | 'moderate'   |                                 |
| notes        | text        | YES      | null         |                                 |
| updated_at   | timestamptz | YES      | now()        |                                 |

---

## Table: condition_rules

| Column                      | Type        | Nullable | Default          | Notes                              |
| --------------------------- | ----------- | -------- | ---------------- | ---------------------------------- |
| id                          | uuid        | NO       | uuid_generate_v4() | PK                               |
| condition_id                | text        | NO       | null             | UNIQUE (string slug, not FK int)   |
| condition_name              | text        | NO       | null             |                                    |
| category                    | text        | NO       | null             |                                    |
| confidence_level            | text        | NO       | null             |                                    |
| is_permanent                | boolean     | YES      | true             |                                    |
| priority_level              | integer     | NO       | null             |                                    |
| macronutrient_targets       | jsonb       | YES      | null             |                                    |
| micronutrient_constraints   | jsonb       | YES      | null             |                                    |
| glycemic_controls           | jsonb       | YES      | null             |                                    |
| boolean_flags               | jsonb       | YES      | null             |                                    |
| hard_constraints            | text[]      | YES      | null             |                                    |
| drug_nutrient_interactions  | jsonb       | YES      | null             |                                    |
| priority_tracking_nutrients | text[]      | YES      | null             |                                    |
| created_at                  | timestamptz | YES      | now()            |                                    |
| updated_at                  | timestamptz | YES      | now()            |                                    |

> ⚠️ `condition_id` here is **text** (slug), not the integer FK from `conditions.condition_id`. These are parallel rule stores, not a strict FK relationship.

---

## Table: user_nutrition_constraints

| Column           | Type        | Nullable | Default      | Notes                       |
| ---------------- | ----------- | -------- | ------------ | --------------------------- |
| id               | integer     | NO       | nextval(...) | PK                          |
| user_id          | uuid        | NO       | null         | FK → auth.users(id), UNIQUE |
| constraints_json | jsonb       | NO       | null         | All constraints as JSONB blob |
| updated_at       | timestamptz | YES      | now()        |                             |

> All individual constraint fields (max_calories, min_protein_g, etc.) live inside `constraints_json`, not as separate columns.

---

## Table: user_preferences

| Column                  | Type        | Nullable | Default          | Notes                       |
| ----------------------- | ----------- | -------- | ---------------- | --------------------------- |
| id                      | uuid        | NO       | uuid_generate_v4() | PK                        |
| user_id                 | uuid        | NO       | null             | FK → auth.users(id), UNIQUE |
| diet_preference         | text        | YES      | null             |                             |
| cuisine_preferences     | text[]      | YES      | null             |                             |
| allergies               | text[]      | YES      | null             |                             |
| dislikes                | text[]      | YES      | null             |                             |
| hydration_target_ml     | integer     | YES      | 2500             |                             |
| meal_timing_preferences | jsonb       | YES      | null             |                             |
| created_at              | timestamptz | YES      | now()            |                             |
| updated_at              | timestamptz | YES      | now()            |                             |

---

## Table: foods

| Column          | Type             | Nullable | Default          | Notes                              |
| --------------- | ---------------- | -------- | ---------------- | ---------------------------------- |
| food_id         | integer          | NO       | nextval(...)     | PK                                 |
| name            | text             | NO       | null             |                                    |
| category        | text             | NO       | null             |                                    |
| diet_style      | text             | NO       | null             |                                    |
| cuisine         | text             | NO       | null             |                                    |
| calories        | integer          | NO       | null             |                                    |
| protein_g       | double precision | NO       | 0                |                                    |
| carbs_g         | double precision | NO       | 0                |                                    |
| fat_g           | double precision | NO       | 0                |                                    |
| fiber_g         | double precision | NO       | 0                |                                    |
| sugar_g         | double precision | NO       | 0                |                                    |
| sodium_mg       | double precision | NO       | 0                |                                    |
| glycemic_index  | integer          | YES      | null             |                                    |
| glycemic_load   | numeric          | YES      | null             |                                    |
| allergens       | text[]           | YES      | null             |                                    |
| food_tags       | text[]           | YES      | null             |                                    |
| ingredients     | text             | YES      | null             |                                    |
| image_url       | text             | YES      | null             |                                    |
| data_source     | text             | YES      | 'manual'         |                                    |
| data_confidence | text             | YES      | 'high'           | CHECK (high/medium/low) implied    |
| last_verified_at| timestamptz      | YES      | null             |                                    |
| created_at      | timestamptz      | YES      | now()            |                                    |

---

## Table: meals

| Column         | Type             | Nullable | Default      | Notes                                  |
| -------------- | ---------------- | -------- | ------------ | -------------------------------------- |
| meal_id        | integer          | NO       | nextval(...) | PK                                     |
| name           | text             | NO       | null         |                                        |
| meal_type      | text             | NO       | null         | CHECK (breakfast/lunch/dinner/snack variants) |
| total_calories | integer          | NO       | null         |                                        |
| total_protein  | double precision | NO       | 0            |                                        |
| total_carbs    | double precision | NO       | 0            |                                        |
| total_fat      | double precision | NO       | 0            |                                        |
| total_fiber    | double precision | NO       | 0            |                                        |
| total_sugar    | double precision | NO       | 0            |                                        |
| total_sodium   | double precision | NO       | 0            |                                        |
| cuisine        | text             | YES      | null         |                                        |
| diet_style     | text             | YES      | null         |                                        |
| food_ids       | text             | YES      | null         | Comma-separated food_id refs           |
| item_names     | jsonb            | YES      | null         | Structured item name array             |
| insight        | text             | YES      | null         | AI-generated meal insight              |
| content_hash   | text             | YES      | null         | Deduplication hash                     |
| created_at     | timestamptz      | YES      | now()        |                                        |

---

## Table: meal_templates

| Column          | Type    | Nullable | Default      | Notes       |
| --------------- | ------- | -------- | ------------ | ----------- |
| template_id     | integer | NO       | nextval(...) | PK          |
| meal_type       | text    | NO       | null         |             |
| diet_style      | text    | NO       | null         |             |
| cuisine         | text    | NO       | null         |             |
| protein_source  | text    | YES      | null         |             |
| carb_source     | text    | YES      | null         |             |
| vegetable       | text    | YES      | null         |             |
| extra           | text    | YES      | null         |             |
| is_safe_fallback| boolean | YES      | false        |             |

---

## Table: meal_recipes

| Column             | Type    | Nullable | Default      | Notes                     |
| ------------------ | ------- | -------- | ------------ | ------------------------- |
| recipe_id          | integer | NO       | nextval(...) | PK                        |
| meal_id            | integer | NO       | null         | FK → meals(meal_id), UNIQUE |
| ingredients        | jsonb   | YES      | null         |                           |
| steps              | jsonb   | YES      | null         |                           |
| health_explanation | text    | YES      | null         |                           |
| generated_by_ai    | boolean | YES      | true         |                           |
| created_at         | timestamptz | YES  | now()        |                           |

---

## Table: meal_plans

| Column              | Type        | Nullable | Default      | Notes                       |
| ------------------- | ----------- | -------- | ------------ | --------------------------- |
| plan_id             | integer     | NO       | nextval(...) | PK                          |
| user_id             | uuid        | NO       | null         | FK → auth.users(id)         |
| start_date          | timestamptz | YES      | now()        |                             |
| end_date            | timestamptz | YES      | null         |                             |
| calorie_target      | integer     | YES      | null         |                             |
| constraints_used    | jsonb       | YES      | null         | Snapshot of constraints at generation time |
| compliance_score    | numeric     | YES      | null         |                             |
| generation_metadata | jsonb       | YES      | null         |                             |
| created_at          | timestamptz | YES      | now()        |                             |

> ⚠️ No `plan_data` column exists in this table. The V2 full JSONB plan is stored in `meal_generation_logs.final_meal_plan` and retrieved via `meal_plan_items` + `meals` join for the `/weekly` route.

---

## Table: meal_plan_items

| Column     | Type    | Nullable | Default      | Notes                             |
| ---------- | ------- | -------- | ------------ | --------------------------------- |
| item_id    | integer | NO       | nextval(...) | PK                                |
| plan_id    | integer | NO       | null         | FK → meal_plans(plan_id)          |
| meal_id    | integer | NO       | null         | FK → meals(meal_id)               |
| day_number | integer | NO       | null         | CHECK (1–7)                       |
| meal_type  | text    | NO       | null         | CHECK (breakfast/snack/lunch/dinner variants) |

---

## Table: meal_insights

| Column       | Type        | Nullable | Default          | Notes                        |
| ------------ | ----------- | -------- | ---------------- | ---------------------------- |
| id           | uuid        | NO       | uuid_generate_v4() | PK                         |
| meal_plan_id | integer     | NO       | null             | FK → meal_plans(plan_id)     |
| user_id      | uuid        | NO       | null             | FK → auth.users(id)          |
| insights     | jsonb       | NO       | null             |                              |
| created_at   | timestamptz | YES      | now()            |                              |

---

## Table: meal_history

| Column     | Type        | Nullable | Default          | Notes                                        |
| ---------- | ----------- | -------- | ---------------- | -------------------------------------------- |
| id         | uuid        | NO       | uuid_generate_v4() | PK                                         |
| user_id    | uuid        | NO       | null             | FK → auth.users(id), UNIQUE(user_id, served_date, meal_type) |
| meal_name  | text        | NO       | null             |                                              |
| meal_type  | text        | NO       | null             | UNIQUE(user_id, served_date, meal_type)      |
| items      | jsonb       | NO       | null             | Full item list snapshot                      |
| served_date| date        | NO       | null             | UNIQUE(user_id, served_date, meal_type)      |
| created_at | timestamptz | YES      | now()            |                                              |

---

## Table: user_meal_logs

| Column      | Type                        | Nullable | Default           | Notes                          |
| ----------- | --------------------------- | -------- | ----------------- | ------------------------------ |
| id          | integer                     | NO       | nextval(...)      | PK                             |
| user_id     | uuid                        | NO       | null              | FK → user_profiles(id)         |
| meal_id     | integer                     | NO       | null              | FK → meals(meal_id)            |
| logged_date | timestamp without time zone | NO       | CURRENT_TIMESTAMP |                                |
| calories    | integer                     | YES      | 0                 |                                |
| protein     | numeric                     | YES      | 0                 |                                |
| carbs       | numeric                     | YES      | 0                 |                                |
| fat         | numeric                     | YES      | 0                 |                                |
| created_at  | timestamp without time zone | YES      | CURRENT_TIMESTAMP |                                |
| updated_at  | timestamp without time zone | YES      | CURRENT_TIMESTAMP |                                |

> `logged_date` uses `timestamp without time zone` (local time). Duplicate guard in `/api/meals/log` casts to `::date` for the unique check.

---

## Table: user_meal_feedback

| Column      | Type        | Nullable | Default      | Notes                                   |
| ----------- | ----------- | -------- | ------------ | --------------------------------------- |
| feedback_id | integer     | NO       | nextval(...) | PK                                      |
| user_id     | uuid        | NO       | null         | FK → auth.users(id)                     |
| meal_id     | integer     | NO       | null         | FK → meals(meal_id)                     |
| action      | text        | NO       | null         | CHECK (liked/disliked/swapped)          |
| created_at  | timestamptz | YES      | now()        |                                         |

---

## Table: meal_generation_logs

| Column                 | Type        | Nullable | Default          | Notes                                  |
| ---------------------- | ----------- | -------- | ---------------- | -------------------------------------- |
| id                     | uuid        | NO       | uuid_generate_v4() | PK                                   |
| user_id                | uuid        | YES      | null             | FK → auth.users(id)                    |
| user_constraints       | jsonb       | YES      | null             | Constraints snapshot used at generation |
| generation_params      | jsonb       | YES      | null             |                                        |
| ai_raw_response        | text        | YES      | null             |                                        |
| ai_model_used          | text        | YES      | null             |                                        |
| ai_tokens_used         | integer     | YES      | null             |                                        |
| validation_passed      | boolean     | YES      | null             |                                        |
| validation_errors      | text[]      | YES      | null             |                                        |
| final_meal_plan        | jsonb       | YES      | null             | Full V2 plan_data stored here          |
| generation_duration_ms | integer     | YES      | null             |                                        |
| created_at             | timestamptz | YES      | now()            |                                        |

---

## Table: meal_cache

| Column           | Type        | Nullable | Default          | Notes                          |
| ---------------- | ----------- | -------- | ---------------- | ------------------------------ |
| id               | uuid        | NO       | uuid_generate_v4() | PK                           |
| cache_key        | text        | NO       | null             | UNIQUE                         |
| meal_data        | jsonb       | NO       | null             |                                |
| constraints_hash | text        | NO       | null             | Hash of constraints that produced this cache entry |
| hit_count        | integer     | YES      | 0                |                                |
| expires_at       | timestamptz | NO       | null             |                                |
| created_at       | timestamptz | YES      | now()            |                                |

---

## Table: api_usage_log

| Column           | Type        | Nullable | Default          | Notes               |
| ---------------- | ----------- | -------- | ---------------- | ------------------- |
| id               | uuid        | NO       | uuid_generate_v4() | PK                |
| user_id          | uuid        | YES      | null             | FK → auth.users(id) |
| api_name         | text        | NO       | null             |                     |
| endpoint         | text        | YES      | null             |                     |
| tokens_used      | integer     | YES      | null             |                     |
| cost_usd         | numeric     | YES      | null             |                     |
| response_time_ms | integer     | YES      | null             |                     |
| success          | boolean     | YES      | null             |                     |
| created_at       | timestamptz | YES      | now()            |                     |

---

## Key Relationships

```
auth.users
  └── user_profiles              (1:1)
  └── user_conditions            (1:N) → conditions
  └── user_temporary_conditions  (1:N) → conditions / temporary_conditions
  └── user_nutrition_constraints (1:1)   [all fields in constraints_json JSONB]
  └── user_preferences           (1:1)
  └── meal_plans                 (1:N)
        └── meal_plan_items      (1:N) → meals
        └── meal_insights        (1:1)
  └── user_meal_logs             (1:N) → meals
  └── user_meal_feedback         (1:N) → meals
  └── meal_history               (1:N)
  └── meal_generation_logs       (1:N)  [full V2 plan in final_meal_plan JSONB]
  └── api_usage_log              (1:N)

conditions
  └── user_conditions            (1:N)
  └── user_temporary_conditions  (1:N)
  └── temporary_conditions       (1:1)

condition_rules                         [parallel table keyed by text slug, not FK]

meals
  └── meal_recipes               (1:1)
  └── meal_plan_items            (1:N)
  └── user_meal_logs             (1:N)
  └── user_meal_feedback         (1:N)
```

---

## Notable Corrections from Previous Schema Version

| Item | Previous (inferred) | Actual |
| ---- | ------------------- | ------ |
| `meal_plans.plan_data` | JSONB column | **Does not exist** — full plan lives in `meal_generation_logs.final_meal_plan` |
| `user_nutrition_constraints` columns | max_calories, min_protein_g, etc. | **Single `constraints_json` JSONB** — no individual columns |
| `condition_rules.condition_id` | integer FK | **text slug**, no FK to conditions table |
| `meal_history` columns | meal_id, was_liked, times_served | **meal_name + items JSONB** — no meal_id FK |
| `user_meal_logs.logged_date` | timestamptz | `timestamp without time zone` |
| `meals.item_names` | text[] | **jsonb** |
| `meal_cache` value column | `value` | **`meal_data`** + extra `constraints_hash` column |
| `api_usage_log` | no `api_name` | has `api_name` (NOT NULL) and `response_time_ms` |
| `meal_generation_logs` | duration_ms, status, error | **`generation_duration_ms`**, `ai_raw_response`, `validation_passed`, `validation_errors`, `final_meal_plan` |
| `foods.sugar_g` | not present | **exists**, double precision, default 0 |
| `user_profiles.bmi` / `bmr` | not present | **both exist** as double precision |


<!-- 
1. Single Command

SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

👉 This gives:

all tables
all columns
types
defaults


2. Full Schema (includes relationships)

SELECT
    tc.table_name,
    kcu.column_name,
    tc.constraint_type,
    ccu.table_name AS foreign_table,
    ccu.column_name AS foreign_column
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_schema = 'public';
 -->