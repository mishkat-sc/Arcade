// Things to ride besides sand: power cables, pipelines, fallen ruins and broken stone arches.
import * as THREE from '../vendor/three.js';
import {U,haze} from './sky.js';
import {SEA,DECKS,BLOCKS,PLACES,DISC,route,routeDir,nearestRoute,baseH,mix,clamp,noise} from './world.js';
import {std,glow,rockMat,merge,M4,cyl,box} from './props.js';
const ARW=1,V3=THREE.Vector3,PI=Math.PI,STEP=.5,_a=new V3,_b=new V3;
// a point beside the route: i = route index (4 m apart), o = metres to the right
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const at=(i,o)=>{const d=routeDir(i),[x,z]=route[i];return[x-d[1]*o,z+d[0]*o]};
// ---- where everything stands
const PIPES=[{a:60,b:84,o:11},{a:184,b:206,o:-11}];
const CABLES=[{a:106,b:134,o:12,h:6},{a:236,b:270,o:11,h:6.5},{a:560,b:577,o:-9,h:6},{a:597,b:611,o:9,h:6},{a:618,b:637,o:-9,h:6}];
// ruins and arches on the route: i = foot of the ramp, len, w, H = height of the edge above the sand under it
const STONES=[{i:88,o:0,len:27,w:13,H:6.5},{i:207,o:2,len:42,w:13,H:12.5,arch:1},{i:283,o:-3,len:28,w:13,H:6.5},{i:633,o:0,len:42,w:13,H:12.5,arch:1}];
// in the sea of waves: s along the travel of the waves, l across
const SEACAB=[{l:-115,s0:-330,s1:330},{l:110,s0:-300,s1:360}],SEASTONE=[{s:-60,l:0,f:1},{s:150,l:-215,f:1},{s:-190,l:235,f:1},{s:-250,l:-20,f:-1}];
const sea=(s,l)=>[SEA.x+SEA.d[0]*s-SEA.d[1]*l,SEA.z+SEA.d[1]*s+SEA.d[0]*l];

// a rail is a line of points .5 m apart
export const RAILS=[];
function rail(pts,k,o={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>new V3(...p)),false,'centripetal'),L=c.getLength();c.arcLengthDivisions=Math.ceil(L*3);c.updateArcLengths();const n=Math.max(2,Math.round(L/STEP)),P=c.getSpacedPoints(n);const r={P,n,L,st:L/n,k,sea:!!o.sea,c,bx:[1e9,-1e9,1e9,-1e9],id:RAILS.length};for(const p of P){r.bx[0]=Math.min(r.bx[0],p.x-6);r.bx[1]=Math.max(r.bx[1],p.x+6);r.bx[2]=Math.min(r.bx[2],p.z-6);r.bx[3]=Math.max(r.bx[3],p.z+6)}RAILS.push(r);return r}
export function railAt(r,s,p,t){const u=clamp(s/r.st,0,r.n-.001),i=u|0;p.lerpVectors(r.P[i],r.P[i+1],u-i);t.subVectors(r.P[i+1],r.P[i]).normalize();
  // smooth tangent between neighbours
  const j=u-i<.5?Math.max(0,i-1):Math.min(r.n-1,i+1);_a.subVectors(r.P[j+1],r.P[j]).normalize();t.lerp(_a,Math.abs(u-i-.5)).normalize()}
// closest rail to a point. ground: only a low end that the board is already facing
export function findRail(p,v,ground,skip){let best=null,bd=1e9;const sp=Math.hypot(v.x,v.z)||1;for(const r of RAILS){if(r===skip||r.sea!==SEA.k>0)continue;const b=r.bx;if(p.x<b[0]||p.x>b[1]||p.z<b[2]||p.z>b[3])continue;for(let i=0;i<r.n;i++){const q=r.P[i],dx=q.x-p.x,dz=q.z-p.z,h=dx*dx+dz*dz;if(h>10.5)continue;const dy=p.y-q.y;if(ground?h>4||dy>1.2||dy<-1.7:h>10.2||dy>1.5||dy<-1.5)continue;const e=r.P[i+1],tx=e.x-q.x,tz=e.z-q.z,c=(tx*v.x+tz*v.z)/(Math.hypot(tx,tz)*sp);if(Math.abs(c)<(ground?.8:.5))continue;
    // no point in catching the last metres before the end
    const left=(c>0?r.n-i:i)*r.st;if(left<9)continue;const d=h+dy*dy;if(d<bd){bd=d;best={r,s:i*r.st,dir:c>0?1:-1}}}}return best}

