// Sand surfing: momentum on slopes, carving, charged jumps, air tricks that feed the board.
import * as THREE from '../vendor/three.js';
import {height,normal,support,BLOCKS,SEA,onPanel,nearestRoute,route,routeDir,clamp,mix,HALF} from './world.js';
import {inp,take,flush} from './input.js';
import {findRail,railAt,pullRail} from './rails.js';
const V3=THREE.Vector3,n=new V3,f=new V3,r=new V3,t1=new V3,q1=new THREE.Quaternion,m4=new THREE.Matrix4,UP=new V3(0,1,0),PIH=Math.PI/2;
// each button holds several tricks: press it again in the same jump for the next, harder one
// d seconds, p points, e energy, t turns around x (flip), y (spin), z (roll), m body pose, k turns of the board
const TR={
 spin:{n:'دورة 360',d:.50,p:100,e:.10,t:[0,1,0]},spin2:{n:'دورة 720',d:.74,p:260,e:.16,t:[0,2,0]},spin3:{n:'الإعصار',d:.86,p:420,e:.20,t:[0,2,1],m:'grab'},
 flipF:{n:'شقلبة أمامية',d:.62,p:150,e:.14,t:[1,0,0]},flipF2:{n:'شقلبة أمامية مزدوجة',d:.90,p:340,e:.18,t:[2,0,0]},flipF3:{n:'عجلة الشمس',d:.78,p:440,e:.20,t:[0,0,1],m:'fly'},
 flipB:{n:'شقلبة خلفية',d:.62,p:150,e:.14,t:[-1,0,0]},flipB2:{n:'شقلبة خلفية مزدوجة',d:.90,p:340,e:.18,t:[-2,0,0]},flipB3:{n:'البرميل الطائر',d:.84,p:440,e:.20,t:[0,1,-1],m:'grab'},
 kick:{n:'دوران اللوح',d:.62,p:180,e:.16,m:'kick',k:1},fly:{n:'تحليق الصقر',d:.60,p:120,e:.12,m:'fly'},grab:{n:'مسكة اللوح',d:.50,p:130,e:.12,m:'grab',r:1},
 kick2:{n:'دوران مزدوج للوح',d:.84,p:340,e:.18,m:'kick',k:2},flyS:{n:'الصقر الدوار',d:.74,p:320,e:.18,t:[0,1,0],m:'fly'},comet:{n:'الشهاب',d:.90,p:460,e:.22,t:[-1,1,0],m:'grab'}};
