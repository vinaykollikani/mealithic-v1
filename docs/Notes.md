# Final Product Positioning

Your project is best described as:

**“MEALITHIC - A rule-based nutrition planning system that generates personalized meal plans based on medical conditions and dietary restrictions.”**

Primary focus:

```text
medical-condition-aware nutrition planning
```

Secondary features:

```text
goal-based diet
lifestyle customization
temporary illness recovery diets
```

This keeps the project academically strong while still practical.

---

# Final Onboarding Design (Based on Your Decisions)

Total steps: **7 steps**
Target completion time: **2–3 minutes**

```
1 Account
2 Body Metrics
3 Health Goal
4 Medical Conditions
5 Allergies
6 Diet & Meal Preferences
7 Review & Generate Plan
```

---

# Step 1 — Account Creation

Fields

* Email
* Password
* Name

Optional

* Google login

Output → `users`

---

# Step 2 — Body Metrics

Collect:

* Age
* Gender
* Height
* Weight

System calculates:

```
BMI
BMR
Maintenance Calories
```

These values drive calorie targets.

Output → `user_profiles`

---

# Step 3 — Health Goal

User selects one:

```
Lose Weight
Maintain Weight
Gain Muscle
Improve Overall Health
Manage Medical Condition
```

Goal influences calorie logic:

| Goal        | Adjustment      |
| ----------- | --------------- |
| Lose weight | calorie deficit |
| Maintain    | maintenance     |
| Gain muscle | surplus         |

---

# Step 4 — Medical Conditions

User can select **unlimited conditions**.

Categories:

```
Metabolic Disorders
Cardiovascular
Digestive
Kidney & Liver
Hormonal
Nutrient Deficiencies
```

Each category expands to **4 conditions**.

Example flow:

```
Cardiovascular
   ├ Hypertension
   ├ High Cholesterol
   ├ Heart Disease
   └ Stroke Risk
```

When a condition is selected → follow-up questions appear.

Example:

Hypertension → ask severity

```
Mild
Moderate
Severe
Not sure
```

Severity modifies rule strictness.

---

# Step 5 — Allergies

Separate from medical conditions.

Options:

```
Peanuts
Tree Nuts
Shellfish
Eggs
Soy
Dairy
Gluten
Other
```

Purpose:

```
meal filtering only
```

Example:

```
peanut allergy → remove peanut meals
```

---

# Step 6 — Diet & Meal Preferences

This step improves meal plan relevance.

### Diet Style

```
Vegetarian
Vegan
Eggetarian
Non-Vegetarian
```

---

### Cuisine Preference

Important for Indian users.

```
North Indian
South Indian
Mixed Indian
Global
```

Used by meal generator.

---

### Meal Frequency

User selects:

```
3 meals
4 meals
5 meals
```

Example meal structures:

```
3 meals → breakfast lunch dinner
4 meals → breakfast lunch snack dinner
5 meals → breakfast snack lunch snack dinner
```

---

# Step 7 — Review & Confirmation

User sees summary:

```
Body metrics
Goal
Conditions
Diet style
Cuisine
Meal frequency
```

Buttons:

```
Edit
Generate Plan
```

---

# After Confirmation

System pipeline executes.

```
Calculate metabolic needs
Load condition rules
Merge nutrition constraints
Filter meal database
Generate meal plan
```

Output:

```
Daily calories
Macro targets
Medical restrictions
7-day meal plan
```

---

# Temporary Health Issues System

Separate module in dashboard.

Not part of onboarding.

User selects:

```
Diarrhea
Constipation
Fever
Food poisoning
Cold/flu
Dehydration
```

Behavior:

```
temporary rule override
generate short recovery diet
auto-expire after 3–5 days
```

---

# Key System Modules

Your project effectively has **five major components**.

### 1. Onboarding System

Collects user health data.

---

### 2. Rule Engine

Combines:

```
medical condition rules
goal rules
diet preferences
```

Produces:

```
nutrition constraints
```

---

### 3. Meal Database

Contains:

```
Indian meals
nutrition values
tags
```

---

### 4. Meal Plan Generator

Builds daily meal plans.

Example structure:

```
Breakfast
Lunch
Dinner
Snacks
```

---

### 5. Dashboard

Displays:

```
meal plan
nutrition progress
insights
temporary health tools
```

---

# Why This Is a Strong Academic Project

Your system includes several computer science concepts:

### Personalization Algorithms

User-specific meal generation.

### Rule-Based Expert System

Medical conditions → nutrition rules.

### Decision Trees

Onboarding branching logic.

### Data Processing

Nutrition calculations.

### Health Informatics

Diet recommendations based on medical conditions.

---

# Possible Project Title

Example titles:

**1**

“Personalized Nutrition Planning System Based on Medical Conditions Using Rule-Based Diet Recommendations”

**2**

“Development of a Health-Aware Meal Planning System for Personalized Diet Management”

**3**

“Rule-Driven Nutrition Recommendation System for Medical Condition-Based Diet Planning”

---

# One More Important Thing for Your Project

Since this is a **final semester project**, professors often expect:

```
problem statement
literature review
methodology
system design
implementation
evaluation
```

Your system fits very well into this structure.

---


You’re right. From everything we’ve discussed and the artifacts you now have, **most of the core architecture of the project is already finalized**. What remains is mainly **implementation, polishing, and presentation**.

