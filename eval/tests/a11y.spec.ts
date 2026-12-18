import { expect, test } from "@playwright/test";

import { tabTo, uniqueEmail } from "./helpers";

/**
 * [S8] The full journey is possible by keyboard, with OS reduced motion on (project "reduced-motion").
 * Lighthouse accessibility (>= 90) is scored separately by `make perf` (eval/lighthouserc.json).
 */
test("[S8] keyboard only: the full journey from welcome to a stamp in the passport", async ({ page }, info) => {
  if (info.project.name !== "reduced-motion") test.skip(true, "keyboard run uses the reduced-motion project");

  await page.goto("/");
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);

  await tabTo(page, "Start exploring");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/globe$/);

  await tabTo(page, /^Baltimore/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/city\/baltimore$/);

  await tabTo(page, /^Fells Point/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/n\/fells-point$/);

  await tabTo(page, /Broadway Market/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/l\/broadway-market$/);

  await tabTo(page, "Collect stamp");
  await expect(page.getByRole("button", { name: "Collect stamp" })).toBeFocused();
  await page.keyboard.press("Enter");

  // Guest: the sign-up sheet opens with focus inside it; fill it with the keyboard only.
  const sheet = page.getByRole("dialog", { name: /sign up/i });
  await expect(sheet).toBeVisible();
  await tabTo(page, "Name");
  await page.keyboard.type("Keyboard Traveler");
  await tabTo(page, "Email");
  await page.keyboard.type(uniqueEmail());
  await tabTo(page, "Password");
  await page.keyboard.type("a-long-test-password");
  await tabTo(page, "Create account");
  await page.keyboard.press("Enter");
  await expect(sheet).toBeHidden();
  await expect(page.getByText("Stamp collected").first()).toBeVisible();

  // Open the passport from the top bar and turn a page, still keyboard only.
  await tabTo(page, /^Passport, 1 stamp/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/passport$/);
  await expect(page.getByText("Broadway Market").first()).toBeVisible();
  await tabTo(page, "Next page");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Previous page" })).toBeEnabled();
});

test("[S8] reduced motion: no long-running transforms on the welcome screen", async ({ page }, info) => {
  if (info.project.name !== "reduced-motion") test.skip(true, "uses the reduced-motion project");
  await page.goto("/");
  // Reduced motion must switch transitions to fades: no CSS animation may run longer than 1s on the page.
  const longAnimations = await page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => {
        const t = a.effect?.getComputedTiming();
        const name = (a as CSSAnimation).animationName ?? "";
        return t && typeof t.duration === "number" && t.duration > 1000 && !/fade/i.test(name);
      })
      .map((a) => (a as CSSAnimation).animationName),
  );
  expect(longAnimations).toEqual([]);
});