// in the air above a rail, the board drifts gently toward it
export function pullRail(P,dt){const p=P.p,v=P.v,sp=Math.hypot(v.x,v.z);if(sp<8||v.y>6)return;let bd=90,bx=0,bz=0;for(const r of RAILS){if(r===P.last||r.sea!==SEA.k>0)continue;const b=r.bx;if(p.x<b[0]-6||p.x>b[1]+6||p.z<b[2]-6||p.z>b[3]+6)continue;for(let i=0;i<r.n;i+=3){const q=r.P[i],dx=q.x-p.x,dz=q.z-p.z,h=dx*dx+dz*dz;if(h>=bd||p.y<q.y-1||p.y>q.y+22)continue;const e=r.P[Math.min(r.n,i+3)],tx=e.x-q.x,tz=e.z-q.z,L=Math.hypot(tx,tz)||1;if(Math.abs(tx*v.x+tz*v.z)<.8*L*sp)continue;const u=(dx*tx+dz*tz)/L;bd=h;bx=dx-tx/L*u;bz=dz-tz/L*u}}
  if(bd<90){const L=Math.hypot(bx,bz)||1,vl=(v.x*bx+v.z*bz)/L,want=Math.min(9,L*2.6),k=Math.min(1,dt*4.5);v.x+=bx/L*(want-vl)*k;v.z+=bz/L*(want-vl)*k}}
