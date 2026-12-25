# Mealithic — Phase 2 Verification (`FEATURES.md`)

**Branch:** `feat/audit-fix-redesign` (branched from `main` at `66477cc`)
**Updated:** 2026-12-25 (post Phase 2 fixes)
**Status legend:** `works` | `blocked_external` (requires missing secret/service) | `hidden_unsupported` (intentionally disabled pending published guidelines) | `removed` (debug/test artifact deleted)

> **Environment verified against:** Local Supabase CLI (`supabase start`, PostgreSQL on `:54322`, API `:54321`), Express backend (`:5001`), Python 3.12 FastAPI ML service (`:8000`), and Next.js `16.5.3` production server (`:3000`). No cloud Supabase project was migrated. `GROQ_API_KEY` is not configured locally, so live LLM chat/recipe generation honestly returns `503` (or deterministic cached fallback recipes).

---

## 1. Frontend Pages & Controls

| Route / File | Feature | Status | How Verified |
|---|---|---|---|
| `/` (`src/app/page.tsx`) | Landing page, hero CTA → `/signup`, bottom CTA → `/signup`, removed v2.0 & "30+ conditions" claims | `works` | Playwright step 1 (desktop 1280px & mobile 360px, no horizontal overflow) |
| `/login` (`src/app/login/page.tsx`) | Email/password sign-in, loading state, real error message; dead `/forgot-password` & fake `rememberMe` removed | `works` | Playwright auth redirect + `next build` + `tsc --noEmit` |
| `/signup` (`src/app/signup/page.tsx`) | Sign-up form, loading state, password length validation | `works` | Playwright steps 3 & 12 (created 2 real test users in local Supabase Auth) |
| `/onboarding` (`src/app/onboarding/page.tsx`) | `AuthGuard skipOnboardingCheck`, 7-step form, validation, dynamic supported conditions, mandatory 6-item clinical safety screen, allergies, clinician block | `works` | Playwright steps 4 (clear → plan generated) & 12 (kidney disease → blocked with clinician notice) |
| `/dashboard` (`src/app/dashboard/page.tsx`) | `AuthGuard`, today's meals, real `constraints_used` & `profile.bmr` transparency, `daily_warnings` + `added_sugar_notice` alerts, `added_sugar` labeled unverifiable, `logError` surfacing, `DebugPanel` removed | `works` | Playwright steps 2 (redirect) & 4 (rendered after plan generation) |
| `/meal-plan` (`src/app/meal-plan/page.tsx`) | 7-day plan persistence across refresh, nutrition target notes banner (`daily_warnings` + `added_sugar_notice`), swap dialog, recipe dialog (`title`/`why_this_works`/`added_sugar: unknown`), `showLogButton={true}` | `works` | Playwright step 5 (full reload persistence) + backend API E2E swap/log tests |
| `/recipes` (`src/app/recipes/page.tsx`) | Double-unwrap bug fixed, shows `unknown` when `added_sugar` is `null` | `works` | Playwright step 8 + backend E2E `GET /api/recipes/:mealId` (`added_sugar === null`) |
| `/insights` (`src/app/insights/page.tsx`) | `Mon`–`Sun` order, macro % by calories (`4/4/9`), real `getLoggedMeals()` summary card | `works` | Playwright step 6 (`Nutrition Insights` & `Logged Today` visible) |
| `/chatbot` (`src/app/chatbot/page.tsx`) | Hidden from `Sidebar` unless `NEXT_PUBLIC_ENABLE_CHATBOT=true`; returns `503` without `GROQ_API_KEY` | `blocked_external` | Hidden in demo mode; page builds & renders; backend `POST /api/chatbot/ask` verified returning honest HTTP `503` without `GROQ_API_KEY` |
| `/temporary-conditions` (`src/app/temporary-conditions/page.tsx`) | Fixed API imports/unwrapping; honest empty state (all 6 legacy temp conditions lack verified guidelines) | `hidden_unsupported` | Playwright step 10 (`is_supported = true` filters out all unverified temp conditions) |
| `/settings` (`src/app/settings/page.tsx`) | Profile + recalculation (BMI/BMR/target/sex floor), Clinical Safety Screen editor, preferences, supported conditions picker, sign out | `works` | Playwright steps 7 (`BMI`, `Clinical Safety Screen`, `Floor: 1,200 kcal/day`) & 11 (Sign out → `/login`) |
| `/admin` (`src/app/admin/page.tsx`) | Admin-only guard (`requireAdmin`), foods CRUD, condition rules editor (real columns), meal templates tab, stats | `works` | Playwright step 9 (non-admin redirected to `/dashboard`) + backend RBAC tests (`403` non-admin, `200` admin) |
| `/conditions` | Legacy debug page | `removed` | Deleted per user approval |
| `/test` | Leftover test page | `removed` | Deleted |
| `DebugPanel.tsx` / `useDebugMealContext.ts` | Debug panel & hook | `removed` | Deleted |
| `Sidebar.tsx` | Mobile drawer, Sign out button, admin-only link, removed external DiceBear avatar & unsupported temp link | `works` | `tsc`, `next build`, Playwright step 11 |

---

## 2. Backend API Routes

