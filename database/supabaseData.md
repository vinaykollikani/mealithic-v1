<!-- SELECT * FROM user_profiles; -->

[
  {
    "id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "full_name": "Vinay Kumar",
    "age": 24,
    "gender": "male",
    "height_cm": 180,
    "weight_kg": 90,
    "activity_level": "moderate",
    "goal": "maintain",
    "bmi": 27.8,
    "bmr": null,
    "calorie_target": null,
    "diet_style": "no restriction",
    "cuisine": "Indian",
    "meal_frequency": 4,
    "cooking_time": null,
    "onboarding_done": true,
    "created_at": "2026-04-19 16:40:39.035053+00",
    "updated_at": "2026-04-19 16:40:40.316+00",
    "is_admin": false
  },
  {
    "id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "full_name": "Vinay Kr",
    "age": 24,
    "gender": "male",
    "height_cm": 168,
    "weight_kg": 100,
    "activity_level": "moderate",
    "goal": "maintain",
    "bmi": 35.4,
    "bmr": null,
    "calorie_target": 2000,
    "diet_style": "no restriction",
    "cuisine": "Indian",
    "meal_frequency": 4,
    "cooking_time": "",
    "onboarding_done": true,
    "created_at": "2026-04-17 17:36:20.316077+00",
    "updated_at": "2026-04-26 10:35:34.125+00",
    "is_admin": true
  }
],

 <!-- SELECT * FROM conditions; -->

