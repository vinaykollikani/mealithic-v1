#!/usr/bin/env node

/**
 * QUICK VERIFICATION: Meal Persistence Fix
 * 
 * Run after backend restart to verify meals are being persisted correctly
 * Usage: node backend/scripts/verify-meal-persistence.js
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

async function verify() {
  console.log('\n╔═══════════════════════════════════════════════════════════╗');
  console.log('║  MEAL PERSISTENCE VERIFICATION                            ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  try {
    // 1. Check meals table has recent entries
    console.log('1️⃣  Checking for recent meals...');
    const { data: recentMeals, error: mealsErr, count } = await supabase
      .from('meals')
      .select('*', { count: 'exact' })
      .gt('created_at', new Date(Date.now() - 3600000).toISOString()) // Last hour
      .limit(5);

    if (mealsErr) {
      console.log('   ❌ Error querying meals:', mealsErr.message);
    } else {
      console.log(`   ✓ Meals found (last hour): ${count || 0}`);
      if (recentMeals && recentMeals.length > 0) {
        console.log('   Sample meals:');
        for (let i = 0; i < Math.min(3, recentMeals.length); i++) {
          const m = recentMeals[i];
          console.log(`     - ${m.name} (${m.meal_type}, id: ${m.meal_id})`);
          
          // Check for template_id in any field (should not exist)
          if (m.template_id !== undefined && m.template_id !== null) {
            console.log(`       ⚠️  WARNING: template_id found: ${m.template_id}`);
          }
        }
      }
    }

    // 2. Check for content_hash being stored
    console.log('\n2️⃣  Checking for content_hash in meals...');
    const { data: mealsWithHash, error: hashErr } = await supabase
      .from('meals')
      .select('meal_id, name, content_hash')
      .not('content_hash', 'is', null)
      .limit(5);

    if (hashErr) {
      console.log('   ❌ Error querying:', hashErr.message);
    } else {
      const mealsWithHashCount = mealsWithHash?.length || 0;
      console.log(`   ✓ Meals with content_hash: ${mealsWithHashCount}`);
      if (mealsWithHashCount > 0) {
        console.log('   Sample hashes:');
        for (let i = 0; i < Math.min(3, mealsWithHash.length); i++) {
          const m = mealsWithHash[i];
          console.log(`     - ${m.name}: ${m.content_hash.substring(0, 12)}...`);
        }
      } else {
        console.log('   ⚠️  No meals with content_hash found (upsert may be failing)');
      }
    }

    // 3. Check for diverse meals (different names)
    console.log('\n3️⃣  Checking meal diversity...');
    const { data: uniqueMeals, error: diversityErr } = await supabase
      .from('meals')
      .select('distinct name')
      .gt('created_at', new Date(Date.now() - 3600000).toISOString())
      .limit(20);

    if (diversityErr) {
      console.log('   ❌ Error querying:', diversityErr.message);
    } else {
      const unique = uniqueMeals?.length || 0;
      console.log(`   ✓ Unique meal names (last hour): ${unique}`);
      if (unique === 1) {
        console.log('   ⚠️  Only 1 unique meal - may indicate fallback meals');
      } else if (unique > 3) {
        console.log('   ✓ Good diversity (>3 unique meals)');
      }
    }

    // 4. Check food_ids format (should be comma-separated string)
    console.log('\n4️⃣  Checking food_ids format...');
    const { data: foodIdSamples, error: foodErr } = await supabase
      .from('meals')
      .select('meal_id, name, food_ids')
      .not('food_ids', 'is', null)
      .limit(3);

    if (foodErr) {
      console.log('   ❌ Error querying:', foodErr.message);
    } else if (foodIdSamples && foodIdSamples.length > 0) {
      console.log('   Sample food_ids:');
      for (const m of foodIdSamples) {
        console.log(`     - ${m.name}`);
        console.log(`       food_ids: ${m.food_ids}`);
        
        // Check format
        if (typeof m.food_ids === 'string' && m.food_ids.includes(',')) {
          console.log(`       ✓ Correct format (comma-separated string)`);
        } else if (typeof m.food_ids === 'string' && m.food_ids.length > 0) {
          console.log(`       ✓ String format`);
        } else {
          console.log(`       ⚠️  Unexpected format: ${typeof m.food_ids}`);
        }
      }
    }

    // 5. Check for persistence errors in recent logs
    console.log('\n5️⃣  Checking for insertion errors...');
    console.log('   (Check backend logs for these patterns:)');
    console.log('   ❌ "Could not find the \'template_id\' column"');
    console.log('   ❌ "Upsert error" (persistent)');
    console.log('   ✓ "Meal inserted successfully"');
    console.log('   ✓ "Meal generation complete"');

    // Summary
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║  SUMMARY                                                  ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');

    if (count > 0 && unique > 2) {
      console.log('✅ LOOKS GOOD');
      console.log('   - Meals are being persisted');
      console.log('   - Multiple unique meals exist');
      console.log('   - Fix appears to be working!\n');
    } else if (count > 0) {
      console.log('⚠️  PARTIAL SUCCESS');
      console.log('   - Meals are being persisted');
      console.log('   - But diversity is low (might still be fallback)');
      console.log('   - Check backend logs for generation issues\n');
    } else {
      console.log('❌ NOT WORKING');
      console.log('   - No recent meals found');
      console.log('   - Check backend logs for errors');
      console.log('   - Verify database connection');
      console.log('   - Run: npm start 2>&1 | grep -i error\n');
    }

    console.log('Next: Check backend logs with: npm start 2>&1 | grep mealCompositionEngine\n');

  } catch (err) {
    console.error('❌ Verification failed:', err);
  }
}

verify();
