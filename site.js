// deadbaron.com's one script: the City Life Auto guide's search (the box at the side of every guide page).
(function () {
  var q = document.getElementById('gq'), r = document.getElementById('gr'), all = null, asked = false;
  if (!q || !r) return;
  function load() { if (asked) return; asked = true; Promise.all(['index-guide.json', 'index-data.json'].map(function (f) { return fetch('/guide/city-life-auto/' + f).then(function (x) { return x.ok ? x.json() : []; }, function () { return []; }); })).then(function (p) { all = p[0].concat(p[1]); show(); }); }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function show() {
    var w = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!w.length || !all) { r.hidden = true; r.innerHTML = ''; return; }
    var hit = all.filter(function (e) { var t = (e.t + ' ' + e.s).toLowerCase(); return w.every(function (x) { return t.indexOf(x) >= 0; }); });
    // a name that starts with what was typed comes first
    hit.sort(function (a, b) { return (a.t.toLowerCase().indexOf(w[0]) === 0 ? 0 : 1) - (b.t.toLowerCase().indexOf(w[0]) === 0 ? 0 : 1); });
    hit = hit.slice(0, 40); r.hidden = false;
    r.innerHTML = hit.length ? hit.map(function (e) { return '<a href="' + e.u + '"><strong>' + esc(e.t) + '</strong><em>' + esc(e.s) + '</em></a>'; }).join('') : '<p>Nothing by that name. Try one word, like "taxi" or "bass".</p>';
  }
  q.addEventListener('focus', load); q.addEventListener('input', function () { load(); show(); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; show(); } if (e.key === 'Enter') { var a = r.querySelector('a'); if (a) location.href = a.href; } });
  document.addEventListener('click', function (e) { if (!r.hidden && !e.target.closest('.guide-search')) { r.hidden = true; } });
  // a result on the page you are on: close the list and go to it
  r.addEventListener('click', function () { r.hidden = true; });
})();

// short films in a page play only while they are on screen (and not at all for someone who asked for less motion)
(function () {
  var v = document.querySelectorAll('video[data-inview]');
  if (!v.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); } else e.target.pause(); }); }, { threshold: 0.35 });
  v.forEach(function (x) { io.observe(x); });
})();

// the guide's "Controls shown for" switch: every button named in the text is shown for the keyboard, a gamepad or a
// touch screen. A phone or tablet starts on touch, a computer on the keyboard; the choice is remembered on this device.
(function () {
  var pick = document.querySelector('.keys-pick'), keys = document.querySelectorAll('kbd[data-kb]');
  if (!pick) return;
  var dev = null; try { dev = localStorage.getItem('db.keys'); } catch (e) { dev = null; }
  if (dev !== 'kb' && dev !== 'pad' && dev !== 'touch') dev = window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'kb';
  function show(d) {
    dev = d;
    keys.forEach(function (k) { k.textContent = k.getAttribute('data-' + d) || k.getAttribute('data-kb'); });
    pick.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-dev') === d)); });
  }
  pick.hidden = false; show(dev);
  pick.addEventListener('click', function (e) { var b = e.target.closest('button[data-dev]'); if (!b) return; show(b.getAttribute('data-dev')); try { localStorage.setItem('db.keys', dev); } catch (x) { /* private mode */ } });
})();
