// All sound is synthesized: wind, sand, the board, and a small oud-and-drum band that follows the action.
let A=null,M,mus,sfx,noiseB;const S={on:true,int:0,mood:'ride'};export const audio=S;
const mtof=m=>440*Math.pow(2,(m-69)/12);
export function startAudio(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();M=A.createGain();M.gain.value=S.on?.9:0;const cp=A.createDynamicsCompressor();cp.threshold.value=-16;cp.ratio.value=4;cp.attack.value=.004;cp.release.value=.2;M.connect(cp).connect(A.destination);mus=A.createGain();mus.gain.value=.55;sfx=A.createGain();sfx.gain.value=.8;S.mus=mus;S.sfx=sfx;S.ctx=A;S.M=M;
  const rv=A.createConvolver(),L=A.sampleRate*2.4,b=A.createBuffer(2,L,A.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3.2)}rv.buffer=b;S.rv=A.createGain();S.rv.gain.value=.22;S.rv.connect(rv).connect(M);mus.connect(M);mus.connect(S.rv);sfx.connect(M);
  noiseB=A.createBuffer(1,A.sampleRate*3,A.sampleRate);{const d=noiseB.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.6+w*.4;d[i]=l}}
  const loop=(t,f,q)=>{const s=A.createBufferSource();s.buffer=noiseB;s.loop=true;const fl=A.createBiquadFilter();fl.type=t;fl.frequency.value=f;fl.Q.value=q;const g=A.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(sfx);s.start(0,Math.random()*2);return{f:fl.frequency,g:g.gain}};
  S.wind=loop('bandpass',420,.6);S.slide=loop('bandpass',1500,.5);S.carve=loop('highpass',2600,.4);S.grind=loop('bandpass',3100,3);
  {const o=A.createOscillator(),o2=A.createOscillator(),f=A.createBiquadFilter(),g=A.createGain();o.type='sawtooth';o2.type='triangle';o.frequency.value=70;o2.frequency.value=140;f.type='lowpass';f.frequency.value=300;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g).connect(sfx);o.start();o2.start();S.hum={o:o.frequency,o2:o2.frequency,f:f.frequency,g:g.gain}}
  S.next=A.currentTime+.1;S.step=0;document.addEventListener('visibilitychange',()=>{document.hidden?A.suspend():A.resume()})}
