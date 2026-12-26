const ENGLISH = typeof location !== 'undefined' && new URLSearchParams(location.search).get('lang') === 'en';
let G = { t: 0, mode: 'title', player: null, cam: null, cine: null, alt: 19, altTo: 19, shExt: 15, slow: 1, fade: 0, fadeTo: 0, flash: 0, shake: 0, face: 0, ray: .5, low: false, reduce: false, q: 1, tick: null, paused: false, stand: 0, riderHold: null };
export { G, ENGLISH };
