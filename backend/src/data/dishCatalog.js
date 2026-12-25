'use strict';

// Curated catalog of 36 named dishes (23 Indian, 13 Global) built strictly from
// verified USDA FoodData Central SR Legacy foods (by fdc_id).
// Every ingredient explicitly states its prep_state ('raw' | 'cooked' | 'dry')
// and nutrition is calculated directly from its scaled gram weight.

const DISH_CATALOG = [
  // ═══════════════════════════════════════════════════════════════════════════
  // INDIAN BREAKFASTS (8)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    dish_id: 'ind_bf_besan_jowar_chilla',
    name: 'Besan & Jowar Spinach Chilla',
    meal_type: 'breakfast',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '174288', prep_state: 'dry' },    // Chickpea flour (besan)
      { fdc_id: '168943', prep_state: 'dry' },    // Sorghum flour (jowar)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '172337', prep_state: 'raw' },    // Mustard oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Whisk chickpea flour (besan) and sorghum flour (jowar) with water into a smooth, pourable batter.',
        'Fold in finely chopped cooked spinach.',
        'Brush a hot non-stick tawa with mustard oil, pour a ladle of batter, and cook 2–3 minutes per side until golden.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_moong_atta_chilla',
    name: 'Moong Dal & Whole-Wheat Dosa with Spinach',
    meal_type: 'breakfast',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '174257', prep_state: 'cooked' }, // Mung beans, cooked
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Blend cooked mung beans with whole-wheat flour (atta) and water into a crepe-like batter.',
        'Spread thinly on a warm griddle lightly greased with canola oil.',
        'Top with chopped cooked spinach, fold, and serve hot.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_tofu_atta_paratha',
    name: 'Spiced Tofu & Spinach Whole-Wheat Roti',
    meal_type: 'breakfast',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172475', prep_state: 'raw' },    // Tofu, firm
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Knead whole-wheat flour (atta) with water into a soft dough and roll into rotis; roast on a hot tawa.',
        'Crumble firm tofu and sauté with cooked spinach in canola oil until lightly browned.',
        'Serve the tofu-spinach scramble alongside warm rotis.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_lobia_millet_bowl',
    name: 'Black-Eyed Pea & Millet Upma with Moringa',
    meal_type: 'breakfast',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '173759', prep_state: 'cooked' }, // Black-eyed peas (lobia)
      { fdc_id: '168871', prep_state: 'cooked' }, // Millet, cooked
      { fdc_id: '168417', prep_state: 'cooked' }, // Drumstick leaves (moringa)
      { fdc_id: '170457', prep_state: 'raw' },    // Tomatoes, raw
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Warm cooked millet and cooked black-eyed peas together in a pan.',
        'Stir in cooked drumstick leaves (moringa) and diced raw tomatoes just before serving.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_dahi_oats_guava',
    name: 'Low-Fat Dahi Oats Bowl with Guava',
    meal_type: 'breakfast',
    diet_style: 'veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '170886', prep_state: 'raw' },    // Yogurt, plain, low fat
      { fdc_id: '173904', prep_state: 'dry' },    // Oats, dry (soaked/cooked)
      { fdc_id: '173044', prep_state: 'raw' },    // Guava, raw
    ],
    recipe: {
      prep_time: '10 mins',
      difficulty: 'Easy',
      steps: [
        'Simmer dry oats in water for 5 minutes until tender and let cool slightly.',
        'Swirl in low-fat plain yogurt (dahi) and top with diced fresh guava.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_paneer_atta_roti',
    name: 'Low-Fat Cottage Cheese Bhurji & Whole-Wheat Roti',
    meal_type: 'breakfast',
    diet_style: 'veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '167703', prep_state: 'raw' },    // Cottage cheese 1% (low-fat paneer alt)
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '170457', prep_state: 'raw' },    // Tomatoes, raw
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Knead whole-wheat flour (atta) with water, roll into thin rotis, and cook on a dry tawa.',
        'Warm 1% cottage cheese with diced tomatoes and cooked spinach for a high-protein bhurji.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_eggwhite_roti_bhurji',
    name: 'Egg-White Spinach Bhurji & Whole-Wheat Roti',
    meal_type: 'breakfast',
    diet_style: 'non-veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172183', prep_state: 'raw' },    // Egg white, raw (to be cooked)
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Scramble egg whites with cooked spinach in canola oil over medium heat until set.',
        'Prepare fresh whole-wheat rotis from atta on a tawa and serve together.',
      ],
    },
  },
  {
    dish_id: 'ind_bf_milk_oats_banana',
    name: 'Warm Nonfat Milk Dalia Oats & Banana',
    meal_type: 'breakfast',
    diet_style: 'non-veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '171269', prep_state: 'raw' },    // Nonfat milk
      { fdc_id: '173904', prep_state: 'dry' },    // Oats, dry
      { fdc_id: '173944', prep_state: 'raw' },    // Banana, raw
    ],
    recipe: {
      prep_time: '10 mins',
      difficulty: 'Easy',
      steps: [
        'Simmer dry oats in nonfat milk for 5–6 minutes until creamy.',
        'Top with sliced banana and serve warm.',
      ],
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // INDIAN LUNCHES & DINNERS (12)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    dish_id: 'ind_ln_toor_dal_roti_palak',
    name: 'Toor Dal Tadka, Whole-Wheat Roti & Palak',
    meal_type: 'lunch',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172437', prep_state: 'cooked' }, // Pigeon peas (toor dal), cooked
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach (palak), cooked
      { fdc_id: '172337', prep_state: 'raw' },    // Mustard oil
    ],
    recipe: {
      prep_time: '25 mins',
      difficulty: 'Easy',
      steps: [
        'Simmer cooked toor dal with a light mustard-oil tadka.',
        'Knead whole-wheat flour (atta) with water, roll into rotis, and roast on a tawa.',
        'Serve with warm cooked palak (spinach).',
      ],
    },
  },
  {
    dish_id: 'ind_ln_rajma_chawal_bhindi',
    name: 'Rajma Curry with Brown Rice & Bhindi',
    meal_type: 'lunch',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '175194', prep_state: 'cooked' }, // Kidney beans (rajma), cooked
      { fdc_id: '169704', prep_state: 'cooked' }, // Brown rice, cooked
      { fdc_id: '169261', prep_state: 'cooked' }, // Okra (bhindi), cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Warm cooked kidney beans (rajma) in a light canola-oil gravy.',
        'Serve over steamed brown rice alongside sautéed cooked okra (bhindi).',
      ],
    },
  },
  {
    dish_id: 'ind_ln_chana_jowar_karela',
    name: 'Chana Masala with Jowar Bhakri & Karela',
    meal_type: 'lunch',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '173757', prep_state: 'cooked' }, // Chickpeas (chana), cooked
      { fdc_id: '168943', prep_state: 'dry' },    // Sorghum flour (jowar)
      { fdc_id: '168394', prep_state: 'cooked' }, // Bitter gourd (karela), cooked
      { fdc_id: '171410', prep_state: 'raw' },    // Peanut oil
    ],
    recipe: {
      prep_time: '25 mins',
      difficulty: 'Medium',
      steps: [
        'Knead sorghum flour (jowar) with warm water, pat into bhakris, and roast on a tawa.',
        'Sauté cooked chickpeas and cooked bitter gourd lightly in peanut oil and serve hot.',
      ],
    },
  },
  {
    dish_id: 'ind_ln_dal_rice_lauki_raita',
    name: 'Toor Dal, Brown Rice, Lauki & Dahi',
    meal_type: 'lunch',
    diet_style: 'veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172437', prep_state: 'cooked' }, // Toor dal, cooked
      { fdc_id: '169704', prep_state: 'cooked' }, // Brown rice, cooked
      { fdc_id: '169233', prep_state: 'cooked' }, // Bottle gourd (lauki), cooked
      { fdc_id: '170886', prep_state: 'raw' },    // Low-fat yogurt (dahi)
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Warm cooked toor dal and cooked bottle gourd (lauki) together.',
        'Serve over cooked brown rice with a side bowl of cool low-fat yogurt.',
      ],
    },
  },
  {
    dish_id: 'ind_ln_matar_paneer_roti',
    name: 'Low-Fat Cottage Cheese Matar & Whole-Wheat Roti',
    meal_type: 'lunch',
    diet_style: 'veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '167703', prep_state: 'raw' },    // Cottage cheese 1%
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '170420', prep_state: 'cooked' }, // Green peas (matar), cooked
      { fdc_id: '170459', prep_state: 'raw' },    // Tomato paste, no salt
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Simmer no-salt tomato paste with cooked green peas (matar) and fold in 1% cottage cheese.',
        'Serve with freshly roasted whole-wheat rotis made from atta.',
      ],
    },
  },
  {
    dish_id: 'ind_ln_chicken_jowar_palak',
    name: 'Roasted Chicken Breast, Jowar Roti & Palak',
    meal_type: 'lunch',
    diet_style: 'non-veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '171477', prep_state: 'cooked' }, // Chicken breast, cooked, roasted
      { fdc_id: '168943', prep_state: 'dry' },    // Sorghum flour (jowar)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Prepare jowar rotis from sorghum flour on a hot tawa.',
        'Lightly toss cooked spinach in canola oil and serve with sliced roasted chicken breast.',
      ],
    },
  },
  {
    dish_id: 'ind_ln_tilapia_rice_moringa',
    name: 'Pan-Seared Tilapia, Brown Rice & Moringa',
    meal_type: 'lunch',
    diet_style: 'non-veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '175177', prep_state: 'cooked' }, // Tilapia, cooked
      { fdc_id: '169704', prep_state: 'cooked' }, // Brown rice, cooked
      { fdc_id: '168417', prep_state: 'cooked' }, // Drumstick leaves (moringa), cooked
      { fdc_id: '172337', prep_state: 'raw' },    // Mustard oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Warm cooked tilapia in a light mustard-oil pan glaze.',
        'Serve with cooked brown rice and sautéed cooked moringa leaves.',
      ],
    },
  },
  {
    dish_id: 'ind_dn_masoor_makki_palak',
    name: 'Masoor Dal with Makki Roti & Palak',
    meal_type: 'dinner',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172421', prep_state: 'cooked' }, // Lentils (masoor), cooked
      { fdc_id: '169697', prep_state: 'dry' },    // Yellow cornmeal (makki)
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '172337', prep_state: 'raw' },    // Mustard oil
    ],
    recipe: {
      prep_time: '25 mins',
      difficulty: 'Medium',
      steps: [
        'Knead whole-grain cornmeal (makki) with warm water and roast flatbreads on a tawa brushed with mustard oil.',
        'Serve with warm cooked lentils (masoor dal) and cooked spinach.',
      ],
    },
  },
  {
    dish_id: 'ind_dn_moong_roti_lauki',
    name: 'Moong Dal, Whole-Wheat Roti & Lauki Sabzi',
    meal_type: 'dinner',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '174257', prep_state: 'cooked' }, // Mung beans, cooked
      { fdc_id: '168893', prep_state: 'dry' },    // Whole-wheat flour (atta)
      { fdc_id: '169233', prep_state: 'cooked' }, // Bottle gourd (lauki), cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Lightly sauté cooked bottle gourd (lauki) in canola oil.',
        'Serve with cooked moong dal and fresh whole-wheat rotis.',
      ],
    },
  },
  {
    dish_id: 'ind_dn_split_pea_rice_okra',
    name: 'Chana Dal, Brown Rice & Bhindi Stir-Fry',
    meal_type: 'dinner',
    diet_style: 'veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172429', prep_state: 'cooked' }, // Split peas (chana dal), cooked
      { fdc_id: '169704', prep_state: 'cooked' }, // Brown rice, cooked
      { fdc_id: '169261', prep_state: 'cooked' }, // Okra (bhindi), cooked
      { fdc_id: '172337', prep_state: 'raw' },    // Mustard oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Toss cooked okra in mustard oil over medium heat for 4 minutes.',
        'Serve alongside warm cooked split-pea dal and brown rice.',
      ],
    },
  },
  {
    dish_id: 'ind_dn_cod_rice_cabbage',
    name: 'Herbed Cod, Brown Rice & Cabbage Sabzi',
    meal_type: 'dinner',
    diet_style: 'non-veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '171956', prep_state: 'cooked' }, // Cod, cooked
      { fdc_id: '169704', prep_state: 'cooked' }, // Brown rice, cooked
      { fdc_id: '169976', prep_state: 'cooked' }, // Cabbage, cooked
      { fdc_id: '172336', prep_state: 'raw' },    // Canola oil
    ],
    recipe: {
      prep_time: '20 mins',
      difficulty: 'Easy',
      steps: [
        'Sauté cooked cabbage lightly in canola oil.',
        'Serve with cooked cod fillet and steamed brown rice.',
      ],
    },
  },
  {
    dish_id: 'ind_dn_toor_potato_lauki',
    name: 'Toor Dal, Boiled Potato Masala & Lauki',
    meal_type: 'dinner',
    diet_style: 'non-veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '172437', prep_state: 'cooked' }, // Toor dal, cooked
      { fdc_id: '170438', prep_state: 'cooked' }, // Potatoes, boiled in skin
      { fdc_id: '169233', prep_state: 'cooked' }, // Lauki, cooked
      { fdc_id: '172337', prep_state: 'raw' },    // Mustard oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Cube boiled potatoes and toss with cooked lauki in mustard oil.',
        'Serve hot alongside cooked toor dal.',
      ],
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // INDIAN SNACKS (3)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    dish_id: 'ind_sn_guava_pistachio',
    name: 'Fresh Guava & Roasted Pistachios',
    meal_type: 'mid_morning_snack',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '170185', prep_state: 'raw' },    // Pistachios, dry roasted, no salt
      { fdc_id: '173044', prep_state: 'raw' },    // Guava, raw
    ],
    recipe: {
      prep_time: '5 mins',
      difficulty: 'Easy',
      steps: ['Slice fresh guava and serve with unsalted dry-roasted pistachios.'],
    },
  },
  {
    dish_id: 'ind_sn_peanut_sweet_potato',
    name: 'Roasted Sweet Potato Chaat with Peanuts',
    meal_type: 'evening_snack',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '173806', prep_state: 'raw' },    // Peanuts, dry-roasted, no salt
      { fdc_id: '168483', prep_state: 'cooked' }, // Sweet potato, baked
      { fdc_id: '169997', prep_state: 'raw' },    // Cilantro leaves, raw
    ],
    recipe: {
      prep_time: '10 mins',
      difficulty: 'Easy',
      steps: [
        'Cube baked sweet potato and toss with chopped fresh cilantro.',
        'Top with dry-roasted unsalted peanuts for crunch.',
      ],
    },
  },
  {
    dish_id: 'ind_sn_dahi_pomegranate',
    name: 'Low-Fat Dahi & Pomegranate Cup',
    meal_type: 'post_dinner_snack',
    diet_style: 'veg',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '170886', prep_state: 'raw' },    // Low-fat yogurt (dahi)
      { fdc_id: '169134', prep_state: 'raw' },    // Pomegranate, raw
    ],
    recipe: {
      prep_time: '5 mins',
      difficulty: 'Easy',
      steps: ['Spoon low-fat yogurt into a bowl and scatter fresh pomegranate arils on top.'],
    },
  },

  // ═══════════════════════════════════════════════════════════════════════════
  // GLOBAL BREAKFASTS, LUNCHES, DINNERS & SNACKS (13)
  // ═══════════════════════════════════════════════════════════════════════════
  {
    dish_id: 'glb_bf_soymilk_oats_apricot',
    name: 'Soymilk Oatmeal with Dried Apricots',
    meal_type: 'breakfast',
    diet_style: 'vegan',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '172446', prep_state: 'raw' },    // Soymilk, unfortified
      { fdc_id: '173904', prep_state: 'dry' },    // Oats, dry
      { fdc_id: '173941', prep_state: 'dry' },    // Dried apricots
    ],
    recipe: {
      prep_time: '10 mins',
      difficulty: 'Easy',
      steps: [
        'Simmer dry oats in unfortified soymilk for 5 minutes until creamy.',
        'Fold in chopped dried apricots and serve warm.',
      ],
    },
  },
  {
    dish_id: 'glb_bf_greek_yogurt_oats_berries',
    name: 'Greek Yogurt Oats Bowl with Raspberries',
    meal_type: 'breakfast',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '170894', prep_state: 'raw' },    // Greek yogurt, plain, nonfat
      { fdc_id: '173904', prep_state: 'dry' },    // Oats, dry
      { fdc_id: '167755', prep_state: 'raw' },    // Raspberries, raw
    ],
    recipe: {
      prep_time: '10 mins',
      difficulty: 'Easy',
      steps: [
        'Cook dry oats in water for 5 minutes and let cool slightly.',
        'Top with nonfat plain Greek yogurt and fresh raspberries.',
      ],
    },
  },
  {
    dish_id: 'glb_bf_eggwhite_toast_avocado',
    name: 'Egg-White Spinach Scramble on Whole-Wheat Toast',
    meal_type: 'breakfast',
    diet_style: 'non-veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '172183', prep_state: 'raw' },    // Egg white, raw (to be cooked)
      { fdc_id: '172688', prep_state: 'raw' },    // Whole-wheat bread
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '171705', prep_state: 'raw' },    // Avocado, raw
    ],
    recipe: {
      prep_time: '12 mins',
      difficulty: 'Easy',
      steps: [
        'Scramble egg whites with cooked spinach in a non-stick skillet.',
        'Toast whole-wheat bread, top with sliced avocado and the egg-white scramble.',
      ],
    },
  },
  {
    dish_id: 'glb_ln_white_bean_potato_spinach',
    name: 'White Bean, Baked Potato & Spinach Skillet',
    meal_type: 'lunch',
    diet_style: 'vegan',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '175203', prep_state: 'cooked' }, // White beans, cooked
      { fdc_id: '170093', prep_state: 'cooked' }, // Baked potato, flesh & skin
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '171413', prep_state: 'raw' },    // Olive oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Cube baked potato and warm in olive oil with cooked white beans and cooked spinach.',
      ],
    },
  },
  {
    dish_id: 'glb_ln_lentil_ww_pasta_marinara',
    name: 'Whole-Wheat Pasta with Lentils & No-Salt Tomato Sauce',
    meal_type: 'lunch',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '172421', prep_state: 'cooked' }, // Lentils, cooked
      { fdc_id: '168910', prep_state: 'cooked' }, // Whole-wheat pasta, cooked
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '170459', prep_state: 'raw' },    // Tomato paste, no salt
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Thin no-salt tomato paste with a splash of pasta water and simmer with cooked lentils.',
        'Toss with cooked whole-wheat pasta and cooked spinach.',
      ],
    },
  },
  {
    dish_id: 'glb_ln_tuna_potato_spinach',
    name: 'Mediterranean Tuna, Baked Potato & Spinach Plate',
    meal_type: 'lunch',
    diet_style: 'non-veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '171986', prep_state: 'cooked' }, // Light tuna, canned in water, no salt
      { fdc_id: '170093', prep_state: 'cooked' }, // Baked potato
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
      { fdc_id: '171413', prep_state: 'raw' },    // Olive oil
    ],
    recipe: {
      prep_time: '12 mins',
      difficulty: 'Easy',
      steps: [
        'Flake drained no-salt tuna over a warm baked potato and cooked spinach.',
        'Drizzle with extra-virgin olive oil before serving.',
      ],
    },
  },
  {
    dish_id: 'glb_ln_turkey_quinoa_mushrooms',
    name: 'Roasted Turkey Breast, Quinoa & Mushroom Bowl',
    meal_type: 'lunch',
    diet_style: 'non-veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '174516', prep_state: 'cooked' }, // Turkey breast, roasted
      { fdc_id: '168917', prep_state: 'cooked' }, // Quinoa, cooked
      { fdc_id: '169252', prep_state: 'cooked' }, // Mushrooms, cooked
      { fdc_id: '171413', prep_state: 'raw' },    // Olive oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Toss cooked quinoa and cooked mushrooms with olive oil.',
        'Top with sliced roasted turkey breast.',
      ],
    },
  },
  {
    dish_id: 'glb_dn_lima_sweetpotato_mushrooms',
    name: 'Lima Bean, Sweet Potato & Mushroom Roast',
    meal_type: 'dinner',
    diet_style: 'vegan',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '174253', prep_state: 'cooked' }, // Lima beans, cooked
      { fdc_id: '168483', prep_state: 'cooked' }, // Sweet potato, baked
      { fdc_id: '169252', prep_state: 'cooked' }, // Mushrooms, cooked
      { fdc_id: '171413', prep_state: 'raw' },    // Olive oil
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Warm baked sweet potato, cooked lima beans, and cooked mushrooms in olive oil until fragrant.',
      ],
    },
  },
  {
    dish_id: 'glb_dn_blackbean_bulgur_beets',
    name: 'Black Bean, Bulgur & Roasted Beet Bowl',
    meal_type: 'dinner',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '173735', prep_state: 'cooked' }, // Black beans, cooked
      { fdc_id: '170287', prep_state: 'cooked' }, // Bulgur, cooked
      { fdc_id: '169146', prep_state: 'cooked' }, // Beets, cooked
      { fdc_id: '171705', prep_state: 'raw' },    // Avocado, raw
    ],
    recipe: {
      prep_time: '12 mins',
      difficulty: 'Easy',
      steps: [
        'Layer cooked bulgur with cooked black beans, diced cooked beets, and sliced avocado.',
      ],
    },
  },
  {
    dish_id: 'glb_dn_salmon_sweetpotato_spinach',
    name: 'Wild Salmon, Sweet Potato & Spinach Plate',
    meal_type: 'dinner',
    diet_style: 'non-veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '171998', prep_state: 'cooked' }, // Wild Atlantic salmon, cooked
      { fdc_id: '168483', prep_state: 'cooked' }, // Sweet potato, baked
      { fdc_id: '168463', prep_state: 'cooked' }, // Spinach, cooked
    ],
    recipe: {
      prep_time: '15 mins',
      difficulty: 'Easy',
      steps: [
        'Serve baked sweet potato and warm cooked spinach alongside dry-heat cooked wild salmon.',
      ],
    },
  },
  {
    dish_id: 'glb_sn_pistachio_apricot',
    name: 'Pistachio & Dried Apricot Trail Mix',
    meal_type: 'mid_morning_snack',
    diet_style: 'vegan',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '170185', prep_state: 'raw' },    // Pistachios, dry roasted
      { fdc_id: '173941', prep_state: 'dry' },    // Dried apricots
    ],
    recipe: {
      prep_time: '2 mins',
      difficulty: 'Easy',
      steps: ['Combine unsalted dry-roasted pistachios with chopped dried apricots.'],
    },
  },
  {
    dish_id: 'glb_sn_yogurt_figs',
    name: 'Greek Yogurt & Dried Fig Parfait',
    meal_type: 'evening_snack',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '170894', prep_state: 'raw' },    // Greek yogurt, nonfat
      { fdc_id: '174665', prep_state: 'dry' },    // Figs, dried
    ],
    recipe: {
      prep_time: '3 mins',
      difficulty: 'Easy',
      steps: ['Slice dried figs over a bowl of plain nonfat Greek yogurt.'],
    },
  },
  {
    dish_id: 'glb_sn_walnut_banana',
    name: 'Walnuts & Sliced Banana Snack',
    meal_type: 'post_dinner_snack',
    diet_style: 'non-veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '170187', prep_state: 'raw' },    // Walnuts, raw
      { fdc_id: '173944', prep_state: 'raw' },    // Banana, raw
    ],
    recipe: {
      prep_time: '2 mins',
      difficulty: 'Easy',
      steps: ['Slice a ripe banana and serve with walnut halves.'],
    },
  },
  {
    dish_id: 'glb_ln_cottage_quinoa_beets',
    name: 'Low-Fat Cottage Cheese, Quinoa & Roasted Beets',
    meal_type: 'lunch',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '167703', prep_state: 'raw' },    // Cottage cheese 1%
      { fdc_id: '168917', prep_state: 'cooked' }, // Quinoa, cooked
      { fdc_id: '169146', prep_state: 'cooked' }, // Beets, cooked
      { fdc_id: '171413', prep_state: 'raw' },    // Olive oil
    ],
    recipe: {
      prep_time: '12 mins',
      difficulty: 'Easy',
      steps: ['Toss cooked quinoa and diced cooked beets with olive oil and top with 1% cottage cheese.'],
    },
  },
  {
    dish_id: 'glb_dn_tofu_potato_broccoli',
    name: 'Pan-Seared Tofu, Baked Potato & Broccoli',
    meal_type: 'dinner',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '172475', prep_state: 'raw' },    // Tofu, firm
      { fdc_id: '170093', prep_state: 'cooked' }, // Baked potato
      { fdc_id: '169967', prep_state: 'cooked' }, // Broccoli, cooked
      { fdc_id: '171413', prep_state: 'raw' },    // Olive oil
    ],
    recipe: {
      prep_time: '18 mins',
      difficulty: 'Easy',
      steps: ['Sear cubed firm tofu in olive oil until crisp and serve with baked potato and steamed broccoli.'],
    },
  },
  {
    dish_id: 'ind_sn_almond_dates',
    name: 'Almonds & Medjool Dates Energy Snack',
    meal_type: 'mid_morning_snack',
    diet_style: 'vegan',
    cuisine: 'indian',
    ingredients: [
      { fdc_id: '170567', prep_state: 'raw' },    // Almonds, raw
      { fdc_id: '168191', prep_state: 'dry' },    // Medjool dates
    ],
    recipe: {
      prep_time: '2 mins',
      difficulty: 'Easy',
      steps: ['Serve whole raw almonds alongside pitted Medjool dates.'],
    },
  },
  {
    dish_id: 'glb_sn_sunflower_prunes',
    name: 'Sunflower Seeds & Dried Prunes Snack',
    meal_type: 'evening_snack',
    diet_style: 'veg',
    cuisine: 'global',
    ingredients: [
      { fdc_id: '170563', prep_state: 'raw' },    // Sunflower seeds, dry roasted
      { fdc_id: '168162', prep_state: 'dry' },    // Dried prunes
    ],
    recipe: {
      prep_time: '2 mins',
      difficulty: 'Easy',
      steps: ['Combine unsalted dry-roasted sunflower seeds with dried prunes.'],
    },
  },
];

module.exports = { DISH_CATALOG };
