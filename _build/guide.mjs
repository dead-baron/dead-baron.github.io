// The City Life Auto guide on deadbaron.com, written from the game's own in-game Guide (shared/guide.js): every number in
// it comes from the game's data, so the web guide says what the live game does. One page per Guide section, the hub for
// them and for the data pages (_build/wiki.mjs), and the controls table on the game's page.
//   node _build/guide.mjs --game /path/to/the/live/game     (a checkout of the game's main branch: what players have)
// (Ported 2026-12-26 from the game repo's tools/site-guide.mjs, so that everything that writes the site lives with the site.)
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, esc, page, write, gameRoot } from './lib.mjs';
import { DATA_PAGES } from './wikipages.mjs';

const GAME = gameRoot();
const U = (p) => pathToFileURL(resolve(GAME, p)).href;
const { guideSections } = await import(U('shared/guide.js'));
const { KB, PAD, TOUCH } = await import(U('shared/controls.js'));
const OUT = ROOT;

const keyOf = (a) => KB[a] || a.toUpperCase();
const body = (s) => esc(s).replace(/\[\[(\w+)\]\]/g, (_, a) => `<kbd>${esc(keyOf(a))}</kbd>`);

// each section's web address, its page title and a few lines of our own before the Guide's entries
const SECTIONS = {
  around: ['getting-around', 'Getting around the city', 'City Life Auto is one big city and the country round it - downtown streets, beach towns, a desert with its casino strip, redwood forests and islands - and every one of the hundred players in it shares the same map. This page covers moving about: on foot, behind the wheel, and the free buses, trains and ferries that tie the districts together.'],
  earn: ['ways-to-earn', 'Ways to earn money', 'Money in City Life Auto comes from whatever road you pick, and you can switch roads at any time: honest jobs, the outdoors, or crime. Every amount here is the game\'s own number. One job runs at a time; your phone\'s Jobs and What\'s next apps point you to the rest.'],
  law: ['the-law', 'Crime, the police and wanted stars', 'Crime only counts when someone sees it. This page explains how heat turns into wanted stars, how hard the police come at each level, what happens when you\'re busted or knocked down, and how a clean record lets you join the police and hunt the wanted yourself.'],
  places: ['places', 'Places in the city', 'What each kind of place in the city is for. In the game your phone\'s Places app finds the nearest one of each, and the map shows them all.'],
  activities: ['activities', 'Activities, games and things to do', 'Not everything is work or crime. The city has arcades, bowling, pool, golf, chess in the parks, casinos, card tables in the bars, fishing, music and more - many of them played against other people in the same city.'],
  property: ['property', 'Homes, vehicles and property', 'What you can own in City Life Auto - homes, garages, vehicles and businesses - and what each costs to buy and keep.'],
  items: ['items', 'Items and gear', 'The things you carry: what they do, where to buy them and what they cost.'],
};

// a picture at the head of each section: [file under /media/cla/, what it shows]
const PICS = {
  around: ['world/market-square.jpg', 'Market Square in Midtown, in City Life Auto', 1296, 726],
  activities: ['world/sunset-beach-pier.jpg', 'Sunset Beach and its pier, in City Life Auto', 1296, 732],
  places: ['world/neon-strip-night.jpg', 'The Neon Strip after dark, in City Life Auto', 1296, 726],
  earn: ['midtown.jpg', 'Midtown streets in City Life Auto', 912, 518],
  property: ['world/north-point-harbor.jpg', 'North Point, a harbor village in City Life Auto', 1296, 726],
};
const HEAD = (title, desc, path) => { const p = page({ title, desc, path, image: '/media/og-image.jpg', type: 'article', current: '/guide/', main: '\u0001' }); return p.slice(0, p.indexOf('\u0001')); };
const FOOT = (() => { const p = page({ title: '', desc: '', path: '/', main: '\u0001' }); return p.slice(p.indexOf('\u0001') + 1); })();
const picOf = (id) => { const p = PICS[id]; if (!p || !existsSync(join(ROOT, 'media/cla', p[0]))) return ''; return `<p><img class="shot" src="/media/cla/${p[0]}" alt="${esc(p[1])}" width="${p[2]}" height="${p[3]}" loading="lazy"></p>\n`; };

