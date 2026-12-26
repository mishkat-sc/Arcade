import * as THREE from 'three';
const V3 = THREE.Vector3, PI = Math.PI, cl = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const D = { hip: .555, hx: .074, thigh: .27, shin: .235, ankle: .05, waist: .03, sh: .285, shx: .128, ua: .165, fa: .17, neck: .375 };
function heroMaterial(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, ...o });
    m.userData.u = { uRim: { value: new THREE.Color(1, .6, .3) }, uSunV: { value: new V3(0, 0, -1) }, uFill: { value: 1 } };
    m.onBeforeCompile = s => {
        Object.assign(s.uniforms, m.userData.u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aux;varying vec2 vAux;varying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux=aux;vObj=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vAux;varying vec3 vObj;uniform vec3 uRim,uSunV;uniform float uFill,uDv;uniform sampler2D tCA;`)
            .replace('#include <roughnessmap_fragment>', `float mt=vAux.y*4.25;float isM=step(3.5,mt),isL=step(2.5,mt)*(1.-isM),isC=1.-isM-isL;float roughnessFactor=mix(roughness,.46,isL);roughnessFactor=mix(roughnessFactor,.28,isM);roughnessFactor=mix(roughnessFactor,.44,isC*(1.-uDv));diffuseColor.rgb*=mix(.86,1.,uDv);diffuseColor.rgb*=mix(.42,1.,vAux.x);`)
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=isM*.75;')
            .replace('#include <normal_fragment_maps>', `if(isC>.5&&vAux.y<.72){float px=length(fwidth(vObj)),f=1.-smoothstep(.0006,.0042,px);vec3 a=vObj*1050.;float w=sin(a.x+a.z*.6)*sin(a.y);diffuseColor.rgb*=1.+.10*w*f;normal=normalize(normal+vec3(cos(a.x+a.z*.6),cos(a.y),0.)*.05*f);}`)
            .replace('#include <opaque_fragment>', `{vec3 Vv=normalize(vViewPosition);float fr=pow(clamp(1.-abs(dot(normal,Vv)),0.,1.),2.6);float back=.35+.65*clamp(dot(-Vv,uSunV)*.5+.5,0.,1.);float up=clamp(dot(normal,uSunV)*.7+.45,0.,1.);
 outgoingLight+=uRim*fr*back*up*mix(.55,.35,isL)*vAux.x;outgoingLight+=diffuseColor.rgb*uFill*.12;
 outgoingLight+=diffuseColor.rgb*uRim*isC*pow(max(dot(-Vv,uSunV),0.),3.)*.22;
 // light bent by the waves runs over the diver
 if(uDv>.5){vec3 nW=normalize((vec4(normal,0.)*viewMatrix).xyz);vec2 cq=vHz.xz*.12+vHz.y*.03;float ca=min(texture2D(tCA,cq+vec2(uTime*.030,uTime*.018)).r,texture2D(tCA,cq.yx*.8+vec2(-uTime*.022,uTime*.028)).r);outgoingLight=outgoingLight*.92+diffuseColor.rgb*vec3(.62,.95,1.)*ca*ca*9.*smoothstep(-.1,.7,nW.y);}}
#include <opaque_fragment>`);
    };
    return m;
}
const _x = new V3, _y = new V3, _z = new V3, _m = new THREE.Matrix4, _a = new V3, _b = new V3, _c = new V3, _q = new THREE.Quaternion;
function aim(o, from, to, pole) {
    _y.copy(from).sub(to).normalize();
    _z.copy(pole).addScaledVector(_y, -pole.dot(_y)).normalize();
    _x.crossVectors(_y, _z);
    _m.makeBasis(_x, _y, _z);
    o.quaternion.setFromRotationMatrix(_m);
    o.position.copy(from);
}
function ik(up, lo, root, tgt, l1, l2, pole, end) {
    const d = _a.copy(tgt).sub(root);
    let L = d.length();
    const mx = (l1 + l2) * .995;
    if (L > mx) {
        d.multiplyScalar(mx / L);
        L = mx;
    }
    L = Math.max(L, Math.abs(l1 - l2) + .01);
    d.normalize();
    const c = cl((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), s = Math.sqrt(1 - c * c), p = _b.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
    const k = _c.copy(root).addScaledVector(d, l1 * c).addScaledVector(p, l1 * s).clone(), e = new V3().copy(root).addScaledVector(d, L);
    aim(up, root, k, pole);
    aim(lo, k, e, pole);
    if (end)
        end.copy(e);
    return e;
}
const _m2 = new THREE.Matrix4;
function makeBoard(logoRings) {
    const g = new THREE.Group(), L = 4.7, W = 1.02, N = 64, Mx = 14, pos = [], uv = [], idx = [];
    const rock = z => { const a = Math.abs(z); return .5 * Math.pow(Math.max(0, a - .55) / .45, 2) * (z > 0 ? 1.15 : .8); }, wd = z => { const a = Math.abs(z); return W / 2 * Math.pow(Math.max(0, 1 - Math.pow(a, 3.4)), .55) * (1 - .10 * Math.cos(z * PI * .5) * (1 - a)); };
    for (const side of [1, -1])
        for (let i = 0; i <= N; i++)
            for (let j = 0; j <= Mx; j++) {
                const z = i / N * 2 - 1, x = j / Mx * 2 - 1, w = wd(z * .9995);
                const th = (.055 * (1 - Math.pow(Math.abs(x), 6)) + .012) * (1 - Math.pow(Math.abs(z), 14));
                pos.push(x * w, rock(z) + side * th + (side > 0 ? .012 * x * x : 0), z * L / 2);
                uv.push(x * .5 + .5, z * .5 + .5);
            }
    const R = Mx + 1, S = (N + 1) * R;
    for (let k = 0; k < 2; k++)
        for (let i = 0; i < N; i++)
            for (let j = 0; j < Mx; j++) {
                const a = k * S + i * R + j, b = a + 1, c = a + R, d = c + 1;
                k ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d);
            }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setIndex(idx);
    G.computeVertexNormals();
    G.addGroup(0, idx.length / 2, 0);
    G.addGroup(idx.length / 2, idx.length / 2, 1);
    const tex = (under, em) => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 1024;
        const x = c.getContext('2d');
        x.fillStyle = em ? '#000' : under ? '#0a1730' : '#0d1a33';
        x.fillRect(0, 0, 256, 1024);
        const arc = (cx, cy, r, w, a, b, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, a, b); x.stroke(); };
        if (!em) {
            const q = x.createLinearGradient(0, 0, 0, 1024);
            q.addColorStop(0, under ? '#0098df' : '#123a78');
            q.addColorStop(.35, '#0b1a38');
            q.addColorStop(.7, '#0b1a38');
            q.addColorStop(1, '#f7682a');
            x.fillStyle = q;
            x.globalAlpha = .85;
            x.fillRect(0, 0, 256, 1024);
            x.globalAlpha = 1;
            if (!under) {
                x.fillStyle = 'rgba(10,14,24,.8)';
                for (const y of [330, 610]) {
                    x.beginPath();
                    x.roundRect(48, y - 95, 160, 190, 26);
                    x.fill();
                }
                x.fillStyle = 'rgba(255,255,255,.05)';
                for (let y = 0; y < 1024; y += 9)
                    x.fillRect(0, y, 256, 2);
            }
        }
        const rings = (cy, k) => { x.save(); x.translate(128, cy); x.scale(k, k * .9); const h = Math.PI / 2; arc(0, 0, 86, 18, -h - .393, -h, '#009fe3'); arc(0, 0, 86, 18, h, h + .785, '#009fe3'); arc(0, 0, 73, 8, -h, h, '#009fe3'); arc(0, 0, 61, 5, -h, h, '#1f86d8'); arc(0, 0, 50, 13, -h - .393, -h, '#1f86d8'); arc(0, 0, 50, 13, h, h + .785, '#1f86d8'); arc(0, 0, 38, 9, -h, h, '#ffaf3a'); arc(0, 0, 26, 6, 0, h + .785, '#fe6c2d'); x.restore(); };
        if (under) {
            rings(512, 1.15);
            rings(200, .7);
            rings(820, .7);
        }
        else if (!em) {
            rings(110, .6);
            rings(905, .6);
        }
        else {
            rings(110, .6);
            rings(905, .6);
        }
        if (em) {
            x.strokeStyle = '#29b6ff';
            x.lineWidth = 9;
            x.beginPath();
            x.moveTo(26, 60);
            x.lineTo(26, 964);
            x.moveTo(230, 60);
            x.lineTo(230, 964);
            x.stroke();
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
    };
    const top = new THREE.MeshStandardMaterial({ map: tex(0, 0), emissiveMap: tex(0, 1), emissive: 0xffffff, emissiveIntensity: .25, roughness: .62, metalness: .05 }), bot = new THREE.MeshStandardMaterial({ map: tex(1, 0), emissiveMap: tex(1, 1), emissive: 0xffffff, emissiveIntensity: .3, roughness: .45, metalness: .05 });
    const m = new THREE.Mesh(G, [top, bot]);
    m.castShadow = true;
    m.frustumCulled = false;
    g.add(m);
    const pts = [];
    for (let i = 0; i <= 120; i++) {
        const a = i / 120 * PI * 2, z = Math.sin(a) * .985, s = Math.sign(Math.cos(a)) || 1;
        pts.push(new V3(s * wd(z) * 1.0, rock(z) + .0, z * L / 2));
    }
    const rail = new THREE.MeshBasicMaterial({ color: 0x37bcff, toneMapped: false });
    const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 240, .009, 6, true), rail);
    r.frustumCulled = false;
    g.add(r);
    const met = new THREE.MeshStandardMaterial({ color: 0x39434f, metalness: .8, roughness: .35 }), jet = new THREE.MeshBasicMaterial({ color: 0xff9a3c, toneMapped: false }), jets = [];
    for (const s of [-1, 1]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(.085, .115, .5, 20), met);
        c.rotation.x = PI / 2;
        c.position.set(s * .2, .16, -1.92);
        c.castShadow = true;
        const d = new THREE.Mesh(new THREE.CircleGeometry(.09, 20), jet);
        d.position.set(s * .2, .16, -2.18);
        d.rotation.y = PI;
        g.add(c, d);
        jets.push(d);
    }
    g.userData = { top, bot, rail, jet, jets, mesh: m, L };
    return g;
}
function dye(o, c) { for (let i = 0; i < c.length; i += 3) {
    const r = c[i] / 255, g = c[i + 1] / 255, b = c[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0, l = .3 * r + .59 * g + .11 * b;
    let t;
    if (r <= b) {
        t = [l * .34, l * .42, l * .60];
        for (let k = 0; k < 3; k++)
            o[i + k] = Math.pow(t[k], 2.2);
        continue;
    }
    if (s > .62 && mx > .55)
        t = [.74 * mx, .33 * mx + .02, .17 * mx];
    else if (l > .52)
        t = [l * .86, l * .85, l * .82];
    else
        t = [l * .27, l * .38, l * .60 + .01];
    for (let k = 0; k < 3; k++)
        o[i + k] = Math.pow(t[k], 2.2);
} }
async function loadHero(bin, J) {
    const buf = bin, geo = {};
    for (const n in J) {
        geo[n] = {};
        for (const k in J[n]) {
            const d = J[n][k], q = new Int16Array(d.n * 3), nr = new Int8Array(d.n * 3), c = new Uint8Array(d.n * 3), ax = new Uint8Array(d.n * 2), dv = new DataView(buf, d.o);
            for (let i = 0; i < d.n; i++) {
                const o = i * 16;
                for (let j = 0; j < 3; j++) {
                    q[i * 3 + j] = dv.getInt16(o + j * 2, true);
                    nr[i * 3 + j] = dv.getInt8(o + 8 + j);
                    c[i * 3 + j] = dv.getUint8(o + 12 + j);
                }
                ax[i * 2] = dv.getInt16(o + 6, true) / 32767 * 255;
                ax[i * 2 + 1] = dv.getUint8(o + 15);
            }
            const p = new Float32Array(d.n * 3);
            for (let i = 0; i < p.length; i++)
                p[i] = q[i] / 32767 * d.s;
            const col = new Float32Array(d.n * 3);
            for (let i = 0; i < col.length; i++)
                col[i] = Math.pow(c[i] / 255, 2.2);
            dye(col, c);
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(p, 3));
            g.setAttribute('normal', new THREE.BufferAttribute(nr, 3, true));
            g.setAttribute('color', new THREE.BufferAttribute(col, 3));
            g.setAttribute('aux', new THREE.BufferAttribute(ax, 2, true));
            g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf.slice(d.io, d.io + d.i * 2)), 1));
            geo[n][k] = g;
        }
    }
    return geo;
}
function lensTex() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const q = g.createLinearGradient(0, 0, 60, 256); q.addColorStop(0, '#0b2a52'); q.addColorStop(.38, '#1070c0'); q.addColorStop(.62, '#f7a83a'); q.addColorStop(1, '#c2481c'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(86, 78, 34, 15, -.6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(170, 180, 16, 7, -.6, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function cellTex() { const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#0c1d42'; g.fillRect(0, 0, 128, 160); g.strokeStyle = '#9fb6d8'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) {
    g.beginPath();
    g.moveTo(i * 32, 0);
    g.lineTo(i * 32, 160);
    g.stroke();
} for (let i = 0; i <= 5; i++) {
    g.beginPath();
    g.moveTo(0, i * 32);
    g.lineTo(128, i * 32);
    g.stroke();
} g.lineWidth = 6; g.strokeStyle = '#d9a54e'; g.strokeRect(0, 0, 128, 160); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function clothTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); g.fillStyle = 'rgba(60,30,10,.05)'; for (let y = 0; y < h; y += 4)
    g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += 4)
    g.fillRect(x, 0, 1, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function drawCoat(g, w, h) {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#16243a');
    q.addColorStop(.55, '#1c3150');
    q.addColorStop(1, '#182a45');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#c9c4b8';
    g.fillRect(0, h * .80, w, h * .12);
    g.fillRect(0, 0, 30, h);
    g.fillRect(w - 30, 0, 30, h);
    g.fillStyle = '#c2602f';
    g.fillRect(0, h * .95, w, h * .05);
    for (const y of [.775, .93])
        g.fillRect(0, h * y, w, 7);
    g.lineWidth = 9;
    g.lineCap = 'round';
    for (let x = 32; x < w; x += 64) {
        const y = h * .866;
        g.strokeStyle = '#2c5a86';
        g.beginPath();
        g.moveTo(x - 30, y + 8);
        g.bezierCurveTo(x - 14, y - 26, x + 2, y - 20, x + 4, y - 4);
        g.bezierCurveTo(x + 6, y + 12, x + 20, y + 12, x + 30, y + 6);
        g.stroke();
    }
}
function drawTail(g, w, h) { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#a8502a'); q.addColorStop(.5, '#bf5c2e'); q.addColorStop(1, '#cc6f3c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#d2cdc2'; for (const y of [.70, .735, .77])
    g.fillRect(0, h * y, w, 14); g.fillStyle = '#22426a'; g.fillRect(0, h * .84, w, h * .16); }
class Cloth {
    constructor(nx, ny, w, len, mat, taper = 1) {
        this.nx = nx;
        this.ny = ny;
        const n = nx * ny;
        this.p = new Float32Array(n * 3);
        this.q = new Float32Array(n * 3);
        this.a = Array.from({ length: nx }, () => new V3);
        this.c = [];
        this.len = len;
        this.w = w;
        const add = (i, j, l, k) => this.c.push([i, j, l, k]);
        const sy = len / (ny - 1), wx = j => w / (nx - 1) * mix(1, taper, j / (ny - 1));
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const k = j * nx + i;
                if (j + 1 < ny)
                    add(k, k + nx, sy, 1);
                if (i + 1 < nx && j)
                    add(k, k + 1, wx(j), .8);
                if (i + 1 < nx && j + 1 < ny) {
                    const d = Math.hypot(sy, wx(j));
                    add(k, k + nx + 1, d, .35);
                    add(k + 1, k + nx, d, .35);
                }
                if (j + 2 < ny)
                    add(k, k + 2 * nx, sy * 2, .12);
            }
        const g = this.g = new THREE.BufferGeometry(), ps = new Float32Array(n * 3), cs = new Float32Array(n * 3), ax = new Float32Array(n * 2), id = [], uv = new Float32Array(n * 2);
        for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
                const k = j * nx + i;
                uv[k * 2] = i / (nx - 1);
                uv[k * 2 + 1] = 1 - j / (ny - 1);
                cs.set([1, 1, 1], k * 3);
                ax[k * 2] = mix(.75, 1, Math.min(1, j / 2));
                ax[k * 2 + 1] = .94 * .5;
                if (i + 1 < nx && j + 1 < ny)
                    id.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1);
            }
        for (let k = 0; k < n; k++)
            ax[k * 2 + 1] = .80 * .92;
        g.setAttribute('position', new THREE.BufferAttribute(ps, 3).setUsage(THREE.DynamicDrawUsage));
        g.setAttribute('color', new THREE.BufferAttribute(cs, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.setAttribute('aux', new THREE.BufferAttribute(ax, 2));
        g.setIndex(id);
        g.computeVertexNormals();
        this.m = new THREE.Mesh(g, mat);
        this.m.castShadow = true;
        this.m.frustumCulled = false;
        this.init = 0;
        this.o = new V3;
    }
    move(o) { const x = o.x - this.o.x, y = o.y - this.o.y, z = o.z - this.o.z; this.o.copy(o); const far = x * x + y * y + z * z > 64; if (far || !this.init) {
        this.init = 1;
        for (let j = 0; j < this.ny; j++)
            for (let i = 0; i < this.nx; i++) {
                const k = (j * this.nx + i) * 3, a = this.a[i];
                this.p[k] = this.q[k] = a.x;
                this.p[k + 1] = this.q[k + 1] = a.y - j * this.len / (this.ny - 1) * .8;
                this.p[k + 2] = this.q[k + 2] = a.z;
            }
    }
    else
        for (let k = 0; k < this.p.length; k += 3) {
            this.p[k] += x;
            this.q[k] += x;
            this.p[k + 1] += y;
            this.q[k + 1] += y;
            this.p[k + 2] += z;
            this.q[k + 2] += z;
        } }
    step(h, t, wx, wy, wz, ws, caps, ph, side) {
        const { p, q, nx, ny } = this;
        const G = 11, pt = [wz, 0, -wx], pl = Math.hypot(wx, wz) || 1;
        for (let j = 1; j < ny; j++) {
            const f = j / (ny - 1);
            for (let i = 0; i < nx; i++) {
                const k = (j * nx + i) * 3;
                const fl = (Math.sin(t * (9 + ws * .28) - j * .95 + ph) + .6 * Math.sin(t * (15 + ws * .4) - j * 1.7 + i * .8 + ph * 2)) * (1.2 + ws * .75) * f;
                const fu = Math.sin(t * (11 + ws * .3) - j * 1.25 + i * .9 + ph) * (.8 + ws * .42) * f;
                const e = [wx + pt[0] / pl * fl * side, wy - G + fu, wz + pt[2] / pl * fl * side];
                for (let a = 0; a < 3; a++) {
                    const v = (p[k + a] - q[k + a]) * .965;
                    q[k + a] = p[k + a];
                    p[k + a] += cl(v, -.12, .12) + e[a] * h * h;
                }
            }
        }
        for (let it = 0; it < 4; it++) {
            for (let i = 0; i < nx; i++) {
                const a = this.a[i];
                p[i * 3] = a.x;
                p[i * 3 + 1] = a.y;
                p[i * 3 + 2] = a.z;
            }
            for (const [i, j, l, s] of this.c) {
                const a = i * 3, b = j * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], d = Math.sqrt(x * x + y * y + z * z) + 1e-6;
                let r = (d - l) / d * s * .5;
                const A = i < nx ? 0 : j < nx ? 2 : 1, B = j < nx ? 0 : i < nx ? 2 : 1;
                p[a] += x * r * A;
                p[a + 1] += y * r * A;
                p[a + 2] += z * r * A;
                p[b] -= x * r * B;
                p[b + 1] -= y * r * B;
                p[b + 2] -= z * r * B;
            }
            for (const c of caps)
                for (let k = nx * 3; k < p.length; k += 3) {
                    const x = p[k] - c.a.x, y = p[k + 1] - c.a.y, z = p[k + 2] - c.a.z;
                    const u = cl((x * c.d.x + y * c.d.y + z * c.d.z) / c.l, 0, 1), dx = x - c.d.x * u, dy = y - c.d.y * u, dz = z - c.d.z * u, d = dx * dx + dy * dy + dz * dz;
                    if (d < c.r * c.r) {
                        const e = c.r / (Math.sqrt(d) + 1e-6) - 1;
                        p[k] += dx * e;
                        p[k + 1] += dy * e;
                        p[k + 2] += dz * e;
                    }
                }
        }
    }
    draw() { const a = this.g.attributes.position; a.array.set(this.p); a.needsUpdate = true; this.g.computeVertexNormals(); }
}
const up = new V3(0, 1, 0), C = h => new THREE.Color(h);
class Rider {
    constructor(geo) {
        geo = geo.hero;
        this.root = new THREE.Group();
        this.mat = heroMaterial();
        this.board = makeBoard();
        this.root.add(this.board);
        this.body = new THREE.Group();
        this.body.position.y = .07;
        this.root.add(this.body);
        this.cloths = new THREE.Group();
        const M = k => { const m = new THREE.Mesh(geo[k], this.mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; return m; };
        this.pelvis = new THREE.Group();
        this.body.add(this.pelvis);
        this.pelvis.add(this.skirt = M('skirt'));
        this.torso = new THREE.Group();
        this.pelvis.add(this.torso);
        this.torso.add(M('torso'));
        this.head = new THREE.Group();
        this.head.scale.setScalar(.83);
        this.torso.add(this.head);
        this.head.add(M('head'));
        const lt = lensTex();
        this.lens = new THREE.MeshStandardMaterial({ map: lt, emissiveMap: lt, emissive: 0xffffff, emissiveIntensity: .08, roughness: .08, metalness: .3 });
        for (const s of [-1, 1]) {
            const g = new THREE.SphereGeometry(.0445, 28, 14, 0, PI * 2, 0, PI / 2);
            const p = g.attributes.position, u = g.attributes.uv;
            for (let i = 0; i < p.count; i++)
                u.setXY(i, .5 - p.getX(i) / .09 * (1), .5 + p.getZ(i) / .09 * -1);
            g.rotateX(PI / 2);
            const m = new THREE.Mesh(g, this.lens);
            m.scale.set(1, .94, .42);
            m.position.set(s * .0515, .159, .1255);
            m.rotation.y = s * .30;
            this.head.add(m);
        }
        const sheet = new THREE.Mesh(new THREE.BoxGeometry(.150, .165, .008), new THREE.MeshStandardMaterial({ map: cellTex(), roughness: .2, metalness: .3 }));
        sheet.position.set(0, .180, -.187);
        sheet.rotation.x = .06;
        sheet.castShadow = true;
        this.torso.add(sheet);
        this.cells = [0, 1, 2].map(i => { const mt = new THREE.MeshBasicMaterial({ color: 0x111111 }); const m = new THREE.Mesh(new THREE.CapsuleGeometry(.0095, .030, 4, 10), mt); m.position.set((i - 1) * .036, .078, -.186); this.torso.add(m); return mt; });
        this.L = [-1, 1].map(s => { const o = { s }; for (const k of ['uarm', 'farm', 'thigh', 'shin', 'foot']) {
            o[k] = M(k);
            this.body.add(o[k]);
        } return o; });
        this.watch = new THREE.MeshBasicMaterial({ color: C(0x29b6ff) });
        const w = new THREE.Mesh(new THREE.BoxGeometry(.030, .034, .012), this.watch);
        w.position.set(0, -.095, -.045);
        this.L[1].farm.add(w);
        this.t = 0;
        this.k = { lean: 0, crouch: 0, air: 0, cheer: 0, brake: 0, fly: 0, kick: 0, boost: 0, stand: 0, grab: 0, think: 0, point: 0 };
        this.hs = new THREE.Vector2;
        this.hv = new THREE.Vector2;
        this.sv = new V3;
        this.pp = new V3;
        this.acc = 0;
        const cm = (w, h, f) => { const m = heroMaterial({ side: 2, map: clothTex(w, h, f) }); m.userData.u = this.mat.userData.u; return m; };
        const mc = cm(1024, 512, drawCoat), mt = cm(128, 1024, drawTail);
        this.NC = 23;
        this.coat = new Cloth(this.NC, 9, 1.75, .80, mc, 1.55);
        this.tails = [new Cloth(4, 18, .20, 1.95, mt, 1.6), new Cloth(4, 15, .17, 1.45, mt, 1.6)];
        this.cloths.add(this.coat.m, this.tails[0].m, this.tails[1].m);
        this.caps = [0, 1, 2, 3, 4].map(() => ({ a: new V3, d: new V3, l: 1, r: .1 }));
    }
    update(dt, s) {
        this.t += dt;
        const k = this.k, t = this.t;
        for (const n in k)
            k[n] = damp(k[n], s[n] || 0, n == 'crouch' ? 14 : n == 'lean' ? 9 : n == 'air' ? 8 : n == 'think' || n == 'point' ? 4 : 12, dt);
        const st = k.stand, ss = 1 - st, fly = k.fly * ss, kk = Math.sin(PI * (s.kickT || 0));
        const bob = Math.sin(t * (3.2 + 4 * s.speed)) * .007 * (1 - k.air) * ss + Math.sin(t * 1.7) * .004 * st, al = Math.abs(k.lean);
        const cr = cl(.24 + .40 * k.crouch + .24 * al + .14 * k.boost - .14 * k.air + .10 * k.brake + .50 * k.grab + .30 * kk - .25 * fly, .02, .82) * ss;
        const legs = D.thigh + D.shin, h = legs * (1 - cr * .60) * (1 - .012 * st) + D.ankle, lean = k.lean * ss;
        const P = { feet: [], hands: [] }, yaw = mix(1.08, s.standYaw ?? 0, st), spread = mix(.30 - .05 * k.air, .085, st), lift = k.air * .03 * (1 - k.grab) * (1 - fly) + kk * .30;
        for (const q of [-1, 1])
            P.feet.push({ p: new V3(st * q * .088 * Math.cos(yaw) + q * .015 * ss - lean * .02, D.ankle + lift + k.air * ss * .02 * (1 - kk), -q * spread * ss - st * q * .088 * Math.sin(yaw) + st * (q < 0 ? .03 : -.02) * Math.cos(yaw)), yaw: mix(q < 0 ? .92 : 1.42, yaw + q * .22, st), pitch: lift * .7 });
        P.hip = new V3(-lean * .15 - .05 * cr + .02 * st * Math.sin(t * .9), h + bob + lift, .05 * k.boost - .07 * k.brake - .02);
        const cy = Math.cos(yaw), sy = Math.sin(yaw), Lx = -lean * .40, Lz = .10 * s.speed + .34 * k.boost - .34 * k.brake + .18 * k.crouch - .08 * k.air - .05 * fly;
        P.pitch = cl((.06 + .36 * cr) * ss + Lz * cy + Lx * sy, -.6, 1);
        P.roll = cl(-(Lx * cy - Lz * sy), -.6, .6);
        P.ty = mix(-.50 - .25 * fly, -.06 * k.point, st);
        P.tp = (.05 + .24 * cr) * ss + .05 * st + .07 * k.think - .10 * k.cheer;
        P.tr = 0;
        P.hy = mix(-(yaw - .42) * .62 - lean * .28, s.lookYaw || 0, st) + .10 * k.think * Math.sin(t * .6);
        P.hp = mix(-.10 - .40 * cr - .20 * k.boost + .03 * Math.sin(t * 1.3), (s.lookPitch || 0) + .14 * k.think - .28 * k.cheer, st);
        P.hr = lean * .20 * ss + .03 * Math.sin(t * 1.1) * st + .13 * k.think;
        P.sq = cr;
        const pv = this.pelvis;
        pv.position.copy(P.hip);
        pv.rotation.set(P.pitch, yaw, P.roll, 'YXZ');
        this.torso.position.set(0, D.waist, 0);
        this.torso.rotation.set(P.tp, P.ty, P.tr, 'YXZ');
        this.head.position.set(0, D.neck, -.004);
        if (dt > 0) {
            const v = _a.copy(P.hip).sub(this.pp).divideScalar(dt), ax = cl((v.x - this.sv.x) * .02, -.25, .25), ay = cl((v.y - this.sv.y) * .03, -.3, .3);
            this.sv.copy(v);
            this.pp.copy(P.hip);
            const g = Math.min(dt, 1 / 30);
            this.hv.x += (-this.hs.x * 160 - this.hv.x * 14 + ay * 60) * g;
            this.hv.y += (-this.hs.y * 160 - this.hv.y * 14 + ax * 60) * g;
            this.hs.x = cl(this.hs.x + this.hv.x * g, -.10, .10);
            this.hs.y = cl(this.hs.y + this.hv.y * g, -.10, .10);
        }
        this.head.rotation.set(P.hp + this.hs.x, P.hy, P.hr + this.hs.y, 'YXZ');
        this.skirt.scale.set(1, 1 - .15 * cr, 1 + .35 * cr);
        const w = Math.sin(t * 2.1) * .02, sh = P.hip.clone().add(_b.set(0, D.waist + D.sh * .78, 0));
        const loc = (x, y, z) => new V3(x, y, z).applyAxisAngle(up, yaw).add(P.hip);
        for (const q of [-1, 1]) {
            const fr = q < 0;
            const H = new V3(sh.x + .13 - lean * .10 + (fr ? .02 : -.05), sh.y - .10 + (fr ? .01 : .07) + w * q + k.air * .13 + .10 * k.brake - .10 * k.crouch, sh.z - q * (.30 + .02 * k.air) * (1 - .30 * k.boost));
            if (k.boost > .01)
                H.add(_b.set(-.14 * k.boost, -.05 * k.boost, (fr ? -.10 : -.16) * k.boost));
            const dg = cl((al - .5) / .4, 0, 1) * (1 - k.air) * ss * ((lean < 0) === fr ? 1 : 0);
            if (dg > .01)
                H.lerp(_c.set(P.hip.x - Math.sign(lean) * .36, .10, fr ? .16 : -.16), dg * .85);
            else if (al > .5)
                H.y += .10 * (al - .5);
            if (k.grab > .01 && !fr)
                H.lerp(_c.set(.20, .10 + lift, .02), k.grab);
            if (k.grab > .01 && fr)
                H.y += .16 * k.grab;
            if (kk > .01)
                H.y += .10 * kk;
            if (fly > .01)
                H.lerp(_c.set(sh.x - .02, sh.y + .10 + .03 * Math.sin(t * 7 + q), sh.z - q * .40), fly);
            if (st > .001) {
                const R = s.hips ? loc(q * .165, .055, .035) : loc(q * .20, -.055, .055);
                if (k.think > .01)
                    R.lerp(fr ? loc(.035, D.waist + D.neck - .005, .175) : loc(-.02, .17, .170), k.think);
                if (k.point > .01 && fr)
                    R.lerp(loc(-.16, D.waist + D.sh + .05, .33), k.point);
                if (k.cheer > .01)
                    R.lerp(loc(q * .24, D.waist + D.sh + .27 + .03 * Math.sin(t * 8 + q), .06), k.cheer * st);
                H.lerp(R, st);
            }
            else if (k.cheer > .01 && fr)
                H.y += .25 * k.cheer;
            if (s.hold && s.hold[fr ? 0 : 1])
                H.copy(s.hold[fr ? 0 : 1]);
            P.hands.push(H);
        }
        pv.updateMatrix();
        this.torso.updateMatrix();
        const T = _m2.multiplyMatrices(pv.matrix, this.torso.matrix);
        this.L.forEach((l, i) => {
            const q = l.s, hip = new V3(q * D.hx, -.01, 0).applyMatrix4(pv.matrix), f = P.feet[i];
            const kp = new V3(q * (.35 + .35 * cr), 0, 1).applyQuaternion(pv.quaternion);
            const end = ik(l.thigh, l.shin, hip, f.p, D.thigh, D.shin, kp);
            l.foot.position.copy(end);
            l.foot.rotation.set(f.pitch || 0, f.yaw, 0, 'YXZ');
            const so = new V3(q * D.shx, D.sh, -.004).applyMatrix4(T), ep = new V3(q * (.6 - .2 * k.think), -.6, -.65 + .5 * k.think).applyQuaternion(pv.quaternion);
            ik(l.uarm, l.farm, so, P.hands[i], D.ua, D.fa, ep);
            l.farm.scale.x = q < 0 ? -1 : 1;
        });
        this.board.rotation.z = (s.kickT ? s.kickT * s.kickT * (3 - 2 * s.kickT) : 0) * PI * 2 * (s.kickN || 1);
        const e = s.energy || 0;
        this.cells.forEach((m, i) => { const v = cl(e * 3 - i, 0, 1); m.color.setRGB(.05 + .25 * v, .07 + 1.2 * v, .12 + 2.6 * v); });
        this.watch.color.setRGB(.25, 1.1 + .3 * Math.sin(t * 4), 2.4);
    }
    cloth(dt, vel, wind = 1) {
        if (dt <= 0)
            return;
        this.root.updateMatrixWorld(true);
        const B = this.pelvis.matrixWorld, TM = this.torso.matrixWorld, sc = this.body.scale.y, o = _o.setFromMatrixPosition(B);
        const n = this.NC;
        for (let i = 0; i < n; i++) {
            const a = .50 + (PI * 2 - 1.0) * i / (n - 1);
            this.coat.a[i].set(Math.sin(a) * .142, .012, Math.cos(a) * .116).applyMatrix4(B);
        }
        this.tails.forEach((c, q) => { for (let i = 0; i < 4; i++) {
            const u = i / 3 - .5;
            c.a[i].set((q ? -.055 : .050) + u * .075, .338 + u * (q ? -.03 : .03), -.122 - .012 * Math.abs(u)).applyMatrix4(TM);
        } });
        const C5 = this.caps;
        this.L.forEach((l, i) => { l.thigh.getWorldPosition(C5[i * 2].a); l.shin.getWorldPosition(C5[i * 2 + 1].a); l.foot.getWorldPosition(_p); C5[i * 2].d.copy(C5[i * 2 + 1].a).sub(C5[i * 2].a); C5[i * 2 + 1].d.copy(_p).sub(C5[i * 2 + 1].a); C5[i * 2].r = .102 * sc; C5[i * 2 + 1].r = .078 * sc; });
        C5[4].a.copy(o);
        C5[4].d.set(0, .36, 0).multiplyScalar(sc).applyQuaternion(this.pelvis.getWorldQuaternion(_q2));
        C5[4].r = .12 * sc;
        for (const c of C5)
            c.l = c.d.lengthSq() + 1e-6;
        const ws = Math.min(34, vel.length()), t = this.t, g = .6 + .4 * Math.sin(t * .7) * Math.sin(t * 1.9);
        let x = -vel.x * 1.05, y = -vel.y * .55 + ws * .16, z = -vel.z * 1.05;
        x += 1.6 * g * wind;
        z += (2.6 + 2 * g) * wind;
        const L = Math.hypot(x, y, z), mx = 34;
        if (L > mx) {
            x *= mx / L;
            y *= mx / L;
            z *= mx / L;
        }
        const all = [this.coat, ...this.tails];
        for (const c of all)
            c.move(o);
        this.acc = Math.min(.05, this.acc + dt);
        while (this.acc >= 1 / 90) {
            this.acc -= 1 / 90;
            this.coat.step(1 / 90, t, x * .62, y * .6, z * .62, ws * .55, C5, 0, 1);
            this.tails[0].step(1 / 90, t, x, y + 2.5, z, ws, _nocap(C5), 0, 1);
            this.tails[1].step(1 / 90, t, x, y + 1.5, z, ws, _nocap(C5), 1.9, 1);
        }
        for (const c of all)
            c.draw();
    }
}
const _o = new V3, _p = new V3, _q2 = new THREE.Quaternion, _nocap = c => [c[4]];
export { heroMaterial, makeBoard, loadHero, damp, Rider };
