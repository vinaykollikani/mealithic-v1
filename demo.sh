#!/usr/bin/env bash
# One-command local demo setup from a fresh clone (works without GROQ_API_KEY).
# Usage: ./demo.sh [--no-start]
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_ROOT"

NO_START="${1:-}"

for cmd in docker node npm python3; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: '$cmd' is required but not installed." >&2
    exit 1
  fi
done

echo "[1/6] Installing Node.js dependencies..."
[[ -d backend/node_modules ]] || (cd backend && npm install --no-audit --no-fund)
[[ -d frontend/node_modules ]] || (cd frontend && npm install --no-audit --no-fund)

echo "[2/6] Setting up Python ML service..."
if [[ ! -d ml-service/venv ]]; then
  python3 -m venv ml-service/venv
  ./ml-service/venv/bin/pip install -q -r ml-service/requirements.txt
fi
if [[ ! -f ml-service/models/meal_recommendation.pkl ]]; then
  (cd ml-service && ./venv/bin/python training/train_model.py)
fi

echo "[3/6] Starting local Supabase, running migrations & seeds..."
./database/setup.sh

echo "[4/6] Configuring local environment files from Supabase..."
eval "$(npx supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY|JWT_SECRET|DB_URL)=')"

if [[ ! -f backend/.env ]]; then
  cat > backend/.env <<EOF
NODE_ENV=development
PORT=5001
SUPABASE_URL=${API_URL}
SUPABASE_ANON_KEY=${ANON_KEY}
SUPABASE_SERVICE_ROLE_KEY=${SERVICE_ROLE_KEY}
SUPABASE_JWT_SECRET=${JWT_SECRET}
DATABASE_URL=${DB_URL}
ML_SERVICE_URL=http://127.0.0.1:8000
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
EOF
  echo "Created backend/.env"
fi

if [[ ! -f frontend/.env.local ]]; then
  cat > frontend/.env.local <<EOF
NEXT_PUBLIC_SUPABASE_URL=${API_URL}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${ANON_KEY}
NEXT_PUBLIC_API_URL=http://127.0.0.1:5001/api
EOF
  echo "Created frontend/.env.local"
fi

echo "[5/6] Creating demo user (demo@mealithic.local / DemoPass123!) and 7-day plan..."
node database/seed_demo_user.js

echo "[6/6] Building frontend..."
(cd frontend && npm run build)

if [[ "$NO_START" == "--no-start" ]]; then
  echo "Setup complete (--no-start)."
  exit 0
fi

echo "Starting ML service (:8000), Backend (:5001), and Frontend (:3000)..."
cleanup() {
  echo "Stopping services..."
  kill "${ML_PID:-}" "${BE_PID:-}" "${FE_PID:-}" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

(cd ml-service && ./venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000) &
ML_PID=$!
(cd backend && node src/app.js) &
BE_PID=$!
(cd frontend && npx next start -H 127.0.0.1 -p 3000) &
FE_PID=$!

echo ""
echo "Mealithic is running:"
echo "  Frontend : http://127.0.0.1:3000"
echo "  Backend  : http://127.0.0.1:5001/health"
echo "  ML       : http://127.0.0.1:8000/health"
echo "  Demo     : demo@mealithic.local / DemoPass123!"
echo "Press Ctrl+C to stop."
wait
