// موجة الشمس: boot, frame loop, camera. The story itself lives in story.js.
import * as THREE from '../vendor/three.js';
import {buildWorld,world,height,PLACES,PANELS,nearestRoute,clamp,mix,baseH,route,DECKS,BLOCKS} from './world.js';
import {U,sky,setSun,makeSky,haze} from './sky.js';
import {Terrain,makeNoise} from './terrain.js';
import {Post} from './post.js';
import {loadHero,Rider,damp} from './hero.js';
import {Player} from './player.js';
import {NeonLogo} from './logo.js';
import {FX,NEAR} from './fx.js';
import * as PR from './props.js';
import {buildRails,RAILS} from './rails.js';
import {initInput,pollInput,inp,take,flush} from './input.js';
import {ui,$,key} from './ui.js';
import {startAudio,updateAudio,play,audio,setSound} from './audio.js';
import {G} from './state.js';
import {initStory,storyTick} from './story.js';
const V3=THREE.Vector3;const qp=window.__opt||{};
const mobile=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<900;const low=qp.low??mobile;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
Object.assign(G,{low,reduce});
const R=new THREE.WebGLRenderer({canvas:$('#view'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!qp.test});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.toneMapping=THREE.NoToneMapping;R.info.autoReset=false;
const scene=new THREE.Scene(),cam=G.cam=new THREE.PerspectiveCamera(60,1,.35,7000);
const sun=new THREE.DirectionalLight(0xffffff,3.4);sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=2.2;scene.add(sun,sun.target);const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,1.5);scene.add(hemi);G.sunL=sun;G.hemi=hemi;
const post=new Post(R);G.post=post;
function size(){const w=innerWidth,h=innerHeight,base=Math.min(devicePixelRatio||1,low?1.5:1.75),cap=Math.sqrt((low?1.3e6:3.4e6)/(w*h)),pr=Math.min(base,cap)*G.q;R.setPixelRatio(1);const a=Math.max(320,Math.round(w*pr)),b=Math.max(200,Math.round(h*pr));R.setSize(a,b,false);post.size(a,b,G.q<.75?0:low?2:4);cam.aspect=w/h;cam.updateProjectionMatrix();if(G.drones)G.drones.m.uniforms.px.value=b}
addEventListener('resize',size);
// the graphics card can drop a page (sleep, driver update): offer a clean restart instead of a frozen picture
$('#view').addEventListener('webglcontextlost',e=>{e.preventDefault();G.lost=1;G.paused=ui.hold=true;const b=$('#lost');b.hidden=false;b.querySelector('button').onclick=()=>location.reload()});
const setLoad=p=>{$('#bStart').textContent=`جار التحميل ${Math.round(p*100)}%`};
async function boot(){if(document.fonts)document.fonts.load('700 20px HNA').catch(()=>{});ui.gaugeInit();setLoad(.02);
  const get=async(u,t)=>window.PACK&&window.PACK[u]?(t=='json'?window.PACK[u]:Uint8Array.from(atob(window.PACK[u]),c=>c.charCodeAt(0)).buffer):(await fetch(u))[t]();
  const[J,B]=await Promise.all([get('assets/hero.json','json'),get('assets/hero.bin','arrayBuffer')]);setLoad(.15);
  await buildWorld(low?1024:2048,p=>setLoad(.15+p*.6));setLoad(.76);await nx();
  const nt=makeNoise();scene.add(G.sky=makeSky(nt));G.ter=new Terrain(R,nt,low);scene.add(G.ter.group);setLoad(.82);await nx();
  G.rider=new Rider(await loadHero(B,J));scene.add(G.rider.root,G.rider.cloths);for(const r of[G.rider.root,G.rider.cloths])r.traverse(o=>{if(o.isMesh)[].concat(o.material).forEach(haze)});
  G.tower=new PR.LightTower(scene);G.dust=PANELS.map(p=>new PR.DustPanel(p,scene));G.bat=new PR.Batteries(scene);setLoad(.88);await nx();G.city=new PR.City(scene,low);G.rails=buildRails(scene,low);G.land=PR.landscape(scene,low,nearRide);solid();setLoad(.93);await nx();G.posts=new PR.Posts(scene);G.pick=new PR.Pickups(scene,low,G.rails.orbs);G.beam=PR.beaconBeam(scene);G.dev=new PR.Devils(scene);G.spark=PR.sparkBall(scene);G.drones=new PR.Drones(scene,.29,382,PLACES.city[1]-20);G.logo=new NeonLogo(scene,.29,0,382,PLACES.city[1]-20);await G.logo.ready;G.fx=new FX(low);G.sea=new PR.SeaRings(scene);G.aura=PR.aura(scene);scene.add(G.fx.g);
  G.player=new Player();G.scene=scene;initInput($('#game'));wire();size();setSun(G.alt);G.ter.bakeShadows(true);await initStory();roomForBadge();
  // compile every shader before the first real frame
  const vis=[];scene.traverse(o=>{if(!o.visible){vis.push(o);o.visible=true}});R.compile(scene,cam);vis.forEach(o=>o.visible=false);setLoad(1);$('#bStart').disabled=false;$('#bStart').textContent='ابدأ المغامرة';window.__ready=1;last=performance.now();if(!qp.test)requestAnimationFrame(loop)}
