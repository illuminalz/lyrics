'use strict';
/* iPad add-on. index.html already loads a file called perf.js, so this one file is all that needs uploading. */

/* steadier frame limit */
function limiter(){let next=0;return(now,cap)=>{const step=1000/cap;if(now<next-step*.5)return false;next=Math.max(next+step,now+step*.5);return true}}

/* ---------- Liked Songs ---------- */
(()=>{
const plain=window.fetch.bind(window);
let id='',other='',liked=null,checked='',retryAt=0,busy=false,problem='';
/* watch what the app asks Spotify, to learn which song is playing */
window.fetch=async(input,init)=>{
  const r=await plain(input,init);
  if(typeof input==='string'&&/api\.spotify\.com\/v1\/me\/player$/.test(input)){
    if(r.status===200)r.clone().json().then(s=>{const i=s.item;id=i&&s.currently_playing_type==='track'?i.id||'':'';other=i&&i.linked_from&&i.linked_from.id||''}).catch(()=>{});
    else if(r.status===204)id=other=''}
  return r};
const say=t=>{if(typeof note==='function')note(t)};
async function library(path,method,ids){
  const token=localStorage.getItem('sp_access');if(!token)return null;
  const uris=ids.map(i=>encodeURIComponent('spotify:track:'+i)).join(',');
  const r=await plain('https://api.spotify.com/v1/me/library'+path+'?uris='+uris,{method,headers:{authorization:'Bearer '+token}});
  if(r.ok){problem='';return r}
  let why='';try{why=(await r.json()).error.message}catch(e){}
  problem=r.status===403?'Liked Songs was refused'+(why?' ('+why+')':'')+'. Open \u22ef, Display, Sign out of Spotify, then sign in again.'
    :r.status===429?'Spotify is rate limiting. Try Liked Songs again in a few minutes.':'Liked Songs error '+r.status+(why?': '+why:'');
  retryAt=Date.now()+(+r.headers.get('retry-after')||60)*1000;return r}
function start(){
  const old=document.getElementById('like');if(!old)return;
  const b=old.cloneNode(true);old.replaceWith(b);b.classList.remove('on');b.hidden=true;
  const draw=()=>b.classList.toggle('on',!!liked);
  async function check(){
    const want=id;if(!want||busy||Date.now()<retryAt)return;busy=true;
    try{const r=await library('/contains','GET',other?[want,other]:[want]);
      if(r&&r.ok){const yes=(await r.json()).some(Boolean);if(want===id){liked=yes;checked=want;draw()}}
      else if(r&&problem)say(problem)}
    catch(e){retryAt=Date.now()+15000}
    busy=false}
  b.onclick=async()=>{
    b.blur();if(!id||busy)return;
    if(liked===null){retryAt=0;await check();if(liked===null){say(problem||'Could not reach Spotify. Try again.');return}}
    const want=id,next=!liked;busy=true;liked=next;draw();
    try{const r=await library('',next?'PUT':'DELETE',next?[other||want]:other?[want,other]:[want]);
      if(r&&r.ok)say(next?'Added to Liked Songs':'Removed from Liked Songs');else{liked=!next;draw();say(problem||'Sign in to Spotify first.')}}
    catch(e){liked=!next;draw();say('Could not reach Spotify. Try again.')}
    busy=false};
  let dy=0,seen=Date.now();
  setInterval(()=>{
    b.hidden=!id;if(!id)return;
    if(id!==checked){if(liked!==null){liked=null;draw()}check()}
    else if(Date.now()-seen>30000){seen=Date.now();check()}          // notices likes made in the Spotify app
    const t=document.getElementById('title').getBoundingClientRect(),a=document.getElementById('artist').getBoundingClientRect(),r=b.getBoundingClientRect();
    const d=(t.top+a.bottom)/2-(r.top+r.height/2);if(Math.abs(d)>.7){dy+=d;b.style.translate='0 '+dy.toFixed(1)+'px'}},300)}
addEventListener('DOMContentLoaded',start);
})();

