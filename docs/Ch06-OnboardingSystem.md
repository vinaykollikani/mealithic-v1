# Mealithic Onboarding System Documentation

## Purpose

The onboarding system collects **health, lifestyle, and dietary information** required to generate a medically safe personalized nutrition plan.

The onboarding activates the **nutrition rule engine** and generates the first meal plan.

Primary outputs:

```
user profile created
nutrition targets calculated
medical rules activated
initial meal plan generated
```

---

# Updated Onboarding Flow

Total Steps: **9**

```
1 Account Creation
2 Basic Body Metrics
3 Health Goal
4 Medical Categories
5 Condition Selection
6 Condition Follow-up Questions
7 Temporary Conditions
8 Lifestyle & Diet Preferences
9 Review & Confirmation
```

After onboarding:

```
calculate metabolic targets
activate medical rule engine
merge rule constraints
store user_nutrition_constraints
generate first meal plan
```

---

# STEP 1 — Account Creation

Screen Title

```
Create Your Account
```

Fields

```
Full Name
Email
Password
Confirm Password
```

Password rules

```
minimum 8 characters
1 uppercase letter
1 number
```

Optional login

```
Google
Apple
```

Validation

```
email must be unique
passwords must match
```

Stored in

```
users table
```

Output

```
user_id
auth_token
```

Next → **Body Metrics**

---

# STEP 2 — Basic Body Metrics

Purpose

Calculate metabolic baseline.

Fields

```
Age
Gender
Height
Weight
```

Gender options

```
Male
Female
Other
Prefer not to say
```

Height units

```
cm
feet/inches
```

Weight units

```
kg
lbs
```

Real-time calculations

```
BMI
BMR
maintenance calories
```

Formula

BMI

```
BMI = weight / height²
```

BMR uses

```
Mifflin-St Jeor Equation
```

Stored in

```
user_profiles table
```

Output

```
BMI
BMR
maintenance_calories
```

Next → **Health Goal**

---

# STEP 3 — Health Goal

Question

```
What is your primary goal?
```

Options

```
Lose weight
Maintain weight
Gain muscle
Improve overall health
Manage medical condition
```

System logic

```
Lose weight → calorie deficit
Maintain weight → maintenance calories
Gain muscle → calorie surplus
```

Stored in

```
user_goal
```

Next → **Medical Categories**

---

# STEP 4 — Medical Categories

User may select **multiple categories**.

Categories

```
Metabolic Disorders
Cardiovascular
Digestive Health
Kidney & Liver
Hormonal Health
Nutrient Deficiencies
```

Each category expands into a **condition list**.

Next → **Condition Selection**

---

# STEP 5 — Condition Selection

Each category contains **4 conditions**.

Total permanent conditions:

```
24
```

These activate **rule engine constraints**.

Example rule categories

```
carbohydrate limits
sodium limits
protein limits
fat limits
nutrient enrichment
```

---

# STEP 6 — Condition Follow-up Questions

Each condition may trigger **additional questions**.

Example

### Type 2 Diabetes

Questions

```
Severity
Mild
Moderate
Severe
Not sure
```

Additional question

```
Do you monitor blood sugar regularly?
Yes
No
```

Activated rules

```
carb restriction
low glycemic foods
fiber increase
sugar restriction
```

---

# STEP 7 — Temporary Conditions (NEW)

This section was missing but is important for your system.

Temporary conditions do **not permanently modify rules**.

Available temporary issues

```
Diarrhea
Constipation
Fever
Cold / Flu
Food Poisoning
Dehydration
```

Example logic

### Diarrhea

Rules applied

```
fiber ≤ 10g
fat ≤ 30g
avoid spicy foods
increase hydration
```

Recovery foods

```
banana
rice
curd
toast
khichdi
```

Duration

```
2–5 days
```

Temporary rules override normal meal generation.

---

# STEP 8 — Lifestyle & Diet Preferences

Activity Level

```
Sedentary
Light Activity
Moderately Active
Very Active
```

Impact

```
calorie multiplier
```

Diet Type

```
No restriction
Vegetarian
Vegan
Eggetarian
Pescatarian
```

Cooking time

```
Minimal
Moderate
Flexible
```

Optional

```
Food dislikes
Allergies
```

Example allergies

```
peanuts
gluten
dairy
shellfish
```

Stored in

```
user_preferences
user_allergies
```

---

# STEP 9 — Review & Confirmation

User reviews all inputs

```
Profile
Goals
Conditions
Lifestyle
Diet
```

Actions

```
Edit
Confirm
```

Confirmation triggers backend processing.

---

# Backend Execution After Confirmation

System executes the following pipeline:

```
calculate BMI
calculate BMR
calculate calorie targets
load condition rules
merge constraints
store user_nutrition_constraints
generate first meal plan
```

Rule Engine Activation

```
load permanent rules
load temporary rules
resolve conflicts
generate nutrition constraints
```

---

# Final Outputs Generated

After onboarding the system produces

```
daily calorie target
macro distribution
nutrition restrictions
7-day meal plan
```

These are stored in

```
meal_plans
meal_plan_items
user_nutrition_constraints
```

---

# Updated Full System Flow

```
Account Creation
       ↓
Body Metrics
       ↓
Health Goal
       ↓
Medical Categories
       ↓
Condition Selection
       ↓
Follow-up Questions
       ↓
Temporary Conditions
       ↓
Lifestyle & Diet Preferences
       ↓
Review & Confirmation
       ↓
Rule Engine Activation
       ↓
Meal Plan Generation
```

---

