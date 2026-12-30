'use strict';
const $=id=>document.getElementById(id);
// settings live in a file kept by the app, so they survive every song, restart and update
const local={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
             set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const store={get(k){const h=window.host;if(!h||!h.get)return local.get(k);const v=h.get(k);return v===null?local.get(k):v},
             set(k,v){const h=window.host;if(h&&h.set)h.set(k,v);local.set(k,v)},
             watch(fn){if(window.host&&window.host.onChange)window.host.onChange(fn)}};
const LEAD=0.7;                    // words light up this many seconds before they are sung
const QUICK=0.7;                   // each word finishes filling in this share of its sung length
/* ---------- lyric formats ---------- */
function syllables(w){const s=w.toLowerCase().replace(/[^a-z\u00c0-\u024f]/g,'');if(!s)return 1;
  const m=s.replace(/e$/,'').match(/[aeiouy\u00e0-\u00ff]+/g);return Math.max(1,m?m.length:1)}
/* a line: {start,end,words:[{text,start,end}]}, times in seconds */
function spread(text,start,end){               // line timing only: share the time out by syllables
  const parts=text.match(/\S+\s*/g)||[];const weight=parts.map(p=>syllables(p)+.35);
  const total=weight.reduce((a,b)=>a+b,0);const sung=Math.min(end-start,total*.34+.4);let t=start;
  return parts.map((p,i)=>{const d=sung*weight[i]/total;const w={text:p,start:t,end:t+d};t+=d;return w})}
function finish(lines,duration){
  lines=lines.filter(l=>Number.isFinite(l.start)).sort((a,b)=>a.start-b.start);
  lines.forEach((l,i)=>{const next=i+1<lines.length?lines[i+1].start:(duration||l.start+6);
    if(!(l.end>l.start))l.end=Math.max(l.start+.2,next);
    if(l.words){l.words.forEach((w,j)=>{if(!(w.end>w.start))w.end=j+1<l.words.length?l.words[j+1].start:Math.min(l.end,w.start+1.2)})}
    else l.words=spread(l.text,l.start,l.end)});
  for(const l of lines)l.words.forEach((w,j)=>{if(j<l.words.length-1&&/[,;!?]$/.test(w.text))w.text+=' '});
  return lines.filter(l=>l.words.length)}
function fromLyricsfile(y,duration){
  let doc;try{doc=jsyaml.load(y)}catch(e){return null}
  if(!doc||!Array.isArray(doc.lines))return null;
  let real=false;
  const lines=doc.lines.map(l=>{const o={start:l.start_ms/1000,end:l.end_ms/1000,text:String(l.text??'')};
    if(Array.isArray(l.words)&&l.words.length&&l.words.every(w=>Number.isFinite(w.start_ms))){real=true;
      o.words=l.words.map(w=>({text:String(w.text),start:w.start_ms/1000,end:w.end_ms/1000}))}
    return o}).filter(l=>l.text.trim());
  return lines.length?{lines:finish(lines,duration),words:real}:null}
const stamp=(m,s)=>+m*60+parseFloat(s);
function fromLrc(lrc,duration){                // plain LRC, or "enhanced" LRC with <mm:ss.xx> before each word
  const lines=[];let real=false;
  const shift=+((String(lrc).match(/^\[offset:\s*([+-]?\d+)\]/m)||[])[1]||0)/1000;   // positive = show sooner
  for(const raw of String(lrc).split(/\r?\n/)){
    const m=raw.match(/^\s*\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);if(!m)continue;
    const start=stamp(m[1],m[2]);const rest=m[3];
    const tags=[...rest.matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g)];
    const text=rest.replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim();
    if(!text){if(lines.length&&!(lines.at(-1).end>0))lines.at(-1).end=start;continue}
    const line={start,text};
    if(tags.length){const words=[];tags.forEach((t,i)=>{const at=stamp(t[1],t[2]);
        if(t[3].trim())words.push({text:t[3].replace(/\s+/g,' '),start:at,end:tags[i+1]?stamp(tags[i+1][1],tags[i+1][2]):0})});
      if(words.length){words.forEach((w,i)=>{if(i<words.length-1&&!/\s$/.test(w.text))w.text+=' '});line.words=words;line.start=Math.min(start,words[0].start);real=true}}
    lines.push(line)}
  if(shift)for(const l of lines){l.start-=shift;if(l.end)l.end-=shift;for(const w of l.words||[]){w.start-=shift;if(w.end)w.end-=shift}}
  return lines.length?{lines:finish(lines,duration),words:real}:null}

