#!/usr/bin/env bash
# End-to-end smoke test for PabrikMiMo. Requires MIMO_API_KEY in env.
set -euo pipefail

cd "$(dirname "$0")/.."

if [ -z "${MIMO_API_KEY:-}" ]; then
  echo "MIMO_API_KEY is not set — set it from platform.xiaomimimo.com" >&2
  exit 1
fi

echo "[1/4] Seeding synthetic data..."
python data/seed_synthetic.py

echo "[2/4] Starting API on :8001..."
( cd services/api && uvicorn main:app --host 127.0.0.1 --port 8001 ) &
API_PID=$!
trap "kill $API_PID 2>/dev/null || true" EXIT

# Wait for API
for _ in $(seq 1 20); do
  if curl -sf http://127.0.0.1:8001/healthz >/dev/null; then break; fi
  sleep 0.5
done

echo "[3/4] Healthcheck..."
curl -sf http://127.0.0.1:8001/healthz | python -m json.tool

echo "[4/4] RCA query against seeded JKEI-A3 spike..."
curl -sf -X POST http://127.0.0.1:8001/api/rca/ask \
  -H "Content-Type: application/json" \
  -d '{"question":"Why did Q-PPM on JKEI-A3 spike around day 5?","line_filter":"JKEI-A3","days":14}' \
  | python -m json.tool | head -60

echo "OK."