// rocks keep clear of rails and ramps, with room to land behind each ramp
const nearRide=(x,z,r)=>(window.__race&&nearestRoute(x,z).d<r+30)||RAILS.some(R=>{if(R.sea)return false;for(let i=0;i<=R.n;i+=8){const p=R.P[i];if(Math.hypot(p.x-x,p.z-z)<r+9)return true}return false})||DECKS.some(d=>!d.sea&&Math.hypot(d.x+d.fx*d.len*.9-x,d.z+d.fz*d.len*.9-z)<r+48);
function solid(){const T=G.tower,B=G.bat;BLOCKS.push({x:T.x,z:T.z,r:13,top:T.y+60});for(let i=0;i<4;i++)BLOCKS.push({x:B.x-22.5+i*15,z:B.z,r:7.4,top:B.y+27})}
const nx=()=>new Promise(r=>setTimeout(r));
function wire(){const P=G.player;P.on={
  charge:l=>{const c=LV[l];play('level',l);G.pl={r:.5,w:1.1+l*.5,c};G.shake=Math.max(G.shake,.06*l);G.fovK=-3*l;G.fx.sparks(tp.copy(P.p).setY(P.p.y+.6),10+l*12,3+l*1.6,c,-1,.10+l*.03);ui.charge(P.ct,l)},
  takeoff:(c,l=0)=>{play('jump');G.fx.burst(P.p,(c>.1?26:12)+l*26,3+4*c+l*3,1+l*.3);G.squash=-.18-.12*c;if(c>.1)G.shake=Math.max(G.shake,.12);if(l>1){play('super',l);G.pl={r:1,w:2.4,c:LV[l]};G.shake=.25+l*.1;G.fovK=5*l;G.fx.sparks(P.p,30*l,8+l*2,LV[l],5,.2);if(l>2)ui.stamp('قفزة خارقة!','')}},
  land:(vn,ok,got,air)=>{const a=clamp(vn/18);play('land',a);G.fx.burst(P.p,18+a*60,4+a*9,1+a*.5);G.shake=Math.max(G.shake,a*.55);G.squash=.12+a*.22;if(got){G.fovK=8;ui.hint('')}if(!ok)ui.stamp('أكمل الحركة قبل الهبوط!','');G.onLand&&G.onLand(vn,air)},
  trick:(n,p,m,k)=>{play('trick',m);ui.stamp(n,m>1?`${p} × سلسلة ${m}`:`${p} نقطة`);G.fx.sparks(tp.copy(P.p).setY(P.p.y+1.4),26,7,m%2?[1,.55,.12]:[.15,.6,1.2],3,.16);G.fovK=4},
  grind:(R,name)=>{play('grind');G.shake=Math.max(G.shake,.18);G.fovK=5;ui.stamp(name,'كل متر يزيد نقاطك');G.fx.sparks(P.p,24,6,RC[R.k],5,.15);G.onGrind&&G.onGrind(R)},
  grindEnd:(m,pts,mul)=>{play('trick',mul);ui.stamp(`${m} متر`,mul>1?`${pts} × سلسلة ${mul}`:`${pts} نقطة`);G.fovK=6},
  ramp:d=>{const D=G.D();D.ramps=(D.ramps||0)+1;play('super',1);G.fovK=7;G.shake=Math.max(G.shake,.2);ui.stamp(d.k=='arch'?'قفزة القوس':'قفزة الأطلال','150 نقطة');G.fx.sparks(P.p,40,9,LV[1],5,.18)},
  bump:s=>{if(s>7){play('land',.6);G.shake=Math.max(G.shake,.3);G.fx.burst(P.p,24,5,1)}},
  boost:()=>{play('boost');G.shake=Math.max(G.shake,.25);G.fovK=6},far:()=>G.onFar&&G.onFar()}}
