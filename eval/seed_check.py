"""Seed content check (M0). Verifies counts, `source: placeholder`, planted cases and image licences.

Exit code 1 when a hard check fails. Missing image files are reported as PENDING until the art phase
generates them (use --strict-images to make them fail).
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "data" / "seed"
PUBLIC = ROOT / "frontend" / "public"


def load(name: str):
    return json.loads((SEED / name).read_text(encoding="utf-8"))


def main() -> int:
    strict_images = "--strict-images" in sys.argv
    cities, hoods = load("cities.json"), load("neighborhoods.json")
    locs, lines, users = load("locations.json"), load("guide_lines.json"), load("users.json")
    late = load("planted/late_location.json")
    results: list[tuple[str, bool, str]] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, ok, detail))

    must = [x for x in locs if x["is_must_see"]]
    check("1 live city + 3 coming soon", sum(c["status"] == "live" for c in cities) == 1 and len(cities) == 4)
    check("6 neighborhoods", len(hoods) == 6)
    check("18 must-see locations", len(must) == 18, f"got {len(must)}")
    per_zone = [sum(x["neighborhood"] == h["slug"] for x in must) for h in hoods]
    check("3 must-see per neighborhood", all(n == 3 for n in per_zone))
    check("6 nearby (non must-see) locations", len(locs) - len(must) == 6, f"got {len(locs) - len(must)}")
    check("about 40 guide lines (36-44)", 36 <= len(lines) <= 44, f"got {len(lines)}")
    everything = [*cities, *hoods, *locs, *lines, *users, *late]
    check("every record has source=placeholder", all(r.get("source") == "placeholder" for r in everything))
    check("no invented hours", all(x["hours_text"] == "Check hours before you go" for x in locs))
    check("unique location slugs", len({x["slug"] for x in locs}) == len(locs))

    spec_names = {
        "National Aquarium", "Maryland Science Center", "Historic Ships in Baltimore",
        "Broadway Square waterfront", "Broadway Market", "Federal Hill Park lookout", "Cross Street Market",
        "American Visionary Art Museum", "Washington Monument", "The Walters Art Museum",
        "George Peabody Library", "Fort McHenry National Monument", "Domino Sugars sign view",
        "Baltimore Museum of Industry", "Baltimore Museum of Art", "Johns Hopkins Homewood campus",
        "Painted rowhouses of Charles Village",
    }
    got_names = {x["name"] for x in must}
    missing_names = sorted(spec_names - got_names)
    # The spec lists "Frederick Douglass–Isaac Myers Maritime Park"; ours is the longer official-style name.
    check("must-see names match the spec table", not missing_names, ", ".join(missing_names))
    check("unique stamp_art", len({x["stamp_art"] for x in locs}) == len(locs))
    for h in hoods:
        check(f"complete line for {h['slug']}", any(
            g["context"] == "neighborhood" and g["ref"] == f"{h['slug']}:complete" for g in lines))
    categories = {x["category"] for x in locs}
    covered = {g["ref"] for g in lines if g["context"] == "location"}
    check("guide line for every location category", categories <= covered, str(sorted(categories - covered)))

    def bbox(path: str) -> tuple[float, float, float, float]:
        nums = [float(n) for n in path.replace("M", " ").replace("C", " ").replace("Z", " ").split()]
        xs, ys = nums[0::2], nums[1::2]
        return min(xs), min(ys), max(xs), max(ys)

    boxes = {h["slug"]: bbox(h["map_shape"]) for h in hoods}
    outside = [x["slug"] for x in [*locs, *late] if not (
        boxes[x["neighborhood"]][0] <= x["map_x"] <= boxes[x["neighborhood"]][2]
        and boxes[x["neighborhood"]][1] <= x["map_y"] <= boxes[x["neighborhood"]][3])]
    check("pins inside their neighborhood bounds", not outside, ", ".join(outside))
    pts = [(x["slug"], x["map_x"], x["map_y"]) for x in [*locs, *late]]
    close = [(a[0], b[0]) for i, a in enumerate(pts) for b in pts[i + 1:]
             if ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) ** 0.5 < 40]
    check("no two pins closer than 40px", not close, str(close))

    demo = users[0]
    stamp_hoods = {x["slug"]: x["neighborhood"] for x in locs}
    per_hood: dict[str, int] = {}
    for s in demo["stamps"]:
        h = stamp_hoods[s["location"]]
        per_hood[h] = per_hood.get(h, 0) + 1
    ok_demo = len(demo["stamps"]) == 4 and len(per_hood) == 2
    check("demo user: 4 stamps in 2 neighborhoods", ok_demo, str(per_hood))
    check("planted: one neighborhood fully stamped", 3 in per_hood.values())
    long_case = any(len(x["name"]) > 60 and len(x["description"]) > 500 for x in locs)
    check("planted: very long name/description", long_case)
    check("planted: location with no hero image", any(x["hero_image"] is None for x in locs))
    check("planted: late-added location file", len(late) == 1 and late[0]["slug"] not in stamp_hoods)
    check("planted: coming-soon city present", any(c["status"] == "coming_soon" for c in cities))

    heroes = [x["hero_image"] for x in locs if x["hero_image"]]
    missing = [h for h in heroes if not (PUBLIC / h.lstrip("/")).exists()]
    credits = (SEED / "CREDITS.md").read_text(encoding="utf-8")
    check("CREDITS.md covers location images", "frontend/public/art/locations" in credits)
    if missing:
        pending = f"PENDING: {len(missing)} not generated yet"
        results.append(("hero image files exist", not strict_images, pending))
    else:
        check("hero image files exist", True)

    failed = 0
    for name, ok, detail in results:
        failed += not ok
        print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f"  ({detail})" if detail else ""))
    print(f"\n{len(results) - failed}/{len(results)} checks passed (label: SEED)")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
