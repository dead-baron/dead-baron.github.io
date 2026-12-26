// What every generated page of deadbaron.com shares: the page's frame (head, header, footer), escaping, writing a page.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://deadbaron.com';
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
export function write(path, html) { const f = join(ROOT, path.replace(/^\//, ''), 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); }
// --game <a checkout of the live game>: the guide and the data pages are written from the game's own code
export function gameRoot() {
  const i = process.argv.indexOf('--game'); const g = i > 0 ? process.argv[i + 1] : process.env.CLA_GAME;
  if (!g) { console.log('usage: node _build/<tool>.mjs --game /path/to/the/live/game (a checkout of its main branch)'); process.exit(1); }
  return g;
}

const GA = `<script>
  window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied',
    region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'], wait_for_update: 500 });
  gtag('consent', 'default', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'granted' });
  gtag('js', new Date()); gtag('config', 'G-GM3S9WFT1C');
</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-GM3S9WFT1C"></script>`;
const NAV = [['/games/city-life-auto/', 'City Life Auto'], ['/guide/city-life-auto/', 'Guide'], ['/news/', 'News'], ['/about/', 'Studio']];
// City Life Auto's own bar, under the header on its pages (theme: 'cla')
const GAMEBAR = [['/games/city-life-auto/', 'Overview'], ['/guide/city-life-auto/', 'Guide'], ['/news/patch-notes/', 'Patch notes'], ['/news/dev-blog/', 'Dev blog']];
export const PLAY = 'https://play.deadbaron.com/';
const EMBLEM = 'The Dead Baron emblem: a winged skeleton in pink sunglasses giving a peace sign';
export const FOOTER = `<footer class="foot"><div class="wrap">
<div><img src="/brand/emblem.png" width="124" height="85" alt="${EMBLEM}" loading="lazy"><p>Dead Baron is a one-person game studio making the games its founder always wanted to play.</p></div>
<div><h2>City Life Auto</h2><ul><li><a href="${PLAY}">Play free</a></li><li><a href="/games/city-life-auto/">About the game</a></li><li><a href="/guide/city-life-auto/">Guide</a></li><li><a href="/news/patch-notes/">Patch notes</a></li><li><a href="https://discord.gg/zuVSkbfjg" rel="noopener">Player Discord</a></li></ul></div>
<div><h2>Studio</h2><ul><li><a href="/about/">About Dead Baron</a></li><li><a href="/news/">News</a></li><li><a href="/news/dev-blog/">Dev blog</a></li><li><a href="/press/">Press kit</a></li><li><a href="/contact/">Contact</a></li></ul></div>
<div><h2>Small print</h2><ul><li><a href="/privacy/">Privacy policy</a></li><li><a href="/terms/">Terms of use</a></li><li><a href="/feed.xml">News feed</a></li></ul></div>
<p class="legal">© 2026 Dead Baron</p>
</div></footer>`;
// theme: 'studio' (charcoal) or 'cla' (the game's navy and gold, with its own bar: `bar` is the bar's current address);
// width: 'wide' or 'read' (a column for reading); main goes inside <main><div class="wrap ...">
export function page({ title, desc, path, image, type = 'website', current = '', theme = 'studio', bar = '', width = 'wide', robots = '', extraHead = '', script = true, main }) {
  const og = image || '/media/og-image.jpg';
  const gamebar = theme === 'cla' ? `<div class="gamebar"><div class="wrap"><a class="name" href="/games/city-life-auto/">City Life Auto</a>${GAMEBAR.map(([h, t]) => `<a href="${h}"${h === bar ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div></div>\n` : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="google-adsense-account" content="ca-pub-6025128804101689">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ''}<link rel="canonical" href="${SITE}${path}">
<meta property="og:site_name" content="Dead Baron">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${og}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${theme === 'cla' ? '#070b16' : '#0d0e11'}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="/brand/icon-192.png">
<link rel="apple-touch-icon" href="/brand/icon-180.png">
<link rel="alternate" type="application/atom+xml" title="Dead Baron news" href="/feed.xml">
<link rel="preload" href="/fonts/CLAPixel-Bold.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="/fonts/SourceSans3-Text.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="/site.css">
${script ? '<script src="/site.js" defer></script>\n' : ''}${extraHead}${GA}
</head>
<body${theme === 'cla' ? ' class="cla"' : ''}>
<header class="top"><div class="wrap">
<a class="brand" href="/" aria-label="Dead Baron, home"><img src="/brand/mark.png" width="54" height="43" alt=""><img class="word" src="/brand/wordmark.png" width="207" height="30" alt="Dead Baron"></a>
<nav aria-label="Site">${NAV.map(([h, t]) => `<a href="${h}"${h === current ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<a class="btn" href="${PLAY}">Play City Life Auto</a>
</div></header>
${gamebar}<main><div class="wrap${width === 'read' ? ' read' : ''}">
${main}
</div></main>
${FOOTER}
</body>
</html>
`;
}
// a hand-written page kept in _build/pages/: a comment of `key: value` lines, then the page's own HTML
export function fragment(text) {
  const m = /^<!--\n([\s\S]*?)\n-->\n?/.exec(text), meta = {};
  if (m) for (const l of m[1].split('\n')) { const k = l.indexOf(':'); if (k > 0) meta[l.slice(0, k).trim()] = l.slice(k + 1).trim(); }
  return { meta, html: m ? text.slice(m[0].length) : text };
}
