// Sky, sun and light. Everything follows one number: the height of the sun in degrees.
import * as THREE from '../vendor/three.js';
import {SUN_AZ,mix,clamp} from './world.js';
const C=h=>new THREE.Color(h);
//      alt  zenith     horizon    glow      sunlight  int  skyAmb    gndAmb   ambI  stars
const K=[[26,0x2382c8,0xfbc692,0xffc078,0xffdcae,4.3,0x7fb0e4,0xcf8a4e,.80,0],
 [15,0x1a74b8,0xffa266,0xff9f56,0xffbe86,4.4,0x72a2de,0xcf7c40,.76,0],
 [8,0x165f9e,0xff9048,0xff9238,0xffa256,4.3,0x6590d2,0xca6a34,.74,0],
 [3,0x154a80,0xf87e4a,0xff7a34,0xff9250,3.3,0x6a80bd,0xb85f38,.88,.05],
 [-1,0x0e2f5e,0xd4744e,0xff6a34,0xff7c48,1.2,0x5066a8,0x7c4636,.85,.3],
 [-6,0x081c44,0x3d4a68,0xb85a34,0x5f7fc8,.75,0x3a5296,0x3a3448,.85,.8],
 [-14,0x061030,0x16305f,0x24406e,0x7fa4ee,1.15,0x3157a0,0x1c2a4c,.85,1]];
const cols=K.map(k=>k.map((v,i)=>[1,2,3,4,6,7].includes(i)?C(v):v));
export const U={uSun:{value:new THREE.Vector3(0,.3,-1)},uZen:{value:C(0)},uHor:{value:C(0)},uGlow:{value:C(0)},uSunC:{value:C(0)},uSkyA:{value:C(0)},uGndA:{value:C(0)},uStars:{value:0},uTime:{value:0},uFog:{value:.00031},uKey:{value:new THREE.Vector3(0,.3,-1)},uGold:{value:1}};
export const ATM=`
#define pow(a,b) pow(max(a,0.),b)
#define sq(a) ((a)*(a))
uniform vec3 uSun,uZen,uHor,uGlow,uSunC,uSkyA,uGndA,uKey;uniform float uStars,uTime,uFog,uGold;
vec3 atmos(vec3 d){float y=max(d.y,0.);float mu=max(dot(d,uSun),0.);float a=1.-exp(-y*3.4);float lh=dot(uHor,vec3(.3,.6,.1)),lz=dot(uZen,vec3(.3,.6,.1));vec3 mid=mix(vec3(lh*.80+lz*.40)*vec3(1.13,.97,.90),uZen,uStars);vec3 c=mix(mix(uHor,mid,a),mix(mid,uZen,a),a);
 float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz)),0.);float band=exp(-y*6.5);c*=mix(1.,mix(.62,1.18,az*az),band*.85);
 c+=uGlow*(pow(mu,5.)*.22+pow(mu,28.)*.34+pow(mu,220.)*.8)*(.35+.65*smoothstep(-.12,.05,uSun.y));return c;}
vec3 hazed(vec3 col,vec3 wp,vec3 cam){vec3 v=wp-cam;float d=length(v);vec3 r=v/d;float hh=exp(-max(wp.y-20.,0.)*.0055);float f=1.-exp(-pow(d*uFog,1.35)*mix(.45,1.,hh));vec3 a=atmos(normalize(vec3(r.x,max(r.y,.012),r.z)));return mix(col,a,clamp(f,0.,1.));}
`;
export const sky={alt:20,dir:U.uSun.value,key:U.uKey.value};
export function setSun(alt,ov){sky.alt=alt;let i=0;while(i<K.length-2&&alt<K[i+1][0])i++;const a=cols[i],b=cols[i+1],t=clamp((a[0]-alt)/(a[0]-b[0]));const l=(u,k)=>U[u].value.copy(a[k]).lerp(b[k],t);
  l('uZen',1);l('uHor',2);l('uGlow',3);l('uSunC',4);const I=mix(a[5],b[5],t);U.uSunC.value.multiplyScalar(I);l('uSkyA',6);l('uGndA',7);const m=mix(a[8],b[8],t);U.uSkyA.value.multiplyScalar(m);U.uGndA.value.multiplyScalar(m*.62);U.uStars.value=mix(a[9],b[9],t);
  const e=alt*Math.PI/180;U.uSun.value.set(SUN_AZ[0]*Math.cos(e),Math.sin(e),SUN_AZ[1]*Math.cos(e)).normalize();
  // after sunset the key light becomes the moon, high on the left
  const n=clamp((-alt-.5)/4);const s=Math.max(alt,2.6)*Math.PI/180;U.uKey.value.set(SUN_AZ[0]*Math.cos(s),Math.sin(s),SUN_AZ[1]*Math.cos(s));if(n>0)U.uKey.value.lerp(MOON,n).normalize();U.uGold.value=clamp((alt+2)/6);U.uKey.value.normalize()}
