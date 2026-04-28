# 🍽️ Mealithic

### AI-Assisted Medical Nutrition Planning System

Mealithic is an **AI-powered nutrition planning platform** that generates personalized, medically-safe meal plans based on a user's health conditions, dietary preferences, and lifestyle.

Unlike traditional calorie trackers, Mealithic integrates **medical nutrition rules, machine learning recommendations, and AI-generated recipes** to create intelligent diet plans tailored to individual health needs.

---

# 🚀 Features

### 🧬 Personalized Medical Nutrition

* Supports **24 permanent medical conditions**
* Supports **6 temporary health conditions**
* Generates **medically compliant meal plans**

### 📅 Smart 7-Day Meal Plans

* Automatically generates **weekly meal plans**
* Balanced nutrition with **calorie and macro tracking**

### 🤖 AI-Generated Recipes

* AI generates **ingredients and cooking instructions**
* Nutrition explanations for each meal

### 🔄 Smart Meal Swap

* Replace meals while **maintaining nutrition constraints**

### 🧠 Machine Learning Meal Ranking

* ML model learns user preferences
* Suggests meals users are more likely to enjoy

### 💬 AI Nutrition Chatbot

* Ask questions about:

  * diet
  * health conditions
  * nutrition
  * food substitutions

### 📊 Nutrition Insights Dashboard

* calorie tracking
* macro distribution charts
* nutrition trend analytics

---

# 🏗️ System Architecture

Mealithic uses a **multi-layer modular architecture**.

```
Frontend (Next.js + Tailwind)
        │
        ▼
Backend API (Node.js + Express)
        │
        ▼
Rule Engine + Meal Generator
        │
        ▼
PostgreSQL Database
        │
        ▼
ML Microservice (FastAPI + Scikit-Learn)
        │
        ▼
AI Services (OpenAI)
```

---

# 🧩 Core Modules

| Module                   | Description                                         |
| ------------------------ | --------------------------------------------------- |
| Onboarding System        | Collects user health profile                        |
| Metabolic Calculator     | Calculates BMR, BMI, calorie targets                |
| Rule Engine              | Converts medical conditions → nutrition constraints |
| Meal Generator           | Creates candidate meals                             |
| ML Recommendation Engine | Ranks meals using machine learning                  |
| AI Recipe Generator      | Creates recipes using OpenAI                        |
| Nutrition Chatbot        | Personalized AI nutrition assistant                 |
| Admin Dashboard          | Manage foods, rules, and datasets                   |

---

# 🧑‍⚕️ Supported Health Conditions

### Permanent Conditions (24)

**Metabolic Disorders**

* Type 2 Diabetes
* Prediabetes
* Metabolic Syndrome
* Obesity

**Cardiovascular**

* Hypertension
* High Cholesterol
* Heart Disease
* Stroke Risk

**Digestive Health**

* IBS
* GERD
* Celiac Disease
* Lactose Intolerance

**Kidney & Liver**

* Chronic Kidney Disease
* Kidney Stones
* Fatty Liver
* High Uric Acid (Gout)

**Hormonal Health**

* Hypothyroidism
* Hyperthyroidism
* PCOS
* Hormonal Imbalance

**Nutrient Deficiencies**

* Iron Deficiency
* Vitamin D Deficiency
* Vitamin B12 Deficiency
* Calcium Deficiency

---

### Temporary Conditions (6)

* Diarrhea
* Constipation
* Fever Recovery
* Cold / Flu
* Food Poisoning
* Dehydration

These temporarily adjust diet constraints without permanently changing the user's profile.

---

# 🛠️ Tech Stack

### Frontend

* Next.js
* React
* Tailwind CSS
* Shadcn UI
* Recharts

### Backend

* Node.js
* Express.js
* Prisma ORM
* JWT Authentication

### Database

* PostgreSQL

### Machine Learning

* Python
* FastAPI
* Scikit-learn
* Pandas

### AI

* OpenAI API

### Deployment

* Vercel (Frontend)
* Render / Railway (Backend)
* Neon PostgreSQL (Database)

---

# 📂 Project Structure