function pipeMat(){const m=std({color:0xf1ece1,roughness:.38,metalness:.15,vertexColors:true});return m}
function cableMat(){const m=new THREE.MeshBasicMaterial({color:0xffffff});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('void main() {','varying vec2 vR;void main() {vR=uv;');s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec2 vR;void main() {').replace('#include <color_fragment>','{float u=vR.x-uTime*26.;float a=pow(.5+.5*cos(u*6.2832/34.),14.),b=pow(.5+.5*cos((u-17.)*6.2832/34.),14.);diffuseColor.rgb=vec3(.05,.20,.36)+vec3(.12,1.1,2.4)*a+vec3(2.3,.75,.10)*b;}')};return haze(m)}
// tube whose u runs in metres
function tube(c,L,r,seg,n){const g=new THREE.TubeGeometry(c,seg,r,n),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*L);return g}
const col=h=>new THREE.Color(h);

// weathered sandstone; with joints it reads as old masonry
function stoneMat(j){const m=std({color:0xffffff,roughness:.93,vertexColors:true}),h=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{h(s,r);s.vertexShader=s.vertexShader.replace('void main() {','varying vec3 vRw,vRn;void main() {').replace('#include <project_vertex>','vRw=(modelMatrix*vec4(transformed,1.)).xyz;vRn=mat3(modelMatrix)*objectNormal;\n#include <project_vertex>');s.fragmentShader=s.fragmentShader.replace('void main() {','varying vec3 vRw,vRn;float rh(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}void main() {').replace('#include <color_fragment>',`#include <color_fragment>
{vec2 q=abs(vRn.y)>.6?vRw.xz:vec2(dot(vRw.xz,normalize(vec2(-vRn.z,vRn.x)+1e-4)),vRw.y);float a=rn(q*.35),b=rn(q*1.9),c=rn(q*7.);diffuseColor.rgb*=.60+.30*a+.22*b+.14*c;diffuseColor.rgb*=1.-.45*smoothstep(.70,.80,rn(q*3.1+7.))*smoothstep(.45,.7,a);${j?`float cy=q.y/1.25,row=floor(cy);vec2 e=vec2(fract(q.x/2.5+mod(row,2.)*.5+.13*rh(vec2(row,2.))),fract(cy));float id=rh(vec2(floor(q.x/2.5+mod(row,2.)*.5+.13*rh(vec2(row,2.))),row));float jn=min(smoothstep(0.,.03,e.x)*smoothstep(1.,.97,e.x),smoothstep(0.,.06,e.y)*smoothstep(1.,.94,e.y));if(abs(vRn.y)<.6)diffuseColor.rgb*=mix(.42,.80+.36*id,jn);`:''}}`)};m.customProgramCacheKey=()=>'stone'+j+k;return m}
export function buildRails(par,low){const g=new THREE.Group(),gs=new THREE.Group();par.add(g,gs);gs.visible=false;const steel=std({color:0xffffff,roughness:.5,metalness:.25,vertexColors:true}),cm=cableMat(),orbs=[];
  const put=(grp,geo,mat,sh=1)=>{const o=new THREE.Mesh(geo,mat);if(sh)o.castShadow=o.receiveShadow=true;grp.add(o);return o};
  const S=col(0xb9b4aa),W=col(0xf6f3ea),B=col(0x0098df),O=col(0xf7682a),D=col(0x4a4038),C=col(0xc79a6a);
  // ---- pipelines on saddles, coming out of the sand and going back into it
  const R0=.62;
  for(const q of PIPES){const pts=[],L=[];const add=(i,o,h)=>{const[x,z]=at(i,o);pts.push([x,baseH(x,z)+h,z])};add(q.a-1,q.o,-1.6);add(q.a+1,q.o,.75);add(q.a+3,q.o,2.0);const inner=[];for(let i=q.a+5;i<=q.b-5;i+=2.5){inner.push(Math.round(i))}
    // heights follow the dunes loosely so the pipe rolls gently and never dips under the sand
    const ys=inner.map(i=>{let m=-1e9;for(let k=-3;k<=3;k++){const[x,z]=at(Math.max(0,i+k),q.o);m=Math.max(m,baseH(x,z)-Math.abs(k)*.45)}return m+2.9});inner.forEach((i,k)=>{const[x,z]=at(i,q.o);pts.push([x,(ys[Math.max(0,k-1)]+2*ys[k]+ys[Math.min(ys.length-1,k+1)])/4,z])});
    // the end lifts up like a ramp: a nice throw into the air
    {const[x,z]=at(q.b-2,q.o),l=pts[pts.length-1];pts.push([x,Math.max(l[1]+1.3,baseH(x,z)+3.6),z])}
    const r=rail(pts,'pipe');r.P.forEach(p=>p.y+=R0);const G=new THREE.TubeGeometry(r.c,Math.ceil(r.L/1.2),R0,14),n=G.attributes.position.count,K=new Float32Array(n*3);for(let i=0;i<n;i++){const m=Math.floor(i/15)*1.2,k=m%24,c=k<1.3?B:k<2.5?O:W;K.set([c.r,c.g,c.b],i*3)}G.setAttribute('color',new THREE.BufferAttribute(K,3));put(g,G,pipeMat());
    const a=new V3,t=new V3;for(let s=5;s<r.L-1;s+=9){railAt(r,s,a,t);const ry=Math.atan2(t.x,t.z),gy=baseH(a.x,a.z),h=a.y-R0-gy;L.push([cyl(R0*1.28,R0*1.28,.34,20),new THREE.Matrix4().compose(_a.set(a.x,a.y-R0,a.z),new THREE.Quaternion().setFromUnitVectors(_b.set(0,1,0),t),new V3(1,1,1)),S]);if(h>.9){L.push([box(2.1,.5,1),M4(a.x,a.y-R0*2-.12,a.z,0,ry),C],[box(.9,h+3,.7),M4(a.x,gy+(h-3)/2-R0,a.z,0,ry),C])}}
    // an open mouth at the raised end, lit in brand orange
    railAt(r,r.L,a,t);const Q=new THREE.Quaternion().setFromUnitVectors(_b.set(0,0,1),t);a.y-=R0;L.push([new THREE.TorusGeometry(R0,.14,10,24),new THREE.Matrix4().compose(a,Q,new V3(1,1,1)),S]);const m=put(g,new THREE.CircleGeometry(R0*.95,24),glow(0xf7682a,2.6),0);m.position.copy(a).addScaledVector(t,.03);m.quaternion.copy(Q);
    put(g,merge(L),steel);lead(q.a-1,q.o,r)}
  // ---- power lines: the glowing cable on top is the one to ride
  function line(tops,k,grp,r0){ // tops: [x,y,z,poleBase or null]
    const pts=[],sag=[];for(let i=0;i<tops.length;i++){const a=tops[i];pts.push(a.slice(0,3));const b=tops[i+1];if(b){const L=Math.hypot(b[0]-a[0],b[2]-a[2]),d=L*.045;for(const u of[.25,.5,.75])pts.push([mix(a[0],b[0],u),mix(a[1],b[1],u)-d*4*u*(1-u),mix(a[2],b[2],u)])}}
    const r=rail(pts,'cable',{sea:k});put(grp,tube(r.c,r.L,.15,Math.ceil(r.L/1.6),7),cm,0).frustumCulled=false;const L=[],lamps=[],side=[[],[]],a=new V3,t=new V3;
    tops.forEach((q,i)=>{const p=tops[Math.max(0,i-1)],n=tops[Math.min(tops.length-1,i+1)],ry=Math.atan2(n[0]-p[0],n[2]-p[2]),c=Math.cos(ry),s=Math.sin(ry);if(q[3]===null){L.push([box(1.5,2.4,1.5),M4(q[0],q[1]-.95,q[2],0,ry),C]);for(const e of[0,1])side[e].push([q[0]+c*(e?.5:-.5),q[1]-.3,q[2]-s*(e?.5:-.5)]);return}
      const h=q[1]-q[3];L.push([cyl(.16,.34+h*.008,h+3,10),M4(q[0],q[3]+(h-3)/2-.55,q[2]),S],[box(4.6,.2,.26),M4(q[0],q[1]-1.5,q[2],0,ry),S],[cyl(.17,.17,.16,12),M4(q[0],q[1]-.24,q[2]),W],[cyl(.24,.24,.10,12),M4(q[0],q[1]-.4,q[2]),W],[cyl(.17,.17,.16,12),M4(q[0],q[1]-.54,q[2]),W]);for(const e of[-1,1]){L.push([cyl(.13,.13,.5,10),M4(q[0]+c*2.1*e,q[1]-1.15,q[2]-s*2.1*e),W]);side[e<0?0:1].push([q[0]+c*2.1*e,q[1]-.9,q[2]-s*2.1*e])}lamps.push([new THREE.SphereGeometry(.2,10,8),M4(q[0]+c*2.35*0,q[1]-1.85,q[2])]);BLOCKS.push({x:q[0],z:q[2],r:.8,top:q[1]-1,sea:k})});
    // two thin dark wires below, only to look at
    for(const w of side){const P=[];w.forEach((a,i)=>{P.push(new V3(...a));const b=w[i+1];if(b){const d=Math.hypot(b[0]-a[0],b[2]-a[2])*.055;for(const u of[.25,.5,.75])P.push(new V3(mix(a[0],b[0],u),mix(a[1],b[1],u)-d*4*u*(1-u),mix(a[2],b[2],u)))}});L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P,false,'centripetal'),P.length*4,.05,5),null,D])}
    put(grp,merge(L),steel).frustumCulled=false;put(grp,merge(lamps),glow(0xffa040,2.2),0);return r}
  for(const q of CABLES){const T=[];const n=Math.max(2,Math.round((q.b-q.a)*4/29));for(let i=0;i<=n;i++){const[x,z]=at(Math.round(mix(q.a,q.b,i/n)),q.o),y=baseH(x,z);T.push(i?[x,y+q.h*(i==1?.8:1),z,y]:[x,y+.75,z,null])}
    // lift poles that a dune between them would swallow
    for(let i=0;i<n;i++)for(let u=.15;u<1;u+=.1){const x=mix(T[i][0],T[i+1][0],u),z=mix(T[i][2],T[i+1][2],u),y=mix(T[i][1],T[i+1][1],u)-Math.hypot(T[i+1][0]-T[i][0],T[i+1][2]-T[i][2])*.18*u*(1-u),need=baseH(x,z)+(i||u>.5?2.6:.9)-y;if(need>0){if(i)T[i][1]+=need;T[i+1][1]+=need}}
    lead(q.a,q.o,line(T,false,g))}
  // from the wind turbines to the route: electricity needs a way home
  {const e=at(80,-26),s=[DISC.wind[0]+22,DISC.wind[1]-6],T=[],n=6;for(let i=0;i<=n;i++){const x=mix(s[0],e[0],i/n),z=mix(s[1],e[1],i/n)+Math.sin(i/n*PI)*14,y=baseH(x,z);T.push(i==0||i==n?[x,y+.75,z,null]:[x,y+8,z,y])}for(let i=0;i<n;i++)for(let u=.1;u<1;u+=.1){const x=mix(T[i][0],T[i+1][0],u),z=mix(T[i][2],T[i+1][2],u),y=mix(T[i][1],T[i+1][1],u)-Math.hypot(T[i+1][0]-T[i][0],T[i+1][2]-T[i][2])*.18*u*(1-u),need=baseH(x,z)+(i==0&&u<.5||i==n-1&&u>.5?.8:2.6)-y;if(need>0){if(i>0)T[i][1]+=need;if(i+1<n)T[i+1][1]+=need}}line(T,false,g)}
  for(const q of SEACAB){const T=[],n=9;for(let i=0;i<=n;i++){const[x,z]=sea(mix(q.s0,q.s1,i/n),q.l);T.push([x,SEA.y+13.5,z,SEA.y-24])}line(T,true,gs)}
  // small suns that lead to the low end, then along the line
  function lead(i,o,r){for(let k=3;k<8;k+=1.5){const[x,z]=at(Math.max(0,Math.round(i-k)),o);orbs.push([x,baseH(x,z)+1.5,z])}const a=new V3,t=new V3;for(let s=12;s<r.L-4;s+=7){railAt(r,s,a,t);orbs.push([a.x,a.y+2,a.z])}railAt(r,r.L,a,t);t.y=Math.max(t.y,.1);const v=26,vy=t.y*v+5;for(let k=1;k<4;k++){const q=k*.32,x=a.x+t.x*v*q,z=a.z+t.z*v*q;orbs.push([x,Math.max(a.y+1.6+vy*q-9.5*q*q,baseH(x,z)+1.6),z])}}
  // ---- stone ramps
  const lit=(m,q)=>{const h=m.onBeforeCompile,k=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{h(s,r);s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(uGndA*.85+uSunC*vec3(.075,.055,.042))*'+q.toFixed(2)+';')};m.customProgramCacheKey=()=>'lit'+q+k;return m}; // light thrown back by the bright sand
  const rock=lit(rockMat(),.45),pave=lit(stoneMat(0),.7),wall=lit(stoneMat(1),.7),lipM=glow(0x0098df,3),arM=glow(0xf7682a,2.4);
  function stone(d,grp){DECKS.push(d);const{len,w}=d,nu=9,nv=64,P=[],I=[],row=nu+1;const wx=(u,v)=>[d.x+d.rx*u+d.fx*v,d.z+d.rz*u+d.fz*v];
    // ruins are solid down to the sand; an arch is hollow under its broken end
    const th=d.th=v=>{const y=d.y(v),[x,z]=wx(0,v),deep=Math.max(2,y-(d.sea?SEA.y-26:baseH(x,z)-3));if(d.k=='ruin')return deep;const q=d.back?1-v/len:v/len,c=d.sea?.74:.58,u=(q-c)/(d.sea?.17:.24);return Math.max(2.4,mix(deep,2.6,Math.sqrt(Math.max(0,1-u*u))))};
    for(const bot of[0,1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const v0=j/nv*len,u0=(i/nu-.5)*w,ed=i==0||i==nu,e=(j==0||j==nv);const k=noise(v0*.22+d.sd,i*3.1+bot*7+d.sd);let u=u0+(ed?Math.sign(u0)*(d.k=='arch'?.3+.9*Math.abs(k)+(bot?-.9:0):.15+(bot?.35:0)):0),v=v0+(e?(j?1:-1)*(.15+.8*Math.abs(noise(i*.7+d.sd,j+bot*3))*(bot?.4:1)):0);const y=d.y(clamp(v0,0,len))-(bot?th(v0)*(d.k=='arch'?1+.16*k:1):.10);const[x,z]=wx(u,v);P.push(x,y,z)}
    const n1=(nv+1)*row;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*row+i;I.push(a,a+1,a+row,a+1,a+row+1,a+row);const b=n1+a;I.push(b,b+row,b+1,b+1,b+row,b+row+1)}const arch=d.k=='arch',NK=arch?7:1;
    const strip=(T,ox,oz)=>{const b0=P.length/3;T.forEach((t,ti)=>{const ef=Math.min(1,Math.min(ti,T.length-1-ti)*.6);for(let k=0;k<=NK;k++){const q=k/NK,a=t*3,b=(t+n1)*3,y=mix(P[a+1],P[b+1],q),g=k&&k<NK?(1.5*noise(y*.55+d.sd,P[a]*.12+P[a+2]*.12)+1.1*noise(y*.2+4,(P[a]+P[a+2])*.25)+.5)*Math.min(1,(P[a+1]-P[b+1])*.25)*ef:0;P.push(mix(P[a],P[b],q)+ox*g,y,mix(P[a+2],P[b+2],q)+oz*g)}});for(let j=0;j<T.length-1;j++)for(let k=0;k<NK;k++){const a=b0+j*(NK+1)+k,b=a+NK+1;I.push(a,a+1,b,b,a+1,b+1)}};
    const J=Array.from({length:nv+1},(_,j)=>j*row),Iu=Array.from({length:nu+1},(_,i)=>i);strip(J.slice().reverse(),-d.rx,-d.rz);strip(J.map(j=>j+nu),d.rx,d.rz);strip(Iu,-d.fx,-d.fz);strip(Iu.map(i=>nv*row+i).reverse(),d.fx,d.fz);
    let G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setIndex(I);if(!arch)G=G.toNonIndexed();{const c=col(0xc4b096),K=new Float32Array(G.attributes.position.count*3);for(let i=0;i<K.length;i+=3)K.set([c.r,c.g,c.b],i);G.setAttribute('color',new THREE.BufferAttribute(K,3))}G.computeVertexNormals();
    put(grp,G,d.k=='arch'?rock:wall);
    // paving stones, some missing
    const L=[],sl=2.5,cols=4,cw=(w-1)/cols;const E=new THREE.Euler(0,0,0,'YXZ'),Q=new THREE.Quaternion,ry=Math.atan2(d.fx,d.fz);const tint=[col(0xcbb89c),col(0xbda98c),col(0xd6c4a8),col(0xb39e82)];for(let v=.6;v<len-1;v+=sl)for(let c=0;c<cols;c++){if(noise(v*1.7+d.sd,c*2.3)>(d.k=='arch'?-.05:.42))continue;const vv=v+sl/2,m=d.m(vv),[x,z]=wx((c-(cols-1)/2)*cw,vv);Q.setFromEuler(E.set(-Math.atan(m),ry,0));L.push([box(cw-.14,.24,sl*Math.hypot(1,m)-.12),new THREE.Matrix4().compose(_a.set(x,d.y(vv)-.07,z),Q,new V3(1,1,1)),tint[(c*7+v*3|0)%4]])}put(grp,merge(L),pave);
    // light: arrows up the slope, a bar at the edge
    if(!d.back){const A=[];for(let k=0;k<3;k++){const v=len*(.42+k*.17),m=d.m(v);for(const s of[-1,1]){const[x,z]=wx(s*1.05,v);Q.setFromEuler(E.set(-Math.atan(m),ry,0)).multiply(new THREE.Quaternion().setFromAxisAngle(_b.set(0,1,0),s*.75*ARW));A.push([box(.42,.1,3.1),new THREE.Matrix4().compose(_a.set(x,d.y(v)+.1,z),Q,new V3(1,1,1))])}}put(grp,merge(A),arM,0);const[x,z]=wx(0,len-.1),b=put(grp,box(w-.6,.22,.22),lipM,0);b.position.set(x,d.y(len)-.05,z);b.rotation.y=ry}
    // columns beside the foot
    const CL=[];if(d.k=='ruin')for(const s of[-1,1])for(let k=0;k<(d.back?1:3);k++){const v=d.back?len*.75:len*(.12+k*.36),[x,z]=wx(s*(w/2+2.6),v),y=d.g(x,z),h=(d.sea?26:0)+[9,5.2,11.5][(k+(s>0?1:0)+(d.sd|0))%3]*(d.back?.7:1);column(CL,x,y-1.5,z,h+1.5,d.sd+k*3+s);BLOCKS.push({x,z,r:1.35,top:y+h,sea:!!d.sea})}if(CL.length)put(grp,merge(CL),pave);return d}
  function column(L,x,y,z,h,sd){const c=[col(0xcfbda2),col(0xbba78a)],n=Math.max(2,Math.round(h/2.1)),hh=h/n;L.push([box(2.6,.8,2.6),M4(x,y+1.5,z),c[1]]);for(let i=0;i<n;i++){const top=i==n-1,g=new THREE.CylinderGeometry(.92,.96,hh-.05,20,1),p=g.attributes.position;for(let k=0;k<p.count;k++){const a=Math.atan2(p.getZ(k),p.getX(k)),r=Math.hypot(p.getX(k),p.getZ(k));if(r>.1){const f=1-.07*(Math.round(a/PI*10)%2?1:0);p.setX(k,p.getX(k)*f);p.setZ(k,p.getZ(k)*f)}if(top&&p.getY(k)>0)p.setY(k,p.getY(k)+Math.cos(a+sd)*.5*(r>.1?1:0))}g.computeVertexNormals();L.push([g,M4(x+noise(sd,i)*.09,y+hh*(i+.5),z+noise(i,sd)*.09,0,sd+i),c[i%2]])}}
  let sd=1;
  for(const q of STONES){const e=q.arch?1.2:1.55;const[x,z]=at(q.i,q.o),di=routeDir(q.i+3),y0=baseH(x,z)-1.9,xl=x+di[0]*q.len,zl=z+di[1]*q.len,yl=Math.max(baseH(xl,zl)+q.H,y0+6.4),H=yl-y0;const base={x,z,fx:di[0],fz:di[1],rx:-di[1],rz:di[0],len:q.len,w:q.w,sd:sd+=5.3,g:baseH,k:q.arch?'arch':'ruin'};stone({...base,y:v=>y0+H*Math.pow(v/q.len,e),m:v=>H*e/q.len*Math.pow(Math.max(.02,v/q.len),e-1)},g);
    if(q.arch){const gap=30,x2=xl+di[0]*gap,z2=zl+di[1]*gap,l2=26,xe=x2+di[0]*l2,ze=z2+di[1]*l2,ye=baseH(xe,ze)-2,yt=Math.max(baseH(x2,z2)+7,ye+6),h2=yt-ye;stone({...base,x:x2,z:z2,len:l2,sd:sd+=5.3,back:1,y:v=>ye+h2*Math.pow(1-v/l2,1.35),m:v=>-h2*1.35/l2*Math.pow(Math.max(.02,1-v/l2),.35)},g)}
    for(let k=0;k<5;k++){const t=.12+k*.2,x=xl+di[0]*27*t,z=zl+di[1]*27*t;orbs.push([x,Math.max(yl+2+12*t-9*t*t,baseH(x,z)+1.6),z])}}
  for(const q of SEASTONE){const f=q.f,di=[SEA.d[0]*f,SEA.d[1]*f],[x,z]=sea(q.s,q.l),y0=SEA.y-24,H=43,len=74;stone({x,z,fx:di[0],fz:di[1],rx:-di[1],rz:di[0],len,w:16,sd:sd+=5.3,g:()=>SEA.y-18,k:'arch',sea:1,y:v=>y0+H*Math.pow(v/len,1.35),m:v=>H*1.35/len*Math.pow(Math.max(.02,v/len),.35)},gs)}
  // solid things the board slides around
  const blk=(x,z,r,h,s)=>BLOCKS.push({x,z,r,top:baseH(x,z)+h,sea:!!s});[[0,0,1],[-90,-70,1.15],[60,80,.85]].forEach(([a,b,s])=>blk(DISC.wind[0]+a,DISC.wind[1]+b,3.6*s,80));blk(...DISC.rocket,8.5,48);blk(DISC.socket[0],DISC.socket[1],13,22);
  return{g,gs,orbs,sea(on){gs.visible=on;g.visible=!on}}}
