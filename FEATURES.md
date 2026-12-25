# Mealithic — Phase 1 Audit (`FEATURES.md`)

**Branch:** `feat/audit-fix-redesign` (branched from `main` at `66477cc`)
**Audit date:** 2026-12-25
**Status legend:** `works` | `broken` | `fake` | `untested`

> **Testing constraint:** Runtime / browser testing is blocked because required `.env` files are not provided (`backend/src/config/supabase.js` and `frontend/src/lib/supabase.ts` throw at startup without Supabase credentials), there are no SQL migrations/seed files in the repo (`database/` contains only `schema.md`), `ml-service/requirements.txt` fails to install on Python 3.12, and `frontend` fails `next build` due to missing exports in `src/services/api.ts`. Static findings below are verified directly against source code, `tsc --noEmit`, `eslint`, `next build`, `npm audit`, and `pip install --dry-run`. Leaked credentials found in `readme.md` were **not** used.

---

## 1. Frontend Pages, Forms & Interactive Controls

| Route / File | Control / Feature | Status | Evidence / Recorded Error |
|---|---|---|---|
| `/` (`src/app/page.tsx`) | Navbar `Login` / `Get Started` links | `untested` | Blocked on Supabase env vars + `next build` failure |
| `/` (`src/app/page.tsx`) | Mobile menu toggle | `untested` | Blocked on runtime; closes when toggled, links work statically |
| `/` (`src/app/page.tsx`) | Hero `Get Started` button (L112) | `broken` | Links directly to `/onboarding`, bypassing `/signup` / `/login` |
| `/` (`src/app/page.tsx`) | Hero dashboard preview + "Platform v2.0 Live" badge (L96, L126–206) | `fake` | Hardcoded mock stats (`1,840 / 2,100`, `110g`, `Grilled Salmon Quinoa Bowl`) |
| `/` (`src/app/page.tsx`) | Bottom CTA `Get Started for Free` button (L505) | `broken` | `<button>` has no `onClick` and is not a `<Link>` — dead control |
| `/` (`src/app/page.tsx`) | Example Meal Plan cards (L448–490) | `fake` | Hardcoded static sample data; "30+ health conditions" claim unverified |
| `/login` (`src/app/login/page.tsx`) | Email/password login form | `untested` | Blocked on Supabase env vars; no loading/disabled state on submit button; swallows real Supabase error message with generic `"Invalid email or password"` |
| `/login` (`src/app/login/page.tsx`) | `Remember me` checkbox (L137) | `fake` | Local state only; never passed to `signIn()` or Supabase auth |
| `/login` (`src/app/login/page.tsx`) | `Forgot password?` link (L116) | `broken` | Links to `/forgot-password`, route does not exist (404) |
| `/signup` (`src/app/signup/page.tsx`) | Sign-up form (name, email, password) | `untested` | Blocked on Supabase env vars; no loading/disabled state on submit; checks `password.length < 8` only |
| `/onboarding` (`src/app/onboarding/page.tsx`) | Protected route guard | `broken` | Not wrapped in `AuthGuard`; unauthenticated users can step through all 7 steps until final submit fails |
| `/onboarding` (`src/app/onboarding/page.tsx`) | Steps 1–7 form + BMI preview | `broken` | No per-step required-field validation; uses Unsplash stock photos; **allergies** collected in Step 6 (L417–424) are **never sent** to the backend in `handleGenerate()` (L100–130) |
| `/onboarding` (`src/app/onboarding/page.tsx`) | Step 4 condition selector (24 conditions) | `broken` | Lists 24 conditions, but no SQL seed exists in repo and `conditionPromptBuilder.js` covers only 10 exact names (see Section 5) |
| `/onboarding` (`src/app/onboarding/page.tsx`) | Step 7 `Generate Plan` button | `broken` | Calls non-awaited backend constraint rebuilds before `/meals/generate` (race condition); claims "Gemini AI recipe generator" in note text while backend uses Groq |
| `/dashboard` (`src/app/dashboard/page.tsx`) | `AuthGuard` wrapper | `broken` | `UserContext` stores `{ user, profile, conditions, constraints }` directly at top level, so `profile.onboarding_done`, `profile.full_name`, `profile.email`, `profile.is_admin` are all `undefined`. Also `AuthGuard` renders `{children}` while redirecting unauthenticated users |
| `/dashboard` (`src/app/dashboard/page.tsx`) | `Generate` / `Regenerate Plan` button | `untested` | Blocked on Supabase env vars + `next build` failure |
| `/dashboard` (`src/app/dashboard/page.tsx`) | Today's macros & Transparency section | `fake` | Fallback builds mock explanation when `explanation` is null (`bmr: c.calories_target * 0.7`, hardcoded `1.2`, `45%` carbs, L381–398) instead of calling `GET /api/nutrition/explanation` |
| `/dashboard` (`src/app/dashboard/page.tsx`) | Today's meals list, `Log Meal`, `Recipe`, `Swap` buttons | `broken` | `Swap` navigates to `/meal-plan` instead of opening swap; `Log Meal` has no error toast on failure (empty `try/finally`, L411–416); `RecipeModal` triggers ESLint `react-hooks/immutability` error |
| `/dashboard` (`src/app/dashboard/page.tsx`) | `Show Debug Panel` button & `DebugPanel` (L599–608) | `broken` | Debug panel must be removed per task requirements; also `useDebugMealContext.ts` fails `tsc` (`TS2352`) |
| `/meal-plan` (`src/app/meal-plan/page.tsx`) | 7-day tabs, daily summary, `Generate`/`Regenerate` | `untested` | Blocked on Supabase env vars + `next build` failure |
| `/meal-plan` (`src/app/meal-plan/page.tsx`) | Meal cards `Recipe` & `Swap` dialogs | `broken` | `RecipeDialog` expects `recipe.name` and `recipe.health_explanation`, while backend returns `title` and `why_this_works`. `showLogButton={false}` hides logging on meal-plan page. Swap depends on broken `POST /api/swap/meal` & IDOR-vulnerable `POST /api/swap/confirm` |
| `/recipes` (`src/app/recipes/page.tsx`) | Load weekly meals & view recipe dialog | `broken` | **Double-unwrap bug** (L57, L107): `const { data: weekly } = await getWeeklyPlan()` and `const { data: recipe } = await generateRecipe(...)`, even though `api.ts handle()` already strips `json.data`. Fails `tsc` (`TS2339` on `ingredients`/`steps`) |
| `/insights` (`src/app/insights/page.tsx`) | Calorie trend, macro bar/pie, weekly goal ring | `broken` | Day labels mismatch backend (`['Sun',..,'Sat']` vs `['Mon',..,'Sun']`); macro % computed by grams instead of calories (4/4/9 kcal/g); imports `getLoggedMeals` but never calls it (shows planned meals, not logged intake) |
| `/chatbot` (`src/app/chatbot/page.tsx`) | Chat form, quick prompts, markdown rendering | `broken` | Never passes conversation `history` to `askChatbot(question)` (single-turn only); backend reads wrong key `constraints.target_calories` instead of `calories_target` |
| `/temporary-conditions` (`src/app/temporary-conditions/page.tsx`) | List, preview, activate, deactivate temp conditions | `broken` | **`next build` & `tsc` FAIL**: imports missing `getActiveTemporaryConditions` and `deactivateTemporaryCondition` from `@/services/api`; calls `activateTemporaryCondition(conditionId, 7)` (expects 1 arg); expects `.data` wrapper on raw-array responses |
| `/conditions` (`src/app/conditions/page.tsx`) | Condition Application Debugger page | `broken` | Debug-only page with no `AuthGuard`, calls `/api/user/debug/meal-context` (to be removed per requirements) |
| `/settings` (`src/app/settings/page.tsx`) | Personal Profile / Preferences / Conditions forms | `broken` | Reads flat `profile.full_name` etc. instead of nested `profile.profile.*`; `ConditionsSection` does `res.data` on `api.get('/onboarding/conditions/list')` (`tsc` `TS18046`); no validation; swallows errors (no error text shown); never calls `refetchProfile()`; does not display recalculated BMI/BMR/targets |
| `/settings` (`src/app/settings/page.tsx`) | Account `Sign out` button | `untested` | Blocked on Supabase env vars; calls `supabase.auth.signOut()` and redirects to `/login` |
| `/admin` (`src/app/admin/page.tsx`) | Admin guard | `broken` | Relies on `AuthGuard requireAdmin`, where `profile.is_admin` is `undefined` due to `UserContext` nesting bug (backend `adminMiddleware` does check DB `is_admin`) |
| `/admin` (`src/app/admin/page.tsx`) | Foods CRUD, Condition Rules editor, Analytics | `broken` | **`next build` & `tsc` FAIL**: imports 7 missing exports from `@/services/api` (`adminGetFoods`, `adminAddFood`, `adminUpdateFood`, `adminDeleteFood`, `adminGetConditionRules`, `adminUpdateConditionRule`, `adminGetStats`). Condition Rules UI uses non-existent `rule_id` and `rules_json` columns. `Meal Templates` tab (L147) has no view or loader |
| `/test` (`src/app/test/page.tsx`) | Test page (`<div>Hello</div>`) | `broken` | Leftover test page — must be removed |
| Shared `Sidebar.tsx` | Navigation & user card | `broken` | Hidden on mobile (`hidden md:flex`) with no mobile nav/drawer; no logout button; no `/admin` link; uses external `api.dicebear.com` avatar; reads undefined `profile.full_name`/`profile.email` |

