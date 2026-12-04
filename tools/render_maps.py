"""Render a top-down picture of each region from Cola's open 3D map (https://github.com/c-ola/wildsmap)
and save docs/img/map/{locId}.jpg plus docs/img/maps.js (window.RMAP = bounds in game x/z coordinates).

Needs Google Chrome (headless, software WebGL) and an internet connection (three.js loads from unpkg).
Usage:  python3 -I tools/render_maps.py docs/db.js docs/img
"""
import functools, http.server, json, os, subprocess, sys, threading, urllib.request

UA = "mhwilds-fan-database/1.0 (personal project; python urllib)"
ASSET_URL = "https://raw.githubusercontent.com/c-ola/wildsmap/main/public/assets/"
ASSETS = ["map.glb", "maindiffuse.png", "mainotherdiffuse.png", "mainOther01Diffuse.png", "mainOther02Diffuse.png",
          "walldiffuse.png", "outlinediffuse.png", "normalv2.png"]
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
# height slice per region (regions stack on top of each other, e.g. Wyveria lies under the forest)
YCLIP = {"Windward Plains": (-90, 140), "Scarlet Forest": (-5, 240), "Oilwell Basin": (-230, 25),
         "Iceshard Cliffs": (-20, 190), "Ruins of Wyveria": (-320, -15)}
WIDTH = 3000

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
db = json.loads(open(sys.argv[1], encoding="utf-8").read()[10:-2])
out = sys.argv[2]
os.makedirs(os.path.join(out, "map"), exist_ok=True)
adir = os.path.join(root, "raw", "wildsmap", "assets")
os.makedirs(adir, exist_ok=True)
for f in ASSETS:
    p = os.path.join(adir, f)
    if not os.path.exists(p):
        print("downloading", f)
        open(p, "wb").write(urllib.request.urlopen(urllib.request.Request(ASSET_URL + f, headers={"User-Agent": UA}), timeout=300).read())

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=root))
threading.Thread(target=srv.serve_forever, daemon=True).start()
port = srv.server_address[1]

rmap = {}
for loc in db["locations"]:
    lid, name = str(loc["id"]), loc["n"]
    pts = [(a[1], a[2]) for a in db["areas"].get(lid, [])] + [(c[4], c[5]) for c in loc["camps"] if c[4] or c[5]]
    pts += [(n[3], n[4]) for n in db["nodes"] if str(n[1]) == lid]
    if not pts or name not in YCLIP:
        continue
    x0, x1 = min(p[0] for p in pts), max(p[0] for p in pts)
    z0, z1 = min(p[1] for p in pts), max(p[1] for p in pts)
    pad = max(x1 - x0, z1 - z0) * .1 + 30
    x0, x1, z0, z1 = [round(v) for v in (x0 - pad, x1 + pad, z0 - pad, z1 + pad)]
    h = round(WIDTH * (z1 - z0) / (x1 - x0))
    y0, y1 = YCLIP[name]
    png = os.path.join(out, "map", lid + ".png")
    url = f"http://127.0.0.1:{port}/tools/map_render.html?a=/raw/wildsmap/assets/&x0={x0}&x1={x1}&z0={z0}&z1={z1}&ymin={y0}&ymax={y1}"
    subprocess.run([CHROME, "--headless=new", "--user-data-dir=" + os.path.join(adir, ".chrome"), "--use-angle=swiftshader",
                    "--enable-unsafe-swiftshader", "--hide-scrollbars", "--virtual-time-budget=60000",
                    f"--window-size={WIDTH},{h}", "--screenshot=" + png, url], capture_output=True, timeout=300)
    jpg = os.path.join(out, "map", lid + ".jpg")
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "78", png, "--out", jpg], capture_output=True)
    os.remove(png)
    rmap[lid] = {"src": f"img/map/{lid}.jpg", "x0": x0, "x1": x1, "z0": z0, "z1": z1}
    print(name, rmap[lid], os.path.getsize(jpg) // 1024, "KB")

srv.shutdown()
open(os.path.join(out, "maps.js"), "w").write("window.RMAP=" + json.dumps(rmap) + ";\n")
print("saved", os.path.join(out, "maps.js"))