[
  {
    "condition_id": 1,
    "name": "Type 2 Diabetes",
    "category": "Metabolic",
    "condition_type": "permanent",
    "description": "Impaired blood sugar regulation requiring carbohydrate control",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
//   dlcli
  {
    "condition_id": 2,
    "name": "Prediabetes",
    "category": "Metabolic",
    "condition_type": "permanent",
    "description": "Blood sugar higher than normal but not yet diabetic range",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 3,
    "name": "Metabolic Syndrome",
    "category": "Metabolic",
    "condition_type": "permanent",
    "description": "Cluster of conditions increasing heart disease and diabetes risk",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 4,
    "name": "Obesity",
    "category": "Metabolic",
    "condition_type": "permanent",
    "description": "BMI over 30 requiring calorie deficit and satiety-focused diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 5,
    "name": "Hypertension",
    "category": "Cardiovascular",
    "condition_type": "permanent",
    "description": "High blood pressure requiring low sodium and high fiber diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 6,
    "name": "High Cholesterol",
    "category": "Cardiovascular",
    "condition_type": "permanent",
    "description": "Elevated LDL requiring low saturated fat diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 7,
    "name": "Heart Disease",
    "category": "Cardiovascular",
    "condition_type": "permanent",
    "description": "Coronary artery disease requiring heart-healthy diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 8,
    "name": "Stroke Risk",
    "category": "Cardiovascular",
    "condition_type": "permanent",
    "description": "Elevated stroke risk requiring low sodium, high antioxidant diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 9,
    "name": "IBS",
    "category": "Digestive",
    "condition_type": "permanent",
    "description": "Irritable bowel requiring low FODMAP and controlled fiber",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 10,
    "name": "GERD",
    "category": "Digestive",
    "condition_type": "permanent",
    "description": "Acid reflux requiring low fat and avoidance of trigger foods",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 11,
    "name": "Celiac Disease",
    "category": "Digestive",
    "condition_type": "permanent",
    "description": "Autoimmune gluten intolerance requiring strict gluten-free diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 12,
    "name": "Lactose Intolerance",
    "category": "Digestive",
    "condition_type": "permanent",
    "description": "Dairy sugar intolerance requiring dairy-free alternatives",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 13,
    "name": "Chronic Kidney Disease",
    "category": "Kidney & Liver",
    "condition_type": "permanent",
    "description": "Impaired kidney function requiring low protein and low potassium",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 14,
    "name": "Kidney Stones",
    "category": "Kidney & Liver",
    "condition_type": "permanent",
    "description": "Calcium oxalate stones requiring high hydration and low oxalate",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 15,
    "name": "Fatty Liver",
    "category": "Kidney & Liver",
    "condition_type": "permanent",
    "description": "Excess liver fat requiring low sugar and low refined carb diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 16,
    "name": "High Uric Acid (Gout)",
    "category": "Kidney & Liver",
    "condition_type": "permanent",
    "description": "Uric acid crystals requiring low purine diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 17,
    "name": "Hypothyroidism",
    "category": "Hormonal",
    "condition_type": "permanent",
    "description": "Underactive thyroid requiring iodine-rich and selenium-rich diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 18,
    "name": "Hyperthyroidism",
    "category": "Hormonal",
    "condition_type": "permanent",
    "description": "Overactive thyroid requiring calcium-rich and calorie-dense diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 19,
    "name": "PCOS",
    "category": "Hormonal",
    "condition_type": "permanent",
    "description": "Polycystic ovary syndrome requiring low GI and anti-inflammatory diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 20,
    "name": "Hormonal Imbalance",
    "category": "Hormonal",
    "condition_type": "permanent",
    "description": "General hormonal disruption requiring balanced macronutrient diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 21,
    "name": "Iron Deficiency",
    "category": "Nutrient Deficiency",
    "condition_type": "permanent",
    "description": "Low iron requiring iron-rich foods and vitamin C for absorption",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 22,
    "name": "Vitamin D Deficiency",
    "category": "Nutrient Deficiency",
    "condition_type": "permanent",
    "description": "Low vitamin D requiring D-rich foods and sun exposure",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 23,
    "name": "Vitamin B12 Deficiency",
    "category": "Nutrient Deficiency",
    "condition_type": "permanent",
    "description": "Low B12 requiring B12-rich animal products or fortified foods",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 24,
    "name": "Calcium Deficiency",
    "category": "Nutrient Deficiency",
    "condition_type": "permanent",
    "description": "Low calcium requiring dairy or calcium-fortified alternatives",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 25,
    "name": "Diarrhea",
    "category": "Temporary",
    "condition_type": "temporary",
    "description": "Loose stools requiring low fiber, low fat, bland diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 26,
    "name": "Constipation",
    "category": "Temporary",
    "condition_type": "temporary",
    "description": "Infrequent stools requiring high fiber and high hydration",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 27,
    "name": "Fever Recovery",
    "category": "Temporary",
    "condition_type": "temporary",
    "description": "Post-fever recovery requiring light, easy-to-digest diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 28,
    "name": "Cold / Flu",
    "category": "Temporary",
    "condition_type": "temporary",
    "description": "Respiratory infection requiring vitamin C and immune-boosting foods",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 29,
    "name": "Food Poisoning",
    "category": "Temporary",
    "condition_type": "temporary",
    "description": "Foodborne illness requiring ultra-bland, easily digestible diet",
    "conflict_rules": null,
    "temporary_duration_days": null
  },
  {
    "condition_id": 30,
    "name": "Dehydration",
    "category": "Temporary",
    "condition_type": "temporary",
    "description": "Fluid depletion requiring electrolyte-rich hydration priority",
    "conflict_rules": null,
    "temporary_duration_days": null
  }
]

<!-- SELECT * FROM user_conditions; -->

[
  {
    "id": 2,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "condition_id": 1,
    "severity": "Mild",
    "created_at": "2026-04-19 16:40:40.027759+00"
  },
  {
    "id": 5,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "condition_id": 14,
    "severity": "moderate",
    "created_at": "2026-04-20 17:46:18.85925+00"
  },
  {
    "id": 6,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "condition_id": 6,
    "severity": "moderate",
    "created_at": "2026-04-20 17:46:18.85925+00"
  }
]

<!-- SELECT * FROM user_preferences; -->

No Rows Found

<!-- SELECT * FROM user_temporary_conditions; -->
[
  {
    "id": 1,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "condition_id": 26,
    "activated_at": "2026-04-18 14:11:43.444+00",
    "expires_at": "2026-04-23 14:11:43.444+00",
    "is_active": true,
    "start_date": "2026-04-25",
    "end_date": null,
    "severity": "moderate",
    "notes": null,
    "updated_at": "2026-04-25 17:54:19.515553+00"
  }
]

<!-- SELECT * FROM temporary_conditions; -->

[
  {
    "temp_id": 1,
    "condition_id": 25,
    "duration_days": 3,
    "rules_json": {
      "fat_max_g": 30,
      "avoid_spicy": true,
      "fiber_max_g": 10,
      "high_hydration": true
    },
    "preferred_foods": "banana,rice,oatmeal,plain yogurt,boiled potato",
    "avoid_foods": "fried food,spicy food,raw vegetables,dairy"
  },
  {
    "temp_id": 2,
    "condition_id": 26,
    "duration_days": 5,
    "rules_json": {
      "fiber_min_g": 35,
      "high_hydration": true
    },
    "preferred_foods": "papaya,guava,oatmeal,broccoli,flaxseed,prunes",
    "avoid_foods": "processed food,white bread,cheese"
  },
  {
    "temp_id": 3,
    "condition_id": 27,
    "duration_days": 4,
    "rules_json": {
      "fat_max_g": 50,
      "high_hydration": true,
      "vitamin_support": true,
      "calorie_deficit_pct": 0
    },
    "preferred_foods": "khichdi,fruit juice,coconut water,light soup,banana",
    "avoid_foods": "fried food,heavy meat,spicy food"
  },
  {
    "temp_id": 4,
    "condition_id": 28,
    "duration_days": 5,
    "rules_json": {
      "high_hydration": true,
      "vitamin_c_priority": true
    },
    "preferred_foods": "orange,guava,ginger tea,garlic,chicken soup,lemon water",
    "avoid_foods": "cold beverages,fried food,dairy"
  },
  {
    "temp_id": 5,
    "condition_id": 29,
    "duration_days": 3,
    "rules_json": {
      "fat_max_g": 25,
      "bland_only": true,
      "fiber_max_g": 10,
      "high_hydration": true
    },
    "preferred_foods": "plain rice,banana,toast,boiled potato,coconut water",
    "avoid_foods": "dairy,fried food,spicy food,raw food"
  },
  {
    "temp_id": 6,
    "condition_id": 30,
    "duration_days": 3,
    "rules_json": {
      "high_hydration": true,
      "electrolyte_priority": true
    },
    "preferred_foods": "coconut water,buttermilk,banana,watermelon,electrolyte drinks",
    "avoid_foods": "caffeinated beverages,alcohol,salty snacks"
  }
]

<!-- SELECT * FROM condition_rules; -->

[
  {
    "id": "470f6010-aebb-47a2-8fc1-fea292f5e29c",
    "condition_id": "C001",
    "condition_name": "Type 2 Diabetes",
    "category": "metabolic",
    "confidence_level": "HIGH",
    "is_permanent": true,
    "priority_level": 2,
    "macronutrient_targets": {
      "fiber_g_per_day": {
        "min": 25
      },
      "protein_g_per_kg": {
        "max": 1.5,
        "min": 1
      },
      "calories_kcal_per_day": {
        "max": 2200,
        "min": 1400
      },
      "carbs_percent_of_calories": {
        "max": 45,
        "min": 26
      }
    },
    "micronutrient_constraints": null,
    "glycemic_controls": null,
    "boolean_flags": null,
    "hard_constraints": null,
    "drug_nutrient_interactions": null,
    "priority_tracking_nutrients": null,
    "created_at": "2026-04-25 15:28:29.180799+00",
    "updated_at": "2026-04-25 15:28:29.180799+00"
  }
]

<!-- SELECT * FROM user_nutrition_constraints; -->

[
  {
    "id": 1,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "constraints_json": {
      "bmi": 27.8,
      "bmr": 1910,
      "goal": "maintain",
      "diet_style": "no restriction",
      "gluten_free": true,
      "target_calories": 2961
    },
    "updated_at": "2026-04-18 02:21:34.804+00"
  },
  {
    "id": 16,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "constraints_json": {
      "bmi": 27.8,
      "bmr": 1910,
      "goal": "maintain",
      "diet_style": null,
      "target_calories": 2961
    },
    "updated_at": "2026-04-19 16:40:39.687+00"
  }
]

<!-- SELECT * FROM foods LIMIT 20; -->

[
  {
    "food_id": 23,
    "name": "roti home style",
    "category": "staple",
    "diet_style": "veg",
    "cuisine": "indian_south",
    "calories": 334,
    "protein_g": 13.8,
    "carbs_g": 25.3,
    "fat_g": 19.8,
    "fiber_g": 7.7,
    "sugar_g": 14.8,
    "sodium_mg": 168.6,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776146+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "gluten"
    ]
  },
  {
    "food_id": 2,
    "name": "lauki sabzi",
    "category": "vegetable",
    "diet_style": "veg",
    "cuisine": "indian_south",
    "calories": 300,
    "protein_g": 8.5,
    "carbs_g": 42.6,
    "fat_g": 10.7,
    "fiber_g": 1.6,
    "sugar_g": 13.3,
    "sodium_mg": 186.7,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.77608+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 3,
    "name": "quinoa light",
    "category": "staple",
    "diet_style": "vegan",
    "cuisine": "indian_north",
    "calories": 278,
    "protein_g": 11.8,
    "carbs_g": 47.9,
    "fat_g": 4.4,
    "fiber_g": 6.5,
    "sugar_g": 11.9,
    "sodium_mg": 187.2,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776086+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 35,
    "name": "roti",
    "category": "staple",
    "diet_style": "veg",
    "cuisine": "indian_regional",
    "calories": 395,
    "protein_g": 7.3,
    "carbs_g": 54,
    "fat_g": 16.7,
    "fiber_g": 6.1,
    "sugar_g": 8.5,
    "sodium_mg": 120.2,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.77618+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "gluten"
    ]
  },
  {
    "food_id": 5,
    "name": "cucumber salad home style",
    "category": "side",
    "diet_style": "vegan",
    "cuisine": "indian_regional",
    "calories": 325,
    "protein_g": 18.9,
    "carbs_g": 49.6,
    "fat_g": 5.7,
    "fiber_g": 1.3,
    "sugar_g": 3.8,
    "sodium_mg": 34.2,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776093+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 6,
    "name": "moong dal",
    "category": "protein",
    "diet_style": "veg",
    "cuisine": "indian_north",
    "calories": 292,
    "protein_g": 6.5,
    "carbs_g": 12.5,
    "fat_g": 24.1,
    "fiber_g": 6.1,
    "sugar_g": 14.5,
    "sodium_mg": 95.6,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776096+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 9,
    "name": "palak sabzi deluxe",
    "category": "vegetable",
    "diet_style": "veg",
    "cuisine": "indian_regional",
    "calories": 220,
    "protein_g": 9.7,
    "carbs_g": 39.1,
    "fat_g": 2.8,
    "fiber_g": 2,
    "sugar_g": 6.8,
    "sodium_mg": 148.3,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776105+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 10,
    "name": "lauki sabzi light",
    "category": "vegetable",
    "diet_style": "veg",
    "cuisine": "indian_regional",
    "calories": 301,
    "protein_g": 23.1,
    "carbs_g": 35.3,
    "fat_g": 7.5,
    "fiber_g": 6.8,
    "sugar_g": 11.8,
    "sodium_mg": 157.4,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776108+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 11,
    "name": "oats porridge deluxe",
    "category": "breakfast",
    "diet_style": "vegan",
    "cuisine": "indian_regional",
    "calories": 445,
    "protein_g": 14.4,
    "carbs_g": 59,
    "fat_g": 16.9,
    "fiber_g": 9.1,
    "sugar_g": 7.8,
    "sodium_mg": 21.7,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776111+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 12,
    "name": "lauki sabzi",
    "category": "vegetable",
    "diet_style": "veg",
    "cuisine": "indian_north",
    "calories": 380,
    "protein_g": 16.6,
    "carbs_g": 33.1,
    "fat_g": 20.2,
    "fiber_g": 3,
    "sugar_g": 14.4,
    "sodium_mg": 83.2,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776113+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 439,
    "name": "roti spiced",
    "category": "staple",
    "diet_style": "veg",
    "cuisine": "indian_south",
    "calories": 161,
    "protein_g": 4.2,
    "carbs_g": 23.3,
    "fat_g": 5.7,
    "fiber_g": 9.9,
    "sugar_g": 6,
    "sodium_mg": 25,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.777264+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "spicy"
    ]
  },
  {
    "food_id": 7,
    "name": "chana dal spiced",
    "category": "protein",
    "diet_style": "veg",
    "cuisine": "indian_regional",
    "calories": 116,
    "protein_g": 8.9,
    "carbs_g": 7.9,
    "fat_g": 5.5,
    "fiber_g": 8.1,
    "sugar_g": 7.3,
    "sodium_mg": 142.8,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776099+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "spicy"
    ]
  },
  {
    "food_id": 15,
    "name": "bhindi fry deluxe",
    "category": "vegetable",
    "diet_style": "veg",
    "cuisine": "indian_north",
    "calories": 398,
    "protein_g": 16.1,
    "carbs_g": 35.1,
    "fat_g": 21.5,
    "fiber_g": 5.3,
    "sugar_g": 13.3,
    "sodium_mg": 183.6,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776123+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 75,
    "name": "roasted chana spiced",
    "category": "snack",
    "diet_style": "vegan",
    "cuisine": "indian_regional",
    "calories": 488,
    "protein_g": 22.3,
    "carbs_g": 59.3,
    "fat_g": 18,
    "fiber_g": 2.7,
    "sugar_g": 11,
    "sodium_mg": 177.5,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776289+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "spicy"
    ]
  },
  {
    "food_id": 17,
    "name": "oats porridge",
    "category": "breakfast",
    "diet_style": "vegan",
    "cuisine": "indian_regional",
    "calories": 144,
    "protein_g": 10.6,
    "carbs_g": 21.9,
    "fat_g": 1.6,
    "fiber_g": 9.4,
    "sugar_g": 1.8,
    "sodium_mg": 199.3,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776129+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 84,
    "name": "white rice spiced",
    "category": "staple",
    "diet_style": "veg",
    "cuisine": "indian_north",
    "calories": 126,
    "protein_g": 20.1,
    "carbs_g": 8.3,
    "fat_g": 1.4,
    "fiber_g": 3.3,
    "sugar_g": 10.9,
    "sodium_mg": 136.6,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776313+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "spicy"
    ]
  },
  {
    "food_id": 19,
    "name": "roasted chana",
    "category": "snack",
    "diet_style": "vegan",
    "cuisine": "indian_south",
    "calories": 152,
    "protein_g": 8.8,
    "carbs_g": 13.7,
    "fat_g": 6.9,
    "fiber_g": 1.1,
    "sugar_g": 2.2,
    "sodium_mg": 88.6,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776135+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  },
  {
    "food_id": 87,
    "name": "chana dal spiced",
    "category": "protein",
    "diet_style": "veg",
    "cuisine": "indian_regional",
    "calories": 260,
    "protein_g": 13.3,
    "carbs_g": 34.7,
    "fat_g": 7.6,
    "fiber_g": 9.7,
    "sugar_g": 3.4,
    "sodium_mg": 104,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776322+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "spicy"
    ]
  },
  {
    "food_id": 89,
    "name": "idli spiced",
    "category": "breakfast",
    "diet_style": "veg",
    "cuisine": "indian_north",
    "calories": 375,
    "protein_g": 14.8,
    "carbs_g": 41.8,
    "fat_g": 16.6,
    "fiber_g": 2.5,
    "sugar_g": 13.4,
    "sodium_mg": 199.8,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776327+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": [
      "spicy"
    ]
  },
  {
    "food_id": 22,
    "name": "chana dal home style",
    "category": "protein",
    "diet_style": "veg",
    "cuisine": "global",
    "calories": 165,
    "protein_g": 15.4,
    "carbs_g": 20.3,
    "fat_g": 2.5,
    "fiber_g": 5.2,
    "sugar_g": 6.7,
    "sodium_mg": 143.8,
    "ingredients": "various ingredients",
    "image_url": "https://source.unsplash.com/featured/?food",
    "created_at": "2026-04-22 16:46:46.776143+00",
    "data_source": "manual",
    "data_confidence": "high",
    "last_verified_at": null,
    "glycemic_index": null,
    "glycemic_load": null,
    "allergens": null,
    "food_tags": null,
    "tags": []
  }
]

