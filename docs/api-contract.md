# API contract (backend <-> frontend)

Single source of truth for both sides. JSON only, read-only, no login. Base path `/api`. The frontend calls
`/api/...` same-origin (Vite proxies `/api` to :8000). CORS does not allow credentials (no cookies exist).

## Shared shapes
```
LocationSummary { id, slug, name, category, teaser, is_must_see, map_x, map_y, hero_image|null,
                  stamp_art, neighborhood_slug }
Location        LocationSummary + { description, highlights: string[], guide_tip, address, hours_text,
                  website_url|null, lat, lng, source, neighborhood: { slug, name, color_token },
                  nearby: LocationSummary[2] }
Neighborhood    { slug, name, tagline, map_shape, color_token, order, city_slug,
                  locations: LocationSummary[] }
City            { slug, name, lat, lng, status: "live"|"coming_soon", source }
CityDetail      City + { neighborhoods: Neighborhood[] }     // each with its locations (for the city map)
GuideLine       { id, context, ref|null, text, animation_state }
```
`nearby` = 2 other locations. The 6 extra non-must-see spots come first (closest first); the nearest
must-see spots only fill a gap. `source` is `"placeholder"` today.

## Endpoints
| Method | Path | Success | Errors |
|---|---|---|---|
| GET | /health | 200 `{status, app}` | - |
| GET | /cities | 200 `City[]` | - |
| GET | /cities/{slug} | 200 `CityDetail` | 404 |
| GET | /neighborhoods/{slug} | 200 `Neighborhood` | 404 |
| GET | /locations/{slug} | 200 `Location` | 404 |
| GET | /guide-lines?context=&ref= | 200 `GuideLine[]` (both params optional) | - |

Error body: `{ "detail": "plain-language message" }` (FastAPI default).

## Stamps and passport live in the browser
There are no accounts, sign-up or login. The endpoints `/auth/*`, `/me`, `/stamps` and `/passport` were
removed and now return 404. The browser stores the collected stamps itself and computes the passport
(per-neighborhood progress, completeness, next place to visit) from `GET /cities/baltimore`. Must-see
locations seeded later show up as empty passport slots without any code change.
