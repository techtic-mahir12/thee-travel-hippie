import { defineConfig, devices } from "@playwright/test";

// M0 harness. Spec S5 widths: 375 / 768 / 1440. S8: one project runs with OS reduced motion on.
// Tests share one seeded database, so they run serially in one worker.
// Ports are configurable so the suite can run next to a dev server: E2E_UI_PORT=5273 E2E_API_PORT=8200 make e2e
const UI_PORT = process.env.E2E_UI_PORT ?? "5173";
const API_PORT = process.env.E2E_API_PORT ?? "8000";
const UI = `http://localhost:${UI_PORT}`;
const API = `http://localhost:${API_PORT}`;

// The suite seeds and deletes rows, so it always runs on its own local SQLite file, whatever DATABASE_URL
// says in .env (real environment variables win over .env). Never point the e2e suite at a shared database.
const E2E_ENV = { APP_ENV: "local", DATABASE_URL: "sqlite:///./e2e_poc.db" };

export default defineConfig({
  testDir: "./tests",
  outputDir: "./artifacts/pw-output",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [["list"], ["json", { outputFile: "artifacts/playwright.json" }]],
  use: {
    baseURL: UI,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-375",
      use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } },
    },
    {
      name: "tablet-768",
      use: { viewport: { width: 768, height: 1024 }, hasTouch: true },
    },
    {
      name: "desktop-1440",
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: "reduced-motion",
      use: { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" },
    },
  ],
  webServer: [
    {
      // Seed (idempotent) then serve the API on 8000.
      command: `.venv/bin/python -m app.seed && .venv/bin/uvicorn app.main:app --port ${API_PORT}`,
      cwd: "../backend",
      env: E2E_ENV,
      url: `${API}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npm run dev -- --port ${UI_PORT} --strictPort`,
      cwd: "../frontend",
      env: { API_PORT }, // the dev server's /api proxy must point at THIS run's API
      url: UI,
      reuseExistingServer: false, // never reuse a dev server that talks to a different database
      timeout: 60_000,
    },
  ],
});
