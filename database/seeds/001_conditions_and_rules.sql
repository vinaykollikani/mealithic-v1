-- 001_conditions_and_rules.sql
-- Seeds ONLY conditions whose numeric dietary limits trace directly to current
-- published clinical nutrition guidelines, with verbatim source passages.
-- All other conditions from the legacy README/UI remain unsupported and hidden.
--
-- Primary Sources (verified 2026-12-25):
--   1. ADA Standards of Care in Diabetes—2026, Section 5: Facilitating Positive
--      Health Behaviors and Well-being to Improve Health Outcomes.
--      Diabetes Care 2026;49(Suppl. 1):S89–S131 | doi:10.2337/dc26-S005
--      https://pmc.ncbi.nlm.nih.gov/articles/PMC12690188/
--   2. 2025 AHA/ACC/Multi-specialty High Blood Pressure Guideline (Table 2 summary):
--      https://pmc.ncbi.nlm.nih.gov/articles/PMC12617343/
--   3. NHLBI DASH Eating Plan (2,100 kcal reference nutrients):
--      https://www.nhlbi.nih.gov/files/docs/public/heart/new_dash.pdf
--   4. WHO Healthy Diet Fact Sheet (updated Jan 26, 2026):
--      https://www.who.int/news-room/fact-sheets/detail/healthy-diet
--   5. Dietary Guidelines for Americans, 2025–2030 (replaces 2020–2025):
--      https://www.realfood.gov/documents/DGA.pdf
--      (Clinical review: https://pmc.ncbi.nlm.nih.gov/articles/PMC13171249/)

BEGIN;

INSERT INTO public.conditions (name, category, condition_type, description, is_supported)
VALUES
  (
    'Type 2 Diabetes',
    'Metabolic Disorders',
    'chronic',
    'ADA Standards of Care 2026 targets: at least 14 g fiber per 1,000 kcal, sodium < 2,300 mg/day, protein 0.8–1.5 g/kg/day (not below 0.8 g/kg), and added/free sugars < 10% kcal (WHO). Carbohydrate % is individualized (no universal ADA cap).',
    true
  ),
  (
    'Hypertension',
    'Cardiovascular',
    'chronic',
    '2025 AHA/ACC and DASH eating plan targets: sodium < 2,300 mg/day (ideal < 1,500 mg/day), dietary potassium 3,500–5,000 mg/day (in absence of CKD or potassium-affecting medications), total fat <= 27% kcal, saturated fat <= 6% kcal, cholesterol <= 150 mg/day, and fiber >= 30 g/day.',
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
  source_quote,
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
      'protein_g_per_kg', jsonb_build_object('min', 0.8, 'max', 1.5),
      'added_sugar_percent_of_calories', jsonb_build_object('max', 10)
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
    ARRAY['fiber_g', 'added_sugar_g', 'sodium_mg', 'carbs_g'],
    'ADA Standards of Care in Diabetes—2026, Section 5 (doi:10.2337/dc26-S005); WHO Healthy Diet Fact Sheet (Jan 2026)',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690188/',
    'ADA 2026: "fiber sources of carbohydrate (at least 14 g fiber per 1,000 kcal)." | "As for the general population, people with diabetes are advised to limit their sodium consumption to <2,300 mg/day." | "typically 0.8–1.5 g/kg body weight/day or 15–20% of total calories" and "Reducing the amount of protein below the recommended daily allowance of 0.8 g/kg is not recommended." | "Studies examining the optimal amount of carbohydrate intake for people with diabetes are inconclusive." | WHO Jan 2026: "The consumption of free sugars should be limited to less than 10% of total daily energy intake."',
    'No universal carbohydrate % cap is set per ADA 2026. Added sugar is stored separately in foods.added_sugar_g; total sugar_g is NEVER used as added sugar. If added_sugar_g is NULL, report as unknown.'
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
      'sodium_mg', jsonb_build_object('max', 2300, 'ideal_max', 1500),
      'potassium_mg', jsonb_build_object('min', 3500, 'max', 5000),
      'cholesterol_mg', jsonb_build_object('max', 150)
    ),
    NULL,
    jsonb_build_object(
      'low_sodium', true
    ),
    ARRAY['low_sodium'],
    ARRAY['sodium_mg', 'potassium_mg', 'saturated_fat_g', 'fiber_g'],
    '2025 AHA/ACC High Blood Pressure Guideline (PMC12617343); NHLBI DASH Eating Plan (new_dash.pdf)',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC12617343/',
    '2025 AHA/ACC Table 2: "Optimal goal is <2300 mg/day, but aim for an ideal limit of <1,500 mg/day." | "Aim for 3500–5000 mg/day, ideally by consumption of a diet rich in potassium" | "In the absence of chronic kidney disease, moderate potassium supplementation (not potassium reduction) is recommended to lower BP among adults with Elevated BP, Stage 1 or Stage 2 hypertension (COR 1/ LOR A)." | NHLBI DASH (2,100 kcal): "Total fat 27% of calories", "Saturated fat 6% of calories", "Cholesterol 150 mg", "Fiber 30 g."',
    'No severity split is applied to sodium: limit is < 2,300 mg/day with < 1,500 mg/day as the ideal goal for all adults with hypertension. Potassium target 3,500–5,000 mg/day is blocked for users with kidney disease or potassium-affecting medications via user_safety_screen.'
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
  source_quote                = EXCLUDED.source_quote,
  guideline_notes             = EXCLUDED.guideline_notes;

COMMIT;
