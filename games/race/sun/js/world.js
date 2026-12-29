// The desert as numbers: one height field shared by the physics (CPU) and the terrain shader (GPU).
export const SIZE=3072,HALF=SIZE/2;
const RACE=typeof window!='undefined'&&!!window.__race;
export const TRACK={W:6.2,lift:1.6,prof:null};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// seeded value noise
const P=new Uint8Array(512);{let s=1337;const r=()=>(s=(s*16807)%2147483647)/2147483647;const a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)P[i]=a[i&255]}
export function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,a=u*u*u*(u*(u*6-15)+10),b=v*v*v*(v*(v*6-15)+10),i=X&255,j=Y&255,A=P[i]+j,B=P[i+1]+j;return(mix(mix(P[A],P[B],a),mix(P[A+1],P[B+1],a),b)/127.5)-1}
// places, in metres. Travel runs toward -Z, into the sunset, with the city at the end.
export const SUN_AZ=[.27,-.963];
// The race lasts ninety seconds, so its city stands 200 m nearer: every rider reaches the gate, and the course runs on as an avenue between the buildings.
const NEAR=RACE?200:0;
export const PLACES={start:[0,1235],dust:[-150,660],tower:[170,170],wave0:[112,58],battery:[52,-585],gate:[0,-1135+NEAR],city:[0,-1330+NEAR]};
export const ROUTE_PTS=[[0,1290],[0,1235],[-20,1120],[-110,960],[-165,810],[-150,660],[-70,540],[60,440],[165,330],[170,215],[112,58],[82,-250],[52,-585],...(RACE?[[-14,-750],[0,-890],[0,-990],[22,-1110],[32,-1230],[-2,-1370],[-34,-1510],[-12,-1660],[26,-1800],[20,-1940],[0,-2070]]:[[-30,-760],[35,-930],[0,-1135],[0,-1200]])];
export const DISC={wind:[-300,1010],rocket:[262,560],socket:[-190,-840]};
// giant solar panels lying on the dunes: high edge toward +Z, face toward the sun
export const PANELS=[[-186,712],[-122,652],[-182,592]].map(([x,z],i)=>({i,x,z,w:36,d:44,tilt:.21,yaw:-.27*(i==1?1:.6),y:0}));
export function catmull(P,n){const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let k=0;k<n;k++){const t=k/n,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1)])}}o.push(P[P.length-1]);return o}
export const route=(()=>{const c=catmull(ROUTE_PTS,40),o=[c[0]];let acc=0;const st=4;for(let i=1;i<c.length;i++){let[x,z]=o[o.length-1];let dx=c[i][0]-x,dz=c[i][1]-z,L=Math.hypot(dx,dz);while(L>=st){x+=dx/L*st;z+=dz/L*st;o.push([x,z]);dx=c[i][0]-x;dz=c[i][1]-z;L=Math.hypot(dx,dz)}}return o})(); // a point every 4 m
export function nearestRoute(x,z){let b=1e9,k=0;for(let i=0;i<route.length;i++){const d=(route[i][0]-x)**2+(route[i][1]-z)**2;if(d<b){b=d;k=i}}return{i:k,d:Math.sqrt(b)}}
export function routeDir(i){const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[0]-a[0])/L,(b[1]-a[1])/L]}
const profile=u=>{u-=Math.floor(u);const k=.68;return u<k?.5-.5*Math.cos(Math.PI*Math.pow(u/k,1.12)):.5+.5*Math.cos(Math.PI*(u-k)/(1-k))};
const PADS=[[...PLACES.start,26,60],[170,150,66,120],[...PLACES.battery,46,100]];
export const world={N:0,h:null,ready:false,wave:{on:0,s:0,amp:0,ox:0,oz:0,dx:0,dz:-1},t:0};
const baseAlt=z=>z>-560?32+(z+560)/1810*78:32*sst(-1150+NEAR,-560,z);
// the ground of the city: level sand, 1 m above zero
const level=(y,z)=>mix(y,1,sst(-1100+NEAR,-1190+NEAR,z));
export async function buildWorld(N,progress){const h=new Float32Array(N*N),mask=new Float32Array(N*N),st=SIZE/N;
  // coarse distance to the route
  const C=192,rd=new Float32Array((C+1)*(C+1)),ri=new Int32Array((C+1)*(C+1));for(let j=0;j<=C;j++)for(let i=0;i<=C;i++){const q=nearestRoute(i/C*SIZE-HALF,j/C*SIZE-HALF);rd[j*(C+1)+i]=q.d;ri[j*(C+1)+i]=q.i}
  const RD=(x,z)=>{const u=clamp((x+HALF)/SIZE,0,.99999)*C,v=clamp((z+HALF)/SIZE,0,.99999)*C,i=u|0,j=v|0,a=u-i,b=v-j,k=j*(C+1)+i;return mix(mix(rd[k],rd[k+1],a),mix(rd[k+C+1],rd[k+C+2],a),b)};
  const surf=(x,z)=>{ // free dune field
    const w1=noise(x/390+3,z/390+7),w2=noise(x/170+11,z/170+2),d=RD(x,z);
    const cor=1-.62*(1-sst(40,150,z))*sst(-560,-430,z)*(1-sst(60,150,Math.abs(x-85)));const amp=mix(.42,1,sst(-.55,.5,noise(x/310+21,z/310+13)));const far=sst(30,190,d);
    let y=baseAlt(z)+13*w1*far;
    y+=profile((-z+x*.18+w1*105+w2*26)/184)*mix(17,36,far)*amp*cor;
    y+=profile((-z-x*.42+w2*32+w1*40)/71+.3)*3.6*(1-.5*amp);
    y+=noise(x/46,z/46)*.75;
    y+=sst(24,85,d)*10+far*sst(-.2,.7,noise(x/520+40,z/520+9))*30;return y};
  let prof=null;if(RACE){const n=route.length,raw=new Float32Array(n);for(let i=0;i<n;i++)raw[i]=level(surf(route[i][0],route[i][1]),route[i][1]);prof=new Float32Array(n);const sg=9;for(let i=0;i<n;i++){let a=0,w=0;for(let k=-30;k<=30;k++){const j=Math.min(n-1,Math.max(0,i+k)),q=Math.exp(-k*k/(2*sg*sg));a+=raw[j]*q;w+=q}prof[i]=a/w+TRACK.lift*(1-sst(-1040+NEAR,-1190+NEAR,route[i][1]))}TRACK.prof=prof}
  const near=(x,z)=>{const u=clamp((x+HALF)/SIZE,0,.99999)*C,v=clamp((z+HALF)/SIZE,0,.99999)*C;let i0=ri[(Math.round(v))*(C+1)+Math.round(u)],b=1e9,bi=i0;for(let k=Math.max(0,i0-14);k<=Math.min(route.length-1,i0+14);k++){const d=(route[k][0]-x)**2+(route[k][1]-z)**2;if(d<b){b=d;bi=k}}let i=Math.min(route.length-2,bi);const A=route[i],B=route[i+1];let dx=B[0]-A[0],dz=B[1]-A[1];const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;let t=((x-A[0])*dx+(z-A[1])*dz)/L;if(t<0&&i>0){i--;const A2=route[i],B2=route[i+1];let ex=B2[0]-A2[0],ez=B2[1]-A2[1];const L2=Math.hypot(ex,ez)||1;t=clamp(((x-A2[0])*ex+(z-A2[1])*ez)/(L2*L2),0,1);return{s:i+t,l:Math.abs((x-A2[0])*(-ez/L2)+(z-A2[1])*(ex/L2))}}t=clamp(t,0,1.4);return{s:i+t,l:Math.abs((x-A[0])*(-dz)+(z-A[1])*dx)}};
  const padY=PADS.map(([x,z])=>baseAlt(z)+6);const cy=PLACES.dust,dustY=baseAlt(cy[1])+7;
  // panel planes
  for(const p of PANELS){p.c=Math.cos(p.yaw);p.s=Math.sin(p.yaw);p.tan=Math.tan(p.tilt);p.y=dustY+(p.z-cy[1])*.085+4.2}
  const panelPlane=(p,x,z)=>{const dx=x-p.x,dz=z-p.z,u=dx*p.c-dz*p.s,v=dx*p.s+dz*p.c;return{u,v,y:p.y+v*p.tan}};
  world.panelLocal=(p,x,z)=>panelPlane(p,x,z);
  for(let j=0;j<N;j++){const z=(j+.5)*st-HALF;for(let i=0;i<N;i++){const x=(i+.5)*st-HALF;let y=surf(x,z),m=1;
      if(z<-1080+NEAR){y=level(y,z);m*=1-sst(-1080+NEAR,-1140+NEAR,z)}
      for(let k=0;k<PADS.length;k++){const[px,pz,r0,r1]=PADS[k],d=Math.hypot(x-px,z-pz);if(d<r1){const q=1-sst(r0,r1,d);y=mix(y,padY[k]+(z-pz)*.03,q);m*=1-q}}
      const dd=Math.hypot(x-cy[0],z-cy[1]);if(dd<190){const q=1-sst(110,190,dd);y=mix(y,dustY+(z-cy[1])*.085+sst(75,135,dd)*7+noise(x/38,z/38)*.8,q);m*=1-q;
        for(const p of PANELS){const L=panelPlane(p,x,z),ou=Math.max(0,Math.abs(L.u)-p.w/2),back=Math.max(0,L.v-p.d/2),fr=Math.max(0,-L.v-p.d/2),e=Math.hypot(ou/10,back/34,fr/8);if(e<1){const q=(1-sst(0,1,e)),in_=ou+back+fr<=0;y=mix(y,Math.max(y,L.y-(in_?.55:.35)),q)}}}
      if(prof&&RD(x,z)<40){const q=near(x,z);if(q.l<24){const f=Math.min(prof.length-1.001,q.s),i0=f|0,ty=mix(prof[i0],prof[i0+1],f-i0),w=1-sst(TRACK.W+.4,TRACK.W+15,q.l),side=ty-Math.max(0,q.l-TRACK.W-.4)*.45;y=q.l<TRACK.W+.4?ty:mix(y,Math.min(side,Math.max(y,side-6)),w);m*=sst(TRACK.W,TRACK.W+12,q.l)}}
      // ramps on the last run
      if(!RACE&&z<-640&&z>-1090){const d=RD(x,z);if(d<30){const q=1-sst(12,30,d);for(const rz of[-700,-815,-935,-1035]){const v=rz-z;if(v>-34&&v<0)y+=q*5.2*Math.pow((v+34)/34,1.7);else if(v>=0&&v<26)y+=q*5.2*(1-sst(0,26,v))}}}
      const k=j*N+i;h[k]=y;mask[k]=m}
    if(j%128==0){progress&&progress(j/N);await new Promise(r=>setTimeout(r))}}
  Object.assign(world,{N,h,mask,ready:true});return world}
