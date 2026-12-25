# Mealithic

Evidence-based 7-day meal planning built with Next.js, Express, Supabase (PostgreSQL + RLS), and a Python FastAPI ML ranking service.

> **Medical disclaimer:** Mealithic is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified physician or registered dietitian before changing your diet.

---

## Current Stack

- **Frontend:** Next.js `16.5.3` (App Router, React 19, TypeScript, Tailwind CSS)
- **Backend:** Node.js `22`, Express `5.2.1`, `@supabase/supabase-js`, `express-rate-limit`
- **Database:** Supabase PostgreSQL with Row-Level Security (`supabase/migrations/`) and `is_admin` INSERT/UPDATE escalation guard trigger
- **ML Ranking Service:** Python `3.12`, FastAPI, scikit-learn (`RandomForestClassifier` trained on synthetic rule-derived data — fallback returns neutral `0.5` score when service is down)
- **Optional LLM (Chatbot & AI Recipes):** Groq API (`GROQ_API_KEY`). Without a key, `/api/chatbot/ask` returns HTTP `503` and `/api/recipes/:mealId` uses deterministic fallback recipes with `added_sugar: null` when unknown.

---

## Supported Conditions (Evidence Policy)

Mealithic **only** enables conditions whose numeric dietary limits trace directly to current published guidelines with verbatim source passages. All other 22 permanent conditions and all 6 temporary conditions from earlier prototypes are **hidden** in the UI, API, and database (`is_supported = false`).

