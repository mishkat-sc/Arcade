// Mishkat Arcade: welcome page and the frame that hosts the games. A game opens in the language chosen here.
{

const $ = s => document.querySelector(s);
const HANDS = ['pointerdown', 'pointermove', 'keydown', 'touchstart']; // signs that someone is there
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EASE = 'cubic-bezier(.77,0,.175,1)';
// Arabic, unless the visitor chose English before or the address says ?lang=en
const linked = new URLSearchParams(location.search).get('lang');
let lang = linked === 'en' ? 'en' : 'ar';
if (!linked) try { lang = localStorage.getItem('arcade-lang') === 'en' ? 'en' : 'ar'; } catch {}
const first = linked === 'en' ? 'en' : 'ar'; // the exhibition screen goes back to this one
const emblem = g => rings(`only ${[].concat(g.ring).join(' ')} ${g.move}`).replace('<svg', `<svg style="--c:${g.color}"`);
const bolt = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6z"/></svg>';
const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.8 4.8L19 7.5"/></svg>';
// a small sign for each game on the picker
const SIGN = {
  solar: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"/>',
  wind: '<path d="M12 11.2V21.5M9.5 21.5h5"/><circle cx="12" cy="9.6" r="1.6"/><path d="M12.4 8.1 13.4 2.6c.1-.6.9-.6 1 0l.2 4.9M13.5 10.3l4.9 2.6c.5.3.2 1.1-.4 1l-4.7-1.4M10.4 10.1 6.3 13.6c-.5.4-1.1-.2-.8-.7l2.7-4.1"/>',
  hydrogen: '<circle cx="7.4" cy="12" r="3.6"/><circle cx="16.6" cy="12" r="3.6"/><path d="M11 12h2"/><path d="M6.2 12h2.4M7.4 10.8v2.4M15.4 12h2.4M16.6 10.8v2.4"/>',
  geothermal: '<circle cx="12" cy="13" r="8.5"/><circle cx="12" cy="13" r="4.6"/><circle cx="12" cy="13" r="1.4" fill="currentColor"/><path d="M8.6 3.4c.6-.9.6-1.7 0-2.4M12 3.6c.6-.9.6-1.7 0-2.4M15.4 3.4c.6-.9.6-1.7 0-2.4"/>',
  race: '<path d="M12 3v18"/><circle cx="6.5" cy="9" r="2.8"/><path d="M6.5 3.4v1M6.5 13.6v1M1.6 9h1M10.4 9h-1"/><path d="M13.6 10.5c1.3-1.2 2.6-1.2 3.9 0s2.6 1.2 3.9 0M13.6 15c1.3-1.2 2.6-1.2 3.9 0s2.6 1.2 3.9 0"/><path d="M3 18.5h6"/>',
};
const NAVS = ['dock', 'cards', 'chips'];
// each game's colour on the picker: its sign always, the glass lens when it is the chosen game. The race is half sun, half wind.
const TINT = { solar: '#ffb83d', wind: '#4cc6ff', hydrogen: '#7aa6ff', geothermal: '#3fdc8a', race: '#ffb83d', race2: '#4cc6ff' };
const NAV = (q => NAVS.includes(q) ? q : 'dock')(new URLSearchParams(location.search).get('nav'));
document.body.classList.add('nav-' + NAV);

// ---------- words ----------
function speak() {
  const t = TEXT[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  $('#home').setAttribute('aria-label', t.home);
  $('#lang').textContent = t.lang;
  $('#lang').lang = lang === 'ar' ? 'en' : 'ar';
  GAMES.forEach(g => { g.btn.querySelector('b').textContent = g[lang].tab; });
  $('#dial').setAttribute('aria-label', t.pick);
  holdText(t.hold);
  boot?.words();
  if (cur >= 0) words();
  requestAnimationFrame(glide);
  reactor?.size();
  soundButton();
  lamp();
}
const holdText = s => document.querySelectorAll('#hold span').forEach(e => { e.textContent = s; });
function words() {
  const w = GAMES[cur][lang];
  $('#name').textContent = w.name;
  $('#name').classList.toggle('long', w.name.length > 16);
  $('#text').textContent = w.text;
  record();
}
// under the story of a finished game: its stars and best score, and a word for the one who finished all five
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>';
function record() {
  const g = GAMES[cur], e = $('#record'), v = g?.finished() ? +g.best() || 0 : 0, n = 1 + g.stars.filter(s => v >= s).length;
  e.hidden = !v;
  if (!v) return;
  e.innerHTML = `<span class="st" role="img" aria-label="${n}/3">${STAR.repeat(3)}</span><span>${TEXT[lang].best} <b>${Math.round(v).toLocaleString('en-US')}</b></span>${GAMES.every(x => x.finished()) ? `<em>${TEXT[lang].all}</em>` : ''}`;
  e.querySelectorAll('svg').forEach((s, i) => s.classList.toggle('on', i < n));
}
// a finished game keeps a tick beside its word on the dial
function lamp() {
  if (cur >= 0) record();
  GAMES.forEach(g => { const d = g.finished(); g.btn.classList.toggle('done', d); g.btn.setAttribute('aria-label', g[lang].tab + (d ? `، ${TEXT[lang].done}`.replace('،', lang === 'ar' ? '،' : ',') : '')); });
}

// ---------- the reactor: one core that becomes each energy ----------
const root = document.documentElement, reactor = makeReactor($('#gl'), calm);
let cur = -1, charge = 0, down = false, dead = false, drag = null;
GAMES.forEach((g, i) => {
  g.btn = document.createElement('button');
  g.btn.type = 'button';
  g.btn.style.setProperty('--k', g.color);
  g.btn.style.setProperty('--tint', TINT[g.id] || g.color);
  g.btn.style.setProperty('--tint2', TINT[g.id + '2'] || TINT[g.id] || g.color);
  g.btn.dataset.g = g.id;
  g.btn.innerHTML = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ink-${g.id}" x1="0" x2="1"><stop offset=".5" style="stop-color:var(--tint)"/><stop offset=".5" style="stop-color:var(--tint2)"/></linearGradient></defs>${SIGN[g.id] || ''}</svg><img class="pic" src="assets/images/thumb-${g.id}.webp" alt="" draggable="false" width="96" height="96" decoding="async" loading="lazy"><span><b></b>${tick}</span><i></i>`;
  if (NAV !== 'dock') g.btn.classList.add('glass');
  g.btn.onclick = () => pick(i);
  $('#dial').append(g.btn);
});
// the picker's glass: one bar with a sliding lens, or glass on each game; arrows and a counter for the chips
const dial = $('#dial'), lens = Object.assign(document.createElement('span'), { className: 'lens' });
lens.setAttribute('aria-hidden', 'true');
if (NAV === 'dock') { dial.classList.add('glass'); dial.prepend(lens); }
const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const arrows = [-1, 1].map(n => { const a = Object.assign(document.createElement('button'), { type: 'button', className: 'arrow glass', innerHTML: n < 0 ? chevron : chevron.replace('M15 5l-7 7 7 7', 'M9 5l7 7-7 7') }); a.onclick = () => step(n); return a; });
if (NAV === 'chips') { dial.prepend(arrows[0]); dial.append(arrows[1]); }
const count = Object.assign(document.createElement('div'), { id: 'count' }); document.querySelector('main').append(count);
function glide() {
  if (cur < 0) return;
  const b = GAMES[cur].btn;
  if (NAV === 'dock') {
    lens.style.width = b.offsetWidth + 'px'; lens.style.transform = `translateX(${b.offsetLeft}px)`;
    ['--tint', '--tint2'].forEach(v => lens.style.setProperty(v, b.style.getPropertyValue(v)));
  }
  count.textContent = lang === 'ar' ? `اللعبة ${cur + 1} من ${GAMES.length}` : `Game ${cur + 1} of ${GAMES.length}`;
  root.style.setProperty('--dialh', dial.offsetHeight + 'px');
  arrows[0].setAttribute('aria-label', lang === 'ar' ? 'اللعبة السابقة' : 'Previous game');
  arrows[1].setAttribute('aria-label', lang === 'ar' ? 'اللعبة التالية' : 'Next game');
  arrows.forEach(a => { a.firstChild.style.transform = lang === 'ar' ? 'scaleX(-1)' : ''; });
}
addEventListener('resize', () => requestAnimationFrame(glide));
if (window.ResizeObserver) new ResizeObserver(() => glide()).observe(dial);
document.fonts?.ready.then(glide);
$('#hold').innerHTML = `${bolt}<span></span><div aria-hidden="true">${bolt}<span></span></div>`;

// ---------- gameplay behind everything: one layer per game, a still and the film that starts from it ----------
const shots = $('.shots'), upright = matchMedia('(max-aspect-ratio:1/1)');
// ---------- the gate: the first touch of every visit ----------
// Phones and browsers may refuse to start a film or a sound before the visitor has touched the page (iPhones in Low Power
// Mode refuse even silent films). So the visit begins with one button, «تصفح الألعاب»: while the first game's clip downloads
// the button fills, and the touch on it starts the film and the music together. After it, nothing waits for a touch again.
const boot = (() => {
  const el = Object.assign(document.createElement('div'), { id: 'boot' });
  // the games page's own 3D rings turn above the frosted film (the core inside them waits); the Mishkat logo keeps its corner
  el.innerHTML = '<div class="gw"><p class="gt"></p><p class="gs"></p><button type="button" class="gb glass" disabled><span class="gf"></span><b></b></button></div><button type="button" class="gl glass"></button>';
  const fog = Object.assign(document.createElement('div'), { id: 'fog' });
  document.body.append(fog, el);
  const btn = el.querySelector('.gb');
  let done = false, ready = false, shown = !/^#(solar|wind|hydrogen|geothermal|race)$/.test(location.hash);
  if (!shown) { el.style.display = 'none'; fog.style.display = 'none'; } else { document.body.classList.add('gated'); reactor?.only(true); }
  const words = () => {
    el.querySelector('.gt').textContent = TEXT[lang].title;
    el.querySelector('.gs').textContent = TEXT[lang].lead;
    el.setAttribute('aria-label', TEXT[lang].title);
    btn.querySelector('b').textContent = ready ? (lang === 'ar' ? 'تصفح الألعاب' : 'Explore the games') : (lang === 'ar' ? 'لحظات' : 'One moment');
    btn.setAttribute('aria-label', btn.querySelector('b').textContent);
    el.querySelector('.gl').textContent = TEXT[lang].lang;
  };
  const b = {
    el,
    get done() { return done; },
    get ready() { return ready; },
    // progress of the first clip fills the button from its start side
    show() {
      small();
      if (ready) return;
      const c = CLIPS[clipName(GAMES[Math.max(cur, 0)])];
      const p = c?.url ? 1 : c?.size ? Math.min(1, c.got / c.size) : 0;
      btn.style.setProperty('--p', p.toFixed(3));
      if (p >= 1) b.open();
    },
    // the first clip is in (or 6 s have passed): the button can be pressed
    open() { if (ready) return; ready = true; btn.disabled = false; btn.style.setProperty('--p', 1); el.classList.add('ready'); words(); queue(); tunes(GAMES[cur]); if (!shown) b.end(); },
    // the touch: film and music start inside it, then the gate leaves
    end() {
      if (done) return; done = true;
      el.classList.add('gone'); fog.classList.add('gone'); document.body.classList.remove('gated'); reactor?.only(false);
      setTimeout(() => { if (done) { el.style.display = 'none'; fog.style.display = 'none'; } }, 900);
      wake(); music(); queue(); small();
    },
    // the exhibition screen brings the gate back for the next visitor
    again() { done = false; shown = true; el.style.display = fog.style.display = ''; void el.offsetWidth; el.classList.remove('gone'); fog.classList.remove('gone'); document.body.classList.add('gated'); reactor?.only(true); words(); if (ready) el.classList.add('ready'); },
    words,
  };
  btn.addEventListener('click', () => { if (ready) b.end(); });
  el.querySelector('.gl').addEventListener('click', () => $('#lang').click()); // the language can be chosen before entering
  setTimeout(() => b.open(), 6000); // a slow line: the button works anyway, the film then streams
  // after the gate, a tiny glass ring at the top shows the other clips arriving, and leaves when all are in
  const dot = Object.assign(document.createElement('div'), { id: 'fetchdot', className: 'glass' });
  dot.setAttribute('aria-hidden', 'true');
  dot.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="14"/><circle class="p" cx="18" cy="18" r="14" pathLength="100"/></svg>';
  document.body.append(dot);
  function small() {
    const names = GAMES.map(clipName), all = names.length;
    const have = names.filter(n => CLIPS[n]?.url).length, part = names.reduce((a, n) => a + (CLIPS[n]?.url ? 1 : CLIPS[n]?.size ? Math.min(1, CLIPS[n].got / CLIPS[n].size) : 0), 0);
    dot.style.setProperty('--p', (part / all * 100).toFixed(1));
    dot.classList.toggle('on', done && have < all && !names.some(n => CLIPS[n]?.failed));
  }
  return b;
})();
// every touch also makes sure the shown film runs: a film the browser held back starts at the first touch, wherever it lands
function wake() { const g = GAMES[cur]; if (!g || open || calm) return; if (!g.film.getAttribute('src')) load(g); if (g.film.paused) g.film.play().catch(() => {}); }
['pointerdown', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, wake, { passive: true, capture: true }));
GAMES.forEach(g => {
  // the first game's picture and film were already started by the page itself (see index.html); they are used as they are
  const early = window.__early?.id === g.id ? window.__early : null;
  g.layer = early?.layer || document.createElement('div');
  g.still = early?.still || Object.assign(new Image(), { alt: '' });
  g.film = early?.film || Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none' });
  if (early) g.shot = early.shot;
  g.film.tabIndex = -1;
  g.film.setAttribute('muted', ''); g.film.setAttribute('playsinline', '');
  g.film.addEventListener('playing', () => { g.film.classList.add('on'); near(g); });
  if (!early) { g.layer.append(g.still, g.film); shots.append(g.layer); }
  else if (!g.film.paused && g.film.readyState > 2) { g.film.classList.add('on'); }
});
// ---------- the clips are downloaded whole, one after another: the shown game first, then its neighbours, then the rest.
// A downloaded clip plays from memory, so changing games never waits for the internet.
const CLIPS = {}; // name -> { url (blob), got (bytes), size, wait (promise) }
let fetching = null;
// the first clip, already downloading since index.html, is known from the start so it is never fetched a second time
if (window.__early?.clip) CLIPS[window.__early.shot] = window.__early.clip;
const clipName = g => g.id + (upright.matches ? '-tall' : '');
function clip(name) {
  if (CLIPS[name]) return CLIPS[name].wait;
  const c = CLIPS[name] = { got: 0, size: 0 };
  c.wait = (async () => {
    const r = await fetch(`assets/video/${name}.mp4`);
    if (!r.ok) throw new Error(r.status);
    c.size = +r.headers.get('content-length') || 0;
    let blob;
    if (r.body && c.size) {
      const rd = r.body.getReader(), parts = [];
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); c.got += value.length; boot.show(); }
      blob = new Blob(parts, { type: 'video/mp4' });
    } else blob = await r.blob();
    c.url = URL.createObjectURL(blob);
    setTimeout(() => boot.show(), 0);
    GAMES.forEach(g => { if (g.shot === name && !g.film.src.startsWith('blob:')) use(g, c.url); });
    return c.url;
  })().catch(e => { delete CLIPS[name]; throw e; });
  return c.wait;
}
// a downloaded clip replaces the address it was streaming from, only if it has not started yet (no jump in a running film)
function use(g, url) {
  if (g.film.classList.contains('on') && !g.film.paused) return;
  g.film.src = url; g.film.preload = 'auto';
  if (GAMES[cur] === g) roll();
}
// the queue: the shown game, then the next and the one before, then the others; one download at a time
function queue() {
  if (fetching || cur < 0 || !boot.ready) return; // nothing competes with the first clip while the page starts
  const n = GAMES.length, order = [0, 1, n - 1, 2, n - 2].map(d => GAMES[(cur + d) % n]);
  const streaming = g => g.film.getAttribute('src') && !g.film.src.startsWith('blob:'); // already coming by itself
  const next = order.find(g => !CLIPS[clipName(g)]?.url && !CLIPS[clipName(g)]?.failed && !(g === GAMES[cur] && streaming(g)));
  if (!next) return;
  const name = clipName(next);
  fetching = clip(name).catch(() => { CLIPS[name] = { failed: 1 }; }).finally(() => { fetching = null; queue(); });
}
function load(g) {
  const name = clipName(g);
  if (g.shot !== name) {
    g.shot = name;
    g.film.classList.remove('on');
    g.still.src = `assets/images/${name}.jpg`;
    if (CLIPS[name]?.url) g.film.src = CLIPS[name].url;
    else if (!g.film.getAttribute('src')?.endsWith(`/${name}.mp4`)) g.film.removeAttribute('src');
  }
  // the shown game plays at once from its address if its clip is not in memory yet: a film starts long before it is all downloaded
  // (a clip that is already downloading is awaited instead, so it never comes twice; after the gate a slow one streams)
  const coming = CLIPS[name] && !CLIPS[name].url && !CLIPS[name].failed;
  if (GAMES[cur] === g && !g.film.getAttribute('src') && (!coming || boot.done)) { g.film.src = `assets/video/${name}.mp4`; g.film.preload = 'auto'; }
  queue();
}
// once a film runs, fetch the games on both sides of it, so the next change is immediate
function near(g) { const i = GAMES.indexOf(g), n = GAMES.length; [1, n - 1].forEach(d => load(GAMES[(i + d) % n])); queue(); }
const roll = () => { if (!calm && !open && cur >= 0) GAMES[cur].film.play().catch(() => {}); };
const rest = () => GAMES.forEach(g => g.film.pause());
upright.addEventListener('change', () => { GAMES.forEach(g => { if (g.shot) load(g); }); roll(); queue(); });

