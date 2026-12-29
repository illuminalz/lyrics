'use strict';
/* ---------- state and clock ---------- */
let mfps=[30,60,120].includes(store.get('mfps'))?store.get('mfps'):60;   // frame limit
let shift=+store.get('shift')||0;                 // timing for every song on this device
let song=null,key='',lines=[],offset=0,tapping=null,hold=null,shownTime='';
let clock={pos:0,at:performance.now(),playing:false};
const position=()=>clock.pos+(clock.playing?(performance.now()-clock.at)/1000:0);
let artMiss=0;
let odd=0;
/* only write when the words change: rewriting them every half second made the left side jump */
function setText(id,text){const e=$(id);if(e.textContent!==text)e.textContent=text}
async function poll(){
  try{
    const asked=performance.now();const s=await (await fetch('/now')).json();const got=performance.now();
    if(!s.found){setText('title','Waiting for Spotify');setText('artist','Play a song in the Spotify app');clock.playing=false}
    else{
      const real=s.position+(s.playing?(got-asked)/2000:0);const est=position();const diff=real-est;
      const k=s.title+'|'+s.artist;
      if(hold&&k===key&&got<hold.until&&Math.abs(diff)>.6){}        // just jumped: Windows may still report the old spot
      else if(k===key&&s.playing===clock.playing&&Math.abs(diff)>.6&&++odd<2){}
      else if(k!==key||s.playing!==clock.playing||Math.abs(diff)>.6)clock={pos:real,at:got,playing:s.playing};
      else clock={pos:est+diff*.12,at:got,playing:s.playing};           // small corrections are eased in
      if(Math.abs(diff)<=.6||odd>=2)odd=0;
      document.body.classList.toggle('repeat1',s.repeat==='track');
      document.body.classList.toggle('shuffling',!!s.shuffle);
      song=s;if(k!==key)changeSong(k,s);
      else if(!hasArt&&got-artAt>3000){smtcArt(k);if(!(++artMiss%5))sharpArt(k,s)}   // still no picture: keep asking
    }
  }catch(e){setText('artist','Lost the connection to Spotify');clock.playing=false}
  setTimeout(poll,500)}
async function changeSong(k,s){
  key=k;stopTap();lines=[];view.setLines([]);offset=store.get('off|'+k)||0;showOffset();$('art').removeAttribute('src');sharpFor='';
  $('title').textContent=s.title;$('artist').textContent=s.artist;$('badge').textContent='searching';$('msg').textContent='Finding lyrics...';
  artwork(k,s);
  setTimeout(()=>{if(key===k&&!lines.length)showLyrics(false)},2500);
  const mine=store.get('sync|'+k);
  const found=mine?{lines:mine,words:true,from:'you'}:await findLyrics(s);
  if(key!==k)return;
  if(!found){$('badge').textContent='no lyrics';$('msg').textContent='No synced lyrics found for this song.';showLyrics(false);pinPhoto(k,s);return}
  showLyrics(true);lines=found.lines;view.setLines(lines);$('msg').textContent='';
  $('badge').textContent=found.from==='you'?'your own sync':found.words?'word-synced ('+found.from+')':'estimated word timing';
}
/* ---------- cover art: Spotify's small picture first, then a sharp copy if one matches ---------- */
function useCover(url,k){return new Promise(done=>{const img=new Image();
  img.onload=()=>{if(k===key&&pinned!==k){hasArt=true;unknown=false;document.body.classList.remove('nocover');$('art').src=url;back.set(img);coverInk=inkFromImage(img);applyAll()}done(true)};img.onerror=()=>done(false);
  if(url.startsWith('https:'))img.crossOrigin='anonymous';img.src=url})}
const plain=t=>String(t||'').toLowerCase().normalize('NFKD').replace(/\(.*?\)|\[.*?\]| - .*$/g,'').replace(/[^\p{L}\p{N}]/gu,'');
/* Spotify often hands Windows the new cover late, so the old one can arrive first: keep looking */
let artSeen='',artUrl='',sharpFor='',artAt=0,hasArt=false,unknown=false;
async function showUnknown(k){                                  // every source came up empty
  if(k!==key||hasArt||unknown)return;const u=unknownArt(),img=await picture(u.back);
  if(k!==key||hasArt)return;unknown=true;document.body.classList.add('nocover');$('art').src=u.cover;back.set(img);coverInk='255 255 255';applyAll()}
