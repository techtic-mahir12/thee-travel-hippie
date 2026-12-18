# POC Brief: Thee Travel Hippie, Interactive Travel Platform (TS-2224)

Source: `poc/source/scope.pdf` (POC implementation plan, 16 pp). Written in poc-builder Step 1.
Client: Thee Travel Hippie (theetravelhippie.com), solo-travel coaching brand, "Connecting hearts and bucketlists".

## Objective
Prove we can turn "explore a city like a game" into a polished, smooth, on-brand web experience on desktop and
mobile web: one continuous zoom from a spinning globe to Baltimore, a neighborhood, a location profile and a
stamped passport, with an animated guide, ambient motion per level, real accounts and a database-driven
passport. UI/UX and motion are the main risk and what the client will judge. Backend is limited to accounts,
locations and stamps. A journey from landing to a stamp should take a first-time visitor under 2 minutes.

## POC type
**Interactive experience / UX prototype** (sales demo). FLAG: no standard poc-builder playbook fits (no AI or data
core; closest is Dashboard / analytics for the data layer). Performance targets are a feasibility guardrail.

## Success criteria
Scores come from seed content and test sessions, labelled SEED or REAL.

| # | Metric | Target | How measured |
|---|--------|--------|--------------|
| S1 | Journey completion | 5 of 5 first-time testers go from globe to a collected stamp with no help | Moderated sessions, 5 people outside the team (HUMAN) |
| S2 | Time to first stamp | Median under 2 minutes | Timed in the same sessions (HUMAN) |
| S3 | Animation smoothness | 55 fps or more on globe spin, fly-in and passport page-turn | DevTools trace, 4x CPU throttle, plus a real mid-range Android phone |
| S4 | Load speed | LCP under 2.5 s; globe interactive under 4 s on Fast 4G | Lighthouse mobile, 3 runs, median |
| S5 | Responsive layout | All 8 screens usable at 375, 768 and 1440 px, no overlap or cut-off | Playwright screenshots, designer check |
| S6 | Data-driven locations | 1 new location in the seed file shows on the map and in the passport, no code change | Scripted test |
| S7 | Passport persists | Stamps survive sign-out and sign-in in a second browser | Playwright, two contexts |
| S8 | Accessibility basics | Lighthouse accessibility 90 or more; full journey by keyboard; reduced motion respected | Lighthouse plus manual keyboard run |
| S9 | Client brand fit (trust gate) | "Feels like Thee Travel Hippie" and "would show this to my travelers" at 4 of 5 or higher | Recorded by hand at the client demo. Never simulated |

Inflation guard: performance is measured throttled and on a real phone, never on the developer machine alone.
S1 and S2 testers must not have seen the build or the designs.

## Scope
**Build now:**
- Globe with Baltimore pin and fly-in; Baltimore illustrated city map with 6 neighborhood zones
- Neighborhood maps with must-see pins and teaser cards; location screens and profiles
- Passport with stamps and progress; animated guide (greet, point, celebrate, tip, sleepy)
- Animated environments, one effect per level; simple email accounts; database of locations and stamps
- Responsive web; one-page design system (`/design-system`)
- ~~Simple email accounts~~ removed by decision (see above)

**Stub / fake:**
- Stamp by real GPS check-in: the button collects the stamp; a `CheckInAdapter` is shaped for GPS
- Social sign-in (Google, Apple): buttons shown and disabled

**Second wave:** guide voice-over and ambient sound; search and filters; more environment effects (weather, night mode);
content admin for the client to add locations.

**Defer:** more cities beyond Baltimore; native iOS and Android; bookings, payments and sponsored locations;
social features; offline mode, analytics, SEO, security hardening.

## Product decisions after the spec (by the owner, Dec 18 2026)
- **No accounts, no login, no sign-up** anywhere (frontend and backend). The passport is saved in the visitor's browser
  (localStorage) and works with one tap. Consequence: spec P9 ("passport follows you to another device") and the
  sign-up sheet (screen 6) are dropped; S7 now means "stamps survive a reload in this browser".
- **The welcome page stays the home page (`/`)**; the globe (`/globe`) holds still: it opens facing Baltimore with the pins
  in front and nothing spins it (flag `GLOBE_SPINS` in `GlobeCanvas.tsx` turns the old spin and drag back on).

## Assumptions
- Palette, type and guide character (a blue crab named Mabel) are our proposal until the client sends brand guidelines.
- All seed content is ours and marked `source: placeholder` until the client sends their list.
- Illustrated SVG maps (no street-level map tiles, no directions). "Open in Maps" links out to the address.
- Hours are never invented: shown as "Check hours before you go" with the official site link.
- One tenant (`tenant_id` on every table). Database is PostgreSQL (default); no Alembic (POC, not a pilot).
- No AI in the core loop; `backend/app/llm.py` stays unused.
- Guide art is placeholder SVG behind one state machine so the motion designer can drop in Rive files later.

## Open questions for the client
1. Do you have brand guidelines (logo, colors, fonts) for the platform, or should we propose a look from the current site?
2. Is there a concept for the guide character (name, look, personality, is it you)? Should it speak with voice-over?
3. Which Baltimore neighborhoods and must-see places do you want, and will you write the tips yourself?
4. How should a stamp be earned: by tapping, by checking in on location (GPS), or by a QR code at the venue?
5. Illustrated map style or a real street map (Google, Mapbox)? Do users need directions?
6. Who is the first user: travelers planning at home, or travelers walking the city with a phone?
7. Should brand partners appear in the product (sponsored locations, offers)?
8. Is a native mobile app expected later, or is mobile web enough?
9. What does "MVP done" mean for you: a launch to your community, a pitch to partners, or a test with a small group?
10. Which cities come after Baltimore? (Seed names for 3 coming-soon cities are ours until you answer.)

## Conflicts and flags (Checkpoint 1)
1. POC type is not a standard playbook (flagged above).
2. Team rule 3 says label synthetic scores SYNTHETIC; the plan says SEED or REAL. This POC uses **SEED** and **REAL**
   (SEED = measured on our placeholder content).
3. The starter template is AI-first (`llm.py`, `anthropic`); unused here, left untouched.
4. The plan names Tailwind, TanStack Query, Zustand, Framer Motion, react-three-fiber, react-zoom-pan-pinch. These are
   new to the starter and added because the plan names them; no extra services.
5. The starter had no `.gitignore` or `.env.example`; both added (`.env`, `poc/source/`, `data/real/` ignored).

## External dependencies and blockers
See `blockers.md`.

## Approach
| Component | Method (LLM / rules / stats / ML) | Why | Fallback |
|-----------|-----------------------------------|-----|----------|
| Guide behavior | Rules: one state machine; lines from `guide_lines` table | Predictable, editable by content without code | Static avatar with text bubble |
| Next-spot suggestion | Rule: nearest uncollected must-see in the same neighborhood | Spec rule, deterministic and testable | First uncollected by order |
| Neighborhood complete badge | Rule: all must-see stamped | Spec rule | none needed |
| Stamp check-in | Button adapter now, GPS adapter later | Spec stub | n/a |
| Auth | Email + password, passlib hash, JWT in http-only cookie | Enough to prove accounts | Guest mode until first stamp |
| Content | PostgreSQL seeded from `data/seed/*.json` | Proves "locations come from the database" | n/a |
| LLM / ML training | None | No AI in the core loop; add via `llm.py` only if the client later wants a chatty guide | n/a |
