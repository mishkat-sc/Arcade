// Free ride in the wind game's sea: the water, the surfing, the rider and the whole map, without the turbines and the story.
// Water, ride, camera and light run exactly as in the game. Build the new game in js/game.js and leave this file alone if you can.
import * as THREE from 'three';
import { U, V, C, PI, clamp, damp, mix, wrap, sst, look, setLook, toLook, tickLook, bake, loadSky, makeSky, std, hz } from './env.js';
import { sea, tickSea, seaAt, height, Water, Wake, Ripples } from './sea.js';
import * as L from './land.js';
import { Post } from './post.js';
import { loadHero, Rider } from './hero.js';
import { Player } from './player.js';
import { Tube, tb } from './tube.js';
import { DU, Deep, bed, lane, plunge, hitRing } from './dive-gate.js';
import { FX, NEAR } from './fx.js';
import { inp, take, flush, initInput, pollInput } from './input.js';
import { startAudio, updateAudio, audio, play } from './audio.js';
import { G, ENGLISH } from './state.js';
import { MAP, pathX } from './map.js';
import { curls } from './waves.js';
import { setup, update as gameUpdate, events } from './game.js';

const $ = s => document.querySelector(s);
const qp = window.__opt || {}, mobile = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900, low = qp.low ?? mobile, reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
Object.assign(G, { low, reduce, q: 1, slowTo: 1, mode: 'title' });
G.tell = (name, ...a) => events[name] && events[name](...a);

const R = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!qp.test });
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NoToneMapping;
R.setClearColor(0x04102c, 1);
const scene = G.scene = new THREE.Scene(), cam = G.cam = new THREE.PerspectiveCamera(60, 1, .3, 12000);
const key = new THREE.DirectionalLight(0xffffff, 3), fill = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight();
G.keyL = key; G.fillL = fill; G.hemi = hemi;
key.castShadow = true;
key.shadow.mapSize.setScalar(low ? 512 : 1024);
key.shadow.bias = -.0005;
key.shadow.normalBias = .04;
{
    const c = key.shadow.camera;
    c.left = c.bottom = -5.5;
    c.right = c.top = 5.5;
    c.near = 1;
    c.far = 60;
}
scene.add(key, key.target, fill, hemi);
const post = G.post = new Post(R);

function size() {
    const g = $('#game'), w = g.clientWidth || innerWidth, h = g.clientHeight || innerHeight, base = Math.min(devicePixelRatio || 1, low ? 1.5 : 1.75), cap = Math.sqrt((low ? 1.15e6 : 3.2e6) / (w * h)), pr = Math.min(base, cap) * G.q;
    R.setPixelRatio(1);
    const a = Math.max(320, Math.round(w * pr)), b = Math.max(200, Math.round(h * pr));
    R.setSize(a, b, false);
    post.size(a, b, G.q < .75 ? 0 : low ? 2 : 4);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
}
addEventListener('resize', size);
$('#view').addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = 1; location.reload(); });

