import { expect, test } from "@playwright/test";

/**
 * [S7] The passport persists. Product decision: there are no accounts, so the passport lives in THIS browser
 * (localStorage), not on a server. It survives a reload and a new tab; a different browser starts empty.
 * (The spec's original "second browser after sign-in" criterion no longer applies without accounts.)
 */
test("[S7] stamps are saved in this browser: they survive a reload and a new tab", async ({ page, context }, info) => {
  if (info.project.name !== "desktop-1440") test.skip(true, "persistence test runs once, on desktop");

  await page.goto("/l/broadway-market");
  await page.getByRole("button", { name: "Collect stamp" }).click();
  await expect(page.getByText("Stamp collected").first()).toBeVisible();

  await page.reload();
  await expect(page.getByText(/Collected on /)).toBeVisible();
  await expect(page.getByRole("link", { name: /Passport, 1 stamp/ })).toBeVisible();

  const tab = await context.newPage();
  await tab.goto("/passport");
  await tab.locator("main").first().waitFor();
  await expect(tab.getByText("Broadway Market").first()).toBeVisible();
  await expect(tab.getByText(/1 of 18/).first()).toBeVisible();
  await tab.close();
});

test("[S7] a different browser starts with an empty passport", async ({ browser }, info) => {
  if (info.project.name !== "desktop-1440") test.skip(true, "persistence test runs once, on desktop");
  const fresh = await browser.newContext();
  const page = await fresh.newPage();
  await page.goto("/passport");
  await page.locator("main").first().waitFor();
  await expect(page.getByText(/0 of 18/).first()).toBeVisible();
  await fresh.close();
});
