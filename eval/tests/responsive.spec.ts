import { expect, test } from "@playwright/test";

import { expectNoHorizontalOverflow, ROUTES } from "./helpers";

/**
 * [S5] Every screen is usable at 375, 768 and 1440 px with no overlap or cut-off.
 * Automated part: no horizontal overflow, the page is not blank, and a screenshot is saved for the designer to
 * review (eval/artifacts/screens/<project>/). The designer check itself stays manual.
 */
for (const route of ROUTES) {
  test(`[S5] ${route.name} (${route.path}) fits the viewport`, async ({ page }, info) => {
    if (info.project.name === "reduced-motion") test.skip(true, "S5 runs on the three width projects");
    await page.goto(route.path);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("main, [role=main]").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: `artifacts/screens/${info.project.name}/${route.name}.png`,
      fullPage: false,
    });
  });
}

test("[S5] sign-up sheet fits the viewport", async ({ page }, info) => {
  if (info.project.name === "reduced-motion") test.skip(true, "S5 runs on the three width projects");
  await page.goto("/l/broadway-market");
  await page.getByRole("button", { name: "Collect stamp" }).click();
  await expect(page.getByRole("dialog", { name: /sign up/i })).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: `artifacts/screens/${info.project.name}/06-signup-sheet.png` });
});
