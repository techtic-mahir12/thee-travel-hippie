# Eval Report: Thee Travel Hippie POC (TS-2224)

Date: 2026-12-18. All automated scores are **SEED**: measured on our placeholder content (1 live city, 6 neighborhoods,
24 locations, 44 guide lines), not on the client's list. S1, S2 and S9 are human measures and are left blank on purpose:
they are recorded from real sessions only, never simulated.

**Update (Dec 18, later): accounts and the welcome screen were removed by product decision.** There is no login or sign-up; the
passport is saved in the browser; the welcome page stays at `/` and the globe holds still (no spin or drag). S7 now checks reload persistence in one browser (the
"second browser after sign-in" test no longer applies). Scores below were measured before this change; the browser suite
was re-run after it (see the latest `make e2e`), `make perf` has not been re-run.

Reproduce: `make seed-check`, `make test`, `make e2e`, `make perf`, then `make eval` (prints this table and writes
`eval/results.json`). Raw evidence: `eval/artifacts/` (Playwright report, screenshots at 3 widths, `fps.json`) and
`eval/.lighthouseci/` (12 Lighthouse runs).

## Scores vs targets
| # | Criterion | Target | Measured | Pass/Fail | SEED / REAL |
|---|-----------|--------|----------|-----------|-------------|
| S1 | Journey completion | 5 of 5 first-time testers, globe to collected stamp, no help | _not yet run_ | — | REAL (pending) |
| S1* | Automated journey guard (not a substitute for S1) | passes on all 4 test projects | 16/16 (guest journey, coming-soon city, Back after in-app navigation, deep links) | PASS | SEED |
| S2 | Time to first stamp | median under 2 min | _not yet run_ | — | REAL (pending) |
| S3 | Animation smoothness | ≥ 55 fps on globe spin, fly-in, page-turn at 4x CPU throttle + real mid-range Android | globe spin 2.2, fly-in 2.1, page-turn 46.0 fps (headless, software WebGL; run-to-run spread seen: 3.0 / 2.9 / 50.7 on the previous run); phone not measured | **FAIL** (see analysis) | SEED |
| S4 | Load speed | LCP < 2.5 s; globe interactive < 4 s on Fast 4G | LCP median 2.06 s (home 1.85, globe 2.20, city 2.15, passport 1.98; previous run 1.90 s overall); time to interactive 2.0–2.3 s. 4 of 8 routes measured, mobile only | PASS (partial coverage) | SEED |
| S5 | Responsive layout | 8 screens at 375 / 768 / 1440, no overlap or cut-off | 30/30: no horizontal overflow AND no guide overlap (the bubble and Mabel must not cover any control or text; checked on 9 routes + sign-up sheet at 3 widths). Earlier screenshot review had found overlap at 375 px (bubble over text and over **Sign in**, unreadable breadcrumb, duplicate Passport button); fixed and re-reviewed on screen | PASS (designer review pending) | SEED |
| S6 | Data-driven locations | 1 new seed row shows on map and in passport, no code change | pin and passport slot appear after `app.seed --late`, removed after | PASS | SEED |
| S7 | Passport persists | stamps survive sign-out and sign-in in a second browser | two isolated browser contexts, API + UI | PASS | SEED |
| S8 | Accessibility basics | Lighthouse a11y ≥ 90; journey by keyboard; reduced motion respected | Lighthouse a11y 100 on all 12 runs (4 routes); keyboard-only journey passes end to end: welcome, globe, city, neighborhood, location, Collect stamp, sign-up sheet (fields by label), stamp, passport, page turn; reduced motion checked by browser emulation only | PASS (manual run with the OS reduced-motion setting still to do) | SEED |
| S9 | Client brand fit (trust gate) | ≥ 4/5 on "feels like Thee Travel Hippie" and "would show my travelers" | _record at the client demo_ | — | REAL (pending) |

Note: the Playwright run is 50 passed, 0 failed, 22 skipped; the skips are by design (S6, S7 and the S8 keyboard run on one
project only, S5 skips the reduced-motion project). One earlier full run showed 6 failures when the test API server was
terminated by an outside signal mid-run (connection refused); a clean rerun passed 50/50, so those were not app failures.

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

**S3 passport page-turn (46 fps this run, 50.7 the run before; target 55): a genuine miss.** This is a CSS 3D transform, so the software renderer
is a fairer proxy here. p95 frame about 33–50 ms, worst 100–133 ms. Likely causes to check on the phone: the paper-grain background
image and shadows repainting during the turn. Fix candidates: promote the turning page to its own layer, simplify the
grain during the animation.

