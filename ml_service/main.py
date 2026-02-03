from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import pickle
import pandas as pd
import datetime
import os

app = FastAPI()

# Input Schema
class FoodItem(BaseModel):
    food_type: str  # 'cooked', 'dry', 'fresh_produce'
    cooked_time: str # ISO 8601 string

# Load Model at Startup
model = None
feature_columns = None

@app.on_event("startup")
def load_model():
    global model, feature_columns
    try:
        if os.path.exists("food_safety_model.pkl"):
            with open("food_safety_model.pkl", "rb") as f:
                model = pickle.load(f)
            # Define columns expected by model (Make sure this matches trainer)
            # In a real app, save columns list with model artifact
            feature_columns = ['hours_passed', 'type_cooked', 'type_dry', 'type_fresh_produce']
            print("Model loaded successfully.")
        else:
            print("Model file not found. Please run model_trainer.py first.")
    except Exception as e:
        print(f"Error loading model: {e}")

@app.post("/predict_safety")
def predict_food_safety(item: FoodItem):
    if not model:
        raise HTTPException(status_code=500, detail="Model not loaded")

    try:
        # Calculate hours passed
        # Handle timezones loosely for MVP
        try:
             cooked_dt = datetime.datetime.fromisoformat(item.cooked_time.replace('Z', '+00:00'))
        except ValueError:
             # Fallback if format is weird
             return {"error": "Invalid date format. Use ISO 8601"}
             
        now = datetime.datetime.now(cooked_dt.tzinfo if cooked_dt.tzinfo else datetime.timezone.utc)
        
        # If input has no tz, assume UTC
        if cooked_dt.tzinfo is None:
            cooked_dt = cooked_dt.replace(tzinfo=datetime.timezone.utc)
            
        diff = now - cooked_dt
        hours_passed = diff.total_seconds() / 3600
        
        if hours_passed < 0:
            return {"error": "Cooked time is in the future"}

        # Prepare Input
        input_data = {
            'hours_passed': hours_passed,
            'type_cooked': 1 if item.food_type == 'cooked' else 0,
            'type_dry': 1 if item.food_type == 'dry' else 0,
            'type_fresh_produce': 1 if item.food_type == 'fresh_produce' else 0
        }
        
        # Create DataFrame
        input_df = pd.DataFrame([input_data])
        
        # Ensure correct column order
        # Align with training columns (feature_columns)
        # Note: In training we did:
        # X = df.drop('is_safe', axis=1)
        # The columns were: 'hours_passed', 'type_cooked', 'type_dry', 'type_fresh_produce'
        # (Assuming get_dummies sorted them or they appeared in that order. 
        # Ideally, we should save column names. For this MVP, we enforce the list.)
        
        for col in feature_columns:
            if col not in input_df.columns:
                input_df[col] = 0
                
        input_df = input_df[feature_columns]

        # Predict
        prediction = model.predict(input_df)[0]
        probability = model.predict_proba(input_df)[0][1]

        return {
            "is_safe": bool(prediction),
            "safety_score": float(probability),
            "details": {
                "hours_since_cooked": round(hours_passed, 2),
                "risk_level": "LOW" if probability > 0.8 else "MEDIUM" if probability > 0.5 else "HIGH"
            }
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def health_check():
    return {"status": "ML Service Running"}
