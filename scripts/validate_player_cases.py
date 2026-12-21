#!/usr/bin/env python3
"""Validate the curated player success/failure cases and patterns."""
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = json.loads((root / "data" / "player_cases_2026_12.json").read_text(encoding="utf-8"))
cases = data["cases"]
ids = [c["id"] for c in cases]
assert len(ids) == len(set(ids)) == 25
assert Counter(c["case_type"] for c in cases) == {"success": 19, "mixed": 1, "failure": 5}
for c in cases:
    for k in ("id", "case_type", "date", "player", "pet", "goal", "outcome", "lesson", "source_refs", "source_urls", "evidence_level"):
        assert c.get(k), (c["id"], k)
    assert c["source_urls"] and all(u.startswith("https://") for u in c["source_urls"]), c["id"]
    if c["books_used"] is not None:
        assert isinstance(c["books_used"], int) and c["books_used"] >= 1
patterns = data["patterns"]
assert len(patterns) == 7
assert len({p["id"] for p in patterns}) == 7
for p in patterns:
    assert p["statement"] and p["strength"] and p["action"] and p["caveat"]
    assert p["case_ids"] and set(p["case_ids"]) <= set(ids), p["id"]
print("PASS player cases:", len(cases), dict(Counter(c["case_type"] for c in cases)))
print("PASS patterns:", len(patterns), "all case_ids resolve")
