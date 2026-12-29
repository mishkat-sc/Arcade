/* Mishkat offline helper (service worker)
   - Pages (HTML): network first, the saved copy when there is no connection.
   - Code (scripts, styles, data): network first like pages, so an update is used on the very next visit; the saved copy offline.
   - Other files of this site (pictures, sound, films): the saved copy first (fast), checked quietly against the server once per visit.
   - Exhibition screen: the page asks for everything in offline.json, so the whole site works with no internet.
   - Phones save only what they open (no large downloads they did not ask for).
   - Films: served in parts (Range) from the saved copy, so they play and seek offline.
   - Visitor log rows (POST to Google) are never touched: the page keeps unsent rows and sends them later. */
const CACHE = 'mishkat-offline-v1';
const SWV = 2; // bump to make browsers fetch this file as changed
const BASE = new URL('./', self.location).href;
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
const checked = new Set();
let filling = null;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('mishkat-offline-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

const keyOf = u => { const x = new URL(u); return x.origin === self.location.origin ? x.origin + x.pathname : x.href; };
const isPage = (req, u) => req.mode === 'navigate' || /\.html?$/.test(u.pathname) || u.pathname.endsWith('/');

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET') return;
  const own = u.href.startsWith(BASE), font = FONT_HOSTS.includes(u.hostname);
  if (!own && !font) return;
  if (own && /\/sw\.js$/.test(u.pathname)) return;
  if (own && u.pathname.endsWith('/offline.json')) return;
  if (font) return e.respondWith(fontFirst(req));
  if (req.headers.has('range')) return e.respondWith(ranged(req));
  if (isPage(req, u)) return e.respondWith(pageFirst(req));
  // code (scripts, styles, data): the newest from the server when online, the saved copy offline, so an update shows on the first visit
  if (own && /\.(m?js|css|json)$/.test(u.pathname)) return e.respondWith(codeFirst(req));
  e.respondWith(fileFirst(req, e));
});

async function pageFirst(req) {
  const c = await caches.open(CACHE), key = keyOf(req.url);
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(req, { signal: ctl.signal, cache: 'no-cache' }); clearTimeout(t);
    if (r.ok) await c.put(key, r.clone());
    return r;
  } catch (err) {
    const hit = await c.match(key);
    if (hit) return hit;
    throw err;
  }
}

// code: ask the server first (a quick 'not changed' answer when nothing changed); with a saved copy, wait at most 6 s, then use it
async function codeFirst(req) {
  const c = await caches.open(CACHE), key = keyOf(req.url), hit = await c.match(key);
  try {
    const ctl = new AbortController(), t = hit ? setTimeout(() => ctl.abort(), 6000) : 0;
    const r = await fetch(req, { signal: ctl.signal, cache: 'no-cache' }); clearTimeout(t);
    if (r.ok && r.status === 200) await c.put(key, r.clone());
    return r;
  } catch (err) {
    if (hit) return hit;
    throw err;
  }
}

async function fileFirst(req, e) {
  const c = await caches.open(CACHE), key = keyOf(req.url), hit = await c.match(key);
  if (hit) {
    if (!checked.has(key)) { checked.add(key); e.waitUntil(recheck(c, key, hit)); }
    return hit;
  }
  const r = await fetch(req);
  // short clips are kept (they play from the device next time); long films are not, a phone did not ask to store them
  const big = /\.mp4$/.test(key) && +(r.headers.get('content-length') || 1e9) > 4e6;
  if (r.ok && r.status === 200 && !big) e.waitUntil(c.put(key, r.clone()));
  checked.add(key);
  return r;
}

// a quiet "has this file changed?" check; an unchanged file costs a tiny 304 answer
async function recheck(c, key, hit) {
  try {
    const h = {}, tag = hit.headers.get('etag'), mod = hit.headers.get('last-modified');
    if (tag) h['If-None-Match'] = tag; else if (mod) h['If-Modified-Since'] = mod; else return;
    const r = await fetch(key, { headers: h, cache: 'no-store' });
    if (r.status === 200) await c.put(key, r);
  } catch (err) { /* offline: keep the saved copy */ }
}