```
mealithic/
│
├── frontend/           # Next.js web application
│
├── backend/            # Node.js API server
│
├── ml-service/         # Python ML microservice
│
├── datasets/           # Food and training datasets
│
├── scripts/            # Utility scripts
│
├── docs/               # Project documentation
│
└── README.md
```

---

# ⚙️ Installation

### 1️⃣ Clone Repository

```bash
git clone https://github.com/your-username/mealithic.git
cd mealithic
```

---

### 2️⃣ Backend Setup

```bash
cd backend

npm install

npm run dev
```

---

### 3️⃣ Database Setup

Install PostgreSQL and create database:

```sql
CREATE DATABASE mealithic;
```

Run migrations:

```bash
npx prisma migrate dev
```

Seed database:

```bash
node prisma/seed.js
```

---

### 4️⃣ ML Service Setup

```bash
cd ml-service

python -m venv venv
source venv/bin/activate

pip install -r requirements.txt

python training/train_model.py
```

Run ML server:

```bash
uvicorn app.main:app --reload
```

---

### 5️⃣ Frontend Setup

```bash
cd frontend

npm install

npm run dev
```

Frontend will run at:

```
http://localhost:3000
```

---

# 📊 Data Flow

```
User Onboarding
      │
      ▼
Metabolic Calculator
      │
      ▼
Rule Engine
      │
      ▼
Food Filtering
      │
      ▼
Meal Generator
      │
      ▼
ML Ranking
      │
      ▼
Meal Plan Generation
      │
      ▼
User Dashboard
```

---

# 🧠 Machine Learning

The ML model predicts **meal preference scores** using:

### Features

* protein
* carbs
* fat
* fiber
* calories
* meal type
* cuisine
* user goal

### Model

Random Forest Classifier

### Output

```
preference_score = probability(user likes meal)
```

Final ranking:

```
final_score =
0.6 × ML Score
+ 0.3 × Nutrition Score
+ 0.1 × Cuisine Match
```

---

# 🤖 AI Features

### AI Recipe Generator

Automatically generates:

* ingredient list
* cooking instructions
* nutrition explanation

### Nutrition Chatbot

Users can ask questions like:

```
Can I eat rice with diabetes?
Suggest a high protein vegetarian snack.
What foods improve iron levels?
```

---

# 🧑‍💻 Development Workflow

The project supports **two development modes**.

### Manual Development

Backend + database implementation.

### Vibe Coder Assisted

UI generation using AI tools like:

* v0.dev
* Bolt.new
* Lovable

This dramatically reduces UI development time.

---

# 🧪 Testing

Test the following flows:

* User signup/login
* Onboarding flow
* Rule engine constraints
* Meal plan generation
* Meal swap feature
* Recipe generation
* AI chatbot responses

---

# 🚀 Deployment

### Frontend

Vercel

### Backend

Render / Railway

### Database

Neon PostgreSQL

---

# 📘 Documentation

Full implementation guide included in the repository.

It contains:

* environment setup
* database schema
* backend implementation
* rule engine algorithms
* ML model training
* UI generation guide

---

# 🎓 Academic Project

This project was developed as a **Final Semester Project** focusing on **AI-assisted medical nutrition planning systems**.

The goal is to demonstrate how **rule-based medical nutrition, machine learning, and AI assistants** can be combined to deliver personalized diet recommendations.

---

# 📄 License

MIT License

---

# ⭐ Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Open a pull request

---

# 🙌 Acknowledgements

* OpenAI API
* Prisma ORM
* FastAPI
* Next.js
* Tailwind CSS

---

<!-- MealithicPass04 -->

<!-- https://fzqrybqitoffcwrrrzgn.supabase.co -->

<!-- eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6cXJ5YnFpdG9mZmN3cnJyemduIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUyNTMzNjEsImV4cCI6MjA5MDgyOTM2MX0.DsOL0qDpa1hnMQQIDR5oonAeIi_j1KnWgkk6r5tBWOo -->

<!-- eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ6cXJ5YnFpdG9mZmN3cnJyemduIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTI1MzM2MSwiZXhwIjoyMDkwODI5MzYxfQ.xSxxVxsvPW5Ixjb2Tc49CWufmOv7y_zDQOxwA_Pe0KQ -->
