"""Download Monster Hunter Wilds quest data from the Monster Hunter Wiki (Category:MHWilds Quests)
and save it as raw/quests.json for build_db.py.

Usage:  python3 -I tools/fetch_quests.py raw/quests.json
"""
import json, re, sys, time, urllib.request, urllib.parse

UA = "mhwilds-fan-database/1.0 (personal project; python urllib)"
API = "https://monsterhunterwiki.org/api.php"


def api(**q):
    q["format"] = "json"
    url = API + "?" + urllib.parse.urlencode(q)
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:
            err = e
            time.sleep(4 + attempt * 4)
    raise err


def members(cat):
    out, cont = [], {}
    while True:
        d = api(action="query", list="categorymembers", cmtitle="Category:" + cat, cmlimit="500", cmnamespace="0", **cont)
        out += [m["title"] for m in d["query"]["categorymembers"]]
        if "continue" in d:
            cont = {"cmcontinue": d["continue"]["cmcontinue"]}
        else:
            return out


def split_top(s, sep="|"):
    """split on sep at nesting depth 0 for {{ }} and [[ ]]"""
    parts, depth, cur, i = [], 0, [], 0
    while i < len(s):
        two = s[i:i + 2]
        if two in ("{{", "[["):
            depth += 1; cur.append(two); i += 2; continue
        if two in ("}}", "]]"):
            depth -= 1; cur.append(two); i += 2; continue
        if s[i] == sep and depth == 0:
            parts.append("".join(cur)); cur = []; i += 1; continue
        cur.append(s[i]); i += 1
    parts.append("".join(cur))
    return parts


def templates(text, name):
    """yield the inner text of every {{name ...}} occurrence"""
    for m in re.finditer(r"\{\{\s*" + re.escape(name) + r"\s*\|", text):
        i, depth = m.start(), 0
        while i < len(text):
            if text.startswith("{{", i):
                depth += 1; i += 2; continue
            if text.startswith("}}", i):
                depth -= 1; i += 2
                if depth == 0:
                    yield text[m.end():i - 2]
                    break
                continue
            i += 1


def params(inner):
    out = {}
    for p in split_top(inner):
        if "=" in p:
            k, v = p.split("=", 1)
            out[k.strip()] = v.strip()
    return out


def ipu_names(s):
    """names from {{IPU...|Game|Icon|Name|...}} templates"""
    names = []
    for m in re.finditer(r"\{\{\s*IPU\w*\s*\|([^{}]*)\}\}", s):
        pos = [p.strip() for p in split_top(m.group(1)) if "=" not in p]
        kv = params(m.group(1))
        nm = kv.get("name") or (pos[2] if len(pos) > 2 and pos[2] else (pos[1] if len(pos) > 1 else ""))
        if nm:
            names.append(nm)
    return names


def clean(s):
    if not s:
        return ""
    s = re.sub(r"\[\[File:[^\]]*\]\]", "", s)
    s = re.sub(r"\{\{\s*IPU\w*\s*\|([^{}]*)\}\}", lambda m: (ipu_names(m.group(0)) or [""])[0], s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"<br\s*/?>", "; ", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("'''", "").replace("''", "")
    return re.sub(r"\s+", " ", s).strip(" ;")


def section(text, title_re):
    m = re.search(r"^==\s*(" + title_re + r")\s*==\s*$(.*?)(?=^==[^=]|\Z)", text, re.M | re.S)
    return m.group(2) if m else ""


def quest_links(s):
    names = [n for n in ipu_names(s)]
    names += [m.group(1) for m in re.finditer(r"\[\[([^\]|]+) \(MHWilds Quest\)", s)]
    out = []
    for n in names:
        n = re.sub(r"\s*\(MHWilds Quest\)$", "", n).strip()
        if n and n not in out:
            out.append(n)
    return out


titles = members("MHWilds_Quests")
print(len(titles), "quest pages")
cats = {}
for c in ("MHWilds_Event_Quests", "MHWilds_Arena_Quests", "MHWilds_Challenge_Quests", "MHWilds_Special_Quests",
          "MHWilds_Assignment_Quests", "MHWilds_Optional_Quests"):
    for t in members(c):
        cats.setdefault(t, []).append(c.replace("MHWilds_", "").replace("_Quests", "").replace("_", " "))
    time.sleep(0.5)

quests = []
for i in range(0, len(titles), 40):
    batch = titles[i:i + 40]
    d = api(action="query", titles="|".join(batch), prop="revisions", rvprop="content", rvslots="main")
    for p in d["query"]["pages"].values():
        if "revisions" not in p:
            continue
        text = p["revisions"][0]["slots"]["main"]["*"]
        info = {}
        for t in templates(text, "QuestInfobox"):
            info.update(params(t))
        for t in templates(text, "GenericQuestListEntryV2"):
            info.update({k: v for k, v in params(t).items() if v})
        name = info.get("English Name") or info.get("Quest Name") or p["title"].replace(" (MHWilds Quest)", "")
        targets = ipu_names(info.get("Target", "")) or ipu_names(info.get("Goal Icons", ""))
        reqsec = section(text, "Requirements")
        unl = section(text, r"Unlocks[^=]*")
        q = {
            "n": clean(name), "page": p["title"],
            "rank": clean(info.get("Rank")), "stars": int(re.sub(r"\D", "", info.get("Rank Level", "") or "0") or 0),
            "src": clean(info.get("Source")), "imp": clean(info.get("Importance")), "type": clean(info.get("Quest Type")),
            "cat": cats.get(p["title"], []),
            "targets": targets, "sum": clean(info.get("Quest Summary")),
            "loc": clean(info.get("Locale")), "req": clean(info.get("Requirements")),
            "env": clean(info.get("Environment Details")), "season": clean(info.get("Season")),
            "time": clean(info.get("Time Limit")), "fail": clean(info.get("Failure Conditions")),
            "money": clean(info.get("Reward Money")), "special": clean(info.get("Special Rewards")),
            "others": ipu_names(info.get("Other Large Monster Icons", "")),
            "client": clean(info.get("Client")), "d": clean(info.get("Description")),
            "after": [n for n in quest_links(reqsec) if n != clean(name)],
            "unlocks": [n for n in quest_links(unl) if n != clean(name)],
            "unlock_text": clean(unl)[:600],
        }
        quests.append(q)
    print(len(quests), "parsed")
    time.sleep(0.6)

quests.sort(key=lambda q: ({"Low": 0, "High": 1}.get(q["rank"], 2), q["stars"], q["n"]))
json.dump(quests, open(sys.argv[1], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("saved", len(quests))
