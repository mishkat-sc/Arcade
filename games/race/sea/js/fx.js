import * as THREE from 'three';
import { U, AIR } from './env.js';
import { height } from './sea.js';
let NEAR = { value: 9 };
class Pool {
    constructor(n, add) {
        this.n = n;
        this.i = 0;
        this.p = new Float32Array(n * 3);
        this.v = new Float32Array(n * 3);
        this.c = new Float32Array(n * 4);
        this.s = new Float32Array(n * 2);
        this.l = new Float32Array(n);
        this.L = new Float32Array(n).fill(1);
        this.a = new Float32Array(n);
        this.g = new Float32Array(n);
        this.gs = new Float32Array(n);
        this.dr = new Float32Array(n);
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        const A = (k, a, s) => { const b = new THREE.InstancedBufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
        this.b = [A('ip', this.p, 3), A('ic', this.c, 4), A('is', this.s, 2)];
        this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...U, uNear: NEAR }, vertexShader: `uniform float uNear;attribute vec3 ip;attribute vec4 ic;attribute vec2 is;varying vec4 vC;varying vec2 q;varying vec3 vP;varying float r;void main(){q=position.xy;vC=ic;r=is.y;vP=ip;vec4 m=viewMatrix*vec4(ip,1.);float c=cos(is.y),s=sin(is.y);m.xy+=mat2(c,s,-s,c)*position.xy*is.x;vC.a*=` + (add ? `smoothstep(3.,9.,-m.z)` : `smoothstep(2.,5.,-m.z)*mix(.16,1.,smoothstep(uNear*.8,uNear*1.25,-m.z))`) + `;vec4 g=projectionMatrix*m;vec4 z=m;z.xyz*=1.-min(.6,is.x*1.3/max(1.,-m.z));vec4 h=projectionMatrix*z;g.z=h.z/h.w*g.w;gl_Position=ic.a<=0.?vec4(2.):g;}`,
            fragmentShader: AIR + `varying vec4 vC;varying vec2 q;varying vec3 vP;varying float r;void main(){float d=dot(q,q);if(d>1.)discard;` + (add ? `float a=pow(1.-d,3.);gl_FragColor=vec4(vC.rgb*(a+pow(1.-d,16.)*2.)*mix(1.,.45,smoothstep(.8,1.25,uSky.b)),vC.a);` : `vec4 t=texture2D(tN,q*.075+vec2(r*.37,r*.71)),t2=texture2D(tN,q*.21+vec2(r*.9,r*.23));float n=t.r*.62+t2.g*.38;float a=1.-smoothstep(.18,.92,sqrt(d)+(.52-n)*2.1);a*=.45+.9*t2.b;float li=clamp(.45+(texture2D(tN,(q+vec2(.25,.6))*.075+vec2(r*.37,r*.71)).r-t.r)*-3.2,0.,1.);vec3 V=normalize(vP-cameraPosition);float bk=pow(max(dot(V,uSun),0.),3.);vec3 c=vC.rgb*uFoam*(mix(uSunC,vec3(dot(uSunC,vec3(.33))),.35)*(.12+.17*li+.20*bk)+uSky*.62);gl_FragColor=vec4(fogc(c,vP),clamp(a,0.,1.)*vC.a);`) + `}` }));
        this.m.frustumCulled = false;
        this.m.renderOrder = 20;
    }
    add(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav, drag) { const i = this.i = (this.i + 1) % this.n, k = i * 3; this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.l[i] = this.L[i] = life; this.s[i * 2] = size; this.s[i * 2 + 1] = Math.random() * 6.28; this.gs[i] = grow; this.c[i * 4] = r; this.c[i * 4 + 1] = g; this.c[i * 4 + 2] = b; this.c[i * 4 + 3] = 0; this.a[i] = a; this.g[i] = grav; this.dr[i] = drag; }
    update(dt) { const { p, v, c, s, l, L } = this; for (let i = 0; i < this.n; i++) {
        if (l[i] <= 0) {
            c[i * 4 + 3] = 0;
            continue;
        }
        l[i] -= dt;
        const k = i * 3, d = Math.exp(-this.dr[i] * dt);
        v[k] *= d;
        v[k + 1] = v[k + 1] * d - this.g[i] * dt;
        v[k + 2] *= d;
        p[k] += v[k] * dt;
        p[k + 1] += v[k + 1] * dt;
        p[k + 2] += v[k + 2] * dt;
        s[i * 2] += this.gs[i] * dt;
        const t = Math.max(0, l[i] / L[i]);
        c[i * 4 + 3] = this.a[i] * Math.min(1, (1 - t) * 9) * t;
    } for (const b of this.b)
        b.needsUpdate = true; }
}
const R = (a = 1) => (Math.random() - .5) * 2 * a;
class FX {
    constructor(low) { this.sand = new Pool(low ? 600 : 1500, 0); this.lite = new Pool(low ? 400 : 1100, 1); this.g = new THREE.Group(); this.g.add(this.sand.m, this.lite.m); this.acc = 0; this.am = 0; this.k = low ? .5 : 1; }
    spray(p, q, v, o, dt) {
        const sp = o.speed;
        if (sp < 4)
            return;
        this.acc += dt * this.k * (18 + sp * 2.6 + Math.abs(o.carve) * sp * 9 + o.brake * sp * 5);
        const n = Math.floor(this.acc);
        this.acc -= n;
        const rt = new THREE.Vector3(1, 0, 0).applyQuaternion(q), fw = new THREE.Vector3(0, 0, 1).applyQuaternion(q), s = Math.sign(o.carve) || 1, c = Math.abs(o.carve);
        for (let i = 0; i < n; i++) {
            const side = Math.random() < .5 + .5 * c ? -s : s, al = Math.random() * 3.6 - 2.1, off = .42 * side, pw = side == -s ? c : 0, t = Math.random();
            const x = p.x + rt.x * off + fw.x * al - v.x * dt * t, y = p.y + rt.y * off + fw.y * al + .05, z = p.z + rt.z * off + fw.z * al - v.z * dt * t;
            const out = (1.5 + pw * sp * .36) * (.5 + Math.random() * .8), upv = (.8 + pw * sp * .24) * (.35 + Math.random());
            const big = Math.random() < .35;
            this.sand.add(x, y, z, v.x * .42 + rt.x * side * out + R(.7), upv + R(.3), v.z * .42 + rt.z * side * out + R(.7), big ? .9 + Math.random() * .7 : .5 + Math.random() * .45, big ? .22 + Math.random() * .2 : .05 + Math.random() * .08, big ? 1.5 + pw : .25, .98, .98, 1., big ? .24 + .20 * pw : .85, big ? 3.5 : 13, big ? 1.8 : .5);
        }
        const hot = Math.min(1, Math.max(0, (sp - 15) / 22)) * (.20 + 1.05 * c) + (o.boost ? .25 : 0);
        this.pl = (this.pl || 0) + dt * this.k * 70 * hot;
        while (this.pl > 1) {
            this.pl--;
            const t = Math.random(), sd = c > .25 ? -s : R() > 0 ? 1 : -1, u = Math.random();
            this.sand.add(p.x - v.x * dt * t - fw.x * 1.4 + rt.x * sd * .5, p.y + .25, p.z - v.z * dt * t - fw.z * 1.4 + rt.z * sd * .5, v.x * (.18 + .22 * u) + rt.x * sd * (1.5 + c * sp * .26 * u) + R(1.2), 1.6 + (2.2 + c * sp * .17) * (.3 + u), v.z * (.18 + .22 * u) + rt.z * sd * (1.5 + c * sp * .26 * u) + R(1.2), .75 + Math.random() * .85, .55 + Math.random() * .5, 3.4 + 2.6 * c, 1, 1, 1, .20 + .16 * c, 4.2, 1.5);
        }
    }
    burst(p, n, pw, sz = 1) { this.rip && this.rip.hit(p.x, p.z, .8 + pw * .11, Math.min(.24, .05 + pw * .017), Math.min(1, .45 + pw * .05)); n *= this.k; for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, s = (.4 + Math.random()) * pw, b = Math.random() < .5;
        this.sand.add(p.x + Math.cos(a) * .6, p.y + .1, p.z + Math.sin(a) * .6, Math.cos(a) * s, (.2 + Math.random() * .7) * pw * .6, Math.sin(a) * s, b ? 1 + Math.random() * .7 : .6 + Math.random() * .4, b ? .35 * sz : .09 * sz, b ? 2.4 * sz : .2, .98, .98, 1., b ? .26 : .9, b ? 3 : 12, b ? 1.9 : .6);
    } }
    geyser(p, k) {
        this.rip && this.rip.hit(p.x, p.z, 3.4, .24, 1);
        const A = (n, f) => { n *= this.k * k; for (let i = 0; i < n; i++)
            f(); }, a = () => Math.random() * 6.283;
        A(170, () => { const q = a(), r = Math.random() * 2.6, u = Math.random(); this.sand.add(p.x + Math.cos(q) * r, p.y - 1 + u * 3, p.z + Math.sin(q) * r, Math.cos(q) * (1 + 3 * u), (16 + 34 * Math.random()) * Math.sqrt(k), Math.sin(q) * (1 + 3 * u) - 9, 1.6 + Math.random() * 1.3, .8 + Math.random() * 1.1, 3.6, 1, 1, 1, .42, 13, .55); });
        A(150, () => { const q = a(), s = 9 + Math.random() * 13; this.sand.add(p.x + Math.cos(q) * 2, p.y + .3, p.z + Math.sin(q) * 2, Math.cos(q) * s, 7 + Math.random() * 13, Math.sin(q) * s, 1.2 + Math.random() * .9, .5 + Math.random() * .9, 3, 1, 1, 1, .40, 16, .7); });
        A(260, () => { const q = a(), s = Math.random() * 12; this.sand.add(p.x, p.y, p.z, Math.cos(q) * s, 14 + Math.random() * 30 * Math.sqrt(k), Math.sin(q) * s - 8, 1.5 + Math.random(), .06 + Math.random() * .13, .03, 1, 1, 1, .95, 17, .2); });
        A(26, () => { const q = a(), r = Math.random() * 9; this.sand.add(p.x + Math.cos(q) * r, p.y + 1 + Math.random() * 6, p.z + Math.sin(q) * r, Math.cos(q) * 3, 2 + Math.random() * 4, Math.sin(q) * 3 - 3, 3 + Math.random() * 1.6, 3 + Math.random() * 3, 3, 1, 1, 1, .17, .6, .8); });
    }
    trail(p, v, n, k) { for (let i = 0; i < n; i++) {
        const t = Math.random() * .016, b = Math.random() < .4;
        this.sand.add(p.x - v.x * t + R(.8), p.y - v.y * t - .3 + R(.4), p.z - v.z * t + R(.8), v.x * .45 + R(2), v.y * .55 + R(2), v.z * .55 + R(2), b ? 1.1 : 1.4, b ? .5 : .05 + Math.random() * .09, b ? 2.6 : .02, 1, 1, 1, (b ? .26 : .9) * k, 13, b ? .9 : .25);
    } }
    sparks(p, n, pw, c = [1, .6, .15], g = 4, sz = .12) { n *= this.k; for (let i = 0; i < n; i++)
        this.lite.add(p.x, p.y, p.z, R(pw), R(pw) + pw * .4, R(pw), .4 + Math.random() * .7, sz * (.28 + Math.random() * .4), 0, c[0] * 2, c[1] * 2, c[2] * 2, 1, g, 1.6); }
    ambient(cam, v, dt) { this.am += dt * 26 * this.k; while (this.am > 1) {
        this.am--;
        const a = Math.random() * 6.28, d = 6 + Math.random() * 34, x = cam.x + Math.sin(a) * d + v.x * .8, z = cam.z + Math.cos(a) * d + v.z * .8;
        this.sand.add(x, height(x, z) + .2 + Math.random() * 1.2, z, 1.5 + R(1), .4 + Math.random() * .8, -6 - Math.random() * 5, 1.3, .12 + Math.random() * .3, .8, .98, .98, 1., .10, -.1, .1);
    } }
    crests(p, v, dt, amp) { this.cr = (this.cr || 0) + dt * 60 * this.k * Math.min(1.6, amp); while (this.cr > 1) {
        this.cr--;
        const a = Math.atan2(v.x, v.z) + R(1.1), d = 10 + Math.random() * 75, x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = height(x, z);
        if (y < amp * 4.1)
            continue;
        this.sand.add(x, y + .4, z, 1 + R(1), 1.6 + Math.random() * 1.6, -6 - Math.random() * 5, 1.5 + Math.random() * .8, .7 + Math.random() * .6, 2.4, 1, 1, 1, .16, .6, .7);
        for (let i = 0; i < 6; i++)
            this.sand.add(x + R(3.2), y + .1 + Math.random() * .4, z + R(1), 1.5 + R(1.2), 1.4 + Math.random() * 2.2, -7 - Math.random() * 6, .6 + Math.random() * .6, .06 + Math.random() * .12, 1.3, .98, .98, 1., .26, 3.4, .7);
    } }
    firework(x, y, z, c) { for (let i = 0; i < 46 * this.k; i++) {
        const u = R(), a = Math.random() * 6.28, s = Math.sqrt(1 - u * u), w = 26 * (.85 + Math.random() * .2);
        this.lite.add(x, y, z, Math.cos(a) * s * w, u * w, Math.sin(a) * s * w, 1.6 + Math.random() * .7, 2.2, -.6, c[0] * 3, c[1] * 3, c[2] * 3, 1, 7, 1.1);
    } }
    update(dt) { this.sand.update(dt); this.lite.update(dt); }
}
export { FX, NEAR };
