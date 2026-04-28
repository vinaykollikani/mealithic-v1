import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score
import joblib
import os

def generate_synthetic_data(n=2000):
    np.random.seed(42)
    data = []
    for _ in range(n):
        protein   = np.random.uniform(2, 45)
        carbs     = np.random.uniform(5, 90)
        fat       = np.random.uniform(1, 35)
        fiber     = np.random.uniform(0, 18)
        calories  = np.random.randint(100, 700)
        sodium    = np.random.uniform(0, 800)
        meal_type = np.random.choice(['breakfast', 'lunch', 'dinner', 'snack'])
        cuisine   = np.random.choice(['indian', 'global'])
        goal      = np.random.choice(['weight_loss', 'muscle_gain', 'maintain'])

        nutritious = protein > 15 and calories < 450 and fiber > 3
        low_sodium  = sodium < 400
        goal_match  = (
            (goal == 'weight_loss' and calories < 400) or
            (goal == 'muscle_gain' and protein  > 20) or
            (goal == 'maintain'    and 300 < calories < 550)
        )
        prefer = 1 if (nutritious and low_sodium and goal_match) else 0
        if np.random.random() < 0.10:
            prefer = 1 - prefer   # 10% noise

        data.append({ 'protein': protein, 'carbs': carbs, 'fat': fat, 'fiber': fiber,
                       'calories': calories, 'sodium': sodium, 'meal_type': meal_type,
                       'cuisine': cuisine, 'goal': goal, 'label': prefer })
    return pd.DataFrame(data)

def train():
    print("Generating training data...")
    df = generate_synthetic_data(n=2000)

    le_meal    = LabelEncoder().fit(['breakfast', 'lunch', 'dinner', 'snack'])
    le_cuisine = LabelEncoder().fit(['indian', 'global'])
    le_goal    = LabelEncoder().fit(['weight_loss', 'muscle_gain', 'maintain'])

    df['meal_type_enc'] = le_meal.transform(df['meal_type'])
    df['cuisine_enc']   = le_cuisine.transform(df['cuisine'])
    df['goal_enc']      = le_goal.transform(df['goal'])

    features = ['protein', 'carbs', 'fat', 'fiber', 'calories', 'sodium',
                'meal_type_enc', 'cuisine_enc', 'goal_enc']
    X, y = df[features], df['label']
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    model = RandomForestClassifier(n_estimators=150, max_depth=8, min_samples_leaf=5, random_state=42, n_jobs=-1)
    model.fit(X_train, y_train)

    print(f"Model Accuracy: {accuracy_score(y_test, model.predict(X_test)):.3f}")

    models_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
    os.makedirs(models_dir, exist_ok=True)
    joblib.dump(model, os.path.join(models_dir, 'meal_recommendation.pkl'))
    joblib.dump({'meal_type': le_meal, 'cuisine': le_cuisine, 'goal': le_goal},
                os.path.join(models_dir, 'label_encoders.pkl'))
    print("✅ Model saved to models/meal_recommendation.pkl")

if __name__ == '__main__':
    train()