const samp=(A,x,z)=>{const N=world.N;let u=(x+HALF)/SIZE*N-.5,v=(z+HALF)/SIZE*N-.5;const m=N-1;u=Math.abs(u);if(u>m)u=2*m-u;v=Math.abs(v);if(v>m)v=2*m-v;u=clamp(u,0,m-.001);v=clamp(v,0,m-.001);const i=u|0,j=v|0,a=u-i,b=v-j,k=j*N+i;return mix(mix(A[k],A[k+1],a),mix(A[k+N],A[k+N+1],a),b)};
// moving sand swell: same numbers in terrain.js
export const SW=[[.0,-1,46,.85,8.5],[.55,-.835,29,.42,7]];
export function swell(x,z,t){let y=0;for(const[dx,dz,L,A,c]of SW){y+=A*Math.sin((x*dx+z*dz-c*t)*2*Math.PI/L)}return y}
export function waveH(x,z){const w=world.wave;if(w.amp<.01)return 0;const ax=x-w.ox,az=z-w.oz,l=ax*w.dz-az*w.dx,q=ax*w.dx+az*w.dz-w.s-l*l/170,s=q>0?27:62;return w.amp*Math.exp(-q*q/(s*s))*Math.exp(-l*l/9800)}
// the sea of sand: tall waves that roll in from the sunset. Same numbers in terrain.js. k = 0 off, 1 on
export const SEA={x:-760,z:-260,r0:600,r1:760,y:46,k:0,d:[.27,-.963],L:200,A:12,c:-9,E:95,s:[[-.80,-.6,96,3.4,6],[.9,-.436,37,.7,4]]};
export const seaMask=(x,z)=>SEA.k?1-sst(SEA.r0,SEA.r1,Math.hypot(x-SEA.x,z-SEA.z)):0;
export function seaH(x,z,t){const[dx,dz]=SEA.d,a=(x*dx+z*dz-SEA.c*t)*2*Math.PI/SEA.L;let y=SEA.A*(.8+.2*Math.sin((x*-dz+z*dx)/SEA.E))*(Math.sin(a)-.22*Math.cos(2*a));for(const[p,q,L,A,c]of SEA.s)y+=A*Math.sin((x*p+z*q-c*t)*2*Math.PI/L);return y}
// ---- stone ramps you can ride (rails.js fills these) and solid things the board slides around
export const DECKS=[],BLOCKS=[];
export const deckOn=(d,x,z)=>{const a=x-d.x,b=z-d.z,u=a*d.rx+b*d.rz,v=a*d.fx+b*d.fz;return Math.abs(u)<=d.w/2&&v>=0&&v<=d.len?{u,v}:null};
const _s={y:0,d:null,v:0,wall:null,u:0};
// what is under a board at height y: sand, or a stone deck no more than `tol` above it
export function support(x,z,y,tol){const g=height(x,z);_s.y=g;_s.d=_s.wall=null;for(const d of DECKS){if(!!d.sea!==SEA.k>0)continue;const a=x-d.x,b=z-d.z;if(a*a+b*b>9000)continue;const u=a*d.rx+b*d.rz,v=a*d.fx+b*d.fz,m=.9;if(Math.abs(u)>d.w/2+m||v<-m||v>d.len+m)continue;const c=clamp(v,0,d.len),h=d.y(c);if(h<=_s.y)continue;const on=Math.abs(u)<=d.w/2&&v>=0&&v<=d.len;if(y>=h-tol){if(on){_s.y=h;_s.d=d;_s.v=v}}else if(y>h-d.th(c)-2.4){_s.wall=d;_s.u=u;_s.v=v}}return _s}
export const baseH=(x,z)=>samp(world.h,x,z);
export function onPanel(x,z){for(const p of PANELS){const L=world.panelLocal(p,x,z);if(Math.abs(L.u)<p.w/2&&Math.abs(L.v)<p.d/2)return{p,...L}}return null}
export function height(x,z){const a=samp(world.h,x,z);let y=a;if(!RACE&&z>520&&z<790&&x>-230&&x<-70){const o=onPanel(x,z);if(o)return Math.max(o.y,a)}
  y+=swell(x,z,world.t)*samp(world.mask,x,z)+waveH(x,z);const m=seaMask(x,z);return m>0?mix(y,SEA.y+seaH(x,z,world.t),m):y}
export function normal(x,z,o,e=.9){const a=height(x+e,z)-height(x-e,z),b=height(x,z+e)-height(x,z-e),L=Math.hypot(a,2*e,b);o.set(-a/L,2*e/L,-b/L);return o}
