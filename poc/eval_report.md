# Eval Report: Thee Travel Hippie POC (TS-2224)

Date: 2026-12-18. All automated scores are **SEED**: measured on our placeholder content (1 live city, 6 neighborhoods,
24 locations, 44 guide lines), not on the client's list. S1, S2 and S9 are human measures and are left blank on purpose:
they are recorded from real sessions only, never simulated.

Reproduce: `make seed-check`, `make test`, `make e2e`, `make perf`, then `make eval` (prints this table and writes
`eval/results.json`). Raw evidence: `eval/artifacts/` (Playwright report, screenshots at 3 widths, `fps.json`) and
`eval/.lighthouseci/` (12 Lighthouse runs).

## Scores vs targets
| # | Criterion | Target | Measured | Pass/Fail | SEED / REAL |
|---|-----------|--------|----------|-----------|-------------|
| S1 | Journey completion | 5 of 5 first-time testers, globe to collected stamp, no help | _not yet run_ | — | REAL (pending) |
| S1* | Automated journey guard (not a substitute for S1) | passes on all 4 test projects | 16/16 (guest journey, coming-soon city, Back, deep links) | PASS | SEED |
| S2 | Time to first stamp | median under 2 min | _not yet run_ | — | REAL (pending) |
| S3 | Animation smoothness | ≥ 55 fps on globe spin, fly-in, page-turn at 4x CPU throttle + real mid-range Android | globe spin 3.0, fly-in 2.9, page-turn 50.7 fps (headless, software WebGL); phone not measured | **FAIL** (see analysis) | SEED |
| S4 | Load speed | LCP < 2.5 s; globe interactive < 4 s on Fast 4G | LCP median 1.9 s (home 1.59, globe 2.12, city 1.97, passport 1.84); time to interactive 1.7–2.1 s. 4 of 8 routes measured, mobile only | PASS (partial coverage) | SEED |
| S5 | Responsive layout | 8 screens at 375 / 768 / 1440, no overlap or cut-off | Overflow check 30/30 (9 routes + sign-up sheet, 3 widths). Screenshot review at 375 px found overlap: the guide's bubble covers body text on the location screen and part of the **Sign in** button on the guest passport; breadcrumb collapses to "W / B / F / B…"; "Passport" appears twice in the top bar | **FAIL** (overlap at 375 px) | SEED |
| S6 | Data-driven locations | 1 new seed row shows on map and in passport, no code change | pin and passport slot appear after `app.seed --late`, removed after | PASS | SEED |
| S7 | Passport persists | stamps survive sign-out and sign-in in a second browser | two isolated browser contexts, API + UI | PASS | SEED |
| S8 | Accessibility basics | Lighthouse a11y ≥ 90; journey by keyboard; reduced motion respected | Lighthouse a11y 100 on all 12 runs (4 routes); keyboard reaches and focuses "Collect stamp" from the welcome screen but the test does not yet press it, complete the sign-up sheet or open the passport; reduced motion checked by browser emulation only | **PARTIAL** (Lighthouse PASS; full keyboard journey and OS reduced-motion run not done) | SEED |
| S9 | Client brand fit (trust gate) | ≥ 4/5 on "feels like Thee Travel Hippie" and "would show my travelers" | _record at the client demo_ | — | REAL (pending) |

Note: `make eval` prints S5 as PASS because it only reads the automated overflow test; the visual review above overrides
it. The Playwright run is 50 passed, 0 failed, 22 skipped; the skips are by design (S6, S7 and S8 run on one project
only, S5 skips the reduced-motion project).

Supporting checks: seed content 28/28 (counts, `source: placeholder` everywhere, planted cases, spec names, pins inside
zones, every image present); backend 26 pytest tests; `make lint` and `tsc` clean. Initial JS 143 KB gzipped
(budget 150 KB); the 3D globe (244 KB gz) is lazy-loaded and preloaded while the welcome screen is read.

## What works / stubbed / deferred
**Works (built and tested):** welcome with the guide; 3D globe with drag, inertia, idle spin, Baltimore fly-in and
friendly coming-soon cities (plus a static globe when WebGL is missing); illustrated Baltimore map with 6 zones, harbor
shimmer and day-to-dusk tint; neighborhood maps with pins, check marks and teaser cards; location profiles (tip, highlights,
nearby, Open in Maps, fallback art); guest-first stamp flow with the sign-up sheet, the guest stamp kept after sign-up;
the stamp-press moment; book-style passport with page-turn and progress; Mabel the guide (7 states, one state machine,
lines from the database); `/design-system` page; email accounts with an http-only cookie; all content from PostgreSQL /
SQLite via seed files.

**Stubbed (per spec):** stamp by GPS check-in (button now, adapter shape ready); Google and Apple sign-in (shown, disabled);
guide art is SVG behind a `GuideArt` adapter ready for a Rive file.

**Deferred (per spec):** voice-over and sound, search and filters, more weather/night effects, content admin, more cities,
native apps, bookings and partners, social features, offline, analytics, SEO, security hardening.

