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
/* 45% until chosen; nothing on Liquid until chosen */
const sideFade=()=>{const v=(store.get('fin_lines')||{}).sf;return v??(liquidOn()?0:45)};
function measureLines(){
  for(const line of document.querySelectorAll('.lv:not(.solo) .line')){
    const key=line.offsetWidth+'x'+line.offsetHeight+line.textContent.length;if(line.dataset.fk===key||!line.offsetWidth)continue;
    const box=line.getBoundingClientRect(),words=[...line.querySelectorAll('.w')].map(w=>w.getBoundingClientRect()).filter(r=>r.width);
    if(!words.length||!box.width)continue;
    const at=x=>Math.min(100,Math.max(0,(x-box.left)/box.width*100)).toFixed(1)+'%';
    line.style.setProperty('--fa',at(Math.min(...words.map(r=>r.left))));line.style.setProperty('--fb',at(Math.max(...words.map(r=>r.right))));line.dataset.fk=key}}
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
  const n={p:45,u:75,np:9,nu:9,...(store.get('fin_lines')||{})},V='html body:not(#_) .lv:not(.solo) .line',op=v=>'{opacity:'+v.toFixed(3)+'!important}';
  /* Solid and Glass: the line being sung is never darker than the lines around it. Liquid keeps its own numbers. */
  const liq=liquidOn(),wait=Math.min(.78,Math.max(.62,1-Math.min(n.p,n.u)/100+.17)),cap=v=>liq?v:Math.min(v,wait-.17);
  out+='html body:not(#_) .lv .line{letter-spacing:0!important}\n'+V+'.past'+op(cap(1-n.p/100));
  [1,.85,.7,.55,.45].forEach((m,i)=>out+=V+'.on'+' ~ .line'.repeat(i+1)+op(cap((1-n.u/100)*m)));
  out+=V+':not(.on) .l:not(.dark){color:rgb(var(--ink,255 255 255))!important;-webkit-text-fill-color:rgb(var(--ink,255 255 255))!important;text-shadow:none!important}';
  /* waiting letters are soft white, and brighten to full white as they are sung (no jump between the two).
     Not !important, so styles that colour the sung word keep their colour. */
  const fill='rgb(var(--ink,255 255 255) / calc('+wait.toFixed(3)+' + '+(1-wait).toFixed(3)+' * (var(--a,.33) - .33) / .67))';
  out+='html body:not(.liquid):not(#_) .lv:not(.solo) .line.on .w .l:not(.dark){color:'+fill+'}';
  /* Glass: the sung line gets a full-strength body */
  out+='html body:not(.liquid):is(.lg-now,.lg-all):not(#_):not(#__) .lv:not(.solo) .line.on .l{opacity:'+(1-l.t/100)+'!important}';
  /* how many lines show before and after the sung one (everything shows while you scroll) */
  const far='html body:not(#_):not(#__):not(#___) .lv:not(.solo):not(.browse) ',gone='{opacity:0!important;pointer-events:none!important}\n';
  if(n.np<9)out+=far+'.line:has('+'~ .line '.repeat(n.np)+'~ .line.on)'+gone;
  if(n.nu<9)out+=far+'.line.on'+' ~ .line'.repeat(n.nu+1)+gone;
  /* earlier and coming lines fade out gently to the right, measured across the words themselves.
     On Liquid it stays off until the slider is moved. */
  const side=sideFade();
  if(side>0){const m='linear-gradient(90deg,#000 var(--fa,0%),rgb(0 0 0 / '+(1-side/100).toFixed(2)+') var(--fb,100%))';
    out+='html body:not(#_) .lv:not(.solo):not(.browse) .line:not(.on){-webkit-mask-image:'+m+';mask-image:'+m+';-webkit-mask-clip:no-clip;mask-clip:no-clip}\n';
    measureLines()}
  const lit=(store.get('fin_lines')||{}).b;
  if(lit&&lit!==100)out+='html body:not(#_):not(#__) .lv .line.on{filter:brightness('+lit/100+')!important}\n';
  /* the word being sung, in styles that colour it */
  const cw=store.get('fin_word')||{};
  if(cw.c||cw.t){const col='rgb('+(cw.c?cw.c.rgb.join(' '):'var(--mark,255 255 255)')+' / '+(1-(cw.t||0)/100).toFixed(2)+')';
    const S='.lv .line .w.w.w.now .l:not(#_):not(#__)';
    out+='html body:not(.liquid) '+S+'{color:'+col+'!important;-webkit-text-fill-color:'+col+'!important;background:none!important}\n';
    out+='html body.liquid '+S+'{'+(cw.c?'--ink:'+cw.c.rgb.join(' ')+';':'')+'opacity:'+(1-(cw.t||0)/100).toFixed(2)+'!important}\n';
    /* the PC's Liquid filter paints everything white, so the sung word gets its own tinted copy of it */
    const src=document.getElementById('liqsmall');
    if(cw.c&&src){let w=document.getElementById('liqword');if(!w){w=src.cloneNode(true);w.id='liqword';src.after(w)}
      const body=w.querySelector('feFlood');body.setAttribute('flood-color','rgb('+cw.c.rgb.join(',')+')');body.setAttribute('flood-opacity','.85');
      const P2='html body.liquid:not(.softliquid):not(#_):not(#__) #lyrics';
      out+=P2+' .line.on .w.w.w.now{filter:url(#liqword)!important}\n';
      out+=['pulse','slash','spring','underline','swipe','twin','thicken','ledge','clamp','rail','hyper','plank','sticker','wipe','marker','flash','chalk'].map(n=>P2+'.lv[data-look='+n+'] .line.on .w.w.w.now .l').join(',')+'{filter:url(#liqword)!important}\n'}}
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
  slider('finlp','Previous lines see-through',0,95)+slider('finlu','Upcoming lines see-through',0,95)+slider('finlb','Current line darker / brighter',30,200)+
  slider('finnp','Previous lines shown',0,9)+slider('finnu','Upcoming lines shown',0,9)+slider('finsf','Side fade on other lines',0,90);
