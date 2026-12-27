'use strict';
/* Add-on: keeps the sung line in place, and swaps the colour controls for three circles.
   It changes nothing in the other files. Delete this file and its line in index.html to undo. */
(()=>{
/* ---------- the sung line stays put: read its position now, not from when the lines were first drawn ---------- */
const P=LyricView.prototype,place=P.place;
P.place=function(instant){const o=this.els[this.at];
  if(o&&!this.solo())this.tops[this.at]=o.div.offsetTop+Math.min(o.div.offsetHeight,this.h*.2)/2;
  place.call(this,instant)};
new ResizeObserver(()=>view.measure()).observe(view.list);      // e.g. a font that arrives late

/* turning the iPad can report the old size at first, so look again shortly after */
matchMedia('(orientation:portrait)').addEventListener('change',()=>setTimeout(()=>dispatchEvent(new Event('resize')),500));

/* ---------- three colour circles. They work the older controls, which are hidden ---------- */
function circles(){
  if(!$('lc')||!$('mk'))return;
  const css=document.createElement('style');
  css.textContent='#lc,#mk{display:none!important}#trio{display:flex;justify-content:space-around;gap:10px;margin:.8em 0}#trio .one{display:flex;flex-direction:column;align-items:center;gap:6px}#trio .wh{position:relative;width:82px;height:82px;border-radius:50%;touch-action:none;cursor:crosshair;background:radial-gradient(closest-side,#fff,#fff0),conic-gradient(from 90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red)}#trio i{position:absolute;width:16px;height:16px;margin:-8px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 4px #000a;pointer-events:none}#trio i[hidden]{display:none}#trio button{font-size:.75em;padding:.3em .9em;border-radius:40px;background:#ffffff14}';
  document.head.append(css);
  const row=document.createElement('div');row.id='trio';$('lc').before(row);
  /* choose a spot on a hidden wheel, as a finger would */
  const press=(wheel,c)=>{const a=c.h*Math.PI/180;
    wheel.getBoundingClientRect=()=>({left:0,top:0,width:2,height:2});wheel.setPointerCapture=()=>{};
    wheel.onpointerdown({preventDefault(){},stopPropagation(){},pointerId:1,clientX:1+Math.cos(a)*c.s,clientY:1+Math.sin(a)*c.s})};
  const part=name=>document.querySelector('#mkp [data-v='+name+']').click();
  const mark=(name,key)=>({
    get:()=>{const o=store.get(key);return o&&o.own?{h:o.h,s:o.s}:null},
    set:c=>{part(name);$('mkdef').click();if(c)press(document.querySelector('#mk canvas'),c)}});
  const lyric={
    get:()=>{const o=store.get('lcolor');return o&&o.on?{h:o.h,s:o.s}:null},
    set:c=>{$('lcdef').click();if(c)press($('lcw'),c)}};
  for(const [label,t] of [['Lyrics',lyric],['Highlight',mark('box','mk_box')],['Underline',mark('under','mk_under')]]){
    t.set(t.get());                       // drop older brightness, fade, thickness and finish choices
    const one=document.createElement('div');one.className='one';
    one.innerHTML='<span>'+label+'</span><div class="wh"><i></i></div><button>Default</button>';row.appendChild(one);
    const wheel=one.querySelector('.wh'),dot=wheel.firstChild;
    const show=()=>{const c=t.get();dot.hidden=!c;if(!c)return;const a=c.h*Math.PI/180;
      dot.style.left=50+Math.cos(a)*c.s*44+'%';dot.style.top=50+Math.sin(a)*c.s*44+'%';
      dot.style.background='hsl('+c.h+' 100% '+(100-c.s*50)+'%)'};
    const pick=e=>{const r=wheel.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
      t.set({h:(Math.atan2(y,x)*180/Math.PI+360)%360,s:Math.min(1,Math.hypot(x,y)/(r.width/2))});show()};
    wheel.onpointerdown=e=>{e.preventDefault();e.stopPropagation();wheel.setPointerCapture(e.pointerId);pick(e);wheel.onpointermove=pick};
    wheel.onpointerup=wheel.onpointercancel=()=>wheel.onpointermove=null;
    one.querySelector('button').onclick=e=>{e.currentTarget.blur();t.set(null);show()};
    show()}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',circles);else circles();
})();