| Condition | Limits Applied | Guideline Source | Status |
|---|---|---|---|
| **Type 2 Diabetes** | Fiber `>= 14 g / 1,000 kcal`; Sodium `< 2,300 mg/day`; Protein `0.8–1.5 g/kg/day` (floor `0.8 g/kg`); Free/added sugars `< 10% kcal`; no universal carb % cap | [ADA Standards of Care in Diabetes—2026, Section 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC12690188/) (`doi:10.2337/dc26-S005`); [WHO Healthy Diet Fact Sheet (Jan 26, 2026)](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) | **Supported** |
| **Hypertension** | Sodium `< 2,300 mg/day` (ideal `< 1,500 mg/day`, **no severity split**); Dietary potassium `3,500–5,000 mg/day` from food; Total fat `<= 27% kcal`; Saturated fat `<= 6% kcal`; Cholesterol `<= 150 mg/day`; Fiber `>= 30 g/day` | [2025 AHA/ACC High Blood Pressure Guideline (Table 2)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12617343/); [NHLBI DASH Eating Plan (2,100 kcal)](https://www.nhlbi.nih.gov/files/docs/public/heart/new_dash.pdf) | **Supported** |
| **Safe minimum calorie floor** | `>= 1,200 kcal/day` (female), `>= 1,500 kcal/day` (male / other / unspecified) enforced in backend | [Harvard Health Publishing (Apr 3, 2024)](https://www.harvardhealth.org/healthy-aging-and-longevity/calorie-counting-made-easy) | **Enforced** |
| **General adult reference** | Saturated fat `< 10% kcal`, sodium `< 2,300 mg/day`, limit added sugars & ultra-processed foods | [Dietary Guidelines for Americans, 2025–2030](https://www.realfood.gov/documents/DGA.pdf) (replaces 2020–2025) | **Baseline** |

### Clinical Safety Screen
Before generating a meal plan, users must complete the 6-item safety screen (`user_safety_screen`). If **any** of the following apply (or `age < 18`, or screen incomplete), automated meal generation is **blocked** (`428` incomplete / `403 CLINICIAN_REQUIRED`):
1. Kidney disease
2. Medications that affect potassium (e.g., ACE inhibitors, ARBs, potassium-sparing diuretics)
3. Pregnancy
4. Age under 18
5. Insulin or glucose-lowering medications
6. Food allergies including celiac disease

### Added Sugar Integrity
`foods.added_sugar_g` and `meals.total_added_sugar` are stored separately from total `sugar_g`. USDA SR Legacy (2018-04) does not report added sugars (nutrient #539), so seeded foods store `added_sugar_g = NULL` and the UI displays `unknown`. Total sugar is **never** substituted for added sugar.

---

## Food & Template Data Provenance

- **Source:** Official [USDA FoodData Central SR Legacy (2018-04)](https://fdc.nal.usda.gov/) JSON release (**43 foods** seeded in `database/seeds/002_usda_foods.sql`).
- **License:** Public Domain (U.S. Government Work, 17 U.S.C. § 105). Every row records `fdc_id`, `data_source`, `source_license`, and `source_url`.
- **Meal templates:** **66 templates** (`database/seeds/003_meal_templates.sql`) built strictly from exact seeded USDA food names across `breakfast`, `lunch`, `dinner`, `mid_morning_snack`, `evening_snack`, `post_dinner_snack`, and `snack` × `vegan`, `veg`, `non-veg`.

---

## Local Setup (One-Command Database Rebuild)

1. **Prerequisites:** Docker, Node.js 22+, Python 3.12+
2. **Database (local Supabase CLI):**
   ```bash
   ./database/setup.sh
   ```
   Starts local Supabase (`supabase start`), runs all migrations in `supabase/migrations/`, and applies all 3 idempotent seed files (`001_conditions_and_rules.sql`, `002_usda_foods.sql`, `003_meal_templates.sql`).
3. **Environment files:** Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env.local` and fill in values from `npx supabase status -o env`. Optionally set `GROQ_API_KEY`. **Never commit `.env` files.**
4. **Install & run services:**
   ```bash
   # ML service (:8000)
   cd ml-service && python3 -m venv venv && ./venv/bin/pip install -r requirements.txt
   ./venv/bin/python training/train_model.py
   ./venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000

   # Backend (:5001)
   cd backend && npm install && npm start

   # Frontend (:3000)
   cd frontend && npm install && npm run build && npx next start -H 127.0.0.1 -p 3000
   ```

---

## Verification & Measured Coverage

- **Backend unit + real Supabase Postgres + API E2E tests:**
  ```bash
  cd backend && npm test
  ```
  Result: **10/10 pass, 0 fail, 0 skipped** — covers sex-specific calorie floors, Mifflin-St Jeor BMR, combined T2D + Hypertension rules (no sodium severity split, K+ 3,500–5,000 mg/day), `food_tags` & `added_sugar_g = NULL` integrity, `is_admin` INSERT/UPDATE trigger block, RLS isolation, 6-flag safety screen gate, RBAC (`403`/`200`), IDOR swap protection (`403`), meal plan persistence (`21/21` meals), duplicate log guard (`409`), deleted debug route `404`s, `503` without `GROQ_API_KEY`, and ML fallback (`0.5`).
- **Frontend checks:**
  - `npx tsc --noEmit`: **0 errors**
  - `npm run lint`: **0 errors, 34 warnings** (zero `eslint-disable` comments added)
  - `npm run build`: **PASS** (15/15 routes on Next.js `16.5.3`)
  - `npm audit`: **0 vulnerabilities** (backend production `--omit=dev`: **0 vulnerabilities**; 2 dev-only moderate via `nodemon` → `minimatch`)
- **72-profile × 7-day meal matrix test (504 days, real USDA rows & portion grams, no loosened limits):**
  ```bash
  cd backend && npm run test:matrix
  ```
  - `missing_slots`: **0** | `diet_violations`: **0** | `sodium_over_2300`: **0** | `sodium_over_1500`: **0** | `potassium_above_5000`: **0** | `cal_above_max`: **0** | `sat_fat_over_max`: **0**
  - `added_sugar_unknown`: **504/504** (USDA SR Legacy lacks nutrient #539 — always displayed as unknown/unverifiable)
  - Remaining real shortfalls surfaced to users via `daily_warnings` banners (not hidden): `cal_below_min` `476/504`, `potassium_below_3500` `241/504`, `fiber_below_min` `172/504`, `chol_over_150` `140/504`, `fat_over_max` `4/504`.
- **Playwright E2E (Chromium):**
  ```bash
  python3 tests/e2e_playwright.py
  ```
  Result: **12/12 journeys pass**, 0 HTTP 5xx (excl. 503).

See [`FEATURES.md`](FEATURES.md) for the complete route-by-route verification matrix.

---

## Known Limitations / Unfinished Items

- Live AI chat and AI-generated recipes require `GROQ_API_KEY` (not configured locally).
- ML ranking model trains on synthetic rule-derived data (`ml-service/training/train_model.py`); it does **not** learn real user preferences.
- `added_sugar_g` is unknown (`NULL`) for all 43 seeded USDA SR Legacy foods; the `<10% kcal` added-sugar target cannot be verified until a source with added-sugar data is added.
- Fixed category portion grams keep many generated days below high calorie targets (and below potassium/fiber targets or above the 150 mg cholesterol cap on several non-veg templates); these are surfaced as explicit `daily_warnings` instead of loosening limits.
- 22 permanent and 6 temporary conditions remain unsupported and hidden until sourced from published guidelines.
- Migrations have been applied to **local Supabase CLI only** — not yet applied to any cloud Supabase project.
- ESLint on `frontend/` reports `0` errors and `34` warnings (mostly unused imports/variables and font placement warnings).
- Previously leaked credentials identified in git history (`readme.md` / deleted `MEALITHIC_CODEBASE_FINAL.md` in commit `edd8eea`) must be rotated; history was not rewritten.
