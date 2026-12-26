// The Mishkat logo as a neon sign in the sky. Rings are exact arcs, the lettering comes from distance fields.
import * as THREE from '../vendor/three.js';
import {U} from './sky.js';import {WORD,BOX,PTS} from './logo-data.js';
const CX=741,CY=500,rad=Math.PI/180;
// radius, half width, middle angle, half angle, colour, ring that carries it
const PARTS=[[417,47,101.25,11.25,0,0],[417,47,-112.5,22.5,0,0],[352.5,19.5,0,90,0,1],[296,11,0,90,1,2],[241.5,32.5,101.25,11.25,1,3],[241.5,32.5,-112.5,22.5,1,3],[182.5,22.5,0,90,2,4],[125,13,-67.5,67.5,3,5]];
const COL=[0x009fe3,0x1176c0,0xffaf3a,0xfe6c2d,0xb4b8c0].map(c=>new THREE.Color(c));
const TURN=[1,-1,2,-1,1,-2],soft=x=>x<=0?0:x>=1?1:x*x*x*(x*(x*6-15)+10);
export const logoPoints=s=>{const n=PTS.length/3,p=new Float32Array(n*3),c=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(PTS[i*3]-CX)*s;p[i*3+1]=(CY-PTS[i*3+1])*s;COL[PTS[i*3+2]].toArray(c,i*3)}return{n,p,c}};
export class NeonLogo{
  constructor(par,scale,x,y,z){const tx=new THREE.Texture();tx.minFilter=tx.magFilter=THREE.LinearFilter;tx.generateMipmaps=false;tx.flipY=false;this.ready=new Promise(r=>{const im=new Image;im.onload=()=>{tx.image=im;tx.needsUpdate=true;r()};im.src=WORD});
    const g=new THREE.PlaneGeometry(2000,1460),f=v=>(+v).toFixed(4),A=this.A=Array.from({length:6},()=>new THREE.Vector2(0,0));
    this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{tx:{value:tx},k:{value:0},A:{value:A},C:{value:COL},uTime:U.uTime},vertexShader:'varying vec2 p;void main(){p=vec2(position.x+741.,500.-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 p;uniform sampler2D tx;uniform float k,uTime;uniform vec2 A[6];uniform vec3 C[5];
float arc(vec2 q,float r,float w,float m,float h){float l=length(q),a=mod(atan(-q.y,q.x)-m+3.14159265,6.2831853)-3.14159265;vec2 d=vec2((abs(a)-h)*l,abs(l-r)-w);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float on(float i){float t=i*.075,s=smoothstep(t,t+.05,k);float n=fract(sin(floor(uTime*22.)*12.9+i*78.2)*43758.5);return s*mix(step(.45,n),1.,smoothstep(t+.05,t+.22,k));}
float aa;vec3 col;float al;
void lay(float d,vec3 c,float o,float m){float e=(1.-smoothstep(-aa,aa,d))*o*m,x=max(d,0.);float h=.42*exp(-x/8.)+.34*pow(max(0.,1.-x/62.),3.);col=mix(col,c*(1.28+.55*exp(min(d,0.)/6.)),e);al=mix(al,1.,e);col+=c*h*o*mix(.35,1.,m)*(1.-e);}
void main(){vec2 q=p-vec2(1073.,501.);aa=max(.6,length(fwidth(p))*.6);col=vec3(0.);al=0.;
 vec2 uv=(p-vec2(${f(BOX[0])},${f(BOX[1])}))/vec2(${f(BOX[2]-BOX[0])},${f(BOX[3]-BOX[1])});vec2 cu=clamp(uv,0.,1.);float far=length((uv-cu)*vec2(${f(BOX[2]-BOX[0])},${f(BOX[3]-BOX[1])}));vec3 w=(texture2D(tx,cu).rgb-.5)*128.+far;float dw=min(w.r,min(w.g,w.b));float br=1.+.05*sin(uTime*1.7);
 // turning rings pass behind the letters
 ${PARTS.map(([r,w,m,h,c,g],i)=>`lay(arc(q,${f(r)},${f(w)},${f(m*rad)}+A[${g}].x,${f(h*rad)}),C[${c}]*br,on(${f(g)}),mix(1.,smoothstep(6.,24.,dw),A[${g}].y));`).join('\n ')}
 lay(w.r,C[4]*br,on(7.),1.);lay(w.g,C[3]*br,on(8.),1.);lay(w.b,C[2]*br,on(6.),1.);
 gl_FragColor=vec4(col,al);}`});
    this.o=new THREE.Mesh(g,this.m);this.o.scale.setScalar(scale);this.o.position.set(x,y,z);this.o.frustumCulled=false;this.o.renderOrder=18;this.o.visible=false;par.add(this.o);this.t=0}
  start(){this.t=0;this.m.uniforms.k.value=0;this.o.visible=true}
  // every ring turns, then all of them come home and the logo stands exactly as drawn
  update(dt,calm){if(!this.o.visible)return;this.t+=dt;const k=this.m.uniforms.k;k.value=Math.min(1,k.value+dt*.42);const T=13,c=this.t%T;for(let i=0;i<6;i++){const u=soft((c-i*.22)/(7.2-i*.1));let a=calm?0:TURN[i]*Math.PI*2*u;const r=Math.abs(((a+Math.PI*9)%(Math.PI*2))-Math.PI);this.A[i].set(a,Math.min(1,r/.3))}}}
