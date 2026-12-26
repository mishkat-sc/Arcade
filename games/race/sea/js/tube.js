import * as T from 'three';
import { U, sst, PI, mix, clamp, SKY, damp, V, wrap } from './env.js';
import { height, WAVE, sea } from './sea.js';
const RAMP = .16;
let tb = { on: 0, x: 0, z: 0, H: 0, Hto: 0, k: 1.1, kTo: 1.1, o0: 60, o1: 220, o0To: 60, o1To: 220, rate: 1, foam: 1, F: { x: 0, z: -1 }, S: { x: 1, z: 0 }, uC: U.uTc,
    face(h) { const x = Math.sin(h), z = Math.cos(h); this.F.x = x; this.F.z = z; this.S.x = -z; this.S.z = x; this.uC.value.set(x, z, -z, x); },
    loc(x, z, o = {}) { const a = x - this.x, b = z - this.z; o.x = a * this.S.x + b * this.S.z; o.d = a * this.F.x + b * this.F.z; return o; },
    out(l, d, o) { o.x = this.x + this.S.x * l + this.F.x * d; o.z = this.z + this.S.z * l + this.F.z * d; return o; }, go(f, s = 0) { this.x += this.F.x * f + this.S.x * s; this.z += this.F.z * f + this.S.z * s; }, uA: { value: new T.Vector4(0, 0, 0, 1) }, uB: { value: new T.Vector4(60, 220, 0, 0) } };
const Hd = d => tb.H * (1 - .28 * sst(50, 200, d)) * (1 - sst(130, 235, d)), fe = d => PI * mix(tb.k, .56, sst(tb.o0, tb.o1, d));
const AS = 1.2, TH = .15;
function wall(d, f, o) {
    const H = Math.max(.01, Hd(d)), b = H / 2, e = fe(d), s = RAMP + (1 - RAMP) * clamp(f / e), l = d + tb.x * tb.F.x + tb.z * tb.F.z;
    let x;
    if (f < 0) {
        x = -f * b * 1.2;
        o.y = 0;
    }
    else {
        x = -b * AS * Math.sin(f) * (f > PI ? 1 + (f - PI) * TH : 1);
        o.y = b * (1 - Math.cos(f));
    }
    x += (.35 * Math.sin(l * .23 + s * 3) * s + .22 * Math.sin(l * .61 + 1 + s * 5) * s) * H / 16 - 10 * sst(40, 220, d);
    tb.out(x, d, o);
    o.lx = x;
    const w = 1 - sst(0, .5, s);
    {
        const h = height(o.x, o.z);
        o.y += h > 0 ? h : h * w;
    }
    o.y += .06 + .34 * (f < 0 ? clamp(1 + f / .7) : 1);
    o.H = H;
    o.e = e;
    return o;
}
const SHAPE = WAVE + `
uniform vec4 uA,uB,uC;
vec3 sheet(float d,float s,float back,out float H,out float fe){float l=d+dot(uA.xy,uC.xy);H=max(.01,uA.z*(1.-.28*smoothstep(50.,200.,d))*(1.-smoothstep(130.,235.,d)));fe=3.14159265*mix(uA.w,.56,smoothstep(uB.x,uB.y,d));float b=H*.5,x,y;float q=back>.5?1.:s;
 if(q<.16){x=mix(H*1.1,0.,q/.16);y=0.;}else{float f=(q-.16)/.84*fe;if(back>.5)f=min(fe,3.14159265);x=-b*1.2*sin(f)*(f>3.14159265?1.+(f-3.14159265)*.15:1.);y=b*(1.-cos(f));}
 float g=back>.5?.16+.84*min(1.,3.14159265/fe):s;x+=(.35*sin(l*.23+g*3.)*g+.22*sin(l*.61+1.+g*5.)*g)*H/16.-10.*smoothstep(40.,220.,d);
 // behind the crest the water falls away in a long slope
 if(back>.5){x-=s*H*2.4;y=mix(y+.7,-.4,s*s*(3.-2.*s))+.05*H*sin(s*3.14);g=0.+s*.5;g=1.-smoothstep(.2,1.,s);}
 vec2 p=uA.xy+uC.zw*x+uC.xy*d;float w=back>.5?1.-g:1.-smoothstep(0.,.5,s);float hw=wave(p,length(p-cameraPosition.xz)).y;y+=hw>0.?hw:hw*w;return vec3(p.x,y+.06+(back>.5?0.:.34*smoothstep(0.,.12,s)),p.y);}`;
