// Dunes on the GPU: nested grids that follow the camera, long baked sun shadows, ripples, glitter and board tracks.
import * as THREE from '../vendor/three.js';
import {SIZE,HALF,SW,SEA,PLACES,world} from './world.js';
import {U,ATM} from './sky.js';
export function makeNoise(){const N=256,d=new Uint8Array(N*N*4);let s=77;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let c=0;c<4;c++){const f=new Float32Array(N*N);let amp=1,tot=0;for(let o=0;o<6;o++){const n=4<<o,g=new Float32Array(n*n).map(r);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/N*n,v=y/N*n,i=u|0,j=v|0;let a=u-i,b=v-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const G=(p,q)=>g[(q%n)*n+p%n];f[y*N+x]+=amp*((G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b)}tot+=amp;amp*=c==3?.95:.52}
    let lo=9,hi=-9;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<N*N;i++)d[i*4+c]=(f[i]-lo)/(hi-lo)*255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t}
const f=x=>{const s=(+x).toFixed(5);return s};
export const HGL=`uniform sampler2D uH;uniform float uHN;
float hAt(vec2 p){vec2 u=(p+${f(HALF)})/${f(SIZE)}*uHN-.5;float m=uHN-1.;u=abs(u);u=m-abs(u-m);u=clamp(u,0.,m-.001);ivec2 i=ivec2(u);vec2 a=u-vec2(i);
 float A=texelFetch(uH,i,0).r,B=texelFetch(uH,i+ivec2(1,0),0).r,C=texelFetch(uH,i+ivec2(0,1),0).r,D=texelFetch(uH,i+ivec2(1,1),0).r;return mix(mix(A,B,a.x),mix(C,D,a.x),a.y);}`;
const DYN=`uniform float uT;uniform vec4 uWv,uWd;
vec3 dyn(vec2 p,float m){vec3 o=vec3(0.);${SW.map(([x,z,L,A,c])=>{const k=2*Math.PI/L;return`{float a=(p.x*${f(x)}+p.y*${f(z)}-${f(c)}*uT)*${f(k)};o+=m*${f(A)}*vec3(sin(a),cos(a)*${f(k*x)},cos(a)*${f(k*z)});}`}).join('')}
 if(uWv.w>.01){vec2 a=p-uWd.xy;float l=a.x*uWd.w-a.y*uWd.z,q=dot(a,uWd.zw)-uWv.x-l*l/170.,s=q>0.?27.:62.;float h=uWv.w*exp(-q*q/(s*s)-l*l/9800.);vec2 lv=vec2(uWd.w,-uWd.z);vec2 g=-2.*q/(s*s)*(uWd.zw-lv*2.*l/170.)-2.*l/9800.*lv;o+=vec3(h,h*g);}return o;}`;
const TAU=2*Math.PI,SEAG=`uniform float uSea;varying vec2 vS;
vec4 sea(vec2 p){float k=${f(TAU/SEA.L)},a=(dot(p,vec2(${f(SEA.d[0])},${f(SEA.d[1])}))-(${f(SEA.c)})*uT)*k,l=dot(p,vec2(${f(-SEA.d[1])},${f(SEA.d[0])}))/${f(SEA.E)};float E=.8+.2*sin(l),w=sin(a)-.22*cos(2.*a);
 vec4 o=vec4(E*w,E*k*(cos(a)+.44*sin(2.*a))*vec2(${f(SEA.d[0])},${f(SEA.d[1])})+.2*cos(l)/${f(SEA.E)}*w*vec2(${f(-SEA.d[1])},${f(SEA.d[0])}),smoothstep(.55,1.22,w))*vec4(vec3(${f(SEA.A)}),1.);
 ${SEA.s.map(([x,z,L,A,c])=>`{float b=(p.x*${f(x)}+p.y*${f(z)}-${f(c)}*uT)*${f(TAU/L)};o.xyz+=${f(A)}*vec3(sin(b),cos(b)*${f(TAU/L*x)},cos(b)*${f(TAU/L*z)});}`).join('')}return o;}`;
