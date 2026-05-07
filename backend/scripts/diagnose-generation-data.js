'use strict';

require('dotenv').config();

const { supabase } = require('../src/config/supabase');

function groupBy(rows, key) {
  return rows.reduce((acc, row) => {
    const value = row[key] == null ? '<null>' : String(row[key]);
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

async function fetchAll(table, select) {
  const { data, error } = await supabase.from(table).select(select);
  if (error) throw new Error(`${table}: ${error.message}`);
  return data || [];
}

async function main() {
  const [templates, foods] = await Promise.all([
    fetchAll('meal_templates', 'template_id, meal_type, diet_style, cuisine, protein_source, carb_source, vegetable, extra, is_safe_fallback'),
    fetchAll('foods', 'food_id, name, category, diet_style, cuisine'),
  ]);

  console.log('[DataDiag] meal_templates total:', templates.length);
  console.log('[DataDiag] meal_templates by diet_style:', groupBy(templates, 'diet_style'));
  console.log('[DataDiag] meal_templates by meal_type:', groupBy(templates, 'meal_type'));
  console.log(
    '[DataDiag] veg templates by meal_type:',
    groupBy(templates.filter((t) => String(t.diet_style).toLowerCase() === 'veg'), 'meal_type')
  );

  console.log('[DataDiag] foods total:', foods.length);
  console.log('[DataDiag] foods by diet_style:', groupBy(foods, 'diet_style'));
  console.log('[DataDiag] foods by category:', groupBy(foods, 'category'));
  console.log(
    '[DataDiag] veg-compatible foods by category:',
    groupBy(
      foods.filter((f) => String(f.diet_style).toLowerCase() !== 'non-veg'),
      'category'
    )
  );

  const vegBreakfast = templates.find(
    (t) => String(t.diet_style).toLowerCase() === 'veg' && t.meal_type === 'breakfast'
  );
  console.log('[DataDiag] sample veg breakfast template:', vegBreakfast || null);
}

main().catch((err) => {
  console.error('[DataDiag] failed:', err.message);
  process.exitCode = 1;
});
