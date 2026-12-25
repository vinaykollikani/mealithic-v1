-- 20261225000003_meal_plan_portions.sql
-- Persist exact scaled per-food gram portions on meal_plan_items (without breaking
-- meals.content_hash deduplication across users with different calorie targets)
-- and explicit plan_status / unmet_days on meal_plans so invalid days are never
-- shown as normal plans.

BEGIN;

ALTER TABLE public.meal_plan_items
  ADD COLUMN IF NOT EXISTS food_portions jsonb,
  ADD COLUMN IF NOT EXISTS portion_scale double precision NOT NULL DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS is_extra_slot boolean NOT NULL DEFAULT false;

ALTER TABLE public.meal_plans
  ADD COLUMN IF NOT EXISTS plan_status text NOT NULL DEFAULT 'valid'
    CHECK (plan_status IN ('valid', 'needs_attention')),
  ADD COLUMN IF NOT EXISTS unmet_days jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMIT;
