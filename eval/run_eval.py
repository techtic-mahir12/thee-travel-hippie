"""POC scorecard (`make eval`): reads what the harness measured and prints S1-S9.

Inputs (produced by `make e2e` and `make perf`):
eval/artifacts/{playwright.json, fps.json, lighthouse/lhr-*.json}.
Rules: every score is labelled SEED (placeholder content). Nothing that was not measured gets a number:
statuses are PASS, FAIL, NOT RUN (no artifact yet) or HUMAN (S1, S2, S9 are recorded by hand,
never simulated).
Pass --strict to exit 1 when anything FAILs.
"""

import json
import re
import statistics
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "eval" / "artifacts"
RESULTS_FILE = ROOT / "eval" / "results.json"
TAG = re.compile(r"\[(S\d)\]")

LCP_MAX_MS = 2500
TTI_MAX_MS = 4000
A11Y_MIN = 0.9


def playwright_by_tag(report: dict) -> dict[str, dict[str, int]]:
    """Count test outcomes per spec tag ([S5], [S6]...) in a Playwright JSON report."""
    counts: dict[str, dict[str, int]] = {}

    def walk(suite: dict) -> None:
        for spec in suite.get("specs", []):
            for tag in TAG.findall(spec.get("title", "")):
                bucket = counts.setdefault(tag, {"passed": 0, "failed": 0, "skipped": 0})
                for test in spec.get("tests", []):
                    status = test.get("status")
                    key = {"expected": "passed", "skipped": "skipped"}.get(status, "failed")
                    bucket[key] += 1
        for child in suite.get("suites", []):
            walk(child)

    for suite in report.get("suites", []):
        walk(suite)
    return counts


def verdict(counts: dict[str, int] | None) -> tuple[str, str]:
    if counts is None:
        return "NOT RUN", "no Playwright results for this check"
    ran = counts["passed"] + counts["failed"]
    if ran == 0:
        return "NOT RUN", f"all {counts['skipped']} skipped"
    status = "PASS" if counts["failed"] == 0 else "FAIL"
    return status, f"{counts['passed']}/{ran} passed"


def lighthouse_summary(lhr_dir: Path) -> dict[str, dict[str, float]]:
    """Median LCP (ms), TTI (ms) and accessibility score per URL across runs."""
    by_url: dict[str, list[dict]] = {}
    # lhci keeps every run as .lighthouseci/lhr-*.json; the filesystem upload writes *.report.json copies.
    for path in sorted(lhr_dir.glob("lhr-*.json")):
        lhr = json.loads(path.read_text())
        by_url.setdefault(lhr["finalUrl"], []).append(lhr)
    summary = {}
    for url, runs in by_url.items():
        summary[url] = {
            "runs": len(runs),
            "lcp_ms": statistics.median(
                r["audits"]["largest-contentful-paint"]["numericValue"] for r in runs
            ),
            "tti_ms": statistics.median(r["audits"]["interactive"]["numericValue"] for r in runs),
            "a11y": statistics.median(r["categories"]["accessibility"]["score"] for r in runs),
        }
    return summary


def read_json(path: Path) -> dict | None:
    return json.loads(path.read_text()) if path.exists() else None


