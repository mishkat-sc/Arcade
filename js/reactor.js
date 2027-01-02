// The reactor of the home page: a cloud of particles inside the logo rings that takes the shape of each energy.
// makeReactor() returns null when the browser has no 3D, and the page then works with its pictures alone.
function makeReactor(canvas, calm) {
  try { const c = document.createElement('canvas'); if (!window.THREE || !c.getContext('webgl2')) return null; } catch { return null; }
  // ---------- The core: one cloud of particles that takes the shape of each energy ----------
  const T = THREE, N = innerWidth < 700 ? 17000 : 30000, TAU = Math.PI * 2;
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60);
  const rnd = Math.random, ball = () => { const u = rnd() * 2 - 1, a = rnd() * TAU, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; };
  // m = [how it moves, parameter, heat 0..1, size]. Moves: 0 still, 1 blades, 2 wind, 3 rises, 4 turns, 5 leaves the centre, 6 sea, 7 falls as exhaust
  const shape = fn => { const p = new Float32Array(N * 3), m = new Float32Array(N * 4); for (let i = 0; i < N; i++) { const [a, b] = fn(i / N, i); p.set(a, i * 3); m.set(b, i * 4); } return { p, m }; };
  const SHAPES = [
    shape(k => { // sun: boiling surface, loops of plasma, corona
      if (k < .6) { const b = ball(), r = 1.02; return [b.map(v => v * r), [4, rnd(), .35 + rnd() * .5, .8 + rnd() * .7]]; }
      if (k < .82) { const n = Math.floor(rnd() * 13), s = q => { const v = Math.sin(n * 91.7 + q * 47.3) * 9999; return v - Math.floor(v); }; const u = s(1) * 1.7 - .85, a = s(2) * TAU, w = Math.sqrt(1 - u * u), c = [w * Math.cos(a), u, w * Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], h = Math.PI * rnd(), R = .2 + s(3) * .32, j = () => (rnd() - .5) * .035;
        return [c.map((v, i) => v * (1 + Math.sin(h) * R * 1.35) + t[i] * Math.cos(h) * R + j()), [4, rnd(), .75 + rnd() * .25, .9]]; }
      const b = ball(); return [b.map(v => v * 1.05), [5, rnd(), rnd() * .5, .7 + rnd()]];
    }),
    shape(k => { // turbine in moving air above the sea
      if (k < .12) { const y = -1.55 + rnd() * 2.1, r = .085 - (y + 1.55) * .018, a = rnd() * TAU; return [[r * Math.cos(a), y, r * Math.sin(a) - .12], [0, 0, .1, .8]]; }
      if (k < .16) { const a = rnd() * TAU, z = -.3 + rnd() * .5; return [[.1 * Math.cos(a), .58 + .1 * Math.sin(a), z], [0, 0, .1, .9]]; }
      if (k < .52) { const q = Math.floor(rnd() * 3), s = Math.pow(rnd(), .8), w = (.15 * (1 - s) + .03) * Math.min(1, s * 9 + .35), x = (rnd() - .32) * w, y = .07 + s * 1.28, a = q * TAU / 3; return [[x * Math.cos(a) - y * Math.sin(a), .58 + x * Math.sin(a) + y * Math.cos(a), .2 - x * .5], [1, .58, .05 + rnd() * .25, 1]]; }
      if (k < .82) { const row = Math.floor(rnd() * 26); return [[(rnd() - .5) * 5.4, -1 + row * .1 + (rnd() - .5) * .012, (Math.sin(row * 12.9) * .5) * 1.7], [2, row / 26, .55 + rnd() * .45, .55]]; }
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 2.1; return [[r * Math.cos(a), -1.55, r * Math.sin(a)], [6, rnd(), .6 + rnd() * .4, .75]];
    }),
    shape(k => { // rocket: a body of revolution, fins, flame, smoke
      const prof = v => v > .72 ? .235 * Math.sqrt(Math.max(0, 1 - ((v - .72) / .28) ** 2)) : .235;
      if (k < .5) { const v = rnd(), a = rnd() * TAU, r = prof(v); return [[r * Math.cos(a), -.62 + v * 2.05, r * Math.sin(a)], [4, 9, Math.abs(v - .5) < .025 || Math.abs(v - .18) < .02 ? 1 : v > .78 ? .75 : .02 + rnd() * .12, .85]]; }
      if (k < .6) { const f = Math.floor(rnd() * 4) * TAU / 4 + .4, u = rnd(), v = rnd() * (1 - u * .75), r = .235 + u * .27; return [[r * Math.cos(f), -.86 + v * .55 + (1 - u) * .1, r * Math.sin(f)], [4, 9, .85, .9]]; }
      if (k < .84) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * .15; return [[r * Math.cos(a), -.72, r * Math.sin(a)], [7, rnd(), rnd() * .7, 1.1]]; }
      const a = rnd() * TAU, r = .5 + rnd() * 1.6; return [[r * Math.cos(a), -1.52 + rnd() * .22 * (2.2 - r), r * Math.sin(a)], [4, .2 + rnd() * .3, .35 + rnd() * .5, 1.2]];
    }),
    shape(k => { // the Earth cut open to its hot core, with a well and its steam
      const open = b => b[0] * -.2 + b[2] > .16 && b[1] > -.62;
      if (k < .34) { let b; do b = ball(); while (open(b)); return [b.map(v => v * 1.12 + (rnd() - .5) * .012), [4, 8, .0 + rnd() * .18, .75]]; }
      if (k < .5) { let b; do b = ball(); while (open(b)); return [b.map(v => v * .8), [4, 8, .42 + rnd() * .2, .8]]; }
      if (k < .68) { const b = ball(), r = .4 * Math.cbrt(rnd()); return [b.map(v => v * r), [4, .3, .85 + rnd() * .15, 1.2]]; }
      if (k < .74) { const a = rnd() * TAU; return [[.028 * Math.cos(a), .42 + rnd() * .78, .028 * Math.sin(a) + .12], [0, 0, 1, 1]]; }
      if (k < .8) { const a = rnd() * TAU, s = rnd(), r = rnd() < .5 ? 1.12 : .8; const y = -.62; const rr = Math.sqrt(Math.max(0, r * r - y * y)); return [[rr * Math.cos(a) * s, y, Math.abs(rr * Math.sin(a) * s)], [4, 8, .6 + .4 * (1 - s), .7]]; }
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * .05; return [[r * Math.cos(a), 1.18, r * Math.sin(a) + .12], [3, rnd(), .5 + rnd() * .3, 1.1]];
    }),    shape(k => { // the race: a figure-of-eight track, gold on the sun's loop and blue on the wind's, with a racer of each on it
      const A = 1.55, L = t => { const sn = Math.sin(t), d = 1 + sn * sn; return [A * Math.cos(t) / d, A * sn * Math.cos(t) / d]; };
      const at = (t, w, y = 0) => { const [x, z] = L(t), [x2, z2] = L(t + .002), dx = x2 - x, dz = z2 - z, n = Math.hypot(dx, dz) || 1; const X = x - dz / n * w, Z = z + dx / n * w, Y = y + .1 * Math.sin(2 * t); return [X, Z * .92 - Y * .3, Y + Z * .38]; };
      const heat = x => Math.min(1, Math.max(0, .5 - x * 1.4)); // gold where x > 0 (the sun's loop), blue where x < 0 (the wind's)
      if (k < .58) { const t = rnd() * TAU, lane = rnd() < .62 ? [-.15, -.05, .05, .15][Math.floor(rnd() * 4)] + (rnd() - .5) * .008 : (rnd() - .5) * .3, p = at(t, lane);
        return [p, [4, 0, heat(p[0]), Math.abs(lane) > .12 ? .85 : .55 + rnd() * .2]]; }
      if (k < .71) { const b = ball(), r = .2 * Math.cbrt(rnd()), c = at(.35, 0, .2); return [b.map((v, i) => c[i] + v * r), [4, 0, 0, 1.1 + rnd() * .3]]; }
      if (k < .84) { const a = rnd() * TAU, c = at(Math.PI + .35, 0, .2), r = .1 + rnd() * .14; return [[c[0] + r * Math.cos(a), c[1] + (rnd() - .5) * .08, c[2] + r * Math.sin(a)], [4, 0, 1, .9 + rnd() * .3]]; }
      const back = rnd() < .5 ? 0 : Math.PI, t = back + .3 - rnd() * 1.1, p = at(t, (rnd() - .5) * .12, .1 + rnd() * .12); return [p, [5, rnd(), back ? 1 : 0, .5 + rnd() * .4]];
    }),
  ];
  const geo = new T.BufferGeometry(), attr = (n, a, s) => geo.setAttribute(n, new T.BufferAttribute(a, s));
  attr('position', SHAPES[0].p.slice(), 3); attr('ma', SHAPES[0].m.slice(), 4); attr('pb', SHAPES[0].p.slice(), 3); attr('mb', SHAPES[0].m.slice(), 4);
  attr('seed', Float32Array.from({ length: N * 3 }, () => rnd() * 2 - 1), 3); geo.boundingSphere = new T.Sphere(new T.Vector3(), 20);
  const U = { t: { value: 0 }, mix: { value: 1 }, dir: { value: 0 }, ch: { value: 0 }, px: { value: 6 }, a1: { value: new T.Color(GAMES[0].core[0]) }, a2: { value: new T.Color(GAMES[0].core[1]) }, b1: { value: new T.Color(GAMES[0].core[0]) }, b2: { value: new T.Color(GAMES[0].core[1]) }, dim: { value: 1 } };
  const mat = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec4 ma,mb;attribute vec3 pb,seed;uniform float t,mix_,ch,px,dim,dir;uniform vec3 a1,a2,b1,b2;varying vec4 col;
    mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    vec4 mv(vec3 p,vec4 m,float t){float k=m.x,q=m.y,al=1.;
      if(k<.5){}
      else if(k<1.5){p.y-=q;p.xy=R(-t*1.5)*p.xy;p.y+=q;}
      else if(k<2.5){p.x=mod(p.x+t*(.9+q*.8)+2.7,5.4)-2.7;float d=length(vec2(p.x,p.y-.5));p.y+=sin(p.x*1.6+q*20.+t*.6)*.07;p.z+=.45*exp(-d*d*2.)*sign(p.z+.001);al=smoothstep(2.7,1.4,abs(p.x))*.8;}
      else if(k<3.5){float f=fract(q+t*.17);p.xz+=seed.xy*(.05+f*f*.75)+vec2(sin(t+f*5.),cos(t*.8+f*4.))*.12*f;p.y+=f*1.25;al=(1.-f)*smoothstep(0.,.08,f);}
      else if(k<4.5){float w=q>8.5?.35:q>7.5?.0:.16+q*.1;float s=q>7.5?0.:.05;p.xz=R(t*w)*p.xz;vec3 n=normalize(p+1e-4);p+=n*s*(sin(p.x*9.+t*1.7)+sin(p.y*11.-t*1.3)+sin(p.z*8.+t));}
      else if(k<5.5){float f=fract(q+t*.09);p*=1.+f*.75;al=(1.-f)*(1.-f)*.8;}
      else if(k<6.5){p.y+=sin(p.x*2.6+t*1.4)*.07+sin(p.z*3.4+t*1.1)*.06;al=smoothstep(2.1,.9,length(p.xz));}
      else{float f=fract(q+t*.75);p.xz*=1.+f*2.4+seed.xy*.2;p.y-=f*.85;al=(1.-f*.8);}
      return vec4(p,al);}
    void main(){float d=clamp(mix_*1.7-(seed.x*.5+.5)*.7,0.,1.);d=d*d*(3.-2.*d);vec4 A=mv(position,ma,t),B=mv(pb,mb,t);
      vec3 p=mix(A.xyz,B.xyz,d);float g=sin(d*3.14159);p+=seed*g*.55;p.xz=R(g*(1.6*seed.y+2.4*dir))*p.xz;
      p*=1.-ch*.34;p+=seed*ch*ch*.05*sin(t*40.+seed.z*9.);
      vec4 M=mix(ma,mb,d);vec3 ca=mix(a1,a2,ma.z),cb=mix(b1,b2,mb.z);col=vec4(mix(mix(ca,cb,d),vec3(1.),ch*.45),mix(A.w,B.w,d)*dim*(1.+ch*.6));
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=px*M.w*(1.+ch*.5)/-v.z;}`.replace(/mix_/g, 'mixv'),
    fragmentShader: `varying vec4 col;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.12,r);gl_FragColor=vec4(col.rgb,a*a*min(1.,col.a*1.25));}` });
  U.mixv = U.mix; delete U.mix;
  const core = new T.Group(), pts = new T.Points(geo, mat); core.add(pts); scene.add(core);

  // The logo rings as real metal, each colour turning around its own axis
  // the lamp keeps most of its white: a blue lamp on amber metal looked green
  const WHITE = new T.Color('#fff'), ringG = new T.Group(); scene.add(ringG); const RING = {};
  Object.entries(COLORS).forEach(([k, c]) => { const g = new T.Group(), M = new T.MeshStandardMaterial({ color: c, metalness: .35, roughness: .38, emissive: c, emissiveIntensity: .2 });
    ARCS.filter(a => a[4] === k).forEach(([r, w, m, h]) => { const s = new T.Shape(), R = 1.62 + (r - 125) / 292 * .5, W = w / 292 * .5 * .8, a = (m - h) * Math.PI / 180, b = (m + h) * Math.PI / 180; s.absarc(0, 0, R + W, a, b, false); s.absarc(0, 0, R - W, b, a, true);
      const e = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 90 }); e.translate(0, 0, -.025); g.add(new T.Mesh(e, M)); });
    RING[k] = { g, M, tilt: 0, turn: 0, roll: 0 }; ringG.add(g); });
  scene.add(new T.AmbientLight('#cdc6cf', 1)); const lamp = new T.PointLight('#fff', 30, 14, 1.6); scene.add(lamp); const sunL = new T.DirectionalLight('#fff', 1.6); sunL.position.set(2, 4, 5); scene.add(sunL);
  // soft light around the core
  const glowM = new T.ShaderMaterial({ uniforms: { c: { value: new T.Color(GAMES[0].color) }, k: { value: .5 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float k;void main(){float r=length(u);float a=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(mix(c,vec3(1.,.96,.88),a*k*.9),a*k);}' });
  const glow = new T.Mesh(new T.PlaneGeometry(6.6, 6.6), glowM); glow.position.z = -1.3; scene.add(glow); const GLOW = [1, .38, .5, .62], GY = [0, .4, -.5, 0];
  const floor = new T.Points(geo, mat); // the same cloud mirrored in the polished floor
  const mirror = new T.Group(); mirror.scale.y = -1; mirror.add(floor); scene.add(mirror);


  let W, H, cur = -1, yaw = 0, vy = 0, spin = 0, kick = 0, bare = 0, bareTo = 0, alone = false, tx = 0, ty = 0, ts = 1, placed = false; // kick: the push the rings get when the energy changes
  // the text stands on the reading side, so the core moves a little to the other side
  function size() {
    W = innerWidth; H = innerHeight;
    const wide = W / H > 1, side = document.documentElement.dir === 'rtl' ? -1 : 1;
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.75)); gl.setSize(W, H, false); cam.aspect = W / H;
    const d = wide ? 10.4 : 9.6 * Math.max(1, .64 / (W / H)); cam.position.set(0, .35, d); cam.lookAt(0, 0, 0);
    const vh = 2 * Math.tan(cam.fov * Math.PI / 360) * d, vw = vh * cam.aspect, ox = wide ? vw * .085 * side : 0, oy = wide ? vh * .06 : vh * .2, s = wide ? Math.min(.98, vw * .092) : Math.min(.86, vw / 5.3);
    tx = alone ? 0 : ox; // on the start page the rings stand alone in the middle, a little lower, above the line and the button
    const y = alone ? (wide ? vh * .2 : vh * .14) : oy, k = alone && wide ? .7 : 1;
    ty = y;
    ts = s * k; [core, ringG, glow].forEach(o => { if (!placed) { o.position.set(tx, y, 0); o.scale.setScalar(ts); } }); placed = true;
    glow.position.z = -1.3; lamp.position.copy(core.position);
    mirror.position.set(ox, oy - 3.15 * s, 0); mirror.scale.set(s, -s, s);
    U.px.value = H * gl.getPixelRatio() * (wide ? .036 : .0215); cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();

  function pick(i, dir = 0) {
    const first = cur < 0;
    U.dir.value = dir; if (!calm) kick = dir * 5;
    if (!first) { ['position', 'ma'].forEach((n, k) => { geo.attributes[n].array.set(k ? SHAPES[cur].m : SHAPES[cur].p); geo.attributes[n].needsUpdate = true; }); U.a1.value.set(GAMES[cur].core[0]); U.a2.value.set(GAMES[cur].core[1]); }
    geo.attributes.pb.array.set(SHAPES[i].p); geo.attributes.mb.array.set(SHAPES[i].m); geo.attributes.pb.needsUpdate = geo.attributes.mb.needsUpdate = true;
    U.b1.value.set(GAMES[i].core[0]); U.b2.value.set(GAMES[i].core[1]);
    U.mixv.value = first || calm ? 1 : 0; cur = i; yaw = 0; vy = 0;
  }
  function turn(px) { vy = px * .006; yaw += vy; }
  // the start page: only the rings, in the middle; leaving it, the rings glide to their place and the core lights up inside them
  function only(on) { bareTo = on ? 1 : 0; if (on) bare = 1; alone = on; size(); }

  const col = new T.Color();
  // charge: 0 at rest, 1 when the game opens
  function draw(dt, charge, held) {
    const ch = charge * charge * (3 - 2 * charge), color = GAMES[cur].color;
    bare += (bareTo - bare) * Math.min(1, dt * 2.2);
    [core, ringG, glow].forEach(o => { o.position.x += (tx - o.position.x) * Math.min(1, dt * 3); if (o !== glow) o.position.y += (ty - o.position.y) * Math.min(1, dt * 3); if (o !== ringG) o.scale.setScalar(o.scale.x + (ts - o.scale.x) * Math.min(1, dt * 3)); });
    mirror.position.x = core.position.x;
    U.t.value += dt * (calm ? .25 : 1) * (1 + charge * 3); U.mixv.value = Math.min(1, U.mixv.value + dt / 1.5); U.ch.value = ch;
    if (!held) { yaw += vy; vy *= .94; yaw *= .985; }
    spin += kick * dt; kick *= Math.exp(-dt * 2.4);
    core.rotation.y = mirror.rotation.y = yaw + Math.sin(U.t.value * .22) * .22; core.rotation.x = .1;
    Object.entries(RING).forEach(([k, r], i) => {
      const on = [].concat(GAMES[cur].ring).includes(k), s = U.t.value;
      r.tilt += ((on ? 0 : 1) - r.tilt) * Math.min(1, dt * 2.6);
      // The rings never stop: the one of this energy rolls around its own middle, the others also tumble around the core like a gyroscope
      const go = dt * (calm ? .15 : 1) * (1 + charge * 2), way = i % 2 ? -1 : 1;
      r.roll += go * way * (on ? .55 : .8);
      r.turn = on ? r.turn * (1 - Math.min(1, dt * 2.6)) : (r.turn + go * way * (.5 + i * .07) + Math.PI) % (Math.PI * 2) - Math.PI;
      if (r.turn < -Math.PI) r.turn += Math.PI * 2;
      r.g.rotation.set(r.tilt * (i % 2 ? 1.12 : -1.16) + r.turn + Math.sin(s * .5 + i) * (on ? .16 : .08), r.tilt * [.5, -.42, .2, -.15][i] + Math.cos(s * .42 + i) * (on ? .2 : .1) + yaw * .4 + kick * .09, r.roll + spin * (1 + i * .22) + charge * 5 * way);
      r.M.emissiveIntensity += ((on ? .85 + charge : .1) - r.M.emissiveIntensity) * .08;
    });
    ringG.scale.setScalar(core.scale.x * (1 - ch * .3)); lamp.color.lerp(col.set(color).lerp(WHITE, .72), .06); lamp.intensity = 26 + charge * 90;
    glowM.uniforms.c.value.lerp(col.set(color), .07); glowM.uniforms.k.value += (GLOW[cur] + charge * .5 - glowM.uniforms.k.value) * .07; glow.position.y += (core.position.y + GY[cur] - glow.position.y) * .1;
    const k = 1 - bare; glowM.uniforms.k.value *= .4 + .6 * k;
    U.dim.value = k; pts.visible = k > .01; mirror.visible = false; gl.autoClear = true; gl.render(scene, cam);
    U.dim.value = .1 * k; mirror.visible = true; core.visible = ringG.visible = glow.visible = false; gl.autoClear = false; gl.render(scene, cam); core.visible = ringG.visible = glow.visible = true;
  }
  // where the core stands on the screen: the game opens from here
  const centre = () => { const r = core.position.clone().project(cam); return { x: (r.x + 1) / 2 * W, y: (1 - r.y) / 2 * H }; };
  return { pick, turn, draw, size, centre, only };
}
