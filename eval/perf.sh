#!/usr/bin/env bash
# S3 (fps) and S4/S8 (Lighthouse) measurements. Starts its own local API (SQLite, never the .env database)
# and Vite dev server, measures, then stops only the processes it started.
set -u
cd "$(dirname "$0")"
ROOT=$(cd .. && pwd)
# Own ports so it never clashes with (or measures) a dev server you have running.
API_PORT=${PERF_API_PORT:-8210}
UI_PORT=${PERF_UI_PORT:-5210}
export APP_ENV=local DATABASE_URL="sqlite:///./perf_poc.db" API_PORT UI_URL="http://localhost:$UI_PORT"

(cd "$ROOT/backend" && .venv/bin/python -m app.seed >/dev/null && exec .venv/bin/uvicorn app.main:app --port $API_PORT --log-level warning) &
API_PID=$!
(cd "$ROOT/frontend" && exec npx vite --port $UI_PORT --strictPort >/dev/null 2>&1) &
UI_PID=$!
trap 'kill $API_PID $UI_PID 2>/dev/null; pkill -P $UI_PID 2>/dev/null' EXIT

for _ in $(seq 1 60); do
  curl -sf http://localhost:$API_PORT/api/health >/dev/null && curl -sf http://localhost:$UI_PORT >/dev/null && break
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