/* ---------- Liquid lyrics like the PC's: see-through letters, a lit rim and a soft shadow, with no filter for Safari to blur ---------- */
addEventListener('DOMContentLoaded',()=>{
  document.body.classList.add('softliquid');
  const s=document.createElement('style'),ink='rgb(var(--ink,255 255 255) / .5)';
  s.textContent='body.liquid.liquid #lyrics .line .w,body.liquid.liquid #lyrics .line.on .w.w{filter:none!important}'+
   'body.liquid.liquid #lyrics .line .l{filter:none;background:none;opacity:var(--a,1);text-shadow:0 -.016em 0 #ffffff6b,0 .014em 0 #ffffff38,0 .06em .12em #00000047}'+
   'body.liquid.liquid #lyrics .line .l:not(.dark){color:'+ink+'!important;-webkit-text-fill-color:'+ink+'!important}'+
   /* the same see-through letters on a word sitting in a highlighter box */
   ['sticker','wipe','marker','flash','plank','hyper'].map(n=>'body.softliquid.liquid.liquid #lyrics.lv[data-look='+n+'] .line .w.w.now .l').join(',')+'{color:rgb(255 255 255 / .7)!important;-webkit-text-fill-color:rgb(255 255 255 / .7)!important}'+
   /* the softer edge on the Glass finish */
   'body.lg-now.lg-now:not(.liquid) .lv .line.on .l,body.lg-all.lg-all:not(.liquid) .lv .line .l{text-shadow:0 -1px 0 #ffffff24,0 0 0 #ffffff47,0 .08em .2em #0005}';
  document.head.append(s)});