const trio=document.getElementById('trio');if(trio)trio.after(box);else anchor.closest('.row').before(box);
const q=s=>box.querySelector(s);let part='lyrics';
/* lyric finish is the app's own setting, so press its buttons */
const lyricFinish=()=>liquidOn()?'liquid':store.get('lglass')!==false?'glass':'solid';
const pressLyric=f=>{const g=document.querySelector('.seg[data-key=lglass]');
  g.querySelector(f==='liquid'?'.liq':'[data-v='+(f==='glass')+']').click()};
function show(){
  const o=get(part),f=part==='lyrics'?lyricFinish():finish(o),k=q('#fink'),t=q('#fint');
  const word=part==='word';q('#finf').closest('.row').style.display=k.closest('.row').style.display=word?'none':'';
  const n={p:45,u:75,b:100,np:9,nu:9,...(store.get('fin_lines')||{})};
  for(const [id,key] of [['#finnp','np'],['#finnu','nu']]){q(id).step=1;q(id).value=n[key];q(id).nextElementSibling.textContent=n[key]}
  q('#finsf').value=sideFade();q('#finsf').nextElementSibling.textContent=sideFade()+'%';
  for(const [id,key] of [['#finlp','p'],['#finlu','u'],['#finlb','b']]){q(id).value=n[key];q(id).nextElementSibling.textContent=n[key]+'%'}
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
for(const [id,key] of [['#finlp','p'],['#finlu','u'],['#finlb','b'],['#finnp','np'],['#finnu','nu'],['#finsf','sf']])q(id).oninput=e=>{store.set('fin_lines',{p:45,u:75,...(store.get('fin_lines')||{}),[key]:+e.target.value});render();show()};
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

/* iPad and iPhone Liquid: the PC's lit glass built from three crisp copies of each letter (no filter for Safari to blur):
   a white one for the top rim, a soft white one for the bottom rim, and the see-through looking body between them */
if(document.querySelector('script[src^="web.js"]'))(()=>{
  const body=n=>'color-mix(in srgb,rgb(var(--ink,255 255 255)) '+n+'%,#26262b)';
  const L='html body.liquid:not(#_) #lyrics .line.on .w .l:not(.dark)',C='html body.clock-liquid:not(#_) #bigclock #bctime';
  const base='position:relative;background:none!important;-webkit-background-clip:border-box!important;background-clip:border-box!important;color:#fff!important;-webkit-text-fill-color:#fff!important;text-shadow:none!important;padding:0!important;margin:0!important';
  const copy='content:attr(data-ch);position:absolute;left:-.15em;top:-.3em;width:100%;padding:.3em .15em;pointer-events:none;';
  const layers=s=>s+'::before{'+copy+'translate:.016em .026em;color:#ffffffb8;-webkit-text-fill-color:#ffffffb8}'+
    s+'::after{'+copy+'translate:.008em .013em;background:linear-gradient(180deg,'+body(74)+' calc(.3em + (100% - .6em) * 0.15),'+body(52)+' calc(.3em + (100% - .6em) * 0.48),'+body(56)+' calc(.3em + (100% - .6em) * 0.68),'+body(78)+' calc(.3em + (100% - .6em) * 0.90));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}';
  const css=document.createElement('style');
  css.textContent=L+'{'+base+';filter:drop-shadow(0 .06em .08em rgb(0 0 0 / .4))!important}'+layers(L)+
    C+'{'+base+';filter:drop-shadow(0 .04em .07em rgb(0 0 0 / .4))!important}'+
    C+'::before{'+copy+'color:#fff;-webkit-text-fill-color:#fff;-webkit-text-stroke:.03em rgb(255 255 255 / .85)}'+
    C+'::after{'+copy+'-webkit-text-stroke:0;background:linear-gradient(180deg,'+body(82)+' calc(.3em + (100% - .6em) * 0.08),'+body(56)+' calc(.3em + (100% - .6em) * 0.45),'+body(58)+' calc(.3em + (100% - .6em) * 0.68),'+body(80)+' calc(.3em + (100% - .6em) * 0.96));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}'+
    'body.liquid #lyrics.lv[data-look=surge] .line .w.w.now .l:not(#_):not(#__){--ink:var(--mark,255 255 255)}';
  document.head.append(css);
  const tag=()=>{for(const e of document.querySelectorAll('#lyrics .line.on .l:not([data-ch])'))e.dataset.ch=e.textContent;
    const c=document.getElementById('bctime');if(c&&c.dataset.ch!==c.textContent)c.dataset.ch=c.textContent};
  setInterval(tag,120);tag()})();

/* the cover and player keep their size even when the picture file is small */
{const s=document.createElement('style');s.textContent='#side{grid-template-columns:minmax(0,1fr)!important}';document.head.append(s)}

/* a long song name glides to its end and back */
(()=>{
  const t=document.getElementById('title');if(!t)return;
  const s=document.createElement('style');s.textContent='html body:not(#_) #deck #title{overflow:hidden!important;white-space:nowrap!important;text-overflow:clip!important;display:block;min-width:0}#title .mq{display:inline-block;vertical-align:top;white-space:nowrap}';document.head.append(s);
  let was='',run=null;
  setInterval(()=>{
    let m=t.querySelector('.mq');
    if(!m){m=document.createElement('span');m.className='mq';m.textContent=t.textContent;t.textContent='';t.append(m)}
    const over=m.offsetWidth-t.clientWidth,now=m.textContent+'|'+(over>1?Math.round(over):0);
    if(now===was&&m.isConnected&&(over<=1||(run&&run.effect.target===m)))return;
    was=now;if(run)run.cancel();run=null;if(over<=1)return;
    const move=Math.max(3000,over*40),wait=2000,all=2*(move+wait),end='translateX('+(-over-4)+'px)',ease='cubic-bezier(.4,0,.6,1)';
    run=m.animate([{transform:'translateX(0)',offset:0},{transform:'translateX(0)',offset:wait/all,easing:ease},{transform:end,offset:(wait+move)/all},
      {transform:end,offset:(2*wait+move)/all,easing:ease},{transform:'translateX(0)',offset:1}],{duration:all,iterations:Infinity})},400);
})();

/* iPad and iPhone: smaller song name and artist; date and clock placed separately with and without lyrics */
if(document.querySelector('script[src^="web.js"]'))(()=>{
  const css=document.createElement('style'),base=document.createElement('style');
  document.head.append(base,css);
  base.textContent='#deck #title{zoom:.79}#deck #artist{zoom:.74}';        // fixed in CSS, so it cannot jump
  const get=()=>({d:0,c:0,h:0,g:0,...(store.get('fin_clock')||{})});
  const apply=()=>{const v=get(),on='html body:not(.cover):not(#_) ',off='html body.cover:not(#_) ';
    css.textContent=on+'#bcdate{position:relative;top:'+v.d+'vh}'+on+'#bctime{position:relative;top:'+v.c+'vh}'+
      off+'#bigclock{position:relative;top:'+v.h+'vh}'+(v.g?off+'#bigclock{column-gap:'+Math.max(0,1.05+v.g)+'em!important}':'')};
  apply();
  const add=()=>{const box=document.getElementById('fin');if(!box)return;
    for(const [key,name,min,max] of [['d','Date (lyrics)',-6,6],['c','Clock (lyrics)',-6,6],['h','Clock (no lyrics)',-10,10],['g','Date gap (no lyrics)',-1,4]]){
      const row=document.createElement('div');row.className='row';row.innerHTML='<span>'+name+'</span><input type="range" min="'+min+'" max="'+max+'" step="0.05"><output></output>';box.append(row);
      const i=row.querySelector('input'),o=row.querySelector('output');
      const show=()=>{const n=get()[key];i.value=n;o.textContent=(n>0?'+':'')+(+n.toFixed(1))};
      i.oninput=()=>{store.set('fin_clock',{...get(),[key]:+i.value});apply();show()};show()}};
  const later=()=>setTimeout(add,300);if(document.readyState==='complete')later();else addEventListener('load',later);
})();

/* long sliders on their own line, the title stops before the Liked tick, and soft edges while it scrolls */
(()=>{
  const s=document.createElement('style');
  s.textContent='#sheet .row:has(input[type=range]){flex-wrap:wrap}html body:not(#_) #sheet .row input[type=range]{order:3;flex:1 0 100%;width:100%;margin:8px 0 4px}';
  document.head.append(s);
  const t=document.getElementById('title');if(!t)return;
  setInterval(()=>{
    const b=document.getElementById('like'),deck=document.getElementById('deck');let gap=0;
    if(b&&!b.hidden&&deck){const r=b.getBoundingClientRect(),d=deck.getBoundingClientRect();if(r.width&&r.left>d.left+d.width/2&&r.left<d.right)gap=Math.ceil(d.right-r.left+10)}
    const mid=getComputedStyle(t).textAlign==='center';
    const px=(gap/(parseFloat(getComputedStyle(t).zoom)||1)).toFixed(1)+'px';      // margins shrink with the title
    t.style.setProperty('margin-right',px,'important');t.style.setProperty('margin-left',mid?px:'0px','important')},200);
  const fade=()=>{const m=t.querySelector('.mq');let mask='none';
    if(m){const over=m.offsetWidth-t.clientWidth;
      if(over>1){const tf=getComputedStyle(m).transform,x=tf==='none'?0:new DOMMatrix(tf).m41;
        const l=Math.min(24,Math.max(0,-x)).toFixed(1),r=Math.min(24,Math.max(0,over+4+x)).toFixed(1);
        mask='linear-gradient(90deg,transparent 0,#000 '+l+'px,#000 calc(100% - '+r+'px),transparent 100%)'}}
    if(t.dataset.mask!==mask){t.dataset.mask=mask;t.style.webkitMaskImage=t.style.maskImage=mask}
    requestAnimationFrame(fade)};
  fade();
})();

/* iPad and iPhone: title and artist as they are, or as they look on the PC (same Inter letters, heavier and softer grey) */
if(document.querySelector('script[src^="web.js"]'))(()=>{
  const css=document.createElement('style'),p='html body.pcfont:not(#_) #deck ';
  css.textContent=p+'#title,'+p+'#artist{font-family:Inter,sans-serif!important;font-weight:600!important;opacity:1!important}'+
    p+'#title{color:#a8a8a8!important;-webkit-text-stroke:.014em currentColor}'+p+'#artist{color:#929292!important;-webkit-text-stroke:.008em currentColor}';
  document.head.append(css);
  const add=()=>{const at=document.getElementById('clockrow');if(!at)return;
    const row=document.createElement('div');row.className='row';row.innerHTML='<span>Title and artist font</span><div class="seg"><button>Current</button><button>PC</button></div>';at.before(row);
    const show=()=>{const pc=store.get('pcfont')===true;document.body.classList.toggle('pcfont',pc);row.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('sel',i===(pc?1:0)))};
    row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{store.set('pcfont',i===1);show()});show()};
  const later=()=>setTimeout(add,350);if(document.readyState==='complete')later();else addEventListener('load',later);
})();