export function setSound(on){S.on=on;if(A)M.gain.setTargetAtTime(on?.9:0,A.currentTime,.05)}
const env=(g,t,a,p,d)=>{g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(p,t+a);g.exponentialRampToValueAtTime(.0001,t+a+d)};
function tone(f,t,d,v,type='sine',out=sfx,f2,a=.005){const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);env(g.gain,t,a,v,d);o.connect(g).connect(out);if(out===sfx)g.connect(S.rv);o.start(t);o.stop(t+d+a+.05)}
function hiss(t,d,v,f,f2,q=.8,type='bandpass',out=sfx){const s=A.createBufferSource();s.buffer=noiseB;const l=A.createBiquadFilter(),g=A.createGain();l.type=type;l.Q.value=q;l.frequency.setValueAtTime(f,t);if(f2)l.frequency.exponentialRampToValueAtTime(f2,t+d);env(g.gain,t,.01,v,d);s.connect(l).connect(g).connect(out);s.start(t,Math.random()*2,d+.1)}
const KS={};function pluckBuf(m){if(KS[m])return KS[m];const f=mtof(m),N=Math.round(A.sampleRate/f),L=A.sampleRate*1.5|0,b=A.createBuffer(1,L,A.sampleRate),d=b.getChannelData(0),r=new Float32Array(N);let l=0;for(let i=0;i<N;i++){l=l*.45+(Math.random()*2-1)*.55;r[i]=l*(i<N*.5?1:.7)}for(let i=0,k=0;i<L;i++){const n=(k+1)%N;d[i]=r[k];r[k]=(r[k]*.52+r[n]*.48)*.9968;k=n}for(let i=0;i<L;i++)d[i]*=Math.min(1,(L-i)/2000);return KS[m]=b}
function pluck(m,t,v,out=mus){const s=A.createBufferSource(),g=A.createGain(),f=A.createBiquadFilter();s.buffer=pluckBuf(m);f.type='lowpass';f.frequency.value=2600+v*2500;g.gain.value=v;s.connect(f).connect(g).connect(out);if(out===sfx)g.connect(S.rv);s.start(t)}
// D hijaz for the desert, D major for the lit city
const RIDE=[50,51,54,55,57,58,60,62,63,66,67,69,70,72,74],HAP=[50,52,54,55,57,59,61,62,64,66,67,69,71,73,74];
const P1=[7,-1,9,8,7,-1,6,5, 4,-1,5,6,4,-1,-1,-1, 7,-1,9,10,11,-1,10,9, 8,-1,9,8,7,-1,-1,-1],P2=[4,5,7,-1,8,7,5,-1, 4,-1,2,4,5,-1,4,-1, 9,-1,8,7,8,-1,7,5, 4,5,4,2,0,-1,-1,-1],BS=[0,0,3,3,-2,-2,0,0];
function sched(t,s){const I=S.int,H=S.mood=='happy',Sc=H?HAP:RIDE,st=s%32,bar=Math.floor(s/8)%8,sec=Math.floor(s/64)%4;const root=50+[0,0,5,5,H?7:-2,H?7:-2,0,0][bar];
  if(s%16==0){for(const k of H?[0,7,12,16]:[0,7,12,I>.5?19:12]){const o=A.createOscillator(),f=A.createBiquadFilter(),g=A.createGain();o.type='sawtooth';o.frequency.value=mtof(root+k)*(1+(Math.random()-.5)*.006);f.type='lowpass';f.frequency.value=380+I*500;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.030,t+.9);g.gain.linearRampToValueAtTime(0,t+3.3);o.connect(f).connect(g).connect(mus);o.start(t);o.stop(t+3.4)}}
  const n=(sec%2?P2:P1)[st];if(n>=0&&(I>.25||sec%2==0))pluck(Sc[Math.min(14,n)]+(sec==3?12:0),t,.30+.12*(st%4==0));if(n>=0&&st%8==0)pluck(Sc[Math.min(14,n)]-12,t,.22);
  if(I>.22){const k=s%16;if(k==0||k==6||k==8&&I>.6)drum(t,0,.5+.4*I);if(k==4||k==12)drum(t,1,.35+.3*I);if(I>.45&&(k%2==1||k==10||k==14))drum(t,2,.12+.14*I*(k%4==3?1.4:1));if(I>.4&&k%4==0){const f=mtof(root-12);tone(f,t,.32,.20,'triangle',mus)}}
  if(I>.7&&s%2==0)hiss(t,.05,.05,7000,0,1,'highpass',mus);if(S.mood=='happy'&&s%4==2)pluck(Sc[[4,7,9,11][Math.floor(s/4)%4]]+12,t,.14)}
function drum(t,k,v){if(k==0){tone(118,t,.34,v*.8,'sine',mus,52);hiss(t,.05,v*.2,500,0,1,'bandpass',mus)}else if(k==1){hiss(t,.09,v*.8,1900,1300,1.4,'bandpass',mus);tone(330,t,.07,v*.3,'triangle',mus,210)}else hiss(t,.035,v,3800,0,1.5,'bandpass',mus)}
const set=(p,v,k=.06)=>p.setTargetAtTime(v,A.currentTime,k);
export function updateAudio(o){if(!A||A.state!='running')return;const s=Math.min(1,o.speed/40);set(S.wind.g,.05+.30*s*s+(o.air?.10:0));set(S.wind.f,300+900*s);set(S.slide.g,o.ground?.05*Math.min(1,o.speed/8)+.22*s:0,.04);set(S.slide.f,o.panel?3800:900+1500*s);set(S.carve.g,o.ground?.20*o.carve*s:0,.05);set(S.grind.g,o.grind?.16+.16*s:0,.03);set(S.grind.f,o.grind==1?1150+500*s:2900+1300*s);set(S.hum.g,o.active?.035+.05*o.boost:0,.1);set(S.hum.o,64+70*s+50*o.boost,.1);set(S.hum.o2,128+140*s+100*o.boost,.1);set(S.hum.f,260+500*s+900*o.boost,.1);
  const st=60/104/4;while(S.next<A.currentTime+.14){if(S.next<A.currentTime-.3)S.next=A.currentTime+.05;sched(S.next+(S.step%2?st*.10:0),S.step++);S.next+=st*2}}
