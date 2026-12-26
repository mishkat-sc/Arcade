let inp = { steer: 0, brake: 0, jump: false, boost: false, taps: [], aimX: 0, aimY: 0, touch: false, any: 0, drag: null, enabled: true, press: false };
const K = {}, st = { jx: 0, jy: 0, jump: false, boost: false };
const born = [];
let now = 0;
const tap = n => { inp.any++; if (n == 'B')
    return; inp.taps.push(n); born.push(now); };
const take = n => { const i = inp.taps.indexOf(n); if (i < 0)
    return false; inp.taps.splice(i, 1); born.splice(i, 1); return true; };
const flush = () => { inp.taps.length = born.length = 0; };
const ED = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', ArrowDown: 'D', KeyS: 'D', KeyE: 'T', KeyQ: 'T', Space: 'J', Enter: 'OK', ShiftLeft: 'B', ShiftRight: 'B', Escape: 'P', KeyP: 'P' };
function noZoom(root) {
    const o = { passive: false, capture: true }, stop = e => { if (e.cancelable)
        e.preventDefault(); }, menu = t => t.closest && t.closest('#title,#pause,#end,#lost,#dlg,#sky,#bPause'), at = new Map;
    root.addEventListener('touchstart', e => { for (const t of e.changedTouches)
        at.set(t.identifier, [t.clientX, t.clientY]); if (!menu(e.target))
        stop(e); }, o);
    document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !menu(e.target))
        stop(e); }, o);
    root.addEventListener('touchend', e => { const t = e.changedTouches[0], a = at.get(t.identifier); for (const c of e.changedTouches)
        at.delete(c.identifier); if (!e.cancelable)
        return; e.preventDefault(); if (!menu(e.target) || !a || Math.hypot(t.clientX - a[0], t.clientY - a[1]) > 14)
        return; const b = e.target.closest('button'); b && b.click(); }, o);
    root.addEventListener('touchcancel', e => { for (const c of e.changedTouches)
        at.delete(c.identifier); }, o);
    for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick'])
        document.addEventListener(n, stop, o);
    addEventListener('wheel', e => { if (e.ctrlKey)
        stop(e); }, { passive: false });
    const vv = window.visualViewport, m = document.querySelector('meta[name=viewport]');
    let tm = 0;
    if (vv && m) {
        const base = m.content;
        vv.addEventListener('resize', () => { clearTimeout(tm); if (vv.scale > 1.02)
            tm = setTimeout(() => { m.content = base + ',minimum-scale=1.0001'; requestAnimationFrame(() => m.content = base); scrollTo(0, 0); }, 250); });
    }
}
function initInput(root) {
    noZoom(root);
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('button') && (e.code == 'Enter' || e.code == 'Space'))
        return; if (ED[e.code]) {
        if (!e.repeat && !K[e.code])
            tap(ED[e.code]);
        if (e.code != 'Escape')
            e.preventDefault();
    } K[e.code] = 1; inp.touch = false; });
    addEventListener('keyup', e => { K[e.code] = 0; });
    addEventListener('blur', () => { for (const k in K)
        K[k] = 0; st.jump = st.boost = inp.press = false; st.jx = st.jy = 0; });
    const pad = root.querySelector('#stick'), nub = root.querySelector('#nub');
    let id = null, ox = 0, oy = 0, fl = 0;
    const mv = e => { let x = (e.clientX - ox) / 46, y = (e.clientY - oy) / 46; const l = Math.hypot(x, y); if (l > 1) {
        x /= l;
        y /= l;
    } st.jx = x; st.jy = y; nub.style.transform = `translate(${x * 34}px,${y * 34}px)`; const d = l > .75 ? (Math.abs(x) > Math.abs(y) ? (x < 0 ? 'L' : 'R') : (y < 0 ? 'U' : 'D')) : 0; if (d && d != fl)
        tap(d); fl = l < .4 ? 0 : d || fl; };
    pad.addEventListener('pointerdown', e => { id = e.pointerId; pad.setPointerCapture(id); const r = pad.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; inp.touch = true; mv(e); e.preventDefault(); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === id)
        mv(e); });
    const up = e => { if (e.pointerId !== id)
        return; id = null; st.jx = st.jy = 0; fl = 0; nub.style.transform = ''; };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    pad.addEventListener('lostpointercapture', up);
    for (const [i, k, t] of [['#bJump', 'jump', 'J'], ['#bBoost', 'boost', 'B'], ['#bTrick', 0, 'T']]) {
        const b = root.querySelector(i);
        b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); if (k)
            st[k] = true; tap(t); b.classList.add('on'); inp.touch = true; e.preventDefault(); });
        const u = () => { if (k)
            st[k] = false; b.classList.remove('on'); };
        for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
            b.addEventListener(n, u);
    }
    const cv = root.querySelector('#view');
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); inp.drag = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, id: e.pointerId }; tap('CLICK'); inp.press = true; });
    cv.addEventListener('pointermove', e => { const d = inp.drag; if (d && d.id == e.pointerId) {
        d.dx += e.clientX - d.x;
        d.dy += e.clientY - d.y;
        d.x = e.clientX;
        d.y = e.clientY;
    } });
    const du = () => { inp.drag = null; inp.press = false; };
    cv.addEventListener('pointerup', du);
    cv.addEventListener('pointercancel', du);
    root.addEventListener('contextmenu', e => e.preventDefault());
}
let gpP = [];
function pollInput(dt) {
    now += dt;
    while (born.length && now - born[0] > .5) {
        born.shift();
        inp.taps.shift();
    }
    let x = (K.ArrowRight || K.KeyD ? 1 : 0) - (K.ArrowLeft || K.KeyA ? 1 : 0), y = (K.ArrowDown || K.KeyS ? 1 : 0) - (K.ArrowUp || K.KeyW ? 1 : 0), j = !!K.Space, b = !!(K.ShiftLeft || K.ShiftRight);
    if (Math.abs(st.jx) > .12)
        x += st.jx;
    if (Math.abs(st.jy) > .35)
        y += st.jy;
    j = j || st.jump;
    b = b || st.boost;
    const gp = navigator.getGamepads && [...navigator.getGamepads()].find(g => g && g.connected);
    if (gp) {
        const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
        if (Math.abs(ax) > .15)
            x += ax;
        if (Math.abs(ay) > .3)
            y += ay;
        const B = i => gp.buttons[i] && gp.buttons[i].pressed;
        j = j || B(0);
        b = b || B(7) || B(1);
        const m = { 0: 'J', 2: 'T', 3: 'T', 9: 'P', 14: 'L', 15: 'R', 12: 'U', 13: 'D' };
        for (const i in m) {
            if (B(i) && !gpP[i])
                tap(m[i]);
            gpP[i] = B(i);
        }
        const f = Math.abs(ax) > .7 ? (ax < 0 ? 'L' : 'R') : Math.abs(ay) > .7 ? (ay < 0 ? 'U' : 'D') : 0;
        if (f && f !== gpP.f)
            tap(f);
        gpP.f = f;
    }
    x = Math.max(-1, Math.min(1, x));
    y = Math.max(-1, Math.min(1, y));
    inp.steer += (x - inp.steer) * (1 - Math.exp(-(x ? 9 : 12) * dt));
    inp.raw = x;
    inp.brake = Math.max(0, y);
    inp.up = Math.max(0, -y);
    inp.jump = j;
    inp.boost = b;
    inp.aimX = x;
    inp.aimY = y;
}
export { initInput, pollInput, take, flush, inp };
