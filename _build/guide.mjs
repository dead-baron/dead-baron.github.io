// The City Life Auto guide on deadbaron.com, written from the game's own in-game Guide (shared/guide.js): every number in
// it comes from the game's data, so the web guide says what the live game does. One page per Guide section, the guide's
// home, Getting started and Controls; the data pages are _build/wiki.mjs. All of them share one frame (wikipages.mjs).
//   node _build/guide.mjs --game /path/to/the/live/game     (a checkout of the game's main branch: what players have)
//   ... --world /a/folder/with/the/kept/world              (after a world update: see WORLD below)
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, esc, page, write, gameRoot } from './lib.mjs';
import { DATA_PAGES, SECTIONS, BASE, NAME, TREE, guidePage } from './wikipages.mjs';

const GAME = gameRoot();
const U = (p) => pathToFileURL(resolve(GAME, p)).href;
const { guideSections } = await import(U('shared/guide.js'));
try { await import(U('shared/vehicles2.js')); } catch { /* an older game: one lot of vehicles */ }   // (the second lot adds itself: without it the Guide names those cars by their ids)
const { KB, PAD, TOUCH } = await import(U('shared/controls.js'));

const keyOf = (a) => KB[a] || a.toUpperCase();
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
// a control in the text: the keyboard's key, with the gamepad's button and the touch button's name beside it for the
// guide's "Controls shown for" switch (site.js)
const body = (s) => esc(s).replace(/\[\[(\w+)\]\]/g, (_, a) => `<kbd data-kb="${esc(keyOf(a))}" data-pad="${esc(one(PAD[a]) || keyOf(a))}" data-touch="${esc(one(TOUCH[a]) || keyOf(a))}">${esc(keyOf(a))}</kbd>`);

