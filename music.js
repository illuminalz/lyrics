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
const x=c.getContext('2d'),probe=document.createElement('canvas');probe.width=probe.height=12;
let goal=[50,80,190],now=goal.slice(),last='';
function colour(){
  const img=$('art'),src=img&&img.getAttribute('src');if(!src||src===last||!img.complete||!img.naturalWidth)return;last=src;
  try{const p=probe.getContext('2d',{willReadFrequently:true});p.drawImage(img,0,0,12,12);const d=p.getImageData(0,0,12,12).data;
    let r=0,g=0,b=0,w=0;                                   // the more colourful a spot, the more it counts
    for(let i=0;i<d.length;i+=4){const k=(Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]))**2+1;r+=d[i]*k;g+=d[i+1]*k;b+=d[i+2]*k;w+=k}
    const m=Math.max(r,g,b)/w||1,up=Math.min(3,190/m);goal=[r/w*up,g/w*up,b/w*up]}
  catch(e){goal=[50,80,190]}}
function blob(px,py,rx,ry,turn,a){
  x.save();x.translate(px,py);x.rotate(turn);x.scale(rx,ry);
  const g=x.createRadialGradient(0,0,0,0,0,1),rgb=now.map(Math.round).join(',');
  g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(.5,'rgba('+rgb+','+a*.45+')');g.addColorStop(1,'rgba('+rgb+',0)');
  x.fillStyle=g;x.beginPath();x.arc(0,0,1,0,7);x.fill();x.restore()}
let prev=0;
function draw(t){
  requestAnimationFrame(draw);
  if(!document.body.classList.contains('aura')||t-prev<33)return;prev=t;
  now=now.map((v,i)=>v+(goal[i]-v)*.04);const s=t/1000;
  x.fillStyle='#020206';x.fillRect(0,0,96,60);
  blob(62+14*Math.sin(s*.17),18+9*Math.cos(s*.13),50,17,-.6+.25*Math.sin(s*.11),.62);
  blob(84+9*Math.cos(s*.12),46+10*Math.sin(s*.19),38,22,.5+.3*Math.cos(s*.09),.45);
  blob(12+12*Math.sin(s*.1),52+7*Math.cos(s*.16),34,13,-.4,.3)}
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
