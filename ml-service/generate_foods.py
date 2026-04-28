import csv
import random
from datetime import datetime

categories = ["staple", "protein", "vegetable", "side", "breakfast", "snack"]
diet_styles = ["veg", "non_veg", "vegan"]
cuisines = ["indian_north", "indian_south", "indian_regional", "global"]

# Sample base foods
foods_base = [
    ("brown rice", "staple", "veg"),
    ("white rice", "staple", "veg"),
    ("roti", "staple", "veg"),
    ("quinoa", "staple", "vegan"),
    ("moong dal", "protein", "veg"),
    ("chana dal", "protein", "veg"),
    ("rajma", "protein", "veg"),
    ("paneer curry", "protein", "veg"),
    ("grilled chicken", "protein", "non_veg"),
    ("egg curry", "protein", "non_veg"),
    ("palak sabzi", "vegetable", "veg"),
    ("lauki sabzi", "vegetable", "veg"),
    ("bhindi fry", "vegetable", "veg"),
    ("mixed veg curry", "vegetable", "veg"),
    ("cucumber salad", "side", "vegan"),
    ("curd", "side", "veg"),
    ("idli", "breakfast", "veg"),
    ("dosa", "breakfast", "veg"),
    ("poha", "breakfast", "veg"),
    ("oats porridge", "breakfast", "vegan"),
    ("apple", "snack", "vegan"),
    ("banana", "snack", "vegan"),
    ("roasted chana", "snack", "vegan"),
    ("almonds", "snack", "vegan"),
]

def random_macros():
    protein = round(random.uniform(1, 25), 1)
    carbs = round(random.uniform(5, 60), 1)
    fat = round(random.uniform(1, 25), 1)
    calories = int(protein*4 + carbs*4 + fat*9)
    fiber = round(random.uniform(1, 10), 1)
    sugar = round(random.uniform(1, 15), 1)
    sodium = round(random.uniform(5, 200), 1)
    return protein, carbs, fat, calories, fiber, sugar, sodium

rows = []

for i in range(1, 501):
    base = random.choice(foods_base)
    name = f"{base[0]} {random.choice(['', 'deluxe', 'home style', 'light', 'spiced']).strip()}".strip()

    protein, carbs, fat, calories, fiber, sugar, sodium = random_macros()

    row = [
        i,
        name.lower(),
        base[1],
        base[2],
        random.choice(cuisines),
        calories,
        protein,
        carbs,
        fat,
        fiber,
        sugar,
        sodium,
        "various ingredients",
        "https://source.unsplash.com/featured/?food",
        datetime.utcnow().isoformat()
    ]

    rows.append(row)

with open("foods_500.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow([
        "food_id","name","category","diet_style","cuisine",
        "calories","protein_g","carbs_g","fat_g",
        "fiber_g","sugar_g","sodium_mg",
        "ingredients","image_url","created_at"
    ])
    writer.writerows(rows)

print("✅ foods_500.csv generated successfully")