async function smtcArt(k){
  if(k!==key||sharpFor===k||pinned===k)return;
  artAt=performance.now();
  try{const r=await fetch('/art?t='+Date.now());if(!r.ok){if(performance.now()-songAt>4500)showUnknown(k);return}const blob=await r.blob();
    const bytes=new Uint8Array(await blob.arrayBuffer());let sum=bytes.length;for(let i=0;i<bytes.length;i+=97)sum=(sum*31+bytes[i])>>>0;
    const sig=k+'/'+sum;if(k!==key||sharpFor===k||sig===artSeen)return;
    const url=URL.createObjectURL(blob);
    if(await useCover(url,k)){artSeen=sig;if(artUrl)URL.revokeObjectURL(artUrl);artUrl=url}else URL.revokeObjectURL(url)}catch(e){}}
async function sharpArt(k,s){
  const who=s.artist.split(/,|&/)[0].trim();
  const found=await get('/cover?'+new URLSearchParams({term:who+' '+clean(s.title),entity:'song',limit:25}));
  if(k!==key)return;
  try{const hit=JSON.parse(found).results.find(r=>plain(r.artistName).includes(plain(who))&&s.album&&plain(r.collectionName)===plain(s.album));
    // only a cover from the same album: a near match could show the wrong picture
    if(hit&&await useCover(hit.artworkUrl100.replace('100x100bb','1200x1200bb'),k)&&k===key)sharpFor=k}catch(e){}}
/* no lyrics and an artist named in the title: show their picture instead, and keep it */
let pinned='';
async function pinPhoto(k,s){
  const url=await artistPhoto(s,!hasArt);if(!url||k!==key)return;
  const img=new Image();if(url.startsWith('https:'))img.crossOrigin='anonymous';
  img.onload=()=>{if(k!==key)return;pinned=k;hasArt=true;unknown=false;document.body.classList.remove('nocover');$('art').src=url;back.set(img);coverInk=inkFromImage(img);applyAll()};
  img.src=url}
let artTimers=[],songAt=0;
function artwork(k,s){
  artTimers.forEach(clearTimeout);pinned='';sharpFor='';artSeen='';hasArt=false;unknown=false;document.body.classList.remove('nocover');songAt=performance.now();back.clear();
  artTimers=[0,700,1600,3000,5000,8000,12000,20000].map(ms=>setTimeout(()=>smtcArt(k),ms));
  sharpArt(k,s)}

/* ---------- looks: style, font and colour (the island follows these) ---------- */
let {openMode,look,font,ink,glass,lglass,lall,bar,lsize,lw,lh,closed,res,fps,notch,eq}=prefs(),coverInk='255 255 255';
const back=backdrop($('backdrop')),gate=limiter();
const view=new LyricView($('lyrics'),{onJump:start=>jump(start),anchor:document.body.classList.contains('phone')?.42:undefined});
const cap=t=>t[0].toUpperCase()+t.slice(1);
const pages={styles:0,fonts:0};
function turn(k,d){const n=$(k).children.length;pages[k]=Math.min(n-1,Math.max(0,pages[k]+d));
  $(k).style.transform='translateX('+(-100*pages[k])+'%)';$(k+'n').textContent=(pages[k]+1)+' / '+n;
  document.querySelectorAll('[data-page="'+k+'"]').forEach(b=>b.disabled=+b.dataset.d<0?pages[k]===0:pages[k]===n-1)}
/* styles and fonts sit in the order you leave them in: six to a page, drag to move */
const LISTS={styles:{all:STYLES,pick:n=>setLook(n),now:()=>look},fonts:{all:Object.keys(FONTS),pick:n=>setFont(n),now:()=>font}};
const PER=6;let dragged=false;
const gone=k=>{const g=store.get('gone|'+k);return Array.isArray(g)?g.filter(n=>(k==='styles'?BUILTIN:Object.keys(FONTS)).includes(n)):[]};
let editing='',armed='';        // which list is being trimmed
function orderOf(k){const all=LISTS[k].all.filter(n=>!gone(k).includes(n)),saved=store.get('order|'+k);
  const mine=Array.isArray(saved)?saved.filter((n,i)=>all.includes(n)&&saved.indexOf(n)===i):[];
  return mine.concat(all.filter(n=>!mine.includes(n)))}            // anything new goes on the end