/* ---------- finding lyrics: the best word timing wins ---------- */
async function get(url){try{const r=await fetch(url);return r.ok?await r.text():null}catch(e){return null}}
const clean=t=>t.replace(/\s*[\(\[](feat|ft|with)\.?[^\)\]]*[\)\]]/ig,'').trim();
function record(r,duration){
  if(!r)return null;
  const a=r.lyricsfile&&fromLyricsfile(r.lyricsfile,duration);if(a&&a.words)return a;
  const b=r.syncedLyrics&&fromLrc(r.syncedLyrics,duration);return b&&b.words?b:(a||b)}
async function findLyrics(s){
  const d=Math.round(s.duration);let line=null;
  const q=new URLSearchParams({track_name:s.title,artist_name:s.artist});
  const take=(found,from)=>{if(!found)return null;found.from=from;if(found.words)return found;line=line||found;return null};
  const exact=await get('/lrclib/get?'+q+(d?'&duration='+d:''));
  let hit;try{hit=take(record(JSON.parse(exact),s.duration),'LRCLIB')}catch(e){}
  if(hit)return hit;
  const search=await get('/lrclib/search?'+new URLSearchParams({track_name:clean(s.title),artist_name:s.artist.split(/,|&/)[0].trim()}));
  try{const list=JSON.parse(search).filter(r=>!d||Math.abs(r.duration-d)<=2).sort((a,b)=>(b.hasWordSync|0)-(a.hasWordSync|0));
      for(const r of list.slice(0,6)){hit=take(record(r,s.duration),'LRCLIB');if(hit)return hit}}catch(e){}
  const mux=await get('/lrcmux?'+new URLSearchParams({artist:s.artist,title:s.title,duration:d,format:'lrc',level:'word'}));
  if(mux){hit=take(fromLrc(mux,s.duration),'lrcmux');if(hit)return hit}
  if(!line){const m2=await get('/lrcmux?'+new URLSearchParams({artist:s.artist,title:s.title,duration:d,format:'lrc',level:'line'}));
    if(m2)take(fromLrc(m2,s.duration),'lrcmux')}
  if(!line){const ne=await get('/netease?'+new URLSearchParams({title:clean(s.title),artist:s.artist.split(/,|&/)[0].trim(),duration:d}));
    if(ne)take(fromLrc(ne,s.duration),'NetEase')}
  return line}
