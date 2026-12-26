// Arabic interface: goals, hints, thoughts.
import {play} from './audio.js';import {inp,take,flush} from './input.js';
export const $=s=>document.querySelector(s);const root=()=>$('#game');
const ico={L:'<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',R:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',U:'<svg viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg>',D:'<svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>'};
export const key=k=>`<kbd>${ico[k]||k}</kbd>`;

export const ui={touch:false,
  show(id,on){$(id).classList.toggle('off',!on)},
  goal(t,s=''){$('#goalT').textContent=t;$('#goalS').textContent=s},sub(s){if(this._s!==s){this._s=s;$('#goalS').textContent=s}},
  meter(n){$('#meter').innerHTML='<i></i>'.repeat(n);this._m=[...$('#meter').children]},setM(i,v,ok){const m=this._m&&this._m[i];if(m){m.style.setProperty('--v',v.toFixed(3));m.classList.toggle('ok',!!ok)}},
  hint(h,d=0){clearTimeout(this._h);const e=$('#hint');if(!h){e.classList.remove('go');return}e.innerHTML=h;e.classList.add('go');if(d)this._h=setTimeout(()=>e.classList.remove('go'),d*1000)},
  stamp(t,s){const e=$('#stamp');e.children[0].textContent=t;e.children[1].textContent=s;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')},
  // a thought while riding
  radio(k,t,d){clearTimeout(this._r);const e=$('#radio');e.querySelector('b').textContent=k;e.querySelector('span').textContent=t;e.classList.add('go');play('ui');this._r=setTimeout(()=>e.classList.remove('go'),(d||1.8+t.split(' ').length*.36)*1000)},
  fact(t,s){clearTimeout(this._f);const e=$('#fact');e.children[0].textContent=t;e.children[1].textContent=s;e.classList.add('go');play('fact');this._f=setTimeout(()=>e.classList.remove('go'),9500)},
  cine(on){root().classList.toggle('cine',on);ui.show('#hud',!on);ui.show('#touch',!on&&ui.touch);if(on){$('#hint').classList.remove('go');$('#radio').classList.remove('go')}},
  // one thought in a scene; resolves on click, key or after a reading pause
  say(kind,text){return new Promise(res=>{const d=$('#dlg'),b=$('.say');d.classList.add('go');$('#dName').textContent=kind;$('#dText').innerHTML=text.split(' ').map((w,i)=>`<span style="--i:${i}">${w}</span>`).join(' ');b.classList.remove('in');void b.offsetWidth;b.classList.add('in');play('ui');flush();let done=false,el=0;const dur=2400+text.split(' ').length*430;const fin=()=>{if(done)return;done=true;clearInterval(iv);$('#dNext').onclick=null;res()};$('#dNext').onclick=fin;const iv=setInterval(()=>{if(ui.hold)return;el+=50;if(ui.abort||((take('OK')||take('J'))&&el>250)||el>dur)fin()},50)})},
  sayEnd(){$('#dlg').classList.remove('go')},
  gaugeInit(){const p=(r,a,b)=>{const q=x=>[60+r*Math.cos(x),60+r*Math.sin(x)],[x,y]=q(a),[u,v]=q(b);return`M${x} ${y}A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${u} ${v}`};const seg=[[-1.45,.2],[.32,1.5],[1.62,2.9],[3.02,4.7]];$('#gArcs').innerHTML=seg.map(([a,b])=>`<path d="${p(52,a,b)}" stroke="rgba(3,14,38,.5)" stroke-width="11"/><path class="v" d="${p(52,a,b)}" stroke="#0098df" stroke-width="11" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`).join('')+`<path d="${p(41,-1.45,4.7)}" stroke="rgba(3,14,38,.4)" stroke-width="5"/><path class="s" d="${p(41,-1.45,4.7)}" stroke="#f7a83a" stroke-width="5" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;this._v=[...document.querySelectorAll('#gArcs .v')];this._sp=document.querySelector('#gArcs .s');
    const A=[[90,19,-1.963,-1.571,'#009fe3'],[90,19,1.571,2.356,'#009fe3'],[76,8,-1.571,1.571,'#009fe3'],[64,5,-1.571,1.571,'#1f86d8'],[52,14,-1.963,-1.571,'#1f86d8'],[52,14,1.571,2.356,'#1f86d8'],[39,10,-1.571,1.571,'#ffaf3a'],[27,6,0,2.356,'#fe6c2d']];const q=(r,a,b)=>`M${r*Math.cos(a)} ${r*Math.sin(a)}A${r} ${r} 0 ${b-a>Math.PI?1:0} 1 ${r*Math.cos(b)} ${r*Math.sin(b)}`;$('#aimRings').innerHTML=A.map(([r,w,a,b,c])=>`<path d="${q(r,a,b)}" stroke="${c}" stroke-width="${w}"/>`).join('')},
  gauge(e,kmh,top,boost){const s=this._v;for(let i=0;i<4;i++){const v=Math.max(0,Math.min(1,e*4-i));s[i].style.strokeDashoffset=(1-v).toFixed(3);s[i].style.stroke=boost?'#f7682a':e>.98?'#f7a83a':'#19a8f2'}this._sp.style.strokeDashoffset=(1-Math.min(1,kmh/top)).toFixed(3);const k=Math.round(kmh);if(k!==this._k){this._k=k;$('#spd').textContent=k}$('#gauge').classList.toggle('full',e>.5);const L=e>.5&&!boost?(ui.touch?'اضغط سرعة':'Shift للانطلاق'):'طاقة اللوح';if(L!==this._l){this._l=L;$('#gLab').textContent=L}},
  charge(t,l){const e=$('#sj');e.classList.toggle('go',t>.12);const T=[0,.42,1.05,1.8];if(!this._c)this._c=[...e.children];for(let i=0;i<3;i++){const v=Math.max(0,Math.min(1,(t-T[i])/(T[i+1]-T[i])));this._c[i].style.setProperty('--v',v.toFixed(2));this._c[i].classList.toggle('ok',l>i)}},
  pts(n){if(n!==this._p){this._p=n;$('#pts').textContent=n.toLocaleString('en-US')}}
};
