// The City Life Auto guide's data pages: vehicles (with pictures drawn by the game's own renderer), weapons, fish, items.
// Every number is read from the live game's tables, so a page says what the game does today.
//   node _build/wiki.mjs --game /path/to/the/live/game [--no-pictures]
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, esc, money, page, write, gameRoot } from './lib.mjs';
import { DATA_PAGES, guidePage } from './wikipages.mjs';
import { png, lit, scale } from './png.mjs';

const GAME = gameRoot();
const U = (p) => pathToFileURL(resolve(GAME, p)).href;
const { VEHICLES } = await import(U('shared/vehicles.js'));
try { await import(U('shared/vehicles2.js')); } catch { /* an older game: one lot of vehicles */ }
const items = await import(U('shared/items.js'));
const fish = await import(U('shared/fish.js'));
const { TILE } = await import(U('shared/constants.js'));
const { ITEMS, WEAPONS, SHOPS, ITEM_CATS, itemCat } = items;
let SKATEBOARD_PRICE = 0; try { ({ SKATEBOARD_PRICE } = await import(U('shared/rules-base.js'))); } catch { /* an older game */ }

const BASE = '/guide/city-life-auto/';
const META = Object.fromEntries(DATA_PAGES.map((d) => [d.slug, d]));
// (ids: one per row, so the guide's search and other pages can link to a row)
const table = (head, rows, ids) => `<div class="table-wrap"><table>\n<tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>\n${rows.map((r, k) => `<tr${ids ? ` id="${ids[k]}"` : ''}>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}\n</table></div>`;
const INDEX = [];   // the search's entries from these pages
const note = (t, s, slug, id) => { INDEX.push({ t, s, u: `${BASE}${slug}/#${id}` }); return id; };
const metres = (px) => Math.round(px / TILE);
const out10 = (v, top) => Math.max(1, Math.round((v / top) * 10));

// where a thing is sold: id -> [[shop's name, price, how many]]
const SOLD = { item: new Map(), weapon: new Map(), ammo: new Map(), vehicle: new Map() };
for (const s of Object.values(SHOPS)) for (const b of s.buy || []) {
  if (!SOLD[b.kind]) continue;
  const name = s.title.replace(/ \(.*\)$/, '').replace(/ - .*$/, '');
  const price = b.price ?? (b.kind === 'vehicle' ? VEHICLES[b.id]?.price : undefined);
  if (!SOLD[b.kind].has(b.id)) SOLD[b.kind].set(b.id, []);
  if (!SOLD[b.kind].get(b.id).some((x) => x[0] === name)) SOLD[b.kind].get(b.id).push([name, price, b.qty || 1]);
}
const soldAt = (kind, id, each = true) => {
  const l = SOLD[kind].get(id);
  if (!l) return '-';
  return l.slice(0, 3).map(([n, p, q]) => `${esc(n)}${p !== undefined ? ` (${money(p)}${q > 1 && each ? ` for ${q}` : ''})` : ''}`).join(', ') + (l.length > 3 ? ` and ${l.length - 3} more` : '');
};

