'use strict';
/* Thickness, transparency and finish for lyrics, highlight and underline, each on its own */
(()=>{
function start(){
const P='html body:not(#_) ',look=n=>'#lyrics.lv[data-look='+n+'] .line ',ver=n=>'#lyrics.lv[data-v='+n+'] .line ';
const UNDER=[['pulse','.w.w::after',.14],['slash','.w.w::after',.18],['spring','.w.w::after',.14],['underline','.w.w::after',.11],['swipe','.w.w::after',.16],
  ['twin','.w.w::after',.09],['twin','.w.w::before',.06],['thicken','.w.w::after',.09],['ledge','.w.w::after',.2],['clamp','.w.w::before',.11],['clamp','.w.w::after',.11],
  ['rail','.w.w.now::after',.11],['hyper','.w.w.now::after',.11]].map(([n,s,h])=>[look(n)+s,h]).concat([[ver('pencil')+'.w.w::after',.09]]);
const BOX=[['sticker',.05],['wipe',.05],['marker',.08],['flash',.06]].map(([n,i])=>[look(n)+'.w.w::before',i])
  .concat([['plank',0],['hyper',0]].map(([n,i])=>[look(n)+'.w.w.now::before',i]),[[ver('bubble')+'.w.w::before',.02]]);
const CHALK=look('chalk')+'.w.w::before';
const css=document.createElement('style');document.head.append(css);
const DEF={f:'',k:100,t:0,y:0},get=p=>({...DEF,...(store.get('fin_'+p)||{})});
const rgb=o=>[5,3,1].map(n=>{const k=(n+o.h/60)%6;return Math.round(255*(1-o.s*Math.max(0,Math.min(k,4-k,1))))});
const colour=p=>{const o=store.get('mk_'+p);return o&&o.own?rgb(o):null};
const liquidOn=()=>store.get('liquid')===true;
const finish=o=>o.f||(liquidOn()?'liquid':'solid');
function paint(o,part,strength){
  const own=colour(part),c=own?own.join(' '):'var(--mark,255 255 255)',a=1-o.t/100,v=n=>'rgb('+c+' / '+(a*n*strength).toFixed(3)+')',w=n=>'rgb(255 255 255 / '+(a*n).toFixed(3)+')',f=finish(o);
  if(f==='glass')return'background:linear-gradient('+v(.46)+','+v(.3)+')!important;box-shadow:inset 0 1px 0 '+w(.35)+',inset 0 0 0 1px '+w(.16)+'!important';
  if(f==='liquid')return'background:linear-gradient(170deg,'+v(.62)+','+v(.22)+' 55%,'+v(.5)+')!important;box-shadow:inset 0 1px 1px '+w(.6)+',inset 0 -1px 1px '+w(.35)+',0 .05em .18em rgb(0 0 0 / '+(.3*a).toFixed(2)+')!important';
  return'background:'+v(1)+'!important;box-shadow:none!important'}
const touched=o=>o.f||o.k!==100||o.t>0;
function render(){
  let out='';const rule=(s,body)=>out+=P+s+'{'+body+'}\n';
  const l=get('lyrics'),u=get('under'),b=get('box');
  if(l.k>0&&l.k!==100)rule('.lv .line .w .l','-webkit-text-stroke:'+((l.k-100)*.00025).toFixed(4)+'em currentColor!important');
  if(l.t>0)rule('.lv .line .w .l','opacity:'+(1-l.t/100)+'!important');
  if(touched(u))for(const [s,h] of UNDER)rule(s,'height:'+(h*u.k/100).toFixed(3)+'em!important;'+paint(u,'under',1));
  if(u.y)for(const [s] of UNDER)rule(s,'translate:0 '+(u.y/100).toFixed(2)+'em!important');
  if(touched(b)){
    for(const n of ['plank','hyper']){rule(look(n)+'.w.w.now','background:none!important');
      rule(look(n)+'.w.w.now::before','content:"";position:absolute;inset:0;z-index:-1;border-radius:.2em;opacity:1')}
    const grow=(b.k-100)/100*.28;
    for(const [s,i] of BOX)rule(s,'top:'+(i-grow).toFixed(3)+'em!important;bottom:'+(i-grow).toFixed(3)+'em!important;'+paint(b,'box',s.includes('bubble')?.45:1));
    rule(CHALK,'height:'+(.45*b.k/100).toFixed(3)+'em!important;'+paint(b,'box',1));
    const c=colour('box')||[255,255,255],light=.299*c[0]+.587*c[1]+.114*c[2]>140;
    const ink=finish(b)!=='solid'||b.t>45||!light?'#fff':'#14121a';
    for(const n of ['sticker','wipe','marker','flash','plank','hyper'])rule(look(n)+'.w.w.now .l','color:'+ink+'!important;-webkit-text-fill-color:'+ink+'!important')}
  /* other lines fade as a whole and their letters are solid, so see-through letters never stack on each other */
  const n={p:45,u:75,...(store.get('fin_lines')||{})},V='html body:not(#_) .lv:not(.solo) .line',op=v=>'{opacity:'+v.toFixed(3)+'!important}';
  out+='html body:not(#_) .lv .line{letter-spacing:0!important}\n'+V+'.past'+op(1-n.p/100);
  [1,.85,.7,.55,.45].forEach((m,i)=>out+=V+'.on'+' ~ .line'.repeat(i+1)+op((1-n.u/100)*m));
  out+=V+':not(.on) .l:not(.dark){color:rgb(var(--ink,255 255 255))!important;-webkit-text-fill-color:rgb(var(--ink,255 255 255))!important;text-shadow:none!important}';
  const dim='color-mix(in srgb,rgb(var(--ink,255 255 255)) 40%,#2a2a2a)';
  out+='html body:not(.liquid):not(#_) .lv:not(.solo) .line.on .w:not(.now) .l:not(.lit):not(.dark){color:'+dim+'!important;-webkit-text-fill-color:'+dim+'!important;text-shadow:none!important}';
  /* the word being sung, in styles that colour it */
  const cw=store.get('fin_word')||{};
  if(cw.c||cw.t){const col='rgb('+(cw.c?cw.c.rgb.join(' '):'var(--mark,255 255 255)')+' / '+(1-(cw.t||0)/100).toFixed(2)+')';
    rule('.lv .line .w.w.w.now .l','color:'+col+'!important;-webkit-text-fill-color:'+col+'!important;background:none!important')}
  if(out!==css.textContent)css.textContent=out}
render();
/* the colour circles and other windows save on their own, so look again regularly */
setInterval(render,400);

const anchor=document.querySelector('[data-range=lsize]');if(!anchor)return;       // the notch has no menu
const sheet=document.createElement('style');
sheet.textContent='#fin{display:flex;flex-direction:column;gap:8px;margin:.8em 0}#fin input{flex:1;min-width:0;margin-left:12px;touch-action:pan-y}#finp{display:grid;grid-template-columns:1fr 1fr}#fin output{width:3.6em;text-align:right;font-size:.8em}';
document.head.append(sheet);
const box=document.createElement('div');box.id='fin';
const seg=(id,list)=>'<div class="seg" id="'+id+'">'+list.map(([v,n])=>'<button data-v="'+v+'">'+n+'</button>').join('')+'</div>';
const slider=(id,name,min,max)=>'<div class="row"><span>'+name+'</span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="5"><output></output></div>';
box.innerHTML='<div class="row"><span>Change</span>'+seg('finp',[['lyrics','Lyrics'],['box','Highlight'],['under','Underline'],['word','Word']])+'</div>'+
  '<div class="row"><span>Finish</span>'+seg('finf',[['glass','Glass'],['solid','Solid'],['liquid','Liquid']])+'</div>'+
  slider('fink','Thickness',40,300)+slider('fint','Transparency',0,90)+slider('finy','Up / down',-30,30)+'<div class="row"><span></span><div class="seg"><button id="finr">Reset this one</button></div></div>'+
  slider('finlp','Previous lines see-through',0,95)+slider('finlu','Upcoming lines see-through',0,95);
const trio=document.getElementById('trio');if(trio)trio.after(box);else anchor.closest('.row').before(box);
const q=s=>box.querySelector(s);let part='lyrics';
/* lyric finish is the app's own setting, so press its buttons */
const lyricFinish=()=>liquidOn()?'liquid':store.get('lglass')!==false?'glass':'solid';
const pressLyric=f=>{const g=document.querySelector('.seg[data-key=lglass]');
  g.querySelector(f==='liquid'?'.liq':'[data-v='+(f==='glass')+']').click()};
function show(){
  const o=get(part),f=part==='lyrics'?lyricFinish():finish(o),k=q('#fink'),t=q('#fint');
  const word=part==='word';q('#finf').closest('.row').style.display=k.closest('.row').style.display=word?'none':'';
  const n={p:45,u:75,...(store.get('fin_lines')||{})};
  for(const [id,key] of [['#finlp','p'],['#finlu','u']]){q(id).value=n[key];q(id).nextElementSibling.textContent=n[key]+'%'}
  for(const b of q('#finp').children)b.classList.toggle('sel',b.dataset.v===part);
  for(const b of q('#finf').children)b.classList.toggle('sel',b.dataset.v===f);
  k.min=part==='lyrics'?100:40;k.value=o.k;t.value=o.t;
  const y=q('#finy');y.step=2;y.closest('.row').style.display=part==='under'?'':'none';y.value=o.y;
  y.nextElementSibling.textContent=o.y?Math.abs(o.y)+(o.y<0?' up':' down'):'0';
  k.nextElementSibling.textContent=o.k+'%';t.nextElementSibling.textContent=o.t+'%'}
const save=v=>{store.set('fin_'+part,{...get(part),...v});render();show()};
for(const b of q('#finp').children)b.onclick=()=>{part=b.dataset.v;show()};
for(const b of q('#finf').children)b.onclick=()=>{if(part==='lyrics'){pressLyric(b.dataset.v);render();show()}else save({f:b.dataset.v})};
q('#fink').oninput=e=>save({k:+e.target.value});
q('#fint').oninput=e=>save({t:+e.target.value});
q('#finy').oninput=e=>save({y:+e.target.value});
for(const [id,key] of [['#finlp','p'],['#finlu','u']])q(id).oninput=e=>{store.set('fin_lines',{p:45,u:75,...(store.get('fin_lines')||{}),[key]:+e.target.value});render();show()};
q('#finr').onclick=()=>save({...DEF});
show();
if(trio){
  trio.style.flexWrap='wrap';
  const one=document.createElement('div');one.className='one';
  one.innerHTML='<span>Current word</span><div class="wh"><i></i></div><button>Default</button>';trio.append(one);
  const wheel=one.querySelector('.wh'),dot=wheel.firstChild;
  wheel.style.background='radial-gradient(closest-side,#fff,#fff0),conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)';
  const toRgb=(h,s)=>[5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round(255*(1-s*Math.max(0,Math.min(k,4-k,1))))});
  const draw=()=>{const c=(store.get('fin_word')||{}).c;dot.hidden=!c;if(!c)return;const a=c.h*Math.PI/180;
    dot.style.left=50+Math.sin(a)*c.s*44+'%';dot.style.top=50-Math.cos(a)*c.s*44+'%';dot.style.background='rgb('+c.rgb+')'};
  const set=c=>{store.set('fin_word',{...(store.get('fin_word')||{}),c});render();draw()};
  const pick=e=>{const r=wheel.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,
    h=(Math.atan2(x,-y)*180/Math.PI+360)%360,s=Math.min(1,Math.hypot(x,y)/(r.width/2));set({h,s,rgb:toRgb(h,s)})};
  wheel.onpointerdown=e=>{e.preventDefault();e.stopPropagation();wheel.setPointerCapture(e.pointerId);pick(e);wheel.onpointermove=pick};
  wheel.onpointerup=wheel.onpointercancel=()=>wheel.onpointermove=null;
  one.querySelector('button').onclick=()=>set(null);
  draw()}
}
if(document.readyState==='complete')start();else addEventListener('load',start);
})();