/* iPad on its side with the clock off: the cover and player move up into its space */
if(document.querySelector('script[src^="web.js"]')){
  const s=document.createElement('style');
  s.textContent='@media(orientation:landscape) and (min-height:501px){html body.pad:not(.bigclock):not(.cover) #side>#artwrap,html body.pad:not(.bigclock):not(.cover) #side>#deck{position:relative;top:-9vh}}';
  document.head.append(s)}

/* player buttons: the round highlight shows only while a finger or the mouse is holding the button */
(()=>{
  const css=document.createElement('style');
  css.textContent='html body:not(#_) #ctl button{-webkit-tap-highlight-color:transparent;outline:none}html body:not(#_) #ctl button:hover{background:transparent!important}html body:not(#_):not(#__) #ctl button.held{background:#ffffff1f!important}';
  document.head.append(css);
  let held=null,since=0;
  const release=()=>{const b=held;if(!b)return;held=null;setTimeout(()=>{if(held!==b)b.classList.remove('held')},Math.max(0,130-(performance.now()-since)))};
  document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('#ctl button');if(!b)return;release();held=b;since=performance.now();b.classList.add('held')},true);
  for(const t of ['pointerup','pointercancel','dragend'])document.addEventListener(t,release,true);
  addEventListener('blur',release);
})();
