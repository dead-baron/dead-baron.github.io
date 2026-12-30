// deadbaron.com's posts, their lists, the feed and the sitemap - built from the Markdown in _build/posts.
//   node _build/build.mjs            (from the repo's root; no dependencies)
// A post is _build/posts/<date>-<slug>.md: a few "key: value" lines, a blank line, then Markdown.
//   title, date (YYYY-MM-DD), kind (news | patch | devlog), game (optional), summary (one or two sentences),
//   image (optional, for sharing: /media/...), updated (optional), pin (optional: 1, 2, 3 - shown first, under START HERE)
// It is written to /news/<slug>/index.html. The other pages of the site are plain HTML files and stay as they are;
// the City Life Auto guide is written by the game's own tool (tools/site-guide.mjs in the game's repo).
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, SITE, esc, page, write, fragment } from './lib.mjs';

const KINDS = {
  news: { label: 'News', list: '/news/', title: 'news' },
  patch: { label: 'Patch notes', list: '/news/patch-notes/', title: 'patch notes' },
  devlog: { label: 'Dev blog', list: '/news/dev-blog/', title: 'dev blog' },
};
const PLAY = { 'City Life Auto': ['https://play.deadbaron.com/', 'Play City Life Auto free', 'btn'], 'Neon Asteroids': ['/neon-asteroids/', 'Play Neon Asteroids', 'btn quiet'] };
const CLA = 'City Life Auto';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (d) => { const [y, m, day] = d.split('-').map(Number); return `${MONTHS[m - 1]} ${day}, ${y}`; };

// ---- pictures: their size, so the page does not jump as they load ----
function imageSize(file) {
  const b = readFileSync(file);
  if (b[0] === 0x89 && b[1] === 0x50) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 12, 16) === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  return null;
}
function picture(alt, src, caption) {
  const file = join(ROOT, src.replace(/^\//, ''));
  if (!src.startsWith('/') || !existsSync(file)) throw new Error(`picture not found: ${src}`);
  const size = imageSize(file);
  const dim = size ? ` width="${size[0]}" height="${size[1]}"` : '';
  const img = `<img class="shot" src="${esc(src)}" alt="${esc(alt)}"${dim} loading="lazy">`;
  return caption ? `<figure>${img}<figcaption>${inline(caption)}</figcaption></figure>` : `<p>${img}</p>`;
}

// ---- a small Markdown: what the posts use, nothing more ----
function inline(s) {
  const keep = [];
  const hold = (h) => { keep.push(h); return `\u0000${keep.length - 1}\u0000`; };
  s = s.replace(/`([^`]+)`/g, (_, c) => hold(`<code>${esc(c)}</code>`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => hold(`<a href="${esc(u)}">${inline(t)}</a>`));
  s = esc(s);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
}
function markdown(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const blank = (l) => !l || !l.trim();
  while (i < lines.length) {
    const l = lines[i];
    if (blank(l)) { i++; continue; }
    let m;
    if (l.startsWith('<')) { const b = []; while (i < lines.length && !blank(lines[i])) b.push(lines[i++]); out.push(b.join('\n')); continue; }
    if ((m = l.match(/^(#{2,3}) (.+)$/))) { const h = m[1].length; out.push(`<h${h}>${inline(m[2])}</h${h}>`); i++; continue; }
    if ((m = l.match(/^!\[([^\]]*)\]\((\S+)(?: "([^"]*)")?\)$/))) { out.push(picture(m[1], m[2], m[3])); i++; continue; }
    if (/^[-*] /.test(l) || /^\d+\. /.test(l)) {
      const ordered = /^\d+\. /.test(l); const items = [];
      while (i < lines.length && (ordered ? /^\d+\. /.test(lines[i]) : /^[-*] /.test(lines[i]))) {
        let item = lines[i].replace(/^([-*]|\d+\.) /, ''); i++;
        while (i < lines.length && /^ {2,}\S/.test(lines[i])) item += ' ' + lines[i++].trim();
        items.push(`<li>${inline(item)}</li>`);
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>\n${items.join('\n')}\n</${ordered ? 'ol' : 'ul'}>`); continue;
    }
    if (l.startsWith('|')) {
      const rows = []; while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
      const body = rows.filter((r, k) => k !== 1 || !r.every((c) => /^:?-+:?$/.test(c)));
      const head = body.shift();
      out.push(`<div class="table-wrap"><table>\n<tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr>\n${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('\n')}\n</table></div>`);
      continue;
    }
    if (l.startsWith('> ')) { const b = []; while (i < lines.length && lines[i].startsWith('> ')) b.push(lines[i++].slice(2)); out.push(`<p class="note">${inline(b.join(' '))}</p>`); continue; }
    const p = []; while (i < lines.length && !blank(lines[i]) && !/^(#{2,3} |[-*] |\d+\. |\||> |<|!\[)/.test(lines[i])) p.push(lines[i++].trim());
    out.push(`<p>${inline(p.join(' '))}</p>`);
  }
  return out.join('\n');
}