function build(k,page){
  const track=$(k);track.textContent='';
  orderOf(k).forEach((name,i)=>{if(i%PER===0){const p=document.createElement('div');p.className='pg';track.appendChild(p)}
    const b=document.createElement('button');b.dataset.v=name;b.textContent=k==='styles'?styleName(name):cap(name);if(k==='fonts')b.style.fontFamily=FONTS[name];
    b.classList.toggle('sel',name===LISTS[k].now());
    if(editing===k){b.classList.add('del');b.textContent=armed===name?'Tap again':'\u00d7 '+(k==='styles'?styleName(name):cap(name));b.onclick=()=>{b.blur();remove(k,name)}}
    else{b.onclick=()=>{b.blur();if(!dragged)LISTS[k].pick(name)};b.onpointerdown=e=>grab(e,k,name,b)}track.lastChild.appendChild(b)});
  turn(k,page-pages[k])}
function move(k,name,to){const list=orderOf(k);list.splice(list.indexOf(name),1);list.splice(to,0,name);store.set('order|'+k,list)}
function grab(e,k,name,b){
  if(e.button!==0)return;
  const x0=e.clientX,y0=e.clientY,r=b.getBoundingClientRect(),view=$(k).parentElement;
  let chip=null,over=null,edge=0,timer=0,x=x0,y=y0;const down=performance.now(),finger=e.pointerType==='touch';
  const inside=(el,m=0)=>{const q=el.getBoundingClientRect();return x>=q.left-m&&x<=q.right+m&&y>=q.top-m&&y<=q.bottom+m};
  const mark=el=>{if(over===el)return;over&&over.classList.remove('drop');over=el;over&&over.classList.add('drop')};
  const hover=()=>{const t=document.elementFromPoint(x,y),hit=t&&t.closest('#'+k+' button');mark(hit&&hit!==b&&!edge?hit:null)};
  const flip=d=>{if(d===edge)return;edge=d;clearInterval(timer);
    if(d){const go=()=>{turn(k,d);mark(null)};timer=setTimeout(()=>{go();timer=setInterval(go,750)},350)}else setTimeout(()=>chip&&hover(),560)};
  const onMove=ev=>{x=ev.clientX;y=ev.clientY;
    if(!chip){const far=Math.hypot(x-x0,y-y0);
      if(finger&&performance.now()-down<350){if(far>24)done({type:'pointercancel'});return}
      if(far<7)return;
      chip=b.cloneNode(true);chip.className='chip';chip.style.cssText+=`;width:${r.width}px;height:${r.height}px`;document.body.appendChild(chip);b.classList.add('lifted')}
    chip.style.transform=`translate(${x-r.width/2}px,${y-r.height/2}px) scale(1.06)`;
    const arrows=[...document.querySelectorAll('[data-page="'+k+'"]')],q=view.getBoundingClientRect(),level=y>q.top-6&&y<q.bottom+6;
    flip(inside(arrows[0],6)||(level&&x<q.left+14)?-1:inside(arrows[1],6)||(level&&x>q.right-14)?1:0);
    hover()};
  const done=ev=>{removeEventListener('pointermove',onMove);removeEventListener('pointerup',done);removeEventListener('pointercancel',done);
    clearInterval(timer);clearTimeout(timer);if(!chip)return;
    dragged=true;setTimeout(()=>dragged=false,0);
    const list=orderOf(k),page=pages[k];
    if(ev.type==='pointerup'){
      if(over)move(k,name,list.indexOf(over.dataset.v));
      else if(inside(view,10)||edge){const rest=list.filter(n=>n!==name);move(k,name,Math.min(rest.length,(page+1)*PER-1))}}
    mark(null);chip.remove();chip=null;build(k,page)};
  addEventListener('pointermove',onMove);addEventListener('pointerup',done);addEventListener('pointercancel',done)}
/* ---------- deleting and adding styles ---------- */
function refresh(){
  for(const [k,btn,back] of [['styles','edit','restore'],['fonts','editf','restoref']]){build(k,pages[k]);const n=gone(k).length;
    $(back).hidden=!(editing===k&&n);$(back).textContent='Restore '+n+' deleted';$(btn).textContent=editing===k?'Done':'Delete'}
  applyAll()}
function remove(k,name){
  const list=orderOf(k);if(list.length<2)return note('Keep at least one '+k.slice(0,-1));
  const custom=k==='styles'&&CUSTOM[name];
  if(custom&&armed!==name){armed=name;return refresh()}            // an added style cannot be restored, so ask twice
  armed='';const next=list[(list.indexOf(name)+1)%list.length];
  if(custom){const all={...store.get('custom')};delete all[name];store.set('custom',all);syncCustom()}
  else store.set('gone|'+k,[...gone(k),name]);
  if(LISTS[k].now()===name)LISTS[k].pick(next);refresh()}
