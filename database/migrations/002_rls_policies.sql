-- 002_rls_policies.sql
-- Row-Level Security (RLS) policies for every Mealithic public table.
-- Principle of least privilege:
--   - Catalog tables: authenticated read; admin-only write.
--   - User-owned tables: strictly scoped to auth.uid().
--   - Server/internal tables (meal_cache, error_logs, api_usage_log): no client writes; admin read where appropriate.
--   - No Supabase Storage buckets are required (codebase performs zero Storage API calls).

BEGIN;

-- Helper function: is current authenticated user an admin?
-- SECURITY DEFINER prevents recursive RLS evaluation on user_profiles.
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.user_profiles WHERE id = auth.uid()),
    false
  );
$$;

-- Enable RLS on ALL tables
ALTER TABLE public.user_profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_safety_screen         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conditions                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_conditions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temporary_conditions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_temporary_conditions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.condition_rules            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_nutrition_constraints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foods                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meals                      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_templates             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_recipes               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plan_items            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_insights              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_history               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_meal_logs             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_meal_feedback         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_generation_logs       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_cache                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_usage_log              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.error_logs                 ENABLE ROW LEVEL SECURITY;

-- ── user_profiles ───────────────────────────────────────────────────────────
CREATE POLICY user_profiles_select_own ON public.user_profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin_user());
CREATE POLICY user_profiles_insert_own ON public.user_profiles
  FOR INSERT WITH CHECK (id = auth.uid() AND is_admin = false);
CREATE POLICY user_profiles_update_own ON public.user_profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- ── user_safety_screen ──────────────────────────────────────────────────────
CREATE POLICY user_safety_screen_own ON public.user_safety_screen
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── conditions (supported only for non-admins; full view/write for admins) ─
CREATE POLICY conditions_select_supported ON public.conditions
  FOR SELECT USING (is_supported = true OR public.is_admin_user());
CREATE POLICY conditions_admin_write ON public.conditions
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- ── condition_rules ─────────────────────────────────────────────────────────
CREATE POLICY condition_rules_select_verified ON public.condition_rules
  FOR SELECT USING (is_verified = true OR public.is_admin_user());
CREATE POLICY condition_rules_admin_write ON public.condition_rules
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- ── temporary_conditions (read only for supported conditions, admin write) ──
CREATE POLICY temp_conditions_select_supported ON public.temporary_conditions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conditions c
      WHERE c.condition_id = temporary_conditions.condition_id
        AND c.is_supported = true
    )
    OR public.is_admin_user()
  );
CREATE POLICY temp_conditions_admin_write ON public.temporary_conditions
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- ── foods / meal_templates (catalog: authenticated read, admin write) ───────
CREATE POLICY foods_select_auth ON public.foods
  FOR SELECT TO authenticated USING (true);
CREATE POLICY foods_admin_write ON public.foods
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE POLICY meal_templates_select_auth ON public.meal_templates
  FOR SELECT TO authenticated USING (true);
CREATE POLICY meal_templates_admin_write ON public.meal_templates
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- ── meals / meal_recipes (read for authenticated; write via service/admin) ──
CREATE POLICY meals_select_auth ON public.meals
  FOR SELECT TO authenticated USING (true);
CREATE POLICY meals_admin_write ON public.meals
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE POLICY meal_recipes_select_auth ON public.meal_recipes
  FOR SELECT TO authenticated USING (true);
CREATE POLICY meal_recipes_admin_write ON public.meal_recipes
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- ── User-owned tables (strict auth.uid() isolation) ─────────────────────────
CREATE POLICY user_conditions_own ON public.user_conditions
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY user_temp_conditions_own ON public.user_temporary_conditions
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY user_constraints_own ON public.user_nutrition_constraints
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY user_preferences_own ON public.user_preferences
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY meal_plans_own ON public.meal_plans
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY meal_plan_items_own ON public.meal_plan_items
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.meal_plans mp
      WHERE mp.plan_id = meal_plan_items.plan_id
        AND mp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.meal_plans mp
      WHERE mp.plan_id = meal_plan_items.plan_id
        AND mp.user_id = auth.uid()
    )
  );

CREATE POLICY meal_insights_own ON public.meal_insights
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY meal_history_own ON public.meal_history
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY user_meal_logs_own ON public.user_meal_logs
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY user_meal_feedback_own ON public.user_meal_feedback
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY meal_generation_logs_select_own ON public.meal_generation_logs
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin_user());

-- ── Admin / service-only operational tables ─────────────────────────────────
CREATE POLICY meal_cache_admin_only ON public.meal_cache
  FOR ALL USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

CREATE POLICY api_usage_log_admin_read ON public.api_usage_log
  FOR SELECT USING (public.is_admin_user());

CREATE POLICY error_logs_admin_read ON public.error_logs
  FOR SELECT USING (public.is_admin_user());

COMMIT;
