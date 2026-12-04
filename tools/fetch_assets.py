"""Download Monster Hunter Wilds icons, region art and camp map screenshots from the
Monster Hunter Wiki (monsterhunterwiki.org) for the images used by docs/.

Usage:  python3 -I tools/fetch_assets.py docs/db.js docs/img
Writes image files under docs/img/ and docs/img/manifest.js (window.IMG).
Files already on disk are skipped, so re-running only fetches what's missing.
Images are game assets (c) Capcom, collected by the wiki community; for personal, non-commercial use.
"""
import json, os, re, sys, time, urllib.request, urllib.parse

UA = "mhwilds-fan-database/1.0 (personal project; python urllib)"
API = "https://monsterhunterwiki.org/api.php"
db_path, out = sys.argv[1], sys.argv[2]
D = json.loads(open(db_path, encoding="utf-8").read()[len("window.DB="):].rstrip().rstrip(";"))


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # retry politely
            time.sleep(2 + attempt * 3)
            err = e
    raise err


def api(**q):
    q.update(format="json")
    return json.loads(get(API + "?" + urllib.parse.urlencode(q)))


def list_prefix(prefix):
    names, cont = [], {}
    while True:
        d = api(action="query", list="allimages", aiprefix=prefix, ailimit="500", **cont)
        names += [x["name"] for x in d["query"]["allimages"]]
        if "continue" in d:
            cont = {"aicontinue": d["continue"]["aicontinue"]}
        else:
            return names


def resolve(titles, width=None):
    """title -> download url (thumb when width given)"""
    res = {}
    titles = list(dict.fromkeys(titles))
    for i in range(0, len(titles), 25):
        q = dict(action="query", titles="|".join("File:" + t for t in titles[i:i + 25]), prop="imageinfo", iiprop="url")
        if width:
            q["iiurlwidth"] = str(width)
        d = api(**q)
        if "query" not in d:
            print("API problem:", json.dumps(d)[:300]); time.sleep(3); continue
        norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
        for p in d["query"]["pages"].values():
            ii = p.get("imageinfo")
            if not ii:
                continue
            t = p["title"]
            src = norm.get(t, t)[5:]
            res[src] = ii[0].get("thumburl") or ii[0]["url"]
        time.sleep(0.3)
    return res


jobs = []  # (title, width, relpath)
manifest = {"m": {}, "i": {}, "d": {}, "w": {}, "a": {}, "t": [], "s": {}, "k": {}, "loc": {}, "camp": {}, "z": None}


def add(title, rel, width=None):
    jobs.append((title, width, rel))
    return "img/" + rel


slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

# ---- existing item-style icon names on the wiki
print("listing wiki icon files…")
existing = set()
for pre in ("MHWA-", "MHWilds-"):
    for n in list_prefix(pre):
        existing.add(n.replace("_", " "))
print(len(existing), "files with icon prefixes")


def find(name, ext=("png", "webp")):
    for pre in ("MHWA-", "MHWilds-"):
        for e in ext:
            t = f"{pre}{name}.{e}"
            if t in existing:
                return t
    return None


# ---- monsters
for m in D["monsters"]:
    t = find(f"{m['n']} Icon", ("webp", "png"))
    if t:
        manifest["m"][m["id"]] = add(t, f"m/{m['id']}.webp" if t.endswith("webp") else f"m/{m['id']}.png", 160)
    else:
        print("no monster icon:", m["n"])

# ---- extra monsters named in quests (small monsters, variants)
manifest["mx"] = {}
known = {m["n"] for m in D["monsters"]}
for q in D.get("quests", []):
    for nm in q["tg"] + []:
        if nm in known or nm in manifest["mx"]:
            continue
        t = find(f"{nm} Icon", ("webp", "png"))
        if t:
            manifest["mx"][nm] = add(t, "m/x-" + slug(nm) + "." + t.rsplit(".", 1)[1], 160)

