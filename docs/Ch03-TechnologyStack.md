# Final Tech Stack

System layers:

```text
Frontend
Backend API
Database
AI / ML Layer
Infrastructure
```

---

# 1. Frontend

Framework:

* Next.js
* React

Purpose:

```
user onboarding
meal dashboard
nutrition insights
meal swap
recipe viewing
admin dashboard
```

UI libraries:

* Tailwind CSS
* Shadcn UI

Charts:

* Recharts

Used for:

```
macro distribution
calorie progress
weekly nutrition graphs
```

---

# 2. Backend API

Framework:

* Node.js
* Express.js

Backend responsibilities:

```
authentication
rule engine
meal generation
meal swap logic
temporary condition system
AI API integration
ML service calls
```

Example endpoints:

```
POST /auth/signup
POST /auth/login

POST /generate-meal-plan
POST /swap-meal

POST /activate-temporary-condition

POST /generate-recipe
POST /nutrition-chat
```

---

# 3. Authentication

Authentication handled using:

* JSON Web Token

Flow:

```
User login
↓
Backend verifies credentials
↓
JWT issued
↓
Frontend sends token in requests
```

Libraries:

```
jsonwebtoken
bcrypt
```

---

# 4. Database

Database:

* PostgreSQL

ORM:

* Prisma

Why Prisma:

```
type safety
easy migrations
clean queries
```

Main tables:

```
users
user_profiles
conditions
condition_rules
foods
meal_templates
meals
meal_plans
meal_plan_items
meal_recipes
user_meal_feedback
temporary_conditions
```

Total tables:

```
~22 tables
```

---

# 5. AI Integration

AI will power:

```
recipe generation
nutrition chatbot
diet explanation
```

API:

* OpenAI API

Example usage:

```
generate meal recipes
answer nutrition questions
explain diet plan
```

---

# 6. Machine Learning

Machine learning used for:

```
meal preference prediction
smart meal ranking
meal swap optimization
```

Language:

* Python

Libraries:

* scikit-learn
* pandas

ML model types:

```
Random Forest
Logistic Regression
Gradient Boosting
```

ML service exposed as:

```
FastAPI microservice
```

Framework:

* FastAPI

---

# 7. AI / ML Architecture

The ML service runs separately.

```
Frontend
   │
   ▼
Node.js Backend
   │
   ├── PostgreSQL
   │
   ├── AI APIs (OpenAI)
   │
   └── ML Service (FastAPI)
```

Backend communicates with ML using HTTP.

Example:

```
POST /predict-meal-score
```

---

# 8. Hosting

Frontend:

* Vercel

Backend:

```
Render
Railway
AWS EC2
```

ML service:

```
Render / Railway
```

Database hosting:

```
Neon PostgreSQL
AWS RDS
Local PostgreSQL
```

---

# 9. Development Tools

Code editor:

* Visual Studio Code

Version control:

* GitHub

API testing:

* Postman

Database management:

```
pgAdmin
DBeaver
```

---

# Final System Architecture

```
Next.js Frontend
        │
        ▼
Node.js Backend (Express)
        │
        ├── PostgreSQL Database
        │
        ├── Rule Engine
        │
        ├── Meal Generator
        │
        ├── Smart Meal Swap
        │
        ├── Temporary Condition Engine
        │
        │
        ├── AI Services (OpenAI)
        │
        └── ML Service (FastAPI)
```

---