for(const [k,btn,back] of [['styles','edit','restore'],['fonts','editf','restoref']]){
  $(btn).onclick=e=>{e.currentTarget.blur();editing=editing===k?'':k;armed='';refresh()};
  $(back).onclick=()=>{store.set('gone|'+k,[]);refresh()}}
const BRIEF=want=>`Design an animated lyric style for a music app. Each word of a lyric line appears as it is sung.
The style wanted: ${want||'something fresh and tasteful'}
Reply with one JSON object only, no other text:
{"name": "1 or 2 words, max 16 characters",
 "layout": "line" (words stay in their sentence) | "stair" (one word per row, stepping sideways) | "one" (one big word at a time),
 "enter": {"x": -4..4, "y": -4..4, "scale": 0..3, "rotate": -180..180, "rotateX": -100..100, "rotateY": -100..100, "skew": -40..40},
 "now": {"scale": 0.8..1.3, "color": "ink" | "accent" | "#rrggbb", "glow": 0..1, "underline": true|false, "pill": true|false},
 "past": {"opacity": 0.15..1, "x": -4..4, "y": -4..4, "scale": 0.2..1.5, "rotate": -45..45},
 "duration": 0.1..1.2, "bounce": 0..1, "loop": "none" | "float" | "pulse" | "wiggle"}
x and y are in em (y positive is down). "enter" is where a word comes from, "now" is the word being sung, "past" is where it goes afterwards.`;
const say=t=>$('makemsg').textContent=t;
function addStyle(text){
  let r=null;try{r=recipe(JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1)))}catch(e){}
  if(!r)return say('That answer had no style in it. Try again.');
  const id='ai-'+Date.now().toString(36);store.set('custom',{...store.get('custom'),[id]:r});syncCustom();
  setLook(id);editing='';refresh();turn('styles',Math.floor(orderOf('styles').indexOf(id)/PER)-pages.styles);say('Added "'+r.name+'".')}
$('addbtn').onclick=async e=>{e.currentTarget.blur();$('maker').hidden=!$('maker').hidden;say('');
  const h=window.host;if(h&&h.hasKey&&$('apikey')&&await h.hasKey())$('apikey').placeholder='API key saved. Type a new one to replace it'};
if($('make'))$('make').onclick=async()=>{
  const h=window.host;if(!h||!h.ai)return say('AI styles only work inside the app.');
  $('make').disabled=true;say('Designing...');
  try{const r=await h.ai(BRIEF($('want').value.trim()),$('apikey').value.trim());
    if(r.error)say(r.error);else{$('apikey').value='';addStyle(r.text)}}
  catch(e){say('Could not reach the AI. Check your connection.')}
  $('make').disabled=false};
$('copyp').onclick=async()=>{const t=BRIEF($('want').value.trim());
  try{await navigator.clipboard.writeText(t);say('Prompt copied.')}catch(e){$('paste').value=t;$('paste').select();say('Press Ctrl+C to copy the prompt, then clear the box.')}};
$('usep').onclick=()=>addStyle($('paste').value);
for(const k in LISTS){pages[k]=0;build(k,Math.floor(orderOf(k).indexOf(LISTS[k].now())/PER))}
for(const b of document.querySelectorAll('[data-reset]'))b.onclick=()=>{b.blur();const k=b.dataset.reset;store.set('order|'+k,[]);build(k,Math.floor(orderOf(k).indexOf(LISTS[k].now())/PER))};
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{b.blur();turn(b.dataset.page,+b.dataset.d)});
function applyAll(){applyVars(document.documentElement,{look,font,ink,glass,lglass,lall,res},coverInk);
  const set={openMode,eq,notch,glass,lglass,lall,bar,closed,res,fps};
  for(const [k,v] of [['lsize',lsize],['lw',lw],['lh',lh]]){const el=document.querySelector('[data-range='+k+']');el.value=v;$('o_'+k).textContent=v+'%'}
  $('lyrics').style.setProperty('--fs',lsize/100);$('lyrics').style.width=lw+'%';$('lyrics').style.height=lh+'%';
  for(const seg of document.querySelectorAll('[data-key]'))for(const b of seg.children)b.classList.toggle('sel',b.dataset.v===String(set[seg.dataset.key]));$('ink').textContent=ink;$('fontname').textContent=font;$('look').textContent=styleName(look);
  for(const [k,now] of [['styles',look],['fonts',font]])for(const b of $(k).querySelectorAll('button'))b.classList.toggle('sel',b.dataset.v===now)}
