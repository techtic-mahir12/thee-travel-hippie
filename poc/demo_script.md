# Demo script (6 minutes)

Show it on a phone mirrored to the screen first, then on a laptop. Source: spec TS-2224, "Demo script".
Content is **placeholder** (ours, not the client's) until the client sends their list. Say so out loud once.

Setup before the call: `make seed` on the demo database and clear the browser's site data so the passport starts empty. There are no accounts: the passport lives in the browser, so a second browser or device starts with an empty passport.

| Time | What we do | What the client sees | Proves |
|------|-----------|----------------------|--------|
| 0:00 | Open the link on a phone | Guide waves and greets; "Start exploring" | P1, P7 |
| 0:40 | Tap Start exploring, then tap Baltimore (pin or name) | The still globe faces Baltimore, clouds drift, camera flies into the city | P2, P8 |
| 1:30 | Hover zones, tap Fells Point | Neighborhood glows, zooms in, 3 pins and teaser cards appear | P3, P4 |
| 2:20 | Open Broadway Market | Location profile with the guide's tip | P5, P7 |
| 3:00 | Tap "Collect stamp" | The stamp presses into the passport in one tap; guide celebrates, then points to the next spot | P6 |
| 3:50 | Open the passport | Page-turn, progress per neighborhood | P6 |
| 4:30 | Reload the page, then open the laptop | The passport is still there after a reload (saved in this browser); a new browser starts empty | P6 |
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