// ---------- changing the energy: its world opens out of the core, everything travels the same way ----------
const OUT = 'cubic-bezier(.22,.8,.24,1)';
let soft = false; // can this browser animate the soft edge of the opening?
try { CSS.registerProperty({ name: '--open', syntax: '<percentage>', inherits: false, initialValue: '0%' }); soft = CSS.supports('mask-image', 'linear-gradient(#000,#000)') || CSS.supports('-webkit-mask-image', 'linear-gradient(#000,#000)'); } catch {}
let top = 0, talk = [];
const move = (list, el, frames, o) => { const a = el.animate(frames, { easing: OUT, fill: 'both', ...o }); list.push(a); return a; };
function pick(i, way) {
  if (i === cur || down) return;
  const g = GAMES[i], from = GAMES[cur], n = GAMES.length;
  // way: 1 to the next energy, -1 to the one before. The dial takes the short way round.
  way ??= from ? (((i - cur + n) % n) <= n / 2 ? 1 : -1) : 0;
  const side = way * (lang === 'ar' ? -1 : 1); // the next one comes from the reading direction's end
  cur = i;
  if (from) window.OfflineHelp?.warm(g.file.replace(/index\.html$/, '')); // a head start on the game the visitor chose to look at
  reactor?.pick(i, side);
  GAMES.forEach(o => { o.btn.setAttribute('aria-pressed', o === g); });
  glide();
  tunes(g);
  // worlds that are still opening keep opening underneath, so quick steps never show a gap
  talk.forEach(a => a.cancel()); talk = [];
  g.run?.forEach(a => a.cancel()); g.run = [];
  g.layer.classList.add('on');
  load(g);
  g.layer.style.zIndex = ++top;
  if (from && g.film.readyState) g.film.currentTime = 0; // the very first film keeps running from where it started
  roll();
  music();
  root.style.setProperty('--c', g.color); root.style.setProperty('--on', g.on);
  if (!from) return words();
  const settle = () => { if (GAMES[cur] !== g) return; GAMES.forEach(o => { if (o !== g) { o.layer.classList.remove('on', 'opens'); o.run?.forEach(a => a.cancel()); o.run = []; o.film.pause(); } }); };
  if (calm) { move(g.run, g.layer, { opacity: [0, 1] }, { duration: 250 }).onfinish = settle; return words(); }
  const { x, y } = reactor?.centre() || { x: innerWidth / 2, y: innerHeight / 2 };
  g.layer.style.setProperty('--ox', x + 'px'); g.layer.style.setProperty('--oy', y + 'px');
  g.layer.classList.toggle('opens', soft);
  const reveal = move(g.run, g.layer, soft ? { '--open': ['0%', '135%'] } : { opacity: [0, 1] }, { duration: 1250, easing: 'cubic-bezier(.5,.05,.2,1)' });
  reveal.onfinish = () => { g.layer.classList.remove('opens'); settle(); };
  move(g.run, g.still, { transform: [`translateX(${side * 7}%) scale(1.22)`, 'none'] }, { duration: 1700 });
  move(g.run, g.film, { transform: [`translateX(${side * 7}%) scale(1.22)`, 'none'] }, { duration: 1700 });
  if (!from.run?.some(a => a.playState === 'running')) [from.still, from.film].forEach(e => move(from.run ||= [], e, { transform: ['none', `translateX(${side * -6}%) scale(1.12)`] }, { duration: 1300, fill: 'none' }));
  // the words leave one way and arrive from the other, the name first
  const parts = [$('#name'), $('#text')];
  parts.forEach((e, k) => {
    move(talk, e, { opacity: [1, 0], transform: ['none', `translateX(${side * -44}px)`] }, { duration: 260, delay: k * 40, easing: 'cubic-bezier(.5,0,.8,.4)' });
  });
  setTimeout(() => {
    if (GAMES[cur] !== g) return;
    words();
    parts.forEach((e, k) => move(talk, e, { opacity: [0, 1], transform: [`translateX(${side * 64}px)`, 'none'] }, { duration: 760, delay: k * 90 }));
  }, 310);
}