const setLoad = p => { $('#bStart').textContent = `${ENGLISH ? 'Loading' : 'جار التحميل'} ${Math.round(p * 100)}%`; }, nx = () => new Promise(r => setTimeout(r));
async function boot() {
    setLoad(.05);
    const H = await import('../assets/hero-data.js');
    setLoad(.3);
    const bin = Uint8Array.from(atob(H.B), c => c.charCodeAt(0)).buffer;
    await nx();
    bake(R, low);
    await loadSky(R, low);
    setLook('morning');
    sea.amp = look.cur.amp;
    setLoad(.42);
    await nx();
    // sky, water, coast
    scene.add(makeSky());
    G.water = new Water(low);
    scene.add(G.water.g);
    G.wake = new Wake(low);
    scene.add(G.wake.o);
    G.rip = new Ripples(R, low);
    G.rip.step(1 / 60, V(), 0, 1, 0);
    G.jungle = await new L.Jungle().load(R, scene, low);
    setLoad(.6);
    await nx();
    // buoys, wind currents, city, rings of light, rain, dolphins, curling wave
    G.floats = new L.Floats(scene, window.__race ? MAP.floats.slice(0, 1).map(q => [q[0] + 4000, q[1]]) : MAP.floats, low);
    G.gusts = new L.Gusts(scene, MAP.gusts);
    G.city = new L.City(scene, ...MAP.city);
    G.city.to = G.city.lit = 1;
    G.hoops = new L.Hoops(scene);
    G.weather = new L.Weather(scene, low);
    G.tube = new Tube(scene, low);
    G.floats.off = G.hoops.off = f => { if (!tb.on || tb.H <= 2)
        return false; const q = tb.loc(f.x, f.z, lt); return q.x < 50 && q.x > -90 && q.d > -60 && q.d < 230; };
    setLoad(.75);
    await nx();
    // rider and board
    const S = G.rider = new Rider(await loadHero(bin, H.J));
    S.body.scale.setScalar(2);
    S.board.scale.set(1.05, .8, .92);
    G.kit = flyKit(S.root);
    scene.add(S.root, S.cloths);
    for (const r of [S.root, S.cloths])
        r.traverse(o => { if (o.isMesh)
            [].concat(o.material).forEach(m => m.isShaderMaterial || hz(m)); });
    G.fx = new FX(low);
    G.fx.rip = G.rip;
    G.pod = new L.Pod(scene);
    G.deep = new Deep(scene, low);
    for (const o of [S.root, S.cloths])
        o.traverse(q => q.layers.enable(1));
    for (const o of [key, fill, hemi])
        o.layers.enable(1);
    scene.add(G.fx.g);
    const P = G.player = new Player();
    P.blocks = [{ x: MAP.city[0], z: MAP.city[1], r: 185, top: 200 }];
    initInput($('#game'));
    wire();
    scene.traverse(o => { for (const m of [].concat(o.material || []))
        if (m.blending === THREE.AdditiveBlending)
            Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); });
    size();
    G.area = { x: 0, z: 0, r: 700 };
    G.curl = curls(G.area);
    P.place(pathX(-520), -520, PI, 24);
    P.cruise = 24;
    roam();
    if (!window.__race) setup(G);
    setLoad(.92);
    await nx();
    const vis = [];
    scene.traverse(o => { if (!o.visible) {
        vis.push(o);
        o.visible = true;
    } });
    await (R.compileAsync ? R.compileAsync(scene, cam) : R.compile(scene, cam));
    vis.forEach(o => o.visible = false);
    setLoad(1);
    const b = $('#bStart');
    b.disabled = false;
    b.textContent = ENGLISH ? 'Start' : 'ابدأ';
    b.onclick = () => G.start();
    window.__ready = 1;
    last = performance.now();
    if (!qp.test)
        requestAnimationFrame(loop);
}
G.start = () => { startAudio(); audio.mood = 'happy'; audio.int = .75; G.mode = 'free'; inp.enabled = true; flush(); $('#title').classList.add('off'); $('#hud').classList.remove('off'); $('#touch').classList.toggle('off', !matchMedia('(pointer:coarse)').matches); G.tell('start'); };
G.togglePause = () => { G.paused = !G.paused; $('#pause').classList.toggle('off', !G.paused); };
$('#pause button').onclick = () => G.togglePause();

// The area follows the rider down the whole map: from z = 1000 to the city at z = -9300. The coast is at x = 1000.
function roam() { const P = G.player, A = G.area; A.z = clamp(P.p.z, -8350, 1000); A.x = pathX(A.z); P.arena = P.deep ? null : A; }

// ---- diving to the reef ----
// dive(): white water closes, the rider goes under at the start of the reef, and bursts out in a giant jump at its end.
G.dive = () => { const P = G.player; if (G.diving || P.deep)
    return; G.diving = 1; G.foamTo = 1; play('splash'); };
let dz = 0;
function diveTick(d) {
    const P = G.player, M = MAP.dive;
    if (G.diving == 1 && (G.foam || 0) > .97) {
        G.diving = 2;
        G.tube.off();
        P.tube = null;
        G.lookAt = null;
        G.deep.reset();
        P.place(lane(M.z0), M.z0, PI, 30);
        plunge(P);
        P.deep.want = () => { const r = G.deep.R.find(r => r.on && r.z < P.p.z); return r ? { x: r.x, y: r.y - 1.3, z: r.z, k: .8 } : null; };
        dz = P.p.z;
        G.foam = 1;
        G.foamTo = 0;
        G.shake = .75;
        DU.uFm.value.set(P.p.x, P.p.z - 14, 1, 0);
        G.deep.burst(cp.set(P.p.x, -5, P.p.z - 14), 300, 17, .24);
        G.tell('dive');
    }
    else if (G.diving == 2) {
        hitRing(G.deep, P, dz, r => { if (r) {
            P.score += 150;
            P.addEnergy(.2);
            G.fovK = 8;
            play('ring');
            G.tell('reefRing', r);
        } });
        dz = P.p.z;
        if (P.p.z < M.tz + 165) {
            G.diving = 3;
            const q = P.deep, z1 = M.tz - 34, X = pathX(M.tz) - 78;
            q.free = 0;
            q.cr = 44;
            q.want = () => ({ x: X, y: 7, z: z1 + 4, k: 1, hard: 1 });
            play('gust');
        }
    }
    else if (G.diving == 3) {
        G.fovK = Math.max(G.fovK || 0, 5);
        G.shake = Math.max(G.shake, .16);
        if (P.p.y > -1.2 || P.p.z < M.tz - 34) {
            G.diving = 0;
            P.deep = null;
            P.p.y = Math.max(1, height(P.p.x, P.p.z) + 1);
            G.snapCam();
            G.flash = .16;
            G.shake = .95;
            play('splash');
            play('super', 3);
            G.fx.geyser(P.p, 1);
            Object.assign(P, { ground: false, air: 0, jet: 0, alt: 1, peak: 0, h: PI, gl: 0, glideT: 0, energy: 1 });
            P.v.set(0, 62, -28);
            P.home = { g: 13, vt: 26, fn: (P, d) => { P.v.z = damp(P.v.z, -28, 1, d); G.slowTo = reduce ? 1 : P.air < .40 ? .42 : Math.abs(P.v.y) < 7 ? .6 : 1; if (P.v.y > 14)
                G.fx.trail(P.p, P.v, 1, clamp((P.v.y - 14) / 40)); } };
            G.camD = 15.5;
            G.camH = 1;
            G.fovK = 17;
            G.bigJump = 1;
            G.tell('bigJump');
        }
    }
    if (G.bigJump && P.ground) {
        G.bigJump = 0;
        G.slowTo = 1;
        G.camD = G.camH = 0;
        G.fx.geyser(P.p, .55);
        play('splash');
    }
}