// (the Guide's few lines for the people running the game - the debug menu, the server's saved views - stay in the game)
const S = guideSections().map((s) => ({ ...s, entries: s.entries.filter((e) => !/debug menu|for the owner and admins/i.test(String(e.b))) }));
let words = 0;
const order = S.filter((s) => SECTIONS[s.id]);
for (const [k, s] of order.entries()) {
  const [slug, title, intro] = SECTIONS[s.id], path = `/guide/city-life-auto/${slug}/`;
  const prev = order[k - 1], next = order[k + 1];
  const html = HEAD(`${title} - City Life Auto guide`, `${s.blurb} ${intro}`.slice(0, 155).replace(/\s+\S*$/, '') + '.', path)
    + `<p class="crumbs"><a href="/guide/">Guides</a> › <a href="/guide/city-life-auto/">City Life Auto</a> › ${esc(s.title)}</p>
<h1>${esc(title.toUpperCase())}</h1>
<p class="lede">${esc(intro)}</p>
${picOf(s.id)}<p class="note">Controls are shown for keyboard and mouse. On a gamepad or a phone the game shows that device's button - see <a href="/games/city-life-auto/#controls">the controls table</a>.</p>
<nav class="toc"><strong>On this page:</strong> ${s.entries.map((e) => `<a href="#${e.id}">${esc(e.t)}</a>`).join(' · ')}</nav>
${s.entries.map((e) => { words += String(e.b).split(/\s+/).length; return `<h2 id="${e.id}">${esc(e.t.toUpperCase())}</h2>\n<p>${body(e.b)}</p>`; }).join('\n')}
<p class="pager">${prev ? `<a href="/guide/city-life-auto/${SECTIONS[prev.id][0]}/">← ${esc(prev.title)}</a>` : ''}${next ? `<a href="/guide/city-life-auto/${SECTIONS[next.id][0]}/">${esc(next.title)} →</a>` : ''}</p>
<p><a class="btn" href="https://play.deadbaron.com/">PLAY CITY LIFE AUTO FREE</a></p>
` + FOOT;
  write(path, html);
}
// what the hub's search looks through: every topic, by its name and its section
writeFileSync(join(ROOT, 'guide/city-life-auto/index-guide.json'), JSON.stringify(order.flatMap((s) => s.entries.map((e) => ({ t: e.t, s: s.title, u: `/guide/city-life-auto/${SECTIONS[s.id][0]}/#${e.id}` })))));
// the hub
write('/guide/city-life-auto/', HEAD('City Life Auto guide - how to play, earn, and stay out of trouble', 'The complete City Life Auto guide: getting around, jobs and money, crime and the police, places, activities, property and items.', '/guide/city-life-auto/')
  + `<p class="crumbs"><a href="/guide/">Guides</a> › City Life Auto</p>
<h1>CITY LIFE AUTO GUIDE</h1>
<p class="lede">Everything the game's own in-game Guide knows, on the web: how to get around, every way to make money, how crime and the police work, and what there is to do and own. New to the game? Start with <a href="/guide/city-life-auto/getting-around/">Getting around</a>, then <a href="/guide/city-life-auto/ways-to-earn/">Ways to earn</a>.</p>
<p><img class="shot" src="/media/cla/northshore-station.jpg" alt="Northshore Station and its platforms by the beach, in City Life Auto" width="912" height="518" loading="lazy"></p>
<div class="guide-search"><label class="sr-only" for="gq">Search the guide</label><input id="gq" type="search" placeholder="Search the guide: a car, a fish, a job, a place..." autocomplete="off"><div id="gr" class="guide-results" hidden></div></div>
<div class="cards">
${order.map((s) => `<a class="card" href="/guide/city-life-auto/${SECTIONS[s.id][0]}/"><strong>${esc(s.title)}</strong><span>${esc(s.blurb)}</span><em>${s.entries.length} topics</em></a>`).join('\n')}
</div>
<h2>THE NUMBERS</h2>
<p>Full tables, written from the game's own data each time it updates.</p>
<div class="cards">
${DATA_PAGES.map((d) => `<a class="card" href="/guide/city-life-auto/${d.slug}/"><strong>${esc(d.title)}</strong><span>${esc(d.blurb)}</span></a>`).join('\n')}
</div>
<h2>THE FIRST TEN MINUTES</h2>
<p>A new character arrives by train at the station you choose and is asked one question: what brings you to town? The answer sets your first goal - at most three short steps - and how you earn your first car: bought cheap at the station's used lot, or taken from the alley behind it. After that the city is yours. Your phone's <strong>What's next</strong> app always has three ideas for what to do, the <strong>Jobs</strong> app lists work with its pay, and the <strong>Guide</strong> app holds everything on these pages.</p>
<script>
(function () {
  var q = document.getElementById('gq'), r = document.getElementById('gr'), all = null, asked = false;
  function load() { if (asked) return; asked = true; Promise.all(['index-guide.json', 'index-data.json'].map(function (f) { return fetch('/guide/city-life-auto/' + f).then(function (x) { return x.ok ? x.json() : []; }, function () { return []; }); })).then(function (p) { all = p[0].concat(p[1]); show(); }); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show() {
    var w = q.value.toLowerCase().split(/\\s+/).filter(Boolean);
    if (!w.length || !all) { r.hidden = true; r.innerHTML = ''; return; }
    var hit = all.filter(function (e) { var t = (e.t + ' ' + e.s).toLowerCase(); return w.every(function (x) { return t.indexOf(x) >= 0; }); }).slice(0, 40);
    r.hidden = false;
    r.innerHTML = hit.length ? hit.map(function (e) { return '<a href="' + e.u + '"><strong>' + esc(e.t) + '</strong><em>' + esc(e.s) + '</em></a>'; }).join('') : '<p>Nothing by that name. Try one word, like "taxi" or "bass".</p>';
  }
  q.addEventListener('focus', load); q.addEventListener('input', function () { load(); show(); });
})();
</script>
<p>More help: <a href="/games/city-life-auto/">about the game</a>, <a href="/games/city-life-auto/#controls">controls</a> and <a href="/games/city-life-auto/#faq">frequently asked questions</a>.</p>
` + FOOT);
// every guide on the site
write('/guide/', HEAD('Game guides - Dead Baron', 'How-to-play guides for Dead Baron\'s free browser games: City Life Auto and Neon Asteroids.', '/guide/')
  + `<h1>GAME GUIDES</h1>
<p class="lede">How to play each of our games - controls, rules, tips - written from the games themselves.</p>
<div class="cards">
<a class="card" href="/guide/city-life-auto/"><strong>City Life Auto</strong><span>The open city: getting around, jobs and money, crime and the police, activities, property and items.</span><em>${order.length} sections</em></a>
<a class="card" href="/guide/neon-asteroids/"><strong>Neon Asteroids</strong><span>Controls, scoring, rounds and online duels.</span><em>1 page</em></a>
</div>
` + FOOT);
// the controls table on the game's page (between its markers)
const ROWS = [['Move / run', 'move'], ['Sprint', 'sprint'], ['Dive out of the way', 'dive'], ['Interact, talk, pick up', 'action'], ['Get in or out of a vehicle', 'vehicle'], ['Gas', 'gas'], ['Brake / reverse', 'brake'], ['Horn', 'horn'], ['Aim', 'aim'], ['Fire / attack', 'fire'], ['Reload', 'reload'], ['Next weapon', 'nextw'], ['Throw', 'throw'], ['Use an item', 'use'], ['Inventory', 'bag'], ['Phone', 'phone'], ['Map', 'map'], ['Flashlight', 'light'], ['Chat', 'chat'], ['Emotes', 'emote'], ['Menu', 'hub']];
const cell = (v) => esc(Array.isArray(v) ? v[0] : v || '-');
const table = `<div class="table-wrap"><table>
  <tr><th>Action</th><th>Keyboard and mouse</th><th>Gamepad</th><th>Phone (touch)</th></tr>
${ROWS.map(([n, a]) => `  <tr><td>${n}</td><td><kbd>${cell(KB[a])}</kbd></td><td>${cell(PAD[a])}</td><td>${cell(TOUCH[a])}</td></tr>`).join('\n')}
</table></div>`;
const gp = join(OUT, 'games/city-life-auto/index.html');
if (existsSync(gp)) {
  const g = readFileSync(gp, 'utf8'), a = g.indexOf('<!-- CONTROLS -->'), b = g.indexOf('<!-- /CONTROLS -->');
  if (a >= 0 && b > a) writeFileSync(gp, g.slice(0, a + 17) + '\n' + table + '\n' + g.slice(b));
}
console.log(`the City Life Auto guide: ${order.length} pages, ${order.reduce((n, s) => n + s.entries.length, 0)} topics, ~${words} words of the Guide's own; the controls table: ${ROWS.length} rows`);
