'use strict';
/* Right-click, or hold and let go, to send a style or font to a spot on page 1. Play and pause answer at once. */
(()=>{
const box=document.createElement('div');box.id='spots';box.hidden=true;$('sheet').appendChild(box);
const label=(k,n)=>k==='styles'?styleName(n):cap(n);
const add=(html,cls,fn)=>{const b=document.createElement('button');b.className=cls;b.innerHTML=html;b.onclick=fn;box.appendChild(b)};
function open(k,name){
  box.textContent='';const p=document.createElement('p');p.textContent='Move '+label(k,name)+' to page 1, spot:';box.appendChild(p);
  const list=orderOf(k);
  for(let i=0;i<Math.min(PER,list.length);i++)add('<b>'+(i+1)+'</b><small></small>','',()=>{move(k,name,i);box.hidden=true;build(k,0)});
  box.querySelectorAll('small').forEach((s,i)=>s.textContent=label(k,list[i]));
  add('Cancel','wide',()=>box.hidden=true);box.hidden=false}
for(const k of ['styles','fonts']){
  const t=$(k);let d=null,skip=0,finger=false;
  t.addEventListener('pointerdown',e=>{const b=e.target.closest('button');finger=e.pointerType!=='mouse';d=b&&finger?{b,x:e.clientX,y:e.clientY,t:performance.now()}:null},true);
  addEventListener('pointerup',e=>{if(d&&!editing&&performance.now()-d.t>450&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<7){skip=performance.now();open(k,d.b.dataset.v)}d=null},true);
  addEventListener('pointercancel',()=>d=null,true);
  t.addEventListener('click',e=>{if(performance.now()-skip<400){e.stopPropagation();e.preventDefault()}},true);
  t.addEventListener('contextmenu',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();if(!finger&&!editing)open(k,b.dataset.v)})}
$('more').addEventListener('click',()=>box.hidden=true);
document.querySelector('#sheet .hint').textContent='Tap to pick. Hold and let go (or right-click) to choose a spot on page 1. Hold and drag to move.';

/* Liquid finish, next to Glass and Solid */
const segs=[...document.querySelectorAll('.seg[data-key=lglass]')];
const paintSegs=()=>{const on=store.get('liquid')===true;document.body.classList.toggle('liquid',on);
  for(const g of segs){const l=g.querySelector('.liq');l.classList.toggle('sel',on);if(on)g.querySelectorAll('button:not(.liq)').forEach(b=>b.classList.remove('sel'))}};
for(const g of segs){const b=document.createElement('button');b.className='liq';b.textContent='Liquid';g.appendChild(b);
  g.querySelectorAll('button:not(.liq)').forEach(x=>x.addEventListener('click',()=>{store.set('liquid',false);paintSegs()}));
  b.onclick=()=>{g.querySelector('[data-v=true]').click();store.set('liquid',true);paintSegs()}}
paintSegs();
/* clock size and font (iPad) */
if(Math.min(screen.width,screen.height)>=500){
  let after=$('clockrow');
  const row=(name,el)=>{const r=document.createElement('div');r.className='row';const s=document.createElement('span');s.textContent=name;r.append(s,el);after.after(r);after=r};
  for(const [key,name,v] of [['ch','Clock height','--ch'],['cw','Clock width','--cw']]){
    const i=document.createElement('input');i.type='range';i.min=60;i.max=140;i.step=2;i.value=store.get(key)||100;
    const set=()=>document.body.style.setProperty(v,i.value/100);set();i.oninput=()=>{set();store.set(key,+i.value)};row(name,i)}
  const f=document.createElement('select');for(const n of ['Default',...Object.keys(FONTS)])f.add(new Option(n,n));
  f.value=store.get('clockfont')||'Default';
  const use=()=>{const x=FONTS[f.value];x?document.body.style.setProperty('--clockfont',x):document.body.style.removeProperty('--clockfont')};
  f.onchange=()=>{store.set('clockfont',f.value);use()};use();row('Clock font',f)}
})();