// ---------- each game's own sound, from the game itself ----------
// assets/sounds/<id>.js puts { loop: seconds, mp3 } in SOUNDS. It loads after the first touch: browsers keep a page silent until then.
const SOUNDS = window.SOUNDS = {}, LOUD = .8, EDGE = .25; // EDGE: the loop's own sound repeats this long on both sides of it
let sound = true, ax = null;
try { sound = localStorage.getItem('arcade-sound') !== 'off'; } catch {}
function music() {
  if (!ax) {
    if (!sound || open || !navigator.userActivation?.hasBeenActive) return;
    ax = new (window.AudioContext || window.webkitAudioContext)();
  }
  const want = sound && !open && !document.hidden ? GAMES[cur] : null;
  if (want && ax.state !== 'running') ax.resume().catch(() => {});
  GAMES.forEach(g => {
    if (g === want) return play(g);
    if (!g.src) return;
    g.vol.gain.setTargetAtTime(0, ax.currentTime, .22); g.src.stop(ax.currentTime + 1.4); g.src = null;
  });
  clearTimeout(music.nap);
  if (!want) music.nap = setTimeout(() => ax.suspend(), 1500);
}
function play(g) {
  if (g.src) return;
  if (!g.tune) return SOUNDS[g.id]?.mp3 ? decode(g) : fetchTune(g);
  g.vol = ax.createGain(); g.vol.gain.value = 0; g.vol.connect(ax.destination);
  g.src = Object.assign(ax.createBufferSource(), { buffer: g.tune, loop: true, loopStart: EDGE, loopEnd: EDGE + SOUNDS[g.id].loop });
  g.src.connect(g.vol); g.src.start(0, EDGE);
  g.vol.gain.setTargetAtTime(LOUD, ax.currentTime, .4);
}
// the music files are fetched as soon as a game is shown, before any touch; the first touch then only has to start them
function fetchTune(g) {
  if (g.asked || !boot.ready) return; // the first clip goes first
  g.asked = true;
  document.body.append(Object.assign(document.createElement('script'), {
    src: `assets/sounds/${g.id}.js`,
    onerror: () => { g.asked = false; },
    onload: () => { if (ax) decode(g); },
  }));
}
function decode(g) {
  if (g.tune || g.decoding || !ax || !SOUNDS[g.id]?.mp3) return;
  g.decoding = true;
  ax.decodeAudioData(Uint8Array.from(atob(SOUNDS[g.id].mp3), c => c.charCodeAt(0)).buffer, b => { g.tune = b; SOUNDS[g.id].mp3 = ''; music(); }, () => { g.decoding = false; });
}
// the shown game first, then its two neighbours
function tunes(g) {
  const i = GAMES.indexOf(g), n = GAMES.length;
  if (!boot.ready) return; // the first clip goes first; the gate asks again when it is in
  fetchTune(g);
  setTimeout(() => [1, n - 1].forEach(d => fetchTune(GAMES[(i + d) % n])), 1200);
}
['pointerup', 'keydown', 'touchend', 'click'].forEach(n => addEventListener(n, () => { if (sound && !open && ax?.state !== 'running') music(); }, { passive: true }));
document.addEventListener('visibilitychange', () => { music(); if (document.hidden) rest(); else roll(); });
const horn = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500l4.5 4v-13l-4.5 4z"/>${on ? '<path d="M15.5 9.200a4 4 0 0 1 0 5.600M18 6.700a7.5 7.5 0 0 1 0 10.6"/>' : '<path d="m16 9.5 5 5M21 9.500l-5 5"/>'}</svg>`;
function soundButton() { $('#sound').innerHTML = horn(sound); $('#sound').setAttribute('aria-label', TEXT[lang].sound); $('#sound').setAttribute('aria-pressed', sound); }
$('#sound').onclick = () => { sound = !sound; try { localStorage.setItem('arcade-sound', sound ? 'on' : 'off'); } catch {} soundButton(); music(); };
// the games keep the same setting: a game muted from inside comes back to a muted hall
function hear() { try { sound = localStorage.getItem('arcade-sound') !== 'off'; } catch {} soundButton(); }