function setLook(name){stopTap();look=name;store.set('look',name);view.setLook(name);applyAll()}
function setFont(name){font=name;store.set('font',name);applyAll();redraw();document.fonts.load('800 40px '+FONTS[name]).then(redraw,()=>{})}
/* Safari can keep the old lettering on screen, so set the font on the lyrics themselves and build them again */
function redraw(){$('lyrics').style.fontFamily=FONTS[font]+',sans-serif';view.apply()}
function follow(k,name){const list=orderOf(k),next=list[(list.indexOf(name)+1)%list.length];LISTS[k].pick(next);turn(k,Math.floor(list.indexOf(next)/PER)-pages[k])}
function nextLook(){follow('styles',look)}
function nextFont(){follow('fonts',font)}
function nextInk(){ink=INKS[(INKS.indexOf(ink)+1)%INKS.length];store.set('ink',ink);applyAll()}

/* click a word: the song jumps to just before it */
function jump(start){command('seek',Math.max(0,start-offset-shift-LEAD-.05));view.resume()}
let prevFrame=performance.now(),frames=0,fpsAt=prevFrame,wasPlaying=false;
function frame(now){
  requestAnimationFrame(frame);                                 // once per screen refresh, up to the chosen limit
  if(!gate(now,mfps))return;
  back.draw(now,res==='hd'?24:30);
  if(++frames&&now-fpsAt>500){$('fps').textContent=Math.round(innerWidth*devicePixelRatio)+' x '+Math.round(innerHeight*devicePixelRatio)+' \u00b7 '+Math.round(frames*1000/(now-fpsAt))+' fps';frames=0;fpsAt=now}
  const real=position(),t=real+offset+shift+LEAD;
  if(clock.playing!==wasPlaying){wasPlaying=clock.playing;document.body.classList.toggle('playing',wasPlaying)}
  if(song&&song.duration&&scrub===null){{const p=(Math.round(Math.min(1,real/song.duration)*4000)/4000).toFixed(5),f=$('fill');if(f.dataset.p!==p){f.dataset.p=p;f.style.setProperty('--p',p)}}
    const txt=mmss(real);if(txt!==shownTime){shownTime=txt;$('t0').textContent=txt;$('t1').textContent='-'+mmss(Math.max(0,song.duration-real))}}
  view.frame(t,now)}

/* ---------- controls ---------- */
function note(text){$('note').textContent=text;$('note').style.display='block';clearTimeout(note.t);note.t=setTimeout(()=>$('note').style.display='none',4000)}
function command(what,t){
  if(what==='seek'){hold={until:performance.now()+2500};clock={pos:t,at:performance.now(),playing:clock.playing}}
  fetch('/cmd?do='+what+(t===undefined?'':'&t='+t.toFixed(3)),{method:'POST'}).then(r=>r.text()).then(ok=>{
    if(ok.trim()==='False'){hold=null;note(what==='seek'?'Spotify did not accept the jump':'Spotify did not respond')}}).catch(()=>{})}
$('play').onclick=e=>{e.currentTarget.blur();command('toggle')};$('next').onclick=()=>command('next');$('prev').onclick=()=>command('prev');
$('shuf').onclick=e=>{e.currentTarget.blur();document.body.classList.toggle('shuffling');command('shuffle')};
$('rep').onclick=e=>{e.currentTarget.blur();document.body.classList.toggle('repeat1');command('repeat')};
let scrub=null;                      // 0..1 while a finger or the mouse is dragging the bar
{const bar=$('bar'),at=e=>{const r=bar.getBoundingClientRect();return Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))};
 const show=()=>{$('fill').style.setProperty('--p',scrub.toFixed(4));$('t0').textContent=mmss(scrub*song.duration);$('t1').textContent='-'+mmss((1-scrub)*song.duration);shownTime=''};
 bar.style.touchAction='none';
 bar.onpointerdown=e=>{if(!song||!song.duration)return;e.preventDefault();bar.setPointerCapture(e.pointerId);scrub=at(e);show()};
 bar.onpointermove=e=>{if(scrub!==null){scrub=at(e);show()}};
 bar.onpointerup=()=>{if(scrub===null)return;command('seek',scrub*song.duration);scrub=null};
 bar.onpointercancel=()=>scrub=null}
