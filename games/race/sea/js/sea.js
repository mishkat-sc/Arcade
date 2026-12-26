import * as T from 'three';
import { PI, U, V, C, SKY } from './env.js';
const DEF = [[.10, -1, 104, 4.9, 9.5, 1], [-.30, -1, 163, 2.7, 12, 1], [.52, -1, 63, 1.15, 8, 1], [-.85, -.7, 37, .52, 7.4, 0], [.9, -.55, 22, .27, 5.8, 0], [-.2, -1, 13.5, .15, 4.6, 0]];
const N = DEF.length, W = DEF.map(([x, z, L, A, c, pk], i) => { const n = Math.hypot(x, z), k = 2 * PI / L; return { x: x / n * k, z: z / n * k, A, om: k * c, p: i * 1.7, pk, L }; });
let sea = { t: 0, amp: 1, ampTo: 1, hump: { x: 0, z: 0, dx: 0, dz: -1, a: 0, to: 0, w: 34, l: 95, c: 12 }, uW: { value: W.map(() => new T.Vector4) }, uH: { value: new T.Vector4 }, uH2: { value: new T.Vector4(0, -1, 34, 95) }, uSt: { value: 0 } };
const ph = new Float32Array(N);
function tickSea(dt) {
    sea.t += dt;
    sea.amp += (sea.ampTo - sea.amp) * (1 - Math.exp(-dt * .5));
    const H = sea.hump;
    H.a += (H.to - H.a) * (1 - Math.exp(-dt * (H.to > H.a ? 1.9 : 1.1)));
    H.x += H.dx * H.c * dt;
    H.z += H.dz * H.c * dt;
    W.forEach((w, i) => { ph[i] = (w.p - w.om * sea.t) % (2 * PI); sea.uW.value[i].set(w.x, w.z, w.A * sea.amp, ph[i]); });
    sea.uSt.value = sea.t * .07;
    sea.uH.value.set(H.x, H.z, H.a, 0);
    sea.uH2.value.set(H.dx, H.dz, H.w, H.l);
}
tickSea(0);
const SET = [.24, .30, .34], SK = .0145;
let S = { y: 0, gx: 0, gz: 0, t: 0 };
function seaAt(x, z, o = S, chop = 1) {
    let y = 0, gx = 0, gz = 0, vt = 0;
    const am = sea.amp;
    for (let i = 0; i < N; i++) {
        const w = W[i], a = x * w.x + z * w.z + ph[i], s = Math.sin(a), c = Math.cos(a), A = w.A * am * (w.pk ? 1 - SET[i] + SET[i] * Math.sin((-x * w.z + z * w.x) * SK * w.L / (2 * PI) + i * 2.1 + sea.t * .07) : i > 3 ? chop : 1);
        if (w.pk) {
            const q = (s + 1) / 2, r = Math.sqrt(q);
            y += A * (2 * q * r - .85);
            const d = A * 1.5 * r * c;
            gx += d * w.x;
            gz += d * w.z;
            vt -= d * w.om;
        }
        else {
            y += A * s;
            const d = A * c;
            gx += d * w.x;
            gz += d * w.z;
            vt -= d * w.om;
        }
    }
    const H = sea.hump;
    if (Math.abs(H.a) > .05) {
        const X = x - H.x, Z = z - H.z, u = (X * H.dx + Z * H.dz) / H.w, l = (-X * H.dz + Z * H.dx) / H.l, e = u * u + l * l;
        if (e < 9) {
            const g = H.a * Math.exp(-e), du = -2 * u * g / H.w, dl = -2 * l * g / H.l;
            y += g;
            gx += du * H.dx - dl * H.dz;
            gz += du * H.dz + dl * H.dx;
            vt -= du * H.c;
        }
    }
    o.y = y;
    o.gx = gx;
    o.gz = gz;
    o.t = vt;
    return o;
}
const height = (x, z) => seaAt(x, z, TMP).y;
const TMP = {};
const normal = (x, z, o) => { seaAt(x, z, TMP); return o.set(-TMP.gx, 1, -TMP.gz).normalize(); };
let WAVE = `uniform vec4 uW[${N}];uniform vec4 uH,uH2;uniform float uSt;
varying float vTail;
// xyz: slope x, height, slope z. w: how close to a crest
vec4 wave(vec2 p,float D){float y=0.,cr=0.;vec2 g=vec2(0.);vTail=0.;for(int i=0;i<${N};i++){vec4 w=uW[i];float fd=1.-smoothstep(9.,26.,D*length(w.xy)*.159);float a=dot(p,w.xy)+w.w,s=sin(a),c=cos(a),A=w.z*fd;if(i<3){float sk=i==0?.24:i==1?.30:.34;A*=1.-sk+sk*sin(dot(p,vec2(-w.y,w.x))*.0145/length(w.xy)+float(i)*2.1+uSt);float q=(s+1.)*.5,r=sqrt(max(q,0.));y+=A*(2.*q*r-.85);g+=A*1.5*r*c*w.xy;cr+=A*q*q*q;if(i!=1){float tl=mod(1.5708-a,6.28318);vTail+=A*exp(-tl*(i==0?1.15:1.5))*smoothstep(0.,.12,tl);}}else{y+=A*s;g+=A*c*w.xy;cr+=A*s*.8;}}
 vec2 X=p-uH.xy;vec2 u=vec2(dot(X,uH2.xy)/uH2.z,dot(X,vec2(-uH2.y,uH2.x))/uH2.w);float e=uH.z*exp(-dot(u,u));y+=e;g+=e*-2.*(u.x/uH2.z*uH2.xy+u.y/uH2.w*vec2(-uH2.y,uH2.x));cr+=e*.55*smoothstep(.25,1.,exp(-u.x*u.x*3.));return vec4(g.x,y,g.y,cr);}`;
