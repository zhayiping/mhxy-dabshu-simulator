#!/usr/bin/env python3
"""Transform the official 梦幻西游召唤兽 dataset into the static simulator catalog.

Primary source: official NetEase xyq gsync dataset, op_time 2026-12-15 08:30:02.
Comparisons: official toolbox skill encyclopedia (2026-12-20 snapshot) and the
official 魔兽要诀 reference page (2025-05-28 URL; text last-updated 2012).
"""
from __future__ import annotations

import collections
import datetime as dt
import html
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "site" / "data"
for vendor_candidate in (ROOT / ".vendor", ROOT.parent / "mengyou-dabshu" / ".vendor"):
    if vendor_candidate.exists():
        sys.path.insert(0, str(vendor_candidate))
from bs4 import BeautifulSoup  # type: ignore

TODAY = "2026-12-20"
PPLX_NAMES = {
    "2348": "泡泡灵仙·剑侠客", "2349": "泡泡灵仙·飞燕女", "2354": "泡泡灵仙·骨精灵",
    "2363": "泡泡灵仙·羽灵神", "2355": "泡泡灵仙·神天兵", "2356": "泡泡灵仙·龙太子",
    "2360": "泡泡灵仙·巫蛮儿", "2361": "泡泡灵仙·杀破狼",
}