// A long entry: the Guide writes each as one paragraph - right for the phone in the game, a wall of text on a web page.
// Entries over LONG characters are cut into paragraphs at their own sentence ends, about PARA characters each; a mode's
// name in capitals with a colon after it (Quick Play's "SURVIVAL: ...") starts its own. Not a word is changed.
const LONG = 1400, PARA = 480;
function paras(text) {
  const s = String(text);
  if (s.length <= LONG) return [s];
  const sent = [];
  for (const t of s.split(/(?<=[.!?]) (?=["'[]?[A-Z0-9[])/)) { if (sent.length && /\b(Sgt|Mr|Mrs|Dr|St|vs|No)\.$/.test(sent[sent.length - 1])) sent[sent.length - 1] += ' ' + t; else sent.push(t); }
  const out = []; let cur = '';
  for (const t of sent) { if (cur && (cur.length >= PARA || (/^[A-Z][A-Z' ]{3,}:/.test(t) && cur.length >= 160))) { out.push(cur); cur = t; } else cur = cur ? cur + ' ' + t : t; }
  if (cur) { if (out.length && cur.length < 160) out[out.length - 1] += ' ' + cur; else out.push(cur); }
  return out;
}

// a picture at the head of each section: [file under /media/cla/, what it shows]
const PICS = {
  around: ['play/midtown-avenue.jpg', 'A taxi on a Midtown avenue, in City Life Auto', 1280, 720],
  activities: ['play/piazza-vecchia.jpg', 'A crowd dancing round the fountain on Piazza Vecchia, in City Life Auto', 1280, 720],
  places: ['play/neon-strip-start-line.jpg', 'The Neon Strip on a wet night, in City Life Auto', 1280, 720],
  earn: ['play/midtown-crossing.jpg', 'A Midtown boulevard and its shops, in City Life Auto', 1280, 720],
  property: ['play/valley-horseback.jpg', 'A rider on horseback in Willow Valley, in City Life Auto', 1280, 720],
};
// a picture under a topic's own heading: its id in the Guide -> [file under /media/cla/guide/, what it shows]
const TOPIC_PICS = {
  skate: ['skate.jpg', 'A skate spot under a highway'],
  boats: ['fishboat.jpg', 'A marina with a trawler and a row of small boats'],
  forklift: ['forklift.jpg', 'A forklift and its pallets in the yard of a fish market'],
  towerjob: ['towerjob.jpg', 'The top floor of the tower, guards on their rounds and a case behind beams'],
  houses: ['house.jpg', 'A mansion after dark, its owner up and about'],
  farm: ['farm.jpg', 'A farmhouse and its rows of lavender'],
  cinema: ['cinema.jpg', 'The Grand Theater at night, its rows of red seats'],
  bathhouse: ['bathhouse.jpg', 'The Moonlight Spa on a wet night on the Neon Strip'],
  fishing: ['pier.jpg', 'Anglers at the end of a pier at dusk'],
  games: ['hoops.jpg', 'A pickup game on a basketball court'],
  cards: ['cards.jpg', 'A card table in a bar at night'],
  pool: ['pool.jpg', 'A game of pool in a bar at night'],
  chess: ['chess.jpg', 'A game of chess in the park'],
  arcade: ['arcade.jpg', 'The floor of an arcade, cabinets round the walls'],
  carsoccer: ['soccer.jpg', 'The gate of a car soccer arena'],
  caves: ['cave.jpg', 'Just inside the mouth of a mine, a glowing cavern beyond'],
  sewers: ['sewers.jpg', 'At the foot of a ladder in the sewers'],
};
const topicPic = (id) => { const p = TOPIC_PICS[id]; if (!p || !existsSync(join(ROOT, 'media/cla/guide', p[0]))) return ''; return `<p><img class="shot" src="/media/cla/guide/${p[0]}" alt="${esc(p[1])}, in City Life Auto" width="960" height="540" loading="lazy"></p>\n`; };
const picOf = (id) => { const p = PICS[id]; if (!p || !existsSync(join(ROOT, 'media/cla', p[0]))) return ''; return `<p><img class="shot" src="/media/cla/${p[0]}" alt="${esc(p[1])}" width="${p[2]}" height="${p[3]}" loading="lazy"></p>\n`; };

// WORLD: what the Guide reads from the built world, kept small in _build/world.json so the guide can be written without
// the world itself - the modes quick play's arenas are laid for (map.matchSites), the title homes that stand in it
// (map.titleHomes) and the sewers' plan (map.sewers). Without them the Guide writes for a world with no arenas, no title
// homes and a few streets of sewer, which is not the live one.
//   --world <dir>: read them again from the server's kept copy of World v3 in that folder (the game's
//   server/worldkeep.js; the copy must be this very build's, found by its key). Do it when the world has changed:
//   world.json remembers the game's world stamp (version.json `world3`), and a different one is said out loud.
// The Places section is written without the world: with one, the Guide counts each kind of place from the map's whole list.
const WF = join(ROOT, '_build/world.json'), wi = process.argv.indexOf('--world');
const stamp = (() => { try { return JSON.parse(readFileSync(join(GAME, 'version.json'), 'utf8')).world3 || ''; } catch { return ''; } })();
if (wi > 0) {
  const wk = await import(U('server/worldkeep.js')), v8 = await import('node:v8');
  const f = wk.fileOf(resolve(process.argv[wi + 1]), await wk.keepKey(GAME, Number(process.env.CLA_SEED || 1337)));
  if (!existsSync(f)) { console.log(`--world: no kept World v3 of this build there (${f})`); process.exit(1); }
  const m = v8.deserialize(readFileSync(f)).map;   // (read only: the game's own load() removes a file it cannot read)
  const route = (r) => ({ name: r.name, net: r.net, ...(r.door ? { door: { name: r.door.name } } : {}), ...(r.out ? { out: true } : {}), ...(r.grate ? { grate: true } : {}), ...(r.cave ? { cave: { name: r.cave.name } } : {}), manholes: (r.manholes || []).map((c) => (c.g ? { g: 1 } : {})) });
  writeFileSync(WF, JSON.stringify({ world3: stamp, matchSites: (m.matchSites || []).map((q) => ({ name: q.name, ...(q.modes ? { modes: q.modes } : {}) })), titleHomes: (m.titleHomes || []).map((q) => ({ k: q.k, tier: q.tier })), sewers: { routes: ((m.sewers && m.sewers.routes) || []).map(route) } }) + '\n');
}
const WORLD = existsSync(WF) ? JSON.parse(readFileSync(WF, 'utf8')) : null;
if (!WORLD) console.log('no _build/world.json: the guide is written for a world with no arenas and no title homes (--world)');
else if (WORLD.world3 !== stamp) console.log(`!! the game's world is ${stamp}, _build/world.json was read from ${WORLD.world3}: read it again with --world`);
const PLAIN = guideSections(), LIVE = WORLD ? guideSections(WORLD).map((s) => (s.id === 'places' ? PLAIN.find((q) => q.id === 'places') : s)) : PLAIN;
// (the Guide's few lines for the people running the game - the debug menu, the server's saved views - stay in the game)
const S = LIVE.map((s) => ({ ...s, entries: s.entries.filter((e) => !/debug menu|for the owner and admins/i.test(String(e.b))) }));
let words = 0;
const order = S.filter((s) => SECTIONS[s.id]);
for (const s of order) {
  const [slug, title, intro] = SECTIONS[s.id];
  write(BASE + slug + '/', guidePage({ slug, title, desc: `${s.blurb} ${intro}`.slice(0, 155).replace(/\s+\S*$/, '') + '.', lede: esc(intro),
    toc: s.entries.map((e) => [e.id, e.t]),
    body: `${picOf(s.id)}<p class="note">Buttons in the text follow the switch in the guide's menu: keyboard, gamepad or touch. All three side by side are on the <a href="${BASE}controls/">Controls</a> page.</p>
${s.entries.map((e) => { words += String(e.b).split(/\s+/).length; return `<h2 id="${e.id}">${esc(e.t)}</h2>\n${topicPic(e.id)}${paras(e.b).map((t) => `<p>${body(t)}</p>`).join('\n')}`; }).join('\n')}` }));
}
// what the search looks through: every topic, by its name and its section
const pagesOf = TREE.flatMap(([g, l]) => l.filter(([slug]) => slug).map(([slug, n]) => ({ t: n, s: 'Guide page', u: `${BASE}${slug}/` })));
writeFileSync(join(ROOT, 'guide/city-life-auto/index-guide.json'), JSON.stringify(pagesOf.concat(order.flatMap((s) => s.entries.map((e) => ({ t: e.t, s: s.title, u: `${BASE}${SECTIONS[s.id][0]}/#${e.id}` }))))));

// the controls: a page of the guide, and the same table on the game's page
const ROWS = [['Move / run', 'move'], ['Sprint', 'sprint'], ['Dive out of the way', 'dive'], ['Interact, talk, pick up', 'action'], ['Get in or out of a vehicle', 'vehicle'], ['Gas', 'gas'], ['Brake / reverse', 'brake'], ['Horn', 'horn'], ['Aim', 'aim'], ['Fire / attack', 'fire'], ['Reload', 'reload'], ['Next weapon', 'nextw'], ['Throw', 'throw'], ['Use an item', 'use'], ['Inventory', 'bag'], ['Phone', 'phone'], ['Map', 'map'], ['Flashlight', 'light'], ['Chat', 'chat'], ['Emotes', 'emote'], ['Menu', 'hub']];
const cell = (v) => esc(Array.isArray(v) ? v[0] : v || '-');
const table = `<div class="table-wrap"><table>
  <tr><th>Action</th><th>Keyboard and mouse</th><th>Gamepad</th><th>Phone (touch)</th></tr>
${ROWS.map(([n, a]) => `  <tr><td>${n}</td><td><kbd>${cell(KB[a])}</kbd></td><td>${cell(PAD[a])}</td><td>${cell(TOUCH[a])}</td></tr>`).join('\n')}
</table></div>`;
write(BASE + 'controls/', guidePage({ slug: 'controls', title: 'Controls', desc: 'Every control in City Life Auto for keyboard and mouse, a gamepad and a phone or tablet touch screen.',
  lede: 'City Life Auto works with a keyboard and mouse, an Xbox-style gamepad, or a touch screen, and you can switch between them at any time. On every device the game shows the right button in its prompts.',
  body: `${table}\n<p class="note">On a phone the game plays in landscape. The touch buttons shown depend on what you are doing: on foot, driving, flying or fishing.</p>` }));
const gp = join(ROOT, '_build/pages/games--city-life-auto.html');
if (existsSync(gp)) {
  const g = readFileSync(gp, 'utf8'), a = g.indexOf('<!-- CONTROLS -->'), b = g.indexOf('<!-- /CONTROLS -->');
  if (a >= 0 && b > a) writeFileSync(gp, g.slice(0, a + 17) + '\n' + table + '\n' + g.slice(b));
}

// getting started
write(BASE + 'getting-started/', guidePage({ slug: 'getting-started', title: 'Getting started', desc: 'Your first ten minutes in City Life Auto: arriving by train, the one question you are asked, your first car and what your phone is for.',
  lede: 'There is no download and no account form: open the game and you are in. This is what the first ten minutes look like, and where to go from there.',
  toc: [['arriving', 'Arriving'], ['phone', 'Your phone'], ['roads', 'Three roads, one character'], ['next', 'Where to go next']],
  body: `<p><img class="shot" src="/media/cla/play/midtown-avenue.jpg" alt="A taxi on a Midtown avenue, in City Life Auto" width="1280" height="720"></p>
<h2 id="arriving">Arriving</h2>
<p>A new character arrives by train at the station you choose and is asked one question: what brings you to town? Your answer sets your first goal - at most three short steps - and how you earn your first car: bought cheap at the station's used lot, or taken from the alley behind it. Every hint fades on its own and can be skipped. After that the city is yours.</p>
<h2 id="phone">Your phone</h2>
<p>Your character's phone is where the game keeps its help. The <strong>What's next</strong> app always has three ideas for what to do. The <strong>Jobs</strong> app lists work with its pay. The <strong>Places</strong> app finds the nearest one of each kind of place, and the map shows them all. The <strong>Guide</strong> app holds everything on these pages, so you never have to leave the game to look something up.</p>
<h2 id="roads">Three roads, one character</h2>
<p>Every character can climb three careers, each with eight ranks, and keep the ranks of all three:</p>
<ul>
<li><strong>Crime</strong>, from Corner Kid to Kingpin: steal and sell cargo, hold up stores, take heist contracts with a crew.</li>
<li><strong>Police</strong>, from Recruit to Chief: with a clean record you can join the force, answer calls and chase wanted players.</li>
<li><strong>Business</strong>, from Vendor to Tycoon: work honest jobs, then buy property and businesses.</li>
</ul>
<p>None of them locks the others out. Daily and weekly goals give each session a direction without telling you how to play.</p>
<h2 id="next">Where to go next</h2>
<ul>
<li><a href="${BASE}controls/">Controls</a> for your device.</li>
<li><a href="${BASE}getting-around/">Getting around</a>: on foot, by car, and the free buses, trains and ferries.</li>
<li><a href="${BASE}ways-to-earn/">Ways to earn</a>: every job and what it pays.</li>
<li><a href="${BASE}the-law/">Crime and the police</a>: how wanted stars work before you earn any.</li>
</ul>` }));

// the guide's home
const card = (slug, name, blurb, more) => `<li><a class="card" href="${BASE}${slug}/"><strong>${esc(name)}</strong><span>${esc(blurb)}</span>${more ? `<em>${more}</em>` : ''}</a></li>`;
write(BASE, guidePage({ slug: '', title: 'City Life Auto guide and wiki: how to play, earn and stay out of trouble', h1: 'City Life Auto guide',
  desc: 'The complete City Life Auto guide and wiki: getting started, controls, jobs and money, crime and the police, places, activities, vehicles, weapons, fish and items.',
  lede: 'Everything the game knows about itself. How to play, and every vehicle, weapon, fish and item with its numbers, taken straight from the game\'s own data each time it updates.',
  body: `<h2>Start here</h2>
<ul class="cards">
${card('getting-started', 'Getting started', 'Your first ten minutes: the train, the one question, your first car.')}
${card('controls', 'Controls', 'Keyboard and mouse, gamepad and touch, side by side.')}
</ul>
<h2>How to play</h2>
<ul class="cards">
${order.filter((s) => s.id !== 'places').map((s) => card(SECTIONS[s.id][0], NAME[SECTIONS[s.id][0]] || s.title, s.blurb, `${s.entries.length} topics`)).join('\n')}
</ul>
<h2>The world</h2>
<p><a href="${BASE}world/"><img class="shot" src="/media/cla/world/world-map.jpg" alt="The map of City Life Auto's world: the city, its coast, the valley, the desert and the islands" loading="lazy"></a></p>
<ul class="cards">
${order.filter((s) => s.id === 'places').map((s) => card(SECTIONS[s.id][0], NAME[SECTIONS[s.id][0]] || s.title, s.blurb, `${s.entries.length} topics`)).join('\n')}
${DATA_PAGES.filter((d) => d.slug === 'world').map((d) => card(d.slug, d.title, d.blurb)).join('\n')}
</ul>
<h2>Reference</h2>
<p>Full tables with pictures, prices and numbers.</p>
<ul class="cards">
${DATA_PAGES.filter((d) => d.slug !== 'world').map((d) => card(d.slug, d.title, d.blurb)).join('\n')}
${card('a-z', 'All topics, A to Z', 'Every topic, vehicle, weapon, fish and item in the guide, in one list.')}
</ul>
<p>More help: <a href="/games/city-life-auto/">about the game</a> and its <a href="/games/city-life-auto/#faq">frequently asked questions</a>.</p>` }));

// every guide on the site
write('/guide/', page({ title: 'Game guides - Dead Baron', desc: 'How-to-play guides for Dead Baron\'s games: the City Life Auto guide and wiki, and Neon Asteroids.', path: '/guide/', current: BASE,
  main: `<h1>Game guides</h1>
<p class="lede">How to play each game, written from the games themselves.</p>
<ul class="cards">
<li><a class="card" href="${BASE}"><strong>City Life Auto</strong><span>The guide and wiki: getting started, jobs and money, crime and the police, vehicles, weapons, fish and items.</span><em>${order.length + DATA_PAGES.length + 3} pages</em></a></li>
<li><a class="card" href="/guide/neon-asteroids/"><strong>Neon Asteroids</strong><span>Controls, scoring, rounds and online duels.</span><em>1 page</em></a></li>
</ul>` }));
if (WORLD) console.log(`the world (${WORLD.world3}): ${WORLD.matchSites.length} arenas, ${WORLD.titleHomes.length} title homes, ${WORLD.sewers.routes.length} sewer routes`);
console.log(`the City Life Auto guide: ${order.length} section pages, ${order.reduce((n, s) => n + s.entries.length, 0)} topics, ~${words} words of the Guide's own; the controls table: ${ROWS.length} rows`);