function wikiPage(slug, h1, lede, main, count, note = "These tables are written from the game's own data each time the game updates, so the numbers here are the ones the game uses.") {
  const d = META[slug];
  // the page's own list of headings (its <nav class="toc">) goes to the frame, which shows it in the tree and on a phone
  const toc = []; const nav = /<nav class="toc">[\s\S]*?<\/nav>\n?/.exec(main);
  if (nav) { for (const m of nav[0].matchAll(/<a href="#([^"]+)">([^<]+)<\/a>/g)) toc.push([m[1], m[2].replace(/&amp;/g, '&')]); main = main.replace(nav[0], ''); }
  write(BASE + slug + '/', guidePage({ slug, title: h1, desc: d.blurb.slice(0, 155), lede, toc, body: `<p class="note">${note}</p>\n${main}` }));
  console.log(`${slug}: ${count}`);
}

// ---------------------------------------------------------------- pictures of things: the game's own inventory art
// (client/itemart.js draws every item and weapon, client/fishart.js every fish, as plain pixels: no canvas needed)
const NOPIC = process.argv.includes('--no-pictures');
let itemart = null, fishart = null;
try { itemart = await import(U('client/itemart.js')); } catch { itemart = null; }
try { fishart = await import(U('client/fishart.js')); } catch { fishart = null; }
const ICON_DIR = join(ROOT, 'media/cla/wiki/icons');
function icon(kind, id, arg) {
  const file = `${kind}-${id}.png`, K = 3;
  if (!NOPIC) {
    let s = null;
    try { s = kind === 'w' ? itemart?.weaponSprite(id) : kind === 'f' ? fishart?.fishSprite(arg) : itemart?.itemSprite(id); } catch { s = null; }
    if (s && s.w && s.h && (s.px || s.col)) {
      const src = s.px || s.col, rgba = new Uint8Array(s.w * s.h * 4);
      for (let i = 0; i < s.w * s.h; i++) { const v = src[i] >>> 0; rgba[i * 4] = v & 255; rgba[i * 4 + 1] = (v >>> 8) & 255; rgba[i * 4 + 2] = (v >>> 16) & 255; rgba[i * 4 + 3] = v >>> 24; }
      mkdirSync(ICON_DIR, { recursive: true });
      writeFileSync(join(ICON_DIR, file), png(s.w * K, s.h * K, scale(rgba, s.w, s.h, K)));
      SIZES.set(file, [s.w * K, s.h * K]);
    }
  }
  if (!existsSync(join(ICON_DIR, file))) return '';
  const z = SIZES.get(file);
  return `<img class="ico" src="/media/cla/wiki/icons/${file}" alt=""${z ? ` width="${z[0]}" height="${z[1]}"` : ''} loading="lazy">`;
}
const SIZES = new Map();

// ---------------------------------------------------------------- vehicles
const PIC_DIR = join(ROOT, 'media/cla/wiki/vehicles');
let actors = null, aircraft = null;
async function loadArt() {
  actors = await import(U('client/art2/game/actors.js'));
  actors.setArtPx(2); actors.setActorBudget({ modelMB: 120 });   // the game's own art pixel: 2 world px
  if (actors.artFrom) actors.artFrom({ fleet: () => import(U('client/art2/fleet.js')), horse: () => import(U('client/art2/horse.js')) });
  await actors.loadArt?.();
  try { aircraft = await import(U('client/art2/aircraft.js')); } catch { aircraft = null; }
}
const NICE = [0, 1, 4, 6, 5, 9, 7, 2, 8, 13, 12, 3];   // paints, so neighbours in a list differ
// several sprites as one picture, each at the same ground point plus its own offset in sprite pixels (a tank's turret over
// its hull, a helicopter's blades over its mast: the game draws them as separate sprites too)
function stack(layers) {
  const L = layers.filter((l) => l.g && l.g.w && l.g.h).map((l) => ({ ...l, im: lit(l.g), x: Math.round((l.dx || 0) - l.g.ax), y: Math.round((l.dy || 0) - l.g.ay) }));
  if (!L.length) return null;
  const x0 = Math.min(...L.map((l) => l.x)), y0 = Math.min(...L.map((l) => l.y)), w = Math.max(...L.map((l) => l.x + l.g.w)) - x0, h = Math.max(...L.map((l) => l.y + l.g.h)) - y0;
  const out = new Uint8Array(w * h * 4);
  for (const l of L) for (let y = 0; y < l.g.h; y++) for (let x = 0; x < l.g.w; x++) {
    const i = (y * l.g.w + x) * 4, a = l.im[i + 3]; if (!a) continue;
    const o = ((y + l.y - y0) * w + (x + l.x - x0)) * 4;
    out[o] = l.im[i]; out[o + 1] = l.im[i + 1]; out[o + 2] = l.im[i + 2]; out[o + 3] = Math.max(out[o + 3], a);
  }
  return { im: out, w, h };
}
const HI = 3, NH = 32, ANG = HI * 2 * Math.PI / NH;   // the heading every vehicle is shown at
function pictureOf(def, k) {
  if (NOPIC) return existsSync(join(PIC_DIR, def.id + '.png'));
  let P = null;
  try {
    if (def.id === 'horse') P = stack([{ g: actors.animalSprite('horse:s1', 'idle', 1, 0) }]);   // (a horse is an animal with a saddle, not a model from the fleet)
    else if (def.kind === 'air' && aircraft?.TYPES?.[def.id]) {
      const T = aircraft.TYPES[def.id], ap = 2, layers = [{ g: aircraft.bodySprite(def.id, HI, NH, 2, ap) }];
      // (a helicopter's blades, where the game draws them: over the mast, a little ahead of the body's middle and 50 px up)
      if (!T.plane) layers.push({ g: aircraft.rotorSprite(def.rotor || 76, false, T.tip, 5, NH, ap), dx: Math.cos(ANG) * def.L * 0.06 / ap, dy: (Math.sin(ANG) * def.L * 0.06 - 50) / ap });
      P = stack(layers);
    } else {
      const d = { m: def.i, vr: 0, p: NICE[k % NICE.length] }, layers = [{ g: actors.vehicleSprite(d, {}, HI, NH) }];
      if (def.id === 'tank') layers.push({ g: actors.vehicleSprite({ ...d, tt: 1 }, {}, HI, NH), dy: -24 / 2 });   // (the turret: its own sprite, on the hull's deck)
      P = stack(layers);
    }
  } catch (e) { console.log('  no picture of', def.id, String(e.message || e).slice(0, 80)); }
  if (!P) return false;
  const S = 3;
  writeFileSync(join(PIC_DIR, def.id + '.png'), png(P.w * S, P.h * S, scale(P.im, P.w, P.h, S)));
  return [P.w * S, P.h * S];
}

async function vehicles() {
  if (!NOPIC) { mkdirSync(PIC_DIR, { recursive: true }); await loadArt(); }
  const all = Object.values(VEHICLES).filter((d) => d.name && !d.hidden);
  const groups = [
    ['Cars and trucks you can buy', (d) => d.kind === 'car' && d.price],
    ['Motorcycles', (d) => d.kind === 'bike' && !d.pedal && d.id !== 'horse' && d.price],
    ['Bicycles, boards and other small rides', (d) => d.kind === 'bike' && (d.pedal || d.id === 'horse') && d.price],
    ['Boats', (d) => d.kind === 'boat' && d.price],
    ['Aircraft', (d) => d.kind === 'air'],
    ['Work, service and emergency vehicles', (d) => d.kind !== 'air' && !d.price],
  ];
  let n = 0, k = 0; const parts = [], toc = [];
  for (const [name, pick] of groups) {
    const list = all.filter(pick).sort((a, b) => (a.price || 1e9) - (b.price || 1e9) || a.name.localeCompare(b.name));
    if (!list.length) continue;
    const topV = Math.max(...list.map((d) => d.max)), topA = Math.max(...list.map((d) => d.accel));
    const id = name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');
    toc.push(`<a href="#${id}">${esc(name)}</a>`);
    const cards = list.map((d) => {
      const pic = pictureOf(d, k++); n++;
      const img = pic ? `<img class="veh" src="/media/cla/wiki/vehicles/${d.id}.png" alt="${esc(d.name)} in City Life Auto"${Array.isArray(pic) ? ` width="${pic[0]}" height="${pic[1]}"` : ''} loading="lazy">` : '';
      const stats = [`Speed ${out10(d.max, topV)}/10`, `Acceleration ${out10(d.accel, topA)}/10`, `Toughness ${d.hp}`, `${d.seats} seat${d.seats === 1 ? '' : 's'}`].join(' · ');
      return `<div class="card veh-card" id="${note(d.name, 'Vehicles', 'vehicles', 'v-' + d.id)}">${img}<strong>${esc(d.name)}</strong><span class="price">${d.price ? money(d.price) : d.id === 'skateboard' && SKATEBOARD_PRICE ? `${money(SKATEBOARD_PRICE)} at a skate, surf or sports shop` : ITEMS[d.id] && soldAt('item', d.id) !== '-' ? `Carried as an item: ${soldAt('item', d.id)}` : 'Not for sale'}</span><span>${stats}</span>${d.blurb ? `<em>${esc(d.blurb[0].toUpperCase() + d.blurb.slice(1))}.</em>` : ''}</div>`;
    }).join('\n');
    parts.push(`<h2 id="${id}">${esc(name)}</h2>\n<p class="note">${list.length} here. Speed and acceleration are out of 10 against the best in this group; toughness is how much damage it takes.</p>\n<div class="cards veh-cards">\n${cards}\n</div>`);
  }
  const dealers = [...new Set(Object.values(SHOPS).filter((s) => (s.buy || []).some((b) => b.kind === 'vehicle')).map((s) => s.title.replace(/ - .*$/, '')))];
  wikiPage('vehicles', 'Vehicles', `City Life Auto has ${n} vehicles, from a pedal bike to a gunship. This page lists every one, drawn by the game itself, with its price and how it drives.`,
    `<nav class="toc"><strong>On this page:</strong> ${toc.join(' · ')}</nav>
<p>Vehicles are bought at ${dealers.map(esc).join(', ').replace(/, ([^,]*)$/, ' and $1')}. A vehicle you own is kept in your garage and can be insured. Anything else on the street can be taken, at the risk of someone seeing you do it. How buying, garages and insurance work is on the <a href="${BASE}property/">homes, vehicles and property</a> page.</p>
${parts.join('\n')}`, `${n} vehicles`);
}

// ---------------------------------------------------------------- weapons
function weapons() {
  const all = Object.values(WEAPONS).filter((w) => w.name && w.type !== 'boomtest');
  const groups = [
    ['Fists and melee', (w) => w.type === 'melee'],
    ['Guns and bows', (w) => w.type === 'gun' || w.type === 'bow'],
    ['Explosives and heavy weapons', (w) => ['rocket', 'grenade', 'flame', 'deploy'].includes(w.type)],
    ['Less-lethal, sprays and tools', (w) => ['taser', 'spray', 'tool'].includes(w.type)],
  ];
  const parts = []; let n = 0;
  for (const [name, pick] of groups) {
    const list = all.filter(pick); if (!list.length) continue; n += list.length;
    const rows = list.map((w) => [
      `${icon('w', w.id)}<strong>${esc(w.name)}</strong>${w.illegal ? '<br><span class="tagx">Illegal to carry</span>' : ''}${w.nonLethal ? '<br><span class="tagx">Non-lethal</span>' : ''}`,
      w.dmg ? `${w.dmg}${w.pellets ? ` x ${w.pellets}` : ''}` : '-',
      w.range ? `${metres(w.range)} m` : '-',
      w.cd ? (1 / w.cd).toFixed(1) : '-',
      w.mag ?? '-',
      soldAt('weapon', w.id),
    ]);
    parts.push(`<h2>${esc(name)}</h2>\n${table(['Weapon', 'Damage', 'Reach', 'Uses a second', 'Magazine', 'Sold at'], rows, list.map((w) => note(w.name, 'Weapons', 'weapons', 'w-' + w.id)))}`);
  }
  wikiPage('weapons', 'Weapons', `The ${n} weapons in City Life Auto, from bare fists to a bazooka, with the numbers the game uses for each.`,
    `<p>Damage is out of an ordinary person's 100 health; a shotgun's is per pellet. Reach is in metres - a metre is one tile of the map. If you are arrested, illegal weapons are taken for good and legal ones are sent to your stash. How the police respond to what you do with them is on <a href="${BASE}the-law/">the law</a> page.</p>
${parts.join('\n')}`, `${n} weapons`);
}

// ---------------------------------------------------------------- fish
function fishPage() {
  const { FISH, RARITY, WATER_NAME, BAITS, RODS, fishValue } = fish;
  const WHEN = { any: 'Any time', day: 'By day', dusk: 'Dawn and dusk', night: 'At night' };
  const water = (w) => (WATER_NAME[w] || w).replace(/^(a|the) /, '');
  const baitFor = (f) => Object.entries(BAITS).filter(([, b]) => [...b.eats].some((c) => f.eats.includes(c))).sort((a, b) => b[1].x - a[1].x).slice(0, 2).map(([id]) => ITEMS[id]?.name || id);
  const list = [...FISH].sort((a, b) => a.rare - b.rare || a.name.localeCompare(b.name));
  const parts = [];
  for (let r = 1; r < RARITY.length; r++) {
    const of = list.filter((f) => f.rare === r); if (!of.length) continue;
    parts.push(`<h2 id="${RARITY[r].toLowerCase()}">${RARITY[r]} fish</h2>\n` + table(['Fish', 'Where', 'When', 'Bait', 'Weight', 'Sells for'], of.map((f) => [
      `${icon('f', f.id, f)}<strong>${esc(f.name)}</strong>`, esc(f.waters.map(water).join(', ')), WHEN[f.when] || esc(f.when), esc(baitFor(f).join(', ') || '-'),
      `${f.lb[0]}-${f.lb[1]} lb`, `${money(fishValue(f, f.lb[0]))}-${money(fishValue(f, f.lb[1]))}`,
    ]), of.map((f) => note(f.name, 'Fish', 'fish', 'f-' + f.id))));
  }
  const rods = table(['Rod', 'Made for fish up to', 'Best in', 'Sold at'], Object.entries(RODS).map(([id, r]) => [`${icon('i', id) || icon('w', id)}<strong>${esc(r.name)}</strong>`, `${r.lb} lb`, esc((r.best || []).map(water).join(', ') || 'anywhere'), soldAt('weapon', id) !== '-' ? soldAt('weapon', id) : soldAt('item', id)]));
  const baits = table(['Bait', 'Sold at'], Object.keys(BAITS).map((id) => [`${icon('i', id)}<strong>${esc(ITEMS[id]?.name || id)}</strong>`, soldAt('item', id)]));
  wikiPage('fish', 'Fish, bait and rods', `There are ${FISH.length} kinds of fish in City Life Auto's ponds, rivers, reefs and open sea. This is where each one lives, when it bites, what it takes and what it is worth.`,
    `<nav class="toc"><strong>On this page:</strong> ${RARITY.slice(1).map((r) => `<a href="#${r.toLowerCase()}">${r}</a>`).join(' · ')} · <a href="#rods">Rods</a> · <a href="#bait">Bait</a></nav>
<p>A fish sells by its weight: the heavier the catch, the nearer the top of its range. Each kind takes certain baits, and each fish hooked uses one. A rod is made for fish up to a weight - hook one half as heavy again and the line snaps. How to cast, hook and land a fish is under fishing on the <a href="${BASE}activities/">activities</a> page.</p>
${parts.join('\n')}
<h2 id="rods">Rods</h2>
${rods}
<h2 id="bait">Bait</h2>
${baits}`, `${FISH.length} fish`);
}

// ---------------------------------------------------------------- items
function itemsPage() {
  const does = (it) => [it.heal ? `Heals ${it.heal}` : '', it.stopBleed ? 'Stops bleeding' : '', it.stamina ? 'Restores stamina' : '', it.illegal ? 'Illegal to carry' : '', it.protected ? 'Protected species' : '', it.legendary ? 'Legendary' : ''].filter(Boolean).join(', ') || '-';
  const parts = [], toc = []; let n = 0;
  for (const c of ITEM_CATS) {
    const of = Object.entries(ITEMS).filter(([id, it]) => it.name && itemCat(id) === c.id).sort((a, b) => a[1].name.localeCompare(b[1].name));
    if (!of.length) continue; n += of.length;
    toc.push(`<a href="#${c.id}">${esc(c.name)}</a>`);
    parts.push(`<h2 id="${c.id}">${esc(c.name)}</h2>\n` + table(['Item', 'What it does', 'Sells for', 'Sold at'], of.map(([id, it]) => [`${icon('i', id)}<strong>${esc(it.name)}</strong>`, does(it), it.sell ? money(it.sell) : '-', soldAt('item', id)]), of.map(([id, it]) => note(it.name, c.name, 'item-list', 'i-' + id))));
  }
  const shops = Object.values(SHOPS).filter((s) => (s.buy || []).length).map((s) => [`<strong>${esc(s.title)}</strong>`, esc([...new Set(s.buy.map((b) => (b.kind === 'vehicle' ? VEHICLES[b.id]?.name : b.kind === 'weapon' ? WEAPONS[b.id]?.name : b.kind === 'ammo' ? `${WEAPONS[b.id]?.name || b.id} ammunition` : ITEMS[b.id]?.name)).filter(Boolean))].slice(0, 8).join(', ')) + (s.buy.length > 8 ? ` and more` : '')]);
  wikiPage('item-list', 'Items and shops', `The ${n} things a character can carry in City Life Auto, by kind: what each does, what it sells for and which shops stock it.`,
    `<nav class="toc"><strong>On this page:</strong> ${toc.join(' · ')} · <a href="#shops">Shops</a></nav>
<p>"Sells for" is what a shop that takes the item pays you. Healing is out of a person's 100 health. What the main kinds of item are for is on the <a href="${BASE}items/">items and gear</a> page of the guide.</p>
${parts.join('\n')}
<h2 id="shops">Shops and what they stock</h2>
${table(['Shop', 'Stocks'], shops)}`, `${n} items, ${shops.length} shops`);
}

// ---------------------------------------------------------------- the world in pictures
// (the pictures: the game's tools/area-shot.mjs over the live world - how to remake them is in _build/README.md)
function worldPage() {
  // the game's own view, with its people, traffic and wildlife: stills from scenes filmed with the game's tools/capture.mjs
  // (how to make more is in _build/README.md). Only the map is drawn from higher up.
  const PICS = [
    ['world/world-map', "The whole world on the game's own map", 'The whole world, as the map in the game draws it.', 1600, 980],
    ['play/midtown-avenue', 'A taxi on a Midtown avenue between rooftops and a corner shop', 'A Midtown avenue at midday.'],
    ['play/midtown-crossing', 'A boulevard in Midtown with its shops and planted median', 'A Midtown boulevard and its shops.'],
    ['play/golden-hour-corner', 'A city street corner at golden hour', 'A corner in the city at golden hour.'],
    ['play/neon-strip-start-line', 'Racers lined up on the Neon Strip at night in the rain', 'A wet night on the Neon Strip: a street race lines up.'],
    ['play/night-market', 'The Lantern Lane Night Market on the Neon Strip', 'Lantern Lane Night Market, on the Neon Strip.'],
    ['play/piazza-vecchia', 'A crowd dancing round the fountain on Piazza Vecchia', 'Dancing on Piazza Vecchia, in Old Town.'],
    ['play/harbor-marina', 'A seaplane moored at the Harbor marina', 'The Harbor marina at noon.'],
    ['play/sunset-beach-pier', 'Sunset Beach Pier at dusk', 'Sunset Beach Pier at dusk.'],
    ['play/bay-speedboat', 'A speedboat and its wake on the bay', 'Out on the bay, off Sunset Beach.'],
    ['play/valley-horseback', 'A rider on horseback beside a crop field at golden hour', 'On horseback in Willow Valley.'],
    ['play/redwood-creek-falls', "Redwood Creek Falls among giant redwoods, a trapper's cabin beside it", 'Redwood Creek Falls, in Highland Woods.'],
    ['play/summit-tarn', 'Summit Tarn in its ring of rock at dawn, wildflowers on the shore', 'Summit Tarn at dawn, high in the Granite Peaks.'],
    ['play/macaw-cove', 'A waterfall into a turquoise lagoon at Macaw Cove', 'Macaw Cove and its falls.'],
  ].filter((p) => existsSync(join(ROOT, 'media/cla', p[0] + '.jpg')));
  const figs = PICS.map(([f, alt, cap, w = 1280, h = 720], k) => `<figure><img class="shot" src="/media/cla/${f}.jpg" alt="${esc(alt)}, in City Life Auto" width="${w}" height="${h}"${k ? ' loading="lazy"' : ''}><figcaption>${esc(cap)}</figcaption></figure>`).join('\n');
  wikiPage('world', 'The world in pictures', `City Life Auto is one city and the country round it: beach towns, a farm valley, a desert, redwood forests, mountains and islands. Here is the whole of it on the map, and ${PICS.length - 1} places in it as the game shows them.`,
    `<p>Every place here can be reached in the game by road, rail, boat or on foot. How to get about is on the <a href="${BASE}getting-around/">getting around</a> page, and what each kind of place is for is on the <a href="${BASE}places/">places</a> page.</p>\n${figs}`,
    `${PICS.length} pictures`, "These pictures are the game's own view, taken in the live build.");
}

worldPage();
await vehicles();
weapons();
fishPage();
itemsPage();
writeFileSync(join(ROOT, 'guide/city-life-auto/index-data.json'), JSON.stringify(INDEX));
console.log(`the search's index: ${INDEX.length} rows`);

// every topic and every row, A to Z
{
  const guide = JSON.parse(readFileSync(join(ROOT, 'guide/city-life-auto/index-guide.json'), 'utf8'));
  const all = guide.filter((e) => e.s !== 'Guide page').concat(INDEX).filter((e) => /[a-z0-9]/i.test(e.t[0])).sort((x, y) => x.t.localeCompare(y.t, 'en', { sensitivity: 'base' }));
  const by = new Map();
  for (const e of all) { const c = /[a-z]/i.test(e.t[0]) ? e.t[0].toUpperCase() : '0-9'; if (!by.has(c)) by.set(c, []); by.get(c).push(e); }
  const letters = [...by.keys()];
  write(BASE + 'a-z/', guidePage({ slug: 'a-z', title: 'All topics, A to Z', desc: 'Every topic in the City Life Auto guide and every vehicle, weapon, fish and item in its tables, in one alphabetical list.',
    lede: `Every topic in the guide and every row in its tables: ${all.length} entries. The search box finds the same things by name.`,
    body: `<nav class="az-letters" aria-label="Letters">${letters.map((c) => `<a href="#az-${c.toLowerCase()}">${c}</a>`).join('')}</nav>
${letters.map((c) => `<h2 id="az-${c.toLowerCase()}">${c}</h2>\n<ul class="az">\n${by.get(c).map((e) => `<li><a href="${e.u}">${esc(e.t)}</a> <small>${esc(e.s)}</small></li>`).join('\n')}\n</ul>`).join('\n')}` }));
  console.log(`a-z: ${all.length} entries under ${letters.length} letters`);
}