---

## 2. Backend API Routes

| Method & Path | File | Auth / Role / Rate Limit | Status | Issues Found |
|---|---|---|---|---|
| `GET /health` | `app.js` | Public, no `/api` limiter | `untested` | Blocked on Supabase startup throw in `config/supabase.js` |
| `GET /api/auth/me` | `authRoutes.js` | `protect` | `untested` | Blocked on Supabase env vars |
| `POST /api/onboarding/profile` | `onboardingRoutes.js` | `protect` | `broken` | Writes columns absent from `schema.md` (`recipe_detail`, `chatbot_style`, `meal_reminders`, `water_reminders`, `weekly_report`); no validation on age/height/weight/gender/activity/goal/calorie_target; `recalculateAfterSettingsChange()` not awaited; no BMR/calorie floor |
| `POST /api/onboarding/preferences` | `onboardingRoutes.js` | `protect` | `broken` | Writes `cuisine` as array (`schema.md`: `text`); `recalculateAfterSettingsChange()` not awaited; ignores `allergies` |
| `POST /api/onboarding/conditions` | `onboardingRoutes.js` | `protect` | `broken` | Deletes existing conditions before validating/looking up new ones; `recalculateAfterSettingsChange()` not awaited; no validation on severity enum |
| `POST /api/onboarding/complete` | `onboardingRoutes.js` | `protect` | `untested` | Blocked on Supabase env vars |
| `GET /api/onboarding/conditions/list` | `onboardingRoutes.js` | `protect` | `untested` | Blocked on Supabase env vars |
| `GET /api/onboarding/profile` | `onboardingRoutes.js` | `protect` | `untested` | Blocked on Supabase env vars |
| `GET /api/user/profile` | `userRoutes.js` | `protect` | `broken` | Swallows `buildConstraints` failure with hardcoded defaults (L56–64); frontend `UserContext` doesn't unwrap `{ user, profile, conditions, constraints }`. Note: frontend `api.ts` also calls `PUT /api/user/profile` which does **not** exist |
| `GET /api/user/debug/meal-context` | `userRoutes.js` | `protect` | `broken` | Debug route to remove; also queries non-existent `meal_templates.id` (PK is `template_id`) |
| `POST /api/meals/generate` | `mealRoutes.js` | `authenticateUser`, **NO `mealGenLimiter`** | `broken` | `mealGenLimiter` is defined in `rateLimiter.js` but never applied |
| `GET /api/meals/debug-context` | `mealRoutes.js` | `authenticateUser` | `broken` | Debug route to remove |
| `GET /api/meals/plan` | `mealRoutes.js` | `authenticateUser` | `untested` | Blocked on Supabase env vars |
| `GET /api/meals/weekly` | `mealRoutes.js` | `authenticateUser` | `untested` | Blocked on Supabase env vars |
| `POST /api/meals/log` | `mealRoutes.js` | `authenticateUser` | `broken` | No duplicate-log guard despite `schema.md` note; no `meal_id` type validation |
| `GET /api/meals/logged` | `mealRoutes.js` | `authenticateUser` | `broken` | Uses server-local `setHours(0,0,0,0)` instead of UTC/user timezone |
| `GET /api/meals/insights/:mealId` | `mealRoutes.js` | `authenticateUser` | `untested` | Blocked on Supabase env vars |
| `POST /api/swap/meal` | `swapRoutes.js` | `protect` | `broken` | Queries `user_preferences.select('diet_style, cuisine')` — **wrong column names** (`schema.md`: `diet_preference`, `cuisine_preferences`; `diet_style`/`cuisine` are on `user_profiles`); ignores sugar/fiber/GI/allergens |
| `POST /api/swap/confirm` | `swapRoutes.js` | `protect` | `broken` | **IDOR vulnerability**: updates `meal_plan_items` by `item_id` without verifying ownership (`meal_plans.user_id === req.user.id`); does not verify replacement meal fits user's diet/conditions |
| `POST /api/recipes/generate` | `recipeRoutes.js` | `protect`, `aiLimiter` (currently 100/min!) | `broken` | Calls `recipeService.js` which queries non-existent table `profiles` (L35) and upserts non-existent columns `title`, `description`, `prep_time`, `difficulty`, `tips` into `meal_recipes` (L55–66) |
| `GET /api/recipes/:mealId` | `recipeRoutes.js` | `protect`, **NO `aiLimiter`** | `broken` | Triggers AI generation on GET with no AI rate limit; hits same `recipeService.js` schema bugs |
| `POST /api/chatbot/ask` | `chatbotRoutes.js` | `protect`, `aiLimiter` (currently 100/min!) | `broken` | `aiChatService.js` reads `constraints.target_calories` instead of `calories_target`, uses `.single()` (throws if missing), omits active temporary conditions from prompt |
| `POST /api/ml/predict` | `mlRoutes.js` | `protect` | `untested` | Falls back to `{ preference_score: 0.5, source: 'fallback' }`; ML service cannot install on Python 3.12 |
| `GET /api/ml/health` | `mlRoutes.js` | Public | `untested` | Blocked on backend startup |
| `GET /api/nutrition/explanation` | `nutritionRoutes.js` | `protect` | `broken` | Uses 25% weight-loss deficit while `ruleEngineService.js` uses 15%; `activityMultipliers` has `'very active'` instead of `'very_active'`/`'extra_active'`; hardcoded `30/40/30` macros; no safe minimum calorie floor; temp conditions query missing `.eq('is_active', true)` |
| `POST /api/temporary/activate` | `temporaryRoutes.js` | `protect` | `broken` | Does not verify `condition_id` is a temporary condition; no bounds on `duration_days`; does not recalculate constraints on activation |
| `GET /api/temporary/active` | `temporaryRoutes.js` | `protect` | `untested` | Blocked on Supabase env vars |
| `DELETE /api/temporary/deactivate/:id` | `temporaryRoutes.js` | `protect` | `broken` | Does not return 404 when row missing/not owned; does not recalculate constraints on deactivation |
| `GET /api/temporary/list` | `temporaryRoutes.js` | `protect` | `untested` | Blocked on Supabase env vars |
| `GET /api/temporary/test-ai` | `temporaryRoutes.js` | **NO AUTH** | `broken` | Unauthenticated AI endpoint — must be deleted or protected per requirements |
| `GET /api/admin/foods` | `adminRoutes.js` | `protect`, `isAdmin` | `untested` | Blocked on Supabase env vars |
| `POST /api/admin/foods` | `adminRoutes.js` | `protect`, `isAdmin` | `broken` | Raw `req.body` mass assignment, no field validation |
| `PUT /api/admin/foods/:id` | `adminRoutes.js` | `protect`, `isAdmin` | `broken` | Raw `req.body` mass assignment, no field validation |
| `DELETE /api/admin/foods/:id` | `adminRoutes.js` | `protect`, `isAdmin` | `untested` | Blocked on Supabase env vars |
| `GET /api/admin/condition-rules` | `adminRoutes.js` | `protect`, `isAdmin` | `broken` | Queries `.select('*, conditions(name, category)')`, but `schema.md` states `condition_rules.condition_id` is a text slug with **no FK** to `conditions` |
| `PUT /api/admin/condition-rule/:id` | `adminRoutes.js` | `protect`, `isAdmin` | `broken` | Updates non-existent column `rules_json` matching non-existent column `rule_id` (actual PK is `id`, fields are `macronutrient_targets`, `micronutrient_constraints`, `glycemic_controls`, `boolean_flags`, `hard_constraints`, etc.) |
| `GET /api/admin/meal-templates` | `adminRoutes.js` | `protect`, `isAdmin` | `untested` | Blocked on Supabase env vars |
| `POST /api/admin/meal-templates` | `adminRoutes.js` | `protect`, `isAdmin` | `broken` | Raw `req.body` mass assignment, no validation |
| `GET /api/admin/stats` | `adminRoutes.js` | `protect`, `isAdmin` | `untested` | Blocked on Supabase env vars |

