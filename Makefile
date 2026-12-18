VENV := backend/.venv
PY := $(VENV)/bin/python
RUFF := $(VENV)/bin/ruff

.PHONY: env setup dev test lint data eval db-create db-check db-reset seed seed-check e2e perf

# Browser tests (journey, S5 responsive, S6 data-driven, S7 persistence, S8 keyboard). Starts API + Vite itself.
e2e:
	cd eval && npx playwright test

# fps trace (S3, 4x CPU throttle) and Lighthouse CI (S4 + S8 accessibility, mobile, 3 runs, median).
# The fps step is allowed to fail so Lighthouse still runs; `make eval` shows both results.
perf:
	bash eval/perf.sh

seed:
	cd backend && .venv/bin/python -m app.seed

seed-check:
	$(PY) eval/seed_check.py

env:
	@if [ -f .env ]; then echo ".env already exists."; \
	else cp .env.example .env; echo "Created .env. Edit .env with your Postgres user/password and a database name for this POC."; fi

setup: env
	python3 -m venv $(VENV)
	$(PY) -m pip install -q --upgrade pip
	$(PY) -m pip install -q -r backend/requirements.txt
	cd frontend && npm install

# Postgres must already be running; make does not start any database.
dev:
	@trap 'kill 0' INT TERM EXIT; \
	(cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000) & \
	(cd frontend && npm run dev) & \
	wait

test:
	cd backend && .venv/bin/python -m pytest -q tests ../eval

lint:
	$(RUFF) check --config backend/pyproject.toml backend scripts eval

data:
	$(PY) scripts/generate_data.py

eval:
	$(PY) eval/run_eval.py

db-create:
	$(PY) scripts/db_create.py

db-check:
	$(PY) scripts/db_check.py

db-reset:
	$(PY) scripts/db_reset.py

art:
	python3 scripts/make_art.py