// colours of the three charge levels: brand blue, amber, orange, each brighter than the last
const LV=[[.15,.9,1.8],[.12,.95,2.6],[2.3,1.08,.16],[3.4,.62,.07]];
const NW=new THREE.Color,tp=new V3,tq=new THREE.Quaternion,lq=new THREE.Quaternion,cp=new V3,cl=new V3,cy={h:Math.PI,p:new V3,ok:0},v1=new V3,v2=new V3,ss=new THREE.Vector2,Z=new V3(0,0,1);
G.snapCam=()=>{cy.ok=0};
let last=0,ema=16,qT=0;
function loop(now){if(G.lost)return;requestAnimationFrame(loop);const rest=window.RACE_REST;if(rest&&now-last<80)return;const raw=now-last;last=now;if(document.hidden)return;const dt=Math.min(rest?.1:.05,raw/1000);if(raw<200&&!rest&&G.mode!='title0'){ema+=(raw-ema)*.04;qT+=dt;if(!G.qLock&&qT>2.2){if(ema>27&&G.q>.76){G.q=Math.max(.76,G.q-.08);size();qT=0}else if(ema>40&&G.q<=.76&&!G.ray0){G.ray0=1;qT=0}else if(ema<18.5&&G.q<1&&qT>5){G.q=Math.min(1,G.q+.1);size();qT=0}}}frame(dt)}
G.setQ=q=>{G.q=q;G.qLock=1;size()};G.autoQ=()=>{G.qLock=0};
// a free host may pin its own badge on the bottom right corner (Netlify does): the controls move up above it, and the badge stays in view
function roomForBadge(){const look=()=>{const f=document.getElementById('nl-badge-frame'),h=f?f.offsetHeight:0;$('#game').classList.toggle('badge',h>0);$('#game').style.setProperty('--bh',h+'px')};new MutationObserver(look).observe(document.documentElement,{childList:true});new MutationObserver(look).observe(document.body,{childList:true});addEventListener('resize',look);look()}
export function frame(dt,draw=true){pollInput(dt);if(take('P')&&G.mode!='title'&&G.mode!='end'){G.togglePause()}if(G.paused){flushSoft();if(!draw)return;dt=0}
  const P=G.player,d=dt*G.slow;G.t+=d;world.t=U.uTime.value=G.t;const S=G.rider;
  if(d>0){const n=d>1/75?2:1;for(let i=0;i<n;i++){G.rPre&&G.rPre(d/n);P.update(d/n);G.rPost&&G.rPost(d/n)}storyTick(d);G.rTick&&G.rTick(d)}
  G.alt+=(G.altTo-G.alt)*(1-Math.exp(-d*.7));setSun(G.alt);
  // rider
  const sp=Math.hypot(P.v.x,P.v.z),spn=clamp(sp/38);P.trickQuat(tq);const c=P.cur,q=S.root;const lean=P.lean;lq.setFromAxisAngle(Z,lean*(P.ground?.34:.16)+(P.wob>0?Math.sin(G.t*30)*.16*P.wob:0));
  G.squash=(G.squash||0)*Math.exp(-d*9);q.quaternion.copy(P.q).multiply(lq).multiply(tq);v1.set(0,1.25,0);v2.copy(v1).applyQuaternion(q.quaternion);tp.copy(v1).applyQuaternion(P.q);q.position.copy(P.p).add(tp).sub(v2);if(P.ground&&!P.grind&&!P.deck){v2.set(Math.sin(P.h),0,Math.cos(P.h));const a=height(P.p.x+v2.x*2,P.p.z+v2.z*2),b=height(P.p.x-v2.x*2,P.p.z-v2.z*2);G.lift=damp(G.lift||0,clamp((a+b)/2-P.p.y,0,.6),14,d)}else G.lift=damp(G.lift||0,0,8,d);q.position.y+=.16-P.hop+G.lift+(P.ground?.04*Math.sin(G.t*7):0);S.body.scale.set(2*(1+G.squash*.4),2*(1-G.squash),2*(1+G.squash*.4));
  S.update(d,{lean,crouch:P.crouch,air:P.ground?0:1,speed:spn,boost:P.boosting,brake:inp.enabled?inp.brake:0,stand:G.stand,standYaw:G.standYaw,hips:G.hips,think:G.think,point:G.point,energy:P.energy,lookYaw:G.lookYaw,lookPitch:G.lookPitch,cheer:G.cheer,fly:c&&c.m=='fly'?1:0,kickT:c&&c.m=='kick'?Math.min(1,c.t):0,kickN:c?c.kt:1,grab:c&&c.m=='grab'?Math.sin(Math.min(1,c.t)*Math.PI):0});
  S.cloth(d,P.frozen||G.stand?v2.set(0,0,0):P.v,1);
  const bd=S.board.userData,nk=1-U.uGold.value;bd.jet.color.setRGB(1.4+P.boosting*7,.7+P.boosting*2.6,.25+P.boosting*.6);bd.rail.color.setRGB(.15+.2*nk,.9+P.energy*.9+nk,1.8+P.energy*1.8+nk*1.4);
  charging(P,bd,q,d);if(P.grind&&d>0)grindFx(P,q,d,sp);
  // sand
  v1.copy(P.p);if(P.ground&&!P.panel&&!P.frozen&&!P.grind&&!P.deck)G.fx.spray(v1,q.quaternion,P.v,{carve:-lean*1.25,speed:sp,brake:inp.enabled?inp.brake:0},d);if(P.boosting)for(const s of[-.2,.2]){tp.set(s,.22,-2.3).applyQuaternion(q.quaternion).add(q.position);G.fx.lite.add(tp.x,tp.y,tp.z,P.v.x*.55+Math.random()*2-1,P.v.y*.5+Math.random(),P.v.z*.55+Math.random()*2-1,.3,.34,-.5,2.4,1.1,.25,1,0,.5)}
  if(d>0){tp.set(1,0,0).applyQuaternion(P.q);G.ter.track(P.p.x,P.p.z,tp.x,tp.z,.72+.25*Math.abs(lean),.55+.45*Math.max(P.boosting,P.energy>.5?.6:.2),P.ground&&!P.panel&&!P.grind&&!P.deck&&sp>.8,d)}
  G.fx.ambient(cam.position,P.v,d);G.fx.update(d);
  // world
  if(G.mode!='title')G.pick.update(d,G.t,P.p,P.v,G.cb);G.sea.update(d,G.t,P,cam.position,G.cb.sea);G.cb.cam=G.mode=='title'?null:cam;if(G.hideRings!==(G.mode=='title')){G.hideRings=G.mode=='title';G.pick.rings.forEach(r=>r.r.visible=!G.hideRings);G.pick.im.visible=G.pick.h.visible=!G.hideRings}G.tower.update(d,G.t);G.dust.forEach(p=>p.update(d));G.bat.update(d,G.t);G.city.update(d,G.t);G.logo.update(d,reduce);G.land.update(d,G.t);
  camera(dt);NEAR.value=cam.position.distanceTo(P.p);
  // light
  const L=U.uKey.value,E=G.shExt;const k=U.uSunC.value;const m=Math.max(k.r,k.g,k.b,.001);sun.color.copy(k).multiplyScalar(1/m);sun.intensity=m*1.05;v1.copy(G.shAt||P.p);if(!G.shAt){v1.x+=Math.sin(P.h)*4;v1.z+=Math.cos(P.h)*4}const tx=E*2/sun.shadow.mapSize.x*4;v1.x=Math.round(v1.x/tx)*tx;v1.z=Math.round(v1.z/tx)*tx;sun.target.position.copy(v1);sun.position.copy(v1).addScaledVector(L,170);const sc=sun.shadow.camera;if(sc.right!==E){sc.left=sc.bottom=-E;sc.right=sc.top=E;sc.near=5;sc.far=420;sc.updateProjectionMatrix()}
  hemi.color.copy(U.uSkyA.value);hemi.groundColor.copy(U.uGndA.value);hemi.intensity=1.75;const ku=S.mat.userData.u;ku.uRim.value.copy(U.uGlow.value).multiplyScalar(.9).lerp(new THREE.Color(.25,.5,1.1),nk*.8);cam.updateMatrixWorld();ku.uSunV.value.copy(U.uKey.value).transformDirection(cam.matrixWorldInverse);ku.uFill.value=1.7+1.6*nk;
  G.ter.u.uCity.value=G.city.total;
  updateAudio({speed:sp,grind:P.grind?(P.grind.r.k=='pipe'?1:2):0,ground:P.ground&&!P.grind,carve:Math.abs(lean),air:!P.ground,panel:!!P.panel&&P.ground,boost:P.boosting,active:G.mode!='title'&&!G.paused&&!P.frozen});
  G.fade+=(G.fadeTo-G.fade)*(1-Math.exp(-dt*9));if(Math.abs(G.fade-G.fadeTo)<.01)G.fade=G.fadeTo;
  if(!draw)return;
  G.ter.bakeShadows();G.ter.update(cam.position,P.p);v1.copy(U.uSun.value).multiplyScalar(5000).add(cam.position).project(cam);ss.set(v1.x*.5+.5,v1.y*.5+.5);const off=Math.max(0,Math.abs(v1.x)-1,Math.abs(v1.y)-1);const rk=(v1.z<1?1:0)*clamp(1-off*1.4)*clamp((sky.alt+3)/4)*G.ray*(G.ray0?.0:1);
  G.flash*=Math.exp(-dt*3.2);const o=post.o;o.speed.value=G.cine||reduce?0:clamp((sp-22)/24)*.8+P.boosting*.45;o.fade.value=G.fade;o.flash.value=G.flash*(reduce?.4:1);o.time.value=G.t;R.info.reset();G.rDraw&&G.rDraw(dt);post.render(scene,cam,ss,rk)}
