import { expect, test } from "@playwright/test";

/**
 * [Journey] The core loop: welcome (/) → globe (/globe) → city → neighborhood → location → stamp → passport.
 * There is no login: a stamp is one tap.
 *
 * UI contract these tests pin down (use these accessible names when building the screens):
 *   Welcome (/)    button "Start exploring" → /globe
 *   Globe (/globe) one button per city named by the city ("Baltimore", "Savannah"...), the dot AND the name
 *                  label are the same button; the earth holds still
 *   City map       one button per neighborhood zone, named by the neighborhood ("Fells Point")
 *   Neighborhood   teaser card links named by the location ("Broadway Market")
 *   Location       button "Collect stamp"; after collecting, the toast "Stamp collected"
 *   Top bar        link "Passport, N stamps" (the count is this browser's passport); nav "Breadcrumb"
 *   Passport       one spread per neighborhood; stamp slots named by the location
 */
test("[S1][Journey] a visitor goes from the welcome page to a collected stamp with no sign-up", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start exploring" }).click();
  await expect(page).toHaveURL(/\/globe$/);
  await page.getByRole("button", { name: "Baltimore", exact: true }).click();
  await expect(page).toHaveURL(/\/city\/baltimore$/);

  await page.getByRole("button", { name: "Fells Point" }).click();
  await expect(page).toHaveURL(/\/n\/fells-point$/);

  await page.getByRole("link", { name: /Broadway Market/ }).first().click();
  await expect(page).toHaveURL(/\/l\/broadway-market$/);

  // One tap: no sheet, no form. The stamp lands straight away.
  await page.getByRole("button", { name: "Collect stamp" }).click();
  await expect(page.getByText("Stamp collected").first()).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Spec rule "suggest next": even after the FIRST stamp the guide points to the nearest uncollected must-see in
  // this neighborhood (Broadway Square waterfront is the closest to Broadway Market). It follows the first cheer.
  await expect(page.locator("[data-guide]")).toContainText(/Broadway Square waterfront/, { timeout: 12_000 });

  await page.getByRole("link", { name: /Passport/ }).click();
  await expect(page).toHaveURL(/\/passport$/);
  await expect(page.getByText("Broadway Market").first()).toBeVisible();
});

test("[S1][Journey] clicking a city's name label opens it, not only the dot", async ({ page }) => {
  await page.goto("/globe");
  const pin = page.getByRole("button", { name: "Baltimore", exact: true });
  await pin.waitFor();
  // The visible label is a child of the same button: click the text itself, away from the dot.
  const label = pin.getByText("Baltimore", { exact: true });
  await expect(label).toBeVisible();
  await label.click();
  await expect(page).toHaveURL(/\/city\/baltimore$/);
});

test("[S1][Journey] there is no login or sign-up anywhere", async ({ page, request }) => {
  const routes = ["/", "/globe", "/city/baltimore", "/n/fells-point", "/l/broadway-market", "/passport", "/design-system"];
  for (const r of routes) {
    await page.goto(r);
    await page.locator("main").first().waitFor();
    await page.waitForTimeout(600);
    const text = (await page.locator("body").innerText()).toLowerCase();
    expect(text, `${r} mentions an account`).not.toMatch(/sign in|sign up|log in|login|create account|your account/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("textbox")).toHaveCount(0); // no email or password fields
  }

  // Backend: the account endpoints are gone.
  const api = process.env.E2E_API_PORT ?? "8000";
  for (const [method, path] of [["POST", "/api/auth/login"], ["POST", "/api/auth/signup"], ["GET", "/api/me"], ["POST", "/api/stamps"], ["GET", "/api/passport"]] as const) {
    const res = await request.fetch(`http://localhost:${api}${path}`, { method });
    expect(res.status(), `${method} ${path} should not exist`).toBe(404);
  }
});

test("[S1][Journey] coming-soon city is a friendly state, not a dead end", async ({ page }) => {
  await page.goto("/globe");
  await page.getByRole("button", { name: "Savannah" }).click();
  await expect(page.getByText(/coming soon/i).first()).toBeVisible();
  // Still on the globe and still able to continue to Baltimore.
  await expect(page).toHaveURL(/\/globe$/);
  await expect(page.getByRole("button", { name: "Baltimore", exact: true })).toBeVisible();
});

test("[S1][Journey] top bar shows the full trail World / Baltimore / Fells Point on every screen size", async ({ page }) => {
  await page.goto("/n/fells-point");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs).toContainText("World");
  await expect(crumbs).toContainText("Baltimore");
  await expect(crumbs).toContainText("Fells Point");
  // All three are really on screen, none squeezed to nothing.
  for (const name of ["World", "Baltimore", "Fells Point"]) {
    const box = await crumbs.getByText(name, { exact: true }).boundingBox();
    expect(box && box.width, `${name} is squeezed out of the breadcrumb`).toBeGreaterThan(20);
  }
});

test("[S1][Journey] the Nearby row uses the extra spots seeded for it, closest first", async ({ page }) => {
  await page.goto("/l/broadway-market");
  const nearby = page.getByRole("heading", { name: "Nearby" }).locator("xpath=following-sibling::ul[1]//a");
  await expect(nearby).toHaveCount(2);
  await expect(nearby.first()).toContainText("Pier Six Pavilion");
});

test("[S1][Journey] Back after in-app navigation shows the previous screen again", async ({ page }) => {
  // Regression: Back used to change the URL while the old scene stayed on screen.
  await page.goto("/city/baltimore");
  await page.getByRole("button", { name: "Fells Point" }).click();
  await expect(page).toHaveURL(/\/n\/fells-point$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/city\/baltimore$/);
  await expect(page.getByRole("button", { name: "Fells Point" })).toBeVisible();
  await expect(page.locator("main")).toHaveCount(1);
});

test("[S1][Journey] Back zooms out one level and deep links work", async ({ page }) => {
  await page.goto("/l/broadway-market");
  await expect(page.getByRole("heading", { name: "Broadway Market" }).first()).toBeVisible();
  await page.goto("/n/fells-point");
  await page.goBack();
  await expect(page).toHaveURL(/\/l\/broadway-market$/);
});

test("[S1][Journey] the earth holds still: Baltimore stays put, in front, with nothing spinning it", async ({ page }) => {
  // Pretend to be a real visitor: automation normally switches idle drift off, which would hide a regression.
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/globe");
  const pin = page.getByRole("button", { name: "Baltimore", exact: true });
  await pin.waitFor();
  await page.waitForTimeout(1500);
  const a = await pin.boundingBox();
  const vp = page.viewportSize()!;
  // In front: the pin sits well inside the screen, not at the rim of the globe.
  expect(a!.x).toBeGreaterThan(vp.width * 0.1);
  expect(a!.x + a!.width).toBeLessThan(vp.width * 0.95);

  // Idle for 8 s (the old drift started after 5 s) and try to drag the globe: nothing moves.
  await page.mouse.move(vp.width / 2, vp.height / 2);
  await page.mouse.down();
  await page.mouse.move(vp.width / 2 - 250, vp.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(8000);
  const b = await pin.boundingBox();
  expect(Math.abs(b!.x - a!.x), "pin moved sideways").toBeLessThan(2);
  expect(Math.abs(b!.y - a!.y), "pin moved vertically").toBeLessThan(2);
});
