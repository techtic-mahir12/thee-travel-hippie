import { expect, test } from "@playwright/test";

import { signUpFromSheet, uniqueEmail } from "./helpers";

/**
 * [Journey] The core loop from the spec: welcome → globe → city → neighborhood → location → stamp → passport.
 * Written BEFORE the screens (CLAUDE.md rule 1), so it is red until each module lands.
 *
 * UI contract this test pins down (use these accessible names when building the screens):
 *   Welcome        button "Start exploring"
 *   Globe          button "Baltimore" (focusable pin); coming-soon pins: button "Savannah" etc.
 *   City map       one button per neighborhood zone, named by the neighborhood ("Fells Point")
 *   Neighborhood   teaser card links named by the location ("Broadway Market")
 *   Location       button "Collect stamp"; after collecting, text "Stamp collected" (toast)
 *   Sign-up sheet  dialog "Sign up" with fields Name, Email, Password and button "Create account"
 *   Top bar        link "Passport" (shows the stamp count); breadcrumb nav "Breadcrumb"
 *   Passport       heading with the neighborhood name; stamp slot named by the location
 */
test("[S1][Journey] a guest goes from landing to a collected stamp and sees it in the passport", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start exploring" }).click();
  await expect(page).toHaveURL(/\/globe$/);

  await page.getByRole("button", { name: "Baltimore" }).click();
  await expect(page).toHaveURL(/\/city\/baltimore$/);

  await page.getByRole("button", { name: "Fells Point" }).click();
  await expect(page).toHaveURL(/\/n\/fells-point$/);

  await page.getByRole("link", { name: /Broadway Market/ }).first().click();
  await expect(page).toHaveURL(/\/l\/broadway-market$/);

  // Guest taps the stamp: the sign-up sheet appears first, then the stamp lands.
  await page.getByRole("button", { name: "Collect stamp" }).click();
  await signUpFromSheet(page, uniqueEmail());
  await expect(page.getByText("Stamp collected").first()).toBeVisible();

  // Spec rule "suggest next": even after the FIRST stamp the guide points to the nearest uncollected must-see in
  // this neighborhood (Broadway Square waterfront is the closest to Broadway Market). It follows the first cheer.
  await expect(page.locator("[data-guide]")).toContainText(/Broadway Square waterfront/, { timeout: 12_000 });

  await page.getByRole("link", { name: /Passport/ }).click();
  await expect(page).toHaveURL(/\/passport$/);
  await expect(page.getByText("Broadway Market").first()).toBeVisible();
});

test("[S1][Journey] coming-soon city is a friendly state, not a dead end", async ({ page }) => {
  await page.goto("/globe");
  await page.getByRole("button", { name: "Savannah" }).click();
  await expect(page.getByText(/coming soon/i).first()).toBeVisible();
  // Still on the globe and still able to continue to Baltimore.
  await expect(page).toHaveURL(/\/globe$/);
  await expect(page.getByRole("button", { name: "Baltimore" })).toBeVisible();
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
