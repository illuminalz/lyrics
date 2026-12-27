'use strict';
/* Apple clock faces and finishes; the clock and player glide when lyrics come and go */
(()=>{
const APPLE={'Lock Screen':['-apple-system,BlinkMacSystemFont,system-ui',700],'SF Rounded':['ui-rounded,-apple-system',700],'SF Pro':['-apple-system,system-ui',700],'SF Thin':['-apple-system,system-ui',200],'New York':['ui-serif,"New York",serif',600],'SF Mono':['ui-monospace,Menlo',600]};
const sel=document.querySelector('#sheet select');
if(sel){
  sel.textContent='';for(const n in APPLE)sel.add(new Option(n,n));
  if(store.get('lockfont')!==true){store.set('appleclock','Lock Screen');store.set('lockfont',true)}
  sel.value=APPLE[store.get('appleclock')]?store.get('appleclock'):'SF Rounded';
  const use=()=>{const [f,w]=APPLE[sel.value];document.body.style.setProperty('--clockfont',f);document.body.style.setProperty('--clockwt',w);document.body.classList.toggle('clock-lock',sel.value==='Lock Screen')};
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

/* short date for the slim line above the big cover: "Sun Dec 27" */
function short(){const d=new Date(),t=['weekday','month','day'].map((k,i)=>d.toLocaleDateString('en-US',{[k]:i<2?'short':'numeric'})).join(' ');if($('bcdate').dataset.short!==t)$('bcdate').dataset.short=t}
short();setInterval(short,1000);
/* the glass edges for the Liquid finish */
document.body.insertAdjacentHTML('beforeend','<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="liqbig" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB"><feFlood flood-color="#fff" flood-opacity=".26"/><feComposite in2="SourceAlpha" operator="in" result="body"/><feOffset in="SourceAlpha" dx="2.8" dy="4"/><feComposite in="SourceAlpha" operator="out" result="t"/><feGaussianBlur in="t" stdDeviation="0.7" result="t2"/><feFlood flood-color="#fff"/><feComposite in2="t2" operator="in" result="top"/><feOffset in="SourceAlpha" dx="-2" dy="-2.8"/><feComposite in="SourceAlpha" operator="out" result="b"/><feFlood flood-color="#fff" flood-opacity=".75"/><feComposite in2="b" operator="in" result="bot"/><feGaussianBlur in="SourceAlpha" stdDeviation="5.2"/><feOffset dx="4" dy="6" result="s"/><feComposite in="SourceAlpha" in2="s" operator="out" result="g"/><feFlood flood-color="#fff" flood-opacity=".5"/><feComposite in2="g" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="glow"/><feGaussianBlur in="SourceAlpha" stdDeviation="6"/><feOffset dy="6"/><feComposite in2="SourceAlpha" operator="out" result="d"/><feFlood flood-color="#000" flood-opacity=".4"/><feComposite in2="d" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/><feMergeNode in="glow"/><feMergeNode in="bot"/><feMergeNode in="top"/></feMerge></filter><filter id="liqsmall" x="-20%" y="-20%" width="140%" height="150%" color-interpolation-filters="sRGB"><feFlood flood-color="#fff" flood-opacity=".58"/><feComposite in2="SourceAlpha" operator="in" result="body"/><feOffset in="SourceAlpha" dx="1.1199999999999999" dy="1.6"/><feComposite in="SourceAlpha" operator="out" result="t"/><feGaussianBlur in="t" stdDeviation="0.27999999999999997" result="t2"/><feFlood flood-color="#fff"/><feComposite in2="t2" operator="in" result="top"/><feOffset in="SourceAlpha" dx="-0.8" dy="-1.1199999999999999"/><feComposite in="SourceAlpha" operator="out" result="b"/><feFlood flood-color="#fff" flood-opacity=".75"/><feComposite in2="b" operator="in" result="bot"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.08"/><feOffset dx="1.6" dy="2.4000000000000004" result="s"/><feComposite in="SourceAlpha" in2="s" operator="out" result="g"/><feFlood flood-color="#fff" flood-opacity=".5"/><feComposite in2="g" operator="in"/><feComposite in2="SourceAlpha" operator="in" result="glow"/><feGaussianBlur in="SourceAlpha" stdDeviation="2.4000000000000004"/><feOffset dy="2.4000000000000004"/><feComposite in2="SourceAlpha" operator="out" result="d"/><feFlood flood-color="#000" flood-opacity=".25"/><feComposite in2="d" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/><feMergeNode in="glow"/><feMergeNode in="bot"/><feMergeNode in="top"/></feMerge></filter></svg>');
})();