// ---- read the posts ----
function readPosts() {
  const dir = join(ROOT, '_build', 'posts');
  const posts = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
    const raw = readFileSync(join(dir, f), 'utf8').replace(/\r/g, '');
    const cut = raw.indexOf('\n\n');
    const meta = {};
    for (const l of raw.slice(0, cut).split('\n')) { const k = l.indexOf(':'); if (k > 0) meta[l.slice(0, k).trim()] = l.slice(k + 1).trim(); }
    const m = f.match(/^(\d{4}-\d{2}-\d{2})-(.+)\.md$/);
    if (!m) throw new Error(`${f}: a post is named <date>-<slug>.md`);
    for (const k of ['title', 'kind', 'summary']) if (!meta[k]) throw new Error(`${f}: no ${k}`);
    if (!KINDS[meta.kind]) throw new Error(`${f}: kind is news, patch or devlog`);
    if (meta.date && meta.date !== m[1]) throw new Error(`${f}: its date line and its name disagree`);
    posts.push({ ...meta, date: m[1], slug: meta.slug || m[2], file: f, body: raw.slice(cut + 2) });
  }
  const seen = new Set();
  for (const p of posts) { if (seen.has(p.slug)) throw new Error(`two posts share the address ${p.slug}`); seen.add(p.slug); }
  return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (+b.nth || 0) - (+a.nth || 0) || (a.file < b.file ? 1 : -1)));   // newest first (nth: which of its day)
}

