// The rings of the Mishkat logo, from the logo's own measurements: radius, half width, middle angle, half angle, colour group.
const ARCS = [[417, 47, 101.25, 11.25, 'blue'], [417, 47, -112.5, 22.5, 'blue'], [352.5, 19.5, 0, 90, 'blue'], [296, 11, 0, 90, 'deep'],
  [241.5, 32.5, 101.25, 11.25, 'deep'], [241.5, 32.5, -112.5, 22.5, 'deep'], [182.5, 22.5, 0, 90, 'amber'], [125, 13, -67.5, 67.5, 'orange']];
const COLORS = { blue: '#009fe3', deep: '#1176c0', amber: '#ffaf3a', orange: '#fe6c2d' };
const pt = (r, deg) => [r * Math.cos(deg * Math.PI / 180), -r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');

function rings(cls = '') {
  const groups = Object.keys(COLORS).map(g => `<g class="r r-${g}" stroke="${COLORS[g]}">` + ARCS.filter(a => a[4] === g).map(([r, w, m, h]) =>
    `<path d="M${pt(r, m - h)}A${r} ${r} 0 0 0 ${pt(r, m)}A${r} ${r} 0 0 0 ${pt(r, m + h)}" stroke-width="${w * 2}"/>`).join('') + '</g>').join('');
  return `<svg class="rings ${cls}" viewBox="-470 -470 940 940" aria-hidden="true" fill="none">${groups}</svg>`;
}
