"""Build docs/db.js from raw MH Wilds JSON downloaded from https://wilds.mhdb.io/en/<endpoint>.

Usage:  python3 -I tools/build_db.py <raw_json_dir> <output_db_js>
Endpoints expected in raw dir: monsters, weapons, armor, armorsets (armor/sets), skills, items,
decorations, charms, locations, melodies (weapons/hunting-horn/melodies).
"""
import json
import sys
import os

src, out = sys.argv[1], sys.argv[2]


def load(name):
    with open(os.path.join(src, name + ".json"), encoding="utf-8") as f:
        return json.load(f)


def mats(lst):
    return [[m["item"]["id"], m["quantity"]] for m in (lst or [])]


def sk(lst):
    return [[s["skill"]["id"], s["level"]] for s in (lst or [])]


items = [
    {
        "id": i["id"], "n": i["name"], "r": i["rarity"], "d": i["description"], "v": i["value"],
        "cl": i["carryLimit"], "ic": (i.get("icon") or {}).get("kind"), "co": (i.get("icon") or {}).get("color"),
        "rec": [[[x["id"] for x in r["inputs"]], r["amount"]] for r in i["recipes"]],
    }
    for i in load("items")
]
known_items = {i["id"] for i in items}


def ensure_item(it):
    # some nested items may be missing from /items; add them
    if it["id"] not in known_items:
        known_items.add(it["id"])
        items.append({"id": it["id"], "n": it["name"], "r": it.get("rarity", 1), "d": it.get("description", ""),
                      "v": it.get("value", 0), "cl": it.get("carryLimit", 0),
                      "ic": (it.get("icon") or {}).get("kind"), "co": (it.get("icon") or {}).get("color"), "rec": []})


monsters = []
for m in load("monsters"):
    rewards = []
    for r in m["rewards"]:
        ensure_item(r["item"])
        rewards.append([r["item"]["id"], [[c["kind"], c["rank"], c["quantity"], c["chance"], c["part"]] for c in r["conditions"]]])
    weak = []
    for w in m["weaknesses"]:
        key = w.get("element") or w.get("status") or w.get("effect")
        weak.append([w["kind"], key, w.get("level", 1), w.get("condition")])
    res = []
    for w in m["resistances"]:
        key = w.get("element") or w.get("status") or w.get("effect")
        res.append([w["kind"], key, w.get("condition")])
    monsters.append({
        "id": m["id"], "n": m["name"], "k": m["kind"], "sp": m["species"], "d": m["description"],
        "f": m.get("features"), "t": m.get("tips"), "hp": m.get("baseHealth"), "sz": m.get("size"),
        "loc": [l["id"] for l in m["locations"]], "el": m.get("elements", []),
        "ail": [a.get("name") if isinstance(a, dict) else a for a in m.get("ailments", [])],
        "wk": weak, "rs": res,
        "pt": [[p["kind"], p.get("health"), p["multipliers"], p.get("kinsectEssence")] for p in m["parts"]],
        "rw": rewards, "var": [v["name"] for v in m.get("variants", [])],
    })

skills = [
    {"id": s["id"], "n": s["name"], "k": s["kind"], "d": s.get("description"),
     "ic": (s.get("icon") or {}).get("kind"),
     "rk": [[r["level"], r.get("name"), r["description"]] for r in s["ranks"]]}
    for s in load("skills")
]

