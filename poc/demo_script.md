# Demo script (6 minutes)

Show it on a phone mirrored to the screen first, then on a laptop. Source: spec TS-2224, "Demo script".
Content is **placeholder** (ours, not the client's) until the client sends their list. Say so out loud once.

Setup before the call: `make seed` on the demo database, sign out, clear the guest stamp, open the link on the phone.
Demo account for the laptop step: `demo@travel-poc.test` (4 stamps, Fells Point complete). Create a fresh account for the live guest flow.

| Time | What we do | What the client sees | Proves |
|------|-----------|----------------------|--------|
| 0:00 | Open the link on a phone | Guide waves and greets; "Start exploring" | P1, P7 |
| 0:40 | Spin the globe, tap Baltimore | Clouds drift, camera flies into the city | P2, P8 |
| 1:30 | Hover zones, tap Fells Point | Neighborhood glows, zooms in, 3 pins and teaser cards appear | P3, P4 |
| 2:20 | Open Broadway Market | Location profile with the guide's tip | P5, P7 |
| 3:00 | Tap "Collect stamp" as a guest | Sign-up sheet, then the stamp presses into the passport; guide celebrates | P6, P9 |
| 3:50 | Open the passport | Page-turn, progress per neighborhood | P6 |
| 4:30 | Sign in on the laptop | Same passport, same stamps; same layout scaled up | P9, P10 |
| 5:10 | Open `/design-system` | Shared tokens, components, motion and guide states | P11 |
| 5:40 | Ask the two S9 questions | Client rates brand fit; record by hand | S9 |

## The two S9 questions (record the answers by hand, never simulate)
1. "Does this feel like Thee Travel Hippie?" (1 to 5)
2. "Would you show this to your travelers?" (1 to 5)

Target: 4 or higher on both.

## Honesty notes to say in the demo
- The place list, tips and the 3 coming-soon cities are our placeholders; the guide's name and look are a proposal.
- Stamps use a button for now; GPS check-in and Google/Apple sign-in are shaped but stubbed.
- Scores in `eval_report.md` are labelled SEED (placeholder content); S1, S2 and S9 come from real sessions only.

## If something goes wrong live
- No WebGL on the device: the globe shows a static illustrated version with the same tappable pins; carry on.
- API unreachable: the app shows a friendly retry message; restart the backend and tap retry.