export class Terrain{
  constructor(R,noiseTex,low){this.R=R;const N=world.N;this.hTex=new THREE.DataTexture(world.h,N,N,THREE.RedFormat,THREE.FloatType);this.hTex.needsUpdate=true;
    // slope xz, curvature, swell mask
    const st=SIZE/N,q=new Uint16Array(N*N*4),hf=THREE.DataUtils.toHalfFloat,h=world.h;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*N+Math.max(0,i-1),b=j*N+Math.min(N-1,i+1),c=Math.max(0,j-1)*N+i,d=Math.min(N-1,j+1)*N+i,k=j*N+i;q[k*4]=hf((h[b]-h[a])/(2*st));q[k*4+1]=hf((h[d]-h[c])/(2*st));q[k*4+2]=hf((h[k]*4-h[a]-h[b]-h[c]-h[d])/(st*st));q[k*4+3]=hf(world.mask[k])}
    this.nTex=new THREE.DataTexture(q,N,N,THREE.RGBAFormat,THREE.HalfFloatType);this.nTex.wrapS=this.nTex.wrapT=THREE.MirroredRepeatWrapping;this.nTex.magFilter=THREE.LinearFilter;this.nTex.minFilter=THREE.LinearMipmapLinearFilter;this.nTex.generateMipmaps=true;this.nTex.anisotropy=4;this.nTex.needsUpdate=true;
    // long shadows
    const S=low?512:1024;this.sRT=new THREE.WebGLRenderTarget(S,S,{format:THREE.RedFormat,type:THREE.UnsignedByteType,depthBuffer:false});this.sRT.texture.wrapS=this.sRT.texture.wrapT=THREE.MirroredRepeatWrapping;
    this.qCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.qGeo=new THREE.PlaneGeometry(2,2);
    this.sMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{uH:{value:this.hTex},uHN:{value:N},uK:U.uKey},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:HGL+`varying vec2 u;uniform vec3 uK;void main(){vec2 p=u*${f(SIZE)}-${f(HALF)};float h=hAt(p)+.25;vec2 d=normalize(uK.xz);float tn=uK.y/length(uK.xz);float s=1.,t=3.;for(int i=0;i<56;i++){float y=h+t*tn-hAt(p+d*t);s=min(s,.5+y/(t*.035+.35)*.5);if(s<=0.)break;t*=1.105;t+=.8;}gl_FragColor=vec4(smoothstep(0.,1.,clamp(s,0.,1.)));}`});
    this.sScene=new THREE.Scene();this.sScene.add(new THREE.Mesh(this.qGeo,this.sMat));this.lastKey=new THREE.Vector3();
    // tracks
    const TR=low?512:1024;this.D=170;this.tRT=new THREE.WebGLRenderTarget(TR,TR,{type:THREE.HalfFloatType,depthBuffer:false});this.tRT.texture.wrapS=this.tRT.texture.wrapT=THREE.RepeatWrapping;
    this.tCam=new THREE.OrthographicCamera(0,1,1,0,-1,1);this.fade=new THREE.Mesh(this.qGeo,new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,uniforms:{k:{value:new THREE.Vector3(1,1,1)}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform vec3 k;void main(){gl_FragColor=vec4(k,1.);}'}));this.fade.frustumCulled=false;this.fScene=new THREE.Scene();this.fScene.add(this.fade);
    this.pen=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{o:{value:new THREE.Vector2()},g:{value:0},uD:{value:this.D}},vertexShader:'uniform vec2 o;uniform float uD;varying float v;attribute float a;void main(){v=a;vec2 p=(position.xy/uD+o)*2.-1.;gl_Position=vec4(p,0.,1.);}',fragmentShader:'varying float v;uniform float g;void main(){float a=abs(v);float gr=(1.-smoothstep(.25,.62,a));float lip=(1.-smoothstep(.72,.98,a))*smoothstep(.5,.72,a);gl_FragColor=vec4(gr,lip,(1.-smoothstep(.0,.75,a))*g,1.);}'}));
    this.pen.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12),3));this.pen.geometry.setAttribute('a',new THREE.BufferAttribute(new Float32Array([-1,1,-1,1]),1));this.pen.geometry.setIndex([0,1,2,1,3,2]);this.pen.frustumCulled=false;this.pScene=new THREE.Scene();this.pScene.add(this.pen);this.last=null;
    // grids
    const G=low?64:96,c0=low?1:.7;this.cell=c0;this.G=G;this.group=new THREE.Group();const mk=hole=>{const p=[],id=[];for(let j=0;j<=G;j++)for(let i=0;i<=G;i++)p.push(i-G/2,0,j-G/2);const lo=G/4+2,hi=3*G/4-2;for(let j=0;j<G;j++)for(let i=0;i<G;i++){if(hole&&i>=lo&&i<hi&&j>=lo&&j<hi)continue;const a=j*(G+1)+i;(i+j)&1?id.push(a,a+G+1,a+1,a+1,a+G+1,a+G+2):id.push(a,a+G+1,a+G+2,a,a+G+2,a+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(id);return g};
    const full=mk(0),ring=mk(1);
    this.u=THREE.UniformsUtils.merge([THREE.UniformsLib.lights]);Object.assign(this.u,U,{uH:{value:this.hTex},uHN:{value:N},uNr:{value:this.nTex},uN:{value:noiseTex},uSh:{value:this.sRT.texture},uTr:{value:this.tRT.texture},uT:{value:0},uWv:{value:new THREE.Vector4()},uWd:{value:new THREE.Vector4(0,0,0,-1)},uC:{value:new THREE.Vector2()},uPl:{value:new THREE.Vector3()},uD:{value:this.D},uHalf:{value:G/2},uPulse:{value:new THREE.Vector4(0,0,-1,0)},uCity:{value:0},uPc:{value:new THREE.Color(1,.5,.13)},uPw:{value:3.2},uSea:{value:0}});
    this.mat=new THREE.ShaderMaterial({uniforms:this.u,lights:true,vertexShader:`
#include <common>
#include <shadowmap_pars_vertex>
${HGL}${DYN}${SEAG}
uniform sampler2D uNr;uniform vec2 uC;uniform float uHalf;varying vec3 vW;varying vec2 vG;varying float vF;
void main(){float cell=length(modelMatrix[0].xyz);vec2 w=(modelMatrix*vec4(position,1.)).xz;
 vec2 e=abs(w-uC)/(cell*uHalf);float k=smoothstep(.72,.93,max(e.x,e.y));vec2 g=position.xz;vec2 od=mod(abs(g),2.)*sign(g);vec2 gm=g-od*k;w=(modelMatrix*vec4(gm.x,0.,gm.y,1.)).xz;
 float dc=distance(w,uC);float fd=1.-smoothstep(260.,520.,dc);float msk=textureLod(uNr,(w+${f(HALF)})/${f(SIZE)},0.).w*fd;vec3 dy=dyn(w,msk);vG=dy.yz;float hy=hAt(w)+dy.x;vS=vec2(0.);
 if(uSea>0.){float ms=uSea*(1.-smoothstep(${f(SEA.r0)},${f(SEA.r1)},distance(w,vec2(${f(SEA.x)},${f(SEA.z)}))));if(ms>0.){vec4 s=sea(w);hy=mix(hy,${f(SEA.y)}+s.x,ms);vG=mix(vG,s.yz,ms);vS=vec2(ms,s.w);}}
 vW=vec3(w.x,hy,w.y);vF=dc;vec4 worldPosition=vec4(vW,1.);vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);
 #include <shadowmap_vertex>
 gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
     fragmentShader:`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
${ATM}
uniform sampler2D uNr,uN,uSh,uTr;uniform float uD,uCity;uniform vec3 uPl;uniform vec4 uPulse;uniform vec3 uPc;uniform float uPw;varying vec3 vW;varying vec2 vG,vS;varying float vF;
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 p=vW.xz;vec2 uvw=(p+${f(HALF)})/${f(SIZE)};vec4 nt=texture2D(uNr,uvw);nt.xyz*=1.-vS.x;vec2 sl=nt.xy+vG;float slope=length(sl);
 vec3 V=normalize(cameraPosition-vW);float dist=distance(cameraPosition,vW);
 vec4 n0=texture2D(uN,p*.0021),n1=texture2D(uN,p*.013),n2=texture2D(uN,p*.19);
 // wind ripples, two sizes, fading before they alias
 vec2 g=vec2(0.);float px=length(fwidth(p));
 {float ph=p.y*8.6+p.x*2.1+(n1.r-.5)*46.+(n2.g-.5)*3.2;float s=sin(ph),k=(1.-smoothstep(.05,.34,px))*(1.-smoothstep(.45,.8,slope))*(.35+.9*n1.b);g+=vec2(2.1,8.6)*cos(ph+.7*s)*.024*k;}
 {float ph=p.y*1.25-p.x*.5+(n1.g-.5)*30.;float k=(1.-smoothstep(.4,2.6,px))*(.3+.7*n0.g);g+=vec2(-.5,1.25)*cos(ph+.6*sin(ph))*.085*k;}
 g+=(n2.rb-.5)*.16*(1.-smoothstep(.1,1.2,px));
 // board tracks
 float tr=0.,gl=0.;{float m=1.-smoothstep(uD*.36,uD*.47,max(abs(p.x-uPl.x),abs(p.y-uPl.z)));if(m>0.){vec2 tu=p/uD;float e=.34/uD;vec4 c=texture2D(uTr,tu);vec4 a=texture2D(uTr,tu+vec2(e,0.)),b=texture2D(uTr,tu+vec2(0.,e));float hc=c.g*.5-c.r;g+=vec2((a.g*.5-a.r)-hc,(b.g*.5-b.r)-hc)*.95*m;tr=c.r*m;gl=c.b*m;g*=1.-.0*tr;}}
 vec3 Ns=normalize(vec3(-sl.x,1.,-sl.y)),N=normalize(vec3(-sl.x-g.x,1.,-sl.y-g.y));
 vec3 L=uKey;float sh=mix(texture2D(uSh,uvw).r,1.,vS.x);float ndS=dot(Ns,L);
 #if NUM_DIR_LIGHT_SHADOWS > 0
 sh*=getShadowMask();
 #endif
 float nl=dot(N,L);float df=clamp(nl*1.55+.09,0.,1.35)*smoothstep(-.10,.12,ndS);
 float crest=clamp(nt.z*3.2+vS.y*vS.x*.8,-1.,1.);
 vec3 al=mix(vec3(.78,.385,.150),vec3(.90,.53,.255),n0.r);al=mix(al,vec3(.64,.255,.095),smoothstep(.3,.7,slope)*.65);al*=.90+.2*n1.r;al*=1.+.10*(n2.a-.5)*(1.-smoothstep(.2,1.5,px))*2.;al*=1.+.13*max(crest,0.);al=mix(al,al*.72,tr*.55);
 vec3 al0=al;al=mix(al,dot(al,vec3(.3,.55,.15))*vec3(.60,1.0,1.42),(1.-uGold)*.60);
 float ao=.80+.2*N.y-.16*max(-crest,0.);
 vec3 amb=mix(uGndA*.9,uSkyA,.5+.5*N.y)*ao;{float la=dot(amb,vec3(.3,.55,.15));amb=mix(amb,la*vec3(1.16,.88,1.02),.62*uGold+.10);}amb+=uHor*.16*max(0.,dot(N,normalize(vec3(uSun.x,.25,uSun.z))));
 vec3 c=al*(uSunC*df*sh*.36+amb*.52);
 // light bleeding through crests that stand against the sun
 float vs=pow(max(dot(-V,uSun),0.),4.);c+=al*uGlow*uGold*vs*(.20+.6*max(crest,0.))*(.35+.65*sh)*.8;
 // soft sheen like water plus sparkling grains
 vec3 H=normalize(V+L);float nh=max(dot(N,H),0.);float fr=pow(1.-max(dot(N,V),0.),4.);
 c+=uSunC*sh*(pow(nh,42.)*.085+fr*.05*max(0.,dot(-V,L)));
 {float k=(1.-smoothstep(6.,60.,dist));if(k>0.){vec2 q=p*24.;vec2 i=floor(q);float r=h12(i);vec3 rn=normalize(vec3(h12(i+3.1)-.5,.55,h12(i+9.7)-.5));float s=pow(max(dot(reflect(-L,normalize(rn+N*.6)),V),0.),70.);float d2=length(fract(q)-.5);c+=uSunC*s*step(.72,r)*(1.-smoothstep(.1,.5,d2))*k*(.1+sh)*1.5;}}
 // sand streaming low over the surface
 {vec2 q=vec2(p.x*.035,p.y*.0075+uTime*.17);float s=texture2D(uN,q+n1.rg*.03).g*texture2D(uN,q*2.3+vec2(.3,uTime*.11)).b;float k=smoothstep(.27,.52,s)*smoothstep(5.,40.,dist)*(.35+.65*smoothstep(.0,.6,1.-abs(dot(Ns,V))));c=mix(c,(uSunC*.17*(.3+sh*.7)+uHor*.30),k*.30);}
 float ni=1.-uGold;float g4=gl*gl*gl;c=mix(c,vec3(.10,.55,.85),g4*.55*uGold);c+=vec3(.03,.38,1.)*gl*gl*1.9*ni+vec3(.4,.85,1.)*pow(gl,6.)*mix(.35,1.1,ni);
 if(uPulse.w>0.){float d=distance(p,uPulse.xy);float w=exp(-sq((d-uPulse.z)/uPw))+.35*exp(-sq((d-uPulse.z+uPw*2.8)/(uPw*2.5)))*step(d,uPulse.z);w*=uPulse.w;c=mix(c,uPc*2.4,min(w*.7,.7));}
 if(uCity>0.){float d=max(0.,vW.z+${f(-15-PLACES.gate[1])});c+=al0*vec3(1.,.74,.46)*uCity*.6*exp(-d/170.)*max(0.,.35+.65*dot(N,normalize(vec3(-p.x*.2,60.,${f(PLACES.gate[1]-65)}-p.y))));}
 gl_FragColor=vec4(hazed(c,vW,cameraPosition),1.);}`});
    this.lv=[];for(let l=0;l<(low?7:7);l++){const m=new THREE.Mesh(l?ring:full,this.mat);m.frustumCulled=false;m.receiveShadow=true;const s=c0*Math.pow(2,l);m.scale.set(s,1,s);m.renderOrder=l;this.group.add(m);this.lv.push(m)}}
  bakeShadows(force){if(!force&&this.lastKey.distanceToSquared(U.uKey.value)<.000012)return;this.lastKey.copy(U.uKey.value);const o=this.R.getRenderTarget();this.R.setRenderTarget(this.sRT);this.R.render(this.sScene,this.qCam);this.R.setRenderTarget(o)}
  // draw one stretch of track. half = half width, glow 0..1
  track(x,z,rx,rz,half,glow,draw,dt){const R=this.R,o=R.getRenderTarget(),ac=R.autoClear;R.autoClear=false;R.setRenderTarget(this.tRT);this.fade.material.uniforms.k.value.set(Math.exp(-dt/3.2),Math.exp(-dt/3.4),Math.exp(-dt/.9));R.render(this.fScene,this.qCam);
    const c=[x-rx*half,z-rz*half,x+rx*half,z+rz*half];if(draw&&this.last&&Math.hypot(x-this.last.x,z-this.last.z)<12){const l=this.last.c,a=this.pen.geometry.attributes.position,D=this.D;const bx=Math.floor(x/D)*D,bz=Math.floor(z/D)*D;const q=[l[0],l[1],l[2],l[3],...c];for(let i=0;i<4;i++)a.setXYZ(i,q[i*2]-bx,q[i*2+1]-bz,0);a.needsUpdate=true;const un=this.pen.material.uniforms;un.g.value=glow;const lx=x-bx,lz=z-bz,ox=[0],oz=[0];if(lx<8)ox.push(1);if(lx>D-8)ox.push(-1);if(lz<8)oz.push(1);if(lz>D-8)oz.push(-1);for(const i of ox)for(const j of oz){un.o.value.set(i,j);R.render(this.pScene,this.qCam)}}
    this.last=draw?{x,z,c}:null;R.setRenderTarget(o);R.autoClear=ac}
  update(cam,pl){const u=this.u;u.uT.value=world.t;u.uSea.value=SEA.k;const w=world.wave;u.uWv.value.set(w.s,0,0,w.amp);u.uWd.value.set(w.ox,w.oz,w.dx,w.dz);u.uPl.value.copy(pl);const cx=cam.x,cz=cam.z;u.uC.value.set(cx,cz);this.lv.forEach((m,l)=>{const s=this.cell*Math.pow(2,l)*2;m.position.set(Math.round(cx/s)*s,0,Math.round(cz/s)*s)})}
}