// the glow of a held jump, and the light it leaves behind in the air
const RC={cable:[.15,.9,1.8],pipe:[2.3,1.08,.16]};
function grindFx(P,q,d,sp){const c=RC[P.grind.r.k];let n=d*(P.gs==1?95:60)*(low?.5:1);while(n>0&&Math.random()<n){n--;const u=P.gs==1?(Math.random()-.5)*.5:P.gs==2?1.7:-1.2+Math.random()*2.4;tp.set(0,.02,u).applyQuaternion(q.quaternion).add(q.position);G.fx.lite.add(tp.x,tp.y,tp.z,P.v.x*.55+(Math.random()-.5)*7,1+Math.random()*4.5,P.v.z*.55+(Math.random()-.5)*7,.25+Math.random()*.35,.07+Math.random()*.08,0,c[0]*2.2,c[1]*2.2,c[2]*2.2,1,16,.4)}}
let chg=0;function charging(P,bd,q,d){const on=P.ct>.12&&!P.frozen,l=P.lv,c=LV[l],f=on?clamp(P.ct/1.8):P.sj>1&&!P.ground?.5+.15*P.sj:0;chg=damp(chg,f,on?12:4,d);const a=G.aura;a.visible=chg>.02;if(a.visible){const k=on?c:LV[P.sj];a.position.copy(P.p);a.position.y+=1.5;const u=a.material.uniforms;u.c.value.setRGB(...k);u.k.value=chg*(on?.40+.16*l:.4);u.n.value=on?l:P.sj;a.scale.setScalar(2.7+l*.45+(on?.12*Math.sin(G.t*(14+l*8)):0))}
  if(on||P.sj>1&&!P.ground){const k=on?l:P.sj,w=on?chg:.8;bd.rail.color.lerp(NW.setRGB(...LV[k]).multiplyScalar(1+.5*k),Math.min(1,w+.2))}
  if(d>0&&on&&Math.random()<.35+.2*l){const a=Math.random()*6.28,r=2.6+Math.random()*1.6;G.fx.lite.add(P.p.x+Math.cos(a)*r,P.p.y+.3+Math.random()*2.4,P.p.z+Math.sin(a)*r,-Math.cos(a)*r*2.2+P.v.x,.6,-Math.sin(a)*r*2.2+P.v.z,.42,.10+.03*l,0,c[0],c[1],c[2],1,0,0)}
  if(d>0&&P.sj>1&&!P.ground)for(let i=0;i<P.sj;i++){const k=LV[P.sj];tp.set((Math.random()-.5)*.8,.1,(Math.random()-.5)*3.6).applyQuaternion(q.quaternion).add(q.position);G.fx.lite.add(tp.x,tp.y,tp.z,P.v.x*.25,P.v.y*.2,P.v.z*.25,.6,.24,-.25,k[0]*.8,k[1]*.8,k[2]*.8,1,0,1)}
  if(G.mode!='cine')ui.charge(on?P.ct:0,l);
  const pu=G.ter.u;if(G.pl){const e=G.pl;if(e.r<1.2)pu.uPulse.value.set(P.p.x,P.p.z,0,0);e.r+=d*(10+e.w*7);pu.uPw.value=e.w*.55;pu.uPc.value.setRGB(...e.c).multiplyScalar(.26);pu.uPulse.value.z=e.r;pu.uPulse.value.w=clamp(1-e.r/(9+e.w*8));if(pu.uPulse.value.w<=0)G.pl=null}}
