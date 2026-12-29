'use strict';
/* Liquid background for iPad and iPhone: blobs in the cover's own colours that merge, stretch and split.
   It has its own name on the page (bg-liquid), so it is separate from the Liquid lyric finish. */
(()=>{
const row=[...document.querySelectorAll('.row')].find(r=>r.firstElementChild&&r.firstElementChild.textContent==='Background');
if(!row)return;
const css=document.createElement('style');
css.textContent='#liquidbg{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .8s}body.bg-liquid #liquidbg{opacity:1}body.bg-liquid #shade{background:#0003!important}';
document.head.append(css);
const c=document.createElement('canvas');c.id='liquidbg';($('lava')||$('backdrop')).after(c);
const x=c.getContext('2d');
let sheet=null;

let colours=[[60,60,66],[90,90,96],[44,44,50],[72,72,78]],goal=colours,seen='';
const probe=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
/* the four most common distinct colours of the cover. Online covers need a copy made with permission to read them */
let asking='';
function pick(){
  const art=$('art'),src=art&&art.getAttribute('src');if(!src||src===seen||src===asking)return;asking=src;
  const img=new Image();if(/^https?:/.test(src))img.crossOrigin='anonymous';
  img.onerror=()=>{if(asking===src)asking=''};
  img.onload=()=>{if(asking!==src)return;asking='';
  try{probe.canvas.width=probe.canvas.height=32;probe.drawImage(img,0,0,32,32);const d=probe.getImageData(0,0,32,32).data,box=new Map();
    for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],hi=Math.max(r,g,b),key=(r>>5)*64+(g>>5)*8+(b>>5),e=box.get(key)||[0,0,0,0,0];
      e[0]+=r;e[1]+=g;e[2]+=b;e[3]++;e[4]+=hi<30?.08:1+(hi-Math.min(r,g,b))/hi;box.set(key,e)}
    const out=[];for(const e of [...box.values()].sort((a,b)=>b[4]-a[4])){const v=[e[0]/e[3],e[1]/e[3],e[2]/e[3]];
      if(out.every(q=>Math.hypot(q[0]-v[0],q[1]-v[1],q[2]-v[2])>45))out.push(v);if(out.length===4)break}
    const n=out.length;while(out.length<4)out.push(out[out.length%n].map(c=>c*.7));
    goal=out.map(v=>{const hi=Math.max(...v,1),k=Math.min(2.2,Math.max(1,90/hi))*Math.min(1,200/hi);return v.map(c=>c*k)});seen=src}catch(e){}};
  img.src=src}

function paint(s){ const W=c.width,H=c.height;   // blobs that merge, stretch and split, with a lit skin
    if(!sheet||sheet.width!==W||sheet.height!==H)sheet=x.createImageData(W,H);const p=sheet.data,span=W/H,t=s*.65;
    const balls=[0,1,2,3,4,5,6].map(k=>[span*(.5+.43*Math.sin(t*(.23+.037*k)+k*2.3)),.5+.42*Math.cos(t*(.19+.029*k)+k*1.4),.13+.05*Math.sin(t*.5+k*2)+.02*(k%3),colours[k%4]]);
    for(let j=0,i=0;j<H;j++)for(let k=0;k<W;k++,i+=4){
      const u=k/H,v=j/H,a=u+.09*Math.sin(5*v+t*.7+Math.sin(3*u-t*.3)),b=v+.09*Math.sin(4*u-t*.6+1);
      let f=0,r=0,g=0,bl=0;
      for(const [cx,cy,rad,c] of balls){const q=rad*rad/((a-cx)*(a-cx)+(b-cy)*(b-cy)+.002),w=q*q;f+=q;r+=c[0]*w;g+=c[1]*w;bl+=c[2]*w;}
      let sum=0;for(const [cx,cy,rad] of balls){const q=rad*rad/((a-cx)*(a-cx)+(b-cy)*(b-cy)+.002);sum+=q*q}
      const body=Math.min(1,Math.max(0,(f-.75)/.3)),rim=Math.max(0,1-Math.abs(f-1.05)/.28),lit=.52+.33*Math.min(1,(f-1)/2.5),base=colours[0];
      p[i]=base[0]*.08*(1-body)+r/sum*(lit*body+.3*rim);p[i+1]=base[1]*.08*(1-body)+g/sum*(lit*body+.3*rim);p[i+2]=base[2]*.08*(1-body)+bl/sum*(lit*body+.3*rim);p[i+3]=255}
    x.putImageData(sheet,0,0)}

/* the canvas takes the screen's shape and stays small, so a phone can keep up */
function fit(){const w=innerWidth||1,h=innerHeight||1,k=Math.sqrt(24000/(w*h)),cw=Math.round(w*k),ch=Math.round(h*k);
  if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}}
let prev=0,looked=-1e9;
function draw(t){
  requestAnimationFrame(draw);
  if(!document.body.classList.contains('bg-liquid')||t-prev<40)return;prev=t;
  if(t-looked>500){looked=t;pick();fit()}
  colours=colours.map((v,k)=>v.map((n,i)=>n+(goal[k][i]-n)*.05));
  paint(t/1000*.28)}
requestAnimationFrame(draw);

/* the switch: next to Current, Aura and Lava */
const seg=row.querySelector('.seg'),others=[...seg.children],mine=document.createElement('button');
mine.textContent='Liquid';seg.append(mine);row.style.flexWrap='wrap';seg.style.flexBasis='100%';
const show=()=>{const on=store.get('aura')==='liquid';document.body.classList.toggle('bg-liquid',on);mine.classList.toggle('sel',on);
  if(on){document.body.classList.remove('aura','lava');others.forEach(b=>b.classList.remove('sel'));fit()}};
mine.onclick=()=>{mine.blur();store.set('aura','liquid');show()};
others.forEach(b=>b.addEventListener('click',show));
show();
})();
