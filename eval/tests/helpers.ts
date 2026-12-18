import { expect, Page } from "@playwright/test";

export const API = `http://localhost:${process.env.E2E_API_PORT ?? "8000"}`;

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

/**
 * Spec M7: "the guide never blocks a button". Returns what the guide covers inside <main>:
 * - the visible speech bubble must not overlap any control or block of text;
 * - Mabel herself must not overlap any control or text either (she ducks to a slim edge tab instead).
 * Map artwork inside <svg> is excluded (maps are interactive edge to edge and can be panned).
 */
export async function guideOverlaps(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const controls = 'a[href], button, input, select, textarea, [role="button"]';
    const text = "p, h1, h2, h3, dt, dd, label";
    const main = document.getElementById("main");
    if (!main) return [];
    const onScreen = (r: DOMRect) =>
      r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    const hit = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()} "${((el as HTMLElement).innerText || el.getAttribute("aria-label") || "").trim().slice(0, 40)}"`;
    const check = (box: DOMRect, selector: string, who: string) =>
      [...main.querySelectorAll(selector)]
        .filter((el) => !el.closest("svg") && getComputedStyle(el).visibility !== "hidden")
        .filter((el) => onScreen(el.getBoundingClientRect()) && hit(box, el.getBoundingClientRect()))
        .map((el) => `${who} covers ${describe(el)}`);

    const out: string[] = [];
    const bubble = document.querySelector("[data-guide-bubble]");
    if (bubble && getComputedStyle(bubble).visibility !== "hidden") {
      out.push(...check(bubble.getBoundingClientRect(), `${controls}, ${text}`, "bubble"));
    }
    const character = document.querySelector("[data-guide-character]");
    if (character) out.push(...check(character.getBoundingClientRect(), `${controls}, ${text}`, "Mabel"));
    const tab = document.querySelector("[data-guide-tab]");
    if (tab) out.push(...check(tab.getBoundingClientRect(), `${controls}, ${text}`, "guide tab"));
    return out;
  });
}

/** Press Tab until the focused element's accessible name matches (keyboard-only navigation, S8). */
export async function tabTo(page: Page, name: RegExp | string, maxTabs = 60): Promise<void> {
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press("Tab");
    const label = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      // Tabbing past the last control focuses <body>, whose innerText contains the whole page: never a match.
      if (!el || el === document.body || el === document.documentElement) return "";
      const field = el as HTMLInputElement;
      const label = field.labels && field.labels.length > 0 ? field.labels[0].innerText : "";
      return el.getAttribute("aria-label") || label || el.innerText || el.getAttribute("title") || "";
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
