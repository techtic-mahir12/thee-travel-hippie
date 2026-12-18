import { expect, test } from "@playwright/test";

import { API, uniqueEmail } from "./helpers";

/**
 * [S7] Stamps survive sign-out and sign-in in a second browser (two isolated contexts, two cookie jars).
 * Uses the real API for the data and the real UI to confirm the passport shows it.
 */
test("[S7] stamps persist across sign-out and a second browser", async ({ browser }, info) => {
  if (info.project.name !== "desktop-1440") test.skip(true, "persistence test runs once, on desktop");
  const email = uniqueEmail();
  const password = "a-long-test-password";

  // Browser A: sign up, collect a stamp, sign out.
  const a = await browser.newContext();
  const aApi = a.request;
  const signup = await aApi.post(`${API}/api/auth/signup`, { data: { email, password, display_name: "Persist Tester" } });
  expect(signup.ok(), `signup failed: ${signup.status()}`).toBeTruthy();
  const locations = await aApi.get(`${API}/api/locations/broadway-market`);
  const location = await locations.json();
  const stamp = await aApi.post(`${API}/api/stamps`, { data: { location_id: location.id, method: "button" } });
  expect(stamp.ok(), `stamp failed: ${stamp.status()}`).toBeTruthy();
  await aApi.post(`${API}/api/auth/logout`);
  await a.close();

  // Browser B: fresh context, sign in, the passport still has the stamp.
  const b = await browser.newContext();
  const login = await b.request.post(`${API}/api/auth/login`, { data: { email, password } });
  expect(login.ok(), `login failed: ${login.status()}`).toBeTruthy();
  const passport = await (await b.request.get(`${API}/api/passport`)).json();
  expect(JSON.stringify(passport)).toContain("broadway-market");

  const page = await b.newPage();
  await page.goto("/passport");
  await expect(page.getByText("Broadway Market").first()).toBeVisible();
  await b.close();
});
