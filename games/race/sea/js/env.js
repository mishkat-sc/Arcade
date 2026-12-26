import * as T from 'three';
const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), C = h => new T.Color(h), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => ((a + PI * 3) % (PI * 2) + PI * 2) % (PI * 2) - PI;

let LOOKS = {
    morning: { alt: 20, az: [.30, -1], zen: 0x0d4a90, hor: 0x94bede, glow: 0xffe2bc, sunC: 0xffe9cc, sunI: 4.0, sky: 0x86aee0, gnd: 0x1c4a5e, amb: 1.25, deep: 0x03333c, sss: 0x0a9c94, cdark: 0x8c9cc0, clit: 0xfff2de, stars: 0, moon: 0, fog: .00016, foam: 0xf4ece0, disc: .55, jun: 0x3f5a1c, amp: 1.18, rain: 0, cool: .97, low: .30, gain: 1.12, ev: 0, st: 0 },
    gold: { alt: 11, az: [-.42, -1], zen: 0x174684, hor: 0xd6bfa8, glow: 0xffd0a0, sunC: 0xffd2a2, sunI: 4.4, sky: 0x7e9cc8, gnd: 0x1a3a50, amb: 1.15, deep: 0x03303a, sss: 0x0a968e, cdark: 0x7e84a8, clit: 0xffcf9e, stars: 0, moon: 0, fog: .0002, foam: 0xf2e2cf, disc: 1, jun: 0x44521e, amp: 1.22, rain: 0, cool: .95, low: .30, gain: 1.08, ev: 1, st: 0 },
    storm: { alt: 17, az: [-.34, -1], zen: 0x13233a, hor: 0x45617a, glow: 0x93acc6, sunC: 0xccd8ea, sunI: 2.5, sky: 0x6c88a8, gnd: 0x122030, amb: 1.5, deep: 0x041c26, sss: 0x0c6a78, cdark: 0x33445c, clit: 0xa9bcd2, stars: .35, moon: 1, fog: .00042, foam: 0xd6dade, disc: 0, jun: 0x1c2f22, amp: 1.5, rain: 1, cool: .88, low: .28, gain: 1.05, ev: 0, st: 1 },
    night: { alt: 22, az: [-.82, -1], zen: 0x0a1a34, hor: 0x33536f, glow: 0x7597ba, sunC: 0xc2d4ee, sunI: 2.1, sky: 0x587ca4, gnd: 0x0e1c2c, amb: 1.45, deep: 0x05242f, sss: 0x0c6e7e, cdark: 0x2c4058, clit: 0x90aac8, stars: 1, moon: 1, fog: .00024, foam: 0x9ab4d0, disc: 0, jun: 0x16281e, amp: .75, rain: 0, cool: .88, low: .28, gain: 1.05, ev: 1, st: 0 }
};
const COLS = ['zen', 'hor', 'glow', 'sunC', 'sky', 'gnd', 'deep', 'sss', 'cdark', 'clit', 'foam', 'jun'], NUM = ['alt', 'sunI', 'amb', 'ev', 'st', 'stars', 'moon', 'fog', 'disc', 'amp', 'rain', 'cool', 'low', 'gain'];
const conv = L => { const o = { az: L.az }; for (const k of COLS)
    o[k] = C(L[k]); for (const k of NUM)
    o[k] = L[k]; return o; };
for (const k in LOOKS)
    LOOKS[k] = conv(LOOKS[k]);