/* up to five saved colours under each colour circle */
(()=>{
function start(){
  const css=document.createElement('style');
  css.textContent='#trio .sv{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;max-width:96px}#trio .sv button{width:24px;height:24px;padding:0;border-radius:50%;border:1px solid #fff8;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}#trio .sv button.txt{width:auto;border-radius:20px;padding:0 8px;font-size:.7em;background:#ffffff22}';
  document.head.append(css);
  document.querySelectorAll('#trio .one').forEach(one=>{
    const name=one.firstChild.textContent,wheel=one.querySelector('.wh'),dot=wheel.firstChild,key='sav_'+name;
    const save=document.createElement('button'),row=document.createElement('div');save.textContent='Save';row.className='sv';one.append(save,row);
    const use=c=>{const r=wheel.getBoundingClientRect(),cap=wheel.setPointerCapture;wheel.setPointerCapture=()=>{};
      wheel.onpointerdown({preventDefault(){},stopPropagation(){},pointerId:1,clientX:r.left+r.width*(.5+(c.x-50)/88),clientY:r.top+r.height*(.5+(c.y-50)/88)});
      wheel.onpointerup();wheel.setPointerCapture=cap};
    const draw=()=>{row.textContent='';for(const c of store.get(key)||[]){const b=document.createElement('button');b.style.background=c.bg;let t,held=false;const stop=()=>clearTimeout(t);
      const ask=()=>{if(held)return;held=true;stop();row.querySelectorAll('.txt').forEach(x=>x.remove());
        for(const [label,act] of [['Delete',()=>store.set(key,(store.get(key)||[]).filter(o=>o.bg!==c.bg))],['Cancel',()=>{}]]){
          const x=document.createElement('button');x.className='txt';x.textContent=label;x.onclick=()=>{act();draw()};row.append(x)}};
      b.onpointerdown=()=>{held=false;t=setTimeout(ask,500)};b.onpointerup=b.onpointerleave=b.onpointercancel=stop;
      b.oncontextmenu=e=>{e.preventDefault();ask()};b.onclick=()=>{if(!held)use(c)};row.append(b)}};
    save.onclick=()=>{if(dot.hidden)return;const c={x:parseFloat(dot.style.left),y:parseFloat(dot.style.top),bg:dot.style.backgroundColor};
      store.set(key,[c,...(store.get(key)||[]).filter(o=>o.bg!==c.bg)].slice(0,5));draw()};
    draw()})}
const later=()=>setTimeout(start,300);
if(document.readyState==='complete')later();else addEventListener('load',later);
})();

