'use strict';
/* Apple clock faces and finishes; the clock and player glide when lyrics come and go */
(()=>{
const APPLE={'SF Rounded':['ui-rounded,-apple-system',700],'SF Pro':['-apple-system,system-ui',700],'SF Thin':['-apple-system,system-ui',200],'New York':['ui-serif,"New York",serif',600],'SF Mono':['ui-monospace,Menlo',600]};
const sel=document.querySelector('#sheet select');
if(sel){
  sel.textContent='';for(const n in APPLE)sel.add(new Option(n,n));
  sel.value=APPLE[store.get('appleclock')]?store.get('appleclock'):'SF Rounded';
  const use=()=>{const [f,w]=APPLE[sel.value];document.body.style.setProperty('--clockfont',f);document.body.style.setProperty('--clockwt',w)};
  sel.onchange=()=>{store.set('appleclock',sel.value);use()};use();
  const row=document.createElement('div');row.className='row';row.innerHTML='<span>Clock finish</span><div class="seg"></div>';
  const show=v=>{for(const k of ['glass','liquid'])document.body.classList.toggle('clock-'+k,v===k);for(const b of row.querySelectorAll('button'))b.classList.toggle('sel',b.textContent.toLowerCase()===v)};
  for(const n of ['Solid','Glass','Liquid']){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{store.set('clockfin',n.toLowerCase());show(n.toLowerCase())};row.querySelector('.seg').appendChild(b)}
  sel.closest('.row').after(row);show(store.get('clockfin')||'solid')}

const parts=['bctime','artwrap','deck'].map($);let was=[],cover=document.body.classList.contains('cover'),busy=false;
const measure=()=>parts.map(e=>e.getBoundingClientRect());
setInterval(()=>{if(!busy)was=measure()},250);
new MutationObserver(()=>{
  const c=document.body.classList.contains('cover');if(c===cover)return;cover=c;
  const now=measure();busy=true;
  parts.forEach((e,i)=>{const a=was[i],b=now[i];if(!a||!a.width||!b.width)return;
    const el=i?e:$('bigclock'),r=el.getBoundingClientRect(),k=i===0?a.height/b.height:i===1?a.width/b.width:1;
    const ox=b.left+b.width/2-r.left,oy=b.top+b.height/2-r.top,dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2;
    el.animate([{transformOrigin:ox+'px '+oy+'px',translate:dx+'px '+dy+'px',scale:k},{transformOrigin:ox+'px '+oy+'px',translate:'0px 0px',scale:1}],{duration:550,easing:'cubic-bezier(.32,.72,0,1)'})});
  setTimeout(()=>{busy=false;was=measure()},600)
}).observe(document.body,{attributes:true,attributeFilter:['class']});

/* which way an underline leaves */
{const row=document.createElement('div');row.className='row';row.innerHTML='<span>Underline retracts</span><div class="seg"></div>';
 const set=v=>{for(const [k,b] of list){document.body.classList.toggle('ret-'+k,k===v);b.classList.toggle('sel',k===v)}};
 const list=[['left','Left'],['right','Right'],['in','In'],['out','Out']].map(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{store.set('retract',k);set(k)};row.querySelector('.seg').appendChild(b);return[k,b]});
 document.querySelector('[data-range=lsize]').closest('.row').before(row);set(store.get('retract')||'left')}

/* draw the digits' shape and their bright glass edge */
let drawn='';
function glyphs(){
  const e=$('bctime'),w=e.offsetWidth,h=e.offsetHeight;if(!document.body.classList.contains('clock-liquid')||!w)return;
  const s=getComputedStyle(e),key=e.textContent+w+h+s.fontFamily+s.fontWeight;if(key===drawn)return;drawn=key;
  const d=devicePixelRatio,size=parseFloat(s.fontSize);
  const layer=(fill,cut,dx,dy)=>{const c=document.createElement('canvas');c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);
    x.font=s.fontWeight+' '+size+'px '+s.fontFamily;x.textAlign='center';x.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing;
    const m=x.measureText(e.textContent),y=h/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2,max=w;
    x.fillStyle=fill;x.fillText(e.textContent,w/2,y,max);
    if(cut){x.globalCompositeOperation='destination-out';x.fillStyle='#000';x.fillText(e.textContent,w/2+dx,y+dy,max)}return c};
  const k=Math.max(1,size*.018),out=layer('rgba(255,255,255,.42)'),x=out.getContext('2d');
  x.drawImage(layer('rgba(255,255,255,.95)',true,k*.7,k),0,0);x.drawImage(layer('rgba(255,255,255,.55)',true,-k*.5,-k*.7),0,0);
  e.style.setProperty('--glyph','url('+layer('#000').toDataURL()+')');e.style.setProperty('--rim','url('+out.toDataURL()+')')}
setInterval(glyphs,300);
})();