function flushSoft(){for(const k of['L','R','U','D','T','J','B','CLICK'])take(k)}
function camera(dt){const P=G.player;let fov;if(G.cine){const c=G.cine;c.t+=dt;const r=c.fn(c.t,clamp(c.t/c.d),cp,cl)||{};cam.position.copy(cp);if(!c.free)cam.position.y=Math.max(cam.position.y,height(cp.x,cp.z)+1.2);cam.up.set(0,1,0);cam.lookAt(cl);fov=r.fov||46;cy.ok=0;if(cam.aspect<1)fov=Math.min(88,fov*1.45)}
  else{const sp=Math.hypot(P.v.x,P.v.z);let h=P.h;if(sp>5&&!P.ground)h=Math.atan2(P.v.x,P.v.z);if(!cy.ok){cy.h=h;cy.p.copy(P.p);cy.y=P.p.y;cy.ok=1;cy.r=0;cy.f=60;cy.d=9}let dh=((h-cy.h+Math.PI*3)%(Math.PI*2))-Math.PI;cy.h+=dh*(1-Math.exp(-dt*(P.ground?4.6:2.6)));cy.y=damp(cy.y,P.p.y,P.ground?11:7,dt);cy.d=damp(cy.d,(G.camD||6.1)+sp*.05+(P.ground?0:1.6+Math.min(5,Math.max(0,P.p.y-height(P.p.x,P.p.z)-4)*.28)),4,dt);cy.r=damp(cy.r,-P.lean*(reduce?0:.075),5,dt);
    const oh=cy.h+(G.camO??.27),s=Math.sin(oh),c=Math.cos(oh),fs=Math.sin(cy.h),fc=Math.cos(cy.h),D=cy.d*(cam.aspect<1?1.12:1);cp.set(P.p.x-s*D,cy.y+2.9+(P.ground?0:.6)+(G.camH||0),P.p.z-c*D);const gy=height(cp.x,cp.z)+1.5;if(cp.y<gy)cp.y=gy;for(const f of[.35,.65]){const x=mix(cp.x,P.p.x,f),z=mix(cp.z,P.p.z,f),n=height(x,z)+.9,l=mix(cp.y,P.p.y+1.8,f);if(l<n)cp.y+=(n-l)/(1-f)}
    cam.position.copy(cp);cy.u=damp(cy.u||0,P.ground&&P.lv?P.lv*(G.mode=='sea'?.6:.35):0,4,dt);cl.set(P.p.x+fs*9,cy.y+1.9+cy.u,P.p.z+fc*9);cam.up.set(0,1,0);cam.lookAt(cl);cam.rotateZ(cy.r);G.fovK=(G.fovK||0)*Math.exp(-dt*(G.fovK<0?1.6:3));cy.f=damp(cy.f,58+clamp((sp-10)/34)*(reduce?6:17)+P.boosting*5+G.fovK,5,dt);fov=cam.aspect<1?Math.min(94,cy.f*(G.mode=='bat'?1.5:G.mode=='race'?1+.12*(1-cam.aspect):1.25)):cy.f}
  G.shake=Math.max(0,G.shake-dt*1.5);if(G.shake>0&&!reduce){const a=G.shake*G.shake*.55,t=G.t*34;cam.position.x+=a*Math.sin(t*1.1);cam.position.y+=a*Math.sin(t*1.37+1);cam.rotateZ(a*.09*Math.sin(t*.9))}
  if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}}
G.R=R;G.frame=frame;G.THREE=THREE;G.size=size;window.__G=G;window.__inp=inp;window.__h=height;
boot().catch(e=>{console.error(e);$('#bStart').textContent='تعذر تشغيل اللعبة على هذا المتصفح';$('#title p').textContent='تحتاج اللعبة إلى متصفح حديث يدعم WebGL2. جرب Chrome أو Safari أو Edge بآخر إصدار.'});