# ---- items
KIND = {"potion": "Medicine", "curative": "Medicine", "powder": "Chemical", "slinger-ammo": "Pod", "camping-kit": "Tent",
        "grill": "Spit", "plant": "Herb", "honey": "Chemical", "extract": "Chemical", "gem": "Ball", "ammo-basic": "Ammo",
        "ammo-special": "Ammo Pierce", "ammo-slug": "Ammo Spread", "ammo-utility": "Ammo Sticky", "ammo-heavy": "Ammo Cluster",
        "trap-tool": "Box", "smoke": "Smoke Bomb", "skull": "Head", "poop": "Dung", "medulla": "Monster Part", "nut": "Seed",
        "mystery-decoration": "Decoration-Random-Armor", "mystery-artian": "Weapon Shard-Random", "mantle": "Cape",
        "fishing-rod": "Bait", "cooking-cheese": "Ingredient Cheese", "cooking-mushroom": "Ingredient Mushroom",
        "cooking-shellfish": "Ingredient Shrimp", "cooking-egg": "Ingredient Eggs", "cooking-garlic": "Ingredient Garlic",
        "question": "Question Mark", "web": "Spiderweb", "sprout": "Seed", "certificate": "Ticket", "mystery-material": "Pouch",
        "voucher": "Meal Ticket", "phial": "Coating", "unknown": "Question Mark"}
COLOR = {"sky": "Light Blue", "ivory": "Tan", "ultramarine": "Dark Blue", "moss-green": "Moss", "blue-purple": "Violet",
         "dark-purple": "Dark Purple", "sage-green": "Light Green", "none": "White", None: "White"}


def item_icon(kind, color):
    k = KIND.get(kind) or " ".join(w.capitalize() for w in (kind or "question").split("-"))
    c = COLOR.get(color) or " ".join(w.capitalize() for w in color.split("-"))
    for kk in (k, k.replace(" ", "-")):
        for cc in (c, "White", "Base"):
            t = find(f"{kk} Icon {cc}")
            if t:
                return t
    return find("Question Mark Icon White")


for it in D["items"]:
    t = item_icon(it["ic"], it["co"])
    if t:
        manifest["i"][it["id"]] = add(t, "i/" + slug(t.split("-", 1)[1].rsplit(".", 1)[0]) + "." + t.rsplit(".", 1)[1])

# ---- decorations
for d in D["decos"]:
    kind = "Sword" if d["k"] == "weapon" else "Armor"
    c = COLOR.get(d["co"]) or (d["co"] or "white").capitalize()
    t = find(f"Decoration Level {d['sl']}-{kind} Icon {c}") or find(f"Decoration Level {d['sl']}-{kind} Icon White") or find(f"Decoration Level {d['sl']} Icon {c}")
    if t:
        manifest["d"][d["id"]] = add(t, "d/" + slug(t.split("-", 1)[1].rsplit(".", 1)[0]) + ".png")

# ---- equipment by rarity
WNAME = {"great-sword": "Great Sword", "long-sword": "Long Sword", "sword-shield": "Sword and Shield", "dual-blades": "Dual Blades",
         "hammer": "Hammer", "hunting-horn": "Hunting Horn", "lance": "Lance", "gunlance": "Gunlance", "switch-axe": "Switch Axe",
         "charge-blade": "Charge Blade", "insect-glaive": "Insect Glaive", "bow": "Bow", "light-bowgun": "Light Bowgun",
         "heavy-bowgun": "Heavy Bowgun"}
ANAME = {"head": "Helmet", "chest": "Chestplate", "arms": "Armguards", "waist": "Waist", "legs": "Leggings"}


def rare_set(name, key):
    arr = []
    for r in range(9):
        t = find(f"{name} Icon Rare {r}")
        arr.append(add(t, f"e/{key}-{r}.png") if t else None)
    return arr


for k, n in WNAME.items():
    manifest["w"][k] = rare_set(n, k)
for k, n in ANAME.items():
    manifest["a"][k] = rare_set(n, k)
manifest["t"] = rare_set("Talisman", "talisman")

# ---- elements / status / skill categories / zenny
STATUS = {"fire": "Fireblight", "water": "Waterblight", "thunder": "Thunderblight", "ice": "Iceblight", "dragon": "Dragonblight",
          "poison": "Poison", "paralysis": "Paralysis", "sleep": "Sleep", "blastblight": "Blastblight", "stun": "Stun",
          "exhaust": "Exhaust"}