// press and hold: the core tightens, the room sharpens into the game, then the game opens
const hold = $('#hold');
let hint = 0;
const press = on => { if (dead || open) return; down = on; };
const release = () => {
  if (down && charge < .3) {
    // the button keeps its width while its words change, so it stays under the finger
    clearTimeout(hint); hold.style.minWidth = hold.offsetWidth + 'px'; holdText(TEXT[lang].more);
    hint = setTimeout(() => { holdText(TEXT[lang].hold); hold.style.minWidth = ''; }, 1800);
  }
  press(false);
};
hold.addEventListener('pointerdown', e => { if (e.button) return; hold.setPointerCapture(e.pointerId); press(true); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => hold.addEventListener(n, release));
const keys = e => e.key === 'Enter' || e.key === ' ';
hold.addEventListener('keydown', e => { if (keys(e)) { e.preventDefault(); if (!e.repeat) press(true); } });
hold.addEventListener('keyup', e => { if (keys(e)) { e.preventDefault(); release(); } });
hold.addEventListener('blur', release);
hold.addEventListener('contextmenu', e => e.preventDefault());
// screen readers and switches can only click: open at once
hold.addEventListener('click', e => { if (e.detail === 0) launch(); });
function launch() {
  if (dead || open) return;
  dead = true; down = false;
  go(GAMES[cur], reactor?.centre() || { x: innerWidth / 2, y: innerHeight / 2 });
}

// turn the core with a finger; a long swipe moves to the next energy
// a swipe works from anywhere on the welcome page: the core, the words, the picker. Only the start button and the corner buttons keep their own touch.
const cv = $('#gl');
let swiped = 0;
addEventListener('pointerdown', e => {
  if (open || drag || e.button || e.target.closest('.tools,#idle,#player')) return;
  drag = { id: e.pointerId, x: e.clientX, from: e.clientX, y: e.clientY, t: performance.now(), hold: !!e.target.closest('#hold') };
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  // a finger that slides sideways off the start button is a swipe, not a press: the button lets go quietly
  if (drag.hold) { if (Math.abs(e.clientX - drag.from) > 18) { drag.hold = false; down = false; } else return; }
  reactor?.turn(e.clientX - drag.x); drag.x = e.clientX;
});
addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) drag = null; });
addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.from, dy = e.clientY - drag.y, ms = performance.now() - drag.t;
  drag = null;
  const far = Math.abs(dx) > Math.max(44, Math.min(110, innerWidth * .12)), flick = Math.abs(dx) > 28 && Math.abs(dx) / ms > .45;
  if ((far || flick) && Math.abs(dx) > Math.abs(dy) * 1.25) { swiped = performance.now(); step(dx * (lang === 'ar' ? 1 : -1) > 0 ? 1 : -1); }
});
// a swipe that began on a game's name must not also choose that game
addEventListener('click', e => { if (performance.now() - swiped < 400 && e.target.closest('#dial')) { e.stopPropagation(); e.preventDefault(); } }, true);
const step = n => pick((cur + n + GAMES.length) % GAMES.length, n);
addEventListener('keydown', e => { if (open || !/^Arrow(Left|Right)$/.test(e.key)) return; step((e.key === 'ArrowLeft') === (lang === 'ar') ? 1 : -1); });

