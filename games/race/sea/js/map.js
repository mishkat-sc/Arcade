const pathX = z => 70 * Math.sin(z * .0011) + 36 * Math.sin(z * .0027 + 1);
const T = (z, dx = 0, o = {}) => [pathX(z) + dx, z, o];
// Where the wind turbines used to stand. Only used to keep the buoys in exactly the same places; nothing is built here.
const turb = [T(-1450), T(-2550, 350), T(-3250, 340), T(-3950), T(-4420, 78), T(-4860, -78), T(-5300, 78), T(-5740, -78), T(-6180, 60), T(-7450, 0, { a: Math.PI / 2 - .35 })];
const floats = [];
for (let k = 0, z = 1130; z > -8300; k++) {
    const n = 5 + k % 3, side = Math.sin(k * 2.1) * 34;
    for (let i = 0; i < n; i++) {
        const q = z - i * 32;
        if (turb.every(t => Math.hypot(t[0] - pathX(q) - side, t[1] - q) > 40))
            floats.push([pathX(q) + side + Math.sin(i * .9 + k) * 11, q]);
    }
    z -= n * 32 + 70 + (k % 4) * 28;
}
const open = q => q[1] < -4010 || q[1] > -2090 || Math.abs(q[0] - pathX(q[1])) > 150;
for (let i = 0; i < 70; i++) {
    const a = i * 2.4, r = 260 + (i * 137 % 900);
    floats.push([Math.cos(a) * r * .8, -3300 + Math.sin(a) * r]);
}
const gusts = [-1900, -2200, -2900, -3600, -4640, -5080, -5520, -5960, -6500, -6950].map((z, i) => ({ x: pathX(z) + Math.sin(i * 1.7) * 16, y: 15 + (i % 3) * 2.5, z, len: 150, h: Math.PI + Math.sin(i) * .12 }));
let MAP = { floats: floats.filter(open), gusts, city: [-60, -9300], raft: [pathX(-6850), -6850], dock: [-20, -8920], ride: -1850, rise: -2135, tube: -2380, free: [250, -2100],
    dive: { z0: -3080, gap: -3500, sock: -3595, tz: -3950, gates: [-3262, -3430],
        rings: [[-3150, 2, 15], [-3200, 8, 11], [-3250, 1, 10], [-3298, -8, 13], [-3346, 3, 19], [-3394, 9, 13], [-3440, 0, 9], [-3655, 5, 11], [-3705, -5, 14], [-3752, 3, 18]],
        fish: [[-3178, -15, 14], [-3240, 17, 11], [-3330, 12, 21], [-3395, -14, 13], [-3478, 13, 16], [-3560, -15, 14], [-3645, -13, 13], [-3725, 15, 17]], rays: [[-3330, -17], [-3560, -14]] } };
export { pathX, MAP };