for k, n in STATUS.items():
    t = find(f"{n} Icon")
    if t:
        manifest["s"][k] = add(t, f"s/{k}.png")
SKILL = {"attack": "Attack", "offense": "Empower", "defense": "Defense", "set": "Set", "group": "Group", "utility": "Reinforce",
         "ranged": "Ammo", "element": "Element", "item": "Item", "handicraft": "Sharpness", "affinity": "Affinity",
         "gathering": "Gathering", "stamina": "Stamina", "health": "Health"}
for k, n in SKILL.items():
    t = find(f"{n} Skill Icon")
    if t:
        manifest["k"][k] = add(t, f"k/{k}.png")
t = find("Zenny Icon")
if t:
    manifest["z"] = add(t, "zenny.png")

# ---- regions: banner art + camp map screenshots
for loc in D["locations"]:
    rn = loc["n"]
    t = find(f"{rn} Screenshot Plenty 001", ("webp", "png", "jpg"))
    if t:
        manifest["loc"][loc["id"]] = add(t, f"loc/{loc['id']}.webp", 1400)
    files = [n.replace("_", " ") for n in list_prefix(f"MHWilds_-_{rn.replace(' ', '_')}_-_")]
    camps = []
    for ci, c in enumerate(loc["camps"]):
        m = re.match(r"Area (\d+): (.+)", c[0])
        if not m:
            camps.append(None); continue
        area, nm = m.group(1), m.group(2)
        key = f" - Area {area} "
        cand = [f for f in files if key in f]
        best = [f for f in cand if nm.split()[0].lower() in f.lower()] or cand
        mp = next((f for f in best if "Map Screenshot" in f), None)
        ph = next((f for f in best if "Camp Screenshot" in f and "Map" not in f), None)
        camps.append([add(mp, f"camp/{loc['id']}-{ci}-map.webp", 720) if mp else None,
                      add(ph, f"camp/{loc['id']}-{ci}-photo.webp", 720) if ph else None])
    manifest["camp"][loc["id"]] = camps
    time.sleep(0.3)

# ---- download
uniq = {j[2]: j for j in jobs}
todo = [j for j in uniq.values() if not os.path.exists(os.path.join(out, j[2]))]
print(f"{len(jobs)} images referenced, {len(todo)} to download")
by_w = {}
for t, w, rel in todo:
    by_w.setdefault(w, []).append((t, rel))
done = 0
for w, lst in by_w.items():
    urls = resolve([t for t, _ in lst], w)
    seen = {}
    for t, rel in lst:
        u = urls.get(t)
        if not u:
            print("unresolved", t); continue
        p = os.path.join(out, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        if u in seen:  # same source file, copy
            open(p, "wb").write(open(seen[u], "rb").read()); continue
        open(p, "wb").write(get(u))
        seen[u] = p
        done += 1
        if done % 50 == 0:
            print(done, "downloaded")
        time.sleep(0.12)

# drop manifest entries whose file is missing
def ok(v):
    return v if v and os.path.exists(os.path.join(out, v[4:])) else None
for k in ("m", "mx", "i", "d", "s", "k", "loc"):
    manifest[k] = {kk: vv for kk, vv in manifest[k].items() if ok(vv)}
for k in ("w", "a"):
    manifest[k] = {kk: [ok(x) for x in vv] for kk, vv in manifest[k].items()}
manifest["t"] = [ok(x) for x in manifest["t"]]
manifest["camp"] = {kk: [[ok(a), ok(b)] if c else None for c in vv for a, b in [c or [None, None]]] for kk, vv in manifest["camp"].items()}
manifest["z"] = ok(manifest["z"])
with open(os.path.join(out, "manifest.js"), "w") as f:
    f.write("window.IMG=" + json.dumps(manifest, separators=(",", ":")) + ";\n")
print("done; manifest written", {k: len(v) if hasattr(v, '__len__') else v for k, v in manifest.items()})