/* no picture anywhere: a black cover with a question mark, over black and grey that keeps moving */
let unknownCache=null;
function unknownArt(){
  if(unknownCache)return unknownCache;
  const make=draw=>{const c=document.createElement('canvas');c.width=c.height=640;draw(c.getContext('2d'));return c.toDataURL('image/png')};
  const cover=make(g=>{g.fillStyle='#000';g.fillRect(0,0,640,640);g.fillStyle='#8d8d93';g.font='700 360px Inter,"Segoe UI",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('?',320,345)});
  const back=make(g=>{g.fillStyle='#0a0a0a';g.fillRect(0,0,640,640);[[150,170,230,'#77777d'],[500,240,190,'#3c3c42'],[330,500,260,'#5a5a60'],[90,520,150,'#222226']].forEach(([x,y,r,c])=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()})});
  return unknownCache={cover,back}}
const picture=url=>new Promise(done=>{const i=new Image();if(url.startsWith('https:'))i.crossOrigin='anonymous';i.onload=()=>done(i);i.onerror=()=>done(null);i.src=url});

/* ---------- looks shared by the window and the island ---------- */
const BUILTIN=['depth','glide','swing','bloom','stretch','cinema','smear','tilt','apple','ripple','cascade','stack','float','drift','scatter','elastic','zoom','slide','drop','swoop','mist','rise','pop','tumble','door','sway','neon','underline','heartbeat','snap','bubble','tunnel','carousel','reel','coin','ribbon','surge','tower','jolt','swipe','plank','rail','flash','hyper','helix','cards','hall','clamp','marker','rocket','blast','bolt','pulse','slash','spring','orbit','flyby','runway','prism','torrent','horizon','premiere'];
const PAIRS={premiere:'cinema'};   // two words at a time, drawn like the style named
const STYLES=BUILTIN.slice();                     // built in, plus any added with Add style
const CONT=['tower','plank','rail','hyper','helix','cards','hall','orbit','flyby','runway','prism','ribbon','tunnel','carousel','reel','coin','depth','float','drift','scatter','zoom','cinema','smear','tilt','torrent','horizon','premiere'];          // words carry on from line to line
const NOAHEAD=['tower','plank','rail','hyper','helix','cards','hall','orbit','flyby','runway','prism','ribbon','tunnel','carousel','reel','coin','depth','zoom','float','drift','scatter','torrent','horizon'];
const FONTS={Sora:'"Sora App"',Lexend:'"Lexend App"',Signika:'"Signika App"',Leckerli:'"Leckerli App"',Bubblegum:'"Bubblegum App"',Dosis:'"Dosis App"',Marck:'"Marck App"',Merienda:'"Merienda App"',Dancer:'"Dancer App"',Satin:'"Satin App"',Comfort:'"Comfort App"',Josefin:'"Josefin App"',Raleway:'"Raleway App"',Kanit:'"Kanit App"',Speed:'"Speed App"',Lobster:'"Lobster App"',Courgette:'"Courgette App"',Space:'"Space App"',Manrope:'"Manrope App"',Lilita:'"Lilita App"',Paytone:'"Paytone App"',Groove:'"Groove App"',Rubik:'"Rubik App"',Poppins:'"Poppins App"',Wide:'"Wide App"',Syne:'"Syne App"',Retro:'"Retro App"',Scrawl:'"Scrawl App"',Elegant:'"Elegant App"',Quick:'"Quick App"',Racer:'"Racer App"',Mali:'"Mali App"',Comic:'"Comic App"',Scribble:'"Scribble App"',School:'"School App"',Gummy:'"Gummy App"',Baskerville:'"Baskerville App"',Source:'"Source App"',Albert:'"Albert App"',Onest:'"Onest App"',Apple:'-apple-system,"SF Pro Display","SF Pro","Inter Heavy"',Rounded:'"Nunito"',Bubble:'"Fredoka"',Book:'"Cormorant Garamond"',Note:'"Kalam"',Modern:'"Outfit"',Friendly:'"Figtree"',Puffy:'"Baloo 2"',Candy:'"Chewy"',Jelly:'"Sniglet"',Pillow:'"Varela Round"',Story:'"Literata"',Novel:'"Lora"',Journal:'"Patrick Hand"',Letter:'"Gochi Hand"',Sleek:'"Urbanist"',Cheery:'"Grandstander"',Gluten:'"Gluten App"',Shantell:'"Shantell App"',Playpen:'"Playpen App"',Balsamiq:'"Balsamiq App"',DynaPuff:'"DynaPuff App"',Delius:'"Delius App"',Itim:'"Itim App"',Jakarta:'"Jakarta App"',Bricolage:'"Bricolage App"',Newsreader:'"Newsreader App"',Anton:'"Anton App"',Heavy:'"Heavy App"',Slab:'"Slab App"',Clean:'"Clean App"',Montserrat:'"Montserrat App"',Gelasio:'"Gelasio App"',Crimson:'"Crimson App"',Cardo:'"Cardo App"',Fira:'"Fira App"',Typewriter:'"Typewriter App"',Impact:'"Impact"',Georgia:'"Georgia"',Trebuchet:'"Trebuchet MS"',Palatino:'"Palatino Linotype"'};
const INKS=['white','cover','gold','ice','rose'];
const FIXED={white:'255 255 255',gold:'255 214 120',ice:'150 230 255',rose:'255 160 190'};
/* ---------- added styles: a small recipe of checked numbers, turned into CSS here ---------- */
let CUSTOM={};
const num=(v,lo,hi,d)=>Number.isFinite(+v)&&v!==null&&v!==''?Math.min(hi,Math.max(lo,+v)):d;
const pick=(v,list)=>list.includes(v)?v:list[0];
function recipe(r){
  if(!r||typeof r!=='object')return null;
  const e=r.enter||{},p=r.past||{},n=r.now||{};
  const colour=c=>/^#[0-9a-f]{6}$/i.test(c)?c:c==='accent'?'accent':'ink';
  return{name:String(r.name||'Custom').replace(/\s+/g,' ').trim().slice(0,16)||'Custom',layout:pick(r.layout,['line','stair','one']),
    enter:{x:num(e.x,-4,4,0),y:num(e.y,-4,4,.6),scale:num(e.scale,0,3,.8),rotate:num(e.rotate,-180,180,0),rotateX:num(e.rotateX,-100,100,0),rotateY:num(e.rotateY,-100,100,0),skew:num(e.skew,-40,40,0)},
    past:{opacity:num(p.opacity,.15,1,.6),x:num(p.x,-4,4,0),y:num(p.y,-4,4,0),scale:num(p.scale,.2,1.5,1),rotate:num(p.rotate,-45,45,0)},
    now:{scale:num(n.scale,.8,1.3,1.1),color:colour(n.color),glow:num(n.glow,0,1,0),underline:n.underline===true,pill:n.pill===true},
    duration:num(r.duration,.1,1.2,.45),bounce:num(r.bounce,0,1,.4),loop:pick(r.loop,['none','float','pulse','wiggle'])}}
function recipeCss(id,r){
  const S=`.lv.solo[data-custom="${id}"]`,e=r.enter,p=r.past,n=r.now,one=r.layout==='one',mid=one?'translateY(-50%) ':'';
  const ink='rgb(var(--ink,255 255 255))',col=n.color==='ink'?ink:n.color==='accent'?'rgb(var(--mark))':n.color;
  const enter=`${mid}perspective(8em) translate(${e.x}em,${e.y}em) rotate(${e.rotate}deg) rotateX(${e.rotateX}deg) rotateY(${e.rotateY}deg) skewX(${e.skew}deg) scale(${e.scale})`;
  const past=`${mid}perspective(8em) translate(${p.x}em,${p.y}em) rotate(${p.rotate}deg) scale(${p.scale})`;
  const t=`transform ${r.duration}s cubic-bezier(.25,${(1+r.bounce*.8).toFixed(2)},.4,1),opacity ${(r.duration*.6).toFixed(2)}s`;
  let css=`${S} .w:not(.peek){opacity:0;transform:${enter};transition:${t}}
${S} .w.in:not(.peek){opacity:${one?0:p.opacity};transform:${past}}
${S} .w.now:not(.peek){opacity:1;transform:${mid}perspective(8em) scale(${n.scale})}
${S} .line .w.w.next{opacity:.35!important;transform:none!important}
${S} .w.now .l{color:${n.pill?'#14121a':col}!important}`;
  if(n.glow)css+=`${S} .w.now .l{text-shadow:0 0 ${(.6*n.glow).toFixed(2)}em ${col},0 0 ${(.2*n.glow).toFixed(2)}em ${col}}`;
  if(n.pill)css+=`${S} .w.now{background:${col};border-radius:.3em;padding:0 .18em;filter:none!important}`;
  if(n.underline)css+=`${S} .w.now:not(.peek)::after{content:"";position:absolute;left:0;right:0;bottom:-.02em;height:.1em;border-radius:1em;background:${col}}`;
  if(r.layout==='stair')css+=`${S} .line{text-align:left;line-height:1.1;font-size:calc(min(8cqw,calc(56cqh / var(--n))) * var(--fs,1))}${S} .w:not(.peek){display:block;width:max-content;margin-left:calc(var(--step) * 1.3em + 4%)}`;
  if(one)css+=`${S} :is(.line,.line.on){top:0;bottom:0;transform:none}${S} .w:not(.peek){position:absolute;left:0;right:0;top:50%;text-align:center;font-size:min(calc(135cqw / var(--c)),26cqh)}${S} .line .w.w.next{visibility:hidden}`;
  if(r.layout!=='line')css+=`${S} .line .w.w.peek{display:none!important}`;
  if(r.loop!=='none')css+=`${S} .w.now:not(.peek){animation:c-${r.loop} ${r.loop==='pulse'?'.7s':'1.2s'} ease-in-out infinite alternate}`;
  return css}
function syncCustom(){
  const saved=store.get('custom');CUSTOM={};
  for(const [id,r] of Object.entries(saved&&typeof saved==='object'?saved:{})){const ok=/^ai-\w+$/.test(id)&&recipe(r);if(ok)CUSTOM[id]=ok}
  STYLES.length=0;STYLES.push(...BUILTIN,...Object.keys(CUSTOM));
  let tag=$('customcss');if(!tag){tag=document.createElement('style');tag.id='customcss';document.head.appendChild(tag)}
  tag.textContent='@keyframes c-float{from{translate:0 -.09em}to{translate:0 .09em}}@keyframes c-pulse{from{scale:1}to{scale:1.1}}@keyframes c-wiggle{from{rotate:-4deg}to{rotate:4deg}}'+
    Object.entries(CUSTOM).map(([id,r])=>recipeCss(id,r)).join('\n')}
syncCustom();
const styleName=s=>CUSTOM[s]?CUSTOM[s].name:s[0].toUpperCase()+s.slice(1);
function prefs(){const l=store.get('look'),f=store.get('font'),i=store.get('ink');
  return{openMode:['toggle','click'].includes(store.get('openMode'))?store.get('openMode'):'hover',look:STYLES.includes(l)?l:'cascade',font:FONTS[f]?f:'Rounded',eq:['off','green','white','cover','pink','blue'].includes(store.get('eq'))?store.get('eq'):'green',notch:store.get('notch')==='black'?'black':'glass',ink:INKS.includes(i)?i:'white',
    glass:store.get('glass')!==false,lglass:store.get('lglass')!==false,lall:store.get('lall')!==false,bar:store.get('bar')!==false,
    lsize:+store.get('lsize')||100,lw:+store.get('lw')||100,lh:+store.get('lh')||100,closed:store.get('closed')!==false,res:store.get('res')==='hd'?'hd':'qhd',fps:store.get('fps')===144?144:240}}
function inkFromImage(img){                                    // the liveliest colour on the cover, lightened so it reads
  try{const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(img,0,0,16,16);
    const p=x.getImageData(0,0,16,16).data;let best=[255,255,255],top=30;
    for(let i=0;i<p.length;i+=4){const v=[p[i],p[i+1],p[i+2]],hi=Math.max(...v),score=(hi-Math.min(...v))*(hi/255);if(score>top){top=score;best=v}}
    const hi=Math.max(...best);return best.map(n=>Math.round(n*255/hi*.6+255*.4)).join(' ')}catch(e){return '255 255 255'}}
function applyVars(el,p,coverInk){
  const ink=p.ink==='cover'?coverInk:FIXED[p.ink];
  el.style.setProperty('--ink',ink);el.style.setProperty('--mark',p.ink==='white'?'255 222 80':ink);
  el.style.setProperty('--font',FONTS[p.font]);
  document.body.classList.toggle('solid',!p.glass);
  document.body.classList.toggle('lg-all',p.lglass&&p.lall);document.body.classList.toggle('lg-now',p.lglass&&!p.lall);document.body.classList.toggle('hd',p.res==='hd')}
// first run of this version: show the new Depth style once; whatever is picked afterwards stays
if(store.get('depthIntro')!==true){store.set('look','depth');store.set('font','Newsreader');store.set('depthIntro',true)}
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
/* draw at most `cap` times a second (the screen's own refresh rate is always the ceiling) */
function limiter(){let next=0;return(now,cap)=>{const step=1000/cap;if(now<next-.8)return false;next=next<now-step?now+step:next+step;return true}}
/* Apple Music's moving backdrop: the cover, blurred once, then slowly turned and drifted on a tiny canvas */
/* three box blurs are as good as a Gaussian one; then richer colour and a little darker */
function frost(g,n,sigma,sat,dim){
  const img=g.getImageData(0,0,n,n),p=img.data,r=Math.round((Math.sqrt(4*sigma*sigma+1)-1)/2),line=new Float32Array(n*3);
  for(let pass=0;pass<3;pass++)for(const [step,row] of [[4,n*4],[n*4,4]])
    for(let a=0;a<n;a++){const s=a*row;
      for(let i=0;i<n;i++)for(let c=0;c<3;c++)line[i*3+c]=p[s+i*step+c];
      for(let c=0;c<3;c++){let sum=0;for(let i=-r;i<=r;i++)sum+=line[Math.min(n-1,Math.max(0,i))*3+c];
        for(let i=0;i<n;i++){p[s+i*step+c]=sum/(2*r+1);sum+=line[Math.min(n-1,i+r+1)*3+c]-line[Math.max(0,i-r)*3+c]}}}
  for(let i=0;i<p.length;i+=4){const l=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];
    for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.max(0,l+(p[i+c]-l)*sat))*dim;p[i+3]=255}
  g.putImageData(img,0,0)}
