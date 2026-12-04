# MH Wilds Database

A web version of the MHWorld Database Android app, rebuilt for Monster Hunter Wilds.

## Open it
Open `docs/index.html` in a browser. You don't need a server or a build step.

Live site (GitHub Pages): https://clovekous.github.io/MHWilds-Database/

## On your phone
The site is built for phones too: a bottom tab bar (Monsters, Quests, Weapons, Armor, More), bottom-sheet pickers and a one-column layout.

To install it like an app, host the `docs` folder over HTTPS (for example GitHub Pages), open it on the phone, then use **Add to Home Screen** (Safari share menu, or Chrome's menu). It opens full screen and works offline after the first visit. After changing `db.js` or `app.js`, bump `VERSION` in `docs/sw.js` so installed copies pick up the update.

## What's in it
- **Quests**: 220 quests (assignments, optional, event, challenge, arena) with objectives, locale, rewards and unlock chains
- **Gathering guide**: where to find ores, bones, herbs, mushrooms and more, by region and area, with region maps showing the gathering spots. Area and node coordinates come from Cola's open map viewer (https://github.com/c-ola/wildsmap)
- **Monsters**: 34 large and 19 small monsters (small monster data comes from the Monster Hunter Wiki). For large monsters: weaknesses (element, status, items), hitzone heat table, breakable parts, low/high rank rewards, habitats, crown sizes
- **Weapons**: all 14 types, with upgrade trees, sharpness, element, slots, skills, forge/upgrade materials, and per-type details (phials, shelling, ammo, melodies, coatings, kinsect level)
- **Armor**: sets by rank, piece stats, resistances, set and group bonuses, full-set material totals
- **Charms, Decorations, Skills** (shows where each skill comes from), **Items** (drop sources, combinations, what each item is used to craft), **Locations** (camps, monsters)
- **Set searcher**: pick the armor skills, set bonuses and group bonuses you want; it searches armor, charms and decorations for sets that reach them, then opens any result in the set builder
- **Region maps**: a top-down picture of each region, rendered from the 3D map in Cola's open map viewer, with areas, camps and gathering spots drawn on top. Zoom with the scroll wheel, a pinch, a double-click or the + and − buttons, drag to move around, and open any map full screen
- **Set builder**: weapon, 5 armor pieces, charm and decorations; adds up skills, defense, resistances and set bonuses. Sets are saved in the browser.
- Bookmarks and global search (press `/`)
- Dark "Hunter's Notes" theme with a Parchment light theme (button at the top right)

## Updating the data
Data comes from the community MHDB Wilds API (https://docs.wilds.mhdb.io/).

```sh
cd raw
for e in monsters weapons armor skills items decorations charms locations; do curl -s -o $e.json https://wilds.mhdb.io/en/$e; done
curl -s -o armorsets.json https://wilds.mhdb.io/en/armor/sets
curl -s -o melodies.json https://wilds.mhdb.io/en/weapons/hunting-horn/melodies
cd .. && python3 -I tools/fetch_quests.py raw/quests.json   # quests from the Monster Hunter Wiki
python3 -I tools/fetch_gathering.py raw   # gathering areas (wiki) + map coordinates (wildsmap)
python3 -I tools/fetch_small.py raw docs/img   # small monsters + icons (wiki)
python3 -I tools/build_db.py raw docs/db.js
```

Then refresh the game icons and maps (downloads only files that are missing):

```sh
python3 -I tools/fetch_assets.py docs/db.js docs/img
python3 -I tools/render_maps.py docs/db.js docs/img   # region maps: needs Google Chrome and internet (three.js)
```

Icons, region art and camp map screenshots come from the Monster Hunter Wiki (https://monsterhunterwiki.org). They are Capcom game assets, so keep this project personal and non-commercial.

Kinsects aren't included. Region maps are rendered from the map model in https://github.com/c-ola/wildsmap (Capcom game data extracted by that project; it has no license file, so keep this personal).
