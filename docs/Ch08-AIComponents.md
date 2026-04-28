Below is the **complete documentation for the AI components** in your system. It explains **what each AI component does, why it is needed, how it works internally, and how it integrates with the overall architecture**. This format is suitable for a **final semester project report or technical documentation**.

---

# AI Components Documentation

## Overview

The system integrates Artificial Intelligence to enhance personalization, automation, and user interaction. AI modules complement the rule-based nutrition engine by providing intelligent recommendations, conversational assistance, and automated recipe generation.

The AI layer consists of three primary components:

```text
1. Meal Recommendation Model
2. Nutrition Chatbot Assistant
3. AI Recipe Generator
```

These components operate alongside the rule engine and interact with the backend services.

System integration workflow:

```text
User Dashboard
        │
        ▼
Backend API
        │
        ├── Rule Engine
        │
        ├── AI Recipe Generator
        │
        ├── Nutrition Chatbot
        │
        └── ML Recommendation Model
```

---

# AI Component 1: Meal Recommendation Model

## Purpose

The Meal Recommendation Model predicts which meals a user is most likely to prefer. While the rule engine ensures that meals satisfy medical constraints, the machine learning model personalizes the meal plan according to user behavior.

---

## Problem Definition

This component solves a **recommendation problem** where the system predicts the probability that a user will accept or prefer a meal.

Input:

```text
User profile
Meal nutritional attributes
Historical meal feedback
```

Output:

```text
Preference score for each meal
```

---

## Training Data

The model uses interaction data stored in the database.

Example dataset:

```text
user_id
meal_id
action
timestamp
```

Possible values for action:

```text
eaten
skipped
swapped
liked
```

Example record:

| user_id | meal_id | action  |
| ------- | ------- | ------- |
| 1       | 23      | eaten   |
| 1       | 11      | swapped |
| 1       | 17      | eaten   |

---

## Feature Engineering

The model converts meals and user data into feature vectors.

### Meal Features

```text
protein_g
carbs_g
fat_g
fiber_g
calories
meal_type
cuisine
diet_style
```

### User Features

```text
goal
medical_conditions
diet_style
preferred_cuisine
```

Combined feature vector example:

```json
{
 "protein": 25,
 "carbs": 40,
 "fat": 12,
 "meal_type": "lunch",
 "cuisine": "indian",
 "diet_style": "vegetarian"
}
```

---

## Model Selection

The system uses supervised learning algorithms implemented in:

scikit-learn

Possible models:

```text
Random Forest
Logistic Regression
Gradient Boosting
```

Recommended model:

```text
Random Forest
```

because it performs well with small datasets and mixed features.

---

## Prediction Process

The model predicts a **preference score** between 0 and 1.

Example output:

| Meal             | Score |
| ---------------- | ----- |
| Rajma Brown Rice | 0.82  |
| Paneer Curry     | 0.76  |
| Tofu Quinoa Bowl | 0.65  |

Meals with the highest score are selected.

---

## Ranking Formula

The final ranking combines ML score and nutrition score.

```text
final_score =
0.6 × ML_preference_score
+ 0.3 × nutrition_score
+ 0.1 × cuisine_match
```

This ensures that medical constraints remain prioritized.

---

## Integration with Meal Generator

Workflow:

```text
Rule Engine → Candidate Meals → ML Ranking → Final Meal Plan
```

---

# AI Component 2: Nutrition Chatbot

## Purpose

The Nutrition Chatbot provides a conversational interface that allows users to ask questions about their diet, medical conditions, and nutrition recommendations.

Example questions:

```text
Can I eat rice if I have diabetes?
Suggest a healthy breakfast.
Why is sodium limited in my diet?
```

---

## Model

The chatbot uses a Large Language Model such as:

* OpenAI API
* Llama

---

## Context Injection

To generate personalized responses, the chatbot receives user context.

Example prompt structure:

```text
User profile:
Goal: Weight Loss
Conditions: PCOS, Hypertension
Diet style: Vegetarian
Calorie target: 1900 kcal

User question:
Can I eat rice?

Provide a helpful answer based on medical nutrition guidelines.
```

---

## Response Generation

Example response:

```text
Yes, you can eat rice, but it is recommended to choose brown rice or other whole grains. Since you have PCOS, controlling carbohydrate intake is important. Pair rice with protein sources such as lentils or tofu to maintain stable blood sugar levels.
```

---

## Chatbot Capabilities

The chatbot supports:

```text
Nutrition advice
Diet plan explanation
Ingredient substitutions
Recipe suggestions
Condition education
```

---

## Chatbot Workflow

```text
User question
      │
      ▼
Backend API
      │
      ▼
Prompt builder
      │
      ▼
LLM API
      │
      ▼
Response returned to user
```

---

# AI Component 3: Recipe Generator

## Purpose

The Recipe Generator automatically creates cooking instructions for meals generated by the system.

This improves usability by providing **complete meal preparation guidance**.

---

## Input

The AI receives:

```text
Meal name
Ingredients
Diet style
Medical constraints
Cuisine preference
```

Example:

```text
Meal: Rajma Brown Rice Bowl
Diet style: Vegetarian
Condition: PCOS
Cuisine: Indian
```

---

## Prompt Template

Example AI prompt:

```text
Generate a healthy Indian recipe.

Meal:
Rajma with brown rice and spinach.

Constraints:
Low sodium
High protein
Vegetarian
Suitable for PCOS.

Provide:
Ingredients
Cooking steps
Health benefits
```

---

## Example Output

```text
Recipe: Rajma Brown Rice Bowl

Ingredients:
1 cup boiled rajma
1 cup cooked brown rice
1 chopped onion
1 chopped tomato
1 tsp olive oil
Garlic and cumin

Steps:
1. Heat olive oil and sauté garlic and cumin.
2. Add onions and cook until golden.
3. Add tomatoes and spices.
4. Add boiled rajma and simmer.
5. Serve with brown rice and sautéed spinach.

Health Benefits:
This meal is rich in plant protein and fiber, helping regulate blood sugar levels, which is beneficial for PCOS.
```

---

## Recipe Storage

Generated recipes are stored in the database.

Example table:

```text
meal_recipes
```

Columns:

```text
meal_id
ingredients
steps
health_explanation
generated_by_ai
```

This prevents repeated AI calls.

---

# AI Component Interaction

All AI modules interact with the backend system.

```text
Frontend
    │
    ▼
Backend API
    │
    ├── Rule Engine
    │
    ├── ML Recommendation Model
    │
    ├── Nutrition Chatbot
    │
    └── Recipe Generator
```

---

# Data Flow Example

Example execution when a user opens the meal plan:

```text
User requests meal plan
↓
Rule Engine generates valid meals
↓
ML model ranks meals
↓
Meal plan generated
↓
User clicks meal
↓
AI Recipe Generator creates recipe
```

---

# Advantages of AI Integration

AI enhances the system in several ways:

```text
Personalization through machine learning
Natural interaction through chatbot
Automated recipe generation
Adaptive meal recommendations
```

These features make the system more intelligent and user-friendly.

---

# Summary

The AI layer consists of three integrated modules:

| Component                 | Function                               |
| ------------------------- | -------------------------------------- |
| Meal Recommendation Model | Predicts user meal preferences         |
| Nutrition Chatbot         | Provides conversational diet guidance  |
| Recipe Generator          | Creates cooking instructions for meals |

Together, these modules transform the system from a static rule-based diet planner into an **intelligent AI-assisted nutrition platform**.

---

If you want, I can also prepare **two more important documentation sections for your report**:

1. **Machine Learning Model Training Documentation**
2. **API Documentation (all endpoints for the backend)**

These two sections usually complete the **technical documentation of the entire project.**