function postPage(p, newer, older) {
  const kind = KINDS[p.kind];
  const url = `/news/${p.slug}/`;
  const meta = [`<span class="kind ${p.kind}">${kind.label}</span>`, `<time datetime="${p.date}">${longDate(p.date)}</time>`, p.game && esc(p.game)].filter(Boolean).join(' &nbsp; ');
  const play = PLAY[p.game];
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.summary, datePublished: p.date, dateModified: p.updated || p.date,
    mainEntityOfPage: SITE + url, image: SITE + (p.image || '/media/city-life-auto-poster.jpg'),
    author: { '@type': 'Organization', name: 'Dead Baron', url: SITE + '/about/' }, publisher: { '@type': 'Organization', name: 'Dead Baron', url: SITE + '/' } };
  const pager = `<nav class="pager" aria-label="More posts">${older ? `<a href="/news/${older.slug}/"><span>Before this</span>${esc(older.title)}</a>` : '<span></span>'}${newer ? `<a href="/news/${newer.slug}/"><span>After this</span>${esc(newer.title)}</a>` : '<span></span>'}</nav>`;
  const main = `<p class="crumbs"><a href="/news/">News</a> / <a href="${kind.list}">${kind.label}</a></p>
<h1>${esc(p.title).replace(/([A-Z][a-z]+ \d+-(?:[A-Z][a-z]+ )?\d+)/, '<span class="nb">$1</span>')}</h1>
<p class="post-meta">${meta}</p>
<p class="lede">${inline(p.summary)}</p>
${markdown(p.body)}
${play ? `<p class="actions"><a class="${play[2]}" href="${play[0]}">${play[1]}</a></p>\n` : ''}${pager}
<p><a href="${kind.list}">All ${kind.label.toLowerCase()}</a></p>`;
  const cla = p.game === CLA;
  write(url, page({ title: `${p.title} - ${p.game ? p.game + ' ' : 'Dead Baron '}${kind.title}`, desc: p.summary, path: url, image: p.image || (cla ? undefined : '/media/og-image.jpg'), type: 'article',
    current: '/news/', theme: cla ? 'cla' : 'studio', bar: cla ? (p.kind === 'patch' ? KINDS.patch.list : KINDS.devlog.list) : '', width: 'read',
    extraHead: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n`, main }));
}

const ledger = (posts) => `<ul class="ledger">\n${posts.map((p) => `<li><div class="when"><span class="kind ${p.kind}">${KINDS[p.kind].label}</span><br><time datetime="${p.date}">${longDate(p.date)}</time></div><div><h3><a href="/news/${p.slug}/">${esc(p.title)}</a></h3><p>${inline(p.summary)}</p></div></li>`).join('\n')}\n</ul>`;

function listPage(path, heading, lede, posts, desc) {
  const tabs = `<nav class="tabs" aria-label="Kinds of post">${[['/news/', 'Everything'], [KINDS.patch.list, 'Patch notes'], [KINDS.devlog.list, 'Dev blog']].map(([h, t]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
  const pinned = path === KINDS.patch.list ? [] : posts.filter((p) => p.pin).sort((x, y) => +x.pin - +y.pin);
  const start = pinned.length ? `<h2>Start here</h2>\n<ul class="cards">\n${pinned.map((p) => `<li><a class="card" href="/news/${p.slug}/"><strong>${esc(p.title)}</strong><span>${inline(p.summary)}</span></a></li>`).join('\n')}\n</ul>\n<h2>${path === '/news/' ? 'Latest' : 'All posts'}</h2>\n` : '';
  const cla = path !== '/news/';
  write(path, page({ title: `${heading} - Dead Baron`, desc, path, current: '/news/', theme: cla ? 'cla' : 'studio', bar: cla ? path : '',
    main: `<h1>${esc(heading)}</h1>\n<p class="lede">${esc(lede)}</p>\n${tabs}\n${start}${ledger(posts)}` }));
}

// ---- the pages kept as HTML in _build/pages/: each through the same frame; the home page with the newest posts in it ----
function pages(posts) {
  const dir = join(ROOT, '_build', 'pages'); let n = 0;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.html')).sort()) {
    const { meta, html } = fragment(readFileSync(join(dir, f), 'utf8'));
    if (!meta.path || !meta.title || !meta.desc) throw new Error(`${f}: a page needs path, title and desc`);
    const ld = []; const body = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, (m) => { ld.push(m.trim()); return ''; })
      .replace('<!-- LATEST -->', ledger(posts.slice(0, 4)));
    write(meta.path, page({ title: meta.title, desc: meta.desc, path: meta.path, image: meta.image, robots: meta.robots, theme: meta.theme || 'studio', bar: meta.bar || '', width: meta.width || 'wide',
      current: meta.current || meta.path, type: meta.type || 'website', extraHead: ld.length ? ld.join('\n') + '\n' : '', main: body.trim() }));
    n++;
  }
  return n;
}

function feed(posts) {
  const entries = posts.slice(0, 40).map((p) => `<entry><title>${esc(p.title)}</title><link href="${SITE}/news/${p.slug}/"/><id>${SITE}/news/${p.slug}/</id><published>${p.date}T12:00:00Z</published><updated>${p.updated || p.date}T12:00:00Z</updated><category term="${KINDS[p.kind].label}"/><summary>${esc(p.summary)}</summary></entry>`).join('\n');
  writeFileSync(join(ROOT, 'feed.xml'), `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>Dead Baron news</title><subtitle>Patch notes, the dev blog and news for City Life Auto and Dead Baron's other games.</subtitle>
<link href="${SITE}/feed.xml" rel="self"/><link href="${SITE}/news/"/><id>${SITE}/</id>
<updated>${posts[0].updated || posts[0].date}T12:00:00Z</updated><author><name>Dead Baron</name></author>
${entries}
</feed>
`);
}

// ---- the sitemap: every page, with the day it really last changed ----
function sitemap(posts) {
  const pages = [];
  const walk = (dir) => {
    for (const n of readdirSync(join(ROOT, dir))) {
      if (n.startsWith('.') || n.startsWith('_') || n === 'media' || n === 'node_modules') continue;
      const rel = dir ? `${dir}/${n}` : n;
      if (statSync(join(ROOT, rel)).isDirectory()) walk(rel);
      else if (n === 'index.html') pages.push(rel);
    }
  };
  walk('');
  const postDay = new Map(posts.map((p) => [`news/${p.slug}/index.html`, p.updated || p.date]));
  const lists = new Set(['news/index.html', 'news/patch-notes/index.html', 'news/dev-blog/index.html']);
  const today = new Date().toISOString().slice(0, 10);
  const gitDay = (f) => {
    try {
      if (execFileSync('git', ['status', '--porcelain', '--', f], { cwd: ROOT }).toString().trim()) return today;   // changed and not yet committed
      return execFileSync('git', ['log', '-1', '--format=%cs', '--', f], { cwd: ROOT }).toString().trim() || today;
    } catch { return today; }
  };
  const rows = [];
  for (const f of pages.sort()) {
    if (/<meta name="robots" content="[^"]*noindex/.test(readFileSync(join(ROOT, f), 'utf8'))) continue;
    const loc = '/' + f.replace(/index\.html$/, '');
    const day = postDay.get(f) || (lists.has(f) ? posts[0].updated || posts[0].date : gitDay(f));
    rows.push(`  <url><loc>${SITE}${loc}</loc><lastmod>${day}</lastmod></url>`);
  }
  writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`);
  return rows.length;
}

const posts = readPosts();
const hand = pages(posts);
// the page GitHub Pages shows for an address that isn't there
writeFileSync(join(ROOT, '404.html'), page({ title: 'Nothing at this address - Dead Baron', desc: 'There is no page at this address on deadbaron.com.', path: '/404.html', robots: 'noindex',
  main: `<div class="studio">
<img class="mascot" src="/brand/emblem.png" width="372" height="255" alt="The Dead Baron emblem: a winged skeleton in pink sunglasses giving a peace sign">
<div><h1>Wrong turn</h1>
<p class="lede">There is nothing at this address. The page may have moved when the site was rebuilt. These are the places most people are looking for.</p>
<p class="actions"><a class="btn" href="https://play.deadbaron.com/">Play City Life Auto</a><a class="btn quiet" href="/guide/city-life-auto/">The guide</a><a class="btn quiet" href="/news/">News</a><a class="btn quiet" href="/">Home</a></p></div>
</div>` }));
posts.forEach((p, i) => postPage(p, posts[i - 1], posts[i + 1]));
listPage('/news/', 'News', "What's new in our games, and how they are being made.", posts, "Patch notes, the developer blog and news for City Life Auto and Dead Baron's other games.");
listPage(KINDS.patch.list, 'Patch notes', 'What changed in City Life Auto, week by week.', posts.filter((p) => p.kind === 'patch'), 'City Life Auto patch notes: what was added, changed and fixed each week.');
listPage(KINDS.devlog.list, 'Dev blog', 'How the games are designed and built, from the first day on.', posts.filter((p) => p.kind === 'devlog'), 'The Dead Baron developer blog: design decisions, art and how City Life Auto came together.');
feed(posts);
const n = sitemap(posts);
console.log(`${hand} pages from _build/pages; ${posts.length} posts (${posts.filter((p) => p.kind === 'patch').length} patch notes, ${posts.filter((p) => p.kind === 'devlog').length} dev blog, ${posts.filter((p) => p.kind === 'news').length} news), ${n} pages in the sitemap`);