weapons = []
for w in load("weapons"):
    c = w.get("crafting") or {}
    for m in (c.get("craftingMaterials") or []) + (c.get("upgradeMaterials") or []):
        ensure_item(m["item"])
    e = {
        "id": w["id"], "n": w["name"], "k": w["kind"], "r": w["rarity"], "d": w.get("description"),
        "atk": w["damage"]["display"], "raw": w["damage"]["raw"], "aff": w.get("affinity", 0),
        "def": w.get("defenseBonus", 0), "es": w.get("elderseal"), "sl": w.get("slots", []),
        "sp": [[s.get("element") or s.get("status"), s["damage"]["display"], s.get("hidden", False)] for s in w["specials"]],
        "sk": sk(w["skills"]), "ser": (w.get("series") or {}).get("name"),
        "sh": w.get("sharpness"), "hc": w.get("handicraft"),
        "prev": (c.get("previous") or {}).get("id"), "br": [b["id"] for b in c.get("branches", [])],
        "cm": mats(c.get("craftingMaterials")), "cz": c.get("craftingZennyCost", 0),
        "um": mats(c.get("upgradeMaterials")), "uz": c.get("upgradeZennyCost", 0),
        "cr": c.get("craftable", False), "col": c.get("column"), "row": c.get("row"),
    }
    if "phial" in w:
        p = w["phial"]
        e["ph"] = p if isinstance(p, str) else [p.get("kind"), (p.get("damage") or {}).get("display")]
    if "shell" in w:
        e["shell"] = [w["shell"], w.get("shellLevel")]
    if "coatings" in w:
        e["coat"] = w["coatings"]
    if "ammo" in w:
        e["ammo"] = [[a["kind"], a["level"], a["capacity"], a.get("rapid", False)] for a in w["ammo"]]
        e["sa"] = w.get("specialAmmo")
    if "kinsectLevel" in w:
        e["kl"] = w["kinsectLevel"]
    if "melody" in w:
        e["mel"] = (w.get("melody") or {}).get("id")
        e["eb"] = (w.get("echoBubble") or {}).get("name")
        e["ew"] = (w.get("echoWave") or {}).get("name")
    weapons.append(e)

armor = []
for a in load("armor"):
    cr = a.get("crafting") or {}
    for m in cr.get("materials") or []:
        ensure_item(m["item"])
    r = a["resistances"]
    armor.append({
        "id": a["id"], "n": a["name"], "k": a["kind"], "rk": a["rank"], "r": a["rarity"], "d": a.get("description"),
        "df": [a["defense"]["base"], a["defense"]["max"]],
        "res": [r["fire"], r["water"], r["thunder"], r["ice"], r["dragon"]],
        "sk": sk([s for s in a["skills"] if not s.get("setPiecesRequired")]),
        "sl": a.get("slots", []), "set": (a.get("armorSet") or {}).get("id"),
        "m": mats(cr.get("materials")), "z": cr.get("zennyCost", 0),
    })


def bonus(b):
    if not b:
        return None
    return [b["skill"]["id"], [[r["pieces"], r["skill"].get("name"), r["skill"]["description"]] for r in b["ranks"]]]


sets = [{"id": s["id"], "n": s["name"], "b": bonus(s.get("bonus")), "g": bonus(s.get("groupBonus"))} for s in load("armorsets")]

decos = [
    {"id": d["id"], "n": d["name"], "sl": d["slot"], "r": d["rarity"], "k": d["kind"], "sk": sk(d["skills"]),
     "co": (d.get("icon") or {}).get("color"), "v": d.get("value")}
    for d in load("decorations")
]

charms = []
for c in load("charms"):
    ranks = []
    for r in c["ranks"]:
        cr = r.get("crafting") or {}
        for m in cr.get("materials") or []:
            ensure_item(m["item"])
        ranks.append({"id": r["id"], "n": r["name"], "lv": r["level"], "r": r["rarity"], "d": r.get("description"),
                      "sk": sk(r["skills"]), "m": mats(cr.get("materials")), "z": cr.get("zennyCost", 0),
                      "cr": cr.get("craftable", False)})
    charms.append({"id": c["id"], "rk": ranks})

locations = [
    {"id": l["id"], "n": l["name"], "z": l["zoneCount"],
     "camps": [[c["name"], c["zone"], c.get("risk"), c.get("floor"), round((c.get("position") or {}).get("x", 0), 1), round((c.get("position") or {}).get("z", 0), 1)] for c in l["camps"]]}
    for l in load("locations")
]

melodies = [{"id": m["id"], "notes": m["notes"], "songs": [[s["name"], s["sequence"]] for s in m["songs"]]} for m in load("melodies")]

