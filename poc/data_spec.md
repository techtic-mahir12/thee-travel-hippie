# Data Spec

This POC has no synthetic-data generator and no model training. Its "data" is **seed content**: placeholder
records written by us, loaded into the database by `make seed`. Scores computed on it are labelled **SEED**.
(`scripts/generate_data.py` and `data/dev|test` from the starter are not used.)

## Schema
Tables follow the POC spec (`backend/app/models.py`); `tenant_id` on top-level tables (one tenant).

| Table | Key columns | Notes |
|-------|-------------|-------|
| users | id, tenant_id, email, password_hash, display_name, created_at | 1 demo user |
| cities | id, tenant_id, slug, name, lat, lng, status (live, coming_soon), source | 1 live + 3 coming soon |
| neighborhoods | id, city_id, slug, name, tagline, map_shape (SVG path), color_token, order, source | 6, shared 1000x800 city viewBox |
| locations | id, neighborhood_id, slug, name, category, teaser, description, highlights, guide_tip, address, hours_text, website_url, lat, lng, map_x, map_y, hero_image, stamp_art, is_must_see, source | 24 (18 must-see, 6 nearby) |
| stamps | id, user_id, location_id, collected_at, method (button, gps) | unique per user + location |
| guide_lines | id, context, ref, text, animation_state, source | 40 lines |

Additions beyond the spec's key columns: `source` (honesty rule), `highlights` (JSON, 3 per location, needed by the
location screen), `website_url` (official link for "Check hours before you go"; null when not confidently known).

Example location: `broadway-market` in `fells-point`, category Market, `is_must_see: true`, map_x 765, map_y 520.

## Real vs synthetic
- **Must be real (public facts):** place names, neighborhoods, general descriptions, addresses (verify before launch).
- **Written by us (placeholder):** every tip, teaser, description, highlight, guide line, coming-soon city list.
- **Never invented:** opening hours (shown as "Check hours before you go"); official URLs only where well known.
- **Images:** our own generated illustrations; no photos, no photos of people (see `data/seed/CREDITS.md`).
- Every record carries `source: placeholder`; the UI shows a "Sample content" marker until the client sends their list.
- No real client data in this repo.

## Generator
Not applicable (hand-written seed). Files: `data/seed/{cities,neighborhoods,locations,guide_lines,users}.json`,
loader `backend/app/seed.py` (idempotent upsert, `make seed`; `--late` adds the planted S6 location).
Demo user `demo@travel-poc.test` (demo password in `users.json`, hashed on load, never reused).

## Splits
Not applicable: nothing is tuned or trained. `data/dev` and `data/test` stay unused.

## Ground truth
`eval/seed_check.py` (`make seed-check`) asserts the shape below. Planted cases:

| Case | Where | Tests |
|------|-------|-------|
| Very long name and description | `frederick-douglass-isaac-myers-maritime-park` | Layout at 375 px (S5) |
| Location with no hero image | `domino-sugars-sign-view` | Fallback art |
| Location added after first load | `data/seed/planted/late_location.json` | Data-driven map and passport (S6) |
| Neighborhood fully stamped by demo user | Fells Point (3 of 3) | Complete badge and celebrate rule |
| Coming-soon city tapped | Savannah, New Orleans, Asheville | Friendly "coming soon" state (no dead end) |
