import { defineConfig, devices } from "@playwright/test";

// M0 harness. Spec S5 widths: 375 / 768 / 1440. S8: one project runs with OS reduced motion on.
// Tests share one seeded database, so they run serially in one worker.
const UI = "http://localhost:5173";
const API = "http://localhost:8000";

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
      command: ".venv/bin/python -m app.seed && .venv/bin/uvicorn app.main:app --port 8000",
      cwd: "../backend",
      env: E2E_ENV,
      url: `${API}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: "npm run dev -- --port 5173 --strictPort",
      cwd: "../frontend",
      url: UI,
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});
