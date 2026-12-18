// S3: frames per second during globe spin, fly-in and passport page-turn, at 4x CPU throttle.
// Writes eval/artifacts/fps.json. Scenarios whose UI is not built yet are recorded as NOT RUN (never faked).
//
// HONESTY NOTE (spec "inflation guard"): headless Chromium renders WebGL in software, so these numbers are a
// regression guard, NOT the S3 result. The S3 target also needs a real mid-range Android phone (poc/blockers.md).
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const UI = process.env.UI_URL ?? "http://localhost:5173";
const TARGET_FPS = 55;
const CPU_THROTTLE = 4;

const scenarios = [
  {
    id: "globe-spin",
    label: "Globe spin (drag)",
    start: "/globe",
    ready: (page) => page.locator("canvas").first().waitFor({ timeout: 8000 }),
    act: async (page) => {
      const box = await page.locator("canvas").first().boundingBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx - 150, cy);
      await page.mouse.down();
      for (let i = 0; i <= 60; i++) {
        await page.mouse.move(cx - 150 + i * 5, cy + Math.sin(i / 8) * 20);
        await page.waitForTimeout(16);
      }
      await page.mouse.up();
    },
  },
  {
    id: "fly-in",
    label: "Fly-in to Baltimore",
    start: "/globe",
    ready: (page) => page.getByRole("button", { name: "Baltimore" }).waitFor({ timeout: 8000 }),
    act: async (page) => {
      await page.getByRole("button", { name: "Baltimore" }).click();
      await page.waitForURL(/\/city\/baltimore/, { timeout: 8000 });
      await page.waitForTimeout(1200);
    },
  },
  {
    id: "page-turn",
    label: "Passport page-turn",
    start: "/passport",
    // No accounts: the passport is this browser's stamps. Pre-fill 4 stamps in 2 neighborhoods.
    stamps: ["broadway-square-waterfront", "broadway-market", "frederick-douglass-isaac-myers-maritime-park", "national-aquarium"],
    ready: (page) => page.getByRole("button", { name: /next page/i }).waitFor({ timeout: 8000 }),
    act: async (page) => {
      for (let i = 0; i < 3; i++) {
        await page.getByRole("button", { name: /next page/i }).click();
        await page.waitForTimeout(900);
      }
    },
  },
];

async function measure(page, scenario) {
  if (scenario.stamps) {
    await page.addInitScript((slugs) => {
      const stamps = {};
      for (const slug of slugs) stamps[slug] = { collected_at: new Date().toISOString(), method: "button" };
      localStorage.setItem("tth-passport-v1", JSON.stringify({ state: { stamps }, version: 0 }));
    }, scenario.stamps);
  }
  await page.goto(`${UI}${scenario.start}`);
  await scenario.ready(page);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    window.__frames = [];
    const tick = (t) => {
      window.__frames.push(t);
      window.__raf = requestAnimationFrame(tick);
    };
    window.__raf = requestAnimationFrame(tick);
  });
  await scenario.act(page);
  const frames = await page.evaluate(() => {
    cancelAnimationFrame(window.__raf);
    return window.__frames;
  });
  if (frames.length < 10) throw new Error(`only ${frames.length} frames captured`);
  const deltas = frames.slice(1).map((t, i) => t - frames[i]);
  const seconds = (frames.at(-1) - frames[0]) / 1000;
  const sorted = [...deltas].sort((a, b) => a - b);
  return {
    fps: +(deltas.length / seconds).toFixed(1),
    frames: frames.length,
    p95_frame_ms: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
    worst_frame_ms: +sorted.at(-1).toFixed(1),
  };
}

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const results = [];
for (const s of scenarios) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: CPU_THROTTLE });
  try {
    const m = await measure(page, s);
    results.push({ id: s.id, label: s.label, status: m.fps >= TARGET_FPS ? "PASS" : "FAIL", target_fps: TARGET_FPS, ...m });
  } catch (e) {
    results.push({ id: s.id, label: s.label, status: "NOT RUN", reason: String(e.message).split("\n")[0] });
  }
  await context.close();
}
await browser.close();

const out = {
  data_source: "SEED",
  throttle: `${CPU_THROTTLE}x CPU`,
  environment: "headless Chromium, software WebGL (indicative only; real Android phone still required)",
  scenarios: results,
};
mkdirSync("artifacts", { recursive: true });
writeFileSync("artifacts/fps.json", JSON.stringify(out, null, 2));
for (const r of results) {
  console.log(`${r.status.padEnd(8)} ${r.label.padEnd(24)} ${r.fps ?? "-"} fps ${r.reason ? `(${r.reason})` : ""}`);
}
