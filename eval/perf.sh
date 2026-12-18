#!/usr/bin/env bash
# S3 (fps) and S4/S8 (Lighthouse) measurements. Starts its own local API (SQLite, never the .env database)
# and Vite dev server, measures, then stops only the processes it started.
set -u
cd "$(dirname "$0")"
ROOT=$(cd .. && pwd)
export APP_ENV=local DATABASE_URL="sqlite:///./perf_poc.db"

(cd "$ROOT/backend" && .venv/bin/python -m app.seed >/dev/null && exec .venv/bin/uvicorn app.main:app --port 8000 --log-level warning) &
API_PID=$!
(cd "$ROOT/frontend" && exec npx vite --port 5173 --strictPort >/dev/null 2>&1) &
UI_PID=$!
trap 'kill $API_PID $UI_PID 2>/dev/null; pkill -P $UI_PID 2>/dev/null' EXIT

for _ in $(seq 1 60); do
  curl -sf http://localhost:8000/api/health >/dev/null && curl -sf http://localhost:5173 >/dev/null && break
  sleep 1
done

node fps_trace.mjs
FPS=$?

LHCI=0
if [ "${SKIP_LHCI:-0}" != "1" ]; then  # SKIP_LHCI=1 bash eval/perf.sh re-measures fps only
  CHROME_PATH=$(node -e "import('@playwright/test').then(m=>console.log(m.chromium.executablePath()))") \
    npx lhci autorun --config=lighthouserc.json
  LHCI=$?
fi

echo "fps exit $FPS, lhci exit $LHCI"
exit $LHCI
