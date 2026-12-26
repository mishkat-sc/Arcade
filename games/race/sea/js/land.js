import * as T from 'three';
import { V, C, std, mix, U, hz, PI, sst, clamp, damp, glow, pixels, planes, SKY } from './env.js';
import { sea, seaAt, height } from './sea.js';
const M4 = new T.Matrix4, Q = new T.Quaternion, E = new T.Euler, A = V(), B = V();
let seed = 7;
const rs = v => seed = v;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * rnd();
const HS = {}, mute = c => { c.getHSL(HS); return c.setHSL(HS.h, HS.s * .70, HS.l * .90); };
class Kit {
    constructor() { this.L = []; }
    add(g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) { g = g.index ? g.toNonIndexed() : g.clone(); g.applyMatrix4(M4.compose(A.set(...p), Q.setFromEuler(E.set(...r)), B.set(...(Array.isArray(s) ? s : [s, s, s])))); this.L.push([g, mute(c instanceof T.Color ? c.clone() : C(c))]); return this; }
    geo() { let n = 0; for (const [g] of this.L)
        n += g.attributes.position.count; const p = new Float32Array(n * 3), N = new Float32Array(n * 3), c = new Float32Array(n * 3); let o = 0; for (const [g, k] of this.L) {
        p.set(g.attributes.position.array, o * 3);
        N.set(g.attributes.normal.array, o * 3);
        for (let i = 0; i < g.attributes.position.count; i++)
            k.toArray(c, (o + i) * 3);
        o += g.attributes.position.count;
    } const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
}
let KM;
const kitMat = () => KM || (KM = std(0xffffff, { vertexColors: true, roughness: .42, metalness: .0, side: 2 }), KM.userData.turb = 1, KM);
const nite = () => mix(.42, 1, U.uMoon.value);
const lamp = k => { const m = hz(new T.MeshBasicMaterial({ vertexColors: true })); m.color.setScalar(k); return m; };
const cyl = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n), tor = (r, w, m = 8, n = 48) => new T.TorusGeometry(r, w, m, n), sph = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b), box = (x, y, z) => new T.BoxGeometry(x, y, z), cap = (r, l, a = 6, b = 14) => new T.CapsuleGeometry(r, l, a, b);
const WH = 0xc8c9c6, YE = 0xf29a1c, DK = 0x1a2942, OR = 0xf7682a, BL = 0x37bcff;
const UP = V(0, 1, 0), FW = V(0, 0, 1), E2 = new T.Quaternion;
class Floats {
    constructor(par, list, low) {
        this.n = low ? 40 : 64;
        this.L = list.map(([x, z], i) => ({ x, z, on: 0, k: 0, b: 0, bv: 0, a: i * 1.7 }));
        const g = low ? 14 : 22, k = new Kit, l = new Kit, c = new Kit;
        k.add(cyl(1.25, .95, .85, g), 0xd9dde2, [0, 0, 0]).add(tor(1.22, .13, 6, g), DK, [0, .10, 0], [PI / 2, 0, 0]).add(cyl(1.27, 1.27, .20, g), OR, [0, .34, 0]).add(cyl(1.02, 1.2, .12, g), DK, [0, .48, 0]);
        for (let i = 0; i < 3; i++) {
            const a = i * PI * 2 / 3;
            k.add(cyl(.045, .055, 3.3, 6), 0xd9dde2, [Math.sin(a) * .36, 2.1, Math.cos(a) * .36], [-Math.cos(a) * .17, 0, Math.sin(a) * .17]);
        }
        k.add(cyl(.05, .05, 1.1, 6), DK, [0, 4.0, 0]).add(tor(.42, .035, 5, 16), DK, [0, 2.1, 0], [PI / 2, 0, 0]);
        k.add(box(.05, .05, 1.0), DK, [0, 3.72, 0]).add(box(.03, .34, .36), OR, [0, 3.80, -.52]);
        l.add(sph(.17, 10, 8), 0xffa040, [0, 3.42, 0]).add(tor(1.05, .05, 6, g + 6), 0xff8a35, [0, .56, 0], [PI / 2, 0, 0]);
        c.add(sph(.09, 8, 6), DK, [0, 0, 0]);
        for (let i = 0; i < 3; i++) {
            const a = i * PI * 2 / 3;
            c.add(box(.62, .035, .035), DK, [Math.cos(a) * .31, 0, -Math.sin(a) * .31], [0, a, 0]).add(new T.SphereGeometry(.2, 10, 6, 0, PI), OR, [Math.cos(a) * .66, 0, -Math.sin(a) * .66], [0, a, 0]);
        }
        const mt = std(0xffffff, { vertexColors: true, roughness: .5, metalness: .05, side: 2 });
        mt.userData.self = 1.6;
        this.a = new T.InstancedMesh(k.geo(), mt, this.n);
        this.b = new T.InstancedMesh(l.geo(), lamp(1), this.n);
        this.c = new T.InstancedMesh(c.geo(), mt, this.n);
        this.b.instanceColor = new T.InstancedBufferAttribute(new Float32Array(this.n * 3).fill(1), 3);
        for (const q of [this.a, this.b, this.c]) {
            q.frustumCulled = false;
            par.add(q);
        }
        this.near = [];
    }
    update(dt, p, cb, cam) {
        const L = this.L, N = this.near;
        N.length = 0;
        for (const f of L) {
            f.d = (f.x - p.x) ** 2 + (f.z - p.z) ** 2;
            if (f.d < 900 * 900)
                N.push(f);
        }
        N.sort((a, b) => a.d - b.d);
        if (N.length > this.n)
            N.length = this.n;
        const c = new T.Color;
        N.forEach((f, i) => {
            const s = seaAt(f.x, f.z);
            const y = s.y + .35, gx = s.gx, gz = s.gz;
            if (!f.on && f.d < 110 && Math.abs(p.y - y) < 9) {
                f.on = 1;
                f.bv = -5;
                cb && cb(f);
            }
            f.bv += (-f.b * 26 - f.bv * 2.2) * dt;
            f.b += f.bv * dt;
            f.k = damp(f.k, f.on, 5, dt);
            A.set(-gx * .8, 1, -gz * .8).normalize();
            Q.setFromUnitVectors(UP, A);
            const cs = this.off && this.off(f) ? .001 : cam ? clamp((Math.hypot(f.x - cam.x, (y + 2 - cam.y) * .7, f.z - cam.z) - 3.5) / 3.5, .001, 1) : 1;
            M4.compose(A.set(f.x, y + f.b, f.z), Q, B.set(cs, cs, cs));
            f.y = y + f.b;
            this.a.setMatrixAt(i, M4);
            this.b.setMatrixAt(i, M4);
            f.a += dt * (5 + 4 * sea.amp + f.k * 9);
            M4.compose(A.set(f.x, y + f.b, f.z).add(B.set(0, 4.55 * cs, 0).applyQuaternion(Q)), Q.multiply(E2.setFromAxisAngle(UP, f.a)), B.set(cs, cs, cs));
            this.c.setMatrixAt(i, M4);
            this.b.setColorAt(i, c.setScalar((.14 + f.k * (4.4 + 1.0 * Math.sin(sea.t * 4 + f.x))) * nite()));
        });
        this.a.count = this.b.count = this.c.count = N.length;
        this.a.instanceMatrix.needsUpdate = this.c.instanceMatrix.needsUpdate = this.b.instanceMatrix.needsUpdate = this.b.instanceColor.needsUpdate = true;
    }
    reset(z0 = 1e9) { for (const f of this.L)
        if (f.z < z0) {
            f.on = 0;
            f.k = 0;
        } }
}
class City {
    constructor(par, x, z) {
        this.x = x;
        this.z = z;
        this.u = { uR: { value: 0 } };
        const g = this.g = new T.Group, m = std(0x1a2a48, { roughness: .45, metalness: .3 });
        m.onBeforeCompile = (o => (s, r) => { o.call(m, s, r); Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vO;varying float vI;void main() {').replace('#include <project_vertex>', 'vO=(instanceMatrix*vec4(position,1.)).xyz;vI=float(gl_InstanceID);\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vO;varying float vI;uniform float uR;void main() {').replace('#include <opaque_fragment>', '{vec2 q=vec2((vO.x+vO.z)*.42,vO.y*.30);vec2 f=fract(q);float h=h2(floor(q)+vI*3.1);float on=smoothstep(0.,8.,uR-length(vO.xz*vec2(1.,1.4))+h*6.);outgoingLight+=on*step(.36,h)*step(.16,f.x)*step(f.x,.84)*step(.2,f.y)*step(f.y,.74)*mix(vec3(1.9,.80,.26),vec3(.25,.75,1.8),step(.84,h))*(.5+h);outgoingLight+=on*vec3(.03,.09,.2)*smoothstep(70.,0.,vO.y);}\n#include <opaque_fragment>'); })(m.onBeforeCompile);
        m.customProgramCacheKey = () => 'city';
        const n = 150, I = new T.InstancedMesh(cyl(.62, 1, 1, 16), m, n), q = new T.Quaternion;
        rs(4242);
        for (let i = 0; i < n; i++) {
            const a = rnd() * 6.28, r = Math.pow(rnd(), .7) * 150, h = mix(170, 14, Math.pow(r / 150, .6)) * rr(.45, 1.25) + 8, w = rr(5, 10);
            I.setMatrixAt(i, M4.compose(V(Math.cos(a) * r, h / 2 + 6, Math.sin(a) * r * .7), q, V(w, h, w)));
        }
        I.frustumCulled = false;
        g.add(I);
        const b = new T.Mesh(cyl(178, 150, 14, 72), std(0x16243f));
        b.scale.z = .75;
        b.position.y = 2;
        g.add(b);
        this.r = [[178, 9, BL], [160, 13, 0xff8a35], [96, 60, BL], [60, 104, 0xff8a35]].map(([r, y, c]) => { const t = new T.Mesh(tor(r, 1.2, 6, 120), glow(c, 1)); t.rotation.x = PI / 2; t.scale.y = .75; t.position.y = y; t.userData.c = t.material.color.clone(); g.add(t); return t; });
        par.add(g);
        this.lit = 0;
        this.to = 0;
    }
    update(dt, cam) { this.lit = damp(this.lit, this.to, 1.1, dt); this.u.uR.value = this.lit * 190 - 10; this.r.forEach((t, i) => t.material.color.copy(t.userData.c).multiplyScalar(.10 + 2.4 * clamp(this.lit * 4.4 - (3 - i)))); const dx = this.x - cam.x, dz = this.z - cam.z, d = Math.hypot(dx, dz), m = 3000, k = d > m ? m / d : 1; this.g.position.set(cam.x + dx * k, k < 1 ? cam.y * (1 - k) * .4 : 0, cam.z + dz * k); this.g.scale.setScalar(k); }
}
class Jungle {
    async load(R, par, low) {
        const P = await pixels('coast.png'), tG = await planes(R, 'coast.jpg', 2048, 512), J = P.h, W = P.w, dx = 4.5, CW = 256, st = low ? 2 : 1;
        this.dx = dx;
        this.len = W * dx;
        this.x = 1000;
        const h = (j, i) => { const k = (j * W + (i & (W - 1))) * 4; return (P.d[k] * 256 + P.d[k + 1]) / 64 - 10; }, row = Array.from({ length: J }, (_, j) => Math.round(Math.pow(j / (J - 1), 1.25) * 511));
        const idx = (c, r, s) => { const id = [], w = c + 1; for (let j = 0; j + s <= r; j += s)
            for (let i = 0; i < c; i += s) {
                const a = j * w + i, b = a + s * w;
                id.push(a, a + s, b, b, a + s, b + s);
            } return new T.BufferAttribute(new Uint32Array(id), 1); };
        const c = CW / st, r = Math.floor((J - 1) / st), near = idx(c, r, 1), far = idx(c, r, 2);
        this.m = new T.ShaderMaterial({ side: 2, uniforms: { ...U, tG: { value: tG } }, vertexShader: `attribute float ao;varying vec3 vP;varying vec2 vU;varying float vA,vH;uniform sampler2D tN;void main(){vU=uv;vA=ao;vH=position.y;vec3 P=position;{vec2 q=vec2(uv.y*2304.,uv.x*9216.);float t=textureLod(tN,q*.0171,0.).g,t2=textureLod(tN,q*.0063,0.).r;P.y+=smoothstep(9.,30.,vH)*((t-.40)*26.+(t2-.45)*22.);}vec4 w=modelMatrix*vec4(P,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
            fragmentShader: SKY + `uniform sampler2D tG;uniform vec3 uJun;varying vec3 vP;varying vec2 vU;varying float vA,vH;void main(){vec4 g=texture2D(tG,vU);vec2 s=g.xy*2.-1.;vec2 p=vec2(vU.y*2304.,vU.x*9216.);float D=length(vP-cameraPosition);
 // crowns of trees and bushes roughen the light
 float e=2.2,k=1.-smoothstep(900.,4200.,D);float a=texture2D(tN,p*.0052).a,b=texture2D(tN,(p+vec2(e,0.))*.0052).a,c=texture2D(tN,(p+vec2(0.,e))*.0052).a;float v=texture2D(tN,p*.0021).r,v2=texture2D(tN,p*.012).g;float g2=texture2D(tN,p*.0171).g,cr=mix(.62,a*.75+g2*.55,k);
 vec3 n=normalize(vec3(s.x,sqrt(max(.02,1.-dot(s,s))),s.y));float steep=1.-smoothstep(.30,.62,n.y);n=normalize(n+vec3(a-b,.10*(a-.5),a-c)*2.1*k+vec3(g2-texture2D(tN,(p+vec2(6.,0.))*.0171).g,0.,g2-texture2D(tN,(p+vec2(0.,6.))*.0171).g)*2.4*k);
 vec3 L=normalize(mix(vec3(.30,.62,-1.),vec3(-.85,.52,-.75),uCl.x)*vec3(1.,mix(1.,.7,uDisc),1.));float sh=mix(g.z,g.w,uCl.x);float df=max(dot(n,L),0.)*sh;
 vec3 green=mix(uJun*vec3(.55,.80,.80),uJun*vec3(1.42,1.36,.80),clamp((v-.42)*2.6+(v2-.45)*.8+.38,0.,1.));green*=mix(.38,1.25,smoothstep(.36,.86,cr));vec3 rock=mix(vec3(.062,.052,.034),vec3(.115,.092,.060),v2);
 vec3 alb=mix(green,rock,clamp(steep*.8-.42+(v2-.5)*1.5,0.,.55));alb=mix(alb,vec3(.42,.35,.26),(1.-smoothstep(4.,8.5,vH+(v2-.5)*4.)));
 float oc=vA*vA*mix(1.,.55+.6*a,k);vec3 col=alb*(uSunC*df*.95+uSky*.62*oc*(.55+.45*n.y)+uGlow*.10*oc);
 // damp air and drifting mist in the valleys
 vec3 r=(vP-cameraPosition)/D;vec3 ar=air(normalize(vec3(r.x,.05,r.z)));float ms=exp(-max(vP.y,0.)*.009)*(.18*smoothstep(500.,3000.,D)*(.5+v)+.42*smoothstep(.50,.72,texture2D(tN,p*.0011+vec2(0.,uTime*.0006)).r)*smoothstep(6.,40.,vP.y));col=mix(col,ar,ms);vec3 f=fogc(col,vP);float fk=clamp(length(f-col)/max(length(ar-col),.001),0.,1.);
 gl_FragColor=vec4(f,clamp(max(fk,ms)*.85,0.,1.));}` });
        this.sm = new T.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, uniforms: U, vertexShader: `varying vec2 vU;varying vec3 vP;uniform float uTime;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: SKY + `varying vec2 vU;varying vec3 vP;void main(){float z=vU.x;float sw=.5+.5*sin(z*.011+uTime*.35+fb(vec2(z*.006,1.))*9.);float top=.16+.34*sw*fb(vec2(z*.05,uTime*.12))+.5*pow(fb(vec2(z*.021+uTime*.02,uTime*.05)),3.)*2.2;float n=texture2D(tN,vec2(z*.011,vU.y*.16-uTime*.012)).r*.7+texture2D(tN,vec2(z*.04,vU.y*.5-uTime*.03)).g*.5;float a=1.-smoothstep(top*.55,top*1.25,vU.y+(n-.55)*.5);a*=smoothstep(0.,.03,vU.y);vec3 c=uFoam*(uSky*.42+uSunC*.17)*(.62+.6*n);gl_FragColor=vec4(fogc(c,vP),a*.94);}` });
        this.C = [];
        this.far = [];
        const mk = k => {
            const p = new Float32Array((c + 1) * (r + 1) * 3), q = new Float32Array((c + 1) * (r + 1) * 2), o = new Uint8Array((c + 1) * (r + 1));
            let n = 0;
            for (let j = 0; j <= r; j++)
                for (let i = 0; i <= c; i++, n++) {
                    const I = k * CW + i * st, R0 = j * st;
                    p[n * 3] = row[R0] * dx;
                    p[n * 3 + 1] = h(R0, I);
                    p[n * 3 + 2] = i * st * dx;
                    q[n * 2] = I / W;
                    q[n * 2 + 1] = (row[R0] + .5) / 512;
                    o[n] = P.d[(R0 * W + (I & (W - 1))) * 4 + 2];
                }
            const G = ix => { const g = new T.BufferGeometry; g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(q, 2)); g.setAttribute('ao', new T.BufferAttribute(o, 1, true)); g.setIndex(ix); g.computeBoundingSphere(); return g; };
            const g = G(near), gf = new T.BufferGeometry;
            for (const a of ['position', 'uv', 'ao'])
                gf.setAttribute(a, g.attributes[a]);
            gf.setIndex(far);
            gf.boundingSphere = g.boundingSphere;
            const sp = [], su = [], si = [];
            const m = 64;
            for (let i = 0; i <= m; i++) {
                const I = k * CW + i * CW / m;
                let j = 0;
                while (j < J - 2 && h(j, I) < .5)
                    j++;
                const x = row[j] * dx - 14, z = i * CW / m * dx;
                sp.push(x, -7, z, x + 5, 26, z);
                su.push(I * dx, 0, I * dx, 1);
                if (i < m) {
                    const a = i * 2;
                    si.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
                }
            }
            const sg = new T.BufferGeometry;
            sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
            sg.setAttribute('uv', new T.Float32BufferAttribute(su, 2));
            sg.setIndex(si);
            return { g, gf, sg };
        };
        for (let k = 0; k < W / CW; k++) {
            const G = mk(k);
            for (let t = 0; t < 2; t++) {
                const o = new T.Mesh(G.g, this.m), s = new T.Mesh(G.sg, this.sm);
                s.renderOrder = 1;
                o.position.x = s.position.x = this.x;
                par.add(o, s);
                this.C.push({ o, s, G, z0: k * CW * dx, t });
            }
        }
        for (const [k, a, d, s, sy] of [[1, -.95, 5200, .34, .30], [4, -.12, 7800, .30, .20], [6, .33, 9000, .24, .26]]) {
            const G = mk(k), p = G.g.attributes.position, o = new T.Mesh(G.gf, this.m);
            for (let i = 0; i < p.count; i++) {
                const z = p.getZ(i) / (CW * dx), e = sst(0, .32, z) * sst(1, .68, z) * sst(2304, 900, p.getX(i));
                p.setY(i, -40 + (p.getY(i) + 40) * e);
            }
            p.needsUpdate = true;
            o.frustumCulled = false;
            o.scale.set(s, sy, s);
            par.add(o);
            this.far.push({ o, a, d });
        }
        return this;
    }
    update(c) {
        const L = this.len;
        for (const q of this.C) {
            let z = q.z0 + Math.round((c.z - q.z0) / L) * L;
            if (q.t)
                z += c.z > z ? L : -L;
            q.o.position.z = q.s.position.z = z;
            const d = Math.max(0, Math.abs(c.z - z - 576) - 576);
            q.o.geometry = d < 1500 ? q.G.g : q.G.gf;
            q.o.visible = d < 8000;
            q.s.visible = d < 5200;
        }
        for (const f of this.far)
            f.o.position.set(c.x + Math.sin(f.a) * f.d, 0, c.z - Math.cos(f.a) * f.d);
    }
}
class Gusts {
    constructor(par, list) {
        this.L = list;
        const mk = () => { const P = [], u = [], id = []; let n = 0; rs(91); for (let r = 0; r < 9; r++) {
            const a0 = r / 9 * 6.28, rad = rr(4.5, 8.5), tw = rr(1.5, 3) * (r % 2 ? 1 : -1), w = rr(.10, .26);
            for (let i = 0; i <= 60; i++) {
                const t = i / 60, a = a0 + t * tw, z = t - .5, x = Math.cos(a) * rad * (1 - .25 * Math.cos(t * 9 + r)), y = Math.sin(a) * rad * .8;
                for (const s of [-1, 1]) {
                    P.push(x + Math.sin(a + 1) * s * w, y + Math.cos(a + 1) * s * w, z);
                    u.push(t, s, r / 9);
                }
                if (i < 60) {
                    const k = n + i * 2;
                    id.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
                }
            }
            n += 122;
        } const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('q', new T.Float32BufferAttribute(u, 3)); g.setIndex(id); return g; };
        this.m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, c: { value: C(0xb4cbdc) } }, vertexShader: 'attribute vec3 q;varying vec3 u;varying float d;void main(){u=q;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float uTime;varying vec3 u;varying float d;void main(){float e=smoothstep(0.,.12,u.x)*(1.-smoothstep(.85,1.,u.x));float f=fract(u.x*2.-uTime*.9+u.z*7.);float s=smoothstep(0.,.75,f)*(1.-smoothstep(.75,1.,f));gl_FragColor=vec4(c*max(0.,1.-u.y*u.y)*e*(.10+.9*s)*smoothstep(14.,70.,d)*.34*(1.-smoothstep(500.,1000.,d)),1.);}' });
        const g = mk();
        this.o = list.map(q => { const o = new T.Mesh(g, this.m); o.scale.set(1, 1, q.len); o.position.set(q.x, q.y, q.z); o.rotation.y = q.h; par.add(o); return o; });
    }
    at(p) { for (let i = 0; i < this.L.length; i++) {
        const q = this.L[i];
        if (!this.o[i].visible)
            continue;
        const x = p.x - q.x, z = p.z - q.z, s = Math.sin(q.h), c = Math.cos(q.h), f = x * s + z * c, r = x * c - z * s;
        if (Math.abs(f) < q.len / 2 && Math.abs(r) < 10 && Math.abs(p.y - q.y) < 10)
            return q;
    } return null; }
    update(cam) { this.o.forEach((o, i) => { const q = this.L[i]; o.visible = !q.off && Math.hypot(cam.x - q.x, cam.z - q.z) < 1000; }); }
}
class Hoops {
    constructor(par) { this.par = par; this.L = []; this.g = new Kit().add(tor(5.2, .11, 8, 72), 0xffa860).add(tor(4.7, .035, 6, 72), 0xcfe6f4).geo(); }
    add(x, y, z, h, o = {}) { const m = lamp(1.8), q = new T.Mesh(this.g, m); q.position.set(x, y, z); q.rotation.y = h; this.par.add(q); const r = { o: q, x, y, z, h, on: 1, t: 0, ...o }; this.L.push(r); return r; }
    clear() { for (const r of this.L) {
        this.par.remove(r.o);
        r.o.material.dispose();
    } this.L.length = 0; }
    update(dt, p, pv, cb) { for (const r of this.L) {
        r.t = Math.max(0, r.t - dt * 1.5);
        r.o.rotation.z += dt * .7;
        if (r.float)
            r.y = height(r.x, r.z) + r.float;
        r.o.position.y = r.y;
        r.o.scale.setScalar(1 + r.t * .8 + .03 * Math.sin(sea.t * 4));
        r.o.material.color.setScalar(r.on ? 1.5 : r.t * 3);
        const off = this.off && this.off(r);
        r.o.visible = !off && (r.on || r.t > 0);
        if (r.on && !off) {
            const s = Math.sin(r.h), c = Math.cos(r.h), a = (pv.x - r.x) * s + (pv.z - r.z) * c, b = (p.x - r.x) * s + (p.z - r.z) * c;
            if (a * b <= 0 && Math.abs(a - b) < 8) {
                const l = (p.x - r.x) * c - (p.z - r.z) * s, y = p.y + 1 - r.y;
                if (l * l + y * y < 34) {
                    r.on = 0;
                    r.t = 1;
                    cb(r);
                }
            }
            else if (r.re && !r.on)
                r.on = 1;
        }
    } }
}
class Cable {
    constructor(par, n = 40, w = .09, c = 0xff9a3c) { this.n = n; this.w = w; const g = new T.BufferGeometry; this.a = new T.BufferAttribute(new Float32Array((n + 1) * 6 * 3), 3).setUsage(T.DynamicDrawUsage); const t = [], id = []; for (let i = 0; i <= n; i++)
        for (let j = 0; j < 6; j++) {
            t.push(i / n);
            if (i < n) {
                const k = i * 6 + j, q = i * 6 + (j + 1) % 6;
                id.push(k, k + 6, q, q, k + 6, q + 6);
            }
        } g.setAttribute('position', this.a); g.setAttribute('t', new T.Float32BufferAttribute(t, 1)); g.setIndex(id); this.u = { c: { value: C(c) }, uTime: U.uTime, on: { value: 1 }, k: { value: 1 } }; this.o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, vertexShader: 'attribute float t;varying float v;void main(){v=t;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying float v;uniform vec3 c;uniform float uTime,on,k;void main(){float p=pow(.5+.5*sin(v*46.-uTime*13.),6.);gl_FragColor=vec4(mix(vec3(.02,.04,.09),c*(.55+1.7*p),on),1.);}' })); this.o.frustumCulled = false; this.o.visible = false; par.add(this.o); }
    set(a, b, sag, wet, cam) { const P = this.a.array, n = this.n, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L; for (let i = 0; i <= n; i++) {
        const t = cam ? 1 - Math.pow(1 - i / n, 3) : i / n, x = a.x + dx * t, z = a.z + dz * t;
        let y = mix(a.y, b.y, t) - sag * 4 * t * (1 - t);
        if (wet)
            y = Math.max(y, height(x, z) + .25);
        const wd = cam ? this.w * clamp(Math.hypot(x - cam.x, y - cam.y, z - cam.z) / 16, .22, 1.6) : this.w;
        for (let j = 0; j < 6; j++) {
            const q = j / 6 * 6.283, k = (i * 6 + j) * 3, c = Math.cos(q) * wd, s = Math.sin(q) * wd;
            P[k] = x + rx * c;
            P[k + 1] = y + s;
            P[k + 2] = z + rz * c;
        }
    } this.a.needsUpdate = true; this.o.visible = true; }
}
class Pod {
    constructor(par) {
        const pr = [[0, -2.0], [.10, -1.75], [.17, -1.2], [.33, -.5], [.43, .15], [.40, .65], [.30, 1.0], [.17, 1.22], [.11, 1.5], [.05, 1.62], [0, 1.64]].map(([x, y]) => new T.Vector2(x, y)), body = new T.LatheGeometry(new T.SplineCurve(pr).getPoints(34).map(p => new T.Vector2(Math.max(0, p.x), p.y)), 20);
        const DB = 0x3c679c, k = new Kit().add(body, DB, [0, 0, 0], [PI / 2, 0, 0]).add(body, 0xb4cbe6, [0, -.055, .03], [PI / 2, 0, 0], [.90, .96, .93]);
        const fin = (l, w, s) => { const q = new T.Shape(); q.moveTo(0, 0); q.quadraticCurveTo(-w * .2, l * .7, -w * .9, l); q.quadraticCurveTo(-w * .75, l * .35, -w, 0); const g = new T.ExtrudeGeometry(q, { depth: .035, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 8 }); g.translate(0, 0, -.017); g.rotateY(-PI / 2); return g; };
        k.add(fin(.44, .5), DB, [0, .36, .18]);
        for (const s of [-1, 1])
            k.add(fin(.58, .34), DB, [s * .27, -.18, .62], [0, 0, -s * 2.0]).add(fin(.55, .42), DB, [s * .03, 0, -1.62], [0, 0, -s * PI / 2]).add(sph(.035, 8, 6), 0x0a1628, [s * .215, .03, 1.08]);
        const m = std(0xffffff, { vertexColors: true, roughness: .22, metalness: .05, side: 2 }), g = k.geo();
        this.L = [0, 1, 2, 3].map(i => { const o = new T.Mesh(g, m); o.scale.setScalar(.98 - i * .07); o.visible = false; o.frustumCulled = false; par.add(o); return { o, st: 0, t: 0, n: 0, i }; });
        this.wait = 5;
    }
    update(dt, p, v, on, splash) {
        const sp = Math.hypot(v.x, v.z);
        let busy = false;
        for (const d of this.L) {
            if (!d.st)
                continue;
            busy = true;
            d.t -= dt;
            if (d.st == 1) {
                if (d.t > 0)
                    continue;
                if (!on || !d.n) {
                    d.st = 0;
                    continue;
                }
                const s = Math.max(12, sp), fx = v.x / (sp || 1), fz = v.z / (sp || 1), a = 9 + d.i * 4.5, b = d.sd * (6.5 + d.i % 2 * 4.2);
                d.x = p.x + fx * a - fz * b;
                d.z = p.z + fz * a + fx * b;
                d.y = height(d.x, d.z) - .8;
                const cv = -d.sd * .05;
                d.vx = (fx - fz * cv) * s * 1.02;
                d.vz = (fz + fx * cv) * s * 1.02;
                d.vy = 8.6 + Math.random() * 1.8;
                d.st = 2;
                d.up = 1;
                d.o.visible = true;
                d.n--;
                continue;
            }
            d.vy -= 15 * dt;
            d.x += d.vx * dt;
            d.z += d.vz * dt;
            const y0 = d.y;
            d.y += d.vy * dt;
            const h = height(d.x, d.z);
            if (d.up && d.y > h) {
                d.up = 0;
                splash(d.x, h, d.z, .7);
            }
            if (!d.up && y0 > h - .2 && d.y <= h - .2 && d.vy < 0)
                splash(d.x, h, d.z, 1);
            d.o.position.set(d.x, d.y, d.z);
            const H = Math.hypot(d.vx, d.vz);
            d.o.rotation.set(-Math.atan2(d.vy, H * .62), Math.atan2(d.vx, d.vz), Math.sin(d.t * 5) * .12, 'YXZ');
            if (d.y < h - 2.6 && d.vy < 0) {
                d.o.visible = false;
                d.st = 1;
                d.t = .35 + Math.random() * .5;
            }
        }
        if (!busy && on && sp > 13 && (this.wait -= dt) < 0) {
            this.wait = 13 + Math.random() * 9;
            const s = Math.random() < .5 ? -1 : 1;
            this.L.forEach((d, i) => { d.st = 1; d.t = i * .32 + Math.random() * .1; d.n = 3; d.sd = i < 3 ? s : -s; });
        }
    }
    hide() { for (const d of this.L) {
        d.st = 0;
        d.o.visible = false;
    } }
    leap(x, z, v) { this.L.forEach((d, i) => { const s = i % 2 ? 1 : -1; d.x = x + s * (7 + i * 3); d.z = z - 6 - i * 8; d.y = height(d.x, d.z) - .8; d.vx = -s * 1.5; d.vz = -v; d.vy = 12 + Math.random() * 3; d.st = 2; d.up = 1; d.n = 2; d.sd = s; d.t = 0; d.o.visible = true; }); }
}
class Weather {
    constructor(par, low) {
        const n = low ? 700 : 1600, p = new Float32Array(n * 6), e = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
            const x = Math.random(), y = Math.random(), z = Math.random();
            p.set([x, y, z, x, y, z], i * 6);
            e[i * 2 + 1] = 1;
        }
        const g = new T.BufferGeometry;
        g.setAttribute('position', new T.BufferAttribute(p, 3));
        g.setAttribute('e', new T.BufferAttribute(e, 1));
        this.u = { uTime: U.uTime, k: { value: 0 }, c: { value: C(0x9fc4f4) }, v: { value: V() } };
        this.r = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'attribute float e;uniform float uTime;uniform vec3 v;varying float a;void main(){vec3 S=vec3(46.,34.,46.);vec3 w=position*S+vec3(uTime*9.,-uTime*34.,uTime*3.);vec3 q=mod(w-cameraPosition,S)-S*.5;vec3 d=normalize(vec3(9.,-34.,3.)-v*.8);q-=d*e*1.1;a=(1.-smoothstep(12.,23.,length(q)))*smoothstep(2.,5.,length(q));gl_Position=projectionMatrix*viewMatrix*vec4(q+cameraPosition,1.);}', fragmentShader: 'uniform vec3 c;uniform float k;varying float a;void main(){gl_FragColor=vec4(c,a*k*.22);}' }));
        this.r.frustumCulled = false;
        this.r.renderOrder = 22;
        par.add(this.r);
        this.bm = new T.MeshBasicMaterial({ color: C(0x9fc8ff).multiplyScalar(7), transparent: true });
        this.b = [0, 1, 2].map(() => { const m = new T.Mesh(new T.BufferGeometry, this.bm); m.visible = false; m.frustumCulled = false; par.add(m); return m; });
        this.t = 0;
        this.fl = 0;
    }
    bolt(a, b) { const line = (p, q, n, j) => { const L = [p.clone()], d = p.distanceTo(q); for (let i = 1; i <= n; i++)
        L.push(p.clone().lerp(q, i / n).add(V(Math.random() - .5, (Math.random() - .5) * .3, Math.random() - .5).multiplyScalar(i < n ? d * j : 0))); return L; }; const set = (m, L, w) => { m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(L, false, 'catmullrom', .05), 70, w, 5); m.visible = true; }; const m = line(a, b, 15, .075); set(this.b[0], m, 1.1); for (const [i, s] of [[1, 5], [2, 9]]) {
        const e = m[s].clone().add(V((i == 1 ? 1 : -1) * (30 + Math.random() * 50), -70, Math.random() * 40 - 20));
        set(this.b[i], line(m[s], e, 7, .12), .5);
    } this.t = .42; this.fl = 1; U.uFlD.value.copy(a).sub(b).setY(0).addScaledVector(V(0, 1, 0), 20).normalize(); this.src = a.clone(); }
    update(dt, rain, cam, v, calm) { this.u.k.value = rain; this.r.visible = rain > .02; this.u.v.value.copy(v); if (this.t > 0) {
        this.t -= dt;
        const k = this.t > .3 ? 1 : this.t > .24 ? .25 : clamp(this.t / .24);
        this.bm.opacity = k;
        this.fl = k;
        if (this.t <= 0)
            this.b.forEach(b => b.visible = false);
    }
    else
        this.fl = damp(this.fl, 0, 6, dt); if (this.src)
        U.uFlD.value.copy(this.src).sub(cam).normalize(); U.uFl.value = this.fl * (calm ? .35 : 1); }
}
function raft() { const k = new Kit, l = new Kit; k.add(cyl(5, 4.4, 1.1, 8), 0x24395c, [0, 0, 0]).add(cyl(4.6, 4.6, .2, 8), 0x31507f, [0, .62, 0]); for (let i = 0; i < 8; i++) {
    const a = i / 8 * PI * 2;
    k.add(cap(.34, 2.4, 4, 8), i % 2 ? OR : 0xd9e2ee, [Math.cos(a) * 4.8, .1, Math.sin(a) * 4.8], [PI / 2, 0, a]);
} l.add(tor(4.9, .1, 6, 48), BL, [0, .75, 0], [PI / 2, 0, 0]); const g = new T.Group; g.add(new T.Mesh(k.geo(), kitMat()), new T.Mesh(l.geo(), lamp(2))); return g; }
export { raft, rs, Kit, Floats, City, Jungle, Gusts, Hoops, Cable, Pod, Weather, rnd, rr };