/* iPad and iPhone only */
if(document.querySelector('script[src^="web.js"]')){
  const css=document.createElement('style');
  css.textContent='@media (orientation:landscape){body.pad.bigclock:not(.cover) #side>#bigclock{position:relative;top:1.6vh}}';
  document.head.append(css);
  $('rep').onclick=e=>{e.currentTarget.blur();command('repeat')};
}

/* iPad and iPhone Liquid, matched to the PC. Safari blurs the PC's SVG filter, so the same lit glass is painted into the letters */
if(document.querySelector('script[src^="web.js"]'))(()=>{
  const glass=c=>'linear-gradient(180deg,rgb('+c+' / .7) 20%,rgb('+c+' / .48) 45%,rgb('+c+' / .46) 65%,rgb('+c+' / .74) 88%)';
  const clip=c=>'background:'+glass(c)+'!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important';
  const L='html body.liquid:not(#_) #lyrics .line',C='html body.clock-liquid:not(#_) #side #bctime,html body.clock-liquid:not(#_) #bigclock #bctime';
  const css=document.createElement('style');
  css.textContent=
    L+' .l{background:none!important;color:rgb(var(--ink,255 255 255))!important;-webkit-text-fill-color:rgb(var(--ink,255 255 255))!important;text-shadow:none!important;filter:none!important}'+
    L+'.on .w .l:not(.dark){'+clip('var(--ink,255 255 255)')+';padding:.14em .05em;margin:0 -.05em;filter:drop-shadow(-.012em -.018em 0 rgb(255 255 255 / .95)) drop-shadow(.01em .014em 0 rgb(255 255 255 / .6)) drop-shadow(0 .07em .09em rgb(0 0 0 / .4))!important}'+
    C+'{'+clip('255 255 255')+';filter:drop-shadow(-.01em -.012em 0 rgb(255 255 255 / .95)) drop-shadow(.008em .01em 0 rgb(255 255 255 / .6)) drop-shadow(0 .05em .08em rgb(0 0 0 / .4))!important}';
  document.head.append(css)})();

