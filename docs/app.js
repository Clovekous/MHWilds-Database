{
const D = window.DB;
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tc = s => String(s ?? '').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const store = {
  get(k, d) { try { const v = localStorage.getItem('mhwdb.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mhwdb.' + k, JSON.stringify(v)); } catch {} }
};
const map = arr => Object.fromEntries(arr.map(x => [x.id, x]));

/* ---------- indexes ---------- */
const I = { item: map(D.items), mon: map(D.monsters), wpn: map(D.weapons), arm: map(D.armor), set: map(D.sets),
  skill: map(D.skills), deco: map(D.decos), charm: map(D.charms), loc: map(D.locations), mel: map(D.melodies), crank: {} };
D.charms.forEach(c => c.rk.forEach(r => { r.fam = c.id; I.crank[r.id] = r; }));
const itemFrom = {}, itemUse = {}, itemRec = {}, skillOn = {}, monLoc = {}, setPieces = {};
const push = (o, k, v) => (o[k] ||= []).push(v);
D.monsters.forEach(m => {
  m.rw.forEach(([iid, conds]) => conds.forEach(c => push(itemFrom, iid, { m, c })));
  m.loc.forEach(l => push(monLoc, l, m));
});
D.weapons.forEach(w => { [...w.cm, ...w.um].forEach(([iid, q]) => push(itemUse, iid, { t: 'weapon', o: w, q }));
  w.sk.forEach(([s, l]) => push((skillOn[s] ||= {}), 'weapon', [w, l])); });
D.armor.forEach(a => { a.m.forEach(([iid, q]) => push(itemUse, iid, { t: 'armor', o: a, q }));
  a.sk.forEach(([s, l]) => push((skillOn[s] ||= {}), 'armor', [a, l])); if (a.set) push(setPieces, a.set, a); });
D.charms.forEach(c => c.rk.forEach(r => { r.m.forEach(([iid, q]) => push(itemUse, iid, { t: 'charm', o: r, q }));
  r.sk.forEach(([s, l]) => push((skillOn[s] ||= {}), 'charm', [r, l])); }));
D.decos.forEach(d => d.sk.forEach(([s, l]) => push((skillOn[s] ||= {}), 'deco', [d, l])));
D.items.forEach(it => it.rec.forEach(([ins]) => ins.forEach(x => push(itemRec, x, it))));
const QS = D.quests || []; I.quest = map(QS); const qByName = Object.fromEntries(QS.map(q => [q.n, q]));
const monQuests = {}; QS.forEach(q => q.tm.forEach(m => push(monQuests, m, q)));
const locQuests = {}; QS.forEach(q => q.loc && push(locQuests, q.loc, q));
const bonusRanks = {};
D.sets.forEach(s => { [s.b, s.g].forEach(b => { if (b) { bonusRanks[b[0]] = b[1]; push((skillOn[b[0]] ||= {}), 'set', s); } }); });
const PORDER = ['head', 'chest', 'arms', 'waist', 'legs'];
Object.values(setPieces).forEach(l => l.sort((a, b) => PORDER.indexOf(a.k) - PORDER.indexOf(b.k)));

/* ---------- vocab ---------- */
const WT = [['great-sword','Great Sword','GS'],['long-sword','Long Sword','LS'],['sword-shield','Sword & Shield','SnS'],['dual-blades','Dual Blades','DB'],
  ['hammer','Hammer','Ham'],['hunting-horn','Hunting Horn','HH'],['lance','Lance','Lan'],['gunlance','Gunlance','GL'],['switch-axe','Switch Axe','SA'],
  ['charge-blade','Charge Blade','CB'],['insect-glaive','Insect Glaive','IG'],['bow','Bow','Bow'],['light-bowgun','Light Bowgun','LBG'],['heavy-bowgun','Heavy Bowgun','HBG']];
const WTN = Object.fromEntries(WT.map(w => [w[0], w]));
const ELS = ['fire', 'water', 'thunder', 'ice', 'dragon'];
const EC = k => `var(--${k},var(--mute))`;
const RCOL = ['#8d8d8d','#9a9a9a','#a7a7a7','#7fae2e','#3a9a55','#2a9db0','#3f5fd6','#8457cc','#e0702b'];
const SHC = { red:'#d33a2c', orange:'#e58a28', yellow:'#e6cf2b', green:'#5fb83a', blue:'#3b82d9', white:'#f2f2f2', purple:'#9c4fd6' };
const RWK = { 'target-reward':'Quest rewards', 'carve':'Carves', 'carve-severed':'Severed part carve', 'broken-part':'Part breaks',
  'wound-destroyed':'Destroyed wounds', 'tempered-wound-destroyed':'Destroyed wounds (tempered)', 'carve-rotten':'Carves (rotten corpse)',
  'carve-rotten-severed':'Severed part carve (rotten)', 'carve-crystallized':'Carves (crystallized)', 'broken-fragment':'Broken fragment' };
const SPC = { 'flying-wyvern':'#9c4a2e', 'fanged-beast':'#7a6a3a', 'leviathan':'#2e6f8f', 'brute-wyvern':'#6b5a46', 'fanged-wyvern':'#5f3f7a',
  'bird-wyvern':'#4f8a58', 'temnoceran':'#5a4a6a', 'cephalopod':'#3f7a7a', 'elder-dragon':'#8a2e3e', 'construct':'#4a5a6e' };
const rar = r => `<span class="r" style="background:${RCOL[Math.min(r, 8)] || '#888'}">R${esc(r)}</span>`;
const slots = (sl, fill) => sl && sl.length ? `<span class="slots">${sl.map((s, i) => `<span class="slot${fill && fill[i] ? ' f' : ''}">${esc(s)}</span>`).join('')}</span>` : '<span class="muted">—</span>';
const initials = n => n.replace(/^(Guardian|Tempered)\s/, '').split(/[\s-]/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const IMG = window.IMG || {};
const img = (src, cls = 'ico', alt = '') => `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
const rIdx = r => Math.max(0, Math.min(8, r || 1));
const tile = (src, big, alt) => `<span class="tile${big ? ' big' : ''}">${img(src, '', alt)}</span>`;
const mBadge = (m, big) => IMG.m?.[m.id] ? `<span class="mi${big ? ' big' : ''}" style="--sp:${SPC[m.sp] || '#4b5a5a'}">${img(IMG.m[m.id], '', m.n)}</span>` : `<span class="badge${big ? ' big' : ''}" style="background:${SPC[m.sp] || '#4b5a5a'}">${esc(initials(m.n))}</span>`;
const wSrc = (k, r = 8) => IMG.w?.[k]?.[rIdx(r)] || IMG.w?.[k]?.find(Boolean);
const wBadge = (k, big, r = 8) => wSrc(k, r) ? tile(wSrc(k, r), big, WTN[k]?.[1]) : `<span class="badge${big ? ' big' : ''}" style="background:var(--acc2)">${esc(WTN[k]?.[2] || '?')}</span>`;
const aSrc = (k, r = 8) => IMG.a?.[k]?.[rIdx(r)];
const aBadge = (k, r, big) => aSrc(k, r) ? tile(aSrc(k, r), big, k) : `<span class="badge${big ? ' big' : ''}" style="background:var(--acc)">${esc(tc(k).slice(0, 2))}</span>`;
const tBadge = (r, big) => IMG.t?.[rIdx(r)] ? tile(IMG.t[rIdx(r)], big, 'Charm') : `<span class="badge${big ? ' big' : ''}" style="background:var(--acc2)">Ch</span>`;
const dIco = d => IMG.d?.[d.id] ? img(IMG.d[d.id], 'ico', d.n) : `<span class="dot" style="background:${ICOL[d.co] || '#888'}">${d.sl}</span>`;
const sIco = k => IMG.s?.[k] ? img(IMG.s[k], 'ico sm', k) : `<i style="background:${EC(k)}"></i>`;
const kIco = S => S && IMG.k?.[S.ic] ? img(IMG.k[S.ic], 'ico sm', '') : '';
const zIco = () => IMG.z ? img(IMG.z, 'ico sm', 'Zenny') : '';
const ICO = { hide:'#9a7350', scale:'#c86a3a', claw:'#b8b2a0', ore:'#7a8a9a', bone:'#cfc6a8', gem:'#7a4fc8', plant:'#5aa04a', mushroom:'#b8763a', bug:'#6a9a3a', potion:'#4aa05a' };
const ICOL = { white:'#a9a293', gray:'#7d8082', red:'#c9402f', orange:'#dd7a2a', yellow:'#c9a20f', lemon:'#b9b42a', green:'#4f9a3c', emerald:'#2e9a6e', moss:'#6d8a3a', sky:'#3c9fd0', blue:'#3a6fd0', 'blue-purple':'#5a5ad0', purple:'#8a4fc8', 'dark-purple':'#5e3a8f', pink:'#d0609a', rose:'#c84f6a', brown:'#8a5f3a', 'light-blue':'#5cb5df', 'dark-green':'#35693a', ivory:'#b5aa88', beige:'#a8916a', vermilion:'#d9532b', ultramarine:'#2f4fc0', 'moss-green':'#6d8a3a', 'sage-green':'#7f9a78' };
const iDot = it => it && IMG.i?.[it.id] ? img(IMG.i[it.id], 'ico', it.n) : `<span class="dot" style="background:${ICOL[it?.co] || ICO[it?.ic] || '#7a7a6a'}">${esc((it?.ic || '?')[0].toUpperCase())}</span>`;
const stars = n => n > 0 ? `<span class="star">${'★'.repeat(n)}</span>` : '<span class="muted">—</span>';
const elChip = (k, extra = '') => `<span class="chip">${sIco(k)}${esc(tc(k))}${extra}</span>`;
const sharpBar = (sh, big) => {
  if (!sh) return '';
  return `<div class="sharp${big ? ' big' : ''}" title="Sharpness">${Object.keys(SHC).map(k => sh[k] ? `<span style="width:${sh[k] / 4}%;background:${SHC[k]}"></span>` : '').join('')}</div>`;
};
const elText = w => w.sp.length ? w.sp.map(([k, v, h]) => `<span class="chip">${sIco(k)}${esc(h ? `(${v})` : v)}</span>`).join(' ') : '<span class="muted">—</span>';
const mats = (list, z) => list.length ? `<table><tbody>${list.map(([iid, q]) => { const it = I.item[iid];
  return `<tr class="lk" data-go="item-${iid}"><td><span class="it">${iDot(it)}<a href="#item-${iid}">${esc(it?.n || 'Item ' + iid)}</a></span></td><td class="n">×${esc(q)}</td></tr>`; }).join('')}
  ${z ? `<tr><td><span class="it">${zIco()}<span class="muted">Zenny</span></span></td><td class="n">${esc(z.toLocaleString())}z</td></tr>` : ''}</tbody></table>` : '<p class="muted">No materials listed.</p>';
const matStrip = (list) => list.length ? `<span class="mstrip">${list.map(([iid, q]) => { const it = I.item[iid]; return `<span title="${esc(it?.n)} ×${esc(q)}">${iDot(it)}<b>${esc(q)}</b></span>`; }).join('')}</span>` : '<span class="muted">—</span>';
const skillList = (sk) => sk.length ? `<div class="list">${sk.map(([s, l]) => { const S = I.skill[s];
  return `<a class="row lnk" href="#skill-${s}" style="text-decoration:none">${kIco(S)}<b>${esc(S?.n || 'Skill')}</b> <span class="chip">Lv ${esc(l)}</span></a>`; }).join('')}</div>` : '<p class="muted">No skills.</p>';
const bookmarkBtn = (h, label) => { const on = bms().some(b => b.h === h);
  return `<button class="btn${on ? ' on' : ''}" data-bm="${esc(h)}" data-bl="${esc(label)}">${on ? '★ Bookmarked' : '☆ Bookmark'}</button>`; };
const bms = () => store.get('bm', []);

/* ---------- nav ---------- */
const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const NAV = [
  ['monsters', 'Monsters', ic('<path d="M4 18c2-8 6-12 8-12s6 4 8 12"/><path d="M8 9 5 4M16 9l3-5"/><circle cx="10" cy="13" r="1"/><circle cx="14" cy="13" r="1"/>'), D.monsters.length + (D.small || []).length],
  ['quests', 'Quests', ic('<path d="M6 3h9l3 3v15H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>'), QS.length],
  ['weapons', 'Weapons', ic('<path d="M5 19 19 5M15 5h4v4M7 13l4 4M4 20l2-2"/>'), D.weapons.length],
  ['armor', 'Armor', ic('<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/>'), D.sets.length],
  ['charms', 'Charms', ic('<circle cx="12" cy="14" r="6"/><path d="M12 8V3"/>'), D.charms.length],
  ['decorations', 'Decorations', ic('<path d="m12 3 7 7-7 11-7-11z"/>'), D.decos.length],
  ['skills', 'Skills', ic('<path d="M12 3v18M3 12h18M6 6l12 12M18 6 6 18"/>'), D.skills.length],
  ['items', 'Items', ic('<path d="M7 7h10l2 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>'), D.items.length],
  ['gathering', 'Gathering', ic('<path d="M4 20l6-6M14 4l6 6-8 8-6-6z"/>'), D.items.filter(i => i.g).length],
  ['locations', 'Locations', ic('<path d="M12 21s-7-6-7-12a7 7 0 0 1 14 0c0 6-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'), D.locations.length],
  null,
  ['workshop', 'Set builder', ic('<path d="M14 6l4 4-9 9H5v-4z"/><path d="M12 8l4 4"/>')],
  ['setsearch', 'Set searcher', ic('<circle cx="10" cy="10" r="6"/><path d="m20 20-5.5-5.5M8 10h4M10 8v4"/>')],
  ['bookmarks', 'Bookmarks', ic('<path d="M6 3h12v18l-6-4-6 4z"/>')],
];
const navOwner = { quest: 'quests', smon: 'monsters', monster: 'monsters', weapon: 'weapons', weapons: 'weapons', armorset: 'armor', armor: 'armor', charm: 'charms', decoration: 'decorations', skill: 'skills', item: 'items', location: 'locations' };
const arkv = D.monsters.find(m => m.n === 'Arkveld');
const NAVIMG = { monsters: arkv && IMG.m?.[arkv.id], weapons: wSrc('great-sword', 6), armor: aSrc('head', 6), charms: IMG.t?.[6], decorations: Object.values(IMG.d || {})[0], skills: IMG.k?.attack, items: IMG.i?.[1], gathering: IMG.i?.[(D.items.find(i => i.n === 'Machalite Ore') || {}).id] };
const TABS = ['monsters', 'quests', 'weapons', 'armor'];
const drawTabs = cur => { const tb = $('#tabbar'); if (!tb) return;
  tb.innerHTML = TABS.map(k => { const n = NAV.find(x => x && x[0] === k); return `<a href="#${k}" class="${cur === k ? 'on' : ''}"${cur === k ? ' aria-current="page"' : ''}>${NAVIMG[k] ? img(NAVIMG[k], 'ico', '') : n[2]}${n[1]}</a>`; }).join('')
    + `<button type="button" id="more" class="${TABS.includes(cur) ? '' : 'on'}" aria-label="More sections" aria-controls="side">${ic('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>')}More</button>`; };
const drawNav = cur => { drawTabs(cur); $('#nav').innerHTML = NAV.map(n => n ? `<a href="#${n[0]}" class="${cur === n[0] ? 'on' : ''}">${NAVIMG[n[0]] ? img(NAVIMG[n[0]], 'ico nv', '') : n[2]}${n[1]}${n[3] != null ? `<span class="c">${n[3]}</span>` : ''}</a>` : '<hr>').join(''); };

/* ---------- views ---------- */
const V = {};
const ui = store.get('ui', { mrank: 'high', arank: 'high', skind: 'armor', dslot: 0, dkind: 'all' });
const saveUi = () => store.set('ui', ui);
const SM = D.small || []; I.sm = map(SM);
const smLoc = {}, itemSm = {};
SM.forEach(m => { m.loc.forEach(l => push(smLoc, l, m)); Object.entries(m.dr || {}).forEach(([rk, rows]) => rows.forEach(([g, me, it, c]) => { if (typeof it === 'number') push(itemSm, it, { m, rk, g, me, c }); })); });
const smIco = (m, cls = 'mi') => m.ic ? `<span class="${cls}" style="--sp:#4b5a5a">${img(m.ic, '', m.n)}</span>` : `<span class="badge" style="background:#4b5a5a">${esc(initials(m.n))}</span>`;
const smCard = m => `<a class="card mc" href="#smon-${m.id}" data-k="${esc([m.n, m.cls, ...m.weak, ...m.loc.map(l => I.loc[l]?.n)].join(' ').toLowerCase())}">${smIco(m)}<div><div class="nm">${esc(m.n)}</div><div class="sp">${esc(m.cls)} · ${esc(m.loc.map(l => I.loc[l]?.n).filter(Boolean).join(', ') || 'Unknown')}</div></div>
  <div class="wk">${m.weak.length ? m.weak.map(w => elChip(w.toLowerCase())).join('') : '<span class="muted" style="font-size:14px">No listed weakness</span>'}</div></a>`;

V.monsters = () => {
  const list = D.monsters.slice().sort((a, b) => a.n.localeCompare(b.n));
  const hero = IMG.loc && Object.values(IMG.loc)[0]; const small = ui.mkind === 'small' && SM.length;
  return `<div class="hero"${hero ? ` style="background-image:linear-gradient(90deg,rgba(10,20,22,.88) 0%,rgba(10,20,22,.55) 55%,rgba(10,20,22,.1) 100%),url('${esc(hero)}')"` : ''}><div><h1>Monsters</h1><div class="sub">${list.length} large and ${SM.length} small monsters of the Forbidden Lands, with weaknesses, hitzones and drops</div></div>
  <div class="hero-row">${list.filter(m => IMG.m?.[m.id]).slice(0, 10).map(m => `<a href="#monster-${m.id}" title="${esc(m.n)}">${img(IMG.m[m.id], '', m.n)}</a>`).join('')}</div></div>
  <div class="tabs" role="tablist">${[['large', `Large monsters (${list.length})`], ['small', `Small monsters (${SM.length})`]].map(([k, t]) => `<button role="tab" aria-selected="${(small ? 'small' : 'large') === k}" class="${(small ? 'small' : 'large') === k ? 'on' : ''}" data-mkind="${k}">${t}</button>`).join('')}</div>
  <div class="flt"><input id="mf" placeholder="Filter by name, ${small ? 'class, region' : 'species'} or weakness" aria-label="Filter monsters"></div>
  <div class="grid" id="mg">${small ? SM.slice().sort((a, b) => a.n.localeCompare(b.n)).map(smCard).join('') : list.map(m => monCard(m)).join('')}</div>`;
};
const monCard = m => {
  const wk = m.wk.filter(w => w[0] === 'element' && !w[3]).sort((a, b) => b[2] - a[2]);
  const key = [m.n, m.sp, ...wk.map(w => w[1])].join(' ').toLowerCase();
  return `<a class="card mc" href="#monster-${m.id}" data-k="${esc(key)}">${mBadge(m)}<div><div class="nm">${esc(m.n)}</div><div class="sp">${esc(tc(m.sp))} · ${esc(m.loc.map(l => I.loc[l]?.n).filter(Boolean).join(', ') || 'Unknown')}</div></div>
  <div class="wk">${wk.length ? wk.map(w => elChip(w[1], ' ' + '★'.repeat(w[2]))).join('') : '<span class="muted" style="font-size:14px">No elemental weakness</span>'}</div></a>`;
};

V.monster = id => {
  const m = I.mon[id]; if (!m) return notFound();
  const tab = V._mtab || 'overview';
  const tabs = [['overview', 'Overview'], ['hitzones', 'Hitzones'], ['rewards', 'Rewards'], ['quests', `Quests (${(monQuests[m.id] || []).length})`]];
  return `<div class="head">${mBadge(m, true)}<div><h1>${esc(m.n)}</h1><div class="sub">${esc(tc(m.sp))}${m.var.length ? ' · ' + esc(m.var.join(', ')) : ''}</div></div><div class="act">${bookmarkBtn('monster-' + id, m.n)}</div></div>
  <div class="tabs" role="tablist">${tabs.map(t => `<button class="${tab === t[0] ? 'on' : ''}" data-mtab="${t[0]}">${t[1]}</button>`).join('')}</div>
  ${tab === 'overview' ? monOverview(m) : tab === 'hitzones' ? monHit(m) : tab === 'quests' ? ((monQuests[m.id] || []).length ? `<div class="qlist">${monQuests[m.id].map(qRow).join('')}</div>` : '<div class="empty">No quests target this monster.</div>') : monRewards(m)}`;
};
const monOverview = m => {
  const el = Object.fromEntries(m.wk.filter(w => w[0] === 'element' && !w[3]).map(w => [w[1], w[2]]));
  const st = m.wk.filter(w => w[0] === 'status'), ef = m.wk.filter(w => w[0] === 'effect');
  const cond = m.wk.filter(w => w[3]);
  return `<div class="cols"><div>
    <div class="panel"><h2>Weaknesses</h2>
      <table><thead><tr>${ELS.map(e => `<th>${elChip(e)}</th>`).join('')}</tr></thead>
      <tbody><tr>${ELS.map(e => `<td style="font-size:20px">${stars(el[e] || 0)}</td>`).join('')}</tr></tbody></table>
      ${cond.length ? `<p class="note">Conditional: ${cond.map(w => `${esc(tc(w[1]))} ${'★'.repeat(w[2])} (${esc(w[3])})`).join('; ')}</p>` : ''}
      <h3>Status</h3><div class="row">${st.length ? st.map(w => elChip(w[1], ' ' + '★'.repeat(w[2]))).join('') : '<span class="muted">None listed</span>'}</div>
      <h3>Items and effects</h3><div class="row">${ef.length ? ef.map(w => `<span class="chip">${esc(tc(w[1]))} ${'★'.repeat(w[2])}</span>`).join('') : '<span class="muted">None listed</span>'}</div>
      <h3>Resists</h3><div class="row">${m.rs.length ? m.rs.map(r => `<span class="chip">${esc(tc(r[1]))}${r[2] ? ' (' + esc(r[2]) + ')' : ''}</span>`).join('') : '<span class="muted">None listed</span>'}</div>
    </div>
    <div class="panel" style="margin-top:16px"><h2>Habitat</h2><div class="row">${m.loc.map(l => `<a class="btn sm" href="#location-${l}">${esc(I.loc[l]?.n)}</a>`).join('') || '<span class="muted">Unknown</span>'}</div>
      <div class="stats" style="margin-top:14px"><div class="stat"><small>Base HP</small><b class="num">${esc(m.hp ?? '—')}</b></div>
      ${m.sz ? `<div class="stat"><small>Mini crown</small><b>≤${Math.round(m.sz.mini)}</b></div><div class="stat"><small>Silver crown</small><b>≥${Math.round(m.sz.silver)}</b></div><div class="stat"><small>Gold crown</small><b>≥${Math.round(m.sz.gold)}</b></div>` : ''}</div>
      ${m.sz ? '<p class="note">Size values in centimetres.</p>' : ''}</div>
  </div><div class="panel"><h2>Field notes</h2><p>${esc(m.d)}</p>${m.f ? `<h3>Characteristics</h3><p>${esc(m.f)}</p>` : ''}${m.t ? `<h3>Hunting tips</h3><p>${esc(m.t)}</p>` : ''}</div></div>`;
};
const monHit = m => {
  const cols = ['slash', 'blunt', 'pierce', ...ELS, 'stun'];
  const breaks = [...new Set(m.rw.flatMap(r => r[1]).filter(c => c[0] === 'broken-part' && c[4]).map(c => c[4]))];
  const heat = (v, c) => { const p = Math.round(Math.min(v * 100, 100)); const base = ELS.includes(c) ? EC(c) : 'var(--acc)';
    return `background:color-mix(in srgb,${base} ${Math.round(p * .55)}%,transparent)${p >= 45 && !ELS.includes(c) && c !== 'stun' ? ';font-weight:800' : ''}`; };
  return `<p class="note">Damage taken per part, out of 100. Bold physical values (45+) are weak points. Shading grows with damage.</p>
  <div class="panel scroll"><table class="hz"><thead><tr><th>Part</th>${cols.map(c => `<th class="n">${IMG.s?.[c] ? img(IMG.s[c], 'ico sm', c) + '<br>' : ''}${tc(c)}</th>`).join('')}<th class="n">Part HP</th><th>Kinsect</th></tr></thead>
  <tbody>${m.pt.map(([k, hp, mu, ke]) => `<tr><td><b>${esc(tc(k))}</b></td>${cols.map(c => `<td class="n" style="${heat(mu[c] || 0, c)}">${Math.round((mu[c] || 0) * 100)}</td>`).join('')}<td class="n">${esc(hp ?? '—')}</td><td>${ke ? `<span class="chip"><i style="background:${esc(ke)}"></i>${esc(tc(ke))}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>
  <h2>Breakable parts</h2><div class="row">${breaks.length ? breaks.map(b => `<span class="chip">${esc(tc(b))}</span>`).join('') : '<span class="muted">No part-break rewards listed.</span>'}</div>`;
};
const monRewards = m => {
  const ranks = [...new Set(m.rw.flatMap(r => r[1].map(c => c[1])))];
  const rank = ranks.includes(ui.mrank) ? ui.mrank : ranks[0];
  const groups = {};
  m.rw.forEach(([iid, conds]) => conds.filter(c => c[1] === rank).forEach(c => {
    const key = c[0] + (c[4] ? '|' + c[4] : ''); const g = (groups[key] ||= {}); (g[iid] ||= { q: c[2], ch: [] }).ch.push(c[3]);
  }));
  const order = Object.keys(RWK);
  const keys = Object.keys(groups).sort((a, b) => order.indexOf(a.split('|')[0]) - order.indexOf(b.split('|')[0]) || a.localeCompare(b));
  return `<div class="row" style="margin-bottom:14px">${['low', 'high'].map(r => `<button class="btn sm${r === rank ? ' on' : ''}" data-mrank="${r}" ${ranks.includes(r) ? '' : 'disabled'}>${tc(r)} rank</button>`).join('')}</div>
  ${keys.length ? `<div class="cols">${keys.map(k => { const [kind, part] = k.split('|');
    const rows = Object.entries(groups[k]).sort((a, b) => Math.max(...b[1].ch) - Math.max(...a[1].ch));
    return `<div class="panel"><h3>${esc(RWK[kind] || tc(kind))}${part ? ': ' + esc(tc(part)) : ''}</h3><table><tbody>${rows.map(([iid, v]) => `<tr class="lk" data-go="item-${iid}"><td><span class="it">${iDot(I.item[iid])}<a href="#item-${iid}">${esc(I.item[iid]?.n)}</a></span></td><td class="n">×${esc(v.q)}</td><td class="n"><b>${v.ch.sort((a, b) => b - a).map(esc).join('% / ')}%</b></td></tr>`).join('')}</tbody></table></div>`; }).join('')}</div>` : '<div class="empty">No rewards listed for this rank.</div>'}`;
};

V.weapons = () => `<div class="head"><div><h1>Weapons</h1><div class="sub">14 weapon types · ${D.weapons.length} weapons with full upgrade trees</div></div></div>
  <div class="grid">${WT.map(([k, n]) => { const l = D.weapons.filter(w => w.k === k); const top = l.reduce((a, b) => b.atk > a.atk ? b : a, l[0]);
    return `<a class="card mc" href="#weapons-${k}">${wBadge(k, false, 8)}<div><div class="nm">${n}</div><div class="sp">${l.length} weapons · top attack ${top ? top.atk : '—'}</div></div></a>`; }).join('')}</div>`;

V.wtree = kind => {
  const w = WTN[kind]; if (!w) return notFound();
  const list = D.weapons.filter(x => x.k === kind);
  const ids = new Set(list.map(x => x.id));
  const roots = list.filter(x => !x.prev || !ids.has(x.prev)).sort((a, b) => (a.row ?? 0) - (b.row ?? 0) || a.id - b.id);
  const rows = []; const seen = new Set();
  const walk = (x, d) => { if (seen.has(x.id)) return; seen.add(x.id); rows.push([x, d]); x.br.map(b => I.wpn[b]).filter(Boolean).forEach(c => walk(c, d + 1)); };
  roots.forEach(r => walk(r, 0));
  list.forEach(x => { if (!seen.has(x.id)) rows.push([x, 0]); });
  const sharp = list.some(x => x.sh);
  return `<div class="head">${wBadge(kind, true)}<div><h1>${w[1]}</h1><div class="sub">${list.length} weapons · <a href="#weapons" class="lnk">All weapon types</a></div></div></div>
  <div class="flt"><input id="wf" placeholder="Filter ${esc(w[1])} by name, element or skill" aria-label="Filter weapons"><button class="btn" id="wfin">Final upgrades only</button></div>
  <div class="panel scroll"><table class="tree stack" id="wt"><thead><tr><th>Weapon</th><th>Rarity</th><th class="n">Attack</th><th>Element</th><th class="n">Affinity</th><th>Slots</th>${sharp ? '<th>Sharpness</th>' : ''}<th>Materials</th></tr></thead><tbody>
  ${rows.map(([x, d]) => `<tr class="lk" data-go="weapon-${x.id}" data-k="${esc([x.n, x.ser, ...x.sp.map(s => s[0]), ...x.sk.map(s => I.skill[s[0]]?.n)].join(' ').toLowerCase())}" data-fin="${x.br.length ? 0 : 1}">
  <td><span class="ind" style="--d:${d * 16}px"></span>${d ? '<span class="br">└</span>' : ''}${wSrc(x.k, x.r) ? img(wSrc(x.k, x.r), 'ico', '') : ''}<a href="#weapon-${x.id}">${esc(x.n)}</a></td><td data-l="Rarity">${rar(x.r)}</td><td class="n" data-l="Attack">${x.atk}</td><td data-l="Element">${elText(x)}</td>
  <td class="n" data-l="Affinity">${x.aff ? (x.aff > 0 ? '+' : '') + x.aff + '%' : '0%'}</td><td data-l="Slots">${slots(x.sl)}</td>${sharp ? `<td data-l="Sharpness" style="min-width:110px">${sharpBar(x.sh)}</td>` : ''}<td data-l="${x.um.length ? 'Upgrade' : 'Forge'}">${matStrip(x.um.length ? x.um : x.cm)}</td></tr>`).join('')}
  </tbody></table></div>`;
};

const craftPanel = (w, chain) => {
  const direct = w.cm.length ? `<h3>Forge directly</h3>${mats(w.cm, w.cz)}` : '';
  const up = w.um.length ? `<h3>Upgrade from <a class="lnk" href="#weapon-${w.prev}">${esc(I.wpn[w.prev]?.n || 'previous')}</a></h3>${mats(w.um, w.uz)}` : '';
  // full cost from the start of the tree: forge the first weapon that can be forged, then every upgrade after it
  const steps = [...chain, w]; let start = 0;
  for (let i = steps.length - 1; i >= 0; i--) if (steps[i].cm.length) { start = i; break; }
  const path = steps.slice(start); const tot = {}; let z = 0;
  path.forEach((c, i) => { const l = i === 0 && c.cm.length ? c.cm : c.um; z += i === 0 && c.cm.length ? c.cz : c.uz; l.forEach(([id, q]) => tot[id] = (tot[id] || 0) + q); });
  const totList = Object.entries(tot).map(([i, q]) => [+i, q]).sort((a, b) => (I.item[b[0]]?.r || 0) - (I.item[a[0]]?.r || 0) || b[1] - a[1]);
  const full = path.length > 1 ? `<details class="full" open><summary><b>Total from scratch</b> <span class="note">forge ${esc(path[0].n)} and ${path.length - 1} upgrade${path.length > 2 ? 's' : ''}</span></summary>${mats(totList, z)}
    <div class="note" style="margin-top:8px">Step by step</div><ol class="steps">${path.map((c, i) => `<li><a class="lnk" href="#weapon-${c.id}">${esc(c.n)}</a> <span class="note">${i === 0 && c.cm.length ? 'forge' : 'upgrade'} · ${((i === 0 && c.cm.length ? c.cz : c.uz) || 0).toLocaleString()}z</span><br>${matStrip(i === 0 && c.cm.length ? c.cm : c.um)}</li>`).join('')}</ol></details>` : '';
  return `<div class="panel craft"><h2>Crafting materials</h2>${direct}${up}${!direct && !up ? '<p class="muted">No crafting materials listed for this weapon.</p>' : ''}${full}</div>`;
};
V.weapon = id => {
  const w = I.wpn[id]; if (!w) return notFound();
  const chain = []; let p = w; while (p.prev && I.wpn[p.prev] && chain.length < 30) { p = I.wpn[p.prev]; chain.unshift(p); }
  const extra = [];
  if (w.ph) extra.push(['Phial', Array.isArray(w.ph) ? tc(w.ph[0]) + (w.ph[1] ? ' ' + w.ph[1] : '') : tc(w.ph)]);
  if (w.shell) extra.push(['Shelling', `${tc(w.shell[0])} Lv ${w.shell[1]}`]);
  if (w.kl) extra.push(['Kinsect level', w.kl]);
  if (w.sa) extra.push(['Special ammo', tc(w.sa)]);
  if (w.eb) extra.push(['Echo bubble', w.eb]);
  if (w.ew) extra.push(['Echo wave', w.ew]);
  const mel = w.mel && I.mel[w.mel];
  return `<div class="head">${wBadge(w.k, true, w.r)}<div><h1>${esc(w.n)}</h1><div class="sub">${rar(w.r)} <a class="lnk" href="#weapons-${w.k}">${esc(WTN[w.k]?.[1])}</a>${w.ser ? ' · ' + esc(w.ser) : ''}</div></div><div class="act">${bookmarkBtn('weapon-' + id, w.n)}<button class="btn" data-equip="weapon:${id}">Use in set builder</button></div></div>
  <div class="cols"><div>
    <div class="panel"><div class="stats">
      <div class="stat"><small>Attack</small><b>${w.atk}</b></div>
      ${w.sp.map(([k, v, h]) => `<div class="stat"><small>${esc(tc(k))}${h ? ' (hidden)' : ''}</small><b style="color:${EC(k)}">${esc(v)}</b></div>`).join('')}
      <div class="stat"><small>Affinity</small><b>${w.aff > 0 ? '+' : ''}${w.aff}%</b></div>
      ${w.def ? `<div class="stat"><small>Defense</small><b>+${w.def}</b></div>` : ''}${w.es ? `<div class="stat"><small>Elderseal</small><b>${esc(tc(w.es))}</b></div>` : ''}
      <div class="stat"><small>Slots</small><b style="font-size:16px">${slots(w.sl)}</b></div>
      ${extra.map(([a, b]) => `<div class="stat"><small>${a}</small><b style="font-size:18px">${esc(b)}</b></div>`).join('')}
    </div>
    ${w.sh ? `<h3>Sharpness</h3>${sharpBar(w.sh, true)}` : ''}
    ${w.coat ? `<h3>Coatings</h3><div class="row">${w.coat.map(c => `<span class="chip">${esc(tc(c))}</span>`).join('')}</div>` : ''}
    ${w.ammo ? `<h3>Ammo</h3><div class="scroll"><table><thead><tr><th>Ammo</th><th class="n">Level</th><th class="n">Capacity</th><th>Rapid</th></tr></thead><tbody>${w.ammo.map(a => `<tr><td>${esc(tc(a[0]))}</td><td class="n">${a[1]}</td><td class="n">${a[2]}</td><td>${a[3] ? 'Rapid' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${mel ? `<h3>Melodies</h3><div class="row" style="margin-bottom:6px">${mel.notes.map(n => `<span class="chip"><i style="background:${esc(n)}"></i>${esc(tc(n))}</span>`).join('')}</div><table><tbody>${mel.songs.map(s => `<tr><td>${s[1].map(n => `<i style="display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:3px;background:${esc(n)};border:1px solid var(--line)"></i>`).join('')}</td><td>${esc(s[0])}</td></tr>`).join('')}</tbody></table>` : ''}
    <p style="margin-top:14px">${esc(w.d)}</p></div>
    <div class="panel" style="margin-top:16px"><h2>Skills</h2>${skillList(w.sk)}</div>
  </div><div>
    ${craftPanel(w, chain)}
    <div class="panel" style="margin-top:16px"><h2>Upgrade tree</h2><div class="path">${[...chain, w].map(c => `<a class="step${c === w ? ' cur' : ''}" href="#weapon-${c.id}">${wSrc(c.k, c.r) ? img(wSrc(c.k, c.r), 'ico', '') : ''}<span><b>${esc(c.n)}</b><small>${rar(c.r)} Attack ${c.atk}</small></span></a>`).join('')}
      ${w.br.length ? `<div class="note" style="margin:8px 0 4px">Upgrades to</div>${w.br.map(b => I.wpn[b]).filter(Boolean).map(c => `<a class="step nx" href="#weapon-${c.id}">${wSrc(c.k, c.r) ? img(wSrc(c.k, c.r), 'ico', '') : ''}<span><b>${esc(c.n)}</b><small>${rar(c.r)} ${matStrip(c.um)}</small></span></a>`).join('')}` : '<div class="note" style="margin-top:8px">Final upgrade in this tree</div>'}</div></div>
  </div></div>`;
};

V.armor = () => {
  const rank = ui.arank;
  const list = D.sets.filter(s => (setPieces[s.id] || []).some(a => a.rk === rank)).sort((a, b) => maxR(a) - maxR(b) || a.n.localeCompare(b.n));
  return `<div class="head"><div><h1>Armor</h1><div class="sub">${D.armor.length} pieces in ${D.sets.length} sets</div></div></div>
  <div class="tabs">${['low', 'high'].map(r => `<button class="${r === rank ? 'on' : ''}" data-arank="${r}">${tc(r)} rank</button>`).join('')}</div>
  <div class="flt"><input id="af" placeholder="Filter sets by name or skill" aria-label="Filter armor sets"></div>
  <div class="grid" id="ag">${list.map(s => { const ps = setPieces[s.id]; const sk = [...new Set(ps.flatMap(a => a.sk.map(x => I.skill[x[0]]?.n)))];
    const bon = [s.b, s.g].filter(Boolean).map(b => I.skill[b[0]]?.n);
    return `<a class="card" href="#armorset-${s.id}" data-k="${esc([s.n, ...sk, ...bon].join(' ').toLowerCase())}"><div class="row" style="justify-content:space-between"><b class="num" style="font-size:21px">${esc(s.n)}</b>${rar(maxR(s))}</div>
    <div class="pieces">${PORDER.map(k => { const a = ps.find(x => x.k === k); return a ? (aSrc(k, a.r) ? img(aSrc(k, a.r), 'ico', a.n) : `<span class="chip">${esc(tc(k))}</span>`) : '<span class="ico ghost"></span>'; }).join('')}</div>
    <div class="note">${ps.length} pieces · ${ps.reduce((t, a) => t + a.df[0], 0)} base defense</div>
    ${bon.length ? `<div class="row" style="margin-top:6px">${bon.map(b => `<span class="chip">${esc(b)}</span>`).join('')}</div>` : ''}
    <div class="note" style="margin-top:6px">${esc(sk.slice(0, 5).join(' · '))}</div></a>`; }).join('')}</div>`;
};
const maxR = s => Math.max(...(setPieces[s.id] || [{ r: 0 }]).map(a => a.r));
const bonusBlock = (b, label) => b ? `<div class="panel" style="margin-top:16px"><h3><a class="lnk" href="#skill-${b[0]}" style="text-decoration:none">${esc(I.skill[b[0]]?.n || label)}</a> <span class="muted" style="font-size:14px">${label}</span></h3>
  <table><tbody>${b[1].map(r => `<tr><td class="n" style="width:5em">${r[0]} pieces</td><td><b>${esc(r[1] || '')}</b><br><span class="note">${esc(r[2])}</span></td></tr>`).join('')}</tbody></table></div>` : '';
V.armorset = id => {
  const s = I.set[id]; if (!s) return notFound();
  const ps = setPieces[id] || [];
  const tot = ps.reduce((t, a) => { t.b += a.df[0]; t.m += a.df[1]; a.res.forEach((v, i) => t.r[i] += v); return t; }, { b: 0, m: 0, r: [0, 0, 0, 0, 0] });
  const allM = {}; let z = 0; ps.forEach(a => { z += a.z; a.m.forEach(([i, q]) => allM[i] = (allM[i] || 0) + q); });
  return `<div class="head">${aBadge('chest', maxR(s), true)}<div><h1>${esc(s.n)}</h1><div class="sub">${rar(maxR(s))} ${esc(tc(ps[0]?.rk))} rank armor set</div></div><div class="act">${bookmarkBtn('armorset-' + id, s.n)}<button class="btn pri" data-equipset="${id}">Use in set builder</button></div></div>
  <div class="panel scroll"><table class="stack"><thead><tr><th>Piece</th><th class="n">Defense</th>${ELS.map(e => `<th class="n" style="color:${EC(e)}">${tc(e).slice(0, 3)}</th>`).join('')}<th>Slots</th><th>Skills</th></tr></thead><tbody>
  ${ps.map(a => `<tr class="lk" data-go="armor-${a.id}"><td><span class="it">${aSrc(a.k, a.r) ? img(aSrc(a.k, a.r), 'ico', '') : ''}<a href="#armor-${a.id}">${esc(a.n)}</a></span></td><td class="n" data-l="Defense">${a.df[0]} → ${a.df[1]}</td>${a.res.map((v, i) => `<td class="n" data-l="${tc(ELS[i])}">${v > 0 ? '+' : ''}${v}</td>`).join('')}<td data-l="Slots">${slots(a.sl)}</td><td data-l="Skills">${a.sk.map(([k, l]) => `${esc(I.skill[k]?.n)} ${l}`).join(', ')}</td></tr>`).join('')}
  <tr><td><b>Total</b></td><td class="n" data-l="Defense"><b>${tot.b} → ${tot.m}</b></td>${tot.r.map((v, i) => `<td class="n" data-l="${tc(ELS[i])}"><b>${v > 0 ? '+' : ''}${v}</b></td>`).join('')}<td></td><td></td></tr></tbody></table></div>
  <div class="cols"><div>${bonusBlock(s.b, 'Set bonus')}${bonusBlock(s.g, 'Group bonus')}${!s.b && !s.g ? '<div class="panel" style="margin-top:16px"><p class="muted">This set has no set or group bonus.</p></div>' : ''}</div>
  <div class="panel" style="margin-top:16px"><h2>Materials for the full set</h2>${mats(Object.entries(allM).map(([i, q]) => [+i, q]).sort((a, b) => b[1] - a[1]), z)}</div></div>`;
};
V.armorPiece = id => {
  const a = I.arm[id]; if (!a) return notFound(); const s = I.set[a.set];
  return `<div class="head">${aBadge(a.k, a.r, true)}<div><h1>${esc(a.n)}</h1><div class="sub">${rar(a.r)} ${esc(tc(a.k))} · ${esc(tc(a.rk))} rank${s ? ` · <a class="lnk" href="#armorset-${s.id}">${esc(s.n)} set</a>` : ''}</div></div><div class="act">${bookmarkBtn('armor-' + id, a.n)}<button class="btn" data-equip="${a.k}:${id}">Use in set builder</button></div></div>
  <div class="cols"><div class="panel"><div class="stats"><div class="stat"><small>Defense</small><b>${a.df[0]} → ${a.df[1]}</b></div>${a.res.map((v, i) => `<div class="stat"><small style="color:${EC(ELS[i])}">${tc(ELS[i])} res</small><b>${v > 0 ? '+' : ''}${v}</b></div>`).join('')}<div class="stat"><small>Slots</small><b style="font-size:16px">${slots(a.sl)}</b></div></div>
  <p style="margin-top:14px">${esc(a.d)}</p><h3>Skills</h3>${skillList(a.sk)}</div>
  <div class="panel"><h2>Forge</h2>${mats(a.m, a.z)}</div></div>`;
};

V.charms = () => `<div class="head"><div><h1>Charms</h1><div class="sub">${D.charms.length} charm lines, each upgradable through ranks</div></div></div>
  <div class="flt"><input id="cf" placeholder="Filter charms by name or skill" aria-label="Filter charms"></div>
  <div class="panel scroll"><table class="stack" id="ct"><thead><tr><th>Charm</th><th>Rarity</th><th>Ranks</th><th>Skills at max rank</th></tr></thead><tbody>
  ${D.charms.map(c => { const top = c.rk[c.rk.length - 1];
    return `<tr class="lk" data-go="charm-${c.id}" data-k="${esc([top.n, ...top.sk.map(s => I.skill[s[0]]?.n)].join(' ').toLowerCase())}"><td><span class="it">${IMG.t?.[rIdx(top.r)] ? img(IMG.t[rIdx(top.r)], 'ico', '') : ''}<a href="#charm-${c.id}">${esc(top.n.replace(/\s[IVX]+$/, ''))}</a></span></td><td data-l="Rarity">${rar(c.rk[0].r)}–${top.r}</td><td data-l="Ranks">${c.rk.length}</td><td data-l="Skills">${top.sk.map(([s, l]) => `${esc(I.skill[s]?.n)} ${l}`).join(', ')}</td></tr>`; }).join('')}</tbody></table></div>`;
V.charm = id => {
  const c = I.charm[id]; if (!c) return notFound(); const top = c.rk[c.rk.length - 1];
  return `<div class="head">${tBadge(top.r, true)}<div><h1>${esc(top.n.replace(/\s[IVX]+$/, ''))}</h1><div class="sub">${c.rk.length} ranks · ${esc(top.d)}</div></div><div class="act">${bookmarkBtn('charm-' + id, top.n)}<button class="btn" data-equip="charm:${top.id}">Use in set builder</button></div></div>
  <div class="cols">${c.rk.map(r => `<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(r.n)}</h3>${rar(r.r)}</div>${skillList(r.sk)}<h3>${r.cr ? 'Forge' : 'Upgrade'}</h3>${mats(r.m, r.z)}</div>`).join('')}</div>`;
};

V.decorations = () => `<div class="head"><div><h1>Decorations</h1><div class="sub">${D.decos.length} jewels for weapon and armor slots</div></div></div>
  <div class="flt"><input id="df" placeholder="Filter by name or skill" aria-label="Filter decorations">
  <select id="dk" aria-label="Slot type"><option value="all">Weapon and armor</option><option value="weapon">Weapon slots</option><option value="armor">Armor slots</option></select>
  <select id="ds" aria-label="Slot size"><option value="0">Any size</option><option value="1">Size 1</option><option value="2">Size 2</option><option value="3">Size 3</option></select></div>
  <div class="panel scroll"><table class="stack" id="dt"><thead><tr><th>Decoration</th><th>Slot</th><th>Type</th><th>Rarity</th><th>Skills</th></tr></thead><tbody>
  ${D.decos.slice().sort((a, b) => a.n.localeCompare(b.n)).map(d => `<tr class="lk" data-go="decoration-${d.id}" data-k="${esc([d.n, ...d.sk.map(s => I.skill[s[0]]?.n)].join(' ').toLowerCase())}" data-kind="${esc(d.k)}" data-sl="${d.sl}">
  <td><span class="it">${dIco(d)}<a href="#decoration-${d.id}">${esc(d.n)}</a></span></td><td data-l="Slot">${slots([d.sl])}</td><td data-l="Type">${esc(tc(d.k))}</td><td data-l="Rarity">${rar(d.r)}</td><td data-l="Skills">${d.sk.map(([s, l]) => `${esc(I.skill[s]?.n)} ${l}`).join(', ')}</td></tr>`).join('')}</tbody></table></div>`;
V.decoration = id => {
  const d = I.deco[id]; if (!d) return notFound();
  return `<div class="head">${IMG.d?.[d.id] ? tile(IMG.d[d.id], true, d.n) : `<span class="badge big" style="background:var(--acc2)">${d.sl}</span>`}<div><h1>${esc(d.n)}</h1><div class="sub">${rar(d.r)} Size ${d.sl} ${esc(d.k)} decoration</div></div><div class="act">${bookmarkBtn('decoration-' + id, d.n)}</div></div>
  <div class="cols"><div class="panel"><h2>Skills</h2>${skillList(d.sk)}${d.sk.map(([s, l]) => { const S = I.skill[s]; const r = S?.rk.find(x => x[0] === l); return r ? `<p class="note">${esc(S.n)} ${l}: ${esc(r[2])}</p>` : ''; }).join('')}</div>
  <div class="panel"><h2>Details</h2><p>Fits ${esc(d.k)} slots of size ${d.sl} or larger.</p>${d.v ? `<p>Sell value: ${esc(d.v)}z</p>` : ''}<p class="note">Decorations come from melding and quest rewards.</p></div></div>`;
};

V.skills = () => {
  const kinds = [['armor', 'Armor'], ['weapon', 'Weapon'], ['set', 'Set bonus'], ['group', 'Group bonus']];
  const k = ui.skind;
  const list = D.skills.filter(s => s.k === k).sort((a, b) => a.n.localeCompare(b.n));
  return `<div class="head"><div><h1>Skills</h1><div class="sub">${D.skills.length} skills and where to get them</div></div></div>
  <div class="tabs">${kinds.map(([a, b]) => `<button class="${a === k ? 'on' : ''}" data-skind="${a}">${b} (${D.skills.filter(s => s.k === a).length})</button>`).join('')}</div>
  <div class="flt"><input id="sf" placeholder="Filter skills" aria-label="Filter skills"></div>
  <div class="panel scroll"><table class="stack" id="st"><thead><tr><th>Skill</th><th>Max level</th><th>Description</th></tr></thead><tbody>
  ${list.map(s => `<tr class="lk" data-go="skill-${s.id}" data-k="${esc((s.n + ' ' + (s.d || '')).toLowerCase())}"><td><span class="it">${kIco(s)}<a href="#skill-${s.id}">${esc(s.n)}</a></span></td><td data-l="Max level">${pips(s.rk.length, s.rk.length)}</td><td data-l="Description" class="note">${esc(s.d || s.rk[0]?.[2] || '')}</td></tr>`).join('')}</tbody></table></div>`;
};
const pips = (n, max) => `<span class="pips" title="${n}/${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
V.skill = id => {
  const s = I.skill[id]; if (!s) return notFound(); const on = skillOn[id] || {};
  const block = (title, arr, fn) => arr && arr.length ? `<div class="panel"><h3>${title} (${arr.length})</h3><div class="scroll" style="max-height:420px;overflow-y:auto"><table><tbody>${arr.map(fn).join('')}</tbody></table></div></div>` : '';
  return `<div class="head">${IMG.k?.[s.ic] ? tile(IMG.k[s.ic], true, '') : `<span class="badge big" style="background:var(--acc)">${esc(initials(s.n))}</span>`}<div><h1>${esc(s.n)}</h1><div class="sub">${esc(tc(s.k))} skill · max level ${s.rk.length}</div></div><div class="act">${bookmarkBtn('skill-' + id, s.n)}</div></div>
  <div class="panel">${s.d ? `<p>${esc(s.d)}</p>` : ''}<table><tbody>${s.rk.map(r => `<tr><td style="width:7em">${pips(r[0], s.rk.length)}</td><td class="n" style="width:3em">Lv ${r[0]}</td><td>${r[1] ? `<b>${esc(r[1])}</b> · ` : ''}${esc(r[2])}${bonusRanks[id] ? ` <span class="muted">(${esc(bonusRanks[id].find(b => b[1] === r[1])?.[0] ?? '?')} pieces)</span>` : ''}</td></tr>`).join('')}</tbody></table></div>
  <h2>Where to get it</h2><div class="cols">
  ${block('Decorations', on.deco, ([d, l]) => `<tr class="lk" data-go="decoration-${d.id}"><td><span class="it">${dIco(d)}<a href="#decoration-${d.id}">${esc(d.n)}</a></span></td><td class="n">Lv ${l}</td><td>${slots([d.sl])}</td></tr>`)}
  ${block('Armor', on.armor?.slice().sort((a, b) => b[1] - a[1] || a[0].r - b[0].r), ([a, l]) => `<tr class="lk" data-go="armor-${a.id}"><td><a href="#armor-${a.id}">${esc(a.n)}</a></td><td>${esc(tc(a.rk))}</td><td class="n">Lv ${l}</td></tr>`)}
  ${block('Charms', on.charm, ([r, l]) => `<tr class="lk" data-go="charm-${r.fam}"><td><a href="#charm-${r.fam}">${esc(r.n)}</a></td><td class="n">Lv ${l}</td></tr>`)}
  ${block('Weapons', on.weapon?.slice().sort((a, b) => b[0].r - a[0].r), ([w, l]) => `<tr class="lk" data-go="weapon-${w.id}"><td><a href="#weapon-${w.id}">${esc(w.n)}</a></td><td>${esc(WTN[w.k]?.[2])}</td><td class="n">Lv ${l}</td></tr>`)}
  ${block('Armor sets', on.set, st => `<tr class="lk" data-go="armorset-${st.id}"><td><a href="#armorset-${st.id}">${esc(st.n)}</a></td></tr>`)}
  </div>${!Object.keys(on).length ? '<div class="empty">No equipment lists this skill.</div>' : ''}`;
};

V.items = () => `<div class="head"><div><h1>Items</h1><div class="sub">${D.items.length} items, materials and consumables</div></div></div>
  <div class="flt"><input id="if" placeholder="Filter items by name or type" aria-label="Filter items"></div>
  <div class="panel scroll"><table class="stack" id="itbl"><thead><tr><th>Item</th><th>Rarity</th><th>Type</th><th class="n">Carry</th><th class="n">Value</th></tr></thead><tbody>
  ${D.items.slice().sort((a, b) => a.n.localeCompare(b.n)).map(it => `<tr class="lk" data-go="item-${it.id}" data-k="${esc((it.n + ' ' + (it.ic || '')).toLowerCase())}"><td><span class="it">${iDot(it)}<a href="#item-${it.id}">${esc(it.n)}</a></span></td><td data-l="Rarity">${rar(it.r)}</td><td data-l="Type">${esc(tc(it.ic))}</td><td class="n" data-l="Carry">${esc(it.cl)}</td><td class="n" data-l="Value">${esc(it.v)}z</td></tr>`).join('')}</tbody></table></div>`;
const gatherBlock = it => {
  if (!it.g || !it.g.length) return '';
  const nt = nodeType(it); const by = {}; it.g.forEach(([l, z]) => (by[l] ||= []).push(z));
  return `<h2>Where to gather</h2><p class="note">${nt ? `Gather from <b>${esc(nt)}</b> spots in the highlighted areas.` : 'Found at gathering spots in the highlighted areas.'} Diamonds mark known ${esc(nt || 'gathering')} spots.</p>
  <div class="cols">${Object.entries(by).map(([l, zs]) => { const lid = +l; const nodes = nt ? NODES.filter(n => n[1] === lid && NT[n[0]] === nt && zs.includes(n[2])) : [];
    return `<div class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0"><a class="lnk" href="#location-${lid}" style="text-decoration:none">${esc(I.loc[lid]?.n)}</a></h3><span class="note">${zs.length} area${zs.length > 1 ? 's' : ''}</span></div>
    <div class="row" style="margin:8px 0">${zs.sort((a, b) => a - b).map(z => `<span class="chip zc">Area ${z}</span>`).join('')}</div>${regionMap(lid, { hl: new Set(zs), nodes, small: true })}</div>`; }).join('')}</div>`;
};
V.smon = id => {
  const m = I.sm[id]; if (!m) return notFound();
  const ranks = Object.keys(m.dr || {}); const rank = ranks.includes(ui.mrank) ? ui.mrank : ranks[0];
  const rows = (m.dr || {})[rank] || []; const grp = {}; rows.forEach(r => push(grp, r[0] + ' · ' + r[1], r));
  const itemName = it => typeof it === 'number' ? `<span class="it">${iDot(I.item[it])}<a href="#item-${it}">${esc(I.item[it]?.n)}</a></span>` : esc(it);
  return `<div class="head"><div class="row" style="gap:16px">${smIco(m, 'mi big')}<div><h1>${esc(m.n)}</h1><div class="sub">Small monster · ${esc(m.cls)}</div></div></div><div class="act">${bookmarkBtn('smon-' + id, m.n)}</div></div>
  <div class="cols"><div class="panel"><h2>Field guide</h2><p>${esc(m.d)}</p>${m.map ? `<p class="note">${esc(m.map)}</p>` : ''}
    <h3>Weak to</h3><div class="row">${m.weak.length ? m.weak.map(w => elChip(w.toLowerCase())).join('') : '<span class="muted">No listed weakness</span>'}</div>
    <h3>Flash Pods</h3><p>${m.flash ? 'Effective' : 'Not effective'}</p>
    <h3>Found in</h3><div class="row">${m.loc.map(l => `<a class="btn sm" href="#location-${l}">${esc(I.loc[l]?.n)}</a>`).join('') || '<span class="muted">Unknown</span>'}</div></div>
  <div class="panel"><h2>Drops</h2>${ranks.length ? `<div class="row" style="margin-bottom:12px">${['low', 'high'].map(r => `<button class="btn sm${r === rank ? ' on' : ''}" data-mrank="${r}" ${ranks.includes(r) ? '' : 'disabled'}>${tc(r)} rank</button>`).join('')}</div>
    ${Object.entries(grp).map(([g, l]) => `<h3>${esc(g)}</h3><table><tbody>${l.map(r => `<tr${typeof r[2] === 'number' ? ` class="lk" data-go="item-${r[2]}"` : ''}><td>${itemName(r[2])}</td><td class="n">${r[3] != null ? esc(r[3]) + '%' : ''}</td></tr>`).join('')}</tbody></table>`).join('')}` : '<p class="muted">No drop data. Some small monsters cannot be carved.</p>'}</div></div>`;
};
V.item = id => {
  const it = I.item[id]; if (!it) return notFound();
  const from = itemFrom[id] || [];
  const best = {}; from.forEach(({ m, c }) => { const k = m.id + c[1] + c[0] + (c[4] || ''); if (!best[k] || best[k].c[3] < c[3]) best[k] = { m, c }; });
  const fl = Object.values(best).sort((a, b) => b.c[3] - a.c[3]);
  const use = itemUse[id] || [];
  const link = u => u.t === 'weapon' ? `#weapon-${u.o.id}` : u.t === 'armor' ? `#armor-${u.o.id}` : `#charm-${u.o.fam}`;
  return `<div class="head">${IMG.i?.[it.id] ? tile(IMG.i[it.id], true, it.n) : iDot(it).replace('class="dot"', 'class="badge big"')}<div><h1>${esc(it.n)}</h1><div class="sub">${rar(it.r)} ${esc(tc(it.ic))}</div></div><div class="act">${bookmarkBtn('item-' + id, it.n)}</div></div>
  <div class="cols"><div class="panel"><p>${esc(it.d)}</p><div class="stats"><div class="stat"><small>Carry limit</small><b>${esc(it.cl)}</b></div><div class="stat"><small>Sell value</small><b>${esc(it.v)}z</b></div><div class="stat"><small>Rarity</small><b>${esc(it.r)}</b></div></div>
  ${it.rec.length ? `<h3>Combine</h3>${it.rec.map(([ins, amt]) => `<p>${ins.map(x => `<a class="lnk" href="#item-${x}">${esc(I.item[x]?.n)}</a>`).join(' + ')} = ${esc(amt)}× ${esc(it.n)}</p>`).join('')}` : ''}
  ${itemRec[id] ? `<h3>Used in combinations</h3><div class="row">${itemRec[id].map(o => `<a class="btn sm" href="#item-${o.id}">${esc(o.n)}</a>`).join('')}</div>` : ''}</div>
  ${it.g ? '' : ''}<div class="panel"><h2>Obtained from</h2>${fl.length ? `<div class="scroll" style="max-height:440px;overflow-y:auto"><table><thead><tr><th>Monster</th><th>Rank</th><th>Method</th><th class="n">Chance</th></tr></thead><tbody>${fl.map(({ m, c }) => `<tr class="lk" data-go="monster-${m.id}"><td><span class="it">${IMG.m?.[m.id] ? img(IMG.m[m.id], 'ico', '') : ''}<a href="#monster-${m.id}">${esc(m.n)}</a></span></td><td>${esc(tc(c[1]))}</td><td>${esc(RWK[c[0]] || tc(c[0]))}${c[4] ? ': ' + esc(tc(c[4])) : ''}</td><td class="n">${esc(c[3])}%</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Not dropped by large monsters. Look for it in gathering spots, shops or quest rewards.</p>'}</div></div>
  ${itemSm[id] ? `<div class="panel"><h2>From small monsters</h2><table><tbody>${itemSm[id].sort((a, b) => (b.c || 0) - (a.c || 0)).map(o => `<tr class="lk" data-go="smon-${o.m.id}"><td><span class="it">${o.m.ic ? img(o.m.ic, 'ico', '') : ''}<a href="#smon-${o.m.id}">${esc(o.m.n)}</a></span></td><td>${esc(tc(o.rk))}</td><td>${esc(o.me)}</td><td class="n">${o.c != null ? esc(o.c) + '%' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${gatherBlock(it)}
  ${use.length ? `<h2>Used to make (${use.length})</h2><div class="panel scroll" style="max-height:520px;overflow-y:auto"><table class="stack"><thead><tr><th>Equipment</th><th>Type</th><th class="n">Qty</th></tr></thead><tbody>${use.sort((a, b) => b.q - a.q).map(u => `<tr class="lk" data-go="${link(u).slice(1)}"><td><span class="it">${u.t === 'weapon' && wSrc(u.o.k, u.o.r) ? img(wSrc(u.o.k, u.o.r), 'ico', '') : u.t === 'armor' && aSrc(u.o.k, u.o.r) ? img(aSrc(u.o.k, u.o.r), 'ico', '') : u.t === 'charm' && IMG.t?.[rIdx(u.o.r)] ? img(IMG.t[rIdx(u.o.r)], 'ico', '') : ''}<a href="${link(u)}">${esc(u.o.n)}</a></span></td><td data-l="Type">${esc(u.t === 'weapon' ? WTN[u.o.k]?.[1] : u.t === 'armor' ? tc(u.o.k) + ' armor' : 'Charm')}</td><td class="n" data-l="Qty">×${esc(u.q)}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
};

V.locations = () => `<div class="head"><div><h1>Locations</h1><div class="sub">${D.locations.length} regions of the Forbidden Lands, with camp maps</div></div></div>
  <div class="grid locs">${D.locations.map(l => `<a class="card loc" href="#location-${l.id}">${IMG.loc?.[l.id] ? `<span class="ban" style="background-image:url('${esc(IMG.loc[l.id])}')"></span>` : ''}<span class="lb"><b class="num" style="font-size:24px">${esc(l.n)}</b><span class="note">${l.z} areas · ${l.camps.length} camp sites · ${(monLoc[l.id] || []).length} large monsters</span>
  <span class="mrow">${(monLoc[l.id] || []).map(m => IMG.m?.[m.id] ? img(IMG.m[m.id], 'ico', m.n) : '').join('')}</span></span></a>`).join('')}</div>`;
const RC = { safe: '#2f9a6a', insecure: '#d8a514', dangerous: '#d0472b' };
const NT = D.nodeTypes || [], NODES = D.nodes || [], AREAS = D.areas || {};
const NCOL = { 'Mining Outcrop': '#5f7f9a', 'Bonepile': '#cfc4a0' };
const nodeType = it => { if (!it) return null; const i = NT.indexOf(it.n); if (i >= 0) return it.n; return it.ic === 'ore' || it.ic === 'gem' ? 'Mining Outcrop' : it.ic === 'bone' ? 'Bonepile' : null; };
const regionMap = (lid, o = {}) => {
  const l = I.loc[lid]; const ar = AREAS[lid] || [];
  const cs = (l?.camps || []).map((c, i) => ({ i, x: c[4], z: c[5], c })).filter(p => p.x || p.z);
  const ns = o.nodes || [];
  const all = [...ar.map(a => [a[1], a[2]]), ...(o.camps ? cs.map(p => [p.x, p.z]) : []), ...ns.map(n => [n[3], n[4]])];
  if (!all.length) return '<p class="muted">No map data for this region.</p>';
  const rm = (window.RMAP || {})[lid];
  let x0, x1, z0, z1, H; const W = 1000;
  if (rm) { ({ x0, x1, z0, z1 } = rm); H = Math.round(W * (z1 - z0) / (x1 - x0)); }
  else {
    x0 = Math.min(...all.map(p => p[0])); x1 = Math.max(...all.map(p => p[0])); z0 = Math.min(...all.map(p => p[1])); z1 = Math.max(...all.map(p => p[1]));
    const pad = Math.max(x1 - x0, z1 - z0) * .1 + 30; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
    H = Math.round(W * Math.min(1, Math.max(.55, (z1 - z0) / (x1 - x0))));
  }
  const sc = Math.min(W / (x1 - x0), H / (z1 - z0)), ox = (W - (x1 - x0) * sc) / 2, oz = (H - (z1 - z0) * sc) / 2;
  const X = x => ox + (x - x0) * sc, Y = z => oz + (z - z0) * sc;
  const hl = o.hl || new Set();
  const rad = ar.map(a => { const d = Math.min(...ar.filter(b => b !== a).map(b => Math.hypot(a[1] - b[1], a[2] - b[2]))); return Math.max(28, Math.min(110, d * sc * .55)); });
  const fs = o.small ? 34 : 26;
  return `<div class="zmap" data-lid="${lid}"><div class="zctl" role="toolbar" aria-label="Map zoom"><button class="zb" data-z="in" aria-label="Zoom in" title="Zoom in">+</button><button class="zb" data-z="out" aria-label="Zoom out" title="Zoom out">&minus;</button><button class="zb" data-z="reset" aria-label="Reset zoom" title="Reset zoom"><svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 10a6 6 0 1 0 2-4.5M4 3v3.5h3.5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><button class="zb" data-z="full" aria-label="Full screen map" title="Full screen"><svg viewBox="0 0 20 20" width="16" height="16"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button><span class="zl1" data-zlvl>1.0×</span></div>
  <svg class="cmap${rm ? ' real' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of ${esc(l?.n)}">
    ${rm ? `<image href="${esc(rm.src)}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none"/>` : `<defs><radialGradient id="pg${lid}" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#efe2c2"/><stop offset="1" stop-color="#c4ad80"/></radialGradient></defs>
    <rect width="${W}" height="${H}" rx="18" fill="url(#pg${lid})"/>`}
    <g>${ar.map((a, i) => { const on = hl.has(a[0]); return rm ? (on ? `<circle cx="${X(a[1])}" cy="${Y(a[2])}" r="${rad[i]}" fill="#d0472b" fill-opacity=".3" stroke="#ff6a4a" stroke-width="4"/>` : '')
      : `<circle cx="${X(a[1])}" cy="${Y(a[2])}" r="${rad[i]}" fill="${on ? '#d0472b' : '#8a7550'}" fill-opacity="${on ? .42 : .13}" stroke="${on ? '#a3321b' : '#8a7550'}" stroke-opacity="${on ? .9 : .35}" stroke-width="${on ? 4 : 2}" stroke-dasharray="${on ? '' : '6 6'}"/>`; }).join('')}</g>
    <g>${ns.map(n => { const cx = X(n[3]), cy = Y(n[4]), r = rm ? 11 : 8.5; return `<path class="mk" d="M${cx} ${cy - r}L${cx + r} ${cy}L${cx} ${cy + r}L${cx - r} ${cy}Z" fill="${rm ? '#ffd23f' : NCOL[NT[n[0]]] || '#3f8f4a'}" stroke="${rm ? '#1a2223' : '#1d2324'}" stroke-width="${rm ? 3 : 2}"><title>${esc(NT[n[0]])} · Area ${n[2]}</title></path>`; }).join('')}</g>
    <g class="zl">${ar.map(a => `<text class="mk" x="${X(a[1])}" y="${Y(a[2]) + 9}" text-anchor="middle" font-size="${fs}" ${hl.has(a[0]) ? 'class="on"' : ''}>${a[0]}</text>`).join('')}</g>
    ${o.camps ? cs.map(p => { const cx = X(p.x), cy = Y(p.z), on = p.i === o.sel; return `<g class="cm mk" data-camp="${p.i}" tabindex="0" role="button" aria-label="${esc(p.c[0])}">
      ${on ? `<circle cx="${cx}" cy="${cy}" r="24" fill="none" stroke="#1d2324" stroke-width="3"/>` : ''}<circle cx="${cx}" cy="${cy}" r="${on ? 15 : 12}" fill="${RC[p.c[2]] || '#666'}" stroke="#fff" stroke-width="3"/>
      <path d="M${cx - 6} ${cy + 4} L${cx} ${cy - 6} L${cx + 6} ${cy + 4} Z" fill="#fff"/></g>`; }).join('') : ''}
  </svg><div class="zhint">Scroll or pinch to zoom · drag to move</div></div>`;
};
V.location = id => {
  const l = I.loc[id]; if (!l) return notFound();
  const shots = IMG.camp?.[id] || [];
  const sel = Math.min(V._camp?.[id] ?? 0, l.camps.length - 1);
  const c = l.camps[sel], sh = shots[sel] || [];
  const layer = (V._layer || {})[id] || '';
  const lc = {}; NODES.forEach(n => { if (n[1] === id) lc[NT[n[0]]] = (lc[NT[n[0]]] || 0) + 1; });
  const ltypes = Object.entries(lc).sort((a, b) => b[1] - a[1]);
  return `<div class="hero loc-hero"${IMG.loc?.[id] ? ` style="background-image:linear-gradient(180deg,rgba(10,20,22,.15) 0%,rgba(10,20,22,.85) 100%),url('${esc(IMG.loc[id])}')"` : ''}><div><h1>${esc(l.n)}</h1><div class="sub">${l.z} areas · ${l.camps.length} camp sites · ${(monLoc[id] || []).length} large monsters</div></div><div class="act">${bookmarkBtn('location-' + id, l.n)}</div></div>
  <div class="mapgrid"><div class="panel viewer"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${esc(c[0])}</h2>
      <div class="row"><button class="btn sm" data-camp="${(sel - 1 + l.camps.length) % l.camps.length}" aria-label="Previous camp">‹ Prev</button><button class="btn sm" data-camp="${(sel + 1) % l.camps.length}" aria-label="Next camp">Next ›</button></div></div>
    <div class="row" style="margin:8px 0 12px"><span class="chip"><i style="background:${RC[c[2]] || '#666'}"></i>${esc(tc(c[2] || 'unknown'))} camp</span><span class="chip">Area ${esc(c[1])}</span>${c[3] != null ? `<span class="chip">Floor ${esc(c[3])}</span>` : ''}<span class="note">Camp ${sel + 1} of ${l.camps.length}</span></div>
    ${sh[0] ? `<figure class="gmap"><img src="${esc(sh[0])}" alt="In-game map of ${esc(l.n)} around ${esc(c[0])}"><figcaption class="note">In-game map of ${esc(l.n)} around this camp</figcaption></figure>` : '<div class="empty">No in-game map screenshot for this camp yet.</div>'}</div>
  <div><div class="panel"><h3>Region map</h3>${regionMap(id, { camps: true, sel, nodes: layer ? NODES.filter(n => n[1] === id && NT[n[0]] === layer) : [] })}
    <div class="row note" style="margin-top:8px">${Object.entries(RC).map(([k, v]) => `<span class="chip"><i style="background:${v}"></i>${tc(k)} camp</span>`).join('')}</div>
    <label class="note" style="display:block;margin-top:10px">Show gathering spots <select id="layer" class="btn sm" aria-label="Show gathering spots"><option value="">None</option>${ltypes.map(([t, n]) => `<option ${t === layer ? 'selected' : ''} value="${esc(t)}">${esc(t)} (${n})</option>`).join('')}</select></label>
    <p class="note">Top-down map of the region with numbered areas. Yellow diamonds are gathering spots. Click a tent to view that camp.</p></div>
    ${sh[1] ? `<div class="panel" style="margin-top:16px"><h3>The camp site</h3><img class="photo" src="${esc(sh[1])}" alt="Camp at ${esc(c[0])}" loading="lazy"></div>` : ''}</div></div>
  <h2>All camp sites</h2><div class="grid camps">${l.camps.map((cc, i) => `<button class="card camp${i === sel ? ' on' : ''}" data-camp="${i}">${shots[i]?.[0] ? img(shots[i][0], 'th', '') : ''}<span><b>${esc(cc[0])}</b><span class="note"><i class="rd" style="background:${RC[cc[2]] || '#666'}"></i>${esc(tc(cc[2] || 'unknown'))}</span></span></button>`).join('')}</div>
  ${(locQuests[id] || []).length ? `<h2>Quests here (${locQuests[id].length})</h2><details class="panel"><summary>Show quests in ${esc(l.n)}</summary><div class="qlist" style="margin-top:10px">${locQuests[id].map(qRow).join('')}</div></details>` : ''}
  <h2>Large monsters</h2><div class="grid">${(monLoc[id] || []).map(m => `<a class="card mc" href="#monster-${m.id}">${mBadge(m)}<div><div class="nm">${esc(m.n)}</div><div class="sp">${esc(tc(m.sp))}</div></div></a>`).join('')}</div>
  ${(smLoc[id] || []).length ? `<h2>Small monsters</h2><div class="grid">${smLoc[id].map(m => `<a class="card mc" href="#smon-${m.id}">${smIco(m)}<div><div class="nm">${esc(m.n)}</div><div class="sp">${esc(m.cls)}</div></div></a>`).join('')}</div>` : ''}`;
};

/* ---------- gathering guide ---------- */
const GCAT = [['ore', 'Ores & minerals', it => ['ore', 'gem'].includes(it.ic)], ['bone', 'Bones', it => it.ic === 'bone'], ['plant', 'Herbs & plants', it => ['plant', 'seed', 'nut', 'honey', 'powder', 'extract', 'sprout'].includes(it.ic)], ['mushroom', 'Mushrooms', it => it.ic === 'mushroom'], ['other', 'Other', () => true]];
const gcatOf = it => GCAT.find(c => c[2](it))[0];
V.gathering = () => {
  const list = D.items.filter(it => it.g && it.g.length);
  const cat = ui.gcat || 'ore', reg = +(ui.greg || 0);
  const shown = list.filter(it => gcatOf(it) === cat && (!reg || it.g.some(g => g[0] === reg))).sort((a, b) => a.r - b.r || a.n.localeCompare(b.n));
  const mapLoc = reg || D.locations[0].id;
  const zs = new Set(shown.flatMap(it => it.g.filter(g => g[0] === mapLoc).map(g => g[1])));
  const nts = new Set(shown.map(nodeType).filter(Boolean));
  const nodes = NODES.filter(n => n[1] === mapLoc && nts.has(NT[n[0]]));
  return `<div class="head"><div><h1>Gathering guide</h1><div class="sub">Where to find ${list.length} gatherable materials, by region and area</div></div></div>
  <div class="tabs">${GCAT.map(([k, n]) => `<button class="${k === cat ? 'on' : ''}" data-gcat="${k}">${n} (${list.filter(it => gcatOf(it) === k).length})</button>`).join('')}</div>
  <div class="flt"><select id="greg" aria-label="Region"><option value="0">All regions</option>${D.locations.map(l => `<option value="${l.id}" ${l.id === reg ? 'selected' : ''}>${esc(l.n)}</option>`).join('')}</select><input id="gf" placeholder="Filter materials" aria-label="Filter materials"></div>
  <div class="gwrap"><div class="panel sticky"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(I.loc[mapLoc]?.n)}</h3><span class="note">${zs.size} areas highlighted</span></div>
    <p class="note">Areas with ${esc(GCAT.find(c => c[0] === cat)[1].toLowerCase())}${reg ? '' : ' (pick a region to switch maps)'}. Diamonds are ${esc([...nts].slice(0, 3).join(', ') || 'gathering')} spots.</p>${regionMap(mapLoc, { hl: zs, nodes })}</div>
  <div class="list" id="gl">${shown.map(it => { const by = {}; it.g.forEach(([l, z]) => (by[l] ||= []).push(z)); const nt = nodeType(it);
    return `<a class="card grow" href="#item-${it.id}" data-k="${esc(it.n.toLowerCase())}"><span class="it">${iDot(it)}<b>${esc(it.n)}</b>${rar(it.r)}${nt ? `<span class="note">· ${esc(nt)}</span>` : ''}</span>
    <span class="greg">${Object.entries(by).filter(([l]) => !reg || +l === reg).map(([l, z]) => `<span><b>${esc(I.loc[l]?.n)}</b> <span class="note">Area ${z.sort((a, b) => a - b).join(', ')}</span></span>`).join('')}</span></a>`; }).join('') || '<div class="empty">No materials in this category for this region.</div>'}</div></div>`;
};

/* ---------- quests ---------- */
const qIcon = (q, cls = 'ico') => { const m = q.tm[0] && I.mon[q.tm[0]]; const src = m ? IMG.m?.[m.id] : IMG.mx?.[q.tg[0]]; return src ? img(src, cls, q.tg[0] || '') : `<span class="dot" style="background:var(--acc2)">${esc((q.ty || '?')[0])}</span>`; };
const qStars = q => `<span class="qst${q.rk === 'High' ? ' hi' : ''}">★${esc(q.st)}</span>`;
const QCATS = ['Assignment', 'Optional', 'Event', 'Challenge', 'Arena', 'Special'];
const qRow = q => `<a class="qrow" href="#quest-${q.id}" data-k="${esc([q.n, q.ty, q.cat, q.lt, ...q.tg].join(' ').toLowerCase())}" data-rk="${esc(q.rk)}" data-cat="${esc(q.cat)}">
  <span class="qic">${qIcon(q, '')}</span><span class="qmain"><b>${esc(q.n)}</b><span class="note">${esc(q.sum || q.ty)}</span></span>
  <span class="qmeta">${qStars(q)}<span class="chip">${esc(q.cat)}</span><span class="note">${esc(q.lt)}</span>${q.z ? `<span class="note z">${zIco()}${esc(Number(q.z).toLocaleString())}z</span>` : ''}</span></a>`;
V.quests = () => {
  const groups = {}; QS.forEach(q => push(groups, `${q.rk}|${q.st}`, q));
  const keys = Object.keys(groups).sort((a, b) => (a.startsWith('Low') ? 0 : 1) - (b.startsWith('Low') ? 0 : 1) || +a.split('|')[1] - +b.split('|')[1]);
  return `<div class="head"><div><h1>Quests</h1><div class="sub">${QS.length} quests: assignments, optional, event, challenge and arena</div></div></div>
  <div class="tabs">${['all', 'Low', 'High'].map(r => `<button class="${(ui.qrk || 'all') === r ? 'on' : ''}" data-qrk="${r}">${r === 'all' ? 'All ranks' : r + ' rank'}</button>`).join('')}</div>
  <div class="flt"><input id="qf" placeholder="Filter by quest, monster or locale" aria-label="Filter quests"><select id="qc" aria-label="Quest category"><option value="">All categories</option>${QCATS.map(c => `<option ${ui.qcat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
  <div id="ql">${keys.map(k => { const [rk, st] = k.split('|'); return `<section class="qgrp" data-rk="${esc(rk)}"><h2>${esc(rk)} rank ★${esc(st)} <span class="note">${groups[k].length}</span></h2><div class="qlist">${groups[k].map(qRow).join('')}</div></section>`; }).join('')}</div>`;
};
const qLink = n => { const q = qByName[n]; return q ? `<a class="qlink" href="#quest-${q.id}">${qIcon(q)}<span><b>${esc(q.n)}</b><small>${qStars(q)} ${esc(q.cat)}</small></span></a>` : `<span>${esc(n)}</span>`; };
V.quest = id => {
  const q = I.quest[id]; if (!q) return notFound();
  const unlockedBy = QS.filter(x => x.unl.includes(q.n)).map(x => x.n);
  const after = [...new Set([...q.aft, ...unlockedBy])];
  const unl = [...new Set([...q.unl, ...QS.filter(x => x.aft.includes(q.n)).map(x => x.n)])];
  const det = [['Locale', q.loc ? `<a class="lnk" href="#location-${q.loc}">${esc(I.loc[q.loc]?.n)}</a>` : esc(q.lt)], ['Time limit', q.tl ? esc(q.tl) + ' min' : ''], ['Time of day', esc(q.env)], ['Season', esc(q.sea)], ['Requirements', esc(q.req)], ['Failure', esc(q.fail)], ['Client', esc(q.cl)]].filter(r => r[1]);
  return `<div class="head"><span class="tile big">${qIcon(q, '')}</span><div><h1>${esc(q.n)}</h1><div class="sub">${qStars(q)} ${esc(q.rk)} rank · ${esc(q.cat)} · ${esc(q.ty)} quest</div></div><div class="act">${bookmarkBtn('quest-' + id, q.n)}</div></div>
  <div class="cols"><div>
    <div class="panel objective"><h2>Objective</h2><p class="big-n" style="font-size:28px">${esc(q.sum || q.ty)}</p>
      <div class="row">${q.tg.map((t, i) => { const mid = q.tm.find(m => I.mon[m]?.n === t); return mid ? `<a class="btn" href="#monster-${mid}">${IMG.m?.[mid] ? img(IMG.m[mid], 'ico', '') : ''}${esc(t)}</a>` : `<span class="chip">${IMG.mx?.[t] ? img(IMG.mx[t], 'ico sm', '') : ''}${esc(t)}</span>`; }).join('')}</div>
      ${q.d ? `<p style="margin-top:12px"><i>“${esc(q.d)}”</i></p>` : ''}</div>
    <div class="panel" style="margin-top:16px"><h2>Details</h2><table><tbody>${det.map(r => `<tr><td class="muted" style="width:9em">${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div>
    ${q.oth.length ? `<div class="panel" style="margin-top:16px"><h2>Other large monsters</h2><div class="row">${[...new Set(q.oth)].map(m => `<a class="btn sm" href="#monster-${m}">${IMG.m?.[m] ? img(IMG.m[m], 'ico', '') : ''}${esc(I.mon[m]?.n)}</a>`).join('')}</div></div>` : ''}
  </div><div>
    <div class="panel"><h2>Rewards</h2><div class="stats"><div class="stat"><small>Reward money</small><b>${zIco()} ${q.z ? esc(Number(q.z).toLocaleString()) + 'z' : '—'}</b></div></div>${q.sp ? `<p style="margin-top:10px">${esc(q.sp)}</p>` : ''}</div>
    <div class="panel" style="margin-top:16px"><h2>Quest chain</h2>
      ${after.length ? `<div class="note">Unlocked by</div><div class="list">${after.map(qLink).join('')}</div>` : '<p class="note">No prerequisite quest listed.</p>'}
      ${unl.length ? `<div class="note" style="margin-top:10px">Unlocks</div><div class="list">${unl.map(qLink).join('')}</div>` : ''}
      ${q.ut && !unl.length ? `<p class="note" style="margin-top:10px">${esc(q.ut)}</p>` : ''}</div>
  </div></div>`;
};

/* ---------- set builder ---------- */
const SLOTS = [['weapon', 'Weapon'], ['head', 'Head'], ['chest', 'Chest'], ['arms', 'Arms'], ['waist', 'Waist'], ['legs', 'Legs'], ['charm', 'Charm']];
const exampleSet = () => {
  const s = D.sets.find(x => /Arkveld/.test(x.n) && x.b && (setPieces[x.id] || []).length === 5 && setPieces[x.id][0].rk === 'high') || D.sets.find(x => x.b && (setPieces[x.id] || []).length === 5);
  const w = D.weapons.filter(x => x.k === 'long-sword' && !x.br.length).sort((a, b) => b.atk - a.atk)[0];
  const st = { n: 'Example loadout', weapon: w?.id, charm: D.charms.find(c => c.rk.length > 2)?.rk.slice(-1)[0].id, d: {} };
  (setPieces[s?.id] || []).forEach(a => st[a.k] = a.id);
  return st;
};
let ws = store.get('ws', null);
if (!ws || !ws.sets?.length) ws = { cur: 0, sets: [exampleSet()] };
const saveWs = () => store.set('ws', ws);
const curSet = () => ws.sets[Math.min(ws.cur, ws.sets.length - 1)];
const pieceOf = (st, k) => k === 'weapon' ? I.wpn[st[k]] : k === 'charm' ? I.crank[st[k]] : I.arm[st[k]];
const calc = st => {
  const sk = {}; const add = (list) => list.forEach(([s, l]) => sk[s] = (sk[s] || 0) + l);
  let db = 0, dm = 0; const r = [0, 0, 0, 0, 0]; const bc = {};
  SLOTS.forEach(([k]) => { const p = pieceOf(st, k); if (!p) return; add(p.sk);
    if (k === 'weapon') { db += p.def; dm += p.def; }
    else if (k !== 'charm') { db += p.df[0]; dm += p.df[1]; p.res.forEach((v, i) => r[i] += v); const s = I.set[p.set]; if (s) [s.b, s.g].forEach(b => b && (bc[b[0]] = (bc[b[0]] || 0) + 1)); }
    (p.sl || []).forEach((_, i) => { const d = I.deco[st.d?.[k + i]]; if (d) add(d.sk); });
  });
  const skills = Object.entries(sk).map(([s, l]) => { const S = I.skill[s]; const max = S ? S.rk.length : l; return [+s, Math.min(l, max), max, l]; }).sort((a, b) => b[1] - a[1] || (I.skill[a[0]]?.n || '').localeCompare(I.skill[b[0]]?.n || ''));
  const bonus = Object.entries(bc).map(([s, n]) => { const rk = bonusRanks[s] || []; const act = rk.filter(x => x[0] <= n); return [+s, n, act[act.length - 1], rk[0]?.[0]]; });
  return { skills, bonus, db, dm, r };
};
V.workshop = () => {
  const st = curSet(); const c = calc(st);
  return `<div class="head"><div><h1>Set builder</h1><div class="sub">Plan a loadout: equipment, decorations, skills and set bonuses add up live</div></div>
  <div class="act"><select id="wsel" class="btn" aria-label="Saved sets">${ws.sets.map((s, i) => `<option value="${i}" ${i === ws.cur ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select>
  <button class="btn" id="wnew">New set</button><button class="btn" id="wren">Rename</button><button class="btn" id="wdel">Delete</button></div></div>
  ${st.n === 'Example loadout' ? '<p class="note">This example loadout is a starting point. Click any slot to change it; your sets are saved in this browser.</p>' : ''}
  <div class="ws"><div>${SLOTS.map(([k, lab]) => { const p = pieceOf(st, k);
    return `<div class="eq">${k === 'weapon' ? (p ? wBadge(p.k) : '<span class="badge" style="background:var(--panel2);color:var(--mute)">W</span>') : `<span class="badge" style="background:${p ? 'var(--acc)' : 'var(--panel2)'};color:${p ? '#fff' : 'var(--mute)'}">${lab.slice(0, 2)}</span>`}
    <div><div class="lab">${lab}</div><div class="nm">${p ? `<a class="lnk" style="text-decoration:none" href="#${k === 'weapon' ? 'weapon' : k === 'charm' ? 'charm' : 'armor'}-${k === 'charm' ? p.fam : p.id}">${esc(p.n)}</a>` : '<span class="muted">Empty</span>'}</div>
    ${p ? `<div class="note">${k === 'weapon' ? `Attack ${p.atk}${p.sp.length ? ' · ' + p.sp.map(s => tc(s[0]) + ' ' + s[1]).join(', ') : ''} · Affinity ${p.aff}%` : k === 'charm' ? p.sk.map(([s, l]) => esc(I.skill[s]?.n) + ' ' + l).join(', ') : `Defense ${p.df[0]} · ${p.sk.map(([s, l]) => esc(I.skill[s]?.n) + ' ' + l).join(', ') || 'no skills'}`}</div>` : ''}</div>
    <div class="row"><button class="btn sm" data-pick="${k}">${p ? 'Change' : 'Choose'}</button>${p ? `<button class="btn sm" data-clear="${k}" aria-label="Remove ${lab}">✕</button>` : ''}</div>
    ${p && p.sl && p.sl.length ? `<div class="decos">${p.sl.map((sz, i) => { const d = I.deco[st.d?.[k + i]]; return `<button class="${d ? 'f' : ''}" data-dpick="${k}:${i}:${sz}" title="Size ${sz} slot">${slots([sz], [!!d])} ${d ? esc(d.n) : 'Add decoration'}</button>`; }).join('')}</div>` : ''}</div>`; }).join('')}</div>
  <div class="sticky"><div class="panel"><div class="stats"><div class="stat"><small>Defense</small><b class="big-n">${c.db}</b><small>max ${c.dm}</small></div>
    ${c.r.map((v, i) => `<div class="stat"><small style="color:${EC(ELS[i])}">${tc(ELS[i])}</small><b>${v > 0 ? '+' : ''}${v}</b></div>`).join('')}</div>
    <h2>Skills (${c.skills.length})</h2>${c.skills.length ? `<table><tbody>${c.skills.map(([s, l, max, raw]) => `<tr class="lk" data-go="skill-${s}"><td><a href="#skill-${s}">${esc(I.skill[s]?.n)}</a>${raw > max ? ` <span class="note">(${raw} points, capped)</span>` : ''}</td><td class="n">${pips(l, max)} <b>${l}</b></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Add equipment to see skills.</p>'}
    <h2>Set and group bonuses</h2>${c.bonus.length ? c.bonus.map(([s, n, act, need]) => `<p><a class="lnk" href="#skill-${s}"><b>${esc(I.skill[s]?.n)}</b></a> · ${n} piece${n > 1 ? 's' : ''}<br>${act ? `<span class="chip" style="background:var(--acc2);color:#fff">${esc(act[1] || 'Active')}</span> <span class="note">${esc(act[2])}</span>` : `<span class="note">Needs ${esc(need)} pieces to activate</span>`}</p>`).join('') : '<p class="muted">No bonuses yet.</p>'}
  </div></div></div>`;
};
const picker = (title, rows, onPick, extraHead = '') => {
  $('#ovl').innerHTML = `<div class="ov" id="ov"><div class="dlg" role="dialog" aria-label="${esc(title)}"><header><b class="num" style="font-size:22px;width:100%">${esc(title)}</b><input id="pq" placeholder="Search" aria-label="Search">${extraHead}<button class="btn" id="pc">Close</button></header><div class="body"><table><tbody id="pb"></tbody></table></div></div></div>`;
  const draw = () => { const q = $('#pq').value.toLowerCase(); const f = $('#pk')?.value;
    const l = rows().filter(r => (!q || r.key.includes(q)) && (!f || f === 'all' || r.f === f)).slice(0, 300);
    $('#pb').innerHTML = l.length ? l.map(r => `<tr class="lk" data-pid="${esc(r.id)}"><td>${r.html}</td></tr>`).join('') : '<tr><td class="muted">Nothing matches.</td></tr>'; };
  draw(); $('#pq').focus();
  $('#pq').oninput = draw; if ($('#pk')) $('#pk').onchange = draw;
  const close = () => { $('#ovl').innerHTML = ''; };
  $('#pc').onclick = close; $('#ov').onclick = e => { if (e.target.id === 'ov') close(); };
  $('#pb').onclick = e => { const tr = e.target.closest('[data-pid]'); if (tr) { onPick(tr.dataset.pid); close(); } };
};
const pickSlot = k => {
  const st = curSet();
  const done = id => { st[k] = +id; Object.keys(st.d || {}).forEach(x => x.startsWith(k) && delete st.d[x]); saveWs(); render(); };
  if (k === 'weapon') {
    const cur = pieceOf(st, 'weapon');
    picker('Choose a weapon', () => D.weapons.slice().sort((a, b) => b.r - a.r || b.atk - a.atk).map(w => ({ id: w.id, f: w.k, key: (w.n + ' ' + w.sp.map(s => s[0]).join(' ') + ' ' + w.sk.map(s => I.skill[s[0]]?.n).join(' ')).toLowerCase(),
      html: `<div class="row" style="justify-content:space-between"><span><b>${esc(w.n)}</b> ${rar(w.r)}</span><span class="note">${esc(WTN[w.k][2])} · ${w.atk} ${w.sp.map(s => tc(s[0]) + ' ' + s[1]).join(' ')} · ${w.aff}% ${slots(w.sl)}</span></div>` })), done,
      `<select id="pk" aria-label="Weapon type"><option value="all">All types</option>${WT.map(t => `<option value="${t[0]}" ${cur && cur.k === t[0] ? 'selected' : ''}>${t[1]}</option>`).join('')}</select>`);
  } else if (k === 'charm') {
    picker('Choose a charm', () => D.charms.flatMap(c => c.rk).sort((a, b) => b.r - a.r).map(r => ({ id: r.id, key: (r.n + ' ' + r.sk.map(s => I.skill[s[0]]?.n).join(' ')).toLowerCase(),
      html: `<b>${esc(r.n)}</b> ${rar(r.r)} <span class="note">${r.sk.map(([s, l]) => esc(I.skill[s]?.n) + ' ' + l).join(', ')}</span>` })), done);
  } else {
    picker('Choose ' + k + ' armor', () => D.armor.filter(a => a.k === k).sort((a, b) => b.r - a.r || b.df[0] - a.df[0]).map(a => ({ id: a.id, f: a.rk, key: (a.n + ' ' + a.sk.map(s => I.skill[s[0]]?.n).join(' ')).toLowerCase(),
      html: `<div class="row" style="justify-content:space-between"><span><b>${esc(a.n)}</b> ${rar(a.r)}</span><span class="note">Def ${a.df[0]} · ${a.sk.map(([s, l]) => esc(I.skill[s]?.n) + ' ' + l).join(', ')} ${slots(a.sl)}</span></div>` })), done,
      `<select id="pk" aria-label="Rank"><option value="all">All ranks</option><option value="high" selected>High rank</option><option value="low">Low rank</option></select>`);
  }
};
const pickDeco = (k, i, sz) => {
  const st = curSet(); const kind = k === 'weapon' ? 'weapon' : 'armor';
  picker(`Size ${sz} ${kind} decoration`, () => [{ id: '0', key: 'none remove empty', html: '<span class="muted">Leave slot empty</span>' },
    ...D.decos.filter(d => d.k === kind && d.sl <= sz).sort((a, b) => b.sl - a.sl || a.n.localeCompare(b.n)).map(d => ({ id: d.id, key: (d.n + ' ' + d.sk.map(s => I.skill[s[0]]?.n).join(' ')).toLowerCase(),
      html: `${slots([d.sl])} <b>${esc(d.n)}</b> <span class="note">${d.sk.map(([s, l]) => esc(I.skill[s]?.n) + ' ' + l).join(', ')}</span>` }))],
  id => { st.d ||= {}; if (id === '0') delete st.d[k + i]; else st.d[k + i] = +id; saveWs(); render(); });
};
const askName = (title, val, cb) => {
  $('#ovl').innerHTML = `<div class="ov" id="ov"><form class="dlg" id="nf" style="padding:16px;gap:12px"><b class="num" style="font-size:22px">${esc(title)}</b><input id="nn" value="${esc(val)}" maxlength="40" aria-label="Set name" style="font:16px Barlow;padding:10px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink)"><div class="row"><button class="btn pri" type="submit">Save</button><button class="btn" type="button" id="pc">Cancel</button></div></form></div>`;
  $('#nn').select(); $('#pc').onclick = () => $('#ovl').innerHTML = '';
  $('#nf').onsubmit = e => { e.preventDefault(); const v = $('#nn').value.trim(); $('#ovl').innerHTML = ''; if (v) cb(v); };
};

/* ---------- set searcher ---------- */
const SS = store.get('ss', null) || { want: [], rank: 'high', deco: true };
const saveSS = () => store.set('ss', SS);
const ssIsBonus = s => ['set', 'group'].includes(I.skill[s]?.k);
const ssMax = s => ssIsBonus(s) ? (bonusRanks[s] || []).length || 1 : I.skill[s]?.rk.length || 1;
const ssLvlName = (s, l) => ssIsBonus(s) ? `${bonusRanks[s]?.[l - 1]?.[1] || 'Level ' + l} (${bonusRanks[s]?.[l - 1]?.[0]} pieces)` : 'Level ' + l;
let ssLast = null;
const ssSearch = (want, rank, useDeco, limit = 4000) => {
  const t0 = performance.now();
  const W = want.filter(([s]) => I.skill[s]);
  const arm = W.filter(([s]) => !ssIsBonus(s)).map(([s, l]) => [s, Math.min(l, ssMax(s))]);
  const bon = W.filter(([s]) => ssIsBonus(s) && bonusRanks[s]).map(([s, l]) => [s, bonusRanks[s][Math.min(l, bonusRanks[s].length) - 1][0]]);
  const NA = arm.length, NB = bon.length;
  const ai = Object.fromEntries(arm.map(([s], i) => [s, i])), bi = Object.fromEntries(bon.map(([s], i) => [s, i]));
  const best = arm.map(([s]) => { const m = {}; if (useDeco) D.decos.forEach(d => { if (d.k === 'armor' && d.sk.length === 1 && d.sk[0][0] === s && (!m[d.sl] || m[d.sl].l < d.sk[0][1])) m[d.sl] = { d, sz: d.sl, l: d.sk[0][1] }; }); return Object.values(m).sort((a, b) => b.l - a.l || a.sz - b.sz); });
  const ratio = best.map(o => o.length ? Math.min(...o.map(x => x.sz / x.l)) : Infinity);
  const prof = p => { const pts = new Array(NA).fill(0), bs = new Array(NB).fill(0);
    (p.sk || []).forEach(([s, l]) => { if (s in ai) pts[ai[s]] += l; });
    const st = p.set && I.set[p.set]; if (st) [st.b, st.g].forEach(b => { if (b && b[0] in bi) bs[bi[b[0]]] = 1; });
    const sl = (p.sl || []).slice().sort((a, b) => b - a);
    return { p, pts, bs, sl, ss: sl.reduce((a, b) => a + b, 0), df: p.df ? p.df[1] : 0, sc: pts.reduce((a, b) => a + b, 0) + bs.reduce((a, b) => a + b, 0) }; };
  const ge = (a, b) => { for (let i = 0; i < b.length; i++) if ((a[i] || 0) < b[i]) return false; return true; };
  const dom = (q, p) => q.pts.every((v, i) => v >= p.pts[i]) && q.bs.every((v, i) => v >= p.bs[i]) && ge(q.sl, p.sl) && q.df >= p.df;
  const prune = l => { l.sort((a, b) => b.sc - a.sc || b.ss - a.ss || b.df - a.df); const keep = []; l.forEach(p => { if (!keep.some(q => dom(q, p))) keep.push(p); }); return keep; };
  const none = { p: null, pts: new Array(NA).fill(0), bs: new Array(NB).fill(0), sl: [], ss: 0, df: 0, sc: 0 };
  const charms = prune(D.charms.map(c => c.rk[c.rk.length - 1]).map(prof).filter(c => c.sc > 0));
  const lists = [...PORDER.map(k => prune(D.armor.filter(a => a.k === k && (rank === 'any' || a.rk === rank)).map(prof))), charms.length ? charms : [none]];
  if (lists.some(l => !l.length)) return { res: [], stopped: false };
  const sufP = [], sufS = [];
  for (let i = 6; i >= 0; i--) { sufP[i] = new Array(NA).fill(0); sufS[i] = 0;
    if (i < 6) { for (let j = 0; j < NA; j++) sufP[i][j] = sufP[i + 1][j] + Math.max(...lists[i].map(c => c.pts[j])); sufS[i] = sufS[i + 1] + Math.max(...lists[i].map(c => c.ss)); } }
  const fit = (def, slots) => {
    slots = slots.slice().sort((a, b) => a.sz - b.sz); const used = slots.map(() => false), plan = []; let budget = 3000;
    const rec = () => { if (--budget < 0) return false;
      let j = -1; for (let k = 0; k < NA; k++) if (def[k] > 0 && (j < 0 || ratio[k] > ratio[j])) j = k;
      if (j < 0) return true;
      for (const o of best[j]) { const si = slots.findIndex((s, x) => !used[x] && s.sz >= o.sz); if (si < 0) continue;
        used[si] = true; def[j] -= o.l; plan.push([slots[si], o.d]); if (rec()) return true; plan.pop(); def[j] += o.l; used[si] = false; }
      return false; };
    return rec() ? plan : null; };
  const res = [], cur = [], pts = new Array(NA).fill(0), bs = new Array(NB).fill(0); let slotSum = 0, nodes = 0, stopped = false;
  const go = i => {
    if (stopped) return;
    if (++nodes % 4000 === 0 && performance.now() - t0 > limit) { stopped = true; return; }
    let need = 0;
    for (let j = 0; j < NA; j++) { const d = arm[j][1] - pts[j] - sufP[i][j]; if (d > 0) { if (!isFinite(ratio[j])) return; need += d * ratio[j]; } }
    if (need > slotSum + sufS[i] + 1e-9) return;
    for (let j = 0; j < NB; j++) if (bs[j] + Math.max(0, 5 - i) < bon[j][1]) return;
    if (i === 6) {
      const slots = []; cur.slice(0, 5).forEach((c, x) => (c.p.sl || []).forEach((sz, idx) => slots.push({ sz, k: PORDER[x], i: idx })));
      const plan = fit(arm.map(([, l], j) => l - pts[j]), slots);
      if (plan) { res.push({ c: cur.slice(), plan }); if (res.length >= 600) stopped = true; }
      return;
    }
    for (const c of lists[i]) {
      cur[i] = c; for (let j = 0; j < NA; j++) pts[j] += c.pts[j]; for (let j = 0; j < NB; j++) bs[j] += c.bs[j]; slotSum += c.ss;
      go(i + 1);
      for (let j = 0; j < NA; j++) pts[j] -= c.pts[j]; for (let j = 0; j < NB; j++) bs[j] -= c.bs[j]; slotSum -= c.ss;
      if (stopped) return;
    }
  };
  go(0);
  const out = res.map(r => { const st = { d: {} }; r.c.slice(0, 5).forEach((c, x) => st[PORDER[x]] = c.p.id); if (r.c[5].p) st.charm = r.c[5].p.id;
    r.plan.forEach(([s, d]) => st.d[s.k + s.i] = d.id);
    const tot = r.c.slice(0, 5).reduce((a, c) => a + (c.p.sl || []).length, 0);
    return { st, c: calc(st), free: tot - r.plan.length, decos: r.plan.map(x => x[1]) }; });
  out.sort((a, b) => b.c.dm - a.c.dm || b.free - a.free);
  return { res: out, stopped, ms: Math.round(performance.now() - t0) };
};
const ssResults = () => {
  const { res, stopped, ms } = ssLast; const wantSet = new Set(SS.want.map(w => w[0]));
  if (!res.length) return `<div class="empty">No set found${stopped ? ' within the time limit' : ''}. Try lower levels, fewer skills, “Any” rank, or turn decorations on.</div>`;
  return `<p class="note">${res.length}${stopped ? '+' : ''} sets found in ${(ms / 1000).toFixed(1)}s. Showing the ${Math.min(30, res.length)} with the highest defense.${stopped ? ' The search stopped early, so stronger sets may exist: add fewer skills to search everything.' : ''}</p>
  ${res.slice(0, 30).map((r, n) => { const ex = r.c.skills.filter(([s]) => !wantSet.has(s));
    const dc = {}; r.decos.forEach(d => dc[d.id] = (dc[d.id] || 0) + 1);
    return `<div class="panel ssr"><div class="row" style="justify-content:space-between"><b class="num" style="font-size:20px">Set ${n + 1}</b>
      <span class="row"><span class="chip">Defense ${r.c.db}–${r.c.dm}</span><span class="chip">${r.free} free slot${r.free === 1 ? '' : 's'}</span><button class="btn sm pri" data-ssuse="${n}">Open in set builder</button></span></div>
      <div class="ssp">${[...PORDER, 'charm'].map(k => { const p = pieceOf(r.st, k); return `<div><small class="muted">${tc(k)}</small><br>${p ? `${k === 'charm' ? (IMG.t?.[rIdx(p.r)] ? img(IMG.t[rIdx(p.r)], 'ico', '') : '') : aSrc(k, p.r) ? img(aSrc(k, p.r), 'ico', '') : ''}<a class="lnk" href="#${k === 'charm' ? 'charm-' + p.fam : 'armor-' + p.id}">${esc(p.n)}</a> ${slots(p.sl || [])}` : '<span class="muted">Any</span>'}</div>`; }).join('')}</div>
      ${r.decos.length ? `<p><b>Decorations:</b> ${Object.entries(dc).map(([id, q]) => `<a class="chip" href="#decoration-${id}">${q > 1 ? q + '× ' : ''}${esc(I.deco[id].n)}</a>`).join(' ')}</p>` : ''}
      <p><b>Skills:</b> ${r.c.skills.filter(([s]) => wantSet.has(s)).map(([s, l, max]) => `<span class="chip on">${esc(I.skill[s]?.n)} ${l}/${max}</span>`).join(' ')}
      ${r.c.bonus.filter(b => b[2]).map(b => `<span class="chip on">${esc(b[2][1] || I.skill[b[0]]?.n)}</span>`).join(' ')}
      ${ex.length ? `<br><span class="note">Also: ${ex.map(([s, l]) => esc(I.skill[s]?.n) + ' ' + l).join(', ')}</span>` : ''}</p></div>`; }).join('')}`;
};
V.setsearch = () => `<div class="head"><div><h1>Set searcher</h1><div class="sub">Choose the skills you want; it finds armor, charm and decoration combinations that give them</div></div></div>
  <div class="ssw"><div class="panel sticky" id="ssf"><h3 style="margin-top:0">Skills you want</h3>
    ${SS.want.length ? SS.want.map(([s, l], i) => `<div class="ssk"><div><a class="lnk" href="#skill-${s}">${esc(I.skill[s]?.n)}</a><div class="note">${esc(tc(I.skill[s]?.k))} skill</div></div>
      <select data-sslv="${i}" aria-label="Level for ${esc(I.skill[s]?.n)}">${Array.from({ length: ssMax(s) }, (_, k) => `<option value="${k + 1}" ${k + 1 === l ? 'selected' : ''}>${esc(ssLvlName(s, k + 1))}</option>`).join('')}</select>
      <button class="btn sm" data-ssdel="${i}" aria-label="Remove ${esc(I.skill[s]?.n)}">✕</button></div>`).join('') : '<p class="muted">No skills chosen yet.</p>'}
    <div class="row" style="margin:10px 0"><button class="btn" data-ssadd="1">+ Add skill</button>${SS.want.length ? '<button class="btn" data-ssclr="1">Clear</button>' : ''}</div>
    <h3>Options</h3>
    <div class="row"><select id="ssrank" class="btn" aria-label="Armor rank">${[['high', 'High rank armor'], ['low', 'Low rank armor'], ['any', 'Any rank']].map(([v, t]) => `<option value="${v}" ${SS.rank === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <label class="row" style="gap:6px"><input type="checkbox" id="ssdeco" ${SS.deco ? 'checked' : ''}> Use decorations</label></div>
    <div class="row" style="margin-top:14px"><button class="btn pri" id="ssgo" ${SS.want.length ? '' : 'disabled'}>Search sets</button></div>
    <p class="note">Covers armor skills, set bonuses and group bonuses. Weapon skills come from the weapon and its decorations: add those in the set builder after opening a result.</p></div>
  <div id="ssres">${ssLast ? ssResults() : '<div class="empty">Add one or more skills, then press Search sets.<br>Example: Weakness Exploit 5 + Agitator 5 + a set bonus.</div>'}</div></div>`;
const bindSS = () => {
  document.querySelectorAll('[data-sslv]').forEach(el => el.onchange = () => { SS.want[+el.dataset.sslv][1] = +el.value; saveSS(); });
  $('#ssrank').onchange = e => { SS.rank = e.target.value; saveSS(); };
  $('#ssdeco').onchange = e => { SS.deco = e.target.checked; saveSS(); };
  $('#ssgo').onclick = () => { $('#ssres').innerHTML = '<div class="empty">Searching…</div>'; $('#ssgo').disabled = true;
    setTimeout(() => { ssLast = ssSearch(SS.want, SS.rank, SS.deco); $('#ssres').innerHTML = ssResults(); $('#ssgo').disabled = false; }, 30); };
};
const ssAdd = () => { const have = new Set(SS.want.map(w => w[0]));
  picker('Add a skill', () => D.skills.filter(s => s.k !== 'weapon' && !have.has(s.id) && (s.k === 'armor' || bonusRanks[s.id])).sort((a, b) => a.n.localeCompare(b.n)).map(s => ({ id: s.id, f: s.k,
    key: (s.n + ' ' + (s.d || '') + ' ' + (bonusRanks[s.id] || []).map(r => r[1]).join(' ')).toLowerCase(),
    html: `<div class="row" style="justify-content:space-between"><span>${kIco(s)}<b>${esc(s.n)}</b> <span class="note">${ssIsBonus(s.id) ? esc((bonusRanks[s.id] || []).map(r => r[1]).join(' / ')) : 'max ' + s.rk.length}</span></span><span class="note">${esc(tc(s.k))}</span></div>` })),
    id => { SS.want.push([+id, ssIsBonus(+id) ? 1 : ssMax(+id)]); saveSS(); render(); },
    `<select id="pk" aria-label="Skill kind"><option value="all">All kinds</option><option value="armor">Armor skills</option><option value="set">Set bonuses</option><option value="group">Group bonuses</option></select>`);
};

/* ---------- bookmarks & search ---------- */
V.bookmarks = () => { const l = bms();
  return `<div class="head"><div><h1>Bookmarks</h1><div class="sub">Pages you starred, saved in this browser</div></div></div>
  ${l.length ? `<div class="grid">${l.map(b => `<div class="card row" style="justify-content:space-between"><a class="lnk" href="#${esc(b.h)}" style="text-decoration:none"><b class="num" style="font-size:20px">${esc(b.l)}</b><div class="note">${esc(tc(b.h.replace(/-\d+$/, '')))}</div></a><button class="btn sm" data-bm="${esc(b.h)}" data-bl="${esc(b.l)}" aria-label="Remove bookmark">✕</button></div>`).join('')}</div>`
  : '<div class="empty">No bookmarks yet. Use the Bookmark button on any monster, weapon, armor set, skill or item.</div>'}`; };
const SEARCH = [
  ...D.monsters.map(m => ['Monsters', m.n, 'monster-' + m.id, tc(m.sp)]),
  ...SM.map(m => ['Monsters', m.n, 'smon-' + m.id, 'Small monster · ' + m.cls]),
  ...QS.map(q => ['Quests', q.n, 'quest-' + q.id, `★${q.st} ${q.rk} · ${q.tg.join(', ')}`]),
  ...D.weapons.map(w => ['Weapons', w.n, 'weapon-' + w.id, WTN[w.k]?.[1] + ' · R' + w.r]),
  ...D.sets.map(s => ['Armor sets', s.n, 'armorset-' + s.id, 'Armor set']),
  ...D.armor.map(a => ['Armor pieces', a.n, 'armor-' + a.id, tc(a.k) + ' · ' + tc(a.rk) + ' rank']),
  ...D.skills.map(s => ['Skills', s.n, 'skill-' + s.id, tc(s.k) + ' skill']),
  ...D.decos.map(d => ['Decorations', d.n, 'decoration-' + d.id, 'Size ' + d.sl]),
  ...D.charms.map(c => ['Charms', c.rk[c.rk.length - 1].n.replace(/\s[IVX]+$/, ''), 'charm-' + c.id, c.rk.length + ' ranks']),
  ...D.items.map(i => ['Items', i.n, 'item-' + i.id, tc(i.ic)]),
  ...D.locations.map(l => ['Locations', l.n, 'location-' + l.id, l.z + ' areas']),
].map(r => [...r, r[1].toLowerCase()]);
const searchView = q => {
  const t = q.toLowerCase().trim(); const hits = SEARCH.filter(r => r[4].includes(t)).sort((a, b) => (a[4].startsWith(t) ? 0 : 1) - (b[4].startsWith(t) ? 0 : 1));
  const g = {}; hits.forEach(h => push(g, h[0], h));
  return `<div class="head"><div><h1>Search</h1><div class="sub">${hits.length} results for “${esc(q)}”</div></div></div>
  ${hits.length ? `<div class="cols">${Object.entries(g).map(([k, l]) => `<div class="panel"><h3>${k} (${l.length})</h3><table><tbody>${l.slice(0, 25).map(h => `<tr class="lk" data-go="${h[2]}"><td><a href="#${h[2]}">${esc(h[1])}</a></td><td class="note">${esc(h[3])}</td></tr>`).join('')}</tbody></table>${l.length > 25 ? `<p class="note">${l.length - 25} more, refine your search</p>` : ''}</div>`).join('')}</div>` : '<div class="empty">Nothing found. Try a monster name like “Arkveld”, a skill like “Weakness Exploit” or a material.</div>'}`;
};
const notFound = () => `<div class="empty">That page does not exist. <a href="#monsters">Back to monsters</a></div>`;

/* ---------- router ---------- */
let lastHash = null;
/* ---------- zoomable maps ---------- */
const ZK = {}; // lid -> {k, cx, cy, full}
const zst = svg => { if (!svg._z) { const lid = svg.closest('.zmap').dataset.lid, [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
  svg._z = Object.assign({ w, h, k: 1, cx: w / 2, cy: h / 2 }, ZK[lid]?.k ? { k: ZK[lid].k, cx: ZK[lid].cx, cy: ZK[lid].cy } : {}); ZK[lid] = ZK[lid] || {}; } return svg._z; };
const zapply = svg => { const s = zst(svg), zm = svg.closest('.zmap');
  s.k = Math.max(1, Math.min(10, s.k)); const vw = s.w / s.k, vh = s.h / s.k;
  s.cx = Math.max(vw / 2, Math.min(s.w - vw / 2, s.cx)); s.cy = Math.max(vh / 2, Math.min(s.h - vh / 2, s.cy));
  svg.setAttribute('viewBox', `${s.cx - vw / 2} ${s.cy - vh / 2} ${vw} ${vh}`);
  svg.style.setProperty('--ik', Math.pow(s.k, -.75).toFixed(3));
  zm.querySelector('[data-zlvl]').textContent = s.k.toFixed(1) + '×'; zm.classList.toggle('zoomed', s.k > 1.01);
  Object.assign(ZK[zm.dataset.lid], { k: s.k, cx: s.cx, cy: s.cy }); };
const zoomAt = (svg, px, py, f) => { const s = zst(svg), vw = s.w / s.k, vh = s.h / s.k, vx = s.cx - vw / 2, vy = s.cy - vh / 2;
  const m = svg.getScreenCTM(); let ux = s.cx, uy = s.cy;
  if (m && px != null) { const p = new DOMPoint(px, py).matrixTransform(m.inverse()); ux = p.x; uy = p.y; }
  const fx = (ux - vx) / vw, fy = (uy - vy) / vh; s.k *= f; const nw = s.w / Math.max(1, Math.min(10, s.k)), nh = s.h / Math.max(1, Math.min(10, s.k));
  s.cx = ux - fx * nw + nw / 2; s.cy = uy - fy * nh + nh / 2; zapply(svg); };
const zfull = (zm, on) => { zm.classList.toggle('full', on); document.body.classList.toggle('mapfull', on); ZK[zm.dataset.lid].full = on;
  const b = zm.querySelector('[data-z=full]'); b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen map'); b.title = on ? 'Exit full screen (Esc)' : 'Full screen'; };
const zrestore = () => document.querySelectorAll('.zmap').forEach(zm => { const svg = zm.querySelector('svg.cmap'); zapply(svg); if (ZK[zm.dataset.lid]?.full) zfull(zm, true); });
document.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation();
  const zm = b.closest('.zmap'), svg = zm.querySelector('svg.cmap'), z = b.dataset.z;
  if (z === 'in') zoomAt(svg, null, null, 1.6); else if (z === 'out') zoomAt(svg, null, null, 1 / 1.6);
  else if (z === 'reset') { const s = zst(svg); s.k = 1; s.cx = s.w / 2; s.cy = s.h / 2; zapply(svg); }
  else if (z === 'full') { zfull(zm, !zm.classList.contains('full')); zapply(svg); } }, true);
document.addEventListener('wheel', e => { const svg = e.target.closest?.('.zmap svg.cmap'); if (!svg) return; e.preventDefault();
  zoomAt(svg, e.clientX, e.clientY, Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? .02 : .006))); }, { passive: false });
const ZP = new Map(); let zdrag = null;
document.addEventListener('pointerdown', e => { const svg = e.target.closest?.('.zmap svg.cmap'); if (!svg || e.button > 0) return;
  ZP.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!zdrag || zdrag.svg !== svg) zdrag = { svg, moved: 0, d: 0 }; zdrag.d = 0; });
document.addEventListener('pointermove', e => { if (!zdrag || !ZP.has(e.pointerId)) return; const svg = zdrag.svg, prev = ZP.get(e.pointerId), s = zst(svg);
  ZP.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ZP.size >= 2) { const [a, b] = [...ZP.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (zdrag.d) zoomAt(svg, (a.x + b.x) / 2, (a.y + b.y) / 2, d / zdrag.d); zdrag.d = d; zdrag.moved = 99; return; }
  const dx = e.clientX - prev.x, dy = e.clientY - prev.y; zdrag.moved += Math.abs(dx) + Math.abs(dy);
  if (zdrag.moved > 4 && s.k > 1) { const m = svg.getScreenCTM(); if (!m) return; s.cx -= dx / m.a; s.cy -= dy / m.d; zapply(svg); svg.closest('.zmap').classList.add('drag'); } });
const zup = e => { if (!ZP.delete(e.pointerId)) return; if (zdrag) zdrag.d = 0; if (!ZP.size && zdrag) { zdrag.svg.closest('.zmap')?.classList.remove('drag'); const z = zdrag; setTimeout(() => { if (zdrag === z) zdrag = null; }, 0); } };
document.addEventListener('pointerup', zup); document.addEventListener('pointercancel', zup);
document.addEventListener('click', e => { if (zdrag && zdrag.moved > 6 && e.target.closest?.('.zmap svg.cmap')) { e.stopPropagation(); e.preventDefault(); zdrag = null; } }, true);
document.addEventListener('dblclick', e => { const svg = e.target.closest?.('.zmap svg.cmap'); if (svg) { e.preventDefault(); zoomAt(svg, e.clientX, e.clientY, 2); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.zmap.full').forEach(zm => { zfull(zm, false); zapply(zm.querySelector('svg.cmap')); }); });
const render = () => {
  const h = location.hash.slice(1) || 'monsters';
  const q = $('#q').value.trim();
  let html, owner;
  if (q) { html = searchView(q); owner = ''; }
  else {
    const m = h.match(/^([a-z]+)-(\d+)$/), wt = h.match(/^weapons-([a-z-]+)$/);
    if (wt) { html = V.wtree(wt[1]); owner = 'weapons'; }
    else if (m) { const [, t, id] = m; const fn = { quest: V.quest, smon: V.smon, monster: V.monster, weapon: V.weapon, armorset: V.armorset, armor: V.armorPiece, charm: V.charm, decoration: V.decoration, skill: V.skill, item: V.item, location: V.location }[t];
      html = fn ? fn(+id) : notFound(); owner = navOwner[t]; }
    else { html = V[h] && !h.startsWith('_') && !['wtree', 'armorPiece'].includes(h) ? V[h]() : notFound(); owner = h; }
  }
  $('#main').innerHTML = html; drawNav(owner);
  if (h !== lastHash && !q) { window.scrollTo(0, 0); lastHash = h; }
  bindFilters();
  if ($('#ssf')) bindSS();
  zrestore();
};
const filterRows = (inp, sel, extra) => { const el = $(inp); if (!el) return; const run = () => { const t = el.value.toLowerCase().trim();
  document.querySelectorAll(sel).forEach(r => { r.style.display = (!t || r.dataset.k.includes(t)) && (!extra || extra(r)) ? '' : 'none'; }); };
  el.oninput = run; run(); return run; };
let finOnly = false;
const bindFilters = () => {
  filterRows('#mf', '#mg [data-k]'); filterRows('#af', '#ag [data-k]'); filterRows('#cf', '#ct tr[data-k]'); filterRows('#sf', '#st tr[data-k]'); filterRows('#if', '#itbl tr[data-k]');
  if ($('#ql')) { const qrun = filterRows('#qf', '#ql .qrow', r => ((ui.qrk || 'all') === 'all' || r.dataset.rk === ui.qrk) && (!ui.qcat || r.dataset.cat === ui.qcat));
    const groups = () => document.querySelectorAll('.qgrp').forEach(g => g.style.display = [...g.querySelectorAll('.qrow')].some(r => r.style.display !== 'none') ? '' : 'none');
    groups(); $('#qf').addEventListener('input', groups); $('#qc').onchange = e => { ui.qcat = e.target.value; saveUi(); qrun(); groups(); }; }
  if ($('#greg')) { $('#greg').onchange = e => { ui.greg = e.target.value; saveUi(); render(); }; filterRows('#gf', '#gl [data-k]'); }
  if ($('#layer')) $('#layer').onchange = e => { const lid = +location.hash.split('-')[1]; (V._layer ||= {})[lid] = e.target.value; render(); };
  const wrun = filterRows('#wf', '#wt tr[data-k]', r => !finOnly || r.dataset.fin === '1');
  if ($('#wfin')) { $('#wfin').classList.toggle('on', finOnly); $('#wfin').onclick = () => { finOnly = !finOnly; $('#wfin').classList.toggle('on', finOnly); wrun(); }; }
  if ($('#dt')) { $('#dk').value = ui.dkind; $('#ds').value = ui.dslot;
    const drun = filterRows('#df', '#dt tr[data-k]', r => (ui.dkind === 'all' || r.dataset.kind === ui.dkind) && (!+ui.dslot || +r.dataset.sl === +ui.dslot));
    $('#dk').onchange = e => { ui.dkind = e.target.value; saveUi(); drun(); }; $('#ds').onchange = e => { ui.dslot = e.target.value; saveUi(); drun(); }; }
  if ($('#wsel')) {
    $('#wsel').onchange = e => { ws.cur = +e.target.value; saveWs(); render(); };
    $('#wnew').onclick = () => askName('New set', 'Set ' + (ws.sets.length + 1), n => { ws.sets.push({ n, d: {} }); ws.cur = ws.sets.length - 1; saveWs(); render(); });
    $('#wren').onclick = () => askName('Rename set', curSet().n, n => { curSet().n = n; saveWs(); render(); });
    $('#wdel').onclick = () => { ws.sets.splice(ws.cur, 1); if (!ws.sets.length) ws.sets.push({ n: 'Set 1', d: {} }); ws.cur = 0; saveWs(); render(); };
  }
};
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-go],[data-camp]'); if (!t) return;
  const d = t.dataset;
  if (d.mtab) { V._mtab = d.mtab; render(); }
  else if (d.camp != null && location.hash.startsWith('#location-')) { const lid = +location.hash.split('-')[1]; (V._camp ||= {})[lid] = +d.camp; render(); if (!t.closest('.cmap')) document.querySelector('.viewer')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (d.mkind) { ui.mkind = d.mkind; saveUi(); render(); }
  else if (d.gcat) { ui.gcat = d.gcat; saveUi(); render(); }
  else if (d.qrk) { ui.qrk = d.qrk; saveUi(); render(); }
  else if (d.mrank) { ui.mrank = d.mrank; saveUi(); render(); }
  else if (d.arank) { ui.arank = d.arank; saveUi(); render(); }
  else if (d.skind) { ui.skind = d.skind; saveUi(); render(); }
  else if (d.bm) { let l = bms(); l = l.some(b => b.h === d.bm) ? l.filter(b => b.h !== d.bm) : [{ h: d.bm, l: d.bl }, ...l]; store.set('bm', l); render(); }
  else if (d.ssadd) ssAdd();
  else if (d.ssdel != null) { SS.want.splice(+d.ssdel, 1); saveSS(); render(); }
  else if (d.ssclr) { SS.want = []; ssLast = null; saveSS(); render(); }
  else if (d.ssuse != null) { const r = ssLast.res[+d.ssuse], cs = curSet(); const st = { n: 'Search result ' + (ws.sets.length + 1), ...r.st, d: { ...r.st.d } };
    if (cs.weapon) { st.weapon = cs.weapon; Object.keys(cs.d || {}).forEach(k => k.startsWith('weapon') && (st.d[k] = cs.d[k])); }
    ws.sets.push(st); ws.cur = ws.sets.length - 1; saveWs(); location.hash = 'workshop'; }
  else if (d.pick) pickSlot(d.pick);
  else if (d.clear) { const st = curSet(); delete st[d.clear]; saveWs(); render(); }
  else if (d.dpick) { const [k, i, sz] = d.dpick.split(':'); pickDeco(k, +i, +sz); }
  else if (d.equip) { const [k, id] = d.equip.split(':'); const st = curSet(); st[k] = +id; saveWs(); location.hash = 'workshop'; }
  else if (d.equipset) { const st = curSet(); (setPieces[d.equipset] || []).forEach(a => st[a.k] = a.id); saveWs(); location.hash = 'workshop'; }
  else if (d.go && !e.target.closest('a')) location.hash = d.go;
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[data-camp]:not(button)')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } if (e.key === 'Escape') { $('#ovl').innerHTML = ''; drawer(false); }
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); } });
const drawer = open => { $('#side').classList.toggle('open', open); document.body.classList.toggle('drawer', open); };
$('#menu').onclick = () => drawer(!$('#side').classList.contains('open'));
$('#tabbar').addEventListener('click', e => { if (e.target.closest('#more')) drawer(!$('#side').classList.contains('open')); else if (e.target.closest('a')) drawer(false); });
document.addEventListener('click', e => { if ($('#side').classList.contains('open') && !e.target.closest('#side,#tabbar,#menu')) drawer(false); });
let tx0 = null; $('#side').addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; }, { passive: true });
$('#side').addEventListener('touchend', e => { if (tx0 != null && tx0 - e.changedTouches[0].clientX > 60) drawer(false); tx0 = null; }, { passive: true });
const thm = () => { const lt = document.documentElement.dataset.theme === 'light';
  $('#theme').innerHTML = (lt ? ic('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>') : ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>')) + `<span>${lt ? 'Night' : 'Parchment'}</span>`;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', lt ? '#e8dcc0' : '#120f0b'); };
$('#theme').onclick = () => { const lt = document.documentElement.dataset.theme !== 'light'; if (lt) document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme; try { localStorage.setItem('mhwdb.theme', lt ? 'light' : 'dark'); } catch (e) {} thm(); }; thm();
$('#side').addEventListener('click', e => { if (e.target.closest('a')) drawer(false); });
let qt; $('#q').addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(render, 120); });
window.addEventListener('hashchange', () => { Object.keys(ZK).forEach(k => delete ZK[k]); document.body.classList.remove('mapfull'); if ($('#q').value) $('#q').value = ''; if (!/^monster-/.test(location.hash.slice(1))) V._mtab = 'overview'; render(); });
render();
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