function flyKit(root) {
    const k = { side: [], fl: [] }, bm = std(0x14263f, { roughness: .42, metalness: .1, side: 2 }), om = std(0xb85526, { roughness: .5, side: 2 });
    k.em = hz(new THREE.MeshBasicMaterial({ color: C(0x37bcff).multiplyScalar(2.6) }));
    k.fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, uniforms: { k: { value: 1 }, uTime: U.uTime, f: { value: 0 } }, vertexShader: 'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 t;uniform float k,uTime,f;void main(){float n=.85+.15*sin(uTime*60.+t.y*30.);vec3 c=mix(vec3(.30,.62,1.3),vec3(1.9,1.2,.7),smoothstep(.35,.98,t.y));c=mix(c,vec3(3.4,1.4,.3)*(t.y+.2),f*.6);gl_FragColor=vec4(c*pow(max(t.y,0.),2.)*.75*k*n,1.);}' });
    for (const s of [-1, 1]) {
        const p = new THREE.Group;
        p.position.set(s * .42, .08, 0);
        root.add(p);
        const w = (z, len, ch, sw, m, y) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(len, -sw); sh.lineTo(len, -sw - ch * .38); sh.lineTo(0, -ch); const g = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }); g.rotateX(PI / 2); g.scale(s, 1, 1); const q = new THREE.Mesh(g, m); q.position.set(0, y, z); q.castShadow = true; p.add(q); const e = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V(0, 0, 0), V(s * len, 0, -sw)), 2, .014, 8), k.em); e.position.copy(q.position); p.add(e); };
        w(.75, 1.75, 1.05, 1.0, bm, 0);
        w(-.55, .95, .62, .55, om, .04);
        k.side.push(p);
        for (const [r, l] of [[.10, 1.7], [.055, 1.1]]) {
            const c = new THREE.Mesh(new THREE.ConeGeometry(r, l, 18, 1, true), k.fm);
            c.geometry.translate(0, -l / 2, 0);
            c.geometry.rotateX(-PI / 2);
            c.geometry.scale(1, 1, -1);
            c.position.set(s * .21, .13, -2.0);
            c.rotation.y = 0;
            root.add(c);
            k.fl.push(c);
        }
    }
    return k;
}
const ORG = [2.3, 1.0, .2], BLU = [.15, .8, 1.9];
const buzz = G.buzz = n => { try {
    navigator.vibrate && navigator.vibrate(n | 0);
}
catch (e) { } };
function wire() {
    const P = G.player, tp = V();
    P.on = {
        takeoff: c => { play('jump'); G.fx.burst(P.p, 16 + c * 34, 4 + 4 * c, 1); G.squash = -.16 - .12 * c; if (c > .6) {
            G.fovK = 4;
            G.shake = Math.max(G.shake, .1);
        } G.tell('takeoff', c); },
        land: (vn, q, air, long) => { const a = clamp(vn / 20); buzz(12 + a * 28); play('land', a); G.fx.burst(P.p, 20 + a * 70, 4 + a * 10, 1 + a * .5); G.shake = Math.max(G.shake, a * .2); G.squash = .12 + a * .2; if (q) {
            G.fovK = 5 + q * 2;
            play('good', Math.min(8, P.streak));
            G.tell('goodLanding', q, P.streak);
            G.fx.sparks(tp.copy(P.p).setY(P.p.y + .5), 16 + q * 14, 7, q == 2 ? ORG : BLU, 3, .16);
        } G.tell('land', vn, q, air, long); },
        trick: (n, p, m) => { buzz(14); play('trick', Math.min(4, m | 0)); G.tell('trick', n, p); G.fx.sparks(tp.copy(P.p).setY(P.p.y + 1.4), 26, 7, m % 2 >= 1 ? ORG : BLU, 3, .16); G.fovK = 4; },
        fall: () => { play('splash'); G.shake = .5; G.fx.burst(P.p, 150, 13, 1.8); G.tell('fall'); },
        up: () => { play('jump'); G.fx.burst(P.p, 60, 8, 1.3); },
        bump: s => { if (s > 7) {
            play('land', .6);
            G.shake = Math.max(G.shake, .3);
        } },
        kick: c => { play('good', 2); G.fovK = 3 + 3 * c; G.fx.burst(P.p, 26 + c * 30, 7, 1); G.squash = -.08; },
        flick: () => { play('sweep'); const b = $('#bTrick'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); },
        boost: () => { play('boost'); G.shake = Math.max(G.shake, .2); G.fovK = 6; }
    };
}
const tp = V(), v1 = V(), v2 = V(), tq = new THREE.Quaternion, lq = new THREE.Quaternion, cp = V(), cl = V(), pv = V(), Z = V(0, 0, 1), ss = new THREE.Vector2, SW = {}, cy = { h: PI, ok: 0 };
G.snapCam = () => { cy.ok = 0; };
let last = 0, ema = 16, qT = 0;
function loop(now) { if (G.lost)
    return; requestAnimationFrame(loop); const rest = window.RACE_REST; if (rest && now - last < 80)
    return; const raw = now - last; last = now; if (document.hidden)
    return; const dt = Math.min(rest ? .1 : .05, raw / 1000); if (raw < 200 && !rest) {
    ema += (raw - ema) * .04;
    qT += dt;
    if (!G.qLock && qT > 2.2) {
        if (ema > 27 && G.q > .76) {
            G.q = Math.max(.76, G.q - .08);
            size();
            qT = 0;
        }
        else if (ema < 18.5 && G.q < 1 && qT > 5) {
            G.q = Math.min(1, G.q + .1);
            size();
            qT = 0;
        }
    }
} frame(dt); }

