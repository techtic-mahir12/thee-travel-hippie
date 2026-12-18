import { expect, Page } from "@playwright/test";

export const API = "http://localhost:8000";

/** Routes the app must serve (spec: every level is a route). */
export const ROUTES = [
  { path: "/", name: "01-welcome" },
  { path: "/globe", name: "02-globe" },
  { path: "/city/baltimore", name: "03-city" },
  { path: "/n/fells-point", name: "04-neighborhood" },
  { path: "/l/broadway-market", name: "05-location" },
  // Planted cases (spec): very long name/description, and a location with no hero image.
  { path: "/l/frederick-douglass-isaac-myers-maritime-park", name: "05b-location-long-text" },
  { path: "/l/domino-sugars-sign-view", name: "05c-location-no-image" },
  { path: "/passport", name: "07-passport" },
  { path: "/design-system", name: "08-design-system" },
];

export function uniqueEmail(): string {
  // example.com: the API's email validator (correctly) rejects reserved domains such as .test on sign-up.
  return `tester+${Date.now()}${Math.floor(Math.random() * 1e4)}@example.com`;
}

/** True when nothing is wider than the viewport (no cut-off or sideways scroll). */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `page is ${scrollWidth}px wide in a ${innerWidth}px viewport`).toBeLessThanOrEqual(innerWidth);
}

/** Press Tab until the focused element's accessible name matches (keyboard-only navigation, S8). */
export async function tabTo(page: Page, name: RegExp | string, maxTabs = 60): Promise<void> {
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return "";
      return el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || "";
    });
    const hit = typeof name === "string" ? label.trim() === name : name.test(label);
    if (hit) return;
  }
  throw new Error(`Could not reach "${name}" with the keyboard in ${maxTabs} Tab presses`);
}

/**
 * Signs a guest up from the sign-up sheet. Contract with the UI (M8/M5): a dialog named "Sign up"
 * with labelled Name, Email and Password fields and a "Create account" button.
 */
export async function signUpFromSheet(page: Page, email: string): Promise<void> {
  const sheet = page.getByRole("dialog", { name: /sign up/i });
  await expect(sheet).toBeVisible();
  await sheet.getByLabel("Name").fill("Test Traveler");
  await sheet.getByLabel("Email").fill(email);
  await sheet.getByLabel("Password").fill("a-long-test-password");
  await sheet.getByRole("button", { name: "Create account" }).click();
  await expect(sheet).toBeHidden();
}