let U = { uKS: { value: 1 }, uTb: { value: new T.Vector4(0, 0, 0, 1) }, uTc: { value: new T.Vector4(0, -1, 1, 0) }, uSun: { value: V(0, 1, 0) }, uZen: { value: C(0) }, uHor: { value: C(0) }, uGlow: { value: C(0) }, uSunC: { value: C(0) }, uDark: { value: C(0) }, uLit: { value: C(0) }, uCl: { value: new T.Vector2 }, tC: { value: null }, tS: { value: null }, uStars: { value: 0 }, uMoon: { value: 0 }, uDisc: { value: 0 }, uFog: { value: .0005 }, uDeep: { value: C(0) }, uSss: { value: C(0) }, uFoam: { value: C(0) }, uSky: { value: C(0) }, uJun: { value: C(0) }, uTime: { value: 0 }, uFl: { value: 0 }, uFlD: { value: V(0, .3, -1) }, tL: { value: null }, tCA: { value: null }, uDv: { value: 0 }, tN: { value: null }, tW: { value: null }, uRip: { value: null }, uRc: { value: V(0, 0, 1) } };
let look = { cur: conv({ ...LOOKS.morning }), from: null, to: null, k: 1, d: 1, name: 'morning' };
look.cur = copyL(LOOKS.morning);
function copyL(L) { const o = { az: [...L.az] }; for (const k of COLS)
    o[k] = L[k].clone(); for (const k of NUM)
    o[k] = L[k]; return o; }
function setLook(n) { look.name = n; look.cur = copyL(LOOKS[n]); look.k = 1; look.to = null; apply(); }
function toLook(n, secs) { if (look.name == n && look.to == null)
    return; look.name = n; look.from = copyL(look.cur); look.to = LOOKS[n]; look.k = 0; look.d = secs; }
