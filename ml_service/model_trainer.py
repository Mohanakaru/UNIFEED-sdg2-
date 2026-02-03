import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
import pickle
import datetime

# 1. Create Synthetic Dataset
# Features: hours_passed (since cooked), is_perishable (1=Yes, 0=No - derived from type)
# Target: is_safe (1=Yes, 0=No)

data = [
    # Non-perishable (e.g., Canned, Dry), last long
    {'hours_passed': 2, 'type': 'dry', 'is_safe': 1},
    {'hours_passed': 24, 'type': 'dry', 'is_safe': 1},
    {'hours_passed': 100, 'type': 'dry', 'is_safe': 1},
    
    # Cooked Meals (Rice, Curry) - Safe < 6-8 hours without fridge, let's say 4 hours for strict safety
    {'hours_passed': 1, 'type': 'cooked', 'is_safe': 1},
    {'hours_passed': 3, 'type': 'cooked', 'is_safe': 1},
    {'hours_passed': 6, 'type': 'cooked', 'is_safe': 0}, # Risk starts
    {'hours_passed': 12, 'type': 'cooked', 'is_safe': 0},
    
    # Fruits/Veg
    {'hours_passed': 10, 'type': 'fresh_produce', 'is_safe': 1},
    {'hours_passed': 48, 'type': 'fresh_produce', 'is_safe': 1},
    {'hours_passed': 120, 'type': 'fresh_produce', 'is_safe': 0}, # 5 days
]

# Generate more data
import random
types = ['dry', 'cooked', 'fresh_produce']
for _ in range(200):
    t = random.choice(types)
    h = random.randint(1, 48)
    
    safe = 1
    if t == 'cooked' and h > 5:
        safe = 0
    elif t == 'fresh_produce' and h > 72:
        safe = 0
    elif t == 'dry' and h > 500: # Very long
        safe = 0
        
    data.append({'hours_passed': h, 'type': t, 'is_safe': safe})

df = pd.DataFrame(data)

# 2. Preprocessing
# One-hot encode 'type'
df = pd.get_dummies(df, columns=['type'])

# Ensure all columns exist (in case random didn't pick one)
for col in ['type_dry', 'type_cooked', 'type_fresh_produce']:
    if col not in df.columns:
        df[col] = 0

X = df.drop('is_safe', axis=1)
y = df['is_safe']

# 3. Train Model
model = RandomForestClassifier(n_estimators=100, random_state=42)
model.fit(X, y)

# 4. Save Model
with open('food_safety_model.pkl', 'wb') as f:
    pickle.dump(model, f)

print("Model trained and saved as food_safety_model.pkl")

def predict_safety(cooked_time_iso, food_type):
    # Load model (in production, load once)
    with open('food_safety_model.pkl', 'rb') as f:
        loaded_model = pickle.load(f)
        
    # Calculate hours passed
    cooked_dt = datetime.datetime.fromisoformat(cooked_time_iso.replace('Z', '+00:00'))
    now = datetime.datetime.now(datetime.timezone.utc)
    # If cooked_dt is naive, assume UTC or local. For now, let's stripping tz to keep simple logic
    if cooked_dt.tzinfo:
        now = datetime.datetime.now(cooked_dt.tzinfo)
        
    diff = now - cooked_dt
    hours_passed = diff.total_seconds() / 3600
    
    # Prepare input vector
    # Structure: [hours_passed, type_cooked, type_dry, type_fresh_produce] (alphabetical order usually by get_dummies)
    # We need to match the X.columns order
    
    # Simple mapping
    input_data = {
        'hours_passed': hours_passed,
        'type_cooked': 1 if food_type == 'cooked' else 0,
        'type_dry': 1 if food_type == 'dry' else 0,
        'type_fresh_produce': 1 if food_type == 'fresh_produce' else 0
    }
    
    # Ensure correct order based on training
    # Hardcoded for this simple example as we know the columns
    features = [input_data['hours_passed']]
    # X.columns would be ['hours_passed', 'type_cooked', 'type_dry', 'type_fresh_produce'] alphabetical?
    # Let's verify: get_dummies sorts columns? No, it appends.
    # To be safe, let's use a DataFrame
    
    input_df = pd.DataFrame([input_data])
    
    # Missing cols fill with 0
    for col in X.columns:
        if col not in input_df.columns:
            input_df[col] = 0
            
    # Reorder
    input_df = input_df[X.columns]
    
    prediction = loaded_model.predict(input_df)[0]
    probability = loaded_model.predict_proba(input_df)[0][1] # Prob of class 1 (Safe)
    
    return {
        "is_safe": bool(prediction),
        "safety_score": float(probability),
        "hours_passed": hours_passed
    }

if __name__ == "__main__":
    # Test
    res = predict_safety("2026-01-30T10:00:00+00:00", "cooked") 
    print(res)