let before = 0;
function tickFrame(now) {
  requestAnimationFrame(tickFrame);
  const dt = Math.min(.05, (now - (before || now)) / 1000);
  before = now;
  if (open || document.hidden) return;
  charge = down ? Math.min(1, charge + dt / 1.25) : Math.max(0, charge - dt * 2.6);
  hold.style.setProperty('--p', charge.toFixed(3));
  document.body.classList.toggle('charging', charge > .12);
  shots.style.transform = charge ? `scale(${1 + charge * .08})` : '';
  if (charge >= 1) launch();
  reactor?.draw(dt, charge, !!drag);
}

// the logo rings open from the scientist outwards and the next world appears inside them
function ringSweep(x, y, reach, ms) {
  const el = document.createElement('div');
  el.id = 'iris';
  el.innerHTML = rings();
  document.body.append(el);
  const s = el.querySelector('svg');
  s.style.left = x + 'px'; s.style.top = y + 'px';
  // the inner edge of the smallest ring (112 of 470 units on a 50 px half width) rides on the edge of the opening circle
  const k = reach / (50 * 112 / 470);
  s.animate([{ transform: 'scale(0) rotate(-120deg)' }, { transform: `scale(${k}) rotate(0deg)` }], { duration: ms, easing: EASE }).onfinish = () => el.remove();
}