/* the cover and player keep their size even when the picture file is small */
{const s=document.createElement('style');s.textContent='#side{grid-template-columns:minmax(0,1fr)!important}';document.head.append(s)}

/* iPad and iPhone: smaller song name and artist, and the date and clock move up or down on their own */
if(document.querySelector('script[src^="web.js"]'))(()=>{
  const css=document.createElement('style'),base=document.createElement('style');
  base.textContent='#deck #title{zoom:.82}#deck #artist{zoom:.9}';document.head.append(base,css);
  const get=()=>({d:0,c:0,...(store.get('fin_clock')||{})});
  const apply=()=>{const v=get();css.textContent='html body:not(#_) #bcdate{position:relative;top:'+v.d+'vh}html body:not(#_) #bctime{position:relative;top:'+v.c+'vh}'};
  apply();
  const add=()=>{const box=document.getElementById('fin');if(!box)return;
    for(const [key,name] of [['d','Date up / down'],['c','Clock up / down']]){
      const row=document.createElement('div');row.className='row';row.innerHTML='<span>'+name+'</span><input type="range" min="-6" max="6" step="0.25"><output></output>';box.append(row);
      const i=row.querySelector('input'),o=row.querySelector('output');
      const show=()=>{const n=get()[key];i.value=n;o.textContent=n?Math.abs(n)+(n<0?' up':' down'):'0'};
      i.oninput=()=>{store.set('fin_clock',{...get(),[key]:+i.value});apply();show()};show()}};
  const later=()=>setTimeout(add,300);if(document.readyState==='complete')later();else addEventListener('load',later);
})();