function showOffset(){$('off').textContent=$('off2').textContent=(LEAD+offset).toFixed(1)+'s ahead'}
function nudge(d){offset=Math.round((offset+d)*10)/10;store.set('off|'+key,offset);showOffset()}

/* ---------- Spotify's volume (its slider in the Windows mixer) ---------- */
let volume=-1,volHeld=false,volSent=0,volTimer=0;
function showVolume(){$('vol').classList.toggle('off',volume<0);$('vfill').style.setProperty('--v',Math.max(0,volume))}
async function pollVolume(){
  try{const r=await (await fetch('/volume')).text();const v=parseFloat(r);if(!volHeld&&performance.now()-volSent>1500&&Number.isFinite(v)){volume=v;showVolume()}}catch(e){}
  setTimeout(pollVolume,2000)}
function setVolume(v){if(volume<0)return;volume=Math.min(1,Math.max(0,v));volSent=performance.now();showVolume();
  if(!volTimer)volTimer=setTimeout(()=>{volTimer=0;command('volume',volume)},60)}
const volAt=e=>{const r=$('vrail').getBoundingClientRect();setVolume((r.bottom-e.clientY)/r.height)};
$('vol').onpointerdown=e=>{volHeld=true;$('vol').setPointerCapture(e.pointerId);volAt(e)};
$('vol').onpointermove=e=>{if(volHeld)volAt(e)};
$('vol').onpointerup=$('vol').onpointercancel=()=>volHeld=false;
$('vol').addEventListener('wheel',e=>setVolume(volume-Math.sign(e.deltaY)*.05),{passive:true});

/* ---------- tap to sync: press Space as each word starts ---------- */
function startTap(){
  if(!lines.length)return;
  const flat=[];lines.forEach((l,i)=>l.words.forEach((w,j)=>flat.push({i,j,text:w.text})));
  tapping={flat,n:0,line:0,times:[]};command('seek',0);if(!clock.playing)command('toggle');
  view.setTap(0);
  $('tap').style.display='block';tapText()}
function tapText(){const w=tapping.flat[tapping.n];
  $('tap').innerHTML='Press <b>Space</b> the moment each word starts &middot; <b>Backspace</b> undo &middot; <b>Esc</b> cancel<br>Next: <b></b> ('+tapping.n+' of '+tapping.flat.length+')';
  $('tap').querySelectorAll('b')[3].textContent=w?w.text.trim():''}
function wordSpans(n){const w=tapping.flat[n];return view.els[w.i].div.querySelectorAll('.w')[w.j].querySelectorAll('.l')}
function tap(){
  const t=position()-.08;                                    // allow for reaction time
  const w=tapping.flat[tapping.n];tapping.times.push(t);tapping.line=w.i;view.setTap(w.i);
  wordSpans(tapping.n).forEach(e=>e.style.color='rgb(var(--ink,255 255 255))');tapping.n++;
  if(tapping.n>=tapping.flat.length)return saveTap();tapText()}
function untap(){if(!tapping.n)return;tapping.n--;tapping.times.pop();wordSpans(tapping.n).forEach(e=>e.style.color='rgb(var(--ink,255 255 255) / .33)');
  tapping.line=tapping.flat[Math.max(0,tapping.n-1)].i;tapText()}
function saveTap(){
  let n=0;const out=lines.map(l=>{const words=l.words.map(w=>({text:w.text,start:tapping.times[n++]}));
    words.forEach((w,j)=>{const next=tapping.times[n-words.length+j+1];w.end=Math.min(next??w.start+.9,w.start+1.6);if(j===words.length-1)w.end=Math.min(w.end,w.start+.7)});
    return{start:words[0].start,end:words.at(-1).end,words}});
  store.set('sync|'+key,out);offset=0;store.set('off|'+key,0);showOffset();stopTap();lines=out;view.setLines(out);$('badge').textContent='your own sync'}
function stopTap(){if(!tapping)return;tapping=null;$('tap').style.display='none';view.setTap(null)}
function showLyrics(on){
  if(on!==document.body.classList.contains('cover'))return;
  const parts=[$('artwrap'),$('deck')],from=parts.map(e=>e.getBoundingClientRect());
  parts.forEach(e=>e.getAnimations().forEach(x=>x.cancel()));document.body.classList.toggle('cover',!on);
  parts.forEach((e,i)=>{const p=from[i],q=e.getBoundingClientRect();if(p.width&&q.width)e.animate([{transformOrigin:'0 0',transform:`translate(${p.left-q.left}px,${p.top-q.top}px) scale(${p.width/q.width})`},{transformOrigin:'0 0',transform:'none'}],{duration:650,easing:'cubic-bezier(.3,1,.35,1)'})});
  requestAnimationFrame(()=>view.measure())}