**S5 guide overlap at 375 px: found in review, fixed.** The fixed bottom-left guide used to open its bubble over body
text and over the guest passport's Sign in button, breaking the spec rule "the guide never blocks a button"; the old
overflow test could not see it. Now the guide measures itself live (`frontend/src/guide/collision.ts`): the bubble opens
by itself only where it covers no control or text, otherwise Mabel shows an unread dot and opens it on tap; when Mabel
herself would sit on a control or paragraph she ducks into a slim edge tab. The phone top bar shows only the current
level and no longer repeats the Passport button on /passport. A new Playwright check, run on every screen at every
width, fails if the bubble, Mabel or the tab covers any control or text. Remaining UX debt: Mabel hides more often on
long text pages, which is intended but worth a designer's look.

**S8 keyboard coverage: closed.** The keyboard test now goes the whole way, including the sign-up sheet and the
passport page turn. Still to do: one manual run with the OS reduced-motion setting on.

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

## Spec conformance audit (bullet by bullet)
An independent reviewer checked every bullet of M1 to M8, the 8 screens, the 11 API endpoints, the business rules and the
honesty rules against the running app: about 70 of about 85 met; the rest were gaps or could not be verified. Fixed after
the audit: (1) the first stamp now also points to the next spot ("suggest next" rule; it used to stop at the first-stamp
cheer); (2) the Nearby row now uses the 6 extra spots seeded for it, closest first; (3) the phone top bar shows the full
trail (World / Baltimore / Fells Point; four levels collapse to "… / Fells Point / Broadway Market"); (4) the three
adapters named in the spec now exist and are used by the code: `CheckInAdapter` (API + app), `AuthAdapter` (API + app),
`MapAdapter` (app); (5) `tenant_id` added to `stamps`. Each fix has a test (58 browser tests, 29 API tests pass).

**Verified live afterwards (real motion, not code or still frames):**
- Idle auto-rotate: the Baltimore pin moved 147 px in 9 s with no input.
- 60 s sleepy timer, real time: idle at 56 s, sleepy at 64 s, woke on the first mouse move.
- Dusk tint, sampled every 5 s over its 70 s loop: a warm pass peaks near 20 % opacity (about 23 s), a dusk pass near
  34 % (about 55 s), then it clears. Screenshot at the peak: pink and violet wash, every label still readable.
- Stamp press: stamp art lands in a lilac dent, rubber-stamp texture with a misregistered ghost, then the toast, then
  Mabel's first-stamp cheer followed by "Next up: ...". (Software rendering shows only a few frames of the drop itself.)
- Neighborhood pin entrance (arriving by tapping a zone): each pin drops about 46 px while fading in, staggered about
  100 ms apart. Deep links skip entrance animations on purpose, so a first page load shows the pins already placed.
- Passport cover face-on: shows the traveler's name. **Found and fixed:** mid-turn the cover showed its front mirrored
  (backwards text) because fading an element that is also 3D flattens the scene and disables `backface-visibility`.
  Each face now switches on the turn angle itself. Also fixed: a white flash before the first paint (the page
  background is now set in the HTML).

**Still open from the audit:** the guide is a hand-built SVG, not Rive or Lottie (needs the motion designer's file; the
`GuideArt` adapter is the drop-in point); smoothness of all of the above on a real phone (software rendering only here).
Existing databases need the new `stamps.tenant_id` column: local databases via `make db-reset` (local only); the remote
database needs `ALTER TABLE stamps ADD COLUMN tenant_id integer NOT NULL DEFAULT 1;` run by hand.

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
0. **Designer review** of the S5 screenshots and one manual OS reduced-motion run (the automated checks are green).
1. **Real mid-range Android phone** for S3 (and a laptop trace on real GPU). Then fix the page-turn near miss if it holds.
2. **5 first-time testers** for S1 and S2 (moderated, timed, outside the team, never shown the build).
3. **Client demo** using `poc/demo_script.md`; record the two S9 answers by hand.
4. **Designer review** of the S5 screenshots in `eval/artifacts/screens/` (automated check only covers overflow).
5. **Client inputs:** brand guidelines, guide concept, their place list and tips, coming-soon city names.
6. **Before any wider demo:** verify every address and official URL in the seed; a 32+ byte `JWT_SECRET`; turn on the
   remote Postgres (currently refusing connections) and create its database by hand.
7. Art polish: the Peabody Library and Wyman Park illustrations are the weakest; stamp lettering falls back to Arial Black
   inside images.