// what the original game did in its story, reduced to free riding
const tmp = V();
function play1(d) {
    roam();
    if (G.mode == 'free' && !G.diving && !G.bigJump)
        G.curl(d);
    diveTick(d);
    if (!window.__race) gameUpdate(d, G);
}
function onFloat(f) { const P = G.player; P.score += Math.round(20 * P.mul); P.addEnergy(.045); play('orb'); G.fx.sparks(tmp.set(f.x, f.y + 4.6, f.z), 10, 5, [1, .55, .12], 1, .15); G.tell('buoy', f); }
function onHoop(r) { const P = G.player; P.score += Math.round(150 * P.mul); P.addEnergy(.16); const s = P.speed; if (s < 50 && !P.home) {
    P.v.x *= 1 + 6 / s;
    P.v.z *= 1 + 6 / s;
} G.fovK = 9; play('ring'); G.fx.sparks(tmp.set(r.x, r.y, r.z), 50, 10, [.1, .6, 1.3], 0, .22); G.tell('ring', r); }
function frame(dt, draw = true) {
    pollInput(dt);
    if (take('P') && !['title', 'end'].includes(G.mode))
        G.togglePause();
    if (G.paused) {
        for (const k of ['L', 'R', 'U', 'D', 'T', 'J', 'B', 'CLICK'])
            take(k);
        if (!draw)
            return;
        dt = 0;
    }
    G.slow += (G.slowTo - G.slow) * (1 - Math.exp(-dt * 9));
    const P = G.player, S = G.rider, d = dt * G.slow;
    G.t += d;
    U.uTime.value = G.t;
    tickLook(d);
    const K = look.cur;
    sea.ampTo = K.amp * (G.ampK ?? 1);
    pv.copy(P.p);
    if (d > 0) {
        const n = d > 1 / 75 ? 2 : 1;
        for (let i = 0; i < n; i++) {
            tickSea(d / n);
            P.liftK = damp(P.liftK, 0, 4, d / n);
            if (P.liftK < .02 || P.ground)
                P.liftK = 0;
            const g = G.gusts.at(P.p);
            if (g && !P.ground && !P.home) {
                P.liftK = 1;
                const s = Math.sin(g.h), c = Math.cos(g.h);
                if (P.v.x * s + P.v.z * c < 50) {
                    P.v.x += s * 15 * d / n;
                    P.v.z += c * 15 * d / n;
                }
                if (!g.in) {
                    g.in = 1;
                    play('gust');
                    G.tell('gust', g);
                }
            }
            else if (g)
                g.in = g.in || 0;
            G.rPre && G.rPre(d / n);
            P.update(d / n);
            G.rPost && G.rPost(d / n);
        }
        play1(d);
        G.rTick && G.rTick(d);
    }
    const sp = P.speed, spn = clamp(sp / 42);
    P.trickQuat(tq);
    const q = S.root, lean = P.lean, c = P.cur;
    lq.setFromAxisAngle(Z, lean * (P.ground ? .36 : .46) + (P.wob > 0 ? Math.sin(G.t * 30) * .16 * P.wob : 0));
    G.squash = (G.squash || 0) * Math.exp(-d * 9);
    if (!G.pose) {
        q.quaternion.copy(P.q).multiply(lq).multiply(tq);
        v1.set(0, 1.25, 0);
        v2.copy(v1).applyQuaternion(q.quaternion);
        tp.copy(v1).applyQuaternion(P.q);
        q.position.copy(P.p).add(tp).sub(v2);
        q.position.y += .34 + (P.ground ? .05 * Math.sin(G.t * 7) : .1) - (P.down > 0 ? 1.6 * Math.sin(Math.min(1, P.down / .85) * PI) : 0);
    }
    else {
        q.position.copy(P.p);
        q.position.y += G.poseY || 0;
        q.quaternion.copy(P.q);
    }
    S.body.scale.set(1.92 * (1 + G.squash * .4), 2.14 * (1 - G.squash), 1.92 * (1 + G.squash * .4));
    const gl = clamp((P.air - .35) * 2) * (P.press > .3 || P.ground ? 0 : 1);
    S.update(d, { lean, crouch: P.crouch, air: P.ground ? 0 : 1, speed: spn, boost: P.boosting, brake: 0, stand: G.stand, standYaw: G.standYaw, hips: G.hips, think: G.think, point: G.point, energy: P.energy, lookYaw: G.lookYaw, lookPitch: G.lookPitch, cheer: G.cheer, fly: c ? (c.m == 'fly' ? 1 : 0) : gl, grab: c && c.m == 'grab' ? Math.sin(Math.min(1, c.t) * PI) : 0, hold: null });
    S.cloth(d, G.stand ? v2.set(0, 0, 0) : P.v, 1 + K.rain);
    P.wing = damp(P.wing, G.stand ? 0 : P.ground ? .30 : P.press > .3 ? .42 : 1, P.ground ? 7 : 9, d);
    G.kit.side.forEach((g, i) => { const s = i ? 1 : -1; g.scale.set(.22 + .78 * P.wing, 1, .6 + .4 * P.wing); g.rotation.z = s * mix(.75, .16 + .05 * Math.sin(G.t * 9), P.wing); });
    G.kit.fm.uniforms.f.value = P.fever;
    const fk = G.stand ? 0 : P.boosting ? 2.4 : P.ground ? .55 : .9;
    G.kit.fl.forEach(f => { f.visible = fk > 0; f.scale.z = damp(f.scale.z, fk * (.8 + .5 * spn), 9, d); });
    const bd = S.board.userData;
    bd.jet.color.setRGB(1.4 + P.boosting * 7, .7 + P.boosting * 2.6, .25 + P.boosting * .6);
    const ek = mix(.34, .9, U.uMoon.value);
    bd.rail.color.setRGB(.2 + P.fever * 2.6, 1.1 + P.energy * .9, 2.2 + P.energy * 1.8 - P.fever * 1.6).multiplyScalar(ek);
    G.kit.em.color.setRGB(.5 + P.fever * 3, 1.6 + P.energy * .5 - P.fever * .3, 2.8 + P.energy * 1.4 - P.fever * 2.6).multiplyScalar(ek);
    const onT = !!P.tube && P.ground && P.tube.k > .6, onW = P.ground && !G.stand && P.down <= 0 && !P.tube && !P.rail;
    tp.set(1, 0, 0).applyQuaternion(P.q);
    G.wake.update(d, P.p, tp.x, tp.z, sp, onW && sp > 3 ? clamp(sp / 22, .3, 1) : 0);
    G.wake.u.uGl.value.setRGB(...(P.fever > .05 ? [.7, .34, .12] : [.05, .22, .5])).multiplyScalar(P.boosting * .5 + P.fever * .8);
    if ((onW || onT) && d > 0)
        G.fx.spray(P.p, q.quaternion, P.v, { carve: -lean * 1.25, speed: sp, brake: P.press * .5, boost: P.boosting }, onT ? d * .3 : d);
    if (P.boosting && d > 0 && !P.deep)
        for (const s of [-.2, .2]) {
            tp.set(s, .2, -2.3).applyQuaternion(q.quaternion).add(q.position);
            G.fx.sand.add(tp.x - P.v.x * d * Math.random(), tp.y, tp.z - P.v.z * d * Math.random(), P.v.x * .35 + Math.random() * 2 - 1, P.v.y * .4 - 1, P.v.z * .35 + Math.random() * 2 - 1, .7, .22, 2.4, .98, .98, 1, .30, -.5, 1.6);
        }
    if (!P.ground && !P.deep && !P.rail && d > 0 && sp > 20 && P.wing > .6)
        for (const s of [-1, 1]) {
            tp.set(s * 2.1, .35, -.8).applyQuaternion(q.quaternion).add(q.position);
            for (let i = 0; i < 2; i++)
                G.fx.sand.add(tp.x - P.v.x * d * i / 2, tp.y - P.v.y * d * i / 2, tp.z - P.v.z * d * i / 2, P.v.x * .05, P.v.y * .05, P.v.z * .05, .8, .07, .22, 1, 1, 1, .26 * clamp((sp - 20) / 14), 0, 1);
        }
    if (P.boosting && P.ground || sp > 38 && onW)
        G.fx.ambient(cam.position, P.v, d * 2);
    if (d > 0 && !G.cine)
        G.fx.crests(P.p, P.v, d, sea.amp);
    G.tube.update(d, G.fx, P.p);
    G.fx.update(d);
    G.pod.update(d, P.p, P.v, !K.rain && !K.moon && !P.home && !tb.on && !P.deep, (x, y, z, k) => { tp.set(x, y, z); G.fx.burst(tp, 26 * k, 5.5 * k, .9); const q = Math.hypot(x - P.p.x, z - P.p.z); if (q < 40 && G.mode != 'title')
        play('land', .12); });
    if (d > 0 && (draw || G.simAll)) {
        const c = Math.abs(lean);
        G.rip.step(d, P.p, onW ? clamp(sp / 26, .12, 1) * (.75 + .5 * c + .3 * P.press) : 0, .62 + .25 * c, K.rain);
        if ((G.rt = (G.rt || 0) - d) < 0) {
            G.rt = .55;
            for (const f of G.floats.near)
                if (f.d < 2500)
                    G.rip.hit(f.x, f.z, 1.9, .035, .35);
        }
    }
    G.floats.update(d, P.p, G.mode == 'title' ? null : onFloat, cam.position);
    G.hoops.update(d, P.p, pv, onHoop);
    G.gusts.update(cam.position);
    G.city.update(d, cam.position);
    G.jungle.update(cam.position);
    const dv = !!P.deep && !G.cine;
    if (dv != !!G.under) {
        G.under = dv;
        cam.layers.set(dv ? 1 : 0);
        G.deep.g.visible = dv;
    }
    if (dv)
        G.deep.update(d, cam, P);
    U.uDv.value = dv ? 1 : 0;
    camera(dt);
    NEAR.value = cam.position.distanceTo(P.p);
    cam.updateMatrixWorld();
    key.color.copy(K.sunC);
    key.intensity = K.sunI * 1.2;
    key.target.position.copy(P.p).setY(P.p.y + 1.4);
    v1.copy(U.uSun.value);
    v1.y = Math.max(v1.y, .24);
    v1.normalize();
    key.position.copy(key.target.position).addScaledVector(v1, 30);
    hemi.color.copy(K.sky);
    hemi.groundColor.copy(K.gnd);
    hemi.intensity = K.amb * 1.3 + U.uFl.value * 2;
    fill.color.copy(K.sky);
    fill.intensity = K.amb * 1.25;
    fill.position.set(cam.position.x - P.p.x, 3, cam.position.z - P.p.z).normalize();
    if (dv) {
        const q = clamp(-P.p.y / 40), f = .75 + .25 * Math.sin(G.t * 3.1) * Math.sin(G.t * 4.7 + 1);
        key.color.setRGB(mix(.75, .42, q), .86, 1);
        key.intensity = 4.2 * f * mix(1, .72, q);
        key.position.copy(key.target.position).addScaledVector(DU.uL.value, 30);
        hemi.color.setRGB(.16, .50, .66);
        hemi.groundColor.setRGB(.03, .11, .18);
        hemi.intensity = 1.7;
        fill.color.setRGB(.2, .55, .75);
        fill.intensity = 1.1;
    }
    const ku = S.mat.userData.u;
    ku.uRim.value.copy(U.uGlow.value).multiplyScalar(.75 + .5 * K.moon);
    ku.uSunV.value.copy(U.uSun.value).transformDirection(cam.matrixWorldInverse);
    ku.uFill.value = 1.1 + 1.6 * K.moon;
    U.uKS.value = damp(U.uKS.value, P.tube ? .5 : 1, 2, dt);
    {
        const H = tb.H;
        U.uTb.value.set(tb.x + tb.S.x * H * .20, tb.z + tb.S.z * H * .20, tb.on ? clamp(H / 14) * clamp((tb.k - 1.1) * 3) : 0, Math.max(1, H * .6));
    }
    const w = G.water.u;
    w.uPl.value.set(P.p.x, P.p.z, Math.max(0, P.p.y - height(P.p.x, P.p.z)), G.stand || P.tube || P.deep || P.rail ? 0 : 1);
    w.uPd.value.set(Math.sin(P.h), Math.cos(P.h));
    const pu = w.uPulse.value;
    if (pu.w > 0) {
        pu.z += d * 85;
        pu.w = Math.max(0, pu.w - d * .45);
    }
    let li = 0;
    for (const f of G.floats.near) {
        if (li > 5)
            break;
        if (f.k > .3) {
            w.uL.value[li].set(f.x, f.y + 4.6, f.z);
            w.uLC.value[li++].setRGB(2.4 * f.k, 1.0 * f.k, .35 * f.k);
        }
    }
    for (; li < 8; li++)
        w.uLC.value[li].setRGB(0, 0, 0);
    G.weather.update(d, K.rain, cam.position, P.v, reduce);
    updateAudio({ speed: sp, ground: onW || onT, carve: Math.abs(lean), air: !P.ground, press: P.press, boost: P.boosting, rain: K.rain, fever: P.fever, deep: P.deep ? 2 : P.tube ? 1 : 0, roar: tb.on ? clamp(tb.H / 20) : 0, active: G.mode != 'title' && !G.paused && !P.frozen });
    G.foam = (G.foamTo || 0) > (G.foam || 0) ? Math.min(G.foamTo, (G.foam || 0) + dt * 1.15) : Math.max(G.foamTo || 0, (G.foam || 0) - dt * .8);
    G.fade += (G.fadeTo - G.fade) * (1 - Math.exp(-dt * 9));
    if (Math.abs(G.fade - G.fadeTo) < .01)
        G.fade = G.fadeTo;
    if (!draw)
        return;
    if (!dv)
        G.water.update(cam.position, sea.amp);
    v1.copy(dv ? DU.uL.value : U.uSun.value).multiplyScalar(5000).add(cam.position).project(cam);
    ss.set(v1.x * .5 + .5, v1.y * .5 + .5);
    const off = Math.max(0, Math.abs(v1.x) - 1, Math.abs(v1.y) - 1), rk = (v1.z < 1 ? 1 : 0) * clamp(1 - off * 1.4) * (dv ? .17 : .065) * (1 - K.moon * .3);
    G.flash *= Math.exp(-dt * 3.2);
    const o = post.o;
    o.foam.value = G.foam;
    o.under.value = dv ? 1 : 0;
    o.tN.value = U.tN.value;
    o.speed.value = G.cine || reduce ? 0 : (clamp((sp - 28) / 26) * .7 + P.boosting * .4) * (dv ? .30 : 1);
    o.fade.value = G.fade;
    o.flash.value = G.flash * (reduce ? .4 : 1);
    o.time.value = G.t;
    o.cool.value = K.cool;
    o.sat.value = dv ? 1.30 : 1 + K.moon * .22;
    o.lowg.value = K.low;
    o.gain.value = dv ? 1.30 : K.gain * (1 - .38 * (G.dim || 0));
    G.rDraw && G.rDraw(dt);
    post.render(scene, cam, ss, rk);
}
const tc = V(), td = V(), lt = {};
function camera(dt) {
    const P = G.player;
    let fov;
    if (G.cine) {
        const c = G.cine;
        c.t += dt;
        const r = c.fn(c.t, clamp(c.t / c.d), cp, cl) || {};
        if (!c.free)
            cp.y = Math.max(cp.y, height(cp.x, cp.z) + 1.0);
        cam.position.copy(cp);
        cam.up.set(0, 1, 0);
        cam.lookAt(cl);
        fov = r.fov || 46;
        cy.ok = 0;
        if (cam.aspect < 1)
            fov = Math.min(88, fov * 1.45);
    }
    else if (P.deep) {
        const q = P.deep, up = cam.aspect < 1, D = up ? 11.5 : 9.4;
        td.copy(P.v).normalize();
        td.y *= .8;
        q.cd = q.cd || V(0, -.25, -1);
        q.cd.lerp(td, 1 - Math.exp(-dt * 3.6)).normalize();
        cp.copy(P.p).addScaledVector(q.cd, -D);
        cp.y += up ? 3.4 : 3.0;
        cp.y = clamp(cp.y, bed(cp.x, cp.z) + 1.8, -1.3);
        cl.copy(P.p).addScaledVector(q.cd, 11);
        cl.y += up ? .2 : 1.5;
        cam.position.copy(cp);
        cam.up.set(0, 1, 0);
        cam.lookAt(cl);
        q.cr2 = damp(q.cr2 || 0, -P.lean * (reduce ? 0 : .10), 4, dt);
        cam.rotateZ(q.cr2);
        G.fovK = (G.fovK || 0) * Math.exp(-dt * 3);
        q.f = damp(q.f || 74, 65 + P.boosting * 9 + G.fovK, 4, dt);
        fov = up ? Math.min(96, q.f * 1.22) : q.f;
        cy.ok = 0;
    }
    else {
        const sp = P.speed;
        let h = P.h;
        if (!cy.ok)
            Object.assign(cy, { h, y: P.p.y, vy: 0, ok: 1, r: 0, f: 62, d: 13.5, g: height(P.p.x, P.p.z) });
        cy.h += wrap(h - cy.h) * (1 - Math.exp(-dt * (P.ground ? 4.2 : 3.2)));
        {
            const w = 17, k = cy.vy || 0, x = cy.y - P.p.y, q = (k + w * x) * dt, e = Math.exp(-w * dt);
            cy.vy = (k - w * q) * e;
            cy.y = P.p.y + (x + q) * e;
        }
        const alt = P.ground ? 0 : Math.max(0, P.p.y - height(P.p.x, P.p.z));
        cy.d = damp(cy.d, (G.camD || 11.6) + sp * .05 + Math.min(6, alt * .16), 3.5, dt);
        cy.r = damp(cy.r, -P.lean * (reduce ? 0 : P.ground ? .09 : .16), 4, dt);
        cy.v = damp(cy.v || 0, P.ground ? 0 : clamp(P.v.y * .05, -1, 1), 3, dt);
        const s = Math.sin(cy.h), c = Math.cos(cy.h), D = cy.d * (cam.aspect < 1 ? 1.14 : 1), sh = (G.camO ?? .9) * (cam.aspect < 1 ? .3 : 1);
        cp.set(P.p.x - s * D - c * sh, cy.y + 4.2 + Math.min(3, alt * .07) - cy.v * 1.6 + (G.camH || 0), P.p.z - c * D + s * sh);
        for (const k of [0, .45]) {
            const g = height(mix(cp.x, P.p.x, k), mix(cp.z, P.p.z, k)) + 1.7 - k, q = cp.y - g;
            if (q < 1.6)
                cp.y = g + (q < -1.6 ? 0 : (q + 1.6) * (q + 1.6) / 6.4);
        }
        cl.set(P.p.x + s * 10 - c * sh * .6, cy.y + 1.7 + cy.v * 3 - Math.min(4, alt * .10), P.p.z + c * 10 + s * sh * .6);
        if (G.lookAt) {
            cl.lerp(v2.copy(G.lookAt).sub(cp).setLength(14).add(cp), G.lookK || .3);
        }
        let tk = 0;
        if (P.tube || G.tcam > .002) {
            G.tcam = damp(G.tcam || 0, P.tube ? 1 : 0, P.tube ? 2.2 : 3.2, dt);
            const k = tk = G.tcam * G.tcam * (3 - 2 * G.tcam), H = Math.max(8, tb.H), up = cam.aspect < 1, D = up ? 12.5 : 10.2;
            const q = tb.loc(P.p.x, P.p.z, lt), op = clamp((1.45 - tb.k) * 2.5);
            tb.out(mix(-H * .20, q.x, .38) + op * H * .42, q.d - D, tc);
            tc.y = Math.max(height(tc.x, tc.z) + 2.2, mix(H * .33, P.p.y + 1.6, .30));
            tb.out(mix(-H * .20, q.x, up ? .80 : .42), q.d + 15, td);
            td.y = mix(H * .34, P.p.y + 1.4, up ? .5 : .40);
            if (!P.tube) {
                tc.copy(cp).add(v1.set(-tb.F.x * 2, 1, -tb.F.z * 2));
                td.copy(cl);
            }
            cp.lerp(tc, k);
            cl.lerp(td, k);
        }
        cam.position.copy(cp);
        cam.up.set(0, 1, 0);
        cam.lookAt(cl);
        cam.rotateZ(cy.r);
        G.fovK = (G.fovK || 0) * Math.exp(-dt * 3);
        cy.f = damp(cy.f, 60 + clamp((sp - 14) / 38) * (reduce ? 6 : 17) + P.boosting * 5 + G.fovK + tk * 12, 5, dt);
        fov = cam.aspect < 1 ? Math.min(96, cy.f * (G.race ? 1 + .12 * (1 - cam.aspect) : 1.25)) : cy.f;
    }
    if (G.foam > 0) {
        const k = G.foam * G.foam * (3 - 2 * G.foam) * (reduce ? .2 : 1);
        cam.rotateX(-.34 * k);
        cam.rotateZ(.62 * k);
    }
    G.shake = Math.max(0, G.shake - dt * 1.5);
    if (G.shake > 0 && !reduce) {
        const a = G.shake * G.shake * .55, t = G.t * 34;
        cam.position.x += a * Math.sin(t * 1.1);
        cam.position.y += a * Math.sin(t * 1.37 + 1);
        cam.rotateZ(a * .09 * Math.sin(t * .9));
    }
    if (Math.abs(cam.fov - fov) > .01) {
        cam.fov = fov;
        cam.updateProjectionMatrix();
    }
}

G.THREE = THREE;
Object.assign(G, { R, frame, size, tb, wrap, toLook, setLook, height, seaAt, sea, pathX, MAP });
window.__G = G;
window.__inp = inp;
boot().catch(e => { console.error(e); $('#bStart').textContent = ENGLISH ? 'This browser cannot run the game' : 'تعذر تشغيل اللعبة على هذا المتصفح'; });
