# Mealithic Rule Engine & Algorithm System

### Complete Technical Specification

---

# 1. System Purpose

The rule engine converts:

```
User profile
+ Medical conditions
+ Lifestyle
+ Health goals
```

into:

```
Nutrition constraints
Meal generation rules
Food filtering rules
```

These constraints are used to **generate medically safe personalized diet plans**.

Example output:

```json
{
  "target_calories": 1900,
  "protein_min_g": 130,
  "carbs_max_g": 170,
  "fat_max_g": 65,
  "sodium_max_mg": 1500,
  "sugar_max_g": 35
}
```

---

# 2. System Architecture

The system uses a **hybrid decision architecture**.

```
Rule-Based Expert System
+
Machine Learning Recommendation
+
AI Assistance
```

System pipeline:

```
User Onboarding
↓
Metabolic Calculator
↓
Medical Rule Engine
↓
Rule Conflict Resolution
↓
Food Filtering
↓
Meal Generation
↓
ML Meal Ranking
↓
Meal Plan Creation
```

This design ensures **medical safety + personalization**.

---

# 3. Rule Engine Architecture

The rule engine contains **four layers**.

### Layer 1 — User Input

Collected during onboarding.

```
Age
Gender
Height
Weight
Activity Level
Diet Style
Cuisine Preference
Medical Conditions
Condition Severity
Allergies
Health Goal
```

---

### Layer 2 — Metabolic Calculator

Uses the **Mifflin-St Jeor equation**.

BMR formula:

```
BMR = (10 × weight) + (6.25 × height) − (5 × age) + constant
```

Constant:

```
+5 for males
−161 for females
```

Maintenance calories:

```
maintenance = BMR × activity_factor
```

Activity multipliers:

```
Sedentary = 1.2
Light = 1.375
Moderate = 1.55
Active = 1.725
```

Goal adjustment:

```
Weight loss → maintenance × 0.75
Muscle gain → maintenance × 1.10
Maintain → maintenance
```

Output:

```
target_calories
macro_targets
```

---

# 4. Rule Database Structure

Rules stored in JSON format.

Example:

```json
{
 "condition": "Type 2 Diabetes",
 "severity": "moderate",
 "rules": {
   "carbs_max_g": 180,
   "sugar_max_g": 35,
   "fiber_min_g": 30,
   "prefer_low_glycemic": true
 }
}
```

Each rule includes:

```
condition
severity
nutrition constraints
diet flags
```

---

# 5. Permanent Medical Conditions

Permanent conditions modify **nutrition constraints permanently**.

Total conditions:

```
24
```

Grouped into **6 categories**.

---

# Metabolic Disorders

### Type 2 Diabetes

```
carbs_max_g = 180
sugar_max_g = 35
fiber_min_g = 30
prefer_low_glycemic = true
```

---

### Prediabetes

```
carbs_max_g = 200
sugar_max_g = 40
fiber_min_g = 30
```

---

### Metabolic Syndrome

```
carbs_max_g = 200
fat_max_g = 70
fiber_min_g = 30
sodium_max_mg = 2000
```

---

### Obesity

```
calorie_deficit = 20%
protein_min_g = 120
fat_max_g = 65
sugar_max_g = 30
```

---

# Cardiovascular Conditions

### Hypertension

```
sodium_max_mg = 1500
fat_max_g = 65
fiber_min_g = 30
```

---

### High Cholesterol

```
cholesterol_max_mg = 200
saturated_fat_max_g = 20
fiber_min_g = 30
```

---

### Heart Disease

```
sodium_max_mg = 1500
fat_max_g = 60
cholesterol_max_mg = 200
fiber_min_g = 35
```

---

### Stroke Risk

```
sodium_max_mg = 1500
cholesterol_max_mg = 200
fiber_min_g = 30
```

---

# Digestive Disorders

### IBS

```
fiber_target_g = 25
low_fodmap = true
fat_max_g = 60
```

---

### GERD

```
fat_max_g = 60
avoid_acidic_foods = true
avoid_spicy_foods = true
```

---

### Celiac Disease

```
gluten_free = true
```

---

### Lactose Intolerance

```
limit_lactose = true
```

---

# Kidney & Liver Conditions

### Chronic Kidney Disease

```
protein_max_g = 70
potassium_max_mg = 2000
sodium_max_mg = 1500
```

---

### Kidney Stones

```
oxalate_limit = true
sodium_max_mg = 2000
water_intake_high = true
```

---

### Fatty Liver

```
sugar_max_g = 30
carbs_max_g = 200
fat_max_g = 65
```

---

### High Uric Acid (Gout)

```
purine_limit = true
protein_max_g = 90
```

---