---

## 3. Security, Rate Limiting & Scripts

- **Leaked secrets (DO NOT print or commit values; rotate all):**
  1. `readme.md:489` (HEAD & `edd8eea`) — password-like HTML comment (24 chars)
  2. `readme.md:491` (HEAD & `edd8eea`) — Supabase project URL
  3. `readme.md:493` (HEAD & `edd8eea`) — Supabase `anon` JWT
  4. `readme.md:495` (HEAD & `edd8eea`) — Supabase `service_role` JWT (**critical: bypasses RLS**)
  5. `MEALITHIC_CODEBASE_FINAL.md` (commit `edd8eea`, deleted in `66477cc` — still in git history): `frontend/.env.local` dump (L152–153), `backend/.env` dump (L7403–7409) including `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and a **53-character `GEMINI_API_KEY`**, plus the same password comment (L36803).
- **Rate limiter (`backend/src/middleware/rateLimiter.js`):**
  - `aiLimiter` comment says 10/min, actual `max` is **100**/min.
  - `mealGenLimiter` is defined but **never applied** to `POST /api/meals/generate`.
- **Diagnostic scripts to remove (`backend/scripts/`):**
  - `diagnose-generation-data.js`, `test-groq.js`, `validate-data.js`, `verify-meal-persistence.js`
- **Unused/duplicate backend services (20 of 36 in `backend/src/services/`):** `asyncProcessor.js`, `cacheService.js`, `conditionPrioritizationService.js`, `diversityEngine.js`, `fallbackSystem.js`, `generationReportService.js`, `mealConstraintAllocator.js`, `mealDiversityManager.js`, `mealInsightService.js`, `mealScoringService.js`, `mealValidator.js`, `nutritionCalculator.js`, `nutritionDataService.js`, `portionAdjuster.js`, `portionEngine.js`, `safeFallbackSystem.js`, `safeServiceWrapper.js`, `smartCorrection.js`, `temporaryConditionHandler.js` (also `mealEngine.js` duplicates composition logic).

---

## 4. Build, Lint, Type Check & Audit Baseline

| Check | Result |
|---|---|
| `backend`: `npm ci --ignore-scripts` | PASS (124 packages) |
| `backend`: `node --check src/**/*.js` | PASS |
| `backend`: `npm audit` | **11 vulnerabilities**: 1 critical (`proxy-addr`), 6 high (`axios`, `body-parser`, `brace-expansion`, `follow-redirects`, `form-data`, `ws`), 4 moderate |
| `frontend`: `npm ci --ignore-scripts` | PASS (838 packages) |
| `frontend`: `npx tsc --noEmit` | **FAIL** (19 errors across 5 files) |
| `frontend`: `npm run lint` | **FAIL** (150 problems: 86 errors, 64 warnings) |
| `frontend`: `npm run build` | **FAIL** (missing exports in `admin/page.tsx` and `temporary-conditions/page.tsx`) |
| `frontend`: `npm audit` | **38 vulnerabilities**: 3 critical (`cross-spawn`, `next`, `proxy-addr`), 19 high (`@modelcontextprotocol/sdk`, `axios`, `body-parser`, `brace-expansion`, `browserslist`, `es-toolkit`, `fast-uri`, `follow-redirects`, `form-data`, `hono`, `ip-address`, `js-yaml`, `nanoid`, `postcss`, `shadcn`, `sharp`, `source-map-js`, `ws`, `zod`), 15 moderate, 1 low |
| `ml-service`: `pip install --dry-run -r requirements.txt` | **FAIL** on Python 3.12 (`pandas==2.1.0` Cython build error; `numpy==1.24.0` / `scikit-learn==1.3.0` incompatible with 3.12) |

---

## 5. Condition Rule Coverage Audit (24 Permanent + 6 Temporary Claimed)

> **No SQL seed files exist in the repository.** Database `condition_rules` / `temporary_conditions` contents cannot be verified until a Postgres/Supabase connection is provided. Below is the exact coverage in repository code.

### Permanent Conditions (24 claimed in `readme.md` & `onboarding/page.tsx`)

| # | Condition | `conditionPromptBuilder.js` | `conditionValidator.js` | `mealRealismHelper.js` |
|---|---|---|---|---|
| 1 | Type 2 Diabetes | Exact match | Yes (`diabetes`/`type 2`) | **Key mismatch** (`diabetes`) |
| 2 | Prediabetes | Exact match | **None** | **None** |
| 3 | Metabolic Syndrome | **None** | **None** | **None** |
| 4 | Obesity | Exact match | **None** (`weight_loss` only) | Exact match |
| 5 | Hypertension | Exact match | Yes | Exact match |
| 6 | High Cholesterol | Exact match | Yes | Exact match |
| 7 | Heart Disease | Exact match | **None** | **None** |
| 8 | Stroke Risk | **None** | **None** | **None** |
| 9 | IBS | Exact match | Yes | **None** |
| 10 | GERD | **None** | **None** | **None** |
| 11 | Celiac Disease | Exact match | Yes (`celiac`/`gluten`) | **None** |
| 12 | Lactose Intolerance | **None** | Yes (`dairy`/`lactose`) | **None** |
| 13 | Chronic Kidney Disease | **Key mismatch** (`Kidney Disease`) | **None** | **Key mismatch** (`kidney_disease`) |
| 14 | Kidney Stones | **None** | **None** | **None** |
| 15 | Fatty Liver | **None** | **None** | **None** |
| 16 | High Uric Acid (Gout) | **Key mismatch** (`Gout`) | **None** | **None** |
| 17 | Hypothyroidism | Exact match | **None** | **None** |
| 18 | Hyperthyroidism | **None** | **None** | **None** |
| 19 | PCOS | Exact match | **None** | **None** |
| 20 | Hormonal Imbalance | **None** | **None** | **None** |
| 21 | Iron Deficiency | **None** | **None** | **None** |
| 22 | Vitamin D Deficiency | **None** | **None** | **None** |
| 23 | Vitamin B12 Deficiency | **None** | **None** | **None** |
| 24 | Calcium Deficiency | **None** | **None** | **None** |

**Summary:** 12 of 24 conditions have **no code rules** in `conditionPromptBuilder.js` (and 2 more have key mismatches); 17 of 24 have **no deterministic validator rules** in `conditionValidator.js`; 21 of 24 don't match keys in `mealRealismHelper.js`.

### Temporary Conditions (6 claimed)

`Diarrhea`, `Constipation`, `Fever Recovery`, `Cold / Flu`, `Food Poisoning`, `Dehydration` — rules exist in `backend/src/services/temporaryConditionHandler.js`, **but that module is never imported anywhere**. Runtime relies exclusively on DB rows in `temporary_conditions.rules_json` (no seed SQL in repo).

---

## 6. Mismatches in Environment & Documentation

- `backend/.env.example` lists `GEMINI_API_KEY`, but code uses `GROQ_API_KEY` (`groqService.js`). `OPENAI_API_KEY` is listed in `readme.md`, unused in code.
- `frontend/.env.example` does not exist; code requires `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and optionally `NEXT_PUBLIC_API_URL`.
- `readme.md` claims Prisma ORM and Neon PostgreSQL, OpenAI API, and `datasets/`/`scripts/`/`docs/` directories — actual stack is Supabase JS (Postgres + Auth), Groq API (OpenAI SDK compatible), Express 5, Next.js 16, FastAPI + scikit-learn.
- `run.md` says backend runs on port `5000`, while `app.js` and `backend/.env.example` default to `5001`.
