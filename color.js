'use strict';
/* Lyric colour: a wheel, brightness, transparency, five saved colours and a way back */
(()=>{
const css=document.createElement('style'),sheet=document.createElement('style');document.head.append(css,sheet);
sheet.textContent='#lc{margin:.6em 0}#lcw{display:block;margin:8px auto;width:150px;height:150px;border-radius:50%;touch-action:none;cursor:crosshair}#lcs{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}#lcs button{width:30px;height:30px;border-radius:50%;border:1px solid #fff6;padding:0}#lc .btns{display:flex;gap:8px}#lc .btns button{flex:1;padding:.55em;border-radius:40px;background:#ffffff14;font-weight:600}';
const box=document.createElement('div');box.id='lc';
box.innerHTML='<div class="row"><span>Lyric colour</span></div><canvas id="lcw" width="300" height="300"></canvas><div class="row"><span>Brightness</span><input type="range" id="lcb" min="30" max="100"></div><div class="row"><span>Transparency</span><input type="range" id="lct" min="0" max="80"></div><div id="lcs"></div><div class="btns"><button id="lcsave">Save colour</button><button id="lcdef">Default</button></div>';
document.querySelector('[data-range=lsize]').closest('.row').before(box);
const x=$('lcw').getContext('2d'),g=x.createConicGradient(0,150,150);
for(let i=0;i<=6;i++)g.addColorStop(i/6,'hsl('+i*60+' 100% 50%)');
x.fillStyle=g;x.beginPath();x.arc(150,150,150,0,7);x.fill();
const w=x.createRadialGradient(150,150,0,150,150,150);w.addColorStop(0,'#fff');w.addColorStop(1,'#fff0');x.fillStyle=w;x.fill();
const DEF={h:0,s:0,b:100,t:0,on:false};
let c={...DEF,...(store.get('lcolor')||{})},saved=store.get('lsaved')||[];
/* hue, saturation (0..1) and brightness (0..100) to "r g b" */
const rgb=o=>[5,3,1].map(n=>{const k=(n+o.h/60)%6;return Math.round(o.b*2.55*(1-o.s*Math.max(0,Math.min(k,4-k,1))))}).join(' ');
function apply(){
  css.textContent=c.on?'#lyrics{--ink:'+rgb(c)+'!important;--mark:'+rgb(c)+'!important;opacity:'+(1-c.t/100)+'}':'';
  $('lcb').value=c.b;$('lct').value=c.t;store.set('lcolor',c);
  $('lcs').textContent='';saved.forEach(o=>{const b=document.createElement('button');b.style.background='rgb('+rgb(o)+')';b.style.opacity=1-o.t/100;b.onclick=()=>{c={...o};apply()};$('lcs').appendChild(b)})}
const pick=e=>{const r=$('lcw').getBoundingClientRect(),dx=(e.clientX-r.left)/r.width*2-1,dy=(e.clientY-r.top)/r.height*2-1;
  c.h=(Math.atan2(dy,dx)*180/Math.PI+360)%360;c.s=Math.min(1,Math.hypot(dx,dy));c.on=true;apply()};
$('lcw').onpointerdown=e=>{e.preventDefault();$('lcw').setPointerCapture(e.pointerId);pick(e)};
$('lcw').onpointermove=e=>{if(e.buttons)pick(e)};
$('lcb').oninput=()=>{c.b=+$('lcb').value;c.on=true;apply()};
$('lct').oninput=()=>{c.t=+$('lct').value;c.on=true;apply()};
$('lcsave').onclick=()=>{if(!c.on)return;saved=[{...c},...saved].slice(0,5);store.set('lsaved',saved);apply()};
$('lcdef').onclick=()=>{c={...DEF};apply()};     // saved colours stay
apply();
})();
