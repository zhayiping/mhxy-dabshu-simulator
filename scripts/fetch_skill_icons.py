#!/usr/bin/env python3
"""Build data/skill_icon_map.json from official CBG skill-id icons.

URL pattern is taken from the official xyq tools JS:
  https://cbg-xyq.res.netease.com/images/skill/0{3-digit-id}.gif
For 5-digit ids the official JS uses the id as-is (e.g. 56005.gif).
Only the official per-id image is downloaded here; the one preview-only skill
(源源不绝) uses a crop of the 2026-12-16 player guide screenshot.
"""
from __future__ import annotations

import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "site" / "assets" / "skills"
CATALOG = ROOT / "site" / "data" / "catalog.json"
MAP = ROOT / "data" / "skill_icon_map.json"
UA = "Mozilla/5.0 (compatible; xyq-dabshu-static-research)"


def cand_name(sid: str) -> str:
    return (sid.zfill(4) if len(sid) <= 4 else sid) + ".gif"


def main():
    cat = json.loads(CATALOG.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    by_name, missing, missing_rel = {}, [], []
    for s in cat["skills"]:
        hit = None
        for sid in s.get("ids", []):
            fn = cand_name(sid)
            p = OUT / fn
            if not p.exists():
                url = "https://cbg-xyq.res.netease.com/images/skill/" + fn
                try:
                    req = urllib.request.Request(url, headers={"User-Agent": UA})
                    b = urllib.request.urlopen(req, timeout=20).read()
                    if len(b) > 100 and b[:3] in (b"GIF", b"\xff\xd8\xff", b"\x89PN"):
                        p.write_bytes(b)
                except Exception:
                    pass
            if p.exists():
                hit = {"id": sid, "file": "assets/skills/" + p.name,
                       "url": "https://cbg-xyq.res.netease.com/images/skill/" + p.name,
                       "source": "official_cbg_skill_id"}
                break
        if hit:
            by_name[s["name"]] = hit
        elif s["name"] == "源源不绝" and (OUT / "yuanyuanbujue.png").exists():
            by_name[s["name"]] = {"id": None, "file": "assets/skills/yuanyuanbujue.png",
                                   "source": "2026-12-16玩家图鉴截图裁剪"}
        elif s.get("isSummonSkill") or s.get("inOfficialTable"):
            missing_rel.append(s["name"])
        else:
            missing.append(s["name"])
    obj = {"asOf": "2026-12-21",
           "source": "官方 CBG 技能图标（cbg-xyq.res.netease.com/images/skill/{id}.gif，来自官方工具 JS）+ 2026-12-16玩家图鉴裁剪的源源不绝",
           "mapped": len(by_name), "byName": by_name, "missingNames": missing, "missingRelevant": missing_rel}
    MAP.write_text(json.dumps(obj, ensure_ascii=False, indent=1), encoding="utf-8")
    print("mapped", len(by_name), "missing relevant", missing_rel, "missing other", len(missing))
    if missing_rel:
        raise SystemExit("missing relevant icons: " + ", ".join(missing_rel))


if __name__ == "__main__":
    main()
