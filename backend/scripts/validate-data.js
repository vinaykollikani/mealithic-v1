// VALIDATION: Check if foods table has data
// Run this in Node.js terminal to verify the fix can work

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function validateData() {
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║  MEALITHIC DATABASE VALIDATION REPORT                   ║');
  console.log('╚════════════════════════════════════════════════════════╝\n');

  try {
    // 1. Check meal_templates count
    console.log('📋 Checking meal_templates table...');
    const { count: templateCount, error: templateErr } = await supabase
      .from('meal_templates')
      .select('*', { count: 'exact', head: true });

    if (templateErr) {
      console.log('  ❌ Error querying meal_templates:', templateErr.message);
    } else {
      console.log(`  ✓ meal_templates rows: ${templateCount}`);
      if (templateCount === 0) {
        console.log('    ⚠️  EMPTY - Fix will bypass and use foods directly');
      } else {
        console.log('    ✓ Templates will be used for generation');
      }
    }

    // 2. Check foods table count and samples
    console.log('\n🍽️  Checking foods table...');
    const { data: foods, count: foodCount, error: foodErr } = await supabase
      .from('foods')
      .select('*', { count: 'exact' })
      .limit(10);

    if (foodErr) {
      console.log('  ❌ Error querying foods:', foodErr.message);
    } else {
      console.log(`  ✓ Total foods: ${foodCount}`);
      if (foodCount === 0) {
        console.log('    ❌ CRITICAL: No foods in database - Fix will fail!');
        console.log('    📌 Need to seed foods table first');
      } else {
        console.log(`    ✓ Showing first 3 foods:`);
        for (let i = 0; i < Math.min(3, foods.length); i++) {
          const f = foods[i];
          console.log(`    - ${f.name} (${f.category}, ${f.diet_style})`);
        }

        // Check category distribution
        const categories = {};
        for (const food of foods.slice(0, 50)) {
          categories[food.category] = (categories[food.category] || 0) + 1;
        }
        console.log(`    ✓ Category distribution: ${JSON.stringify(categories)}`);

        if (!categories['protein'] || categories['protein'] < 2) {
          console.log('    ⚠️  Warning: Very few protein foods (<2)');
        }
        if (!categories['staple'] && !categories['carb']) {
          console.log('    ⚠️  Warning: No staple/carb foods');
        }
        if (!categories['vegetable'] || categories['vegetable'] < 2) {
          console.log('    ⚠️  Warning: Very few vegetables (<2)');
        }
      }
    }

    // 3. Check conditions
    console.log('\n🏥 Checking conditions table...');
    const { count: condCount, error: condErr } = await supabase
      .from('conditions')
      .select('*', { count: 'exact', head: true });

    if (condErr) {
      console.log('  ❌ Error querying conditions:', condErr.message);
    } else {
      console.log(`  ✓ Conditions: ${condCount}`);
    }

    // 4. Check condition_rules
    console.log('\n📏 Checking condition_rules table...');
    const { count: ruleCount, error: ruleErr } = await supabase
      .from('condition_rules')
      .select('*', { count: 'exact', head: true });

    if (ruleErr) {
      console.log('  ❌ Error querying condition_rules:', ruleErr.message);
    } else {
      console.log(`  ✓ Condition rules: ${ruleCount}`);
    }

    // 5. Summary
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║  SUMMARY                                                 ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    const systemReady = (templateCount > 0 || foodCount > 0);
    
    if (templateCount > 0 && foodCount > 0) {
      console.log('✅ OPTIMAL: Both meal_templates and foods have data');
      console.log('   System will use templates first, fall back to foods\n');
    } else if (templateCount === 0 && foodCount > 0) {
      console.log('✅ ACCEPTABLE: meal_templates empty, but foods available');
      console.log('   Fix will use food-based generation\n');
    } else if (templateCount > 0 && foodCount === 0) {
      console.log('⚠️  PROBLEMATIC: meal_templates exist, but foods empty');
      console.log('   System will build templates from what? Fails silently\n');
    } else {
      console.log('❌ CRITICAL: Both meal_templates AND foods are empty!');
      console.log('   System cannot generate ANY meals\n');
    }

    if (foodCount === 0) {
      console.log('📌 ACTION REQUIRED: Seed the foods table');
      console.log('   See: backend/migrations/ or docs/SEED_DATA.md\n');
    }

    console.log('---\n');
  } catch (err) {
    console.error('❌ Validation failed:', err);
  }
}

validateData();
