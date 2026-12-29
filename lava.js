'use strict';
/* Lava background: shapes in the cover's colours that stretch, split and merge. Kept dim, dimmest behind the lyrics.
   Every pixel is worked out on a tiny canvas, so no blur filter is needed (Safari ignores canvas filters). */
(()=>{
const row=[...document.querySelectorAll('.row')].find(r=>r.firstElementChild&&r.firstElementChild.textContent==='Background');
if(!row)return;
const css=document.createElement('style');
css.textContent='#lava{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .8s}body.lava #lava{opacity:1}body.lava #shade{background:none!important}';
document.head.append(css);
const c=document.createElement('canvas');c.id='lava';($('aura')||$('backdrop')).after(c);
const x=c.getContext('2d'),probe=document.createElement('canvas');probe.width=probe.height=24;

/* colours: up to four from the cover, each held to a modest brightness so white covers do not glare */
const LUM=v=>.2126*v[0]+.7152*v[1]+.0722*v[2];
const tame=v=>{const l=LUM(v);if(l<3)return[24,24,26];const t=Math.min(66,Math.max(26,l*.55));return v.map(n=>Math.min(235,n*t/l))};
let goal=[[50,80,190],[120,60,160],[30,110,130],[60,50,140]].map(tame),now=goal.map(v=>v.slice()),last='',asking='';
function palette(img){
  const p=probe.getContext('2d',{willReadFrequently:true});p.drawImage(img,0,0,24,24);const d=p.getImageData(0,0,24,24).data,box=new Map();
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),key=(r>>5)*64+(g>>5)*8+(b>>5);
    const w=(.12+(hi?(hi-lo)/hi:0))*(.1+hi/255),e=box.get(key)||[0,0,0,0,0];e[0]+=r;e[1]+=g;e[2]+=b;e[3]++;e[4]+=w;box.set(key,e)}
  const picked=[];
  for(const v of [...box.values()].sort((a,b)=>b[4]-a[4]).map(e=>[e[0]/e[3],e[1]/e[3],e[2]/e[3]])){
    if(picked.every(q=>Math.hypot(q[0]-v[0],q[1]-v[1],q[2]-v[2])>70))picked.push(v);if(picked.length===4)break}
  const found=picked.length;for(let i=0;picked.length<4;i++)picked.push(picked[i%found]);
  return picked.map(tame)}
function colour(){
  const img=$('art'),src=img&&img.getAttribute('src');if(!src||src===last||src===asking)return;asking=src;
  const copy=new Image();if(/^https?:/.test(src))copy.crossOrigin='anonymous';
  copy.onload=()=>{if(asking!==src)return;asking='';try{goal=palette(copy);last=src}catch(e){}};
  copy.onerror=()=>{if(asking===src)asking=''};copy.src=src}

/* size follows the window; dim[] is how much light each pixel keeps (less where the lyrics are) */
let W=0,H=0,sheet,dim,shape='';
function fit(){
  const k=144/Math.max(innerWidth,innerHeight,1),view=$('view'),r=view&&view.getBoundingClientRect();
  const lyr=r&&r.width>40&&!document.body.classList.contains('cover')?[r.left,r.top,r.right,r.bottom].map(n=>Math.round(n*k)):null;
  const key=Math.round(innerWidth*k)+','+Math.round(innerHeight*k)+','+lyr;if(key===shape)return;shape=key;
  W=Math.max(2,Math.round(innerWidth*k));H=Math.max(2,Math.round(innerHeight*k));c.width=W;c.height=H;sheet=x.createImageData(W,H);dim=new Float32Array(W*H);
  const soft=Math.max(W,H)*.12;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let f=1;
    if(lyr){const out=Math.hypot(Math.max(lyr[0]-i,0,i-lyr[2]),Math.max(lyr[1]-j,0,j-lyr[3])),t=Math.max(0,1-out/soft);f=1-.45*t*t*(3-2*t)}
    dim[j*W+i]=f}}