class Tube {
    constructor(scene, low) {
        this.low = low;
        const mk = (nl, ns, back) => { const p = [], id = []; for (let i = 0; i <= nl; i++)
            for (let j = 0; j <= ns; j++)
                p.push(-46 + 286 * Math.pow(i / nl, 1.5), j / ns, back); for (let i = 0; i < nl; i++)
            for (let j = 0; j < ns; j++) {
                const a = i * (ns + 1) + j, b = a + ns + 1;
                id.push(a, b, a + 1, a + 1, b, b + 1);
            } const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; };
        this.u = { ...U, uA: tb.uA, uB: tb.uB, uC: tb.uC, uW: sea.uW, uH: sea.uH, uH2: sea.uH2, uSt: sea.uSt, uFo: { value: 1 } };
        this.g = new T.Group;
        this.g.visible = false;
        scene.add(this.g);
        const m = new T.ShaderMaterial({ transparent: true, side: 2, uniforms: this.u, defines: low ? { LOW: 1 } : {}, vertexShader: SHAPE + `varying vec4 A;varying vec3 vP,vN;varying float vB;void main(){float H,fe,h2_,f2_;float d=position.x,s=position.y;vB=position.z;vP=sheet(d,s,vB,H,fe);float e=s>.98?-.012:.012;vec3 a=sheet(d,s+e,vB,h2_,f2_)-vP,b=sheet(d+.6,s,vB,h2_,f2_)-vP;vN=normalize(cross(a*sign(e),b));float f=max(0.,(s-.16)/.84*fe);A=vec4(d+dot(uA.xy,uC.xy),(s<.16?(s-.16)*H*6.9:f*H*.55),s,H);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
            fragmentShader: SKY + `uniform sampler2D tW;uniform float uFo;varying vec4 A;varying vec3 vP,vN;varying float vB;
void main(){vec3 v=vP-cameraPosition;float D=length(v);vec3 I=v/D,N=normalize(vN);if(dot(N,I)>0.)N=-N;float l=A.x,k=A.z,H=A.w;float s=A.y-uTime*5.5;if(vB>.5)k=1.-k*1.2;
 vec3 Tb=vec3(-uC.x,0.,-uC.y),Tn=normalize(Tb-N*dot(N,Tb)),Bn=cross(Tn,N);
 // water is pulled up the face: everything is stretched along the climb
 vec2 st=vec2(l*.30,s*.045);float s1=fb(st+vec2(0.,1.)),s2=fb(st*vec2(3.1,2.2)+4.),s3=fb(vec2(l*2.6,s*.16)+9.);
 vec2 rp=(texture2D(tW,vec2(l*.060,s*.022)).xy*.7+texture2D(tW,vec2(l*.16,s*.06)+.3).xy*.5
#ifndef LOW
 +texture2D(tW,vec2(l*.45,s*.17)+.6).xy*.35
#endif
 )*.42;
 vec3 n=normalize(N+Tn*rp.x+Bn*rp.y);float nv=max(dot(n,-I),0.);float F=min(.02+.98*pow(1.-nv,5.),.62);vec3 rr=reflect(I,n);rr.y=abs(rr.y)*.8+.05;vec3 rf=skyc(normalize(rr),4.);{float rl=dot(rf,vec3(.3,.5,.2));rf=mix(rf,rl*normalize(uSss+uDeep)*1.5,.50*(1.-uMoon))*.82;}
 float up=smoothstep(.14,1.,k),back=pow(max(dot(I,uSun),0.),2.),thin=smoothstep(.18,.95,k+(s1-.5)*.34);
 vec3 Li=uSky*.55+uSunC*.20*(.5+.5*clamp(dot(N,uSun)*1.5,0.,1.));vec3 body=uDeep*Li*(1.5-.3*up)+uSss*Li*(.05+.10*up);float gk=.80*(.72+.5*s1)*(1.-.45*uMoon);
 body+=uSss*(uSky*.5+uSunC*.34)*gk*(thin*thin*(.55+1.0*back)+thin*.16)*(.62+.55*s2+.25*s3);body+=vec3(.30,.85,.92)*uSunC*.09*gk*pow(thin,4.)*(.4+1.2*back)*(.5+s3);
 vec3 col=mix(body,rf,F);vec3 hh=normalize(uSun-I);col+=uSunC*pow(max(dot(n,hh),0.),420.)*1.6*(1.-uMoon*.5);
 // foam is drawn up the face like lace, thick at the lip
 vec2 q=vec2(l,s);vec4 f1=texture2D(tN,q*vec2(.050,.022)),f2=texture2D(tN,q*vec2(.17,.060)+.3),f3=texture2D(tN,q*vec2(.55,.20)+.6);float lace=.17+.52*texture2D(tL,q*vec2(.043,.017)+f1.xy*.03).r+.36*texture2D(tL,q*vec2(.15,.050)+.4).r+(f3.b-.5)*.34;
 float d=l-dot(uA.xy,uC.xy);float cl=1.-smoothstep(-16.,10.,d);
 float m=.10+.16*smoothstep(.45,.62,f1.g)+.75*smoothstep(.90,1.0,k+(f2.g-.5)*.10)+.22*smoothstep(.72,1.,k)+.30*(1.-smoothstep(.0,.20,k))+cl*.9;if(vB>.5)m+=.25;
 float fo=smoothstep(1.06-m*.66,1.28-m*.45,lace)*smoothstep(.02,.2,m);fo=max(fo,smoothstep(.955,.985,k+(f3.r-.5)*.05)*.92);
 vec3 fl=uFoam*(uSky*.40*(.7+.5*f2.g)+uSunC*(.10+.10*clamp(dot(n,uSun)+.4,0.,1.)+.16*back));col=mix(col,fl,clamp(fo,0.,1.)*.92);
 float al=vB>.5?1.-smoothstep(.82,1.,A.z):smoothstep(.0,.15,k)*(1.-smoothstep(.985,1.,k+(f3.r-.5)*.045));al*=smoothstep(.15,1.6,H)*uFo*(1.-smoothstep(195.,232.,d));if(al<.01)discard;gl_FragColor=vec4(fogc(col,vP),al);}`.replace('uniform float uFo;', 'uniform float uFo;uniform vec4 uA,uC;') });
        m.uniforms.tW = U.tW;
        const a = new T.Mesh(low ? mk(110, 54, 0) : mk(190, 90, 0), m), b = new T.Mesh(low ? mk(60, 9, 1) : mk(100, 12, 1), m);
        for (const o of [b, a]) {
            o.frustumCulled = false;
            o.renderOrder = 3;
            this.g.add(o);
        }
        this.acc = 0;
    }
    rise(x, z, H = 24, h = PI) { tb.face(h); Object.assign(tb, { on: 1, x, z, H: 0, Hto: H, k: 1.05, kTo: 1.25, o0: 70, o1: 230, o0To: 70, o1To: 230, rate: .95 }); this.u.uFo.value = 1; }
    end(rate = 1.1) { tb.Hto = 0; tb.on = 2; tb.rate = rate; }
    off() { tb.face(PI); tb.on = 0; tb.H = tb.Hto = 0; this.g.visible = false; tb.uA.value.z = 0; }
    update(dt, fx, cam) {
        this.g.visible = !!tb.on;
        if (!tb.on)
            return;
        for (const k of ['H', 'k', 'o0', 'o1'])
            tb[k] = damp(tb[k], tb[k + 'to'] ?? tb[k + 'To'], k == 'H' ? tb.rate : tb.kr || .9, dt);
        tb.uA.value.set(tb.x, tb.z, tb.H, tb.k);
        tb.uB.value.set(tb.o0, tb.o1, 0, 0);
        if (tb.on == 2 && tb.H < .4) {
            this.off();
            return;
        }
        if (dt <= 0 || tb.H < 2)
            return;
        this.acc += dt * (this.low ? 110 : 260) * tb.foam;
        const R = (a = 1) => (Math.random() - .5) * 2 * a, { F, S: N } = tb, pd = tb.loc(cam.x, cam.z).d;
        const add = (w, s, y, a, vs, vy, va, ...o) => fx.sand.add(w.x + N.x * s + F.x * a, y, w.z + N.z * s + F.z * a, N.x * vs + F.x * va, vy, N.z * vs + F.z * va, ...o);
        while (this.acc > 1) {
            this.acc--;
            const c = Math.random(), near = Math.random() < .6, d = near ? pd + Math.pow(Math.random(), 1.4) * 70 - 4 : Math.random() * 200 - 20;
            if (d > 225 || d < -40)
                continue;
            const w = wall(d, fe(d), W1), h = w.H;
            if (h < 2)
                continue;
            const big = .4 + h * .05;
            if (d < 12 && c < .55) {
                add(w, R(h * .5), Math.random() * h * .7, R(3), 6 + R(4), 3 + Math.random() * 6, 8 + R(5), 1.1 + Math.random() * .6, big * (1 + Math.random() * 1.5), 3, 1, 1, 1, .34, 2.5, 1.2);
                continue;
            }
            if (c < .40)
                add(w, R(.6), w.y + R(.5), R(.6), 3 + R(1.5), w.e < PI * 1.15 ? 3 + Math.random() * 3 : -3 - Math.random() * 4, R(2), .8 + Math.random() * .5, big * (.5 + Math.random() * .6), 1.6, 1, 1, 1, .26, 4, .8);
            else if (c < .72)
                add(w, R(1), w.y - Math.random() * 1.5, R(1), 2 + R(2), -2 + R(3), R(2), .55 + Math.random() * .4, .05 + Math.random() * .10, .15, 1, 1, 1, .85, 12, .3);
            else if (w.e > PI * 1.45)
                add(w, R(1.5) + 1, height(w.x, w.z) + Math.random() * 1.4, R(1), 2.5 + R(3), 1.5 + Math.random() * 4.5, R(3), .7 + Math.random() * .5, big * (.5 + Math.random() * .7), 2, 1, 1, 1, .36, 6, 1);
        }
    }
}
const W1 = {};
const o0 = V(), n = V(), fw = V(), r = V(), m4 = new T.Matrix4, a = {}, b = {}, lp = {};
function enter(P, speed) { tb.loc(P.p.x, P.p.z, lp); const d = clamp(lp.d, speed ? 12 : 24, speed ? 64 : 42); tb.go(lp.d - d); P.tube = { f: .15, df: 0, d, k: 0, rest: .42, from: { x: lp.x, y: P.p.y }, hop: 0, vh: 0, t: 0, pts: 0, deep: 0, peel: speed || 40, off: 0 }; P.ground = true; P.cur = null; P.nx = []; P.combo = []; }
function rideTube(P, dt, inp, take) {
    const q = P.tube, en = inp.enabled, st = en ? inp.steer : 0;
    q.t += dt;
    q.k = Math.min(1, q.k + dt / .9);
    const boost = P.boosting;
    const wash = q.d < 10 ? 1 : 0;
    const v = boost ? 11 * clamp(((q.max || 54) - q.d) / 12, -.3, 1) : q.d > 40 ? -3.2 : -1.1 + Math.min(2.2, Math.abs(q.df) * 1.4);
    q.dv = damp(q.dv || 0, v + (en && inp.brake > .3 ? -5 : 0), 1.6, dt);
    q.d = clamp(q.d + q.dv * dt, 4, q.max || 66);
    tb.go(q.peel * dt);
    const rest = q.rest;
    q.df += (-st * 4.6 - 1.9 * Math.sin(clamp(q.f - rest, -1.5, 1.57)) - (q.f > 1.85 ? (q.f - 1.85) * 16 : 0) + (q.f < -.15 ? (-.15 - q.f) * 18 : 0) - q.df * 1.9) * dt;
    q.f = clamp(q.f + q.df * dt, -.42, 2.5);
    q.off = q.f < -.24 && st > .5 ? q.off + dt : 0;
    const pr = en && (inp.jump || inp.press);
    if (pr)
        q.hold = Math.min(1, (q.hold || 0) + dt * 1.6);
    else if (q.hold && !q.hop) {
        q.vh = 6.5 + q.hold * 4;
        q.hop = .01;
        q.hold = 0;
        P.emit('takeoff', .3);
    }
    if (q.hop > 0) {
        q.vh -= 15 * dt;
        q.hop += q.vh * dt;
        if (q.hop <= 0) {
            q.hop = 0;
            q.vh = 0;
            P.nx = [];
            P.emit('land', 6, P.cur ? 0 : 1, .6, false);
        }
    }
    else if (!pr)
        q.hold = 0;
    if (en && take('T')) {
        if (!q.hop) {
            q.vh = 8.5;
            q.hop = .01;
            q.hold = 0;
            P.emit('takeoff', .3);
        }
        P.trick();
    }
    for (const k of ['L', 'R', 'U', 'D', 'J'])
        take(k);
    P.spin(dt);
    const { F, S } = tb;
    wall(q.d, q.f, a);
    wall(q.d, q.f + .06, b);
    {
        let u = b.lx - a.lx, w = b.y - a.y;
        const L = Math.hypot(u, w) || 1;
        u /= L;
        w /= L;
        if (q.f < 0) {
            u = -1;
            w = 0;
        }
        r.set(S.x * u, w, S.z * u);
        n.set(S.x * w, -u, S.z * w);
    }
    o0.set(a.x, a.y, a.z).addScaledVector(n, q.hop + .05);
    if (q.k < 1) {
        const e = q.k * q.k * (3 - 2 * q.k), l = (q.from.x - tb.loc(o0.x, o0.z, lp).x) * (1 - e);
        o0.x += S.x * l;
        o0.z += S.z * l;
        o0.y = mix(q.from.y, o0.y, e);
    }
    const pv = P.p, sp = q.peel + q.dv;
    let ls = ((o0.x - pv.x) * S.x + (o0.z - pv.z) * S.z) / dt, vy = (o0.y - pv.y) / dt;
    if (ls * ls + vy * vy > 900)
        ls = vy = 0;
    P.v.set(F.x * sp + S.x * ls, vy, F.z * sp + S.z * ls);
    P.p.copy(o0);
    const climb = clamp(q.df * a.H * .5 / sp, -.5, .5);
    fw.copy(r).multiplyScalar(climb);
    fw.x += F.x;
    fw.z += F.z;
    fw.normalize();
    const e = q.k;
    n.lerp(UP, 1 - e).normalize();
    fw.addScaledVector(n, -fw.dot(n)).normalize();
    r.crossVectors(n, fw);
    m4.makeBasis(r, n, fw);
    P.tq.setFromRotationMatrix(m4);
    P.q.slerp(P.tq, 1 - Math.exp(-14 * dt));
    {
        const h = Math.atan2(F.x, F.z) - climb * .6;
        P.h += wrap(h - P.h) * (q.k < 1 ? 1 - Math.exp(-9 * dt) : 1);
    }
    ;
    P.lean = damp(P.lean, st * .8, 8, dt);
    P.crouch = damp(P.crouch, q.f > 1.2 || a.H < 9 ? .95 : .55, 5, dt);
    P.air = q.hop > .3 ? .6 : 0;
    P.ground = q.hop <= .3;
    P.alt = q.hop;
    P.carve = Math.min(1, Math.abs(st) * .8);
    const near = clamp((34 - q.d) / 22), hi = clamp(q.f / 1.5);
    q.deep = damp(q.deep, clamp(near * .6 + hi * .6), 3, dt);
    q.pts += dt * (60 + 400 * q.deep);
    while (q.pts >= 10) {
        q.pts -= 10;
        P.score += 10;
    }
    if (q.d < 7.5 && !(q.cool > 0)) {
        q.cool = 3;
        q.wash = 1;
        q.dv = 16;
        P.emit('fall');
    }
    q.cool = (q.cool || 0) - dt;
    if (q.cool > 1.6)
        q.dv = Math.max(q.dv, 12);
    return q;
}
const UP = V(0, 1, 0);
export { wall, enter, rideTube, Tube, tb };