export const MOON=new THREE.Vector3(-.55,.62,-.45).normalize();
export function makeSky(noiseTex){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...U,uN:{value:noiseTex},uMoon:{value:MOON},uRing:{value:0}},
  vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:ATM+`varying vec3 vD;uniform sampler2D uN;uniform vec3 uMoon;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float stars(vec3 d,float s){vec3 q=d*s,i=floor(q),f=fract(q)-.5;float h=h31(i);vec3 o=(vec3(h31(i+7.),h31(i+13.),h31(i+23.))-.5)*.7;float r=length(f-o);return step(.965,h)*(1.-smoothstep(.0,.10,r))*(.5+.5*sin(uTime*2.+h*400.));}
void main(){vec3 d=normalize(vD);vec3 c=atmos(d);float mu=dot(d,uSun);
 // big low sun, flattened a little at the horizon
 vec3 e=d-uSun;e.y*=1.06;float r=length(e);float disc=(1.-smoothstep(.0455,.0475,r))*step(0.,mu);vec3 sc=mix(vec3(1.,.86,.55),vec3(1.,.42,.14),(1.-smoothstep(0.,16.,degrees(asin(uSun.y)))))*mix(1.,.8,smoothstep(.0,.045,r));c=mix(c,sc*6.5,disc*smoothstep(-.03,.01,d.y));
 // clouds: long streaks lit from below by the low sun
 if(d.y>.012){vec2 p=d.xz/(d.y+.10);vec2 w=vec2(uTime*.0022,uTime*.0012);float n1=texture2D(uN,p*vec2(.030,.085)+w).r;float n2=texture2D(uN,p*vec2(.085,.21)-w*1.6+n1*.12).g;float n3=texture2D(uN,p*vec2(.31,.66)+w*2.).b;
  float v=n1*.6+n2*.33+n3*.12;float cl=smoothstep(.50,.78,v)*smoothstep(.015,.16,d.y)*(1.-smoothstep(.55,.95,d.y));float edge=(1.-smoothstep(.5,.78,v));
  float near=pow(max(mu,0.),3.);vec3 lit=mix(uHor*1.05,uGlow*1.5,near)*(.55+.9*edge)+uZen*.25;vec3 shd=mix(uZen*1.15+uHor*.12,uHor*.75,.35);shd=mix(shd,dot(shd,vec3(.3,.55,.15))*vec3(1.10,.98,.94),.8*(1.-uStars));vec3 cc=mix(shd,lit,.35+.65*edge);c=mix(c,cc,cl*.62);}
 if(uStars>.01){float s=stars(d,150.)*1.6+stars(d,260.)*.9;float mw=(1.-smoothstep(.0,.30,abs(dot(d,normalize(vec3(.6,.35,.7))))))*texture2D(uN,d.xz*.7+d.y*.3).g;c+=(vec3(.8,.9,1.)*s*1.4+vec3(.16,.22,.42)*mw*.5)*uStars*smoothstep(.02,.25,d.y);
  float m=dot(d,uMoon);float md=smoothstep(.99935,.99950,m);float tx=.8+.4*(texture2D(uN,d.xy*4.).r-.5);c=mix(c,vec3(1.5,1.6,1.8)*tx,md*uStars);c+=vec3(.22,.32,.55)*(pow(max(m,0.),350.)*.7+pow(max(m,0.),22.)*.16)*uStars;}
 gl_FragColor=vec4(c,1.);}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);s.frustumCulled=false;s.renderOrder=-10;return s}
// give any built-in material the same haze as the sand
export function haze(m){if(m.userData.hz)return m;m.userData.hz=1;const old=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{old&&old.call(m,s,r);Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vHz;void main() {').replace('#include <project_vertex>','#include <project_vertex>\nvHz=(transpose(mat3(viewMatrix))*mvPosition.xyz);');
  s.fragmentShader=s.fragmentShader.replace('void main() {',ATM+'varying vec3 vHz;void main() {').replace('#include <tonemapping_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,hazed(gl_FragColor.rgb,vHz+cameraPosition,cameraPosition),gl_FragColor.a>.0?1.:0.);')};
  const key=(m.customProgramCacheKey&&m.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey)?m.customProgramCacheKey():(old?old.toString():'');m.customProgramCacheKey=()=>'hz'+key;return m}