# Hormonal Conditions

### Hypothyroidism

```
fiber_min_g = 30
protein_min_g = 100
limit_goitrogen_foods = true
```

---

### Hyperthyroidism

```
calorie_surplus = 10%
protein_min_g = 120
```

---

### PCOS

```
carbs_max_g = 180
sugar_max_g = 35
protein_min_g = 120
```

---

### Hormonal Imbalance

```
fiber_min_g = 30
healthy_fats_required = true
```

---

# Nutrient Deficiencies

### Iron Deficiency

```
iron_rich_foods_required = true
vitamin_c_support = true
```

---

### Vitamin D Deficiency

```
vitamin_d_rich_foods_required = true
```

---

### Vitamin B12 Deficiency

```
b12_rich_foods_required = true
```

---

### Calcium Deficiency

```
calcium_rich_foods_required = true
```

---

# 6. Temporary Conditions

Temporary conditions **override meal generation temporarily**.

Total temporary conditions:

```
6
```

Priority order:

```
Temporary Conditions
↓
Permanent Medical Rules
↓
Meal Generator
```

Temporary conditions expire automatically.

---

### Diarrhea

Duration:

```
3 days
```

Rules:

```
fiber_max_g = 10
fat_max_g = 30
spice_level = low
hydration_priority = true
```

---

### Constipation

Duration:

```
5 days
```

Rules:

```
fiber_min_g = 35
hydration_priority = true
```

---

### Fever Recovery

Duration:

```
3–5 days
```

Rules:

```
fat_max_g = 50
hydration_priority = true
vitamin_support = true
```

---

### Cold / Flu

Duration:

```
5 days
```

Rules:

```
vitamin_c_priority = true
hydration_priority = true
```

---

### Food Poisoning

Duration:

```
3 days
```

Rules:

```
fat_max_g = 25
fiber_max_g = 10
hydration_priority = true
```

---

### Dehydration

Duration:

```
2–3 days
```

Rules:

```
hydration_priority = true
electrolyte_support = true
```

---

# 7. Rule Conflict Resolution

Multiple conditions may produce conflicting rules.

Strategy:

```
Strictest rule wins
```

Example:

```
carbs ≤ 200
carbs ≤ 180
```

Final:

```
carbs ≤ 180
```

Algorithm:

```
if rule is max constraint → choose smallest
if rule is min constraint → choose largest
```

---

# 8. Allergy Filtering Layer

Before meal generation:

```
remove foods containing user allergies
```

Example:

```
allergy: peanuts
→ remove peanut foods
```

---

# 9. Food Database Schema

Food dataset example:

```
id
name
calories
protein_g
carbs_g
fat_g
fiber_g
sugar_g
sodium_mg
diet_style
cuisine
ingredients
```

Recommended dataset size:

```
40–60 foods
```

---

# 10. Food Filtering Algorithm

Pseudo logic:

```
for each food in dataset:

 if carbs <= constraint
 and sugar <= constraint
 and sodium <= constraint
 and diet_style matches user
 and ingredient not in allergies

 → include food
```

---

# 11. Meal Generation Algorithm

Meals generated from templates.

Structure:

```
Protein + Carb + Vegetable + Extra
```

Example:

```
Dal + Brown Rice + Spinach
```

Pseudo logic:

```
select protein
select carb
select vegetable

combine → meal
```

---

# 12. Machine Learning Ranking

ML model ranks meals.

Training data:

```
user_meal_feedback
```

Fields:

```
user_id
meal_id
action (eat / swap / skip)
```

Model:

```
Random Forest
```

Library:

```
scikit-learn
```

Output:

```
preference_score
```

---

# 13. Smart Meal Swap

Algorithm:

```
generate alternative meals
remove current meal
apply rule filtering
rank with ML
return top 3 meals
```

---

# 14. Final System Pipeline

Complete flow:

```
User Onboarding
↓
Metabolic Calculator
↓
Medical Rule Engine
↓
Rule Conflict Resolution
↓
Food Filtering
↓
Meal Generation
↓
ML Meal Ranking
↓
Meal Plan Creation
↓
User Dashboard
```

---

# 15. Dataset Recommendation

For project implementation:

```
Permanent Conditions → 24
Temporary Conditions → 6
Foods → 40–60
Meal Templates → 8–12
Weekly Meal Plan → 7 days
```

---

# Final Design Principle

The system follows one core rule:

```
Meals must never violate medical constraints.
```

Example:

```
Rule → sugar ≤ 35g
Meal → sugar = 50g
Result → reject meal
```

---

If you'd like, I can also produce a **visual rule engine diagram + database ERD combined into one architecture diagram**, which will make your **final project report much stronger.**
