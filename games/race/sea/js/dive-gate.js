// The underwater reef belongs to the free-ride game. In the race nobody dives, so its 10 MB of
// data is not downloaded or built there; the race gets small stand-ins with the same shape.
const real = window.__race ? null : await import('./dive.js');
class NoDeep { constructor() { this.g = { visible: false }; this.R = []; } reset() {} burst() {} update() {} }
const nop = () => {};
export const DU = real ? real.DU : { uFm: { value: { set: nop } }, uL: { value: { x: 0, y: 1, z: 0 } } };
export const Deep = real ? real.Deep : NoDeep;
export const bed = real ? real.bed : () => -60;
export const lane = real ? real.lane : () => 0;
export const plunge = real ? real.plunge : nop;
export const hitRing = real ? real.hitRing : nop;
export const rideDeep = real ? real.rideDeep : nop;