/* colour, home x, home y, size, pace, starting point, lobes */
const BLOBS=[[0,.18,.25,.36,1,0,3],[1,.8,.2,.4,.82,2,2],[2,.58,.82,.38,1.17,4,3],[3,.1,.85,.32,.93,1,4],[1,.95,.75,.28,1.31,3,3],[2,.42,.42,.22,1.07,5,2]];
function frame(s){
  const span=W/H,base=now[0].map(n=>n*.28),p=sheet.data;
  const B=BLOBS.map(([n,px,py,size,v,ph,lobes])=>{
    const turn=ph+s*.17*v*(ph%2?-1:1),q=Math.exp(.6*Math.sin(s*.29*v+ph*1.3));          // q: round, then long, then flat
    return{col:now[n],cx:span*(px+.2*Math.sin(s*.13*v+ph)+.07*Math.sin(s*.31+ph*2)),cy:py+.22*Math.cos(s*.15*v+ph*1.7),
      cos:Math.cos(turn),sin:Math.sin(turn),sx:1/(size*q),sy:q/size,lobes,roll:s*.43*v+ph}});
  const colA=new Float64Array(W),colB=new Float64Array(W);
  for(let k=0;k<W;k++){const u=k/H;colA[k]=Math.sin(2.1*u-s*.23);colB[k]=Math.sin(6.7*u+s*.53)}
  for(let j=0,i=0,m=0;j<H;j++){
   const v=j/H,rowA=Math.sin(7.3*v-s*.61+2),rowB=Math.sin(2.4*v+s*.29);
   for(let k=0;k<W;k++,i+=4,m++){
    const u=k/H;
    /* bend the space the shapes live in, so they grow tails, pinch and fold */
    const a=u+.17*Math.sin(3.4*v+s*.47+colA[k])+.07*rowA;
    const b=v+.17*Math.sin(2.9*u-s*.39+1+rowB)+.07*colB[k];
    let r=base[0],g=base[1],bl=base[2];
    for(const o of B){
      const dx=a-o.cx,dy=b-o.cy,ex=(dx*o.cos+dy*o.sin)*o.sx,ey=(dy*o.cos-dx*o.sin)*o.sy,d2=ex*ex+ey*ey;
      if(d2>2.9)continue;
      const d=Math.sqrt(d2)/(1+.26*Math.sin(o.lobes*Math.atan2(ey,ex)+o.roll)*Math.min(1,d2*3));
      let t=(1.28-d)/.66;if(t<=0)continue;if(t>1)t=1;t=t*t*(3-2*t)*.88;
      r+=(o.col[0]-r)*t;g+=(o.col[1]-g)*t;bl+=(o.col[2]-bl)*t}
    const f=dim[m];p[i]=r*f;p[i+1]=g*f;p[i+2]=bl*f;p[i+3]=255}}
  x.putImageData(sheet,0,0)}
let prev=0,checked=-1e9;
function draw(t){
  requestAnimationFrame(draw);
  if(!document.body.classList.contains('lava')||t-prev<31)return;prev=t;
  if(t-checked>400){checked=t;fit()}
  now=now.map((v,k)=>v.map((n,i)=>n+(goal[k][i]-n)*.04));
  frame(t/1000*.12)}
requestAnimationFrame(draw);setInterval(colour,500);

/* the switch: a third choice next to Current and Aura */
const seg=row.querySelector('.seg'),others=[...seg.children],mine=document.createElement('button');
mine.textContent='Lava';seg.append(mine);seg.style.flexBasis='62%';
const show=()=>{const on=store.get('aura')==='lava';document.body.classList.toggle('lava',on);mine.classList.toggle('sel',on);
  if(on)others.forEach(b=>b.classList.remove('sel'))};
mine.onclick=()=>{mine.blur();store.set('aura','lava');document.body.classList.remove('aura');show()};
others.forEach(b=>b.addEventListener('click',show));
show();
})();
