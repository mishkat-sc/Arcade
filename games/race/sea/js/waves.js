// The big rolling waves that rise beside the rider, curl over and can be ridden from inside.
// Taken from the wind game's free ride. curls(A) returns a function to call every frame with dt.
// A = { x, z, r }: the area where the waves may rise.
import { G } from './state.js';
import { V, damp, clamp, PI } from './env.js';
import { height } from './sea.js';
import { tb, enter } from './tube.js';
import { play } from './audio.js';
const w = V(), D = {};
function curls(A) {
    const P = G.player, q = {};
    let st = 0, t = 0, gap = 4, n = 0, cool = 0, u = 0;
    D.curl = 0;
    const clear = h => { const x = Math.sin(h), z = Math.cos(h), X = P.p.x + x * 480 - A.x, Z = P.p.z + z * 480 - A.z; if (Math.hypot(X, Z) > A.r || P.p.x + x * 480 > 540 || P.p.x > 560)
        return false; return true; };
    const end = r => { G.tube.end(r); st = 3; G.lookAt = null; G.lookK = 0; }, leave = (f, s, y) => { const { F, S } = tb; P.tube = null; P.ground = false; P.air = 0; P.jet = 0; P.alt = 2; P.peak = P.p.y; P.p.y = Math.max(P.p.y, height(P.p.x, P.p.z) + .3); P.v.set(F.x * f + S.x * s, y, F.z * f + S.z * s); P.hold = P.buf = 0; };
    return d => {
        if (G.race) { G.ampK = G.ampBase; return; } // the race runs its own giant wave, in race.js
        G.ampK = (st == 1 || st == 2 ? .42 : 1) * (G.ampBase ?? 1);
        if (!st) {
            if ((gap -= d) < 0) {
                gap = .3;
                if (P.speed > 10 && (P.ground || P.alt < 14) && clear(P.h)) {
                    const x = Math.sin(P.h), z = Math.cos(P.h);
                    n++;
                    t = cool = 0;
                    u = P.speed;
                    st = 1;
                    G.tube.rise(P.p.x + z * 44 - x * 58, P.p.z - x * 44 - z * 58, n % 2 ? 16 : 13, P.h);
                    tb.rate = .75;
                    tb.k = .60;
                    tb.kTo = .98;
                    tb.kr = .6;
                    play('wave');
                    if (n == 1)
                        G.tell('waveComing');
                }
            }
            return;
        }
        t += d;
        tb.loc(P.p.x, P.p.z, q);
        const { F, S } = tb, al = P.v.x * F.x + P.v.z * F.z, co = al / Math.max(1, P.speed), X = P.p.x + F.x * 150 - A.x, Z = P.p.z + F.z * 150 - A.z, edge = Math.hypot(X, Z) > A.r + 150 && X * F.x + Z * F.z > 0 || P.p.x + Math.max(0, F.x) * 230 > 720;
        if (st == 1) {
            cool -= d;
            const near = co > .3 && q.d > -20 && q.d < 190;
            u = damp(u, near ? clamp(al + (q.d - 56) * .7, 10, 66) : 18, 2.5, d);
            tb.go(u * d, (cool > 0 ? 0 : 6 * clamp((q.x - 17) / 12)) * d);
            if (t < 3 && !cool) {
                G.lookAt = w.set(0, 0, 0);
                tb.out(-4, q.d + 60, w);
                w.y = 8;
                G.lookK = .22 * Math.sin(t / 3 * PI);
            }
            else if (G.lookAt) {
                G.lookAt = null;
                G.lookK = 0;
            }
            if (cool <= 0 && tb.H > 7 && q.x < 4 && q.x > -7 && q.d > 5 && q.d < 125 && co > .25 && P.p.y - height(P.p.x, P.p.z) < 6 && P.down <= 0) {
                st = 2;
                t = 0;
                D.curl++;
                G.lookAt = null;
                G.lookK = 0;
                G.tell('inWave');
                P.home = null;
                enter(P, clamp(al, 20, 42));
                Object.assign(tb, n % 2 ? { Hto: 17.5, kTo: 1.84, kr: 1.25, o0To: 40, o1To: 132, rate: .8 } : { Hto: 14.5, kTo: 1.14, kr: 1.1, o0To: 46, o1To: 190, rate: .8 });
                P.tube.rest = n % 2 ? .42 : .85;
                play('gust');
                G.fovK = 4;
                return;
            }
            if (edge || t > 22 || q.x > 170 || q.x < -9 || q.d < -60 || q.d > 230 || (co < .25 && q.x < 24 && t > 1.5) || P.down > 0)
                end(1.5);
        }
        else if (st == 2) {
            const T = P.tube;
            if (!T) {
                end(1.2);
                return;
            }
            T.peel = damp(T.peel, 40, .9, d);
            const b = Math.sin(t * .62 - 1.2);
            if (n % 2) {
                tb.Hto = 17.6 + 2.4 * b;
                tb.kTo = 1.80 - .10 * b;
            }
            else
                tb.Hto = 14.5 + 1.5 * b;
            if (T.off > .38 && t > 1) {
                leave(Math.max(30, al), 11, 3);
                st = 1;
                cool = 2.5;
                t = 9;
                tb.kTo = .98;
                tb.o0To = 70;
                tb.o1To = 230;
                play('jump');
                return;
            }
            if (t > 14 || edge && t > 3) {
                T.over = (T.over || 0) + d;
                tb.o0To = 6;
                tb.o1To = 70;
                T.max = 74;
                T.rest = damp(T.rest, -.05, 3, d);
                if (T.over > 1.5) {
                    leave(44, 17, 15);
                    P.score += 600;
                    G.flash = .08;
                    G.shake = .35;
                    G.fovK = 9;
                    play('super', 2);
                    play('splash');
                    G.fx.burst(P.p, 90, 11, 1.7);
                    G.tell('outOfWave');
                    end(1.7);
                }
            }
        }
        else if (tb.on)
            tb.go(-8 * d, -14 * d);
        else {
            st = 0;
            gap = 6 + Math.random() * 5;
        }
    };
}
export { curls };
