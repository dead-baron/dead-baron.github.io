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
const NAV = [['/', 'HOME'], ['/games/city-life-auto/', 'CITY LIFE AUTO'], ['/guide/', 'GUIDES'], ['/news/', 'NEWS'], ['/about/', 'ABOUT'], ['/contact/', 'CONTACT']];
export const FOOTER = '<footer><span>© 2026 Dead Baron</span><span><a href="/privacy/">Privacy policy</a> · <a href="/terms/">Terms</a> · <a href="/contact/">Contact</a></span></footer>';
export function page({ title, desc, path, image, type = 'website', current = '/news/', extraHead = '', main }) {
  const og = image || '/media/city-life-auto-poster.jpg';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:site_name" content="Dead Baron">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${og}">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/atom+xml" title="Dead Baron news" href="/feed.xml">
<link rel="stylesheet" href="/site.css">
${extraHead}${GA}
</head>
<body>
<header><a class="brand" href="/">DEAD BARON</a><nav>${NAV.map(([h, t]) => `<a href="${h}"${h === current ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></header>
<main>
${main}
</main>
${FOOTER}
</body>
</html>
`;
}