async function fontFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req.url);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req.url, r.clone());
  return r;
}

// films: answer "bytes=a-b" from the saved copy; without a saved copy go to the network as usual
async function ranged(req) {
  const c = await caches.open(CACHE), hit = await c.match(keyOf(req.url));
  if (!hit) return fetch(req);
  const blob = await hit.blob(), size = blob.size;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let a = m && m[1] ? +m[1] : 0, b = m && m[2] ? +m[2] : size - 1;
  if (m && !m[1] && m[2]) { a = Math.max(0, size - +m[2]); b = size - 1; }
  if (a >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  b = Math.min(b, size - 1);
  return new Response(blob.slice(a, b + 1), { status: 206, headers: {
    'Content-Type': hit.headers.get('content-type') || 'video/mp4', 'Content-Length': String(b - a + 1),
    'Content-Range': `bytes ${a}-${b}/${size}`, 'Accept-Ranges': 'bytes' } });
}

// ---- messages from the pages ----
// {t:'kiosk'}            save the whole list in offline.json (exhibition screen)
// {t:'warm', only:'race/'} save the files of one part ahead of time (a phone that opened the games menu)
// {t:'status'}           how much of the list is saved
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.t === 'kiosk') e.waitUntil(fill(null, true));
  else if (d.t === 'warm' && typeof d.only === 'string') e.waitUntil(fill(d.only, false));
  else if (d.t === 'status') e.waitUntil(status().then(s => e.source && e.source.postMessage(Object.assign({ t: 'offline-status' }, s))));
});

async function list() {
  const r = await fetch(BASE + 'offline.json', { cache: 'no-store' });
  const j = await r.json();
  return { files: j.files.map(f => new URL(f, BASE).href), fonts: j.fonts || [] };
}

async function status() {
  try {
    const c = await caches.open(CACHE), { files } = await list();
    let have = 0;
    for (const f of files) if (await c.match(f)) have++;
    return { have, total: files.length, busy: !!filling };
  } catch (err) { return { have: 0, total: 0, busy: !!filling, offline: true }; }
}

async function tell(m) { for (const w of await self.clients.matchAll()) w.postMessage(Object.assign({ t: 'offline-progress' }, m)); }

function fill(only, all) {
  if (filling) return filling;
  filling = (async () => {
    try {
      const c = await caches.open(CACHE), { files, fonts } = await list();
      const want = files.filter(f => !only || f.startsWith(BASE + only));
      let done = 0, got = 0, miss = 0;
      for (const f of want) {
        if (!(await c.match(f))) {
          try { const r = await fetch(f, { cache: 'no-cache' }); if (r.ok) { await c.put(f, r); got++; } else miss++; } catch (err) { miss++; /* try again next visit */ }
        }
        done++;
        // progress only while something is being saved, so a ready screen stays quiet
        if (all && got && (done % 5 === 0 || done === want.length)) tell({ have: done - miss, total: want.length });
      }
      if (all) for (const css of fonts) await saveFont(c, css);
    } catch (err) { /* no list (offline): nothing to do */ }
    finally { filling = null; }
  })();
  return filling;
}

// the font stylesheet and every font file it names
async function saveFont(c, css) {
  try {
    const r = await fetch(css, { mode: 'cors' }); if (!r.ok) return;
    await c.put(css, r.clone());
    const urls = (await r.text()).match(/https:\/\/fonts\.gstatic\.com\/[^)'"]+/g) || [];
    for (const u of urls) if (!(await c.match(u))) { try { const f = await fetch(u, { mode: 'cors' }); if (f.ok) await c.put(u, f); } catch (err) {} }
  } catch (err) {}
}