function toggleLyrics(){stopTap();const on=document.body.classList.contains('cover');showLyrics(on);if(on)view.measure()}
document.querySelector('main').addEventListener('transitionend',e=>{if(e.target.tagName==='MAIN')view.measure()});
function menu(open){$('pop').classList.toggle('open',open);if(open)sheet(false)}
function sheet(open){$('sheet').classList.toggle('open',open);if(open)$('pop').classList.remove('open')}
const ACT={toggle:()=>command('toggle'),prev:()=>command('prev'),next:()=>command('next'),
  style:()=>nextLook(),font:()=>nextFont(),
  louder:()=>setVolume(volume+.05),quieter:()=>setVolume(volume-.05),colour:()=>nextInk(),lyrics:toggleLyrics,
  full:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen(),
  sooner:()=>nudge(.1),later:()=>nudge(-.1),
  sync:()=>{menu(false);if(document.body.classList.contains('cover'))toggleLyrics();startTap()},
  fps:()=>$('fps').style.display=$('fps').style.display==='block'?'none':'block',
  menu:()=>menu(!$('pop').classList.contains('open'))};
const KEYS={' ':'toggle',arrowleft:'prev',arrowright:'next',v:'style',t:'font',arrowup:'louder',arrowdown:'quieter',c:'colour',l:'lyrics',f:'full',']':'sooner','[':'later',s:'sync',p:'fps',k:'menu'};
addEventListener('keydown',e=>{
  if(e.target.tagName==='TEXTAREA'||(e.target.tagName==='INPUT'&&e.target.type!=='range'))return;   // typing, not a shortcut
  if(e.target.type==='range'&&e.key.startsWith('Arrow'))return;
  if((e.repeat&&!/^Arrow(Up|Down)$/.test(e.key))||e.ctrlKey||e.altKey||e.metaKey)return;
  if(tapping){if(e.code==='Space'){e.preventDefault();tap()}else if(e.code==='Backspace'){e.preventDefault();untap()}else if(e.code==='Escape'){stopTap()}return}
  if(e.code==='Escape'){sheet(false);return menu(false)}
  const what=KEYS[e.key.toLowerCase()];if(what){e.preventDefault();ACT[what]()}});
$('pop').onclick=e=>{const b=e.target.closest('button');if(b){b.blur();ACT[b.dataset.do]()}};
$('keys').onclick=e=>{e.currentTarget.blur();ACT.menu()};
$('lyr').onclick=e=>{e.currentTarget.blur();toggleLyrics()};
addEventListener('pointerdown',e=>{if(!e.target.closest('#pop,#keys'))menu(false);if(!e.target.closest('#sheet,#tab,#more'))sheet(false)});
$('tab').onclick=e=>{e.currentTarget.blur();sheet(!$('sheet').classList.contains('open'))};
$('fs').onclick=e=>{e.currentTarget.blur();ACT.full()};
$('soon').onclick=e=>{e.currentTarget.blur();nudge(.1)};$('later').onclick=e=>{e.currentTarget.blur();nudge(-.1)};
function tick(){$('clock').textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/\s?[ap]\.?m\.?/i,'')}
tick();setInterval(tick,5000);
document.addEventListener('fullscreenchange',()=>setTimeout(()=>view.measure(),60));
view.setLook(look);applyAll();redraw();showOffset();
requestAnimationFrame(frame);poll();pollVolume();

/* ---------- display settings ---------- */
function screenInfo(){const i=window.host&&window.host.info&&window.host.info();if(!i)return;
  $('screen').textContent='Your screen: '+i.width+' x '+i.height+(i.hz?' at '+i.hz+' Hz':'')+'. Frames cannot go above the screen\'s Hz. Window size applies outside full screen; full screen always uses the screen\'s own resolution. FHD also turns off the line blur.'}