function tickLook(dt) {
    if (look.to) {
        look.k = Math.min(1, look.k + dt / look.d);
        const k = look.k, e = k * k * (3 - 2 * k), a = look.from, b = look.to, c = look.cur;
        for (const q of COLS)
            c[q].copy(a[q]).lerp(b[q], e);
        for (const q of NUM)
            c[q] = mix(a[q], b[q], e);
        if (a.moon !== b.moon) {
            const s = k < .5 ? 1 - sst(0, .46, k) : sst(.54, 1, k);
            c.sunI *= mix(.12, 1, s);
            c.moon = k < .5 ? a.moon * s : b.moon * s;
            c.disc = k < .5 ? a.disc : b.disc * s;
            c.az = k < .5 ? a.az : b.az;
            c.alt = k < .5 ? a.alt - (1 - s) * (a.moon ? 0 : a.alt + 5) : b.alt - (1 - s) * (b.moon ? 6 : b.alt + 5);
        }
        else {
            c.az = [mix(a.az[0], b.az[0], e), mix(a.az[1], b.az[1], e)];
            if (!a.moon)
                c.alt += Math.sin(e * PI) * 34 * Math.min(1, Math.abs(a.az[0] - b.az[0]));
        }
        if (k >= 1) {
            look.cur = copyL(b);
            look.to = null;
        }
    }
    apply();
}
function apply() {
    const L = look.cur, e = L.alt * PI / 180, n = Math.hypot(...L.az);
    U.uSun.value.set(L.az[0] / n * Math.cos(e), Math.sin(e), L.az[1] / n * Math.cos(e));
    for (const [u, k] of [['uZen', 'zen'], ['uHor', 'hor'], ['uGlow', 'glow'], ['uDark', 'cdark'], ['uLit', 'clit'], ['uDeep', 'deep'], ['uSss', 'sss'], ['uFoam', 'foam'], ['uJun', 'jun']])
        U[u].value.copy(L[k]);
    U.uSunC.value.copy(L.sunC).multiplyScalar(L.sunI);
    U.uSky.value.copy(L.sky).multiplyScalar(L.amb);
    U.uCl.value.set(L.ev, L.st);
    U.uStars.value = L.stars;
    U.uMoon.value = L.moon;
    U.uDisc.value = L.disc;
    U.uFog.value = L.fog;
}
let AIR = `
#define pow(a,b) pow(max(a,0.),b)
uniform vec3 uSun,uZen,uHor,uGlow,uSunC,uDark,uLit,uDeep,uSss,uFoam,uSky,uFlD;uniform float uStars,uMoon,uDisc,uFog,uTime,uFl;uniform vec2 uCl;uniform sampler2D tN,tC,tS,tL;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 air(vec3 d){float y=max(d.y,0.);float mu=max(dot(d,uSun),0.);float az=dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5;float day=1.-uMoon;
 // deep blue overhead, a pale band of haze on the horizon that turns cream towards the sun
 vec3 c=mix(uHor*mix(.62,1.,pow(az,2.)),uZen,1.-exp(-y*4.6));c=mix(c,uGlow*.92,day*clamp(pow(az,7.)*exp(-y*6.5)*.68+exp(-y*20.)*(.16+.30*uDisc*az),0.,1.));
 c=mix(c,uGlow*1.32,day*clamp(pow(mu,26.)*.55,0.,1.));c+=uGlow*(pow(mu,5.)*.07+pow(mu,18.)*.16+pow(mu,70.)*.42+pow(mu,420.)*1.6)*mix(1.,.30,uMoon);c+=uFl*vec3(.42,.55,.85)*(.10+.5*pow(max(dot(d,uFlD),0.),9.));return c;}
vec3 fogc(vec3 col,vec3 wp){vec3 v=wp-cameraPosition;float D=length(v);vec3 r=v/D;float f=1.-exp(-pow(D*uFog,1.25)*exp(-max(wp.y-30.,0.)*.003));return mix(col,air(normalize(vec3(r.x,max(r.y,.02),r.z))),clamp(f,0.,1.));}
`;
let SKY = AIR + `
float fb(vec2 p){return texture2D(tN,p*.125).r;}
// the clouds were ray marched beforehand: x how thick, y morning light, z evening light, w light from the sky
vec4 cloudT(vec3 d,float lod){float el=asin(clamp(d.y,0.,.88))*57.29578/62.;vec2 p=vec2(atan(d.x,-d.z)*.1591549+.5+uTime*.000035,pow(el,.588235));vec4 c=vec4(0.);if(uCl.y<.99)c=textureLod(tC,p,lod);if(uCl.y>.01)c=mix(c,textureLod(tS,p,max(lod-1.,0.)),uCl.y);return c;}
vec3 skyc(vec3 d,float lod){vec3 c=air(d);if(d.y<.002)return c;float mu=max(dot(d,uSun),0.);bool full=lod<.5;
 if(full){if(uStars>.01){vec3 s=d*170.,i=floor(s),f=fract(s)-.5;float h=h2(i.xy+i.z*17.3);float st=step(.984,h)*(1.-smoothstep(.0,.20,length(f)))*(.2+h2(i.yz+3.)*1.2)*(.75+.25*sin(uTime*2.+h*900.));c+=vec3(.85,.92,1.1)*st*uStars*smoothstep(.03,.3,d.y);c+=vec3(.08,.11,.20)*uStars*pow(fb(d.xy*3.+9.),3.)*1.6;}
  vec3 e=d-uSun;float r=length(e);c+=uSunC*uDisc*(1.-smoothstep(.016,.030,r))*4.;float md=1.-smoothstep(.0315,.033,r);c=mix(c,vec3(1.75,1.78,1.8)*(.55+.6*fb(d.xy*38.)),md*uMoon);
  // thin high ice clouds, combed by the wind
  vec2 w=d.xz/(d.y+.10);float ci=texture2D(tN,vec2(w.x*.028+w.y*.012,w.y*.20-w.x*.10)+fb(w*.9)*.035).g;ci=smoothstep(.50,.86,ci)*smoothstep(.10,.30,d.y)*smoothstep(.42,.62,fb(w*.7+5.));c=mix(c,uGlow*(.75+1.1*pow(mu,5.))*mix(1.,.22,uMoon),ci*.34*(1.-uCl.y));}
 vec4 t=cloudT(d,lod);float a=t.x*smoothstep(.002,.022,d.y);float gap=uCl.y*uMoon*exp(-dot(d-uSun,d-uSun)*26.);a*=1.-.80*gap;float li=mix(t.y,t.z,uCl.x);
 // light that comes through thin edges near the sun
 float edge=(1.-t.x)*pow(mu,6.);edge+=gap*.55;vec3 cc=uLit*length(uSunC)*(li*(.40+.16*pow(mu,4.))+edge*.5)*mix(1.,.55,uMoon)+uDark*t.w*.62*mix(1.,.7,uCl.y);
 cc=mix(cc,air(normalize(vec3(d.x,.03,d.z))),clamp(exp(-d.y*13.)*.72,0.,1.));cc+=uFl*vec3(.42,.55,.85)*(.08+1.5*pow(max(dot(d,uFlD),0.),14.))*(.3+t.w);
 return mix(c,cc,a);}
`;
function bake(R, low) {
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new T.Scene, q = new T.Mesh(new T.PlaneGeometry(2, 2));
    sc.add(q);
    const run = (n, fs) => { const rt = new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, anisotropy: low ? 4 : 8 }); q.material = new T.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fs }); R.setRenderTarget(rt); R.render(sc, cam); R.setRenderTarget(null); q.material.dispose(); return rt.texture; };
    U.tN.value = run(low ? 512 : 1024, `float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p,float P,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,P)+s,b=mod(i+1.,P)+s;return mix(mix(h2(a),h2(vec2(b.x,a.y)),f.x),mix(h2(vec2(a.x,b.y)),h2(b),f.x),f.y);}
float fbm(vec2 p,float P,float s){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*vn(p,P,s+float(i)*17.);p=p*2.;P*=2.;a*=.5;}return r;}
float wor(vec2 p,float P){vec2 i=floor(p),f=fract(p);float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),c=mod(i+g,P);vec2 o=vec2(h2(c+3.),h2(c+71.));d=min(d,length(g+o-f));}return d;}
void main(){vec2 p=u*8.;float a=fbm(p,8.,0.),b=fbm(p*2.,16.,40.);float w=fbm(p*2.,16.,90.);float l=1.-abs(2.*fbm(p*2.+vec2(w)*1.6,16.,130.)-1.);float c=wor(u*32.,32.);c=sqrt(max(0.,1.-c*c));gl_FragColor=vec4(a,b,l,c);}`);
    U.tW.value = run(512, `float h1(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){vec2 g=vec2(0.);float h=0.;for(int i=0;i<64;i++){float f=float(i);float K=mix(2.,46.,pow(f/63.,1.5));float a=(h1(f+1.)-.5)*2.7;vec2 k=floor(vec2(cos(a),sin(a))*K+.5);if(dot(k,k)<1.)k=vec2(1.,0.);float ph=dot(u,k)*6.2831853+h1(f+9.)*6.28;float s=exp(sin(ph)-1.);float A=1./pow(length(k),1.05);h+=s*A;g+=k/length(k)*cos(ph)*s*(.55+.45*h1(f+4.));}gl_FragColor=vec4(g*.18,h*.3,1.);}`);
}
const DATA = { sky: () => import('../assets/sky-data.js'), coast: () => import('../assets/coast-data.js') }, img = async (u) => { const src = (await DATA[u.startsWith('sky') ? 'sky' : 'coast']()).default[u]; return new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + u)); i.src = src; }); };
async function planes(R, file, w, h, wt = T.ClampToEdgeWrapping) { const t = new T.Texture(await img(file)); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; const rt = new T.WebGLRenderTarget(w, h, { wrapS: T.RepeatWrapping, wrapT: wt, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false, anisotropy: 4 }); const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { t: { value: t }, e: { value: .5 / h } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float e;void main(){float y=clamp(u.y,e,1.-e);gl_FragColor=vec4(texture2D(t,vec2(u.x,y*.25)).r,texture2D(t,vec2(u.x,(y+1.)*.25)).r,texture2D(t,vec2(u.x,(y+2.)*.25)).r,texture2D(t,vec2(u.x,(y+3.)*.25)).r);}' })), sc = new T.Scene; sc.add(q); R.setRenderTarget(rt); R.render(sc, cam); R.setRenderTarget(null); t.dispose(); q.material.dispose(); return rt.texture; }
async function pixels(file) { const i = await img(file), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }; }
async function loadSky(R, low) { [U.tC.value, U.tS.value] = await Promise.all([planes(R, 'sky-day.jpg', low ? 3072 : 6144, low ? 384 : 768), planes(R, 'sky-storm.jpg', 2048, 256)]); }
let hk = 0;
function hz(m) {
    if (m.userData.hz)
        return m;
    m.userData.hz = 1;
    const old = m.onBeforeCompile, ok = m.customProgramCacheKey !== T.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (s, r) => {
        old && old.call(m, s, r);
        Object.assign(s.uniforms, U);
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vHz,vOb;void main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvOb=position;vHz=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', AIR + 'varying vec3 vHz,vOb;void main() {').replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb=fogc(gl_FragColor.rgb,vHz);');
    };
    if (m.vertexColors && m.isMeshStandardMaterial) {
        const f = m.onBeforeCompile;
        m.onBeforeCompile = (s, r) => {
            f(s, r);
            s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{float w1=texture2D(tN,vOb.xy*.031+vOb.zz*.017).r,w2=texture2D(tN,vec2(vOb.x+vOb.z,vOb.y*.22)*.11).g;diffuseColor.rgb*=.70+.36*w1+.28*w2;diffuseColor.rgb*=mix(${m.userData.self ? '.80' : '.45'},1.,smoothstep(-.5,5.5,vHz.y+w2*3.-1.5));
${m.userData.turb ? `// salt and rain run down the paint; the tower is bolted together from rings; the front edges are worn by drops\nfloat st=texture2D(tN,vec2(atan(vOb.x,vOb.z)*1.27,vOb.y*.016)).g,sp=texture2D(tN,vOb.xy*.31+vOb.z*.2).b,rr=length(vOb.xy);diffuseColor.rgb*=mix(1.,mix(.66,1.05,smoothstep(.30,.64,st)),.34);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.52,.42),smoothstep(.62,.80,sp*.4+st*.62)*.22);float sy=abs(fract(vOb.y/9.2)-.5)*9.2,fw=fwidth(vOb.y)+.02;diffuseColor.rgb*=1.-${m.userData.turb == 2 ? '0.' : '.34'}*(1.-smoothstep(.03,.03+fw,sy))*step(abs(vOb.x)+abs(vOb.z),4.5);` : ''}}`).replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*(uSky*.16+uSunC*.05)*${(m.userData.self || 1).toFixed(1)};
{vec3 nW=normalize((vec4(normal,0.)*viewMatrix).xyz),vW=normalize(vHz-cameraPosition),rW=reflect(vW,nW);float fr=.035+.55*pow(1.-max(dot(nW,-vW),0.),5.);vec3 ev=rW.y>0.?air(normalize(rW+vec3(0.,.03,0.))):mix(uDeep*2.+uSss*.10,uHor*.5,.25);outgoingLight+=ev*fr*.9;outgoingLight*=mix(.80,1.06,nW.y*.5+.5);}\n#include <opaque_fragment>`);
        };
    }
    const own = old && old !== T.Material.prototype.onBeforeCompile && !ok ? 'u' + (hk++) : ok + (m.userData.self || '');
    m.customProgramCacheKey = () => 'hz' + own + (m.userData.turb || '') + (m.userData.self || '');
    return m;
}
const std = (c, o = {}) => hz(new T.MeshStandardMaterial({ color: c, roughness: .5, ...o })), glow = (c, k = 1, o = {}) => hz(new T.MeshBasicMaterial({ color: C(c).multiplyScalar(k), ...o }));
function makeSky() { const s = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: 1, depthWrite: false, uniforms: U, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww;}', fragmentShader: SKY + 'varying vec3 vD;void main(){gl_FragColor=vec4(skyc(normalize(vD),0.),1.);}' })); s.frustumCulled = false; s.renderOrder = -10; return s; }
export { PI, setLook, toLook, tickLook, bake, planes, pixels, loadSky, hz, makeSky, std, glow, V, C, mix, clamp, sst, damp, wrap, LOOKS, U, look, AIR, SKY };