def clean_text(s) -> str:
    if s is None:
        return ""
    s = html.unescape(str(s))
    s = s.replace("\\n", "\n").replace("\\r", "\n")
    # remove game's RGB markup such as #G, #r, #cff00ff, #W
    s = re.sub(r"#(?:[0-9a-fA-F]{6}|[A-Za-z])", "", s)
    s = re.sub(r"<br\s*/?>", "\n", s, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("\u3000", " ").replace("\xa0", " ")
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n{2,}", "\n", s)
    return s.strip()


def id_list(raw: str):
    return [x.strip() for x in (raw or "").split(",") if x.strip()]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    payload = json.loads((RAW / "xyq_summon_info_2026-12-15.json").read_text(encoding="utf-8"))
    rec = payload["data"][0]
    data = rec["json_data"]
    summons = data["summon"]
    skill_desc = data["skill_desc"]

    # ---- official skill encyclopedia (this snapshot: 2026-12-20)
    tools_soup = BeautifulSoup((RAW / "xyq_tools_2026-12-20.html").read_bytes().decode("gbk", "ignore"), "lxml")
    sec = tools_soup.select_one("#zhs-skill1")
    official_table_names = set()
    official_table_desc = {}
    for tr in sec.select("table.l_table tr"):
        cells = [c.get_text(" ", strip=True) for c in tr.find_all("td")]
        if len(cells) >= 3 and cells[1] and cells[1] != "技能名称":
            official_table_names.add(cells[1])
            official_table_desc.setdefault(cells[1], cells[2])
    # official skill encyclopedia page still has an obvious duplicate row (欣欣向荣)
    # and does not yet include all 2025-2026 skills; only used for metadata labels.

    # ---- official 魔兽要诀 page (classical standard low/high book names)
    book_soup = BeautifulSoup((RAW / "xyq_wish_skills_2025-05-28.html").read_bytes().decode("gb18030", "ignore"), "lxml")
    book_tables = book_soup.find_all("table")
    standard_low, standard_high = set(), set()
    for ti, table in enumerate(book_tables):
        for tr in table.select("tr"):
            cells = [c.get_text(" ", strip=True) for c in tr.find_all("td")]
            if len(cells) >= 3 and cells[1] and cells[1] not in ("技能名称", "图标"):
                (standard_low if ti == 0 else standard_high).add(cells[1])
    standard_book = standard_low | standard_high

    # ---- normalized skill ids / names
    id_to_name = {}
    for sid, v in skill_desc.items():
        nm = clean_text(v.get("name"))
        if nm:
            id_to_name[str(sid).strip()] = nm

    # all ids referenced by any summon field
    refs = collections.defaultdict(set)
    for sid, v in summons.items():
        for field in ("skill1", "skill2", "skill_base"):
            for skid in id_list(v.get(field, "")):
                if skid in id_to_name:
                    refs[skid].add(str(sid))
                else:
                    print("WARN missing skill id", skid, v.get("name"), file=sys.stderr)

    used_ids = {sid for sid in id_to_name if refs.get(sid)}
    used_names = {id_to_name[sid] for sid in used_ids}

    # group names and choose a representative description (prefer used id, then longest cleaned desc)
    by_name = collections.defaultdict(list)
    for sid, v in skill_desc.items():
        nm = id_to_name.get(str(sid).strip())
        if nm:
            by_name[nm].append(str(sid).strip())

    def family_of(nm):
        b = nm
        if b.startswith("超级"):
            b = b[2:]
        elif b.startswith("高级"):
            b = b[2:]
        # official four low/high pairs use different names
        return {"奔雷咒": "雷击", "水漫金山": "水攻", "泰山压顶": "落岩", "地狱烈火": "烈火"}.get(b, b)

    high_to_low = {"奔雷咒": "雷击", "水漫金山": "水攻", "泰山压顶": "落岩", "地狱烈火": "烈火"}
    skill_names = set(by_name)
    skills = []
    for nm in sorted(skill_names):
        ids = by_name[nm]
        # priority for description: used id, official-table row if any -> its effect; else longest
        used_here = [sid for sid in ids if sid in used_ids]
        chosen = used_here[0] if used_here else ids[0]
        desc = ""
        if nm in official_table_desc:
            desc = clean_text(official_table_desc[nm])
        for sid in (used_here or ids):
            cand = clean_text(skill_desc[sid].get("desc"))
            # prefer the longest newest official description; keep table effect as fallback for very short desc
            if len(cand) > len(desc):
                desc = cand
        desc = clean_text(desc)
        pfx = "超级" if nm.startswith("超级") else "高级" if nm.startswith("高级") else None
        base_without_prefix = nm[len(pfx):] if pfx else nm
        if pfx == "超级":
            tier = "超级"
        elif pfx == "高级":
            tier = "高级"
        elif nm in standard_low:
            tier = "低级"
        elif ("高级" + nm) in skill_names or nm in high_to_low or nm in ("雷击", "落岩", "水攻", "烈火"):
            tier = "低级"
        else:
            tier = "特殊"
        skills.append({
            "name": nm,
            "tier": tier,
            "family": family_of(nm),
            "desc": desc,
            "summonCount": 0,
            "isSummonSkill": nm in used_names,
            "inOfficialTable": nm in official_table_names,
            "standardBook": nm in standard_book,
            "isSuper": tier == "超级",
            "ids": ids,
        })

    # add summon counts by name properly from refs
    name_refs = collections.defaultdict(set)
    for sid, pets in refs.items():
        name_refs[id_to_name[sid]].update(pets)
    for s in skills:
        s["summonCount"] = len(name_refs[s["name"]])
        s["isSummonSkill"] = s["summonCount"] > 0

    # ---- pets
    def type_label(v):
        if str(v.get("iType")) == "5":
            return "神兽"
        if str(v.get("iType")) == "6":
            return "泡泡灵仙"
        return "普通召唤兽"

    def group_label(v):
        if str(v.get("iType")) == "5":
            return "神兽"
        if str(v.get("iType")) == "6":
            return "泡泡灵仙"
        if str(v.get("uncommon")) == "1":
            return "稀有召唤兽"
        return "普通召唤兽"

    def names_from(raw):
        out = [id_to_name[i] for i in id_list(raw) if i in id_to_name]
        # preserve order, dedupe
        return list(dict.fromkeys(out))

    pets = []
    for sid, v in summons.items():
        nm = PPLX_NAMES.get(str(sid), clean_text(v.get("name")))
        stage1 = names_from(v.get("skill1", ""))
        stage2 = names_from(v.get("skill2", ""))
        base = names_from(v.get("skill_base", ""))
        t = type_label(v)
        grp = group_label(v)
        if t == "神兽":
            default_skills = list(stage1)
            possible = []
            get_note = "神兽：初始技能列于技能1；skill2为转生后技能列。"
        elif t == "泡泡灵仙":
            default_skills = list(dict.fromkeys(base + stage1))[:4]
            possible = stage1
            get_note = "泡泡灵仙：使用泡泡祈福石与0级召唤兽祈福随机获得；显示技能1 + 专属/必带技能。"
        else:
            # Many rare pets have no "必带" skills. For a usable starting example,
            # fall back to the first few official "possible carried" skills; the
            # UI labels this as an example/initial set, not a guaranteed roll.
            default_skills = list(base) if base else stage1[:4]
            possible = stage1
            get_note = "普通召唤兽：必带技能 + 场景随机携带的可能技能。"
        pets.append({
            "id": str(sid), "name": nm, "carry": int(v.get("carry_lv") or 0),
            "typeCode": str(v.get("iType", "")), "type": t, "group": grp,
            "isRare": str(v.get("uncommon")) == "1",
            "scene": clean_text(v.get("scene")), "desc": clean_text(v.get("desc")),
            "icon": (f"assets/pets/{sid}.png" if (ROOT / "site" / "assets" / "pets" / f"{sid}.png").exists()
                     else f"assets/pets/{sid}.webp" if (ROOT / "site" / "assets" / "pets" / f"{sid}.webp").exists()
                     else None),
            "baseSkills": base, "stage1Skills": stage1, "stage2Skills": stage2,
            "possibleSkills": possible, "defaultSkills": default_skills,
            "getNote": get_note,
            "stats": {
                "attack": [clean_text(x) for x in str(v.get("iStr", "")).split(",") if x != ""],
                "defense": [clean_text(x) for x in str(v.get("iDef", "")).split(",") if x != ""],
                "hp": [clean_text(x) for x in str(v.get("iCor", "")).split(",") if x != ""],
                "mana": [clean_text(x) for x in str(v.get("iMag", "")).split(",") if x != ""],
                "speed": [clean_text(x) for x in str(v.get("iSpe", "")).split(",") if x != ""],
                "dodge": [clean_text(x) for x in str(v.get("iDex", "")).split(",") if x != ""],
                "growth": [clean_text(x) for x in str(v.get("grow", "")).split(",") if x != ""],
                "lifespan": [clean_text(x) for x in str(v.get("iRes", "")).split(",") if x != ""],
            },
        })

    # Snapshot the official-only totals before appending the separate preview layer.
    official_totals = {
        "pets": len(pets),
        "petsByGroup": dict(collections.Counter(p["group"] for p in pets)),
        "skillNames": len(skills),
        "relevantSkills": sum(1 for s in skills if s["isSummonSkill"] or s["inOfficialTable"]),
        "summonRelatedSkills": sum(1 for s in skills if s["isSummonSkill"]),
        "petsWithBaseSkills": sum(1 for p in pets if p["baseSkills"]),
        "petsWithPossibleSkills": sum(1 for p in pets if p["possibleSkills"]),
    }

    # ---- 2026-12-16 time-server dev-test preview layer (not in gSync yet)
    upcoming_path = ROOT / "data" / "upcoming_2026_12.json"
    upcoming = json.loads(upcoming_path.read_text(encoding="utf-8")) if upcoming_path.exists() else None
    preview_new_skills = 0
    if upcoming:
        existing_skill_names = {s["name"] for s in skills}
        for ns in upcoming.get("newSkills", []):
            if ns["name"] in existing_skill_names:
                continue
            skills.append({
                "name": ns["name"], "tier": ns.get("tier", "特殊"), "family": ns.get("family", ns["name"]),
                "desc": ns.get("desc", ""), "summonCount": 0,
                "isSummonSkill": bool(ns.get("isSummonSkill", True)),
                "inOfficialTable": bool(ns.get("inOfficialTable", False)),
                "standardBook": bool(ns.get("standardBook", False)),
                "isSuper": bool(ns.get("isSuper", False)),
                "ids": [], "preview": True,
            })
            preview_new_skills += 1
        skill_lookup = {s["name"]: s for s in skills}
        for rw in upcoming.get("reworkedSkills", []):
            target = skill_lookup.get(rw["name"])
            if target:
                target["previewDesc"] = rw["desc"]
                target["previewNote"] = rw.get("note", "")
                target["previewStatus"] = "dev_test"
        for p in upcoming.get("pets", []):
            possible = list(p.get("possibleSkills", []))
            pets.append({
                "id": p["id"], "name": p["name"], "carry": int(p["carry"]),
                "typeCode": None, "type": p["group"], "group": p["group"],
                "isRare": p["group"] == "稀有召唤兽",
                "scene": p.get("scene", "万寿山（开发测试）"), "desc": p.get("desc", ""),
                "icon": None,
                "baseSkills": list(p.get("baseSkills", [])),
                "stage1Skills": possible, "stage2Skills": [],
                "possibleSkills": possible,
                "defaultSkills": list(p.get("defaultSkills", p.get("baseSkills", []))) or possible[:4],
                "getNote": "开发测试前瞻（非官方 gSync）：2026-12-16起测试，预计12-29全服；技能与数值可能调整。",
                "stats": {
                    k: list(p.get("stats", {}).get(k, []))
                    for k in ["attack", "defense", "hp", "mana", "speed", "dodge", "growth", "lifespan"]
                },
                "preview": True,
                "previewStatus": upcoming.get("status", "开发测试前瞻"),
                "previewFullRelease": upcoming.get("fullRelease"),
                "previewWindow": upcoming.get("testWindow"),
                "carryNote": p.get("carryNote", ""),
                "epithet": p.get("epithet", ""),
                "rarityBasis": p.get("rarityBasis", ""),
            })
        # Recalculate skill references across official + preview pets.
        skill_pet_ids = collections.defaultdict(set)
        for p in pets:
            for nm in p["baseSkills"] + p["stage1Skills"] + p["stage2Skills"]:
                skill_pet_ids[nm].add(p["id"])
        for s in skills:
            s["summonCount"] = len(skill_pet_ids.get(s["name"], set()))
            s["isSummonSkill"] = s["summonCount"] > 0

    # ---- official CBG skill icons by gsync skill id (+ one preview-image crop)
    icon_map_path = ROOT / "data" / "skill_icon_map.json"
    skill_icon_map = json.loads(icon_map_path.read_text(encoding="utf-8")) if icon_map_path.exists() else {"byName": {}}
    icon_by_name = skill_icon_map.get("byName", {})
    for s in skills:
        hit = icon_by_name.get(s["name"])
        if hit:
            s["icon"] = hit["file"]
            s["iconSource"] = hit.get("source")
            s["iconId"] = hit.get("id")
        else:
            s["icon"] = None
            s["iconSource"] = None
            s["iconId"] = None

    # Sort by carry then group then name; stable ID tiebreak
    group_order = {"普通召唤兽": 0, "稀有召唤兽": 1, "神兽": 2, "泡泡灵仙": 3}
    pets.sort(key=lambda p: (p["carry"], group_order.get(p["group"], 9), p["name"],
                             int(p["id"]) if p["id"].isdigit() else 0))

    # counts / labels
    counts = {
        "pets": len(pets),
        "petsByGroup": dict(collections.Counter(p["group"] for p in pets)),
        "petsByType": dict(collections.Counter(p["type"] for p in pets)),
        "skillNames": len(skills),
        "skillIds": len(skill_desc),
        "summonRelatedSkills": sum(1 for s in skills if s["isSummonSkill"]),
        "relevantSkills": sum(1 for s in skills if s["isSummonSkill"] or s["inOfficialTable"]),
        "officialTableSkills": len(official_table_names),
        "standardBookNames": len(standard_book),
        "superSkills": sum(1 for s in skills if s["tier"] == "超级"),
        "petsWithBaseSkills": sum(1 for p in pets if p["baseSkills"]),
        "petsWithPossibleSkills": sum(1 for p in pets if p["possibleSkills"]),
        "previewPets": sum(1 for p in pets if p.get("preview")),
        "previewNewSkills": preview_new_skills,
        "skillIcons": sum(1 for s in skills if s.get("icon")),
        "relevantSkillIcons": sum(1 for s in skills if (s["isSummonSkill"] or s["inOfficialTable"]) and s.get("icon")),
        "official": official_totals,
    }

    # source notes for the UI / report
    sources = [
        {
            "id": "xyq_gsync_2026_12_15",
            "title": "网易《梦幻西游》综合工具箱 · 召唤兽数据（gsync 接口）",
            "url": "https://xyq.163.com/m/tools/?menu=5&type=1",
            "api": "https://comp-sync.webapp.163.com/xyqpets/gsync_keys?tag=xyq_summon_info",
            "fetched_at": TODAY,
            "data_time": rec.get("op_time"),
            "version": "2299",
            "what": "261 只召唤兽的参战等级、类型、场景、初始/可能/必带技能、资质范围；693 条技能描述的官方数据字典。",
        },
        {
            "id": "xyq_tools_2026_12_20",
            "title": "网易《梦幻西游》综合工具箱 · 召唤兽技能图鉴",
            "url": "https://xyq.163.com/m/tools/?menu=5&type=1",
            "fetched_at": TODAY,
            "what": "148个去重技能名的官方图鉴文本（部分旧，不能代表所有2025–2026新技能）。",
        },
        {
            "id": "xyq_wish_2025_05_28",
            "title": "网易《梦幻西游》官网 · 魔兽要诀",
            "url": "https://xyq.163.com/m/introduce/20250528/5015_192882.html",
            "fetched_at": TODAY,
            "what": "经典低级/高级兽诀参考表（页面正文日期较早，仅用于标出标准兽诀名称；最新技能以 gsync 数据字典为准）。",
        },
        {
            "id": "rules_screenshot_2025_04_30",
            "title": "游戏内“规则公示”截图（酸游文章转引）",
            "url": "https://www.suanyou.net/gonglue/ND3qD9jyRL.html",
            "fetched_at": TODAY,
            "what": "0/1/2/3技能时的不遗忘(加格)概率；3技能需参战等级<125。截图存于本地知识库 docs/evidence。",
        },
        {
            "id": "analysis_kb_2026_12_20",
            "title": "本地《梦幻西游电脑版·召唤兽打书知识库》",
            "url": "../mengyou-dabshu/README.md",
            "fetched_at": "2026-12-20",
            "what": "位置论争议、硬冲突清单、先赐福后打书、成本个案、止损原则；并新增2026-12新宠前瞻与逐技能概率公开性复核。",
        },
        {
            "id": "xyq_spell_certification_official",
            "title": "网易《梦幻西游》官网 · 法术召唤兽认证",
            "url": "https://xyq.163.com/m/introduce/20250605/5018_192734.html",
            "fetched_at": TODAY,
            "what": "官方例外：认证后的法宠“天赋技能”在打书时不受影响；本模拟器尚未建模该认证流程。",
        },
        {
            "id": "sina_complaint_2026_10_23",
            "title": "新浪黑猫投诉 · 梦幻打书未公示关键规则（玩家单方投诉，处理中）",
            "url": "https://tousu.sina.com.cn/complaint/view/17402427469",
            "fetched_at": TODAY,
            "what": "2026-10-23：投诉者称打书界面未显著公示逐技能覆盖概率/权重/风险并要求客服书面说明。投诉未结论，不能证明隐藏权重，但反映公开性不足；支持本器把逐技能分布标为未公开假设。",
        },
        {
            "id": "official_skill_icons_2026_12_21",
            "title": "网易 CBG 召唤兽技能图标资源 · 按 gsync 技能 ID 取得",
            "url": "https://cbg-xyq.res.netease.com/images/skill/",
            "fetched_at": "2026-12-21",
            "what": "官方工具 JS 使用 cbg-xyq/images/skill/{补足4位或原ID}.gif。成功取得 312 个技能名图标（覆盖全部 210 个官方相关技能）；新增预览技能“源源不绝”的图标是 2026-12-16 玩家图鉴截图裁剪，非官方单独图标。其余 290 个非召唤兽技能字典条目无同源图标，用字印兜底。",
        },
    ]
    if upcoming:
        for src in upcoming.get("sources", []):
            sources.append({
                "id": src["id"], "title": src["title"], "url": src["url"],
                "fetched_at": src.get("date", TODAY), "what": src["what"],
            })

    # Hard conflicts are stored as family sets, applied symmetrically after family normalization.
    conflicts = {
        "description": "已核实的硬互斥：不能共存。按技能家族（去掉 高级/超级 前缀后的名字）比较；未列入不代表游戏内一定可共存。",
        "pairs": [
            {"a": ["神佑复生"], "b": ["鬼魂术"], "why": "官方2009维护公告：拥有鬼魂术时不能被赋予神佑复生，反之亦然（含各级）。"},
            {"a": ["否定信仰"], "b": ["感知", "隐身", "驱鬼", "雷属性吸收", "土属性吸收", "火属性吸收", "水属性吸收", "鬼魂术", "神佑复生", "神迹"], "why": "17173 转官方论坛2024冲突整理：否定信仰与信仰类不能共存，含低/高/超级。"},
            {"a": ["天狐之舞"], "b": ["感知", "隐身", "驱鬼", "雷属性吸收", "土属性吸收", "火属性吸收", "水属性吸收", "鬼魂术", "神佑复生", "神迹"], "why": "17173 2024：天狐之舞类似于否定信仰，与信仰类技能冲突。"},
            {"a": ["天狐之舞"], "b": ["出其不意"], "why": "17173 2024：觉醒涂山雪的天狐之舞与出其不意互斥。"},
            {"a": ["茁壮", "欣欣向荣"], "b": ["神佑复生", "鬼魂术"], "why": "技能效果说明自身无法触发神佑/鬼魂（家族互斥）。"},
        ],
    }

    catalog = {
        "meta": {
            "title": "梦幻西游电脑版 · 召唤兽打书模拟器",
            "asOf": TODAY,
            "dataTime": rec.get("op_time"),
            "dataVersion": "2299",
            "gsyncCheckedAt": TODAY,
            "preview": ({
                "label": upcoming.get("status", "开发测试前瞻"),
                "versionLabel": upcoming.get("versionLabel"),
                "asOf": upcoming.get("asOf"),
                "testWindow": upcoming.get("testWindow"),
                "fullRelease": upcoming.get("fullRelease"),
                "notice": upcoming.get("notice", ""),
                "sources": upcoming.get("sources", []),
            } if upcoming else None),
            "scope": "电脑版时间服召唤兽；不含手游、畅玩服、网页版、孩子系统。含10只时间服开发测试前瞻（preview=true，合计271只）。",
            "counts": counts,
            "sources": sources,
            "conflictRule": conflicts,
            "rules": {
                "noForget": [
                    {"min": 0, "max": 0, "prob": 1.0, "when": "学习前0个技能"},
                    {"min": 1, "max": 1, "prob": 0.2, "when": "学习前1个技能"},
                    {"min": 2, "max": 2, "prob": 0.1, "when": "学习前2个技能"},
                    {"min": 3, "max": 3, "prob": 0.05, "when": "学习前3个技能且参战等级<125"},
                    {"min": 3, "max": 3, "prob": 0.0, "when": "学习前3个技能且参战等级≥125"},
                    {"min": 4, "max": 99, "prob": 0.0, "when": "学习前≥4个技能（不会加格）"},
                ],
                "maxSlots": 24,
                "ruleSource": "2025-04-30 游戏内规则公示截图（本地知识库）+ 官方 2009-01 公告；非官方模拟器，逐技能掉率未公开，本器按等概率随机假设。",
                "placeboNote": "位置论/时辰论/维护刷新等未作为确定性规则建模；它们属于本库 K03/K04 的争议/未证实内容。",
                "perSkillDrop": {
                    "status": "not_public",
                    "model": "uniform",
                    "note": "逐技能顶替概率没有官方公示；‘等概率抽一个’只是本器的中性建模假设，并非官方规则。2026-10-23 还有玩家投诉要求官方公示覆盖概率与权重。",
                },
                "certification": {
                    "status": "not_modeled",
                    "title": "法术召唤兽认证（官方例外）",
                    "note": "官方：认证后的召唤兽，天赋技能在打书时不会受到影响。条件与赠技见官网《法术召唤兽认证》。本器尚未建模该认证流程。",
                    "url": "https://xyq.163.com/m/introduce/20250605/5018_192734.html",
                },
            },
        },
        "pets": pets,
        "skills": skills,
    }

    (OUT / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    case_src = ROOT / "data" / "player_cases_2026_12.json"
    if case_src.exists():
        shutil.copyfile(case_src, OUT / "player_cases_2026_12.json")
    # readable summary for docs
    summary = {
        "asOf": TODAY, "dataTime": rec.get("op_time"), "counts": counts,
        "groups": {k: [p["name"] for p in pets if p["group"] == k][:10] for k in counts["petsByGroup"]},
        "preview": ({
            "label": upcoming.get("status"), "count": counts["previewPets"],
            "newSkill": [x["name"] for x in upcoming.get("newSkills", [])],
            "testWindow": upcoming.get("testWindow"), "fullRelease": upcoming.get("fullRelease"),
        } if upcoming else None),
    }
    (ROOT / "data" / "data_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False, indent=1))
    print("catalog bytes", (OUT / "catalog.json").stat().st_size)
    # checks
    missing = [s["name"] for s in skills if not s["desc"]]
    assert not missing, missing[:20]
    print("WARN empty desc", len(missing))
    # enforce basic source freshness
    assert rec.get("op_time", "").startswith("2026-12-15")
    print("OK")


if __name__ == "__main__":
    main()