// ---------- a game in its frame ----------
let open = null, frame = null, closing = null, watch = 0, late = 0, why = 'hall'; // late: the timer of the slow internet line; why: how the game was left, for the tracker
const player = $('#player'), page = [$('main')];
const waitLine = k => { $('#wait span').textContent = TEXT[lang][k]; };
function enter(g, from) {
  if (open) return;
  closing?.();
  open = g;
  music();
  page.forEach(e => { e.inert = true; });
  const start = () => {
    player.hidden = false;
    rest();
    $('#wait').classList.remove('gone');
    $('#waitRings').innerHTML = emblem(g);
    $('#wait b').textContent = g[lang].name;
    waitLine('loading');
    late = setTimeout(waitLine, 12000, 'slow');
    frame = Object.assign(document.createElement('iframe'), { src: g.file + (lang === 'en' ? '?lang=en' : ''), title: g[lang].name, allow: 'autoplay *; fullscreen *; gamepad *', name: Track.frameName() });
    Track.opened(g.id);
    frame.onload = () => {
      clearTimeout(late);
      // no page behind the frame: the browser shows its own error there, so say it in our words (a page opened by double click never lets us look)
      if (location.protocol !== 'file:' && !frame.contentDocument) return waitLine('failed');
      // hydrogen and geothermal keep loading after their file arrives (#ld): stay on this screen until they are ready
      const mine = frame, since = Date.now(), ready = () => {
        if (frame !== mine) return;
        let busy = false;
        try { busy = !!mine.contentDocument.getElementById('ld'); } catch {}
        if (busy && Date.now() - since < 30000) setTimeout(ready, 100);
        else $('#wait').classList.add('gone');
      };
      ready();
      frame.contentWindow.focus();
      // a replaced game file may have lost its tracker line: add it here (works from a web address)
      try { const w = mine.contentWindow, d = mine.contentDocument; if (!w.trackEnd) d.body.append(Object.assign(d.createElement('script'), { src: '../js/track.js' })); } catch {}
      try { HANDS.forEach(n => frame.contentWindow.addEventListener(n, touched, { passive: true, capture: true })); } catch {}
    };
    player.prepend(frame);
    watch = setInterval(menus, 250);
  };
  if (calm || !from) return start();
  const { x, y } = from, reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.02;
  ringSweep(x, y, reach, 1000);
  player.hidden = false; $('#wait').classList.remove('gone'); $('#waitRings').innerHTML = emblem(g); $('#wait b').textContent = g[lang].name; waitLine('loading');
  player.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${reach}px at ${x}px ${y}px)` }], { duration: 1000, easing: EASE }).onfinish = () => { if (open === g) start(); };
}
// "All games" shows on a game's own menus and hides while someone plays, so it never covers the controls
function menus() {
  let show = true;
  // opened by double click the browser hides the game from this page: use a small button that stays clear of the controls
  $('#home').classList.toggle('small', !frame?.contentDocument && $('#wait').classList.contains('gone'));
  try {
    const d = frame.contentDocument, has = (id, off) => { const e = d.getElementById(id); return !!e && !e.classList.contains(off); };
    const race = frame.contentWindow.__race;
    if (race) show = race.state !== 'race' && race.state !== 'count';
    else if (d.getElementById('pause')) show = has('title', 'gone') || has('pause', 'off') || has('end', 'off') || !d.getElementById('lost').hidden;
    else if (d.getElementById('h')) show = !!d.querySelector('#ld, #h .title, #h .end');
  } catch {}
  $('#home').classList.toggle('off', !show);
}
// the way back mirrors the way in: the game dims, then its circle closes into the core
function shut(old) {
  const { x, y } = reactor?.centre() || { x: innerWidth / 2, y: innerHeight / 2 }, runs = [];
  closing = () => { closing = null; runs.forEach(a => a.cancel()); old?.remove(); player.hidden = true; player.classList.remove('closing'); };
  if (calm || !old || document.hidden) return closing();
  const done = closing, reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.02;
  player.classList.add('closing');
  const dim = old.animate({ opacity: [1, 0] }, { duration: 220, easing: 'ease-in', fill: 'both' });
  runs.push(dim);
  dim.onfinish = () => {
    if (closing !== done) return;
    old.remove();
    const shrink = player.animate([{ clipPath: `circle(${reach}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }], { duration: 620, easing: EASE, fill: 'both' });
    runs.push(shrink);
    shrink.onfinish = () => { if (closing === done) done(); };
  };
}
function leave() {
  if (!open) return;
  const g = open;
  open = null;
  clearInterval(watch);
  clearTimeout(late);
  if (frame) Track.left(frame, why);
  why = 'hall';
  shut(frame); frame = null;
  page.forEach(e => { e.inert = false; });
  lamp();
  dead = false; charge = 0;
  hear();
  roll();
  music();
  hold.focus({ preventScroll: true });
}
// every game has an address: #solar, #wind, #hydrogen, #geothermal (and its own file in games/)
let pressed = null;
function route() {
  const g = GAMES.find(g => '#' + g.id === location.hash);
  if (g) { pick(GAMES.indexOf(g)); enter(g, pressed); } else leave();
  pressed = null;
}
const go = (g, from) => { pressed = from; location.hash = g.id; };
$('#home').onclick = () => { location.hash = 'games'; };
$('#lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem('arcade-lang', lang); } catch {} if (linked && !kiosk) history.replaceState(null, '', location.pathname + location.hash); speak(); Track.language(); };
addEventListener('hashchange', route);
addEventListener('focus', lamp);

// ---------- exhibition screen: open the page as #kiosk ----------
// after 90 quiet seconds it asks, then clears the last visitor's progress and goes back to the start
// the address keeps ?kiosk, so a reload in the middle of a game is still an exhibition screen
const kiosk = location.hash === '#kiosk' || /[?&]kiosk\b/.test(location.search);
if (kiosk) try { const q = new URLSearchParams(location.search); q.delete('kiosk'); history.replaceState(null, '', location.pathname + '?' + (q.size ? q + '&' : '') + 'kiosk' + (location.hash === '#kiosk' ? '' : location.hash)); } catch {}
let last = Date.now(), asked = 0;
const pad = () => { try { return [...navigator.getGamepads()].some(p => p && (p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > .35))); } catch { return false; } };
// anything the last visitor left behind, also a half finished game
const used = () => { try { return !sound || Object.keys(localStorage).some(k => k.startsWith('mishkat-')); } catch { return false; } };
function touched() { last = Date.now(); asked = 0; if (!$('#idle').hidden) { $('#idle').hidden = true; frame?.contentWindow.focus(); } }
if (kiosk) {
  addEventListener('contextmenu', e => e.preventDefault());
  HANDS.forEach(n => addEventListener(n, touched, { passive: true, capture: true }));
  setInterval(() => {
    if (frame && !frame.contentDocument && $('#wait').classList.contains('gone')) return touched(); // opened by double click: touches in the game cannot be seen, so never interrupt
    if (pad()) return touched();
    if (Date.now() - last < 90000 || (!open && cur === 0 && lang === first && !used())) return;
    if (open && !asked) asked = Date.now();
    const left = open ? 15 - Math.floor((Date.now() - asked) / 1000) : 0;
    if (left > 0) { $('#idle').hidden = false; $('#idle p').textContent = TEXT[lang].leave(left); return; }
    if (open) { why = 'idle'; location.hash = 'games'; }
    touched();
    lang = first;
    // wait until the game's frame is gone, so it cannot save again after the clearing
    setTimeout(() => {
      try { Object.keys(localStorage).filter(k => k.startsWith('mishkat-') || k === 'arcade-lang' || k === 'arcade-sound').forEach(k => localStorage.removeItem(k)); } catch {}
      Track.reset();
      hear(); music();
      speak();
      pick(0);
      boot.again(); // the next visitor starts at the gate
    }, 500);
  }, 1000);
}
$('#idle button').onclick = touched;