## Failure analysis
**S3 globe spin and fly-in (3 fps): measurement environment, not yet a product verdict.** The trace runs headless
Chromium, which draws WebGL in software (SwiftShader), with the CPU slowed 4x. Every frame of the 3D globe is computed on
the throttled CPU, so p95 frame time is ~370 ms. This setup cannot judge GPU animation; it only guards against regressions.
The spec's real test is a mid-range Android phone, which we have not had (see blockers). Until that run, S3 stays FAIL.
Risk is real but bounded: textures are drawn at runtime (well under 2 MB), DPR is capped, there are no per-frame React
renders, and a static globe takes over when WebGL is missing or fails.

**S3 passport page-turn (50.7 fps, target 55): a genuine near miss.** This is a CSS 3D transform, so the software renderer
is a fairer proxy here. p95 frame 33 ms, worst 100 ms. Likely causes to check on the phone: the paper-grain background
image and shadows repainting during the turn. Fix candidates: promote the turning page to its own layer, simplify the
grain during the animation.

**S5 overlap at 375 px: real UX defect, open.** The guide is fixed bottom-left and its bubble (up to 16rem) opens over
page content for 7 s. On short or content-heavy phone screens it covers text and, on the guest passport, part of the
Sign in button, which breaks the spec rule "the guide never blocks a button". The overflow test cannot see overlap.
Proposed fix: on narrow screens open the bubble only when the bottom area is clear (or dock it under the top bar),
reserve a bottom gutter on every scene, and add a Playwright check that the guide's box does not intersect any
visible button. Also: breadcrumb shows only the current level on phones; hide the top-bar passport button on /passport.

**S8 keyboard coverage gap.** The keyboard test stops at focusing "Collect stamp". Extend it to press it, complete the
sign-up sheet by keyboard and open the passport, then do one manual run with the OS reduced-motion setting on.

**Issues found and fixed during evaluation (for the record):**
- Back after an in-app tap left the previous screen on display (route transition wiring). Fixed; regression test added.
- Neighborhood pins could be focused but not opened with Enter (SVG link). Fixed; caught by the S8 keyboard test.
- Primary buttons had white text on pink at 3.3:1 (fails AA). Now ink on pink, 5.0:1; teal darkened to 5.25:1.
- Zone colors were dropped by the CSS build (one zone rendered black). Fixed.
- Initial JS was 183 KB gz (over budget). Screens are now lazy-loaded: 143 KB.
- Harness bugs, not app bugs: test emails used a reserved `.test` domain the API correctly rejects; two tests opened the
  passport as a guest; the keyboard helper could match `<body>`; the scorecard looked for the wrong Lighthouse files;
  `make perf` started no servers. All fixed.

**Not measured, stated plainly:** the guide's 60 s sleepy timer end to end; reduced motion on a real OS (only browser
emulation); pinch zoom on a real touch device; the fly-in watched on real hardware; Lighthouse on `/passport` ran as a
guest (the "waiting" screen), not a filled passport. "Globe interactive < 4 s" is read from Lighthouse time-to-interactive
with simulated throttling (150 ms RTT, 9 Mbps, 4x CPU), not from the in-app `globe-interactive` mark. Lighthouse
covered 4 of 8 routes (welcome, globe, city, passport); the neighborhood, location and design-system pages were not run.

## What changes when real data arrives
- **Client place list and tips** replace the seed JSON; no code change (S6 proves new rows appear). Re-run `make seed-check`
  and `make e2e`; long names and missing photos are already handled (planted cases).
- **Brand guidelines** change the tokens in `frontend/src/styles.css` and `tokens/motion.ts` only; re-run the contrast
  table on `/design-system`.
- **Guide character art** (Rive) plugs into `GuideArt`; the state machine and lines stay.
- **Real photos** need a licence row each in `data/seed/CREDITS.md`.
- Scores move from SEED to REAL only after the S1/S2 sessions and the S9 demo.

## Blockers and next steps
See `poc/blockers.md`. In order:
0. **Fix the S5 guide overlap and the S8 keyboard gap** (above) before any client demo; both are ours, not blockers.
1. **Real mid-range Android phone** for S3 (and a laptop trace on real GPU). Then fix the page-turn near miss if it holds.
2. **5 first-time testers** for S1 and S2 (moderated, timed, outside the team, never shown the build).
3. **Client demo** using `poc/demo_script.md`; record the two S9 answers by hand.
4. **Designer review** of the S5 screenshots in `eval/artifacts/screens/` (automated check only covers overflow).
5. **Client inputs:** brand guidelines, guide concept, their place list and tips, coming-soon city names.
6. **Before any wider demo:** verify every address and official URL in the seed; a 32+ byte `JWT_SECRET`; turn on the
   remote Postgres (currently refusing connections) and create its database by hand.
7. Art polish: the Peabody Library and Wyman Park illustrations are the weakest; stamp lettering falls back to Arial Black
   inside images.