def build_rows() -> list[dict]:
    pw = read_json(ART / "playwright.json")
    tags = playwright_by_tag(pw) if pw else {}
    fps = read_json(ART / "fps.json")
    lh_dir = ROOT / "eval" / ".lighthouseci"  # all runs (3 per URL); lhci rewrites it on every `make perf`
    lh = lighthouse_summary(lh_dir) if lh_dir.exists() else {}
    rows: list[dict] = []

    def add(sid: str, metric: str, target: str, status: str, result: str) -> None:
        rows.append({"id": sid, "metric": metric, "target": target, "status": status, "result": result})

    add("S1", "Journey completion", "5 of 5 first-timers", "HUMAN", "record from moderated sessions")
    j_status, j_detail = verdict(tags.get("S1"))
    add("S1*", "Automated journey test (guard)", "passes on all projects", j_status, j_detail)
    add("S2", "Time to first stamp", "median under 2 min", "HUMAN", "record from timed sessions")

    if fps:
        scen = fps["scenarios"]
        ran = [s for s in scen if s["status"] != "NOT RUN"]
        if not ran:
            add("S3", "Animation smoothness", ">= 55 fps, 4x CPU", "NOT RUN", "scenario UI not built yet")
        else:
            status = "PASS" if all(s["status"] == "PASS" for s in ran) and len(ran) == len(scen) else "FAIL"
            if status == "PASS" or any(s["status"] == "FAIL" for s in ran):
                detail = ", ".join(f"{s['id']} {s['fps']} fps" for s in ran)
            else:
                detail = f"{len(ran)}/{len(scen)} scenarios ran"
            note = " (software GL, no phone yet)"
            add("S3", "Animation smoothness", ">= 55 fps, 4x CPU", status, detail + note)
    else:
        add("S3", "Animation smoothness", ">= 55 fps, 4x CPU", "NOT RUN", "run `make perf`")

    if lh:
        lcp = statistics.median(v["lcp_ms"] for v in lh.values())
        tti = statistics.median(v["tti_ms"] for v in lh.values())
        ok = lcp < LCP_MAX_MS
        add("S4", "Load speed", f"LCP < {LCP_MAX_MS} ms; interactive < {TTI_MAX_MS} ms",
            "PASS" if ok and tti < TTI_MAX_MS else "FAIL",
            f"LCP {lcp:.0f} ms, TTI {tti:.0f} ms (median of {len(lh)} pages)")
    else:
        add("S4", "Load speed", f"LCP < {LCP_MAX_MS} ms", "NOT RUN", "run `make perf`")

    for sid, name, target in (
        ("S5", "Responsive layout", "8 screens at 375/768/1440, no overflow"),
        ("S6", "Data-driven locations", "new seed row shows on map + passport"),
        ("S7", "Passport persists (this browser)", "stamps survive reload; no accounts"),
    ):
        status, detail = verdict(tags.get(sid))
        add(sid, name, target, status, detail)

    kb_status, kb_detail = verdict(tags.get("S8"))
    if lh:
        a11y = min(v["a11y"] for v in lh.values())
        lh_status = "PASS" if a11y >= A11Y_MIN else "FAIL"
        lh_detail = f"Lighthouse a11y {a11y * 100:.0f}"
    else:
        lh_status, lh_detail = "NOT RUN", "Lighthouse not run"
    statuses = {kb_status, lh_status}
    s8 = "FAIL" if "FAIL" in statuses else "NOT RUN" if "NOT RUN" in statuses else "PASS"
    add("S8", "Accessibility basics", "a11y >= 90, keyboard, reduced motion", s8,
        f"keyboard/reduced-motion: {kb_detail}; {lh_detail}")

    add("S9", "Client brand fit", ">= 4/5 on both questions", "HUMAN", "record by hand at client demo")
    return rows


def seed_check_row() -> dict:
    script = str(ROOT / "eval" / "seed_check.py")
    proc = subprocess.run([sys.executable, script], capture_output=True, text=True)
    last = (proc.stdout.strip().splitlines() or ["no output"])[-1]
    return {"id": "SEED", "metric": "Seed content check", "target": "all checks pass",
            "status": "PASS" if proc.returncode == 0 else "FAIL", "result": last}


def main() -> int:
    rows = [seed_check_row(), *build_rows()]
    RESULTS_FILE.write_text(json.dumps({"data_source": "SEED", "rows": rows}, indent=2))
    print("POC scorecard  [data_source: SEED (placeholder content)]\n")
    print(f"{'#':<6}{'metric':<34}{'status':<9}result")
    for r in rows:
        print(f"{r['id']:<6}{r['metric']:<34}{r['status']:<9}{r['result']}")
    fails = [r["id"] for r in rows if r["status"] == "FAIL"]
    not_run = [r["id"] for r in rows if r["status"] == "NOT RUN"]
    print(f"\nFAIL: {', '.join(fails) or 'none'} | NOT RUN: {', '.join(not_run) or 'none'} | "
          "HUMAN: S1, S2, S9 (never simulated)")
    return 1 if fails and "--strict" in sys.argv else 0


if __name__ == "__main__":
    sys.exit(main())
