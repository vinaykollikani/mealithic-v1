-- 001_conditions_and_rules.sql
-- Seeds ONLY conditions whose numeric dietary limits trace directly to published
-- clinical nutrition guidelines. All other conditions claimed in legacy README/UI
-- are intentionally NOT marked supported and remain hidden until sourced.
--
-- Sources verified 2026-12-25:
--   1. Type 2 Diabetes:
--      - Fiber >= 14 g / 1,000 kcal; Sodium < 2,300 mg/day:
--        American Diabetes Association (ADA) Standards of Care / DGA 2020-2025
--        (NCBI Endotext NBK279012: https://www.ncbi.nlm.nih.gov/books/NBK279012/)
--      - Free/added sugars < 10% energy (note: foods.sugar_g is total sugar; used as
--        conservative proxy until added-sugar data is sourced):
--        WHO Healthy Diet Fact Sheet (https://www.who.int/news-room/fact-sheets/detail/healthy-diet)
--      - Note: ADA states there is no single ideal % of calories from carbohydrate for
--        all adults with T2D; therefore NO hard carb % cap is fabricated here.
--   2. Hypertension:
--      - Standard DASH sodium <= 2,300 mg/day (mild); lower-sodium DASH / AHA ideal
--        <= 1,500 mg/day (moderate/severe — enforced by ruleEngineService by severity)
--      - Total fat <= 27% kcal; Saturated fat <= 6% kcal; Potassium target >= 4,700 mg/day;
--        Fiber >= 30 g/day; Cholesterol <= 150 mg/day; Protein ~18% kcal:
--        NHLBI DASH Eating Plan (https://www.nhlbi.nih.gov/files/docs/public/heart/new_dash.pdf
--        and https://www.nhlbi.nih.gov/health/dash-eating-plan)
--        AHA Shaking the Salt Habit (https://www.heart.org/en/health-topics/high-blood-pressure/changes-you-can-make-to-manage-high-blood-pressure/shaking-the-salt-habit-to-lower-high-blood-pressure)

BEGIN;

INSERT INTO public.conditions (name, category, condition_type, description, is_supported)
VALUES
  (
    'Type 2 Diabetes',
    'Metabolic Disorders',
    'chronic',
    'Guideline-based nutrition targets emphasizing dietary fiber (>= 14 g per 1,000 kcal), limited free sugars (< 10% kcal), and sodium (< 2,300 mg/day). Carbohydrate targets are individualized per ADA guidance.',
    true
  ),
  (
    'Hypertension',
    'Cardiovascular',
    'chronic',
    'DASH / AHA eating plan targets limiting sodium (<= 2,300 mg/day standard; <= 1,500 mg/day lower-sodium target for greater BP reduction), total fat (<= 27% kcal), saturated fat (<= 6% kcal), and cholesterol (<= 150 mg/day), with >= 30 g/day fiber and 4,700 mg/day potassium.',
    true
  )
ON CONFLICT (name) DO UPDATE SET
  category       = EXCLUDED.category,
  condition_type = EXCLUDED.condition_type,
  description    = EXCLUDED.description,
  is_supported   = EXCLUDED.is_supported;

INSERT INTO public.condition_rules (
  condition_id,
  condition_pk,
  condition_name,
  category,
  confidence_level,
  is_permanent,
  is_verified,
  priority_level,
  macronutrient_targets,
  micronutrient_constraints,
  glycemic_controls,
  boolean_flags,
  hard_constraints,
  priority_tracking_nutrients,
  source_name,
  source_url,
  guideline_notes
)
VALUES
  (
    'type_2_diabetes',
    (SELECT condition_id FROM public.conditions WHERE name = 'Type 2 Diabetes'),
    'Type 2 Diabetes',
    'Metabolic Disorders',
    'guideline',
    true,
    true,
    2,
    jsonb_build_object(
      'fiber_g_per_1000_kcal', jsonb_build_object('min', 14),
      'sugar_percent_of_calories', jsonb_build_object('max', 10)
    ),
    jsonb_build_object(
      'sodium_mg', jsonb_build_object('max', 2300)
    ),
    jsonb_build_object(
      'prefer_minimally_processed_carbs', true,
      'avoid_sugar_sweetened_beverages', true
    ),
    jsonb_build_object(
      'avoid_ssb', true
    ),
    ARRAY['avoid_sugar_sweetened_beverages'],
    ARRAY['fiber_g', 'sugar_g', 'sodium_mg', 'carbs_g'],
    'ADA Standards of Care / DGA 2020-2025 (NCBI NBK279012); WHO Healthy Diet Fact Sheet',
    'https://www.ncbi.nlm.nih.gov/books/NBK279012/',
    'ADA does not prescribe a single universal carbohydrate % for all adults with Type 2 Diabetes. Free sugar < 10% kcal is from WHO; foods.sugar_g stores total sugar as a conservative proxy.'
  ),
  (
    'hypertension',
    (SELECT condition_id FROM public.conditions WHERE name = 'Hypertension'),
    'Hypertension',
    'Cardiovascular',
    'guideline',
    true,
    true,
    3,
    jsonb_build_object(
      'fat_percent_of_calories', jsonb_build_object('max', 27),
      'saturated_fat_percent_of_calories', jsonb_build_object('max', 6),
      'fiber_g_per_day', jsonb_build_object('min', 30)
    ),
    jsonb_build_object(
      'sodium_mg', jsonb_build_object('max', 2300, 'max_ideal', 1500),
      'potassium_mg', jsonb_build_object('min', 4700),
      'cholesterol_mg', jsonb_build_object('max', 150)
    ),
    NULL,
    jsonb_build_object(
      'low_sodium', true
    ),
    ARRAY['low_sodium'],
    ARRAY['sodium_mg', 'potassium_mg', 'saturated_fat_g', 'fiber_g'],
    'NHLBI DASH Eating Plan; AHA Shaking the Salt Habit',
    'https://www.nhlbi.nih.gov/files/docs/public/heart/new_dash.pdf',
    'Standard DASH sodium cap is 2,300 mg/day (used for mild severity). Lower-sodium DASH / AHA ideal limit is 1,500 mg/day (used for moderate and severe). Potassium 4,700 mg/day is the DASH 2,100 kcal target (track only — do not force-fail if missing on a food).'
  )
ON CONFLICT (condition_id) DO UPDATE SET
  condition_pk                = EXCLUDED.condition_pk,
  condition_name              = EXCLUDED.condition_name,
  category                    = EXCLUDED.category,
  confidence_level            = EXCLUDED.confidence_level,
  is_permanent                = EXCLUDED.is_permanent,
  is_verified                 = EXCLUDED.is_verified,
  priority_level              = EXCLUDED.priority_level,
  macronutrient_targets       = EXCLUDED.macronutrient_targets,
  micronutrient_constraints   = EXCLUDED.micronutrient_constraints,
  glycemic_controls           = EXCLUDED.glycemic_controls,
  boolean_flags               = EXCLUDED.boolean_flags,
  hard_constraints            = EXCLUDED.hard_constraints,
  priority_tracking_nutrients = EXCLUDED.priority_tracking_nutrients,
  source_name                 = EXCLUDED.source_name,
  source_url                  = EXCLUDED.source_url,
  guideline_notes             = EXCLUDED.guideline_notes;

COMMIT;