/* Underlines and highlights: finish, colour, thickness, transparency, and a clean exit */
(()=>{
function start(){
const L='#lyrics.lv',look=n=>L+'[data-look='+n+'] .line ',ver=n=>L+'[data-v='+n+'] .line ';
/* [selector, height in em] for every underline */
const UNDER=[['pulse','.w.w::after',.14],['slash','.w.w::after',.18],['spring','.w.w::after',.14],['underline','.w.w::after',.11],['swipe','.w.w::after',.16],
  ['twin','.w.w::after',.09],['twin','.w.w::before',.06],['thicken','.w.w::after',.09],['ledge','.w.w::after',.2],['clamp','.w.w::before',.11],['clamp','.w.w::after',.11],
  ['rail','.w.w.now::after',.11],['hyper','.w.w.now::after',.11]].map(([n,s,h])=>[look(n)+s,h]).concat([[ver('pencil')+'.w.w::after',.09]]);
/* [selector, top and bottom inset in em] for every highlighter box */
const BOX=[['sticker',.05],['wipe',.05],['marker',.08],['flash',.06]].map(([n,i])=>[look(n)+'.w.w::before',i])
  .concat([['plank',0],['hyper',0]].map(([n,i])=>[look(n)+'.w.w.now::before',i]),[[ver('bubble')+'.w.w::before',.02]]);
const CHALK=look('chalk')+'.w.w::before';
const DARKTEXT=['sticker','wipe','marker','flash','plank','hyper'].map(n=>look(n)+'.w.w.now .l');

/* leaving: no overshoot, and nothing left behind on words already sung */
const all=UNDER.concat(BOX,[[CHALK]]).map(x=>x[0].replace('.now::','::'));
const gone=all.map(s=>s.replace('.w.w::','.w.w:not(.now)::'));
const exit=document.createElement('style');
exit.textContent=gone.join(',')+'{opacity:0!important;animation:none!important;transition:transform .18s cubic-bezier(.4,0,.2,1),opacity .18s cubic-bezier(.6,0,1,1),clip-path .18s ease!important;transition-delay:0s!important}';
/* Liquid lettering goes on the letters, not the whole word, so boxes and underlines do not swallow the text.
   The iPad draws its own Liquid without this filter (softliquid). */
const DECO=['pulse','slash','spring','underline','swipe','twin','thicken','ledge','clamp','rail','hyper','plank','sticker','wipe','marker','flash','chalk'];
const lq=document.createElement('style'),pre='body.liquid:not(.softliquid) ';
lq.textContent=DECO.map(n=>pre+look(n)+'.w.w').concat(pre+ver('bubble')+'.w.w',pre+ver('pencil')+'.w.w').join(',')+'{filter:none!important}'+
  DECO.map(n=>pre+L+'[data-look='+n+'] .line.on .w.w .l').concat(['bubble','pencil'].map(n=>pre+L+'[data-v='+n+'] .line.on .w.w .l')).join(',')+'{filter:url(#liqsmall)!important}';
const css=document.createElement('style');document.head.append(exit,lq,css);

const DEF={f:'default',h:0,s:0,b:100,own:false,t:0,k:100};
const load=()=>({under:{...DEF,...(store.get('mk_under')||{})},box:{...DEF,...(store.get('mk_box')||{})}});
let set=load(),part='under',saved=store.get('mk_saved')||[];
const rgb=o=>[5,3,1].map(n=>{const k=(n+o.h/60)%6;return Math.round(o.b*2.55*(1-o.s*Math.max(0,Math.min(k,4-k,1))))});
const changed=o=>o.f!=='default'||o.own||o.t>0;
function paint(o,strength){
  const c=o.own?rgb(o).join(' '):'var(--mark,255 255 255)',a=(1-o.t/100)*strength,v=n=>'rgb('+c+' / '+(a*n).toFixed(3)+')',w=n=>'rgb(255 255 255 / '+(n*(1-o.t/100)).toFixed(3)+')';
  if(o.f==='glass')return'background:linear-gradient('+v(.46)+','+v(.3)+')!important;box-shadow:inset 0 1px 0 '+w(.3)+',inset 0 0 0 1px '+w(.12)+'!important';
  if(o.f==='liquid')return'background:linear-gradient(170deg,'+v(.62)+','+v(.24)+' 55%,'+v(.48)+')!important;box-shadow:inset 0 1px 1px '+w(.55)+',inset 0 -1px 1px '+w(.3)+',0 .05em .18em rgb(0 0 0 / .3)!important';
  return'background:'+v(1)+'!important;box-shadow:none!important'}
function render(){
  let out='';const u=set.under,b=set.box,k=u.k/100,g=(b.k-100)/100*.28;
  if(u.k!==100)for(const [s,h] of UNDER)out+=s+'{height:'+(h*k).toFixed(3)+'em!important}';
  if(changed(u))for(const [s] of UNDER)out+=s+'{'+paint(u,1)+'}';
  /* highlighter boxes. With Liquid lyrics, a Default box turns liquid too, so the word on it can be read */
  const boxes=(o,p)=>{const on=s=>p+s;
    /* plank and hyper draw their box on the word itself: move it to a layer that can be styled */
    out+=['plank','hyper'].map(n=>on(look(n)+'.w.w.now')).join(',')+'{background:none!important}';
    out+=['plank','hyper'].map(n=>on(look(n)+'.w.w.now::before')).join(',')+'{content:"";position:absolute;inset:0;z-index:-1;border-radius:.2em;background:rgb(var(--mark,255 255 255));opacity:1!important}';
    for(const [s,i] of BOX){if(b.k!==100)out+=on(s)+'{top:'+(i-g).toFixed(3)+'em!important;bottom:'+(i-g).toFixed(3)+'em!important}';
      if(changed(o))out+=on(s)+'{'+paint(o,s.includes('bubble')?.45:1)+'}'}
    if(b.k!==100)out+=on(CHALK)+'{height:'+(.45*b.k/100).toFixed(3)+'em!important}';
    if(changed(o)){out+=on(CHALK)+'{'+paint(o,1)+'}';
      const [r,gr,bl]=o.own?rgb(o):[255,255,255],light=(.299*r+.587*gr+.114*bl)>140;
      const ink=o.f==='glass'||o.f==='liquid'||o.t>45||!light?'#fff':'#14121a';
      out+=DARKTEXT.map(on).join(',')+'{color:'+ink+'!important;-webkit-text-fill-color:'+ink+'!important}'}};
  if(changed(b)||b.k!==100)boxes(b,'');
  boxes(b.f==='default'?{...b,f:'liquid'}:b,'body.liquid ');
  css.textContent=out}
render();store.watch(()=>{set=load();saved=store.get('mk_saved')||[];render()});

/* ---------- the controls, in the Display tab ---------- */
const size=document.querySelector('[data-range=lsize]');if(!size)return;
const style=document.createElement('style');
style.textContent='#mk{display:flex;flex-direction:column;gap:8px;margin:.6em 0}#mk canvas{display:block;margin:4px auto;width:150px;height:150px;flex:none;border-radius:50%;touch-action:none;cursor:crosshair}#mk .sw{display:flex;gap:8px;justify-content:center;min-height:30px}#mk .sw button{width:30px;height:30px;border-radius:50%;border:1px solid #fff6;padding:0}#mk .btns{display:flex;gap:8px}#mk .btns button{flex:1;padding:.55em;border-radius:40px;background:#ffffff14;font-weight:600}#mk label{display:flex;align-items:center;gap:10px}#mk label input{flex:1;min-width:0}';
document.head.append(style);
const box=document.createElement('div');box.id='mk';
box.innerHTML='<div class="row"><span>Edit</span><div class="seg" id="mkp"><button data-v="under">Underline</button><button data-v="box">Highlight</button></div></div>'+
 '<div class="row"><span>Finish</span><div class="seg" id="mkf"><button data-v="default">Default</button><button data-v="solid">Solid</button><button data-v="glass">Glass</button><button data-v="liquid">Liquid</button></div></div>'+
 '<canvas width="300" height="300"></canvas><label>Brightness<input type="range" data-m="b" min="30" max="100"></label><label>Thickness<input type="range" data-m="k" min="40" max="220" step="5"></label><label>Transparency<input type="range" data-m="t" min="0" max="85"></label>'+
 '<div class="sw"></div><div class="btns"><button id="mksave">Save colour</button><button id="mkdef">Default</button></div>';
size.closest('.row').before(box);
const q=s=>box.querySelector(s),cv=q('canvas'),x=cv.getContext('2d'),g=x.createConicGradient(0,150,150);
for(let i=0;i<=6;i++)g.addColorStop(i/6,'hsl('+i*60+' 100% 50%)');
x.fillStyle=g;x.beginPath();x.arc(150,150,150,0,7);x.fill();
const w=x.createRadialGradient(150,150,0,150,150,150);w.addColorStop(0,'#fff');w.addColorStop(1,'#fff0');x.fillStyle=w;x.fill();
function show(){
  const o=set[part];
  for(const b of q('#mkp').children)b.classList.toggle('sel',b.dataset.v===part);
  for(const b of q('#mkf').children)b.classList.toggle('sel',b.dataset.v===o.f);
  for(const i of box.querySelectorAll('[data-m]'))i.value=o[i.dataset.m];
  const sw=q('.sw');sw.textContent='';
  for(const c of saved){const b=document.createElement('button');b.style.background='rgb('+rgb(c).join(' ')+')';b.onclick=()=>edit({h:c.h,s:c.s,b:c.b,own:true});sw.append(b)}}
function edit(v){Object.assign(set[part],v);store.set('mk_'+part,set[part]);render();show()}
for(const b of q('#mkp').children)b.onclick=()=>{part=b.dataset.v;show()};
for(const b of q('#mkf').children)b.onclick=()=>edit({f:b.dataset.v});
for(const i of box.querySelectorAll('[data-m]'))i.oninput=()=>edit(i.dataset.m==='b'?{b:+i.value,own:true}:{[i.dataset.m]:+i.value});
const pick=e=>{const r=cv.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width*2-1,dy=(e.clientY-r.top)/r.height*2-1;
  edit({h:(Math.atan2(dy,dx)*180/Math.PI+360)%360,s:Math.min(1,Math.hypot(dx,dy)),own:true})};
cv.onpointerdown=e=>{e.preventDefault();e.stopPropagation();cv.setPointerCapture(e.pointerId);pick(e)};
cv.onpointermove=e=>{if(e.buttons)pick(e)};
q('#mksave').onclick=()=>{const o=set[part];if(!o.own)return;saved=[{h:o.h,s:o.s,b:o.b},...saved].slice(0,5);store.set('mk_saved',saved);show()};
q('#mkdef').onclick=()=>edit({...DEF});
show()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
