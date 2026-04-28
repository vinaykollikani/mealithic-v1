from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import Optional
import joblib
import numpy as np
import os

app = FastAPI(title="Mealithic ML Service", version="1.0.0")

BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH   = os.path.join(BASE_DIR, '..', 'models', 'meal_recommendation.pkl')
ENCODER_PATH = os.path.join(BASE_DIR, '..', 'models', 'label_encoders.pkl')

model = encoders = None
try:
    model    = joblib.load(MODEL_PATH)
    encoders = joblib.load(ENCODER_PATH)
    print(f"✅ ML model loaded")
except Exception as e:
    print(f"⚠️  Model not loaded: {e}")
    print("   Run: cd ml-service/training && python train_model.py")

# Load encoder classes or use safe defaults
if encoders:
    activity_levels = encoders['activity_level'].classes_.tolist() if 'activity_level' in encoders else ['sedentary', 'light', 'moderate', 'active']
    diet_styles     = encoders['diet_style'].classes_.tolist() if 'diet_style' in encoders else ['vegan', 'vegetarian', 'nonveg']
    meal_types      = encoders['meal_type'].classes_.tolist() if 'meal_type' in encoders else ['breakfast', 'lunch', 'dinner', 'snack']
    cuisines        = encoders['cuisine'].classes_.tolist() if 'cuisine' in encoders else ['indian', 'global']
    goals           = encoders['goal'].classes_.tolist() if 'goal' in encoders else ['weight_loss', 'muscle_gain', 'maintain']
else:
    # Safe defaults when model/encoders not loaded
    activity_levels = ['sedentary', 'light', 'moderate', 'active']
    diet_styles     = ['vegan', 'vegetarian', 'nonveg']
    meal_types      = ['breakfast', 'lunch', 'dinner', 'snack']
    cuisines        = ['indian', 'global']
    goals           = ['weight_loss', 'muscle_gain', 'maintain']

class UserFeatures(BaseModel):
    goal:       str   = Field(default='maintain')
    diet_style: Optional[str] = Field(default='vegetarian')

class MealFeatures(BaseModel):
    protein:   float = Field(..., ge=0)
    carbs:     float = Field(..., ge=0)
    fat:       float = Field(..., ge=0)
    fiber:     float = Field(default=0, ge=0)
    calories:  float = Field(..., gt=0)
    sodium:    float = Field(default=0, ge=0)
    meal_type: str   = Field(default='lunch')
    cuisine:   str   = Field(default='global')

class PredictRequest(BaseModel):
    user_features: UserFeatures
    meal_features: MealFeatures

@app.get('/health')
def health():
    return { 'status': 'ok' if model else 'degraded', 'model_loaded': model is not None, 'service': 'mealithic-ml' }

@app.post('/predict-meal-score')
def predict(request: PredictRequest):
    if model is None:
        return { 'preference_score': 0.5, 'source': 'fallback' }
    try:
        mf = request.meal_features
        uf = request.user_features
        features = np.array([[
            mf.protein, mf.carbs, mf.fat, mf.fiber, mf.calories, mf.sodium,
            meal_types.index(mf.meal_type)   if mf.meal_type in meal_types    else 1,
            cuisines.index(mf.cuisine)       if mf.cuisine  in cuisines       else 1,
            goals.index(uf.goal)             if uf.goal     in goals          else 2
        ]])
        prob = model.predict_proba(features)[0]
        return { 'preference_score': round(float(prob[1]) if len(prob) > 1 else 0.5, 3), 'source': 'model' }
    except Exception as e:
        print(f"Prediction error: {e}")
        return { 'preference_score': 0.5, 'source': 'fallback' }