// The City Life Auto guide is one thing: the pages written from the game's in-game Guide (_build/guide.mjs) and the data
// pages written from its tables (_build/wiki.mjs) share this tree, this frame and one search. A page is added here once.
import { esc, page, PLAY } from './lib.mjs';

export const BASE = '/guide/city-life-auto/';

// the pages written from the game's tables (_build/wiki.mjs)
export const DATA_PAGES = [
  { slug: 'world', title: 'The world in pictures', blurb: 'Places in City Life Auto as the game shows them, from the Neon Strip in the rain to a tarn in the Granite Peaks, and the whole world on its map.' },
  { slug: 'vehicles', title: 'Vehicles', blurb: 'Every car, truck, motorcycle, bicycle, boat and aircraft in the game, with pictures, prices and how each one drives.' },
  { slug: 'weapons', title: 'Weapons', blurb: 'Fists to bazookas: damage, range, rate of fire, what is legal to carry and where each one is sold.' },
  { slug: 'fish', title: 'Fish, bait and rods', blurb: 'Every fish in the game: where and when it bites, what it eats, how big it grows and what it sells for.' },
  { slug: 'item-list', title: 'Items and shops', blurb: 'Everything you can carry, by kind, with what it does, what it sells for and which shops stock it.' },
];

// the pages written from the in-game Guide's sections: id -> [address, page title, our few lines before its entries]
export const SECTIONS = {
  around: ['getting-around', 'Getting around the city', 'City Life Auto is one big city and the country round it - downtown streets, beach towns, a desert with its casino strip, redwood forests and islands - and every one of the hundred players in it shares the same map. This page covers moving about: on foot, behind the wheel, and the free buses, trains and ferries that tie the districts together.'],
  earn: ['ways-to-earn', 'Ways to earn money', 'Money in City Life Auto comes from whatever road you pick, and you can switch roads at any time: honest jobs, the outdoors, or crime. Every amount here is the game\'s own number. One job runs at a time; your phone\'s Jobs and What\'s next apps point you to the rest.'],
  law: ['the-law', 'Crime, the police and wanted stars', 'Crime only counts when someone sees it. This page explains how heat turns into wanted stars, how hard the police come at each level, what happens when you\'re busted or knocked down, and how a clean record lets you join the police and hunt the wanted yourself.'],
  places: ['places', 'Places in the city', 'What each kind of place in the city is for. In the game your phone\'s Places app finds the nearest one of each, and the map shows them all.'],
  activities: ['activities', 'Activities, games and things to do', 'Not everything is work or crime. The city has arcades, bowling, pool, golf, chess in the parks, casinos, card tables in the bars, fishing, music and more - many of them played against other people in the same city.'],
  property: ['property', 'Homes, vehicles and property', 'What you can own in City Life Auto - homes, garages, vehicles and businesses - and what each costs to buy and keep.'],
  items: ['items', 'Items and gear', 'The things you carry: what they do, where to buy them and what they cost.'],
};

// the tree at the side of every guide page: [group, [[address, name], ...]]
export const TREE = [
  ['Start here', [['', 'Guide home'], ['getting-started', 'Getting started'], ['controls', 'Controls']]],
  ['How to play', [['getting-around', 'Getting around'], ['ways-to-earn', 'Ways to earn'], ['the-law', 'Crime and the police'], ['activities', 'Activities'], ['property', 'Homes and property'], ['items', 'Items and gear']]],
  ['The world', [['places', 'Places'], ['world', 'The world in pictures']]],
  ['Reference', [['vehicles', 'Vehicles'], ['weapons', 'Weapons'], ['fish', 'Fish, bait and rods'], ['item-list', 'Items and shops'], ['a-z', 'All topics, A to Z']]],
];
export const NAME = Object.fromEntries(TREE.flatMap(([, l]) => l));
// what to read next from each page
const SEEALSO = {
  'getting-started': ['controls', 'getting-around', 'ways-to-earn'], controls: ['getting-started', 'getting-around'],
  'getting-around': ['vehicles', 'world', 'controls'], 'ways-to-earn': ['fish', 'item-list', 'the-law'], 'the-law': ['weapons', 'ways-to-earn'],
  activities: ['fish', 'places'], property: ['vehicles', 'ways-to-earn'], items: ['item-list', 'weapons'], places: ['world', 'activities'],
  world: ['places', 'getting-around'], vehicles: ['getting-around', 'property'], weapons: ['the-law', 'items'], fish: ['activities', 'ways-to-earn'], 'item-list': ['items', 'places'],
};
const url = (slug) => BASE + (slug ? slug + '/' : '');
const FLAT = TREE.flatMap(([, l]) => l.map(([s]) => s));

// One guide page. toc: [[id, name], ...] - the page's own headings (shown under its name in the tree, and at the head of
// the page on a phone). body: the page's HTML after its lede.
export function guidePage({ slug, title, h1, desc, lede, body, toc = [], image }) {
  const k = FLAT.indexOf(slug), prev = FLAT[k - 1], next = FLAT[k + 1];
  const tree = TREE.map(([g, l]) => `<h2>${g}</h2>\n<ul>\n${l.map(([s, n]) => `<li><a href="${url(s)}"${s === slug ? ' aria-current="page"' : ''}>${esc(n)}</a>${s === slug && toc.length ? `\n<ul class="here">${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ul>` : ''}</li>`).join('\n')}\n</ul>`).join('\n');
  const see = (SEEALSO[slug] || []).map((s) => `<a href="${url(s)}">${esc(NAME[s])}</a>`);
  const main = `<div class="wiki">
<aside class="wiki-nav">
<div class="guide-search"><label class="sr-only" for="gq">Search the guide</label><input id="gq" type="search" placeholder="Search the guide" autocomplete="off"><div id="gr" class="guide-results" hidden></div></div>
<p class="keys-pick" hidden><span>Controls shown for</span> <button type="button" data-dev="kb">Keyboard</button><button type="button" data-dev="pad" title="Xbox-style names">Gamepad</button><button type="button" data-dev="touch">Touch</button></p>
<input type="checkbox" id="wn" class="sr-only"><label class="wiki-menu" for="wn">Guide menu</label>
<nav class="wiki-tree" aria-label="The guide's pages">
${tree}
</nav>
</aside>
<article class="wiki-body">
<p class="crumbs"><a href="/games/city-life-auto/">City Life Auto</a> / ${slug ? `<a href="${BASE}">Guide</a> / ${esc(NAME[slug] || title)}` : 'Guide'}</p>
<h1>${esc(h1 || title)}</h1>
${lede ? `<p class="lede">${lede}</p>\n` : ''}${toc.length > 3 ? `<details class="toc"><summary>On this page (${toc.length})</summary><nav aria-label="On this page">${toc.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join(' ')}</nav></details>\n` : ''}${body}
${see.length ? `<aside class="seealso"><p><strong>See also:</strong> ${see.join(', ')}</p></aside>\n` : ''}<nav class="pager" aria-label="Guide pages">${prev !== undefined ? `<a href="${url(prev)}"><span>Before this</span>${esc(NAME[prev])}</a>` : '<span></span>'}${next !== undefined ? `<a href="${url(next)}"><span>Next</span>${esc(NAME[next])}</a>` : ''}</nav>
<p class="actions"><a class="btn" href="${PLAY}">Play City Life Auto free</a></p>
</article>
</div>`;
  return page({ title: slug ? `${title} - City Life Auto guide` : title, desc, path: url(slug), image: image || '/media/city-life-auto-poster.jpg', type: 'article', current: BASE, theme: 'cla', bar: BASE, script: true, main });
}
