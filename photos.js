'use strict';
/* A picture for songs that have no cover of their own.
   Five artists have their own pictures, used when the song's title or artist names them.
   For anyone else named in the title it is one of their album covers from Apple's catalogue. */
const artistPhoto=(()=>{
const OWN=[[/\bdrake\b/,'drake'],[/\btory\s*lanez\b/,'torylanez'],[/\bbryson\s*tiller\b/,'brysontiller'],[/\bchris\s*brown\b/,'chrisbrown'],
  [/\b(party\s*next\s*door|pnd)\b/,'partynextdoor']];
const flat=t=>String(t||'').toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]/gu,'');
const NOT_A_NAME=/\b(remix|mix|version|edit|live|remaster(ed)?|instrumental|interlude|intro|outro|acoustic|slowed|reverb|sped up|mono|stereo|radio|original|soundtrack|from|demo|skit|part|pt)\b/i;
const names=t=>String(t||'').split(/,|&|\s+x\s+|\s+(?:feat|ft)\.?\s+/i).map(n=>n.trim()).filter(n=>flat(n).length>1&&!NOT_A_NAME.test(n));
/* other artists: who in this title could be a name? */
function candidates(s,noArt){
  const title=String(s.title||''),out=[];
  for(const m of title.matchAll(/\b(?:feat|ft)\.?\s+([^\(\)\[\]]+?)(?=$|[\(\)\[\]]|\s[-–—|]\s)/gi))out.push(...names(m[1]));
  for(const n of names(s.artist))if(flat(title).includes(flat(n)))out.push(n);
  /* "Artist - Song", as files you added yourself are often named. Only when there is no cover, so a normal song's title is left alone */
  const parts=title.split(/\s[-–—|]\s/);
  if(noArt&&parts.length>1)out.push(...names(parts[0].replace(/[\(\[].*?[\)\]]/g,'')));
  return [...new Set(out)].slice(0,3)}
/* the iPad and iPhone have no desktop app to ask for them, so they ask Apple directly */
const web=!!document.querySelector('script[src^="web.js"]');
let count=0;
const direct=query=>new Promise(done=>{
  const name='albumsFound'+(++count),tag=document.createElement('script');
  const end=v=>{clearTimeout(timer);tag.remove();window[name]=()=>{};done(v)},timer=setTimeout(()=>end(null),9000);
  window[name]=end;tag.onerror=()=>end(null);tag.src='https://itunes.apple.com/search?'+query+'&callback='+name;document.head.append(tag)});
const local=async query=>{try{const r=await fetch('/cover?'+query);return r.ok?await r.json():null}catch(e){return null}};
const known=new Map();
async function album(name){
  const key=flat(name);if(known.has(key))return known.get(key);
  const data=await(web?direct:local)(String(new URLSearchParams({term:name,entity:'album',attribute:'artistTerm',limit:25})));
  if(!data||!data.results)return null;                       // no answer: ask again next time
  const theirs=data.results.filter(r=>flat(r.artistName)===key&&r.artworkUrl100);
  const best=theirs.find(r=>!/ - (single|ep)$/i.test(r.collectionName))||theirs[0];
  const url=best?best.artworkUrl100.replace('100x100bb','1000x1000bb'):null;
  known.set(key,url);return url}
return async(s,noArt)=>{
  const title=(String(s.title||'')+' | '+String(s.artist||'')).toLowerCase();
  const mine=OWN.map(([re,file])=>({at:title.search(re),file})).filter(m=>m.at>=0).sort((a,b)=>a.at-b.at)[0];
  if(mine)return'photo-'+mine.file+'.jpg';
  for(const n of candidates(s,noArt)){const url=await album(n);if(url)return url}
  return null}})();
