import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

import { API, uniqueEmail } from "./helpers";

const BACKEND = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../backend");
const PY = path.join(BACKEND, ".venv/bin/python");

function seed(...args: string[]): void {
  // Same local SQLite file as the API server started by playwright.config.ts.
  const env = { ...process.env, APP_ENV: "local", DATABASE_URL: "sqlite:///./e2e_poc.db" };
  execFileSync(PY, ["-m", "app.seed", ...args], { cwd: BACKEND, stdio: "pipe", env });
}

/**
 * [S6] One new location added to the seed data shows on the map and in the passport slots with no code change.
 * Loads data/seed/planted/late_location.json into the running database, reloads, asserts, then removes it.
 */
test("[S6] a location added to the seed appears as a pin and a passport slot", async ({ page }, info) => {
  if (info.project.name !== "desktop-1440") test.skip(true, "data test runs once, on desktop");
  seed("--remove-late");
  try {
    await page.goto("/n/federal-hill");
    await expect(page.getByRole("link", { name: /Late addition test spot/ })).toHaveCount(0);

    seed("--late");
    await page.reload();
    await expect(page.getByRole("link", { name: /Late addition test spot/ }).first()).toBeVisible();

    // Passport shows an (empty) slot for it, named by the location, without a stamp. The passport needs an
    // account (guests see the "waiting" screen), so sign up first; the cookie is shared with the page.
    const signup = await page.request.post(`${API}/api/auth/signup`, {
      data: { email: uniqueEmail(), password: "a-long-test-password", display_name: "S6 Tester" },
    });
    expect(signup.ok(), `signup failed: ${signup.status()}`).toBeTruthy();
    await page.goto("/passport");
    await expect(page.getByText("Late addition test spot").first()).toBeVisible();
  } finally {
    seed("--remove-late");
  }
});