class Water {
    constructor(low) {
        const n = low ? 72 : 104, s0 = low ? 1.1 : .8, Lv = 8;
        this.lv = [];
        this.g = new T.Group;
        const geo = hole => { const p = [], id = [], h = n / 2, q = n / 4 - 3; for (let j = 0; j <= n; j++)
            for (let i = 0; i <= n; i++)
                p.push(i - h, 0, j - h); for (let j = 0; j < n; j++)
            for (let i = 0; i < n; i++) {
                const x = i - h, z = j - h;
                if (hole && x >= -q && x < q && z >= -q && z < q)
                    continue;
                const a = j * (n + 1) + i;
                id.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
            } const g = new T.BufferGeometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(id); return g; };
        const A = geo(0), B = geo(1);
        this.n = n;
        this.u = { ...U, uW: sea.uW, uH: sea.uH, uH2: sea.uH2, uSt: sea.uSt, uPl: { value: new T.Vector4(0, 0, 99, 0) }, uPd: { value: new T.Vector2(0, 1) }, uL: { value: Array.from({ length: 8 }, () => V(0, -999, 0)) }, uLC: { value: Array.from({ length: 8 }, () => C(0)) }, uAmp: { value: 1 }, uGust: { value: .5 }, uPulse: { value: new T.Vector4(0, 0, 0, 0) }, uMk: { value: new T.Vector4(0, 0, 0, 0) } };
        for (let i = 0; i < Lv; i++) {
            const s = s0 * 2 ** i, m = new T.ShaderMaterial({ uniforms: { ...this.u, uO: { value: new T.Vector4(0, 0, s, 0) }, uIn: { value: new T.Vector3(0, 0, 0) } }, vertexShader: WAVE + `uniform vec4 uO;uniform sampler2D uRip;uniform vec3 uRc;varying vec3 vP,vG;varying vec2 vB;varying float vC;void main(){vec2 k=abs(position.xz)/${(n / 2).toFixed(1)};float m=smoothstep(.72,.96,max(k.x,k.y));vec2 q=position.xz;vec2 od=mod(q,2.);q-=od*m*(step(q,vec2(0.))*0.+1.);vec2 p=uO.xy+q*uO.z;vB=p;float D=length(p-cameraPosition.xz);vec4 w=wave(p,D);float cv=D*D*2.6e-7;if(uO.z<1.7){vec2 ru=(p-uRc.xy)/uRc.z+.5;if(all(greaterThan(ru,vec2(.01)))&&all(lessThan(ru,vec2(.99))))w.y+=texture2D(uRip,ru).r*.8;}vP=vec3(p.x,w.y,p.y);vG=vec3(w.x,w.z,0.);vC=w.w;gl_Position=projectionMatrix*viewMatrix*vec4(p.x,w.y-cv*30.,p.y,1.);}`,
                fragmentShader: `uniform float uKS;uniform vec4 uTb,uTc;
#define RN ${low ? '224.' : '320.'}\n#define GD ${low ? '90.' : '260.'}\n` + SKY + `varying vec3 vP,vG;varying vec2 vB;varying float vC;varying float vTail;uniform sampler2D tW,uRip;uniform vec3 uIn,uRc;uniform vec4 uPl,uPulse,uMk;uniform vec2 uPd;uniform float uAmp,uGust;uniform vec3 uL[8],uLC[8];uniform vec4 uW[${N}];
void main(){vec2 bi=abs(vB-uIn.xy);if(max(bi.x,bi.y)<uIn.z)discard;vec3 v=vP-cameraPosition;float D=length(v);vec3 I=v/D;vec2 q=vP.xz;
 // rings and wakes that really travel: height field around the rider
 vec4 rp=vec4(0.);vec2 rs=vec2(0.);{vec2 ru=(q-uRc.xy)/uRc.z+.5;vec2 ed=min(ru,1.-ru);float re=smoothstep(0.,.08,min(ed.x,ed.y));if(re>0.){float e=1.2/RN;rp=texture2D(uRip,ru)*re;rs=vec2(texture2D(uRip,ru+vec2(e,0.)).r-texture2D(uRip,ru-vec2(e,0.)).r,texture2D(uRip,ru+vec2(0.,e)).r-texture2D(uRip,ru-vec2(0.,e)).r)*re/(2.*e*uRc.z);float sl0=length(rs);rs*=.30*sl0/(.30+sl0)/max(sl0,.001)*1.25;}}
 vec3 N=normalize(vec3(-vG.x-rs.x,1.,-vG.y-rs.y));
 float gm=uGust*smoothstep(.50,.72,fb(q*.018+vec2(0.,uTime*.10)));vec2 sx=normalize(uSun.xz);
 // patches: the wind roughens some water, the lee of a swell lies smooth and dark
 float p1=fb(q*vec2(.021,.030)+vec2(uTime*.02,uTime*.05)),p2=fb(q*vec2(.075,.10)+7.);float pt=smoothstep(.40,.60,p1*.72+p2*.28+gm*.08);
 float cs=smoothstep(.40,.60,fb(q*vec2(.0135,.0175)+vec2(uTime*.012,uTime*.03)+3.)*.8+p2*.2);cs=mix(.42,1.,cs);
 vec3 a=texture2D(tW,q*.043+vec2(.0,uTime*.022)).rgb,b=texture2D(tW,mat2(.8,.6,-.6,.8)*q*.117+vec2(uTime*.013,uTime*.05)).rgb,c1=texture2D(tW,mat2(.6,-.8,.8,.6)*q*.0133+vec2(uTime*.004,uTime*.008)).rgb;
 float rg=(.40+.75*pt)*(.72+.28*uAmp)*(1.+gm*.4);vec2 g=(a.xy*.60+b.xy*.55*(1.-smoothstep(80.,340.,D))+c1.xy*.55)*rg;if(D<150.)g+=texture2D(tW,mat2(.28,-.96,.96,.28)*q*.31-uTime*vec2(.05,.09)).xy*.50*rg*(1.-smoothstep(30.,150.,D));
 ${low ? '' : `if(D<46.)g+=texture2D(tW,mat2(.71,.71,-.71,.71)*q*.83+uTime*vec2(.10,-.13)).xy*.36*rg*(1.-smoothstep(12.,46.,D));`}vec2 sl=vG.xy+rs+g*.30;vec3 n=normalize(vec3(-sl.x,1.,-sl.y));if(dot(n,I)>-.02)n=normalize(n-I*(dot(n,I)+.02));
 float far=1.-exp(-D*.0035);float nv=max(dot(n,-I),0.);float F=.02+.98*pow(1.-nv,5.);F=min(F*mix(1.,.55,far),mix(.50,1.,smoothstep(8.,60.,D)));
 vec3 R=reflect(I,n);R.y=abs(R.y)+.015+far*.10;R=normalize(R);vec3 rf=skyc(R,3.5+far*1.5);{float rl=dot(rf,vec3(.3,.5,.2));vec3 tq=normalize(uSss+uDeep)*1.55;rf=mix(rf,rl*tq,.46*(1.-uMoon)*(1.-.75*pow(max(dot(normalize(I.xz),sx),0.),6.)));rf*=mix(.62,.80,far)*mix(.72,1.,cs);}
 float back=pow(max(dot(I,normalize(vec3(uSun.x,uSun.y*.3,uSun.z))),0.),2.);float cr=vC/(uAmp*6.4);
 // body: light that went into the water and came back. Deep navy in the hollows, clear teal where the wave is thin
 vec2 cq=vec2(q.x*.995-q.y*.0995,vP.y);float str=fb(vec2(cq.x*.42,cq.y*.10+q.y*.02))*.6+fb(vec2(cq.x*1.3,cq.y*.22))*.4;float mot=texture2D(tN,q*.060+a.xy*.03).g;
 float toC=clamp(dot(vG.xy,normalize(I.xz))*2.4+.30,0.,1.);float th=smoothstep(-.06,.92,cr+(str-.48)*.42)*toC;
 vec3 Li=uSky*.50+uSunC*.24*(.35+.65*clamp(dot(N,uSun)*2.2,0.,1.))*cs;vec3 body=uDeep*Li*(1.15+.9*smoothstep(-.2,.8,cr))+uDeep*.6*pt*Li;
 body+=uSss*Li*(th*th*(.80+1.55*back)+th*.30+.075+.15*smoothstep(-.4,.6,cr))*(.62+.76*mot)*(1.-.35*uMoon);
 vec3 col=mix(body,rf,clamp(F,0.,1.));
 // the sun on the water: every little slope is a mirror. Slopes too small to see widen the path instead (Cox and Munk)
 vec3 Hh=normalize(uSun-I+vec3(0.,1e-4,0.));float hy=max(Hh.y,.06),up=smoothstep(.0,.09,uSun.y);vec2 hd=sl+Hh.xz/hy;float s2=.0011+(.0035+.020*far)*rg*rg;float pd=exp(-dot(hd,hd)/(2.*s2))/(6.2832*s2);float Fh=.02+.98*pow(clamp(1.-dot(Hh,-I),0.,1.),5.);float sg=pd*Fh/(4.*max(nv,.16)*pow(hy,4.));col+=up*uKS*uSunC*min(sg*.50,1.9)*(1.-uMoon*.35)*cs*cs;
 if(D<GD){vec3 g1=texture2D(tW,q*.71+uTime*vec2(.06,.11)).rgb,g2=texture2D(tW,q*.97-uTime*vec2(.09,.05)).rgb;vec2 h3=sl+(g1.xy+g2.xy)*.26*rg+Hh.xz/hy;col+=up*uKS*uSunC*cs*min(exp(-dot(h3,h3)/.0016)*2.4,2.4)*(1.-smoothstep(30.,GD,D))*(.25+Fh*2.);}
 for(int i=0;i<8;i++){vec3 lv=uL[i]-vP;float ld=length(lv);if(ld>420.)continue;lv/=ld;vec3 hv=normalize(lv-I);col+=uLC[i]*(pow(max(dot(n,hv),0.),110.)*20.*(.05+F)+max(dot(n,lv),0.)*.05)/(1.+ld*ld*.010);}
 // foam. A crest breaks along part of its length: white water tumbles down its face and trails away behind it
 vec4 f1=texture2D(tN,q*.031+a.xy*.02),f2=texture2D(tN,q*vec2(.13,.11)+3.),f3=texture2D(tN,q*.41+f1.xy*.3);
 float w0=dot(q,uW[0].xy)+uW[0].w,tb=mod(1.5708-w0,6.28318),tf=6.28318-tb;vec2 wd=normalize(uW[0].xy);float br=smoothstep(.565,.65,fb((q-wd*9.5*uTime)*vec2(.013,.0045)+11.))*smoothstep(.62,1.0,uAmp);
 float ed=(f1.r-.5)*.9+(f2.g-.5)*.5;float wh=br*(smoothstep(.36,.04,tb+ed)*.46+smoothstep(1.6,.2,tb+ed*1.8)*.26+smoothstep(.85,.12,tf+ed)*.98);
 float m=smoothstep(.88,1.18,cr)*.25+gm*.08+smoothstep(1.25,1.6,uAmp)*.10+wh;m+=clamp(vTail/(uAmp*5.2)-.12,0.,1.)*(.09+.14*br)*smoothstep(.36,.60,fb(q*.021+3.));m+=pt*.06;
 // where the great wave falls and where it closes
 if(uTb.z>.01){float td=dot(q-uTb.xy,uTc.xy),tx=dot(q-uTb.xy,uTc.zw);float a0=smoothstep(-60.,-10.,td)*(1.-smoothstep(30.,85.,td));m+=uTb.z*a0*(1.05*exp(-tx*tx*.10)+.55*smoothstep(-1.,3.,tx)*exp(-max(tx,0.)*.10));m+=uTb.z*(1.-smoothstep(-14.,8.,td))*smoothstep(-160.,-90.,td)*smoothstep(-uTb.w*2.2,-uTb.w,tx)*exp(-max(tx,0.)*.05)*.95;}
 m+=smoothstep(850.,1000.,q.x)*(.10+.55*smoothstep(.50,.66,fb(vec2(q.x*.045+uTime*.10,q.y*.006))));
 vec2 lw=(a.xy*.35+b.xy*.12);vec3 l1=texture2D(tL,q*.047+lw*.16).rgb,l2=texture2D(tL,mat2(.77,.64,-.64,.77)*q*.171+lw*.2).rgb;float lace=.20+.60*l1.r+.40*l2.r+(f1.b-.5)*.18;float nr=1.-smoothstep(18.,75.,D);float fine=${low ? '0.' : 'nr>0.?(texture2D(tL,q*.71+lw*.3).g-.5)*nr*.6:0.'};lace+=fine*.30;float fo=smoothstep(1.06-m*.66,1.26-m*.42,lace)*smoothstep(.02,.2,m);fo=clamp(max(fo,smoothstep(.85,1.25,m)*(.75+.35*f3.g)),0.,1.);col+=uSss*Li*(.26+.3*back)*smoothstep(.12,.62,m)*(.35+.9*l1.b);
 float fw=0.,fr=clamp(max(rp.b,smoothstep(.10,.42,rp.r+length(rs)*.55-.10)*.55),0.,1.);if(fr>.01){float w4=${low ? 'l2.r*.45+texture2D(tL,q.yx*.62+.4).r*.55' : 'texture2D(tL,q*.33+f1.xy*.10).r*.55+texture2D(tL,q.yx*.83+.4).r*.45'};float co=smoothstep(.42,.95,fr);fw=smoothstep(1.10-co*.66,1.34-co*.50,.24+.92*w4+fine*.4+f3.g*.10)*.86*smoothstep(.10,.40,fr);fw=max(fw,co*co*(.30+.45*f2.g));col=mix(col,(uSss*.95+uFoam*.15)*Li*(.75+.5*f2.g),smoothstep(.34,.95,clamp(rp.b,0.,1.)+(l2.r-.5)*.45)*.52);}
 float fa=max(fo*(.68+.3*f2.r),fw);if(fa>.004){
  // bubbles piled up have bumps with a lit and a shaded side
  float r1=texture2D(tN,(q+sx*.55)*vec2(.13,.11)+3.).b-f2.b,r2=texture2D(tN,(q+sx*.16)*.41+f1.xy*.3).b-f3.b;float lit=clamp(dot(N,uSun)*1.5+.16-(r1*1.3+r2*1.1)+fine*.35,0.,1.35);
  vec3 fl=uFoam*(uSky*.36*(.7+.5*f2.g)+uSunC*(.045+.235*lit+.05*back));col=mix(col,fl,fa*(1.-.25*far));}
 // soft shadow of the rider: tells how high he is
 vec2 dp=vP.xz-uPl.xy;vec2 lp=vec2(dot(dp,uPd),dot(dp,vec2(-uPd.y,uPd.x)));float sr=1.+uPl.z*.045;float sh=exp(-dot(lp*vec2(.62,1.05)/sr,lp*vec2(.62,1.05)/sr))*uPl.w/(1.+uPl.z*.03);col*=1.-.72*sh;
 // ring of light that runs over the water, and the circle that marks a landing or a danger
 if(uPulse.w>.001){float r=length(vP.xz-uPulse.xy)-uPulse.z;col+=vec3(.12,.55,1.5)*uPulse.w*(exp(-r*r*.05)*.55+.10*exp(-max(-r,0.)*.05)*step(r,0.));}
 if(uMk.w!=0.){float r=length(vP.xz-uMk.xy);vec3 mc=uMk.w>0.?vec3(.12,.6,1.6):vec3(1.8,.55,.10);col+=mc*abs(uMk.w)*(exp(-pow(abs(r-uMk.z)*1.4,2.))+.12*step(r,uMk.z)*(.6+.4*sin(r*1.4-uTime*7.)));}
 gl_FragColor=vec4(fogc(col,vP),1.);}` });
            const o = new T.Mesh(i ? B : A, m);
            o.frustumCulled = false;
            this.g.add(o);
            this.lv.push({ o, s, m });
        }
    }
    update(c, amp) { this.u.uAmp.value = amp; let px = 0, pz = 0, ph = 0; this.lv.forEach((l, i) => { const s = l.s * 2, x = Math.round(c.x / s) * s, z = Math.round(c.z / s) * s; l.m.uniforms.uO.value.set(x, z, l.s, 0); l.m.uniforms.uIn.value.set(px, pz, ph); px = x; pz = z; ph = this.n / 2 * l.s - l.s * 1.2; }); }
}
class Wake {
    constructor(low) {
        const n = this.n = low ? 70 : 120;
        this.pt = [];
        const g = new T.BufferGeometry;
        this.a = new T.BufferAttribute(new Float32Array(n * 3 * 4), 4).setUsage(T.DynamicDrawUsage);
        this.b = new T.BufferAttribute(new Float32Array(n * 3 * 2), 2).setUsage(T.DynamicDrawUsage);
        g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 9), 3));
        g.setAttribute('a', this.a);
        g.setAttribute('b', this.b);
        const id = [];
        for (let i = 0; i < n - 1; i++)
            for (let j = 0; j < 2; j++) {
                const k = i * 3 + j;
                id.push(k, k + 3, k + 1, k + 1, k + 3, k + 4);
            }
        g.setIndex(id);
        this.u = { ...U, uW: sea.uW, uH: sea.uH, uH2: sea.uH2, uSt: sea.uSt, uGl: { value: C(0) } };
        this.o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: this.u, vertexShader: WAVE + `attribute vec4 a;attribute vec2 b;varying vec3 vP;varying vec4 vA;varying vec2 vB2;void main(){vA=a;vB2=b;float D=length(a.xy-cameraPosition.xz);vec4 w=wave(a.xy,D);vP=vec3(a.x,w.y+.10,a.y);vec4 p=viewMatrix*vec4(vP,1.);p.xyz*=1.-min(.02,.3/max(1.,-p.z));gl_Position=projectionMatrix*p;}`,
            fragmentShader: SKY + `varying vec3 vP;varying vec4 vA;varying vec2 vB2;uniform vec3 uGl;void main(){vec4 f=texture2D(tN,vP.xz*.075),f2=texture2D(tN,vP.xz*.29+.3),f3=texture2D(tN,vP.xz*.83+f.xy*.2);float e0=abs(vB2.x),age=vA.z,k=vA.w,e=e0+(f.g-.5)*.34+(f2.b-.5)*.22;float m=(exp(-pow((e-.70)*6.,2.))*.62*smoothstep(0.,.12,age)+exp(-e*e*18.)*.95*pow(1.-age,2.))*k*pow(1.-age,1.1);float fo=smoothstep(1.04-m*.62,1.24-m*.42,f.b*.42+f2.b*.40+f3.b*.34+f3.g*.10)*smoothstep(.0,.3,m);vec3 c=uFoam*(uSky*.38+uSunC*.17)*(.7+.6*f2.g);vec3 gl=uGl*exp(-e*e*22.)*k*pow(1.-age,2.5);fo*=.42*smoothstep(.05,.3,age);float al=clamp(fo*.55+dot(gl,vec3(.25)),0.,1.);gl_FragColor=vec4(fogc(c*fo/max(al,.01)*.55+gl/max(al,.05),vP),al*(1.-smoothstep(.72,1.,e0)));}` }));
        this.o.frustumCulled = false;
        this.o.renderOrder = 2;
        this.t = 0;
    }
    reset() { this.pt.length = 0; }
    update(dt, p, rx, rz, sp, k) {
        const P = this.pt;
        for (const q of P)
            q.t += dt;
        while (P.length && P[P.length - 1].t > 3.4)
            P.pop();
        const h = P[0];
        if (!h || Math.hypot(p.x - h.x, p.z - h.z) > 1.5) {
            P.unshift({ x: p.x, z: p.z, rx, rz, t: 0, k, sp });
            if (P.length > this.n)
                P.pop();
        }
        else if (h) {
            h.k = k;
        }
        const A = this.a.array, B = this.b.array;
        for (let i = 0; i < this.n; i++) {
            const q = P[Math.min(i, P.length - 1)];
            if (!q)
                break;
            const age = q.t / 3.4, w = .35 + Math.min(6, Math.pow(q.t, .8) * (1.7 + q.sp * .03)), dead = i >= P.length || Math.abs((P[i - 1] ? P[i - 1].x : q.x) - q.x) + Math.abs((P[i - 1] ? P[i - 1].z : q.z) - q.z) > 12;
            for (let j = 0; j < 3; j++) {
                const n = i * 3 + j, s = j - 1, o = n * 4;
                A[o] = (i ? q.x : p.x) + q.rx * w * s;
                A[o + 1] = (i ? q.z : p.z) + q.rz * w * s;
                A[o + 2] = age;
                A[o + 3] = dead ? 0 : q.k;
                B[n * 2] = s;
                B[n * 2 + 1] = i;
            }
        }
        this.a.needsUpdate = this.b.needsUpdate = true;
    }
}
class Ripples {
    constructor(R, low) {
        this.R = R;
        const n = this.n = low ? 224 : 320;
        this.size = low ? 84 : 112;
        const mk = () => new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false });
        this.a = mk();
        this.b = mk();
        this.c = [0, 0];
        this.acc = 0;
        this.Q = [];
        this.lp = null;
        this.u = { t: { value: null }, of: { value: new T.Vector2 }, b: { value: new T.Vector4 }, bk: { value: new T.Vector4 }, h: { value: Array.from({ length: 6 }, () => new T.Vector4) }, hf: { value: new Float32Array(6) }, rain: { value: 0 }, s: { value: 0 } };
        this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        this.sc = new T.Scene;
        const q = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
            fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 of;uniform vec4 b,bk,h[6];uniform float hf[6],rain,s;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 at(vec2 p){return p.x<0.||p.y<0.||p.x>1.||p.y>1.?vec4(0.):texture2D(t,p);}
