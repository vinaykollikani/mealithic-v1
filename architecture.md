# System Architecture

This document explains the architecture of the Mealithic platform.

---

# Architecture Overview

The system uses a **multi-layer architecture** designed for scalability and modular development.

```
Frontend (Next.js)
│
▼
Backend API (Node.js + Express)
│
▼
Rule Engine
│
▼
Meal Generator
│
▼
PostgreSQL Database
│
▼
ML Microservice (FastAPI)
│
▼
AI Services (OpenAI)

```

---

# System Components

## Frontend

Responsible for:

- user interface
- onboarding flow
- dashboards
- meal plan display
- charts and analytics

---

## Backend API

Handles:

- authentication
- business logic
- rule engine execution
- database interaction

---

## Rule Engine

Converts:

```

User Profile
+
Medical Conditions
+
Lifestyle

```

Into:

```

Nutrition Constraints

```

Example:

```

sugar_max_g = 35
sodium_max_mg = 1500
carbs_max_g = 180

```

---

## Meal Generator

Creates meals based on:

```

Protein + Carb + Vegetable

```

Example:

```

Dal + Brown Rice + Spinach

```

---

## Machine Learning Module

Ranks meals using preference predictions.

Model:

```

Random Forest Classifier

```

---

## AI Services

Used for:

- recipe generation
- nutrition chatbot