speak();
pick(Math.max(0, GAMES.findIndex(g => '#' + g.id === location.hash)));
{ const f = GAMES[cur].film; if (!f.paused && f.readyState > 2) f.classList.add('on'); }
// the first clip may have started downloading in index.html before this script: it joins the list of clips here
{ const e = window.__early; if (e?.clip) { e.clip.wait.then(() => boot.show(), () => { delete CLIPS[e.shot]; boot.open(); }); e.clip.tick = () => boot.show(); boot.show(); } else boot.open(); }
boot.words();
route();
requestAnimationFrame(tickFrame);

// ---------- a hint for a new visitor: the picker shivers once and says that it can be swiped ----------
const hand = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h6M3 12l2.5-2.5M3 12l2.5 2.5M21 12h-6M21 12l-2.5-2.5M21 12l-2.5 2.5"/><circle cx="12" cy="12" r="2.2"/></svg>';
const tip = Object.assign(document.createElement('div'), { id: 'hint', className: 'glass' });
tip.setAttribute('aria-hidden', 'true');
document.querySelector('main').append(tip);
let tipT = 0;
function showHint() {
  clearTimeout(tipT);
  tipT = setTimeout(() => {
    if (open || cur < 0) return;
    tip.innerHTML = hand + `<span>${lang === 'ar' ? 'اسحب أو اختر لعبة من الخمس' : 'Swipe or pick one of the five games'}</span>`;
    glide(); tip.classList.add('on'); dial.classList.remove('wiggle'); void dial.offsetWidth; dial.classList.add('wiggle');
    tipT = setTimeout(() => tip.classList.remove('on'), 6500);
  }, 2200);
}
// the hint is kept but switched off (asked on 26 Dec 2026); call showHint() to bring it back
const quiet = () => { clearTimeout(tipT); tip.classList.remove('on'); };
['pointerdown', 'keydown'].forEach(n => addEventListener(n, quiet, { passive: true }));
}
