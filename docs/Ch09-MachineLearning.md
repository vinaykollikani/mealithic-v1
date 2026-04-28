# Machine Learning Model Training

## Overview

The machine learning component is responsible for **personalizing meal recommendations** based on user behavior. While the rule engine ensures that meals satisfy medical and nutritional constraints, the ML model learns from user interactions to predict which meals the user is most likely to prefer.

This component acts as a **recommendation system**.

System integration:

```text
Rule Engine → Candidate Meals → ML Model → Ranked Meals → Meal Plan
```

---

# Problem Definition

The problem can be defined as a **binary classification task**.

Goal:

```text
Predict whether a user will prefer a specific meal.
```

Possible outcomes:

```text
1 → user likely to accept meal
0 → user likely to reject meal
```

Example scenario:

| User | Meal         | Action  |
| ---- | ------------ | ------- |
| 1    | Rajma Rice   | eaten   |
| 1    | Paneer Curry | swapped |
| 1    | Oats Bowl    | eaten   |

In this dataset:

```text
eaten → positive signal
swapped → negative signal
skipped → negative signal
```

---

# Dataset Collection

Training data is collected from **user interactions with meals**.

Data source:

```text
user_meal_feedback table
```

Example schema:

| column    | description               |
| --------- | ------------------------- |
| user_id   | unique user               |
| meal_id   | meal identifier           |
| action    | eaten / swapped / skipped |
| timestamp | interaction time          |

Example data:

| user_id | meal_id | action  |
| ------- | ------- | ------- |
| 101     | 23      | eaten   |
| 101     | 18      | swapped |
| 101     | 31      | eaten   |

---

# Data Preprocessing

Before training, raw interaction data must be converted into **structured training data**.

Steps:

```text
1 Convert actions into labels
2 Extract meal features
3 Combine user features
4 Normalize numeric values
```

---

## Label Encoding

Actions are converted into labels.

| Action  | Label |
| ------- | ----- |
| eaten   | 1     |
| liked   | 1     |
| swapped | 0     |
| skipped | 0     |

Example:

| meal_id | action  | label |
| ------- | ------- | ----- |
| 23      | eaten   | 1     |
| 18      | swapped | 0     |

---

# Feature Engineering

Features describe both **meal attributes and user attributes**.

---

## Meal Features

Extracted from the food database.

| Feature    | Example    |
| ---------- | ---------- |
| protein_g  | 25         |
| carbs_g    | 40         |
| fat_g      | 12         |
| fiber_g    | 8          |
| calories   | 450        |
| meal_type  | lunch      |
| cuisine    | indian     |
| diet_style | vegetarian |

Example feature vector:

```json
{
 "protein": 25,
 "carbs": 40,
 "fat": 12,
 "calories": 450,
 "meal_type": "lunch",
 "cuisine": "indian"
}
```

---

## User Features

User attributes influence preference.

| Feature           | Example     |
| ----------------- | ----------- |
| goal              | weight_loss |
| diet_style        | vegetarian  |
| conditions        | diabetes    |
| preferred_cuisine | indian      |

Example:

```json
{
 "goal": "weight_loss",
 "diet_style": "vegetarian",
 "condition_diabetes": 1
}
```

---

# Feature Vector Construction

Meal and user features are combined.

Example vector:

```json
{
 "protein": 25,
 "carbs": 40,
 "fat": 12,
 "fiber": 8,
 "calories": 450,
 "meal_type_lunch": 1,
 "cuisine_indian": 1,
 "diet_vegetarian": 1,
 "goal_weight_loss": 1
}
```

---

# Model Selection

The model must work well with:

```text
small datasets
mixed numeric and categorical features
```

Recommended models:

| Model               | Reason                     |
| ------------------- | -------------------------- |
| Random Forest       | robust with small datasets |
| Logistic Regression | simple baseline            |
| Gradient Boosting   | good predictive power      |

Primary model used:

scikit-learn implementation of **Random Forest**.

---

# Model Training

Training steps:

```text
1 Load training dataset
2 Split dataset into training and testing sets
3 Train model
4 Evaluate model performance
5 Save trained model
```

---

## Dataset Split

Typical split:

```text
Training set: 80%
Testing set: 20%
```

---

# Training Algorithm

Example training code (conceptual):

```python
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

X = feature_vectors
y = labels

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2
)

model = RandomForestClassifier()

model.fit(X_train, y_train)
```

---

# Model Evaluation

Performance metrics used:

| Metric    | Purpose                      |
| --------- | ---------------------------- |
| Accuracy  | correct predictions          |
| Precision | correct positive predictions |
| Recall    | detection rate               |
| F1-score  | balanced metric              |

Example result:

```text
Accuracy = 0.82
Precision = 0.79
Recall = 0.80
F1 Score = 0.79
```

---

# Model Persistence

After training, the model is saved.

Example:

```python
import joblib

joblib.dump(model, "meal_recommendation.pkl")
```

Stored in:

```text
ml-service/models/
```

---

# Model Inference

During runtime, the backend sends candidate meals to the ML service.

Input example:

```json
{
 "user_features": {
   "goal": "weight_loss",
   "diet_style": "vegetarian"
 },
 "meal_features": {
   "protein": 25,
   "carbs": 40,
   "fat": 12
 }
}
```

Output:

```json
{
 "preference_score": 0.84
}
```

This score represents the probability that the user will accept the meal.

---

# Meal Ranking

Candidate meals are ranked using the ML score combined with nutrition constraints.

Final scoring formula:

```text
final_score =
0.6 × ML_preference_score
+ 0.3 × nutrition_match_score
+ 0.1 × cuisine_match
```

Meals with the highest scores are selected.

Example ranking:

| Meal         | ML Score | Final Score |
| ------------ | -------- | ----------- |
| Rajma Rice   | 0.82     | 0.79        |
| Paneer Curry | 0.76     | 0.74        |
| Tofu Quinoa  | 0.68     | 0.70        |

Selected meal:

```text
Rajma Rice
```

---

# Model Update Strategy

The model improves over time as more data is collected.

Retraining process:

```text
Collect user interactions
Append to training dataset
Retrain model periodically
Deploy updated model
```

Suggested retraining interval:

```text
weekly or monthly
```

---

# ML System Architecture

```text
Frontend
   │
   ▼
Backend API
   │
   ▼
Meal Generator
   │
   ▼
ML Recommendation Service
   │
   ▼
Prediction Score
   │
   ▼
Meal Ranking
```

The ML service runs as a separate microservice built with:

* FastAPI
* scikit-learn

---

# Advantages of ML Integration

Machine learning improves the system by:

```text
learning user preferences
adapting diet plans over time
improving meal acceptance rates
providing personalized recommendations
```

---

# Summary

The machine learning system performs the following tasks:

| Step                | Description                          |
| ------------------- | ------------------------------------ |
| Data collection     | capture user meal interactions       |
| Feature engineering | convert meals and users into vectors |
| Model training      | train Random Forest model            |
| Prediction          | estimate meal preference score       |
| Ranking             | prioritize meals using ML score      |

This component ensures that the diet planner becomes **adaptive and personalized rather than static**.

---