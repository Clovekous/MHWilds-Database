"""Build raw/gathering.json: where each item can be gathered.

- Item -> region + zone lists come from the "Gathering" section of each item's page on the
  Monster Hunter Wiki (monsterhunterwiki.org), which credits Cola's interactive map.
- Area centre points and gathering-node coordinates come from Cola's open map viewer data
  (https://github.com/c-ola/wildsmap, data/map_area_points.json and data/gimmickdata.json).

Usage:  python3 -I tools/fetch_gathering.py raw
"""
import json, math, os, re, sys, time, urllib.request, urllib.parse

UA = "mhwilds-fan-database/1.0 (personal project; python urllib)"
API = "https://monsterhunterwiki.org/api.php"
RAW = "https://raw.githubusercontent.com/c-ola/wildsmap/main/data/"
raw = sys.argv[1]
STAGE = {"ST101": "Windward Plains", "ST102": "Scarlet Forest", "ST103": "Oilwell Basin", "ST104": "Iceshard Cliffs", "ST105": "Ruins of Wyveria"}


def get(url):
    for attempt in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90).read()
        except Exception as e:
            err = e
            time.sleep(4 + attempt * 4)
    raise err


def api(**q):
    q["format"] = "json"
    return json.loads(get(API + "?" + urllib.parse.urlencode(q)))


# ---------- wildsmap data (cached)
wm = os.path.join(raw, "wildsmap")
os.makedirs(wm, exist_ok=True)
for f in ("map_area_points.json", "gimmickdata.json"):
    p = os.path.join(wm, f)
    if not os.path.exists(p):
        open(p, "wb").write(get(RAW + f))
areas_raw = json.load(open(os.path.join(wm, "map_area_points.json")))
gim = json.load(open(os.path.join(wm, "gimmickdata.json")))

areas = {}  # region name -> [[zone, x, z]]
centres = []  # (region, zone, x, z)
for st, pts in areas_raw.items():
    if st not in STAGE:
        continue
    for k, p in pts.items():
        zone = int(k.rsplit("_", 1)[1])
        areas.setdefault(STAGE[st], []).append([zone, round(p[0], 1), round(p[2], 1)])
        centres.append((STAGE[st], zone, p[0], p[2]))


def nearest(x, z):
    best = min(centres, key=lambda c: (c[2] - x) ** 2 + (c[3] - z) ** 2)
    return best[0], best[1], math.hypot(best[2] - x, best[3] - z)


nodes = []
for gid, g in gim.items():
    if g.get("map_filtering_type") != "COLLECT" or not g.get("name"):
        continue
    for p in g.get("points") or []:
        region, zone, dist = nearest(p[0], p[2])
        if dist > 400:  # far from any known area: skip
            continue
        nodes.append([g["name"], region, zone, round(p[0], 1), round(p[2], 1)])
print(len(nodes), "gathering nodes")

# ---------- wiki gathering sections
items = json.load(open(os.path.join(raw, "items.json"), encoding="utf-8"))
names = [i["name"] for i in items]
gather = {}
for i in range(0, len(names), 40):
    batch = names[i:i + 40]
    d = api(action="query", titles="|".join(n + " (MHWilds)" for n in batch), prop="revisions", rvprop="content", rvslots="main", redirects="1")
    back = {}
    for n in d["query"].get("normalized", []):
        back[n["to"]] = n["from"]
    for r in d["query"].get("redirects", []):
        back[r["to"]] = back.get(r["from"], r["from"])
    for p in d["query"]["pages"].values():
        if "revisions" not in p:
            continue
        title = back.get(p["title"], p["title"])
        name = title.replace(" (MHWilds)", "")
        text = p["revisions"][0]["slots"]["main"]["*"]
        m = re.search(r"==\s*Gathering[^=]*==(.*?)(?=\n==[^=]|\Z)", text, re.S)
        if not m:
            continue
        out = []
        for line in m.group(1).splitlines():
            lm = re.match(r"\*\s*\[\[([^\]|]+)(?:\|[^\]]*)?\]\]\s*(.*)", line.strip())
            if not lm:
                continue
            region = lm.group(1).strip()
            zones = [int(z) for z in re.findall(r"\d+", lm.group(2))] or [0]
            for z in zones:
                if [region, z] not in out:
                    out.append([region, z])
        if out:
            gather[name] = out
    print(min(i + 40, len(names)), "items checked,", len(gather), "with gathering data")
    time.sleep(0.6)

json.dump({"items": gather, "areas": areas, "nodes": nodes}, open(os.path.join(raw, "gathering.json"), "w", encoding="utf-8"), ensure_ascii=False)
print("saved raw/gathering.json")
