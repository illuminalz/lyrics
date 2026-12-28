'use strict';
/* "Music" lyric style (Apple Music's look) and the "Aura" background: near black with soft light in the cover's colour */
(()=>{
if(!BUILTIN.includes('music'))BUILTIN.push('music');
syncCustom();
const P=LyricView.prototype,solo=P.solo,apply=P.apply;
P.solo=function(){return this.shown()==='music'?false:solo.call(this)};
P.apply=function(){const m=this.shown()==='music';apply.call(this);
  if(m){this.root.dataset.v='music';this.root.dataset.look='apple'}else if(this.root.dataset.v==='music')delete this.root.dataset.v};

const L='html body:not(#_):not(#__) .lv[data-v=music] ',css=document.createElement('style');
css.textContent=
 L+'.line{font-family:-apple-system,BlinkMacSystemFont,Inter,"Segoe UI",sans-serif!important;font-weight:700!important;font-size:calc(min(6.2cqw,7cqh) * var(--fs,1))!important;letter-spacing:-.015em!important;line-height:1.2!important;margin-bottom:.75em!important;filter:none!important}'+
 L+'.w{scale:1!important;filter:none!important}'+
 L+'.line:not(.on){opacity:.3!important}'+
 L+'.line.on{opacity:1!important}'+
 L+'.line.on .l{--a:1!important;transform:none!important}'+
 /* the whole current line is lit, as in the video */
 'html body:not(#_):not(#__):not(#___) #lyrics[data-v=music] .line.on .w .l{color:#fff!important;-webkit-text-fill-color:#fff!important;opacity:1!important}'+
 '@container (max-width:500px){'+L+'.line{font-size:calc(min(7.8cqw,7cqh) * var(--fs,1))!important}}'+
 /* lines fade away toward the bottom, as in Apple Music */
 'html body .lv[data-v=music]{-webkit-mask-image:linear-gradient(transparent,#000 6%,#000 45%,transparent 92%)!important;mask-image:linear-gradient(transparent,#000 6%,#000 45%,transparent 92%)!important}'+
 '#aura{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .8s}body.aura #aura{opacity:1}body.aura #shade{background:none!important}';
document.head.append(css);

/* the background: drawn very small and stretched, which makes the light soft without any blur filter */
const c=document.createElement('canvas');c.id='aura';c.width=96;c.height=60;$('backdrop').after(c);
const x=c.getContext('2d'),probe=document.createElement('canvas');probe.width=probe.height=24;
/* four colours taken from the cover itself, most prominent first */
const plain=[[50,80,190],[50,80,190],[50,80,190],[50,80,190]];
let goal=plain,now=plain.map(v=>v.slice()),last='',asking='';
function palette(img){
  const p=probe.getContext('2d',{willReadFrequently:true});p.drawImage(img,0,0,24,24);const d=p.getImageData(0,0,24,24).data,box=new Map();
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b),key=(r>>5)*64+(g>>5)*8+(b>>5);
    const w=(.12+(hi?(hi-lo)/hi:0))*(.1+hi/255);                // big areas count, colourful ones count more, near-black barely
    const e=box.get(key)||[0,0,0,0,0];e[0]+=r;e[1]+=g;e[2]+=b;e[3]++;e[4]+=w;box.set(key,e)}
  const all=[...box.values()].sort((a,b)=>b[4]-a[4]).map(e=>[e[0]/e[3],e[1]/e[3],e[2]/e[3]]),picked=[];
  for(const v of all){if(picked.every(q=>Math.hypot(q[0]-v[0],q[1]-v[1],q[2]-v[2])>70))picked.push(v);if(picked.length===4)break}
  const found=picked.length;for(let i=0;picked.length<4;i++)picked.push(picked[i%found]);
  return picked.map(v=>{const up=Math.min(2.6,Math.max(1,165/(Math.max(...v)||1)));return v.map(n=>n*up)})}
function colour(){
  const img=$('art'),src=img&&img.getAttribute('src');if(!src||src===last||src===asking)return;asking=src;
  /* the picture on screen may not be readable, so fetch a copy that is */
  const copy=new Image();if(/^https?:/.test(src))copy.crossOrigin='anonymous';
  copy.onload=()=>{if(asking!==src)return;asking='';try{goal=palette(copy);last=src}catch(e){}};
  copy.onerror=()=>{if(asking===src)asking=''};copy.src=src}
function blob(col,px,py,rx,ry,turn,a){
  x.save();x.translate(px,py);x.rotate(turn);x.scale(rx,ry);
  const g=x.createRadialGradient(0,0,0,0,0,1),rgb=col.map(Math.round).join(',');
  g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(.5,'rgba('+rgb+','+a*.45+')');g.addColorStop(1,'rgba('+rgb+',0)');
  x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}
let prev=0;
function draw(t){
  requestAnimationFrame(draw);
  if(!document.body.classList.contains('aura')||t-prev<33)return;prev=t;
  now=now.map((v,k)=>v.map((n,i)=>n+(goal[k][i]-n)*.04));const s=t/1000;
  x.fillStyle='rgb('+now[0].map(n=>Math.round(n*.09)).join(',')+')';x.fillRect(0,0,96,60);
  blob(now[0],62+14*Math.sin(s*.17),16+9*Math.cos(s*.13),52,22,-.6+.25*Math.sin(s*.11),.66);
  blob(now[1],84+9*Math.cos(s*.12),48+10*Math.sin(s*.19),42,28,.5+.3*Math.cos(s*.09),.58);
  blob(now[2],12+12*Math.sin(s*.1),48+7*Math.cos(s*.16),40,22,-.4,.52);
  blob(now[3],18+10*Math.cos(s*.14),10+8*Math.sin(s*.12),34,20,.3,.46)}
requestAnimationFrame(draw);setInterval(colour,500);

/* the switch, in Display */
const row=document.createElement('div');row.className='row';
row.innerHTML='<span>Background</span><div class="seg"><button>Current</button><button>Aura</button></div>';
const at=document.querySelector('[data-key=glass]');
(at?at.closest('.row'):document.querySelector('[data-range=lsize]').closest('.row')).before(row);
const show=()=>{const on=store.get('aura')===true;document.body.classList.toggle('aura',on);row.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('sel',i===(on?1:0)))};
row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{b.blur();store.set('aura',i===1);show()});
show();
})();