function backdrop(canvas){
  const x=canvas.getContext('2d');let now=null,old=null,since=0,last=0;
  function soften(img){
    const a=document.createElement('canvas');a.width=a.height=96;const g=a.getContext('2d');
    g.drawImage(img,-10,-10,116,116);frost(g,96,9,1.9,.82);   // by hand: Safari ignores canvas filters
    const d=document.createElement('canvas');d.width=d.height=96;const h=d.getContext('2d');h.drawImage(a,0,0);
    h.globalCompositeOperation='destination-in';const f=h.createRadialGradient(48,48,8,48,48,48);
    f.addColorStop(0,'#000');f.addColorStop(.6,'#000c');f.addColorStop(1,'#0000');h.fillStyle=f;h.fillRect(0,0,96,96);
    return{base:a,blob:d}}
  function paint(art,t,alpha){
    const w=canvas.width,h=canvas.height,m=Math.max(w,h);x.globalAlpha=alpha;x.drawImage(art.base,(w-m)/2,(h-m)/2,m,m);
    [[.28,.32,.95,.11,0],[.74,.62,1.05,-.085,2.1],[.5,.85,.8,.14,4.2],[.82,.16,.65,-.17,1.3]].forEach(([px,py,size,speed,p])=>{
      x.save();x.translate(w*(px+.17*Math.sin(t*speed*1.7+p)),h*(py+.2*Math.cos(t*speed*1.3+p)));x.rotate(t*speed*2.2+p);
      const s=m*size;x.drawImage(art.blob,-s/2,-s/2,s,s);x.restore()});
    x.globalAlpha=1}
  /* another background fully covers this one (once its fade is over), or the island hides it: skip the painting */
  let coveredAt=0;
  function hidden(time){
    const b=document.body.classList;
    if(canvas.id==='bg')return b.contains('dyn')||b.contains('blacknotch');
    if(!['bg-drift','bg-liquid','aura','lava'].some(n=>b.contains(n))){coveredAt=0;return false}
    if(!coveredAt)coveredAt=time;return time-coveredAt>1200}
  return{
    set(img){old=now;now=soften(img);since=performance.now();canvas.classList.add('on')},
    clear(){now=old=null;canvas.classList.remove('on')},
    draw(time,cap=30){
      if(!now||time-last<1000/cap-2)return;last=time;if(hidden(time))return;const mix=Math.min(1,(time-since)/900),t=time/1000;
      if(old&&mix<1)paint(old,t,1);paint(now,t,old?mix:1);if(mix>=1)old=null}}}