<!-- SELECT * FROM meal_plans; -->
[
  {
    "plan_id": 1,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "start_date": "2026-04-18 02:21:35.237+00",
    "end_date": "2026-04-25 02:21:35.237+00",
    "calorie_target": 2961,
    "created_at": "2026-04-18 02:21:35.298787+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 2,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-19 16:40:41.604+00",
    "end_date": "2026-04-26 16:40:41.604+00",
    "calorie_target": 2961,
    "created_at": "2026-04-19 16:40:41.713777+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 3,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "start_date": "2026-04-20 17:17:09.735+00",
    "end_date": "2026-04-27 17:17:09.735+00",
    "calorie_target": 2666,
    "created_at": "2026-04-20 17:17:09.761506+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 4,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "start_date": "2026-04-20 17:42:20.139+00",
    "end_date": "2026-04-27 17:42:20.139+00",
    "calorie_target": 3005,
    "created_at": "2026-04-20 17:42:20.234086+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 5,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "start_date": "2026-04-20 17:46:20.152+00",
    "end_date": "2026-04-27 17:46:20.152+00",
    "calorie_target": 2999,
    "created_at": "2026-04-20 17:46:20.223071+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 6,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-22 16:25:52.246+00",
    "end_date": "2026-04-29 16:25:52.246+00",
    "calorie_target": 2961,
    "created_at": "2026-04-22 16:25:52.348857+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 7,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-26 07:45:23.385+00",
    "end_date": "2026-05-03 07:45:23.385+00",
    "calorie_target": 2961,
    "created_at": "2026-04-26 07:45:23.479916+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 8,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "start_date": "2026-04-26 07:45:48.619+00",
    "end_date": "2026-05-03 07:45:48.619+00",
    "calorie_target": 2999,
    "created_at": "2026-04-26 07:45:48.702792+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 9,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-26 07:46:21.382+00",
    "end_date": "2026-05-03 07:46:21.382+00",
    "calorie_target": 2961,
    "created_at": "2026-04-26 07:46:21.497153+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 10,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-26 07:47:05.478+00",
    "end_date": "2026-05-03 07:47:05.478+00",
    "calorie_target": 2961,
    "created_at": "2026-04-26 07:47:05.555757+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 11,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "start_date": "2026-04-26 07:47:09.797+00",
    "end_date": "2026-05-03 07:47:09.797+00",
    "calorie_target": 2999,
    "created_at": "2026-04-26 07:47:09.885156+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 12,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-26 07:47:24.176+00",
    "end_date": "2026-05-03 07:47:24.176+00",
    "calorie_target": 2961,
    "created_at": "2026-04-26 07:47:24.259386+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  },
  {
    "plan_id": 13,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "start_date": "2026-04-26 07:47:24.704+00",
    "end_date": "2026-05-03 07:47:24.704+00",
    "calorie_target": 2961,
    "created_at": "2026-04-26 07:47:24.848787+00",
    "constraints_used": null,
    "compliance_score": null,
    "generation_metadata": null
  }
]

<!-- SELECT * FROM meal_plan_items; -->

[
  {
    "item_id": 1,
    "plan_id": 1,
    "meal_id": 1,
    "day_number": 1,
    "meal_type": "breakfast"
  },
  {
    "item_id": 2,
    "plan_id": 1,
    "meal_id": 2,
    "day_number": 1,
    "meal_type": "lunch"
  },
  {
    "item_id": 3,
    "plan_id": 1,
    "meal_id": 3,
    "day_number": 1,
    "meal_type": "dinner"
  },
  {
    "item_id": 4,
    "plan_id": 1,
    "meal_id": 4,
    "day_number": 2,
    "meal_type": "breakfast"
  },
  {
    "item_id": 5,
    "plan_id": 1,
    "meal_id": 5,
    "day_number": 2,
    "meal_type": "lunch"
  },
  {
    "item_id": 6,
    "plan_id": 1,
    "meal_id": 6,
    "day_number": 2,
    "meal_type": "dinner"
  },
  {
    "item_id": 7,
    "plan_id": 1,
    "meal_id": 7,
    "day_number": 3,
    "meal_type": "breakfast"
  },
  {
    "item_id": 8,
    "plan_id": 1,
    "meal_id": 8,
    "day_number": 3,
    "meal_type": "lunch"
  },
  {
    "item_id": 9,
    "plan_id": 1,
    "meal_id": 9,
    "day_number": 3,
    "meal_type": "dinner"
  },
  {
    "item_id": 11,
    "plan_id": 1,
    "meal_id": 11,
    "day_number": 4,
    "meal_type": "lunch"
  },
  {
    "item_id": 12,
    "plan_id": 1,
    "meal_id": 12,
    "day_number": 4,
    "meal_type": "dinner"
  },
  {
    "item_id": 13,
    "plan_id": 1,
    "meal_id": 13,
    "day_number": 5,
    "meal_type": "breakfast"
  },
  {
    "item_id": 14,
    "plan_id": 1,
    "meal_id": 14,
    "day_number": 5,
    "meal_type": "lunch"
  },
  {
    "item_id": 15,
    "plan_id": 1,
    "meal_id": 15,
    "day_number": 5,
    "meal_type": "dinner"
  },
  {
    "item_id": 16,
    "plan_id": 1,
    "meal_id": 16,
    "day_number": 6,
    "meal_type": "breakfast"
  },
  {
    "item_id": 17,
    "plan_id": 1,
    "meal_id": 17,
    "day_number": 6,
    "meal_type": "lunch"
  },
  {
    "item_id": 18,
    "plan_id": 1,
    "meal_id": 18,
    "day_number": 6,
    "meal_type": "dinner"
  },
  {
    "item_id": 19,
    "plan_id": 1,
    "meal_id": 19,
    "day_number": 7,
    "meal_type": "breakfast"
  },
  {
    "item_id": 20,
    "plan_id": 1,
    "meal_id": 20,
    "day_number": 7,
    "meal_type": "lunch"
  },
  {
    "item_id": 21,
    "plan_id": 1,
    "meal_id": 21,
    "day_number": 7,
    "meal_type": "dinner"
  },
  {
    "item_id": 10,
    "plan_id": 1,
    "meal_id": 7,
    "day_number": 4,
    "meal_type": "breakfast"
  },
  {
    "item_id": 22,
    "plan_id": 2,
    "meal_id": 22,
    "day_number": 1,
    "meal_type": "breakfast"
  },
  {
    "item_id": 23,
    "plan_id": 2,
    "meal_id": 23,
    "day_number": 1,
    "meal_type": "lunch"
  },
  {
    "item_id": 24,
    "plan_id": 2,
    "meal_id": 24,
    "day_number": 1,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 25,
    "plan_id": 2,
    "meal_id": 25,
    "day_number": 1,
    "meal_type": "dinner"
  },
  {
    "item_id": 26,
    "plan_id": 2,
    "meal_id": 19,
    "day_number": 2,
    "meal_type": "breakfast"
  },
  {
    "item_id": 27,
    "plan_id": 2,
    "meal_id": 27,
    "day_number": 2,
    "meal_type": "lunch"
  },
  {
    "item_id": 28,
    "plan_id": 2,
    "meal_id": 28,
    "day_number": 2,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 29,
    "plan_id": 2,
    "meal_id": 29,
    "day_number": 2,
    "meal_type": "dinner"
  },
  {
    "item_id": 30,
    "plan_id": 2,
    "meal_id": 30,
    "day_number": 3,
    "meal_type": "breakfast"
  },
  {
    "item_id": 31,
    "plan_id": 2,
    "meal_id": 31,
    "day_number": 3,
    "meal_type": "lunch"
  },
  {
    "item_id": 32,
    "plan_id": 2,
    "meal_id": 32,
    "day_number": 3,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 33,
    "plan_id": 2,
    "meal_id": 33,
    "day_number": 3,
    "meal_type": "dinner"
  },
  {
    "item_id": 34,
    "plan_id": 2,
    "meal_id": 34,
    "day_number": 4,
    "meal_type": "breakfast"
  },
  {
    "item_id": 35,
    "plan_id": 2,
    "meal_id": 35,
    "day_number": 4,
    "meal_type": "lunch"
  },
  {
    "item_id": 36,
    "plan_id": 2,
    "meal_id": 36,
    "day_number": 4,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 37,
    "plan_id": 2,
    "meal_id": 37,
    "day_number": 4,
    "meal_type": "dinner"
  },
  {
    "item_id": 38,
    "plan_id": 2,
    "meal_id": 30,
    "day_number": 5,
    "meal_type": "breakfast"
  },
  {
    "item_id": 39,
    "plan_id": 2,
    "meal_id": 39,
    "day_number": 5,
    "meal_type": "lunch"
  },
  {
    "item_id": 40,
    "plan_id": 2,
    "meal_id": 40,
    "day_number": 5,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 41,
    "plan_id": 2,
    "meal_id": 41,
    "day_number": 5,
    "meal_type": "dinner"
  },
  {
    "item_id": 42,
    "plan_id": 2,
    "meal_id": 19,
    "day_number": 6,
    "meal_type": "breakfast"
  },
  {
    "item_id": 43,
    "plan_id": 2,
    "meal_id": 43,
    "day_number": 6,
    "meal_type": "lunch"
  },
  {
    "item_id": 44,
    "plan_id": 2,
    "meal_id": 24,
    "day_number": 6,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 45,
    "plan_id": 2,
    "meal_id": 45,
    "day_number": 6,
    "meal_type": "dinner"
  },
  {
    "item_id": 46,
    "plan_id": 2,
    "meal_id": 34,
    "day_number": 7,
    "meal_type": "breakfast"
  },
  {
    "item_id": 47,
    "plan_id": 2,
    "meal_id": 35,
    "day_number": 7,
    "meal_type": "lunch"
  },
  {
    "item_id": 48,
    "plan_id": 2,
    "meal_id": 48,
    "day_number": 7,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 49,
    "plan_id": 2,
    "meal_id": 49,
    "day_number": 7,
    "meal_type": "dinner"
  },
  {
    "item_id": 50,
    "plan_id": 3,
    "meal_id": 50,
    "day_number": 1,
    "meal_type": "breakfast"
  },
  {
    "item_id": 51,
    "plan_id": 3,
    "meal_id": 51,
    "day_number": 1,
    "meal_type": "lunch"
  },
  {
    "item_id": 52,
    "plan_id": 3,
    "meal_id": 48,
    "day_number": 1,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 53,
    "plan_id": 3,
    "meal_id": 53,
    "day_number": 1,
    "meal_type": "dinner"
  },
  {
    "item_id": 54,
    "plan_id": 3,
    "meal_id": 54,
    "day_number": 2,
    "meal_type": "breakfast"
  },
  {
    "item_id": 55,
    "plan_id": 3,
    "meal_id": 55,
    "day_number": 2,
    "meal_type": "lunch"
  },
  {
    "item_id": 56,
    "plan_id": 3,
    "meal_id": 56,
    "day_number": 2,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 57,
    "plan_id": 3,
    "meal_id": 57,
    "day_number": 2,
    "meal_type": "dinner"
  },
  {
    "item_id": 58,
    "plan_id": 3,
    "meal_id": 58,
    "day_number": 3,
    "meal_type": "breakfast"
  },
  {
    "item_id": 59,
    "plan_id": 3,
    "meal_id": 31,
    "day_number": 3,
    "meal_type": "lunch"
  },
  {
    "item_id": 60,
    "plan_id": 3,
    "meal_id": 60,
    "day_number": 3,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 61,
    "plan_id": 3,
    "meal_id": 61,
    "day_number": 3,
    "meal_type": "dinner"
  },
  {
    "item_id": 62,
    "plan_id": 3,
    "meal_id": 58,
    "day_number": 4,
    "meal_type": "breakfast"
  },
  {
    "item_id": 63,
    "plan_id": 3,
    "meal_id": 63,
    "day_number": 4,
    "meal_type": "lunch"
  },
  {
    "item_id": 64,
    "plan_id": 3,
    "meal_id": 64,
    "day_number": 4,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 65,
    "plan_id": 3,
    "meal_id": 65,
    "day_number": 4,
    "meal_type": "dinner"
  },
  {
    "item_id": 66,
    "plan_id": 3,
    "meal_id": 19,
    "day_number": 5,
    "meal_type": "breakfast"
  },
  {
    "item_id": 67,
    "plan_id": 3,
    "meal_id": 67,
    "day_number": 5,
    "meal_type": "lunch"
  },
  {
    "item_id": 68,
    "plan_id": 3,
    "meal_id": 32,
    "day_number": 5,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 69,
    "plan_id": 3,
    "meal_id": 41,
    "day_number": 5,
    "meal_type": "dinner"
  },
  {
    "item_id": 70,
    "plan_id": 3,
    "meal_id": 70,
    "day_number": 6,
    "meal_type": "breakfast"
  },
  {
    "item_id": 71,
    "plan_id": 3,
    "meal_id": 39,
    "day_number": 6,
    "meal_type": "lunch"
  },
  {
    "item_id": 72,
    "plan_id": 3,
    "meal_id": 64,
    "day_number": 6,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 73,
    "plan_id": 3,
    "meal_id": 61,
    "day_number": 6,
    "meal_type": "dinner"
  },
  {
    "item_id": 74,
    "plan_id": 3,
    "meal_id": 19,
    "day_number": 7,
    "meal_type": "breakfast"
  },
  {
    "item_id": 75,
    "plan_id": 3,
    "meal_id": 55,
    "day_number": 7,
    "meal_type": "lunch"
  },
  {
    "item_id": 76,
    "plan_id": 3,
    "meal_id": 76,
    "day_number": 7,
    "meal_type": "evening_snack"
  },
  {
    "item_id": 77,
    "plan_id": 3,
    "meal_id": 77,
    "day_number": 7,
    "meal_type": "dinner"
  },
  {
    "item_id": 78,
    "plan_id": 4,
    "meal_id": 78,
    "day_number": 1,
    "meal_type": "breakfast"
  },
  {
    "item_id": 79,
    "plan_id": 4,
    "meal_id": 79,
    "day_number": 1,
    "meal_type": "lunch"
  },
  {
    "item_id": 80,
    "plan_id": 4,
    "meal_id": 80,
    "day_number": 1,
    "meal_type": "dinner"
  },
  {
    "item_id": 81,
    "plan_id": 4,
    "meal_id": 70,
    "day_number": 2,
    "meal_type": "breakfast"
  },
  {
    "item_id": 82,
    "plan_id": 4,
    "meal_id": 82,
    "day_number": 2,
    "meal_type": "lunch"
  },
  {
    "item_id": 83,
    "plan_id": 4,
    "meal_id": 83,
    "day_number": 2,
    "meal_type": "dinner"
  },
  {
    "item_id": 84,
    "plan_id": 4,
    "meal_id": 34,
    "day_number": 3,
    "meal_type": "breakfast"
  },
  {
    "item_id": 85,
    "plan_id": 4,
    "meal_id": 20,
    "day_number": 3,
    "meal_type": "lunch"
  },
  {
    "item_id": 86,
    "plan_id": 4,
    "meal_id": 37,
    "day_number": 3,
    "meal_type": "dinner"
  },
  {
    "item_id": 87,
    "plan_id": 4,
    "meal_id": 87,
    "day_number": 4,
    "meal_type": "breakfast"
  },
  {
    "item_id": 88,
    "plan_id": 4,
    "meal_id": 35,
    "day_number": 4,
    "meal_type": "lunch"
  },
  {
    "item_id": 89,
    "plan_id": 4,
    "meal_id": 61,
    "day_number": 4,
    "meal_type": "dinner"
  },
  {
    "item_id": 90,
    "plan_id": 4,
    "meal_id": 90,
    "day_number": 5,
    "meal_type": "breakfast"
  },
  {
    "item_id": 91,
    "plan_id": 4,
    "meal_id": 91,
    "day_number": 5,
    "meal_type": "lunch"
  },
  {
    "item_id": 92,
    "plan_id": 4,
    "meal_id": 92,
    "day_number": 5,
    "meal_type": "dinner"
  },
  {
    "item_id": 93,
    "plan_id": 4,
    "meal_id": 50,
    "day_number": 6,
    "meal_type": "breakfast"
  },
  {
    "item_id": 94,
    "plan_id": 4,
    "meal_id": 94,
    "day_number": 6,
    "meal_type": "lunch"
  },
  {
    "item_id": 95,
    "plan_id": 4,
    "meal_id": 95,
    "day_number": 6,
    "meal_type": "dinner"
  },
  {
    "item_id": 96,
    "plan_id": 4,
    "meal_id": 19,
    "day_number": 7,
    "meal_type": "breakfast"
  },
  {
    "item_id": 97,
    "plan_id": 4,
    "meal_id": 31,
    "day_number": 7,
    "meal_type": "lunch"
  },
  {
    "item_id": 98,
    "plan_id": 4,
    "meal_id": 45,
    "day_number": 7,
    "meal_type": "dinner"
  },
  {
    "item_id": 99,
    "plan_id": 5,
    "meal_id": 50,
    "day_number": 1,
    "meal_type": "breakfast"
  },
  {
    "item_id": 100,
    "plan_id": 5,
    "meal_id": 100,
    "day_number": 1,
    "meal_type": "lunch"
  }
]

<!-- SELECT * FROM meals; -->

[
  {
    "meal_id": 1,
    "name": "Kiwi (medium)",
    "meal_type": "breakfast",
    "total_calories": 61,
    "total_protein": 1.1,
    "total_carbs": 14.7,
    "total_fat": 0.5,
    "total_fiber": 3,
    "total_sugar": 9,
    "total_sodium": 3,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "85",
    "created_at": "2026-04-18 02:21:35.467737+00",
    "content_hash": "f57bf58e30cfcba7145e1670b578c91e",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 2,
    "name": "Quinoa",
    "meal_type": "lunch",
    "total_calories": 222,
    "total_protein": 8.1,
    "total_carbs": 39.4,
    "total_fat": 3.5,
    "total_fiber": 5.2,
    "total_sugar": 1.6,
    "total_sodium": 13,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "4",
    "created_at": "2026-04-18 02:21:35.614891+00",
    "content_hash": "0909f503449c9a581f36155492dccd05",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 3,
    "name": "Corn (boiled)",
    "meal_type": "dinner",
    "total_calories": 132,
    "total_protein": 4.5,
    "total_carbs": 25.4,
    "total_fat": 1.8,
    "total_fiber": 2.7,
    "total_sugar": 5,
    "total_sodium": 15,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "13",
    "created_at": "2026-04-18 02:21:35.773268+00",
    "content_hash": "33b682e84e52884ebb457c5f3d1e29f7",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 4,
    "name": "Whole Wheat Pasta",
    "meal_type": "breakfast",
    "total_calories": 174,
    "total_protein": 7.5,
    "total_carbs": 37,
    "total_fat": 0.8,
    "total_fiber": 6.3,
    "total_sugar": 1.5,
    "total_sodium": 6,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "17",
    "created_at": "2026-04-18 02:21:35.91467+00",
    "content_hash": "a057005c622e39b18192a9720207401b",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 5,
    "name": "Multigrain Bread",
    "meal_type": "lunch",
    "total_calories": 260,
    "total_protein": 12,
    "total_carbs": 42,
    "total_fat": 4,
    "total_fiber": 7,
    "total_sugar": 4.5,
    "total_sodium": 410,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "19",
    "created_at": "2026-04-18 02:21:36.064598+00",
    "content_hash": "a8893a67646b65ee6bd5443567e425f8",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 6,
    "name": "Tofu Scramble",
    "meal_type": "dinner",
    "total_calories": 120,
    "total_protein": 10,
    "total_carbs": 5,
    "total_fat": 6,
    "total_fiber": 1.5,
    "total_sugar": 1,
    "total_sodium": 200,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "39",
    "created_at": "2026-04-18 02:21:36.216237+00",
    "content_hash": "bf29b06382806e4569299b2e2ed3d14d",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 7,
    "name": "Pear (medium)",
    "meal_type": "breakfast",
    "total_calories": 101,
    "total_protein": 0.6,
    "total_carbs": 27.1,
    "total_fat": 0.2,
    "total_fiber": 5.5,
    "total_sugar": 17.4,
    "total_sodium": 2,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "87",
    "created_at": "2026-04-18 02:21:36.363183+00",
    "content_hash": "e4681ad1977851ad0d976d1e7af3009d",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 8,
    "name": "Oatmeal",
    "meal_type": "lunch",
    "total_calories": 150,
    "total_protein": 5,
    "total_carbs": 27,
    "total_fat": 2.5,
    "total_fiber": 4,
    "total_sugar": 1,
    "total_sodium": 5,
    "cuisine": "global",
    "diet_style": "vegan",
    "food_ids": "3",
    "created_at": "2026-04-18 02:21:36.521917+00",
    "content_hash": "f40db0096de3013ce6c50a68e95b2aca",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 9,
    "name": "Boiled Egg (whole)",
    "meal_type": "dinner",
    "total_calories": 78,
    "total_protein": 6.3,
    "total_carbs": 0.6,
    "total_fat": 5.3,
    "total_fiber": 0,
    "total_sugar": 0.6,
    "total_sodium": 62,
    "cuisine": "global",
    "diet_style": "veg",
    "food_ids": "36",
    "created_at": "2026-04-18 02:21:36.675862+00",
    "content_hash": "183e1307d206648cc39b90ffd5376d23",
    "item_names": null,
    "insight": null
  },
  {
    "meal_id": 11,
    "name": "Tuna (canned, 100g)",
    "meal_type": "lunch",
    "total_calories": 128,
    "total_protein": 28,
    "total_carbs": 0,
    "total_fat": 1,
    "total_fiber": 0,
    "total_sugar": 0,
    "total_sodium": 384,
    "cuisine": "global",
    "diet_style": "nonveg",
    "food_ids": "44",
    "created_at": "2026-04-18 02:21:37.012283+00",
    "content_hash": "ce7a91d23d3e4fd9a843ba2e7866965f",
    "item_names": null,
    "insight": null
  }
]

<!-- SELECT * FROM meal_templates; -->

NO Rows Returned.

<!-- SELECT * FROM meal_recipes; -->

[
  {
    "recipe_id": 1,
    "meal_id": 19,
    "ingredients": [
      "Jowar Roti — fresh ingredients as required"
    ],
    "steps": [
      "Step 1: Prepare all ingredients.",
      "Step 2: Cook using minimal oil.",
      "Step 3: Season to taste and serve hot."
    ],
    "health_explanation": "This vegan meal provides 3.5g protein, 21g carbohydrates, and 1.5g fat per serving.",
    "generated_by_ai": true,
    "created_at": "2026-04-18 13:58:39.600583+00"
  },
  {
    "recipe_id": 2,
    "meal_id": 1,
    "ingredients": [
      "[\"Kiwi (medium)\",\"Fresh seasonal ingredients as required\"]"
    ],
    "steps": [
      "[\"Prepare all ingredients.\",\"Cook using minimal oil/clinical methods.\",\"Season to taste and serve hot.\"]"
    ],
    "health_explanation": "This vegan meal provides 1.1g protein, 14.7g carbohydrates, and 0.5g fat per serving.",
    "generated_by_ai": true,
    "created_at": "2026-04-18 14:03:44.567011+00"
  },
  {
    "recipe_id": 3,
    "meal_id": 22,
    "ingredients": [
      "Avocado (half)",
      "Fresh seasonal ingredients as required"
    ],
    "steps": [
      "Prepare all ingredients.",
      "Cook using minimal oil.",
      "Season to taste and serve hot."
    ],
    "health_explanation": "This vegan meal provides 1.5g protein, 6.4g carbs, and 11g fat per serving.",
    "generated_by_ai": true,
    "created_at": "2026-04-19 16:41:42.035732+00"
  },
  {
    "recipe_id": 4,
    "meal_id": 23,
    "ingredients": [
      "Dal (Red Lentils)",
      "Fresh seasonal ingredients as required"
    ],
    "steps": [
      "Prepare all ingredients.",
      "Cook using minimal oil.",
      "Season to taste and serve hot."
    ],
    "health_explanation": "This vegan meal provides 12g protein, 28g carbs, and 2.5g fat per serving.",
    "generated_by_ai": true,
    "created_at": "2026-04-19 16:41:55.850599+00"
  },
  {
    "recipe_id": 5,
    "meal_id": 127,
    "ingredients": [
      "Fresh Dosa (plain) (as required)",
      "Fresh Kiwi (medium) (as required)"
    ],
    "steps": [
      "Prepare all ingredients and wash thoroughly.",
      "Cook using minimal oil at medium heat.",
      "Season lightly and serve fresh."
    ],
    "health_explanation": "This no restriction meal delivers 3.6g protein, 32.7g carbohydrates, and 4.5g fat, suitable for your dietary requirements.",
    "generated_by_ai": true,
    "created_at": "2026-04-23 09:46:39.804777+00"
  },
  {
    "recipe_id": 6,
    "meal_id": 50,
    "ingredients": [
      "Fresh Soya Chunks Curry (as required)"
    ],
    "steps": [
      "Prepare all ingredients and wash thoroughly.",
      "Cook using minimal oil at medium heat.",
      "Season lightly and serve fresh."
    ],
    "health_explanation": "This vegan meal delivers 52.4g protein, 33g carbohydrates, and 0.5g fat, suitable for your dietary requirements.",
    "generated_by_ai": true,
    "created_at": "2026-04-24 09:56:58.730922+00"
  }
]


<!-- SELECT * FROM meal_history; -->

No rows returned.

<!-- SELECT * FROM meal_insights; -->

No Rows Returned

<!-- SELECT * FROM user_meal_feedback; -->

No Rows Returned

<!-- SELECT * FROM user_meal_logs; -->

[
  {
    "id": 4,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 1,
    "logged_date": "2026-04-18 14:41:26.717",
    "calories": 61,
    "protein": "1.10",
    "carbs": "14.70",
    "fat": "0.50",
    "created_at": "2026-04-18 14:41:26.806483",
    "updated_at": "2026-04-18 14:41:26.806483"
  },
  {
    "id": 5,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 2,
    "logged_date": "2026-04-18 14:41:29.803",
    "calories": 222,
    "protein": "8.10",
    "carbs": "39.40",
    "fat": "3.50",
    "created_at": "2026-04-18 14:41:29.874825",
    "updated_at": "2026-04-18 14:41:29.874825"
  },
  {
    "id": 6,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 3,
    "logged_date": "2026-04-18 14:41:32.066",
    "calories": 132,
    "protein": "4.50",
    "carbs": "25.40",
    "fat": "1.80",
    "created_at": "2026-04-18 14:41:32.175599",
    "updated_at": "2026-04-18 14:41:32.175599"
  },
  {
    "id": 7,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 4,
    "logged_date": "2026-04-19 15:59:13.608",
    "calories": 174,
    "protein": "7.50",
    "carbs": "37.00",
    "fat": "0.80",
    "created_at": "2026-04-19 15:59:13.784119",
    "updated_at": "2026-04-19 15:59:13.784119"
  },
  {
    "id": 8,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 6,
    "logged_date": "2026-04-19 15:59:18.818",
    "calories": 120,
    "protein": "10.00",
    "carbs": "5.00",
    "fat": "6.00",
    "created_at": "2026-04-19 15:59:18.982404",
    "updated_at": "2026-04-19 15:59:18.982404"
  },
  {
    "id": 9,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 5,
    "logged_date": "2026-04-19 15:59:22.767",
    "calories": 260,
    "protein": "12.00",
    "carbs": "42.00",
    "fat": "4.00",
    "created_at": "2026-04-19 15:59:22.943608",
    "updated_at": "2026-04-19 15:59:22.943608"
  },
  {
    "id": 10,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 78,
    "logged_date": "2026-04-20 17:44:05.461",
    "calories": 147,
    "protein": "10.00",
    "carbs": "25.00",
    "fat": "0.80",
    "created_at": "2026-04-20 17:44:05.532362",
    "updated_at": "2026-04-20 17:44:05.532362"
  },
  {
    "id": 11,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 50,
    "logged_date": "2026-04-22 16:28:46.756",
    "calories": 345,
    "protein": "52.40",
    "carbs": "33.00",
    "fat": "0.50",
    "created_at": "2026-04-22 16:28:46.889468",
    "updated_at": "2026-04-22 16:28:46.889468"
  },
  {
    "id": 12,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 54,
    "logged_date": "2026-04-22 16:28:56.409",
    "calories": 215,
    "protein": "5.00",
    "carbs": "45.00",
    "fat": "1.80",
    "created_at": "2026-04-22 16:28:56.507749",
    "updated_at": "2026-04-22 16:28:56.507749"
  },
  {
    "id": 13,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 108,
    "logged_date": "2026-04-22 16:29:13.608",
    "calories": 220,
    "protein": "15.00",
    "carbs": "38.00",
    "fat": "1.50",
    "created_at": "2026-04-22 16:29:13.76122",
    "updated_at": "2026-04-22 16:29:13.76122"
  },
  {
    "id": 14,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "meal_id": 131,
    "logged_date": "2026-04-23 06:11:15.19",
    "calories": 248,
    "protein": "6.10",
    "carbs": "49.30",
    "fat": "3.50",
    "created_at": "2026-04-23 06:11:15.311238",
    "updated_at": "2026-04-23 06:11:15.311238"
  },
  {
    "id": 15,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "meal_id": 132,
    "logged_date": "2026-04-23 06:11:19.51",
    "calories": 387,
    "protein": "15.80",
    "carbs": "57.90",
    "fat": "11.80",
    "created_at": "2026-04-23 06:11:19.6385",
    "updated_at": "2026-04-23 06:11:19.6385"
  },
  {
    "id": 16,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "meal_id": 134,
    "logged_date": "2026-04-23 06:11:23.632",
    "calories": 343,
    "protein": "12.00",
    "carbs": "39.00",
    "fat": "17.70",
    "created_at": "2026-04-23 06:11:23.748388",
    "updated_at": "2026-04-23 06:11:23.748388"
  },
  {
    "id": 17,
    "user_id": "b901bceb-6f5c-4270-988c-c86db8689592",
    "meal_id": 133,
    "logged_date": "2026-04-23 06:11:25.736",
    "calories": 105,
    "protein": "3.80",
    "carbs": "21.40",
    "fat": "0.10",
    "created_at": "2026-04-23 06:11:25.863616",
    "updated_at": "2026-04-23 06:11:25.863616"
  },
  {
    "id": 18,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 50,
    "logged_date": "2026-04-24 09:56:31.28",
    "calories": 345,
    "protein": "52.40",
    "carbs": "33.00",
    "fat": "0.50",
    "created_at": "2026-04-24 09:56:31.326081",
    "updated_at": "2026-04-24 09:56:31.326081"
  },
  {
    "id": 19,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 100,
    "logged_date": "2026-04-24 09:56:40.898",
    "calories": 65,
    "protein": "4.00",
    "carbs": "8.00",
    "fat": "2.50",
    "created_at": "2026-04-24 09:56:40.946505",
    "updated_at": "2026-04-24 09:56:40.946505"
  },
  {
    "id": 20,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 76,
    "logged_date": "2026-04-24 09:56:43.958",
    "calories": 90,
    "protein": "1.50",
    "carbs": "21.00",
    "fat": "0.50",
    "created_at": "2026-04-24 09:56:44.016769",
    "updated_at": "2026-04-24 09:56:44.016769"
  },
  {
    "id": 21,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 275,
    "logged_date": "2026-04-26 09:41:25.91",
    "calories": 552,
    "protein": "43.60",
    "carbs": "62.60",
    "fat": "14.20",
    "created_at": "2026-04-26 09:41:25.983649",
    "updated_at": "2026-04-26 09:41:25.983649"
  },
  {
    "id": 22,
    "user_id": "e954c036-58f6-4d3e-a5ce-1054cd5fc0c4",
    "meal_id": 291,
    "logged_date": "2026-04-26 09:42:06.407",
    "calories": 641,
    "protein": "9.90",
    "carbs": "95.70",
    "fat": "24.40",
    "created_at": "2026-04-26 09:42:06.521912",
    "updated_at": "2026-04-26 09:42:06.521912"
  }
]

<!-- SELECT * FROM meal_generation_logs; -->

No Rows Returned.

<!-- SELECT * FROM api_usage_log; -->

No Rows Returned

<!-- SELECT * FROM meal_cache; -->

No Rows Returned