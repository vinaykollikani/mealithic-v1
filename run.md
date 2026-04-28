## Terminal 1 — Backend:

```
cd mealithic/backend
npm run dev
```
- Expected: Mealithic backend running on port 5000

## Terminal 2 — ML Service:

```
cd mealithic/ml-service
source venv/bin/activate

cd training && python train_model.py && cd ..
uvicorn app.main:app --reload --port 8000
```
- venv\Scripts\activate         # Windows
- Expected: ML model loaded successfully

## Terminal 3 — Frontend:

```
cd mealithic/frontend
npm run dev
```
- Expected: Local: http://localhost:3000