| Method & Path | Auth / Role / Rate Limit | Status | How Verified |
|---|---|---|---|
| `GET /health` | Public | `works` | `curl http://127.0.0.1:5001/health` → `200 ok` |
| `GET /api/onboarding/conditions/list` | `protect` | `works` | `phase2.test.js`: `401` unauth; `200` returns only `['Hypertension', 'Type 2 Diabetes']` |
| `POST /api/onboarding/profile` | `protect` | `works` | `phase2.test.js`: enforces male `>= 1500` floor even on extreme low weight/sedentary input |
| `POST /api/onboarding/preferences` | `protect` | `works` | `phase2.test.js`: saves `diet_style`, `cuisine`, `meal_frequency`, `allergies` |
| `POST /api/onboarding/conditions` | `protect` | `works` | `phase2.test.js`: rejects unsupported `PCOS` (`400`); saves T2D + Hypertension (`200`) |
| `GET/POST /api/onboarding/safety-screen` | `protect` | `works` | `phase2.test.js` + Playwright steps 4 & 12 |
| `GET /api/user/profile` | `protect` | `works` | `phase2.test.js`: `401` unauth; cross-user isolation (`userB` sees only `userB`) |
| `POST /api/meals/generate` | `protect` + `mealGenLimiter` | `works` | `phase2.test.js`: `428` incomplete screen, `403 CLINICIAN_REQUIRED` flagged, `201` generates 21/21 compliant vegan meals in ~211–281ms |
| `GET /api/meals/weekly` | `protect` | `works` | `phase2.test.js`: `401` unauth, 21 items for `userA`, `diet_style === 'vegan'`, `total_added_sugar === null`, `userB` sees none |
| `POST /api/meals/log` | `protect` | `works` | `phase2.test.js`: `400` invalid id, `200/201` success, `409` duplicate same-day |
| `POST /api/swap/meal` | `protect` | `works` | `phase2.test.js`: `200` returns swap options array |
| `POST /api/swap/confirm` | `protect` + ownership check | `works` | `phase2.test.js`: **`403` IDOR blocked** when `userB` targets `userA` item; `200` for owner |
| `GET /api/recipes/:mealId` | `protect` + `aiLimiter` (10/min) | `works` | `phase2.test.js`: returns deterministic recipe with `added_sugar: null` when `GROQ_API_KEY` unset |
| `POST /api/chatbot/ask` | `protect` + `aiLimiter` (10/min) | `blocked_external` | `phase2.test.js`: returns honest `503` when `GROQ_API_KEY` unset |
| `GET /api/admin/stats`, `/foods`, `/condition-rules` | `protect` + `adminGuard` | `works` | `phase2.test.js`: `401` unauth, `403` non-admin, `200` admin (`total_foods >= 43`) |
| `DELETE /api/temporary/deactivate/:id` | `protect` + ownership | `works` | Ownership check returns `404` on missing/other-user row (static + route audit) |
| `GET /api/temporary/test-ai` | Deleted | `removed` | `phase2.test.js` → `404` |
| `GET /api/meals/debug-context` | Deleted | `removed` | `phase2.test.js` → `404` |
| `GET /api/user/debug/meal-context` | Deleted | `removed` | `phase2.test.js` → `404` |
| `POST /predict-meal-score` (ML `:8000`) | Internal | `works` | Live `curl`: `{"preference_score":0.794,"source":"model"}`; backend fallback returns `0.5` when unreachable (`phase2.test.js`) |

---

## 3. Database, Security & Dependency Audit

| Check | Result |
|---|---|
| `database/setup.sh` (Supabase CLI local migrations + seeds) | `2` supported conditions, `2` condition rules with verbatim `source_quote`, `97` USDA SR Legacy foods (`added_sugar_g = NULL`, full provenance), `170` idempotent meal templates matching exact `foods.name` rows |
| `prevent_admin_self_escalation()` trigger | Verified blocking `is_admin = true` on **both INSERT and UPDATE** for `authenticated` and `anon` (`phase2.test.js`) |
| RLS isolation | Verified `authenticated` user `u2` reads `0` rows of `u1`'s `user_profiles` (`phase2.test.js`) |
| Backend `npm audit --omit=dev` | **0 vulnerabilities** (down from 11 total / 1 critical / 6 high). Dev-only: 2 moderate (`nodemon` → `minimatch`) |
| Frontend `npm audit` | **0 vulnerabilities** (down from 38 / 3 critical / 19 high; upgraded `next` & `eslint-config-next` to `16.5.3`) |
| Frontend `tsc --noEmit`, `npm run lint`, & `next build` | PASS (`0` TS errors, **`0` ESLint errors** / `34` warnings with zero `eslint-disable` comments, 15/15 static routes compiled) |
| Backend unit + Postgres + API tests (`npm test`) | **10/10 PASS** (0 skipped, 0 failed) |
| 72-profile × 7-day meal matrix (`npm run test:matrix`) | **504 days run**: `0` missing slots, `0` diet violations, `0` Na > 1500 mg, `0` K+ > 5000 mg, `0` sat-fat over cap, `504/504` added sugar unknown; shortfalls surfaced via `daily_warnings` (`cal_below_min`: 476, `K<3500`: 241, `fiber_below_min`: 172, `chol>150`: 140, `fat_over_max`: 4) |
| Playwright E2E (`python3 tests/e2e_playwright.py`) | **12/12 journeys PASS** (0 HTTP 5xx excl. 503) |
| Diagnostic scripts (`backend/scripts/*`) | `removed` |
| 19 unused legacy services in `backend/src/services/` | `removed` (verified 0 code imports across 102 source files; 18 active services remain) |