let ch=0,ct=0;
export const play=(k,a=0)=>{if(!A||A.state!='running')return;const t=A.currentTime+.005;switch(k){
  case'orb':{if(t-ct>1.6)ch=0;ct=t;const n=[74,76,78,81,83,86,88,90,93][Math.min(8,ch++)];tone(mtof(n),t,.35,.13,'sine');tone(mtof(n+12),t,.18,.05,'sine');break}
  case'jump':hiss(t,.35,.35,500,2600,.8);tone(180,t,.22,.16,'triangle',sfx,420);break;
  case'land':tone(110,t,.22,.25+.25*a,'sine',sfx,46);hiss(t,.28,.25+.25*a,1400,500,.6);break;
  case'level':[0,7,12].slice(0,a).forEach((q,i)=>tone(294*Math.pow(2,(q+a*2)/12),t+i*.03,.34,.13+.03*a,'triangle'));tone(110+60*a,t,.3,.12,'sine',sfx,220+140*a);break;
  case'super':hiss(t,.7,.3,500,5200,.8);tone(150,t,.6,.22,'sawtooth',sfx,620+a*120,.02);[0,7,12,19].forEach((q,i)=>pluck(69+q,t+i*.05,.42,sfx));break;
  case'trick':hiss(t,.25,.22,1200,4200,1);[0,4,7,12].slice(0,2+Math.min(2,a)).forEach((q,i)=>pluck(74+q,t+i*.045,.4,sfx));break;
  case'grind':tone(520,t,.16,.16,'square',sfx,1500);hiss(t,.25,.35,3600,5200,2);tone(mtof(81),t+.03,.4,.10,'triangle');break;
  case'boost':hiss(t,.7,.45,400,3200,.7);tone(120,t,.5,.20,'sawtooth',sfx,360);break;case'ring':[74,78,81,86].forEach((n,i)=>tone(mtof(n),t+i*.05,.5,.12,'triangle'));hiss(t,.5,.25,800,4000,.8);break;
  case'sweep':hiss(t,.09,.10,4200+Math.random()*2500,0,2.5);break;case'clean':[62,66,69,74,78,81].forEach((n,i)=>pluck(n,t+i*.06,.5,sfx));tone(mtof(86),t+.35,1,.10);break;
  case'lock':[69,74,78].forEach((n,i)=>tone(mtof(n),t+i*.07,.6,.14,'triangle'));tone(90,t,.2,.3,'sine',sfx,50);break;case'tick':tone(1100+a*900,t,.04,.05,'square');break;
  case'charge':tone(180+a*620,t,.09,.09,'sawtooth');break;case'miss':tone(210,t,.3,.14,'triangle',sfx,130);break;case'ui':tone(880,t,.06,.08,'triangle');tone(1320,t+.04,.08,.05,'sine');break;
  case'off':tone(420,t,1.6,.22,'sawtooth',sfx,38);hiss(t,.5,.3,900,120,.7);tone(60,t+.1,1.1,.45,'sine',sfx,30);break;case'thunk':tone(74+a*4,t,.55,.6,'sine',sfx,42);hiss(t,.12,.3,1800,600,.9);[62,66,69,74,78,81][a]&&tone(mtof([62,66,69,74,78,81][a]+12),t+.03,1.3,.14,'triangle');break;
  case'fw':hiss(t,.9,.30,900,200,.5);tone(95,t,.4,.3,'sine',sfx,40);for(let i=0;i<5;i++)hiss(t+.25+Math.random()*.6,.04,.10,5000,0,2);break;case'wave':hiss(t,3.2,.7,140,700,.5,'lowpass');tone(48,t,2.6,.5,'sine',sfx,70,.6);break;case'hit':hiss(t,.4,.4,700,250,.6);tone(150,t,.3,.2,'sawtooth',sfx,70);break;
  case'fact':[69,73,76].forEach((n,i)=>pluck(n+5,t+i*.09,.45,sfx));break}};
