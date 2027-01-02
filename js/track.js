// Mishkat Arcade tracker: sends one row per visit and one row per game to the Google Sheet.
// It never stores a name, an address or anything personal. If the link below is empty, nothing is sent.
// Paste the web app link from Apps Script between the quotes (it ends with /exec):
const SHEET_LINK = 'https://script.google.com/macros/s/AKfycbz3xPbPtatDGqciA0Nz6vvqcjXKZWldu4NsWZEvGqZPfEJF0Ufuao-YOAtWxfEVfv_YWA/exec';

{
const VERSION = 'V20';
const me = document.currentScript;
const game = me?.dataset.game || (location.pathname.match(/games\/(\w+)\.html/) || [])[1] || '';
const ready = /^https:\/\/script\.google\.com\/.+\/exec$/.test(SHEET_LINK.trim());
if (SHEET_LINK && !ready) console.warn('Mishkat tracker: the link must start with https://script.google.com/ and end with /exec');
const inside = window.parent !== window;
const english = document.documentElement.lang === 'en';
const [, visitOfArcade = '', kioskFrame = ''] = inside && /^arcade\|/.test(window.name) ? window.name.split('|') : [];
const kiosk = !!kioskFrame || (!game && (location.hash === '#kiosk' || /[?&]kiosk\b/.test(location.search)));
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const device = () => kiosk ? 'screen' : !matchMedia('(pointer:coarse)').matches ? 'computer' : Math.min(screen.width, screen.height) < 600 ? 'phone' : 'tablet';

// ---------- sending: every row is kept on the device until the sheet confirms it, so a lost connection loses nothing ----------
const KEEP = 'arcade-q-';
const post = (key, body) => fetch(SHEET_LINK.trim(), { method: 'POST', body, keepalive: true }) // plain text on purpose: Apps Script refuses other types
  .then(r => r.json()).then(a => { if (a.ok) try { if (localStorage.getItem(key) === body) localStorage.removeItem(key); } catch {} }).catch(() => {});
function send(row) {
  if (!ready) return;
  row.n++;
  const key = KEEP + row.id, body = JSON.stringify(row);
  try { localStorage.setItem(key, body); } catch {}
  post(key, body);
}
function resend() {
  if (!ready) return;
  try { Object.keys(localStorage).filter(k => k.startsWith(KEEP)).slice(0, 40).forEach((k, i) => setTimeout(() => { const b = localStorage.getItem(k); if (b) post(k, b); }, 400 * i)); } catch {}
}
addEventListener('online', resend);
if (!inside) { setTimeout(resend, 4000); setInterval(resend, 60000); } // a screen that is never reloaded clears its kept rows too

// ---------- shared: touches, and time that counts only while someone is really there ----------
let row = null, last = Date.now();
addEventListener('pointermove', () => { last = Date.now(); }, { passive: true, capture: true });
const present = () => !document.hidden && Date.now() - last < 60000;
const tell = (what, id) => { if (inside) parent.postMessage({ arcade: what, game: id }, '*'); };

if (game) {
  // ---------- one game ----------
  const $ = id => document.getElementById(id), seen = (id, off) => { const e = $(id); return !!e && !e.classList.contains(off); };
  const fresh = () => ({ k: 'play', id: newId('p'), n: 0, t: Date.now(), v: visitOfArcade, g: game, d: device(), src: inside && visitOfArcade ? 'arcade' : 'direct', on: 0, s: 0, fin: 0, free: 0, sc: 0, sec: 0, tap: 0, fail: 0, end: '', ver: VERSION });
  let stage = 0, free = false, ended = false, wasFail = false, titleSeen = false;
  // solar and wind write their chapter to their own save: listen to it, change nothing
  const chapters = { solar: 'mishkat-sunwave', wind: 'mishkat-wavewind' }[game];
  if (chapters) {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === chapters && !free) try { const c = JSON.parse(v); if (c.ch > 0) stage = Math.max(stage, c.ch + 1); } catch {}
      return set.apply(this, arguments);
    };
  }
  // what the player sees now: menu, play, pause, fail or end
  const race = game === 'race';
  function look() {
    if (race) { // the race tells its own state: menu, count, race, pause, end
      const st = window.__race?.state;
      return st === 'race' || st === 'count' ? 'play' : st === 'end' || st === 'pause' ? st : 'menu';
    }
    if (chapters) {
      if (!$('title')) return 'menu';
      if (seen('end', 'off')) return 'end';
      if (!$('title').classList.contains('gone')) return 'menu';
      return seen('pause', 'off') ? 'pause' : 'play';
    }
    const h = $('h');
    if (!h || $('ld')) return 'menu';
    if (h.querySelector('.title')) { titleSeen = true; return 'menu'; }
    if (!titleSeen) return 'menu';
    const card = h.querySelector('.end');
    if (!card) return 'play';
    if (!card.classList.contains('cen')) return 'end';
    return /نفد|لحق|تلوث|out of fuel|steam caught|contaminated/i.test(card.querySelector('h1')?.textContent) ? 'fail' : 'pause';
  }
  // hydrogen and geothermal keep the last stage's label under the menu and the ending: empty it there, the next stage writes its own
  const forget = () => { const e = !chapters && !race && $('h')?.querySelector('.goal small'); if (e && e.textContent) e.textContent = ''; };
  const score = () => { if (race) { const r = window.__race; return r ? Math.max(r.side.S.R?.score || 0, r.side.W.R?.score || 0) : 0; } const e = $('pts') || $('h')?.querySelector('.score b'); return e ? +e.textContent.replace(/\D/g, '') || 0 : 0; };
  function check() {
    if (!row) return;
    const now = look(), was = JSON.stringify([row.on, row.s, row.fin]);
    if (now === 'menu' || now === 'end') forget();
    if (now === 'play') {
      if (ended) { row.end = 'again'; send(row); row = fresh(); row.on = 0; ended = false; if (!stageFromClick) stage = 0; }
      stageFromClick = false;
      row.on = 1;
      if (free) row.free = 1;
      else {
        if (!chapters && !race) { const m = $('h').querySelector('.goal small')?.textContent.match(/(?:المرحلة|Stage) (\d)/); if (m) stage = Math.max(stage, +m[1]); }
        row.s = Math.max(row.s, stage, 1);
      }
      row.sc = Math.max(row.sc, score());
    }
    if (now === 'end' && row.on && !ended) { ended = true; stage = 0; if (!row.free) { row.fin = 1; tell('finish', game); } row.sc = Math.max(row.sc, score()); }
    if (now === 'fail' && !wasFail) row.fail++;
    wasFail = now === 'fail';
    if (JSON.stringify([row.on, row.s, row.fin]) !== was) send(row);
  }
  let stageFromClick = false;
  addEventListener('click', e => {
    const b = e.target.closest?.('button');
    if (!b || !chapters) return;
    if (b.matches('#bSea,#eS,#eF,[data-i="s"],[data-i="f"]')) { free = true; stage = 0; stageFromClick = true; }
    else if (b.matches('#bStart,#bCont,#eA')) { free = false; stage = 1; stageFromClick = true; }
    else if (b.matches('#pCh [data-i]')) { free = false; stage = Math.max(stage, +b.dataset.i + 1); stageFromClick = true; }
  }, true);
  // a very quick tap on the menu, before the next check has seen it
  ['pointerdown', 'keydown', 'click'].forEach(n => addEventListener(n, () => { if (!race && $('h')?.querySelector('.title')) { titleSeen = true; forget(); } }, true));
  const begin = () => { row = fresh(); send(row); };
  const finish = why => { if (!row || row.end === why) return; check(); row.end = why; send(row); };
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, e => { last = Date.now(); if (e.repeat) return; if (row) row.tap++; tell('touch'); }, { passive: true, capture: true }));
  setInterval(check, 300);
  setInterval(() => { if (row && present() && look() === 'play') row.sec++; }, 1000);
  // the arcade calls this when someone goes back to the hall
  let left = false;
  window.trackEnd = why => { finish(why); left = true; };
  const away = () => { if (!left) finish('closed'); };
  addEventListener('pagehide', away);
  addEventListener('visibilitychange', () => { if (document.hidden) away(); else { last = Date.now(); if (row && !left) row.end = ''; } });
  begin();
  // no 3D graphics in this browser: say so instead of loading for ever
  addEventListener('DOMContentLoaded', () => {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) return gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (race) return; // the race shows its own message
    $('ld')?.remove();
    const d = Object.assign(document.createElement('div'), { textContent: english ? 'The game needs a recent browser with 3D graphics. Try the latest Chrome, Safari or Edge.' : 'تحتاج اللعبة إلى متصفح حديث يدعم الرسوم ثلاثية الأبعاد. جرب آخر إصدار من Chrome أو Safari أو Edge.' });
    d.style.cssText = 'position:fixed;inset:0;z-index:98;display:grid;place-items:center;padding:24px;background:#030918;color:#fff;font:700 24px/1.7 HNA,HN,Helvetica,sans-serif;text-align:center';
    document.body.append(d);
  });
  // opened by its own address, outside the arcade: a way to the other games, on the menus only, never over the controls
  if (!inside) addEventListener('DOMContentLoaded', () => {
    const a = Object.assign(document.createElement('a'), { href: (race ? '../' : '') + (english ? '../index.html?lang=en' : '../index.html'), textContent: english ? 'All games' : 'كل الألعاب' });
    a.style.cssText = 'position:fixed;z-index:99;left:calc(18px + env(safe-area-inset-left,0px));top:calc(16px + env(safe-area-inset-top,0px));display:flex;align-items:center;min-height:44px;padding:0 18px;border-radius:14px;background:rgba(3,9,24,.82);color:#fff;font:700 17px HNA,HN,Helvetica,sans-serif;text-decoration:none';
    document.body.append(a);
    const show = () => { a.hidden = look() === 'play' || look() === 'fail'; a.style.visibility = a.hidden ? 'hidden' : ''; };
    ['pointerdown', 'click', 'keydown'].forEach(n => a.addEventListener(n, e => e.stopPropagation()));
    show(); setInterval(show, 250);
  });
} else {
  // ---------- the arcade page ----------
  let hiddenAt = 0, open = '';
  const lang = () => document.documentElement.lang === 'en' ? 'en' : 'ar';
  const begin = () => { row = { k: 'visit', id: newId('v'), n: 0, t: Date.now(), d: device(), l: lang(), lc: 0, sec: 0, tap: 0, gs: [], fins: [], end: '', ver: VERSION }; };
  const finish = why => { if (!row) return; row.end = why; send(row); };
  const touch = () => { last = Date.now(); if (!row) begin(); row.tap++; };
  const add = (list, id) => { if (/^\w{1,20}$/.test(id) && !list.includes(id)) list.push(id); };
  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, e => { if (!e.repeat) touch(); }, { passive: true, capture: true }));
  addEventListener('message', e => {
    if (e.source !== document.querySelector('#player iframe')?.contentWindow) return;
    if (e.data?.arcade === 'touch') touch();
    if (e.data?.arcade === 'finish' && row) { add(row.fins, open); send(row); }
  });
  setInterval(() => {
    if (row && present()) row.sec++;
    // exhibition screen: someone walked away from the hall itself
    if (kiosk && row && !open && Date.now() - last > 105000) { finish('idle'); row = null; }
  }, 1000);
  window.Track = {
    // the name of the game's frame carries the visit, so the game's row can point to it
    frameName: () => { if (!row) begin(); return ['arcade', row.id, kiosk ? 'kiosk' : ''].join('|'); },
    opened(id) { if (!row) begin(); open = id; add(row.gs, id); send(row); },
    left(frame, why) { try { frame.contentWindow.trackEnd(why); } catch {} open = ''; setTimeout(resend, 4000); }, // closing the frame cuts off the sheet's answer: ask once more
    language() { if (row) { row.l = lang(); row.lc = 1; send(row); } },
    // exhibition screen: the last visitor is gone and the page is clean again; the next touch starts a new visit
    reset() { finish('idle'); row = null; },
  };
  const away = () => { hiddenAt = Date.now(); finish('closed'); };
  addEventListener('pagehide', away);
  addEventListener('visibilitychange', () => {
    if (document.hidden) return away();
    last = Date.now();
    if (row && !open && Date.now() - hiddenAt > 1800000) row = null; // back after half an hour: a new visit
    if (!row && !kiosk) begin();
    if (row) row.end = '';
  });
  // on the exhibition screen a visit starts with the first touch, elsewhere with the page itself
  if (!kiosk) addEventListener('DOMContentLoaded', () => { if (!row) begin(); send(row); });
}
}
