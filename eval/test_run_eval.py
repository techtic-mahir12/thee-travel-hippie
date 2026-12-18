import json

import pytest
from run_eval import lighthouse_summary, playwright_by_tag, verdict


def _report():
    def spec(title, *statuses):
        return {"title": title, "tests": [{"status": s} for s in statuses]}

    inner = [spec("[S6] new pin", "unexpected"), spec("[S7] persists", "skipped")]
    return {"suites": [{"specs": [spec("[S5] home fits", "expected", "expected")],
                        "suites": [{"specs": inner}]}]}


def test_playwright_by_tag_counts_nested_suites():
    counts = playwright_by_tag(_report())
    assert counts["S5"] == {"passed": 2, "failed": 0, "skipped": 0}
    assert counts["S6"]["failed"] == 1
    assert counts["S7"]["skipped"] == 1


def test_verdict_never_passes_when_nothing_ran():
    assert verdict(None)[0] == "NOT RUN"
    assert verdict({"passed": 0, "failed": 0, "skipped": 3})[0] == "NOT RUN"
    assert verdict({"passed": 2, "failed": 0, "skipped": 1})[0] == "PASS"
    assert verdict({"passed": 2, "failed": 1, "skipped": 0})[0] == "FAIL"


def test_lighthouse_summary_uses_median(tmp_path):
    for i, lcp in enumerate([1000, 3000, 2000]):
        lhr = {"finalUrl": "http://x/", "audits": {"largest-contentful-paint": {"numericValue": lcp},
                                                   "interactive": {"numericValue": 4000}},
               "categories": {"accessibility": {"score": 0.95}}}
        (tmp_path / f"lhr-{i}.json").write_text(json.dumps(lhr))
    s = lighthouse_summary(tmp_path)["http://x/"]
    assert s["lcp_ms"] == pytest.approx(2000)
    assert s["runs"] == 3