const SETS={L:['spin','spin2','spin3'],R:['spin','spin2','spin3'],U:['flipF','flipF2','flipF3'],D:['flipB','flipB2','flipB3'],T:['kick','fly','grab','kick2','flyS','comet']};
// seconds of holding for each level, and the jump speed it gives
const HOLD=[.42,1.05,1.8],JUMP=[13.5,18.5,24.5];
// ways to slide on a rail: the same buttons change the pose
const POSE=['','انزلاق عرضي','انزلاق على المقدمة'],GN={cable:'انزلاق على الكابل',pipe:'انزلاق على الأنبوب'},DN=new V3;
const E=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
export class Player{
  constructor(){this.p=new V3;this.v=new V3;this.h=Math.PI;this.ground=true;this.energy=.35;this.charge=0;this.lean=0;this.q=new THREE.Quaternion;this.tq=new THREE.Quaternion;this.air=0;this.airMax=0;this.tricks=[];this.cur=null;this.combo=[];this.comboT=0;this.score=0;this.best=0;this.nTricks=0;this.on={};this.boosting=0;this.crouch=0;this.squash=0;this.ti=0;this.frozen=false;this.maxSpeed=0;this.cruise=19;this.wob=0;this.panel=null;this.assist=null;this.coyote=0;this.ct=0;this.lv=0;this.ix={L:0,R:0,U:0,D:0};this.mulMax=5;this.arena=null;this.sj=0;this.grind=null;this.deck=null;this.dv=0;this.rcd=0;this.gs=0;this.gy=0;this.gn=0;this.off=new V3;this.last=null;this.hop=0}
  emit(k,...a){this.on[k]&&this.on[k](...a)}
  place(x,z,dx,dz,sp=0){this.p.set(x,height(x,z),z);this.h=Math.atan2(dx,dz);this.v.set(dx*sp,0,dz*sp);this.ground=true;this.cur=null;this.tricks=[];this.combo=[];this.comboT=0;this.charge=0;this.ct=0;this.lv=0;this.crouch=0;this.wob=0;this.grind=this.deck=this.last=null;this.rcd=.3;this.gs=this.gy=this.gn=0;this.bump=0;normal(x,z,n);this.orient(1);this.q.copy(this.tq);flush()}
  get speed(){return this.v.length()}
  orient(w){f.set(Math.sin(this.h),0,Math.cos(this.h));f.addScaledVector(n,-f.dot(n)).normalize();r.crossVectors(n,f);m4.makeBasis(r,n,f);this.tq.setFromRotationMatrix(m4)}
  addEnergy(e){this.energy=clamp(this.energy+e,0,1)}
  kick(sp){const L=Math.hypot(this.v.x,this.v.z)||1;f.set(Math.sin(this.h),0,Math.cos(this.h));this.v.addScaledVector(f,sp)}
  startTrick(k,dir){this.cur={...TR[k],k,kt:TR[k].k||1,t:0,dir}}
  update(dt){if(this.frozen)return;this.step(dt);
    // long distances from the route: a warm wind turns the board back
    const p=this.p;if(this.grind)return;this.blocks();if(this.leash){const R=nearestRoute(p.x,p.z);this.ri=R.i;if(R.d>this.leash){const k=clamp((R.d-this.leash)/60)*26*dt,g=route[Math.min(route.length-1,R.i+6)];const dx=g[0]-p.x,dz=g[1]-p.z,L=Math.hypot(dx,dz)||1;this.v.x+=dx/L*k;this.v.z+=dz/L*k;const w=Math.atan2(dx,dz);let d=((w-this.h+Math.PI*3)%(Math.PI*2))-Math.PI;this.h+=d*dt*clamp((R.d-this.leash)/50)*1.6;if(R.d>this.leash+25)this.emit('far')}}
    if(this.arena){const A=this.arena,dx=A.x-p.x,dz=A.z-p.z,L=Math.hypot(dx,dz);if(L>A.r){const k=clamp((L-A.r)/60)*30*dt;this.v.x+=dx/L*k;this.v.z+=dz/L*k;let d=((Math.atan2(dx,dz)-this.h+Math.PI*3)%(Math.PI*2))-Math.PI;this.h+=d*dt*clamp((L-A.r)/50)*1.8}}
    const M=HALF-60;p.x=clamp(p.x,-M,M);p.z=clamp(p.z,-1240,M)}
  // the surface under the board: stone deck or sand
  nrm(x,z,o){const d=this.deck;if(!d)return normal(x,z,o);const m=d.m(this.dv),L=Math.hypot(1,m);return o.set(-m*d.fx/L,1/L,-m*d.fz/L)}
  // slide around solid things instead of passing through them
  blocks(){const p=this.p,v=this.v;for(const b of BLOCKS){const dx=p.x-b.x,dz=p.z-b.z,R=b.r+.9;if(dx>R||dx<-R||dz>R||dz<-R||p.y>b.top||(!b.rock||SEA.k>0)&&!!b.sea!==SEA.k>0)continue;const L=Math.hypot(dx,dz)||.01;if(L>=R)continue;if(b.rock&&SEA.k>0)continue;const x=dx/L,z=dz/L,vn=v.x*x+v.z*z;p.x=b.x+x*R;p.z=b.z+z*R;if(vn<0){const s0=Math.hypot(v.x,v.z);v.x-=x*vn*1.15;v.z-=z*vn*1.15;let s1=Math.hypot(v.x,v.z);if(s1<s0*.6){const s=(-z*v.x+x*v.z)>=0?1:-1;v.x+=-z*s*(s0*.6-s1);v.z+=x*s*(s0*.6-s1)}this.h=Math.atan2(v.x,v.z);this.emit('bump',-vn)}if(this.ground&&!this.deck)p.y=height(p.x,p.z)}}
  wall(d,u,w,dt){const p=this.p,v=this.v,s=u<0?-1:1,e=d.back?-1:1,pu=d.w/2+.9-Math.abs(u),pv=d.back?w+.9:d.len+.9-w;let nx,nz,k;if(pv<pu){nx=d.fx*e;nz=d.fz*e;k=pv}else{nx=d.rx*s;nz=d.rz*s;k=pu}k=Math.min(k,45*dt);p.x+=nx*k;p.z+=nz*k;const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=nx*vn;v.z-=nz*vn;this.emit('bump',-vn)}
    // turn along the stone so the board never stands still against it
    const tx=-nz,tz=nx,a=(pv<pu?s*(d.rx*tx+d.rz*tz):Math.sin(this.h)*tx+Math.cos(this.h)*tz)>=0?1:-1,q=((Math.atan2(tx*a+nx*.3,tz*a+nz*.3)-this.h+Math.PI*3)%(Math.PI*2))-Math.PI;this.h+=q*Math.min(1,dt*9);const sp=(v.x*tx+v.z*tz)*a;if(sp<11){v.x+=tx*a*34*dt;v.z+=tz*a*34*dt}}
  // ---- rails
  mount(q){const r=q.r;railAt(r,q.s,DN,t1);const vt=this.v.dot(t1)*q.dir;this.off.subVectors(this.p,DN);this.grind={r,s:q.s,dir:q.dir,v:clamp(Math.max(vt,Math.hypot(this.v.x,this.v.z)*.92,17),0,46),t:0,m:0,pts:0,said:0};this.ground=true;this.deck=null;this.bump=0;this.air=0;this.sj=0;this.gs=0;this.gn=0;if(this.cur){if(this.cur.t>.3)this.finish(this.cur);this.cur=null}this.tricks=[];this.comboT=2.4;this.squash=.4;for(const k of['L','R','U','D','T'])take(k);this.emit('grind',r,GN[r.k])}
  slide(dt){const g=this.grind,p=this.p,v=this.v,r=g.r;g.t+=dt;const st=inp.enabled?inp.steer:0;railAt(r,g.s,DN,t1);const up=t1.y*g.dir;g.v+=-15*up*dt;const cr=this.cruise+3;if(this.boosting)g.v+=26*dt*clamp((46-g.v)/10);else if(g.v<cr)g.v+=15*dt*clamp((cr-g.v)/5+.2);if(g.v>34)g.v-=(g.v-34)*.8*dt;g.v=clamp(g.v,12,48);g.s+=g.v*g.dir*dt;g.m+=g.v*dt;
    this.comboT=2.4;this.addEnergy(dt*(r.k=='cable'?.16:.08));const pts=Math.floor(g.m)*10;this.score+=pts-g.pts;g.pts=pts;
    let end=g.s<=0||g.s>=r.L;railAt(r,clamp(g.s,0,r.L),DN,t1);t1.multiplyScalar(g.dir);v.copy(t1).multiplyScalar(g.v);this.off.multiplyScalar(Math.exp(-13*dt));p.copy(DN).add(this.off);if(r.sea)p.y=Math.max(p.y,height(p.x,p.z)+.1); // a wave that covers the cable carries the board over it
    this.h=Math.atan2(t1.x,t1.z);
    n.set(0,1,0).addScaledVector(t1,-t1.y).normalize();this.orient();this.q.slerp(this.tq,1-Math.exp(-14*dt));this.lean+=(st*.5-this.lean)*(1-Math.exp(-7*dt));this.crouch=clamp(this.crouch+(inp.enabled&&inp.jump?5:-3)*dt,.25,1);this.maxSpeed=Math.max(this.maxSpeed,g.v);
    if(inp.enabled)for(const q of['L','R','U','D','T'])if(take(q)&&g.t>.18){this.gs=(this.gs+1)%3;this.gn++;if(this.gs&&!(g.said&this.gs)){g.said|=this.gs;this.finish({n:POSE[this.gs],p:180,e:.08,k:'pose'})}else this.emit('pose');break}
    if(!r.sea&&g.t>.4&&p.y<height(p.x,p.z)+.05)end=true;
    if(end){p.y=Math.max(p.y,height(p.x,p.z));this.leave(true);return}
    if(inp.enabled&&inp.jump)this.hold(dt);else if(this.ct>0||(inp.enabled&&take('J'))){this.leave(false,st)}}
  leave(end,st=0){const g=this.grind,v=this.v,m=Math.round(g.m);this.grind=null;this.last=g.r;this.rcd=.55;this.gs=0;const mul=Math.min(this.mulMax,this.combo.length+1);if(m>=12){this.combo.push({n:'',p:0,k:'grind',m});this.best=Math.max(this.best,this.combo.length);this.nTricks++;const p=m*5*mul;this.score+=p;this.emit('grindEnd',m,g.pts+p,mul)}this.comboT=2.4;
    if(end&&!this.lv){this.ground=false;this.airMax=0;this.air=0;this.bump=1;this.ix={L:0,R:0,U:0,D:0};v.y=Math.max(v.y,0)*.9+6.5;this.p.y+=.05;this.emit('takeoff',.4,0);return}
    v.x+=-Math.cos(this.h)*st*7;v.z+=Math.sin(this.h)*st*7;this.jump(DN.set(0,1,0))}
  step(dt){const p=this.p,v=this.v;this.hop*=Math.exp(-11*dt);this.gy+=((this.gs==1?1:0)-this.gy)*(1-Math.exp(-11*dt));this.gp=(this.gp||0)+((this.gs==2?1:0)-(this.gp||0))*(1-Math.exp(-11*dt));let sp=Math.hypot(v.x,v.z);const st=inp.enabled?inp.steer:0;this.panel=onPanel(p.x,p.z);const onP=this.ground&&this.panel;
    // boost
    const canB=inp.enabled&&inp.boost&&this.energy>.01;if(canB&&!this.boosting){this.boosting=1;this.emit('boost')}if(!canB)this.boosting=0;if(this.boosting)this.energy=Math.max(0,this.energy-dt*.17);
    if(this.grind){this.slide(dt);this.wob=0;return}
    if((this.rcd-=dt)<=0)this.last=null;if(!window.__race&&inp.enabled&&(this.rcd<=0||this.last)&&!this.panel&&(this.ground?this.ct<=0:v.y<7&&this.air>.12)){const q=findRail(p,v,this.ground,this.last);if(q){this.mount(q);return}}
    if(this.ground){this.air=0;this.nrm(p.x,p.z,n);
      const tr=mix(2.5,1.32,clamp((sp-8)/28))*(onP?1.35:1)*(1+.45*inp.brake)*(this.crouch>.5?1.1:1);this.h-=st*tr*dt;
      if(this.assist){const a=this.assist(p);if(a){let d=((a.h-this.h+Math.PI*3)%(Math.PI*2))-Math.PI;this.h+=d*a.k*dt*(1-.7*Math.abs(st))}}
      f.set(Math.sin(this.h),0,Math.cos(this.h));f.addScaledVector(n,-f.dot(n)).normalize();
      const s0=v.length();let vf=v.dot(f);t1.copy(v).addScaledVector(f,-vf);const lat=t1.length();const grip=mix(5.2,2.6,inp.brake);const kL=Math.exp(-grip*dt);t1.multiplyScalar(kL);
      // carving gives most of the sideways speed back as forward speed
      const keep=lat*(1-kL)*.90*(vf>=0?1:-1);v.copy(f).multiplyScalar(vf+(s0>2?keep*Math.min(1,lat/(s0+.1)*1.0):0)).add(t1);
      // slope pull. crouching on the way down pumps speed out of the dune
      const g=17*(1+(f.y<0?.42*this.crouch:-.18*this.crouch));v.x+=n.x*n.y*g*dt;v.z+=n.z*n.y*g*dt;v.y-=(1-n.y*n.y)*g*dt;
      const cr=this.cruise*(onP?.86:1);vf=v.dot(f);let th=0;if(this.boosting)th=34*(1-clamp((vf-30)/16));else if(vf<cr)th=13*clamp((cr-vf)/7+.15);if(inp.brake>.3&&!this.boosting)th=0;v.addScaledVector(f,th*dt);
      const s=v.length();const dr=.0021*s*s+.035*s+(inp.brake>.3?10*inp.brake*clamp(s/6):0)+(s>38?(s-38)*1.6:0)+(onP?.03*s:0)+(s>cr*1.25&&!this.boosting?.9:0);if(s>.01)v.multiplyScalar(Math.max(0,1-dr*dt/s));
      this.slip=lat;this.carve=Math.min(1,Math.abs(st)*sp/22);if(this.carve>.55&&sp>14)this.addEnergy(dt*.03);
      // jump
      if(inp.enabled&&inp.jump){this.hold(dt);this.crouch=clamp(this.crouch+dt*7)}else{if(this.ct>0||(inp.enabled&&take('J'))){this.jump();return}this.crouch=clamp(this.crouch-dt*6)}
      // follow or leave the ground
      const nx=p.x+v.x*dt,nz=p.z+v.z*dt,D0=this.deck,sp0=support(nx,nz,p.y+Math.max(0,v.y*dt),D0?2.2:1.3),D1=sp0.d;
      // off the edge of a stone deck: the ramp throws the board into the air
      if(D0&&!D1&&p.y-sp0.y>.7){const lip=!D0.back&&this.dv>D0.len-3&&v.x*D0.fx+v.z*D0.fz>6;this.deck=null;this.ground=false;this.air=0;this.airMax=0;this.bump=2;this.ix={L:0,R:0,U:0,D:0};p.set(nx,p.y+v.y*dt,nz);if(lip){v.y=clamp(Math.max(v.y,7)+4.5,0,17);this.score+=150;this.addEnergy(.12);this.comboT=2.4;this.emit('takeoff',.6,0);this.emit('ramp',D0)}else{v.y=Math.min(v.y,8);this.emit('takeoff',0)}take('J');return}
      if(sp0.wall&&!D1){const k=sp0.v;this.wall(sp0.wall,sp0.u,k,dt);p.x+=v.x*dt;p.z+=v.z*dt;p.y=height(p.x,p.z);this.orient();this.q.slerp(this.tq,1-Math.exp(-15*dt));return}
      if(D1){if(D1!==D0&&sp0.y-p.y>.2)this.hop+=sp0.y-p.y;this.deck=D1;this.dv=sp0.v;this.nrm(nx,nz,t1);const gv=-(t1.x*v.x+t1.z*v.z)/t1.y;p.set(nx,sp0.y,nz);v.y=gv;if(this.comboT>0){this.comboT-=dt;if(this.comboT<=0){this.combo=[];this.emit('comboEnd')}}this.orient();this.q.slerp(this.tq,1-Math.exp(-15*dt));this.lean+=(st*clamp(sp/14)-this.lean)*(1-Math.exp(-8*dt));this.wob=Math.max(0,this.wob-dt*1.6);return}
      this.deck=null;const gy=height(nx,nz),by=p.y+v.y*dt-9*dt*dt;normal(nx,nz,t1);const gv=clamp(-(t1.x*v.x+t1.z*v.z)/t1.y,-40,24);
      if(by>gy+.02&&v.y-gv>mix(2.6,1.5,clamp(sp/30))*(this.ct>.1?2.4:1)&&sp>9){this.ground=false;this.bump=1;this.ix={L:0,R:0,U:0,D:0};this.airMax=0;v.y=Math.min(v.y,15);p.set(nx,by,nz);this.jumpT=.0;take('J');this.emit('takeoff',0);return}
      p.set(nx,gy,nz);v.y=gv;
      if(this.comboT>0){this.comboT-=dt;if(this.comboT<=0){this.combo=[];this.emit('comboEnd')}}
      this.orient();this.q.slerp(this.tq,1-Math.exp(-15*dt));this.lean+=((-st*0+st)*clamp(sp/14)-this.lean)*(1-Math.exp(-8*dt));
    }else{ // ---- air
      this.air+=dt;v.y-=(v.y>0?18:23)*dt;{const s=Math.hypot(v.x,v.z);if(s>40){const k=1-(s-40)*.9*dt/s;v.x*=k;v.z*=k}};this.crouch=clamp(this.crouch-dt*4);
      // a small bump does not waste a charge: letting go just after leaving the sand still jumps
      if(this.ct>0&&!(inp.enabled&&inp.jump)){if(this.bump&&this.air<(this.bump>1?.6:.35)){this.jump();return}this.ct=0;this.lv=0;this.charge=0}
      if(this.boosting){f.set(Math.sin(this.h),0,Math.cos(this.h));if(v.dot(f)<44)v.addScaledVector(f,16*dt);v.y+=6*dt}
      // gentle steering
      const a=-st*.75*dt,c=Math.cos(a),s=Math.sin(a),x=v.x;v.x=x*c+v.z*s;v.z=-x*s+v.z*c;this.h+=a;
      if(inp.enabled&&this.air>.06){let k=null;for(const q of['L','R','U','D','T'])if(take(q)){k=q;break}if(k){if(!this.cur||this.tricks.length<3){const S=SETS[k],T=[S[(k=='T'?this.ti++:this.ix[k]++)%S.length],k=='R'?-1:1];if(!this.cur)this.startTrick(...T);else this.tricks.push(T)}}}take('J');
      if(this.cur){this.cur.t+=dt/this.cur.d;if(this.cur.t>=1){this.finish(this.cur);this.cur=null;if(this.tricks.length)this.startTrick(...this.tricks.shift())}}
      if(inp.enabled&&!window.__race)pullRail(this,dt);const py=p.y;p.addScaledVector(v,dt);const su=support(p.x,p.z,Math.max(py,p.y),.5),gy=su.y,dk=su.d,dkv=su.v;if(su.wall)this.wall(su.wall,su.u,su.v,dt);this.airMax=Math.max(this.airMax,p.y-gy);
      // nose follows the flight path, then the landing slope
      const cl=clamp(1-(p.y-gy)/6)*(v.y<0?1:0);const hv=Math.hypot(v.x,v.z)||1;const pit=clamp(v.y/hv,-.6,.6);n.set(-Math.sin(this.h)*pit,1,-Math.cos(this.h)*pit).normalize();if(cl>0){normal(p.x,p.z,t1);n.lerp(t1,cl).normalize()}this.orient();this.q.slerp(this.tq,1-Math.exp(-6*dt));this.lean+=(st*.5-this.lean)*(1-Math.exp(-5*dt));
      if(p.y<=gy){this.deck=dk;this.dv=dkv;this.land(gy)}}
    this.wob=Math.max(0,this.wob-dt*1.6);this.maxSpeed=Math.max(this.maxSpeed,sp)}
  hold(dt){this.ct+=dt;this.charge=Math.min(1,this.ct/HOLD[2]);const l=this.ct>=HOLD[2]?3:this.ct>=HOLD[1]?2:this.ct>=HOLD[0]?1:0;if(l>this.lv){this.lv=l;this.emit('charge',l)}}
  jump(up){const lv=this.lv,c=Math.max(.12,Math.min(1,this.ct/HOLD[0])),J=lv?JUMP[lv-1]:6+7.5*c;this.charge=0;this.ct=0;this.lv=0;this.sj=lv;this.bump=0;this.ix={L:0,R:0,U:0,D:0};up?n.copy(up):this.nrm(this.p.x,this.p.z,n);this.deck=null;this.v.y=Math.min(J+4,Math.max(this.v.y*.7,-2)+J);this.v.addScaledVector(n,1.2);this.ground=false;this.airMax=0;this.p.y+=.05;take('J');for(const q of['L','R','U','D','T'])take(q);this.emit('takeoff',c,lv)}
  finish(c){this.nTricks++;this.combo.push(c);this.comboT=2.4;const mul=Math.min(this.mulMax,this.combo.length),pts=c.p*mul;this.score+=pts;this.best=Math.max(this.best,this.combo.length);this.addEnergy(c.e);this.emit('trick',c.n,pts,mul,c.k)}
  land(gy){const p=this.p,v=this.v;p.y=gy;this.nrm(p.x,p.z,n);const vn=-v.dot(n),s0=v.length();v.addScaledVector(n,vn);this.ground=true;let clean=true;
    if(this.cur){if(this.cur.t>.62){this.finish(this.cur)}else{clean=false}this.cur=null}this.tricks=[];
    const got=this.combo.length&&this.comboT>1.4;f.set(Math.sin(this.h),0,Math.cos(this.h));f.addScaledVector(n,-f.dot(n)).normalize();const s1=v.length();
    if(!clean){v.multiplyScalar(.72);this.wob=1}else v.setLength(Math.max(s1,mix(s1,s0,.55))+(got?Math.min(7,2*this.combo.length):0));
    if(v.dot(f)<0)v.multiplyScalar(-1);if(this.comboT<=0){this.combo=[];}this.squash=Math.min(1,vn/16);this.emit('land',vn,clean,got,this.air);this.air=0;this.sj=0;this.coyote=0}
  // extra rotation of the running trick
  trickQuat(o){o.identity();const c=this.cur;if(!c){if(this.gy>.004||this.gp>.004){o.setFromAxisAngle(UP,this.gy*PIH);o.multiply(q1.setFromAxisAngle(t1.set(1,0,0),this.gp*.34))}return o}const u=Math.min(1,c.t),e=E(u)*Math.PI*2;if(c.t&&c.r)return o.setFromAxisAngle(t1.set(0,0,1),Math.sin(e/2)*.5);const T=TR[c.k].t;if(!T)return o;
    if(T[1])o.setFromAxisAngle(UP,e*T[1]*c.dir);if(T[2])o.multiply(q1.setFromAxisAngle(t1.set(0,0,1),e*T[2]*c.dir));if(T[0])o.multiply(q1.setFromAxisAngle(t1.set(1,0,0),e*T[0]));return o}
}
