// YOUR GAME GOES HERE. This demo only shows a small score, a speed gauge and a few messages.
// The sea, the rider, the camera and the map run by themselves in main.js.
//
// Useful things inside G:
//   G.player       p (position), v (velocity), speed (m/s), h (heading), ground, air, alt (height over the water),
//                  energy 0..1, score, streak, cruise (speed he keeps by himself), addEnergy(k)
//   G.height(x,z)  height of the water at any point, right now. Use it to float things.
//   G.seaAt(x,z)   { y, gx, gz, t }: height, slope in x, slope in z, how fast the water rises there
//   G.sea.hump     one extra big swell you can place: { x, z, dx, dz, to: height, w: width, l: length, c: speed }
//   G.ampK         how high the sea is: 1 normal, .4 calm, 1.3 rough
//   G.toLook(name, seconds)   'morning', 'gold', 'storm', 'night'
//   G.tb           the curling wave: tb.on, tb.H (height), tb.loc(x, z) gives { x: metres from its wall, d: metres along it }
//   G.hoops.add(x, 0, z, heading, { float: 8 })   a ring of light that floats 8 m over the water
//   G.dive()       takes the rider down to the coral reef and back up in a giant jump
//   G.scene        the Three.js scene. Put solid things in G.player.blocks as { x, z, r, top }
// Map: the ride runs from z = 1000 (north) to the city at z = -9300. The middle of the path is x = G.pathX(z). The jungle coast is at x = 1000.
import { G, ENGLISH } from './state.js';

const $ = s => document.querySelector(s), t = (ar, en) => ENGLISH ? en : ar;
let stampT = 0;
function stamp(a, b = '') { const e = $('#stamp'); e.innerHTML = ''; const x = document.createElement('b'), y = document.createElement('span'); x.textContent = a; y.textContent = b; e.append(x, y); e.classList.add('go'); stampT = 1.6; }

// runs once, when the world is ready
export function setup(G) {
    for (let i = 0, z = -760; z > -8200; i++, z -= 210)
        G.hoops.add(G.pathX(z) + 46 * Math.sin(i * 2.1), 0, z, Math.PI, { float: 7 + (i % 4) * 4.5, re: 0 });
    document.querySelectorAll('#sky button').forEach(b => b.onclick = () => G.toLook(b.dataset.s, 6));
    $('#bDive').onclick = () => G.dive();
}

// runs on every frame, d = seconds since the last one
export function update(d, G) {
    const P = G.player;
    if ((stampT -= d) < 0)
        $('#stamp').classList.remove('go');
    $('#pts').textContent = P.score.toLocaleString('en-US');
    $('#spd').textContent = Math.round(P.speed * 3.6);
    $('#en').style.transform = `scaleX(${P.energy.toFixed(3)})`;
}

// called when something happens
export const events = {
    start() { },
    takeoff() { },
    land() { },
    goodLanding(q, streak) { stamp(q == 2 ? t('هبوط مثالي!', 'Perfect landing!') : t('هبوط ناعم', 'Smooth landing'), streak > 1 ? `×${streak}` : ''); },
    trick(name, points) { stamp(name, points.toLocaleString('en-US')); },
    fall() { stamp(t('سقطت في الماء', 'You fell in the water')); },
    buoy() { },
    ring() { stamp(t('حلقة الضوء', 'Ring of light')); },
    gust() { },
    waveComing() { stamp(t('موجة كبيرة!', 'Big wave!'), t('اتجه نحوها', 'Steer into it')); },
    inWave() { },
    outOfWave() { stamp(t('خرجت من الموجة!', 'Out of the wave!')); },
    dive() { },
    reefRing() { },
    bigJump() { stamp(t('إلى السماء!', 'To the sky!')); }
};
