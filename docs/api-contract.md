# API contract (backend M8 <-> frontend)

Single source of truth for both sides. JSON only. Base path `/api`. Session = http-only cookie `session`
(JWT, SameSite=Lax, path `/`). The frontend calls `/api/...` same-origin (Vite proxies `/api` to :8000).

## Shared shapes
```
User            { id, email, display_name }
LocationSummary { id, slug, name, category, teaser, is_must_see, map_x, map_y, hero_image|null,
                  stamp_art, neighborhood_slug }
Location        LocationSummary + { description, highlights: string[], guide_tip, address, hours_text,
                  website_url|null, lat, lng, source, neighborhood: { slug, name, color_token },
                  nearby: LocationSummary[2], collected_at: string|null }   // collected_at null for guests
Neighborhood    { slug, name, tagline, map_shape, color_token, order, city_slug,
                  locations: LocationSummary[] }
City            { slug, name, lat, lng, status: "live"|"coming_soon", source }
CityDetail      City + { neighborhoods: Neighborhood[] }     // each with its locations (for the city map)
GuideLine       { id, context, ref|null, text, animation_state }
```
`nearby` = the 2 closest other locations by lat/lng (any neighborhood). `source` is `"placeholder"` today.

## Endpoints
| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | /auth/signup | `{email, password, display_name}` (password >= 8) | 201 `{user: User}` + cookie | 409 email taken, 422 invalid |
| POST | /auth/login | `{email, password}` | 200 `{user}` + cookie | 401 wrong email/password |
| POST | /auth/logout | - | 204, cookie cleared | - |
| GET | /me | - | 200 `{user: User|null, stamp_count: number}` (guest: user null, 0) | - |
| GET | /cities | - | 200 `City[]` | - |
| GET | /cities/{slug} | - | 200 `CityDetail` | 404 |
| GET | /neighborhoods/{slug} | - | 200 `Neighborhood` | 404 |
| GET | /locations/{slug} | - | 200 `Location` | 404 |
| POST | /stamps | `{location_id, method: "button"|"gps"}` (auth) | 201 `StampResult` (new) or 200 same shape with `already_collected: true` | 401 guest, 404 location |
| GET | /passport | - (auth) | 200 `Passport` | 401 guest |
| GET | /guide-lines?context=&ref= | query (both optional) | 200 `GuideLine[]` | - |

```
StampResult { id, location_id, collected_at, method, already_collected: boolean, stamp_count,
              neighborhood_complete: boolean,       // all must-see in this neighborhood now stamped
              next_location: LocationSummary|null } // nearest uncollected must-see in the same neighborhood
Passport    { display_name, stamp_count, total_must_see,
              neighborhoods: [{ slug, name, color_token, order, collected, total, complete,
                                slots: [{ location: LocationSummary, collected_at: string|null }] }] }
```
Passport slots are the **must-see** locations only (so a newly seeded must-see location appears as an empty slot).
`neighborhood_complete` / `complete` rule: every must-see location of the neighborhood has a stamp.
Next location rule: nearest (haversine on lat/lng) uncollected must-see in the same neighborhood, else null.
Stamping is idempotent per (user, location).

Error body: `{ "detail": "plain-language message" }` (FastAPI default). Messages are user-facing:
e.g. "That email is already registered. Sign in instead." / "Email or password is not right. Try again."

## Guest stamp
Guests cannot POST /stamps (401). The frontend keeps the pending stamp in memory, shows the sign-up sheet,
then after signup/login POSTs it (spec: the guest stamp is kept after sign-up).