Let me summarize clearly so you can see the **true project completion state** and what is left.

---

# Current Status of the Project

Your system design is already very complete. You have finalized:

### Core Idea

A **medical-condition-based AI diet planning system** that generates safe and personalized meal plans.

---

# 1. Onboarding System (Finalized)

Collected user data:

```text id="fwm2v7"
Name
Age
Gender
Height
Weight
Goal
Diet Style
Cuisine Preference
Meal Frequency
Medical Conditions
Severity
Allergies
```

Medical conditions finalized:

```text id="jwv3ea"
24 permanent conditions
6 temporary conditions
```

---

# 2. Rule Engine (Finalized)

Capabilities:

```text id="nxygpp"
Medical condition rules
Severity rules
Rule conflict resolution
Nutrition constraint generation
Temporary condition override
```

Example output:

```text id="y61y9p"
Calories: 1900
Carbs ≤ 170g
Fat ≤ 65g
Sodium ≤ 1500mg
Sugar ≤ 35g
```

---

# 3. Food Dataset (Finalized)

Food table contains:

```text id="h5gb64"
food name
category
diet style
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

Dataset prepared:

```text id="d4jqlm"
40 foods
```

Expandable later.

---

# 4. Meal Templates (Finalized)

Used to construct meals.

Example template:

```text id="i7m94o"
Lunch
Protein + Carb + Vegetable + Extra
```

Dataset prepared.

---

# 5. Meal Generator (Finalized Design)

Algorithm:

```text id="2fqsmx"
filter foods
select templates
generate candidate meals
score meals
build daily plan
build weekly plan
```

Produces:

```text id="wxpbji"
7 day meal plan
```

---

# 6. Meal Scoring System (Finalized)

Scores meals using:

```text id="2sx09z"
nutrition targets
user preferences
medical constraints
cuisine match
```

---

# 7. Smart Meal Swap (Finalized)

Allows:

```text id="4pzujk"
swap breakfast
swap lunch
swap dinner
swap snack
```

Uses same scoring algorithm.

---

# 8. Temporary Condition Engine (Finalized)

Conditions:

```text id="nz18ls"
Diarrhea
Constipation
Fever
Cold
Food Poisoning
Dehydration
```

Overrides meal plan temporarily.

---

# 9. AI Integration (Selected)

You selected 3 AI components.

### ML Meal Recommendation

Learns user preferences.

### AI Nutrition Chatbot

Answers health questions.

### AI Recipe Generator

Generates cooking instructions.

---

# 10. Dataset Layer (Finalized)

You already have:

```text id="5sgq03"
food dataset
condition rules dataset
meal templates dataset
```

---

# 11. User Dashboard (Designed)

Sections:

```text id="vdfyqb"
Overview
Today's Meal Plan
Nutrition Insights
Meal Logging
Temporary Conditions
Profile
```

---

# 12. Admin Dashboard (Designed)

Admin can manage:

```text id="x6h4yx"
foods
conditions
nutrition rules
meal templates
users
analytics
```

---

# What is Still Left to Do

Mostly **implementation work**, not design.

---

# 1. Database Implementation

Create tables:

```text id="d91myh"
users
user_profiles
user_conditions
foods
condition_rules
meal_templates
meal_plans
meal_logs
temporary_conditions
```

---

# 2. Backend APIs

Build APIs for:

```text id="78i4xs"
onboarding
meal generation
meal swap
meal logging
temporary condition activation
recipe generation
chatbot
```

---

# 3. ML Model Implementation

For meal recommendation.

Steps:

```text id="a4y9s8"
collect meal interaction data
train model
predict preference score
rank meals
```

---

# 4. AI Chatbot Integration

Connect LLM API.

Functions:

```text id="tsl0a6"
answer nutrition questions
explain diet plan
suggest meals
```

---

# 5. AI Recipe Generator

When user opens meal:

```text id="k6hjbx"
generate recipe
store recipe
display instructions
```

---

# 6. Frontend Development

Pages:

```text id="mp9wr4"
Login
Onboarding
Dashboard
Meal Plan
Meal Swap
Nutrition Insights
Temporary Conditions
Admin Panel
```

---

# 7. Testing

Test scenarios:

```text id="tvbglg"
diabetes user
hypertension user
multiple conditions
temporary illness
meal swap
```

---

# 8. Final Report

You will need sections like:

```text id="t4wkhh"
problem statement
literature review
system architecture
rule engine algorithm
database design
AI integration
results
future scope
```

---

# Realistic Project Completion Status

If we estimate:

| Component      | Status  |
| -------------- | ------- |
| System design  | 100%    |
| Architecture   | 100%    |
| Datasets       | 90%     |
| Algorithms     | 100%    |
| UI design      | 90%     |
| Implementation | ~30–40% |

Overall project:

```text id="u1zcbk"
~70% designed
~30% implementation remaining
```

Which is **a very strong position**.

---

# One Last Recommendation

Before implementation begins, create **one master document**:

```text id="x6glbn"
project_specification.md
```

Containing:

```text id="98ulsk"
system architecture
datasets
algorithms
AI components
dashboard design
```

This becomes your **single reference document**.

---

If you want, I can also help you create **a complete system flow diagram (architecture diagram)** for the entire project.
That single diagram will make your **report and presentation look much more professional.**


If you want, I can also prepare the "System Flow Diagram + Algorithm Flowchart" that you can directly place into your final semester report and PPT.