const FLAGS={glass:v=>glass=v,lglass:v=>lglass=v,lall:v=>lall=v,bar:v=>bar=v,closed:v=>closed=v};
function setting(key,value){
  if(FLAGS[key]){const on=value==='true';FLAGS[key](on);store.set(key,on)}
  else if(key==='fps'){fps=+value;store.set(key,fps)}
  else if(key==='openMode'){openMode=value;store.set(key,openMode)}
  else if(key==='eq'){eq=value;store.set(key,eq)}
  else if(key==='notch'){notch=value;store.set(key,notch)}
  else{res=value;store.set(key,res);if(window.host&&window.host.resize)window.host.resize(res);view.apply()}
  applyAll()}
for(const el of document.querySelectorAll('[data-range]'))el.oninput=()=>{const k=el.dataset.range,v=+el.value;
  if(k==='lsize')lsize=v;else if(k==='lw')lw=v;else lh=v;store.set(k,v);applyAll();view.measure()};
for(const seg of document.querySelectorAll('[data-key]'))for(const b of seg.children)b.onclick=()=>{b.blur();setting(seg.dataset.key,b.dataset.v)};
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{b.blur();$('tabs').style.transform='translateX('+(-100*b.dataset.tab)+'%)';
  for(const o of document.querySelectorAll('[data-tab]'))o.classList.toggle('sel',o===b);screenInfo()};
store.watch(()=>{syncCustom();({openMode,look,font,ink,glass,lglass,lall,bar,lsize,lw,lh,closed,res,fps,notch,eq}=prefs());applyAll()});
screenInfo();

/* ---------- liquid glass: the edges of a panel bend what is behind them, like a thick lens ---------- */
function lens(el,bezel=22,depth=46){
  const id='lens-'+el.id;let size='';
  document.body.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute"><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage result="map" x="0" y="0" preserveAspectRatio="none"/><feDisplacementMap in="SourceGraphic" in2="map" scale="${depth}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  const image=document.querySelector('#'+id+' feImage');
  new ResizeObserver(()=>{
    const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h||size===w+'x'+h)return;size=w+'x'+h;
    const r=Math.min(parseFloat(getComputedStyle(el).borderRadius)>=w/2||getComputedStyle(el).borderRadius.includes('%')?w/2:parseFloat(getComputedStyle(el).borderRadius)||0,w/2,h/2),edge=Math.min(bezel,w/2,h/2);
    const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),data=g.createImageData(w,h),p=data.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=x+.5-w/2,dy=y+.5-h/2,qx=Math.abs(dx)-(w/2-r),qy=Math.abs(dy)-(h/2-r);
      let nx=0,ny=0,inside;
      if(qx>0&&qy>0){const l=Math.hypot(qx,qy);inside=r-l;nx=qx/l;ny=qy/l}
      else if(qx>qy){inside=r-qx;nx=1}else{inside=r-qy;ny=1}
      const t=Math.max(0,1-Math.max(0,inside)/edge),bend=t*t,i=(y*w+x)*4;
      p[i]=128-127*bend*nx*Math.sign(dx);p[i+1]=128-127*bend*ny*Math.sign(dy);p[i+2]=128;p[i+3]=255}
    g.putImageData(data,0,0);
    image.setAttribute('width',w);image.setAttribute('height',h);image.setAttribute('href',c.toDataURL());
    el.style.setProperty('--lens','url(#'+id+')')}).observe(el)}
for(const id of ['sheet','pop'])lens($(id),26,54);
for(const id of ['fs','keys'])lens($(id),14,28);
$('more').onclick=e=>{e.currentTarget.blur();sheet(!$('sheet').classList.contains('open'))};
$('lyr2').onclick=e=>{e.currentTarget.blur();toggleLyrics()};
'use strict';
/* Add-on: a word spacing slider, and the line position on a sideways iPhone */
(()=>{
const row=document.createElement('div');row.className='row';
row.innerHTML='<span>Word spacing</span><input type="range" id="wsr" min="-10" max="100" step="5"><output id="wso"></output>';
document.querySelector('[data-range=lsize]').closest('.row').after(row);
const set=v=>{$('wsr').value=v;$('wso').textContent=v+'%';$('lyrics').style.setProperty('--ws',v/100+'em')};
set(+store.get('wspace')||0);
$('wsr').oninput=()=>{const v=+$('wsr').value;store.set('wspace',v);set(v);view.measure()};

const phone=Math.min(screen.width,screen.height)<500;
function seat(){if(!phone||innerHeight>innerWidth)return;view.opts.anchor=.49;view.measure()}
addEventListener('resize',seat);addEventListener('load',seat);seat();
})();
