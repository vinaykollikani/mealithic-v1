#!/usr/bin/env bash
# One-command local Supabase setup: resets migrations and applies all idempotent seeds.
# Usage: ./database/setup.sh
# Requires: Docker + local Supabase CLI stack (starts it if not running).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if ! docker ps --format '{{.Names}}' | grep -q '^supabase_db_'; then
  echo "Starting local Supabase stack..."
  npx supabase start
fi

echo "Resetting local database with Supabase migrations..."
npx supabase db reset --no-seed

DB_CONTAINER="$(docker ps --format '{{.Names}}' | grep '^supabase_db_' | head -n1)"
if [[ -z "$DB_CONTAINER" ]]; then
  echo "Error: could not find running supabase_db_* container." >&2
  exit 1
fi

for seed in \
  database/seeds/001_conditions_and_rules.sql \
  database/seeds/002_usda_foods.sql \
  database/seeds/003_meal_templates.sql; do
  echo "Applying seed: $seed"
  docker exec -i "$DB_CONTAINER" psql -v ON_ERROR_STOP=1 -U postgres -d postgres < "$seed" >/dev/null
done

echo "Row counts:"
docker exec -i "$DB_CONTAINER" psql -U postgres -d postgres -c \
  "SELECT 'conditions' AS tbl, count(*) FROM public.conditions
   UNION ALL SELECT 'condition_rules', count(*) FROM public.condition_rules
   UNION ALL SELECT 'foods', count(*) FROM public.foods
   UNION ALL SELECT 'meal_templates', count(*) FROM public.meal_templates;"
