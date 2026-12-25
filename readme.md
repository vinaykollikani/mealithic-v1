# Mealithic

A clinical-rule-aware 7-day meal planning web app for adults managing **Type 2 diabetes**, **hypertension**, or both.

Mealithic collects a user's body metrics, diet style, cuisine preference, and a 6-item clinical safety screen, calculates BMR/TDEE and nutrient targets, and generates a 7-day meal plan from a curated dish catalog with scaled portions and recipes. Plans are labeled **Demo, not medical advice**, and any day that misses calorie or lipid targets is flagged for review rather than presented as normal.

## Screenshots

| Dashboard (Desktop) | Meal Plan (Desktop) | Meal Plan (Mobile 360px) |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Meal Plan](docs/screenshots/meal-plan.png) | ![Meal Plan Mobile](docs/screenshots/meal-plan-mobile.png) |

## Architecture & Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Node.js, Express, Supabase JS client (service role + user JWT validation)
- **Database & Auth:** Supabase (PostgreSQL with Row-Level Security, Auth)
- **ML Service:** Python, FastAPI, scikit-learn (RandomForest meal ranker)

```mermaid
flowchart LR
    U[Browser / Next.js :3000] -->|REST + Bearer JWT| B[Express API :5001]
    U -->|Auth| S[(Supabase Auth & Postgres :54321)]
    B -->|SQL / RLS / Service Role| S
    B -->|Rank Candidates| M[FastAPI ML Service :8000]
    B -.->|Fallback Heuristic| B
```

## Quick Start (One-Command Demo)

Prerequisites: **Node.js 20+**, **Python 3.10+**, and **Docker** (used by the local Supabase CLI). No `GROQ_API_KEY` or cloud account is required.

```bash
./demo.sh
```

This script installs dependencies, trains the local ML model, starts local Supabase, applies migrations and seeds (97 sourced foods and 170 meal templates), creates a demo user with a completed profile and 7-day plan, builds the frontend, and starts all three services:

- **App:** http://localhost:3000
- **Backend API:** http://localhost:5001
- **ML Service:** http://localhost:8000

### Demo Login

- **Email:** `demo@mealithic.local`
- **Password:** `DemoPass123!`

## Engineering Decisions

1. **Clinical safety screen & separated rule tiers**
   Users with kidney disease, potassium-affecting medications, pregnancy, age under 18, insulin/glucose-lowering medications, or food allergies (including celiac disease) are blocked from automated plan generation and advised to see a clinician. For eligible users, the strictest condition limit wins across **Safety rules** (allergens/diet, calorie floor, sodium <= 2,300 mg), **Plan requirements** (calories within 10% of target, saturated fat, total fat, cholesterol — days failing these are marked `needs_attention`), and **Goals** (1,500 mg sodium, 3,500–5,000 mg potassium, fiber).
   See [`backend/src/services/mealOrchestrator.js`](backend/src/services/mealOrchestrator.js) and [`backend/tests/mealMatrix.test.js`](backend/tests/mealMatrix.test.js).

2. **Dish-based portion scaling with fallback composition**
   Instead of loose ingredient lists, meals are built from named dishes with raw/cooked ingredient weights and USDA-sourced nutrition, then scaled within realistic per-food gram bounds to approach each user's calorie target without breaking sodium or lipid caps.
   See [`backend/src/data/dishCatalog.js`](backend/src/data/dishCatalog.js), [`backend/src/services/portionScaler.js`](backend/src/services/portionScaler.js), and [`backend/src/services/mealCompositionEngine.js`](backend/src/services/mealCompositionEngine.js).

3. **ML meal ranking with deterministic fallback**
   The Express backend sends candidate meals to the FastAPI `RandomForest` ranker and falls back cleanly to rule-based scoring when the ML service is down or times out.
   See [`ml-service/app/main.py`](ml-service/app/main.py) and [`backend/src/services/mealOrchestrator.js`](backend/src/services/mealOrchestrator.js).

## Known Limitations

- **Calorie shortfall on high-calorie plans:** High-TDEE profiles (e.g., 3,500–3,800 kcal/day) can fall short of their daily calorie target under strict per-food gram caps and saturated fat/sodium ceilings; those days are flagged as `needs_attention` rather than loosening clinical limits.
- **Synthetic ML training data:** The meal ranker in `ml-service` was trained on synthetic data rather than longitudinal user outcomes, so it does not learn real user preferences.
- **Added sugar is unknown:** USDA FoodData Central entries in the seed set do not include added sugar values, so added sugar limits are marked unknown rather than claimed as met.
- **Nutrition Assistant disabled in demo mode:** The `/chatbot` page is hidden from navigation unless `NEXT_PUBLIC_ENABLE_CHATBOT=true` and a `GROQ_API_KEY` are configured.

---

*Built with the assistance of AI coding agents.*