# quests (from tools/fetch_quests.py, Monster Hunter Wiki)
quests = []
qpath = os.path.join(src, "quests.json")
if os.path.exists(qpath):
    with open(qpath, encoding="utf-8") as f:
        rq = json.load(f)
    mon_by_name = {m["n"].lower(): m["id"] for m in monsters}
    loc_by_word = {}
    for l in locations:
        loc_by_word[l["n"].lower()] = l["id"]
        loc_by_word[l["n"].split()[-1].lower()] = l["id"]
        loc_by_word[l["n"].split()[0].lower()] = l["id"]
    names = {q["n"] for q in rq}
    for i, q in enumerate(rq):
        lw = q["loc"].lower().strip()
        quests.append({
            "id": i + 1, "n": q["n"], "rk": q["rank"], "st": q["stars"], "ty": q["type"], "cat": (q["cat"] or [q["imp"] or "Other"])[0],
            "tg": q["targets"], "tm": [mon_by_name[t.lower()] for t in q["targets"] if t.lower() in mon_by_name],
            "sum": q["sum"], "loc": loc_by_word.get(lw) or loc_by_word.get(lw.split()[0] if lw else ""), "lt": q["loc"],
            "req": q["req"], "env": q["env"], "sea": q["season"], "tl": q["time"], "fail": q["fail"], "z": q["money"],
            "sp": q["special"], "oth": [mon_by_name[t.lower()] for t in q["others"] if t.lower() in mon_by_name],
            "cl": q["client"], "d": q["d"],
            "aft": [n for n in q["after"] if n in names], "unl": [n for n in q["unlocks"] if n in names], "ut": q["unlock_text"],
        })

# gathering (from tools/fetch_gathering.py)
areas, nodes, node_types = {}, [], []
gpath = os.path.join(src, "gathering.json")
if os.path.exists(gpath):
    with open(gpath, encoding="utf-8") as f:
        g = json.load(f)
    loc_id = {l["n"]: l["id"] for l in locations}
    by_name = {i["n"]: i for i in items}
    for name, lst in g["items"].items():
        it = by_name.get(name)
        if it:
            it["g"] = [[loc_id[r], z] for r, z in lst if r in loc_id]
    for r, lst in g["areas"].items():
        if r in loc_id:
            areas[loc_id[r]] = sorted(lst)
    tidx = {}
    for n, r, z, x, zz in g["nodes"]:
        if r not in loc_id:
            continue
        if n not in tidx:
            tidx[n] = len(node_types); node_types.append(n)
        nodes.append([tidx[n], loc_id[r], z, x, zz])

# small monsters (from tools/fetch_small.py, Monster Hunter Wiki)
small = []
spath = os.path.join(src, "small.json")
if os.path.exists(spath):
    iname = {i["n"]: i["id"] for i in items}
    lname = {l["n"]: l["id"] for l in locations}
    for i, m in enumerate(json.load(open(spath, encoding="utf-8"))):
        small.append({"id": i + 1, "n": m["n"], "cls": m["cls"], "d": m["d"], "map": m["map"], "weak": m["weak"],
                      "loc": [lname[l] for l in m["loc"] if l in lname], "flash": m["flash"], "ic": m.get("ic"),
                      "dr": {rk: [[g, me, iname.get(n, n), c] for g, me, n, c in rows] for rk, rows in m["drops"].items()}})

db = {"small": small, "areas": areas, "nodes": nodes, "nodeTypes": node_types, "quests": quests, "items": items, "monsters": monsters, "skills": skills, "weapons": weapons, "armor": armor, "sets": sets,
      "decos": decos, "charms": charms, "locations": locations, "melodies": melodies}
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w", encoding="utf-8") as f:
    f.write("window.DB=")
    json.dump(db, f, ensure_ascii=False, separators=(",", ":"))
    f.write(";\n")
print({k: len(v) for k, v in db.items()}, os.path.getsize(out), "bytes")
