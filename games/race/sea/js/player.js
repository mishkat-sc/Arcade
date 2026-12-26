import * as T from 'three';
import { height, normal, seaAt } from './sea.js';
import { V, PI, clamp, mix, wrap } from './env.js';
import { flush, inp, take } from './input.js';
import { rideTube } from './tube.js';
import { rideDeep } from './dive-gate.js';
import { G, ENGLISH } from './state.js';
const n = V(), f = V(), r = V(), t1 = V(), q1 = new T.Quaternion, m4 = new T.Matrix4, UP = V(0, 1, 0), W = {};
const CH = .4;
let TR = {
    spin: { n: (ENGLISH?"Full spin":'دورة كاملة'), d: .62, p: 100, e: .10, t: [0, 1, 0] },
    grab: { n: (ENGLISH?"Board grab":'مسكة اللوح'), d: .60, p: 120, e: .10, m: 'grab', tilt: 1 },
    front: { n: (ENGLISH?"Front flip":'شقلبة أمامية'), d: .72, p: 160, e: .13, t: [1, 0, 0] },
    back: { n: (ENGLISH?"Back flip":'شقلبة خلفية'), d: .72, p: 160, e: .13, t: [-1, 0, 0] },
    barrel: { n: (ENGLISH?"Barrel":'البرميل'), d: .80, p: 220, e: .16, t: [0, 0, 1], m: 'fly' },
    storm: { n: (ENGLISH?"Wind vortex":'دوامة الريح'), d: 1.0, p: 380, e: .22, t: [0, 1, 1], m: 'grab' },
    glide: { n: (ENGLISH?"Long glide":'التحليق الطويل'), p: 150, e: .12 }
};
const E = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
class Player {
    constructor() { Object.assign(this, { p: V(), v: V(), h: PI, q: new T.Quaternion, tq: new T.Quaternion, ground: true, energy: .35, lean: 0, crouch: 0, air: 0, hold: 0, press: 0, cur: null, nx: [], ti: 0, combo: [], comboT: 0, streak: 0, best: 0, nTricks: 0, score: 0, boosting: 0, frozen: false, wob: 0, down: 0, maxSpeed: 0, maxAir: 0, maxH: 0, cruise: 20, assist: null, arena: null, home: null, glideT: 0, on: {}, peak: 0, fever: 0, blocks: [], wing: 0, liftK: 0, launch: null, stick: false, steerK: 1, jet: 0, buf: 0, cv: 0, cs: 0, mul: 1, kinds: new Set }); }
    emit(k, ...a) { return this.on[k] && this.on[k](...a); }
    place(x, z, h, sp = 0) { this.p.set(x, height(x, z), z); this.h = h; this.v.set(Math.sin(h) * sp, 0, Math.cos(h) * sp); this.ground = true; this.cur = null; this.nx = []; this.combo = []; this.hold = 0; this.press = 0; this.air = 0; this.wob = 0; this.down = 0; this.home = this.tube = this.deep = this.rail = null; this.glideT = 0; this.lean = 0; normal(x, z, n); this.orient(); this.q.copy(this.tq); flush(); }
    get speed() { return Math.hypot(this.v.x, this.v.z); }
    orient() { f.set(Math.sin(this.h), 0, Math.cos(this.h)); f.addScaledVector(n, -f.dot(n)).normalize(); r.crossVectors(n, f); m4.makeBasis(r, n, f); this.tq.setFromRotationMatrix(m4); }
    addEnergy(e) { this.energy = clamp(this.energy + e); }
    update(dt) {
        if (this.frozen)
            return;
        const p = this.p, v = this.v, en = inp.enabled && this.down <= 0, st = (en ? inp.steer : 0) * this.steerK, press = en && (inp.jump || inp.press);
        this.wob = Math.max(0, this.wob - dt * 1.6);
        if (this.comboT > 0 && this.ground) {
            this.comboT -= dt;
            if (this.comboT <= 0)
                this.combo = [];
        }
        this.fever = mix(this.fever, clamp((this.streak - 2) / 4), 1 - Math.exp(-dt * 2));
        if (this.down > 0) {
            this.down -= dt;
            v.multiplyScalar(Math.exp(-dt * 1.2));
            p.x += v.x * dt;
            p.z += v.z * dt;
            p.y = Math.max(height(p.x, p.z), p.y - 36 * dt);
            if (this.down <= 0) {
                f.set(Math.sin(this.h), 0, Math.cos(this.h));
                v.copy(f).multiplyScalar(17);
                v.y = 7;
                this.ground = false;
                this.air = 0;
                this.peak = p.y;
                p.y += .3;
                this.wob = .5;
                this.emit('up');
            }
            return;
        }
        const canB = en && inp.boost && this.energy > (this.boosting ? .005 : .06);
        if (canB && !this.boosting) {
            this.boosting = 1;
            this.emit('boost');
        }
        if (!canB)
            this.boosting = 0;
        if (this.inf)
            this.energy = 1;
        else if (this.boosting) {
            this.energy = Math.max(0, this.energy - dt * (this.ground ? .09 : .12));
            this.rest = 0;
        }
        else if ((this.rest = (this.rest || 0) + dt) > .12)
            this.addEnergy(dt * .5);
        const sp = this.speed;
        this.press = press ? Math.min(1, this.press + dt * 8) : Math.max(0, this.press - dt * 8);
        if (this.rail) {
            this.rail(this, dt);
            return;
        }
        if (this.deep) {
            rideDeep(this, dt, inp, take, G.deep);
            return;
        }
        if (this.tube) {
            rideTube(this, dt, inp, take);
            this.maxSpeed = Math.max(this.maxSpeed, sp);
            return;
        }
        if (this.assist && en) {
            const a = this.assist(p);
            if (a)
                this.h += wrap(a.h - this.h) * a.k * dt * (1 - .75 * Math.abs(st));
        }
        if (this.arena) {
            const A = this.arena, dx = A.x - p.x, dz = A.z - p.z, L = Math.hypot(dx, dz);
            if (L > A.r) {
                const k = clamp((L - A.r) / 60);
                this.h += wrap(Math.atan2(dx, dz) - this.h) * dt * k * 2.2;
                v.x += dx / L * k * 24 * dt;
                v.z += dz / L * k * 24 * dt;
            }
        }
        if (this.ground)
            this.ride(dt, st, press, sp);
        else
            this.fly(dt, st, press, sp);
        this.solid();
        this.maxSpeed = Math.max(this.maxSpeed, sp);
    }
    ride(dt, st, press, sp) {
        const p = this.p, v = this.v;
        this.air = 0;
        seaAt(p.x, p.z, W, CH);
        n.set(-W.gx, 1, -W.gz).normalize();
        this.h -= st * mix(2.3, 1.25, clamp((sp - 10) / 32)) * (press ? .85 : 1) * dt;
        f.set(Math.sin(this.h), 0, Math.cos(this.h));
        f.addScaledVector(n, -f.dot(n)).normalize();
        const s0 = v.length();
        let vf = v.dot(f);
        t1.copy(v).addScaledVector(f, -vf);
        const lat = t1.length(), kL = Math.exp(-3.6 * dt);
        t1.multiplyScalar(kL);
        v.copy(f).multiplyScalar(vf + (s0 > 2 ? lat * (1 - kL) * .92 * (vf >= 0 ? 1 : -1) * Math.min(1, lat / (s0 + .1)) : 0)).add(t1);
        const dn = f.y < 0, g = 16 * (dn ? (press ? 2.3 : 1.15) : (press ? .84 : .92));
        v.x += n.x * n.y * g * dt;
        v.z += n.z * n.y * g * dt;
        v.y -= (1 - n.y * n.y) * g * dt;
        vf = v.dot(f);
        let th = 0;
        if (this.boosting)
            th = 36 * clamp(((this.calm ? 46 : 63) - vf) / 12);
        else if (vf < this.cruise * 1.08)
            th = 13 * clamp((this.cruise * 1.08 - vf) / 7 + .15);
        if (en0(inp) && inp.brake > .3)
            th = -9 * inp.brake * clamp(vf / 8);
        v.addScaledVector(f, th * dt);
        const s = v.length(), dr = .00125 * s * s + .03 * s + (s > (this.boosting && !this.calm ? 60 : 50) ? (s - (this.boosting && !this.calm ? 60 : 50)) * 1.8 : 0);
        if (s > .01)
            v.multiplyScalar(Math.max(0, 1 - dr * dt / s));
        this.carve = Math.min(1, Math.abs(st) * sp / 24);
        if (Math.abs(st) > .55 && sp > 12) {
            if (Math.sign(st) != this.cs) {
                this.kick(f);
                this.cs = Math.sign(st);
                this.cv = 0;
            }
            this.cv = Math.min(1, this.cv + dt * 1.25);
        }
        else if (Math.abs(st) < .3) {
            this.kick(f);
            this.cv = 0;
            this.cs = 0;
        }
        if (press) {
            this.hold += dt;
            this.crouch = clamp(this.crouch + dt * 7);
        }
        else
            this.crouch = clamp(this.crouch - dt * 6);
        const nx = p.x + v.x * dt, nz = p.z + v.z * dt;
        seaAt(nx, nz, W, CH);
        const gv = clamp(W.gx * v.x + W.gz * v.z + W.t, -44, 30), by = p.y + v.y * dt - 6 * dt * dt;
        if (en0(inp) && take('T')) {
            if (!this.stick) {
                this.hold = 0;
                this.buf = 0;
                this.leave(Math.max(v.y, gv * .9, 0) + 10.5, .35);
            }
            this.trick();
            if (!this.ground)
                return;
        }
        this.spin(dt);
        if (this.buf > 0)
            this.buf -= dt;
        if (!press && (this.hold > 0 || this.buf > 0) && !this.stick) {
            const c = Math.min(1, this.hold / .7), up = clamp((gv + 2) / 9);
            this.hold = 0;
            this.buf = 0;
            this.leave(Math.max(v.y, gv * .9, 0) + mix(8.2, 13.2, c) * (.72 + .28 * up), c);
            return;
        }
        if (!press)
            this.hold = 0;
        if (!this.stick && by > W.y + .02 && v.y - gv > (press ? 6.5 : 2.3) && sp > 9) {
            p.set(nx, by, nz);
            this.leave(v.y, 0);
            return;
        }
        p.set(nx, W.y, nz);
        v.y = gv;
        n.set(-W.gx, 1, -W.gz).normalize();
        this.orient();
        this.q.slerp(this.tq, 1 - Math.exp(-11 * dt));
        this.lean += (st * clamp(sp / 14) - this.lean) * (1 - Math.exp(-8 * dt));
        for (const k of ['L', 'R', 'U', 'D', 'J'])
            take(k);
    }
    kick(f) { if (this.cv > .45 && this.ground) {
        const b = 5.5 * this.cv * clamp((54 - this.speed) / 14);
        this.v.addScaledVector(f, b);
        this.addEnergy(.03 * this.cv);
        this.emit('kick', this.cv);
    } }
    leave(vy, c) { this.cv = this.cs = 0; const v = this.v; this.ground = false; this.air = 0; this.jet = 0; this.alt = 0; this.glideT = 0; this.peak = this.p.y; this.h0 = this.p.y; v.y = Math.min(vy, 27); this.p.y += .05; this.cur = null; this.nx = []; if (this.launch) {
        const L = this.launch(c);
        if (L)
            return;
    } this.emit('takeoff', c); }
    fly(dt, st, press, sp) {
        const p = this.p, v = this.v;
        this.air += dt;
        this.maxAir = Math.max(this.maxAir, this.air);
        this.crouch = clamp(this.crouch - dt * 5);
        const hi = clamp(((this.alt || 0) - (this.inf ? 55 : 24)) / (this.inf ? 30 : 20));
        let g = (press ? 33 : v.y > 0 ? 13 : 8.4) + hi * 14;
        const H = this.home;
        if (H)
            g = H.g ?? g;
        else if (this.calm)
            g += 9;
        if (this.liftK > .02) {
            g *= 1 - .9 * this.liftK;
            v.y += (9 * (1 - hi) - v.y) * 2.2 * dt * this.liftK;
        }
        v.y -= g * dt;
        if (!H && v.y > 0)
            v.y *= Math.exp(-dt * hi * 2.2);
        {
            const vt = -(H && H.vt || 15);
            if (!press && v.y < vt)
                v.y += (vt - v.y) * 3 * dt;
        }
        ;
        if (press && v.y < -46)
            v.y = -46;
        if (this.boosting && !H) {
            f.set(Math.sin(this.h), 0, Math.cos(this.h));
            if (v.dot(f) < (this.calm ? 46 : 59))
                v.addScaledVector(f, 20 * dt);
            this.jet += dt;
            v.y += (press || this.calm || !this.inf && this.jet > 2.8 ? 0 : 17 * (1 - hi)) * dt;
            if (v.y > 14)
                v.y += (14 - v.y) * 3 * dt;
        }
        const s = Math.hypot(v.x, v.z);
        const sm = this.calm && !this.home ? 46 : this.boosting ? 59 : 52;
        if (s > sm) {
            const k = 1 - (s - sm) * .8 * dt / s;
            v.x *= k;
            v.z *= k;
        }
        const a = -st * mix(1.15, .8, clamp(sp / 45)) * dt, c = Math.cos(a), q = Math.sin(a), x = v.x;
        v.x = x * c + v.z * q;
        v.z = -x * q + v.z * c;
        this.h += a;
        if (s > 5)
            this.h += wrap(Math.atan2(v.x, v.z) - this.h) * dt * 3;
        if (H && H.fn)
            H.fn(this, dt);
        if (en0(inp) && !this.noTrick) {
            if (take('T'))
                this.trick();
        }
        else
            take('T');
        for (const k of ['L', 'R', 'U', 'D'])
            take(k);
        if (take('J') && (this.alt || 0) < 3.2 && v.y < 0)
            this.buf = .4;
        if (this.cur)
            this.spin(dt);
        else if (!press) {
            this.glideT += dt;
            if (this.glideT > 2.3 && !this.gl) {
                this.gl = 1;
                this.finish({ k: 'glide', ...TR.glide });
            }
        }
        p.addScaledVector(v, dt);
        this.peak = Math.max(this.peak, p.y);
        seaAt(p.x, p.z, W, CH);
        this.alt = p.y - W.y;
        this.maxH = Math.max(this.maxH, this.alt);
        const hv = Math.hypot(v.x, v.z) || 1, pit = clamp(v.y / hv, -1.1, .75), cl = clamp(1 - this.alt / 6) * (v.y < 0 ? 1 : 0);
        n.set(-Math.sin(this.h) * pit, 1, -Math.cos(this.h) * pit).normalize();
        if (cl > 0) {
            t1.set(-W.gx, 1, -W.gz).normalize();
            n.lerp(t1, cl).normalize();
        }
        this.orient();
        this.q.slerp(this.tq, 1 - Math.exp(-6 * dt));
        this.lean += (st * .8 - this.lean) * (1 - Math.exp(-5 * dt));
        if (this.alt <= 0 && this.air > .05 && !(H && H.over))
            this.land(W);
    }
    trick() {
        const x = inp.raw || 0, y = (inp.up || 0) - (inp.brake || 0), i = this.ti++;
        let k;
        if (Math.abs(x) > .5 && Math.abs(x) >= Math.abs(y))
            k = ['spin', 'barrel', 'storm'][i % 3];
        else if (!this.deep && y > .5)
            k = 'front';
        else if (!this.deep && y < -.5)
            k = 'back';
        else
            k = ['grab', 'back', 'barrel', 'spin', 'front', 'storm'][i % 6];
        if (G.carry)
            k = { front: 'barrel', back: 'spin', storm: 'barrel' }[k] || k;
        const o = { k, ...TR[k], dir: x > .1 ? -1 : 1 };
        o.rot = TR[k].t;
        o.t = 0;
        if (!this.cur)
            this.cur = o;
        else if (this.nx.length < 3)
            this.nx.push(o);
        this.emit('flick');
    }
    spin(dt) { const c = this.cur; if (!c)
        return; c.t += dt / c.d * (this.nx.length ? 2.6 : 1); if (c.t >= 1) {
        this.finish(c);
        this.cur = this.nx.shift() || null;
    } }
    finish(c) { this.nTricks++; this.kinds.add(c.k); this.combo.push(c); this.comboT = 2.4; const m = Math.min(4, this.combo.length) * this.mul, p = Math.round(c.p * m); this.score += p; this.addEnergy(c.e * (this.combo.length > 3 ? .25 : 1)); this.emit('trick', c.n, p, m, c.k); }
    land(W) {
        const p = this.p, v = this.v;
        p.y = W.y;
        n.set(-W.gx, 1, -W.gz).normalize();
        const s0 = v.length();
        t1.copy(v);
        t1.y -= W.t;
        const vn = -t1.dot(n);
        v.addScaledVector(n, vn);
        this.ground = true;
        this.gl = 0;
        const long = this.air > .55;
        if (this.cur) {
            if (this.cur.t > .4)
                this.finish(this.cur);
            this.cur = null;
        }
        this.nx = [];
        f.set(Math.sin(this.h), 0, Math.cos(this.h));
        const s1 = v.length(), slope = f.x * W.gx + f.z * W.gz, k = vn / (s0 + .01);
        this.home = null;
        this.crouch = .9;
        let q = 0;
        if (k > .86 && vn > 27) {
            this.streak = 0;
            this.down = .85;
            this.combo = [];
            v.multiplyScalar(.35);
            this.mul = 1;
            this.emit('fall');
            return;
        }
        if (long) {
            if (slope < -.05 && k < .60) {
                q = k < .40 ? 2 : 1;
                this.streak++;
                this.best = Math.max(this.best, this.streak);
                this.mul = 1 + Math.min(4, this.streak) * .25;
                const b = (q == 2 ? 5.5 : 3) + Math.min(4, this.streak * .6);
                v.setLength(Math.max(s1, mix(s1, s0, .72)) + b * clamp((58 - s0) / 16));
                this.addEnergy(q == 2 ? .10 : .05);
                this.score += Math.round((q == 2 ? 120 : 60) * this.mul);
            }
            else if (k > .55) {
                v.multiplyScalar(.86);
                if (this.streak)
                    this.streak = Math.max(0, this.streak - 2);
                this.mul = 1 + Math.min(4, this.streak) * .25;
            }
            else
                v.setLength(mix(s1, s0, .4));
        }
        this.emit('land', vn, q, this.air, long);
        this.hold = 0;
    }
    solid() { const p = this.p, v = this.v; for (const b of this.blocks) {
        const dx = p.x - b.x, dz = p.z - b.z, R = b.r;
        if (Math.abs(dx) > R || Math.abs(dz) > R || p.y > b.top)
            continue;
        const L = Math.hypot(dx, dz) || .01;
        if (L >= R)
            continue;
        const x = dx / L, z = dz / L, vn = v.x * x + v.z * z;
        const o = b.raft ? Math.min(R, L + .22) : R;
        p.x = b.x + x * o;
        p.z = b.z + z * o;
        if (vn < 0) {
            const s0 = this.speed;
            v.x -= x * vn * 1.1;
            v.z -= z * vn * 1.1;
            const s = (-z * v.x + x * v.z) >= 0 ? 1 : -1, s1 = this.speed;
            if (s1 < s0 * .7) {
                v.x += -z * s * (s0 * .7 - s1);
                v.z += x * s * (s0 * .7 - s1);
            }
            this.h = Math.atan2(v.x, v.z);
            this.emit('bump', -vn);
        }
    } }
    trickQuat(o) { o.identity(); const c = this.cur; if (!c)
        return o; const e = E(Math.min(1, c.t)) * PI * 2; if (c.tilt)
        return o.setFromAxisAngle(t1.set(0, 0, 1), Math.sin(e / 2) * .6); const R = c.rot; if (!R)
        return o; if (R[1])
        o.setFromAxisAngle(UP, e * R[1] * c.dir); if (R[2])
        o.multiply(q1.setFromAxisAngle(t1.set(0, 0, 1), e * R[2] * c.dir)); if (R[0])
        o.multiply(q1.setFromAxisAngle(t1.set(1, 0, 0), e * R[0])); return o; }
}
const en0 = i => i.enabled;
export { Player, TR };