function glassFilter(id,k){     // glass with no outline: clear body, a soft glint where light falls from above, soft shadow
  return `<filter id="${id}" x="-15%" y="-30%" width="130%" height="170%" color-interpolation-filters="sRGB">
   <feComponentTransfer in="SourceAlpha" result="shape"><feFuncA type="linear" slope="3"/></feComponentTransfer>
   <feComponentTransfer in="SourceGraphic" result="body"><feFuncA type="linear" slope=".7"/></feComponentTransfer>
   <feGaussianBlur in="shape" stdDeviation="${2.2*k}" result="bump"/>
   <feSpecularLighting in="bump" surfaceScale="${5*k}" specularConstant="1" specularExponent="14" lighting-color="#fff" result="lit"><feDistantLight azimuth="250" elevation="30"/></feSpecularLighting>
   <feComposite in="lit" in2="SourceAlpha" operator="in" result="glint"/>
   <feGaussianBlur in="shape" stdDeviation="${3.5*k}" result="sh0"/><feOffset in="sh0" dy="${3*k}" result="sh1"/>
   <feComposite in="sh1" in2="shape" operator="out" result="sh2"/>
   <feComponentTransfer in="sh2" result="shadow"><feFuncA type="linear" slope=".22"/></feComponentTransfer>
   <feMerge><feMergeNode in="shadow"/><feMergeNode in="body"/><feMergeNode in="glint"/></feMerge>
  </filter>`}
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${glassFilter('gl',1.15)}${glassFilter('gs',.55)}</svg>`);