void main(){vec2 p=u+of;float e=1./${n}.;vec4 c=at(p),l=at(p-vec2(e,0.)),r=at(p+vec2(e,0.)),d=at(p-vec2(0.,e)),f=at(p+vec2(0.,e));
 c.g+=.105*(l.r+r.r+d.r+f.r-4.*c.r);c.g*=.987;c.b=mix(c.b,(l.b+r.b+d.b+f.b)*.25,.07)*.988;
 if(bk.y>0.||bk.z>0.){vec2 ab=b.zw-b.xy,ap=u-b.xy;float k=clamp(dot(ap,ab)/max(dot(ab,ab),1e-9),0.,1.);float q=length(ap-ab*k)/bk.x;c.g+=bk.y*(-exp(-q*q)+.62*exp(-(q-1.9)*(q-1.9)*1.6));c.b=max(c.b,bk.z*exp(-q*q*.42));}
 for(int i=0;i<6;i++){if(h[i].z<=0.)continue;float q=length(u-h[i].xy)/h[i].z;if(q>4.)continue;c.g-=h[i].w*(exp(-q*q)-.42*exp(-(q-1.7)*(q-1.7)*2.));c.b=max(c.b,hf[i]*exp(-q*q*.5));}
 if(rain>.02){vec2 g=floor(u*${n}./5.);float k=h2(g+s);if(k>1.-rain*.004)c.g-=.10*exp(-dot(fract(u*${n}./5.)-.5,fract(u*${n}./5.)-.5)*14.);}
 c.g=clamp(c.g,-.25,.25);c.r=clamp(c.r+c.g,-1.1,1.1)*.997;vec2 w=min(u,1.-u);c*=mix(.86,1.,smoothstep(0.,.07,min(w.x,w.y)));if(any(isnan(c)))c=vec4(0.);gl_FragColor=vec4(c.rgb,1.);}` }));
        q.frustumCulled = false;
        this.sc.add(q);
    }
    hit(x, z, r, a, f = 0) { if (this.Q.length < 12)
        this.Q.push([x, z, r, a, f]); }
    step(dt, p, k, w, rain) {
        this.acc = Math.min(.05, this.acc + dt);
        while (this.acc >= 1 / 61) {
            this.acc -= 1 / 60;
            const S = this.size, n = this.n, u = this.u, tx = S / n, x = Math.round(p.x / tx) * tx, z = Math.round(p.z / tx) * tx;
            u.of.value.set((x - this.c[0]) / S, (z - this.c[1]) / S);
            this.c = [x, z];
            const L = this.lp || [p.x, p.z], far = Math.hypot(L[0] - p.x, L[1] - p.z) > 6, X = q => (q - x) / S + .5, Z = q => (q - z) / S + .5;
            u.b.value.set(X(far ? p.x : L[0]), Z(far ? p.z : L[1]), X(p.x), Z(p.z));
            u.bk.value.set(w / S, k * .05, k > .05 ? Math.min(1, .35 + k * .6) : 0, 0);
            this.lp = [p.x, p.z];
            for (let i = 0; i < 6; i++) {
                const q = this.Q.shift();
                if (q) {
                    u.h.value[i].set(X(q[0]), Z(q[1]), q[2] / S, q[3]);
                    u.hf.value[i] = q[4];
                }
                else
                    u.h.value[i].z = 0;
            }
            u.rain.value = rain;
            u.s.value = Math.random() * 90;
            u.t.value = this.a.texture;
            const R = this.R;
            R.setRenderTarget(this.b);
            R.render(this.sc, this.cam);
            R.setRenderTarget(null);
            [this.a, this.b] = [this.b, this.a];
        }
        U.uRip.value = this.a.texture;
        U.uRc.value.set(this.c[0], this.c[1], this.size);
    }
}
export { tickSea, seaAt, height, normal, Water, Wake, Ripples, sea, S, WAVE };
