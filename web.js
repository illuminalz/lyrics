'use strict';
/* iPad and iPhone version. The screens are the desktop app's own; this file stands in for the Windows parts:
   it signs in to Spotify and answers the same requests (/now, /art, /cmd ...) the desktop app answered. */
(()=>{
const real=window.fetch.bind(window);
const HOME=location.origin+location.pathname.replace(/index\.html$/,'');
const SCOPES='user-read-playback-state user-modify-playback-state user-read-currently-playing user-library-read user-library-modify';
const ls={get:k=>{try{return localStorage.getItem('sp_'+k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem('sp_'+k,v)}catch(e){}},del:k=>{try{localStorage.removeItem('sp_'+k)}catch(e){}}};
const tell=t=>{if(typeof note==='function')note(t)};

/* ---------- sign in (PKCE: no secret is stored anywhere) ---------- */
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function signIn(id){
  ls.set('client',id);
  const verifier=b64(crypto.getRandomValues(new Uint8Array(48))),state=b64(crypto.getRandomValues(new Uint8Array(12)));
  ls.set('verifier',verifier);ls.set('state',state);
  const challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  location.assign('https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:id,response_type:'code',redirect_uri:HOME,scope:SCOPES,state,code_challenge_method:'S256',code_challenge:challenge}))}
async function token(body){
  const r=await real('https://accounts.spotify.com/api/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:ls.get('client'),...body})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){if(j.error==='invalid_grant'){ls.del('access');ls.del('refresh');setup('Your Spotify sign-in expired. Sign in again.')}throw new Error(j.error_description||j.error||'sign-in failed')}
  ls.set('access',j.access_token);ls.set('until',Date.now()+(j.expires_in-60)*1000);if(j.refresh_token)ls.set('refresh',j.refresh_token)}
let renewing=null;
async function access(){
  if(Date.now()<+ls.get('until')&&ls.get('access'))return ls.get('access');
  if(!ls.get('refresh'))return null;
  renewing=renewing||token({grant_type:'refresh_token',refresh_token:ls.get('refresh')}).finally(()=>renewing=null);
  await renewing;return ls.get('access')}
let quiet=+ls.get('quiet')||0,strikes=0;                                                      // Spotify asked us to slow down until this time
async function api(path,method='GET'){
  if(Date.now()<quiet)return{ok:false,status:429,text:async()=>''};          // still told to wait: send nothing
  const t=await access();if(!t)return null;
  const r=await real('https://api.spotify.com/v1/me/player'+path,{cache:'no-store',method,headers:{authorization:'Bearer '+t}});
  if(r.status===429){quiet=Date.now()+(+r.headers.get('retry-after')||Math.min(600,30*2**strikes++))*1000;ls.set('quiet',quiet)}else if(r.ok)strikes=0;
  if(r.status===401)ls.set('until',0);
  return r}

/* ---------- what is playing: ask every few seconds, count the time in between ---------- */
let recent=[];                                    // where the last few answers say the song started
let now={found:false},at=0,asked=0,busy=null,art='',device=null;
let why='';                                       // the reason no song is showing, put on screen
{const a=document.getElementById('artist'),plain='Play a song in the Spotify app';
 new MutationObserver(()=>{if(why&&a.textContent===plain)a.textContent=why}).observe(a,{childList:true})}
let liked=null,likedId='';
let want={};                                      // a shuffle or repeat tap Spotify may not report yet
async function library(id,method='GET'){
  const t=await access();if(!t||Date.now()<quiet)return null;
  return real('https://api.spotify.com/v1/me/library'+(method==='GET'?'/contains':'')+'?uris='+encodeURIComponent('spotify:track:'+id),{method,headers:{authorization:'Bearer '+t}})}
async function checkLiked(id){likedId=id;liked=null;const r=await library(id);if(r&&r.ok)liked=(await r.json())[0];else if(r&&r.status===429)likedId=''}
async function ask(){
  asked=Date.now();const sent=Date.now();
  const r=await api('');if(!r){why='Not signed in: tap \u22ef, Display, Sign out';return}

  if(r.status===204){why='Spotify reports nothing playing';now={found:false};device=null;return}
  if(r.status!==200)why='Spotify error '+r.status+(r.status===429?': waiting '+Math.max(1,Math.ceil((quiet-Date.now())/60000))+' min, then retrying':r.status===403?': access refused':'');
  if(r.status===403){const t=await r.text();tell(/premium/i.test(t)?'Spotify says this needs Premium':'Add your account under User Management in your Spotify app');return}
  if(!r.ok)return;
  const s=await r.json(),i=s.item;device=s.device||null;
  why='';
  if(!i||s.currently_playing_type!=='track'){why='Spotify is playing '+(s.currently_playing_type||'something else')+', not a song';now={found:false};return}
  now={found:true,title:i.name,artist:i.artists.map(a=>a.name).join(', '),album:i.album.name,duration:i.duration_ms/1000,position:(s.progress_ms||0)/1000,playing:s.is_playing,repeat:s.repeat_state,shuffle:!!(s.shuffle_state||s.smart_shuffle)};
  for(const k in want){if(Date.now()>want[k].until||now[k]===want[k].v)delete want[k];else now[k]=want[k].v}
  art=i.album.images[0]?.url||'';at=(sent+Date.now())/2;
  steady(i.id);now.id=i.id;if(i.id!==likedId)checkLiked(i.id).catch(()=>{})}
/* Spotify's position is often a bit old, never much ahead. Keep the last few answers and go by
   the second freshest, so one late or odd answer cannot drag the lyrics around. */
let track='';
function steady(id){
  if(!now.playing){recent=[];return}
  const began=at/1000-now.position;
  if(id!==track||(recent.length&&Math.abs(began-recent[recent.length-1])>1.5))recent=[];    // new song or a jump
  track=id;recent.push(began);if(recent.length>6)recent.shift();
  const sorted=recent.slice().sort((a,b)=>a-b);
  now.position=Math.min(now.duration,at/1000-sorted[Math.min(1,sorted.length-1)])}
function current(){
  const s={...now,liked};if(s.found&&s.playing)s.position=Math.min(s.duration,s.position+(Date.now()-at)/1000);return s}
async function playing(){
  const ending=now.found&&now.playing&&current().position>=now.duration-.3;
  if(!busy&&Date.now()>quiet&&Date.now()-asked>(ending?1500:now.found?(now.playing?5000:6000):8000))busy=ask().catch(e=>{why='Sign-in problem: '+e.message}).finally(()=>busy=null);
  if(busy&&!at)await busy;
  return current()}

async function command(what,value){
  const s=current();let r;
  if(what==='like'){if(!s.id)return false;const next=!liked;r=await library(s.id,next?'PUT':'DELETE');
    if(r&&r.ok){liked=next;tell(next?'Added to Liked Songs':'Removed from Liked Songs');return true}
    tell(r&&r.status===403?'Sign out and sign in again to use Liked Songs':'Could not reach Liked Songs');return false}
  if(what==='toggle')r=await api(s.playing?'/pause':'/play','PUT');
  else if(what==='next')r=await api('/next','POST');
  else if(what==='prev'){                          // as Spotify does: restart first, then go back
    if(s.position>3){what='seek';value=0}else{r=await api('/previous','POST');if(!r||!r.ok){what='seek';value=0}}
    if(what==='seek')r=await api('/seek?position_ms=0','PUT')}
  else if(what==='seek')r=await api('/seek?position_ms='+Math.round(value*1000),'PUT');
  else if(what==='volume')r=await api('/volume?volume_percent='+Math.round(value*100),'PUT');
  else if(what==='repeat'){value={off:'context',context:'track',track:'off'}[s.repeat]||'context';r=await api('/repeat?state='+value,'PUT')}
  else if(what==='shuffle')r=await api('/shuffle?state='+!s.shuffle,'PUT');
  if(!r||!r.ok){if(r&&r.status===404)tell('Start a song in the Spotify app first');return false}
  recent=[];
  if(what==='toggle'){now={...s,playing:!s.playing};at=Date.now()}
  if(what==='repeat'){want.repeat={v:value,until:Date.now()+8000};now={...s,repeat:value};at=Date.now()}
  if(what==='shuffle'){want.shuffle={v:!s.shuffle,until:Date.now()+8000};now={...s,shuffle:!s.shuffle};at=Date.now()}
  if(what==='seek'){now={...s,position:+value};at=Date.now()}
  asked=Date.now()-(what==='next'||what==='prev'?4000:2000);       // check again shortly
  return true}

/* ---------- the same addresses the desktop app served ---------- */
const reply=(body,status=200)=>new Response(body,{status});
window.fetch=async(input,init)=>{
  if(typeof input!=='string'||input[0]!=='/')return real(input,init);
  const u=new URL(input,location.origin),p=u.pathname,q=u.searchParams;
  if(p==='/now')return reply(JSON.stringify(await playing()));
  if(p==='/art')return art?real(art):reply('',404);
  if(p==='/volume')return reply(String(device&&device.supports_volume?device.volume_percent/100:-1));
  if(p==='/cmd')return reply(await command(q.get('do'),q.get('t'))?'True':'False');
  const SOURCES={'/lrclib/get':'https://lrclib.net/api/get','/lrclib/search':'https://lrclib.net/api/search','/lrcmux':'https://api.lrcmux.dev/get'};
  if(SOURCES[p])return real(SOURCES[p]+u.search,{signal:AbortSignal.timeout(9000)});
  return reply('',404)};

/* ---------- first run ---------- */
function setup(message=''){
  const box=document.getElementById('setup');box.hidden=false;
  document.getElementById('redirect').textContent=HOME;
  document.getElementById('client').value=ls.get('client')||'';
  document.getElementById('setupmsg').textContent=message}
document.getElementById('signin').onclick=()=>{
  const id=document.getElementById('client').value.trim();
  if(!/^[0-9a-f]{32}$/i.test(id))return void(document.getElementById('setupmsg').textContent='A Client ID is 32 letters and numbers. Copy it from your Spotify app.');
  signIn(id)};
document.getElementById('signout').onclick=()=>{['access','refresh','until'].forEach(ls.del);setup('Signed out.')};
(async()=>{
  const q=new URLSearchParams(location.search),code=q.get('code');
  if(code||q.get('error')){history.replaceState(null,'',location.pathname);
    if(!code||q.get('state')!==ls.get('state'))return setup('Sign-in was not completed. Try again.');
    try{await token({grant_type:'authorization_code',code,redirect_uri:HOME,code_verifier:ls.get('verifier')});asked=0}catch(e){return setup('Spotify refused the sign-in: '+e.message)}}
  else if(!ls.get('refresh'))setup()})();

/* ---------- touch: drag the Apple and Ripple lists to look ahead ---------- */
let y=null;const view_=document.getElementById('lyrics');
view_.addEventListener('touchstart',e=>y=e.touches[0].clientY,{passive:true});
view_.addEventListener('touchmove',e=>{if(y===null)return;const n=e.touches[0].clientY;if(typeof view!=='undefined')view.wheel(y-n);y=n},{passive:true});

/* keep the screen on while the lyrics are showing */
const awake=()=>{if(document.visibilityState==='visible'){navigator.wakeLock?.request('screen').catch(()=>{});asked=0}};
document.addEventListener('visibilitychange',awake);document.addEventListener('pointerdown',awake,{once:true});awake();
})();
