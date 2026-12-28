'use strict';
/* Remember lyrics on this device, so a song played again shows them at once */
(()=>{
if(typeof findLyrics!=='function')return;
const search=findLyrics,KEY='lyrcache',MAX=80,DAY=86400000;
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}};
const write=list=>{while(list.length){try{localStorage.setItem(KEY,JSON.stringify(list));return}catch(e){list=list.slice(0,Math.floor(list.length/2))}}};
findLyrics=async function(s){
  const id=[s.artist,s.title,Math.round(s.duration)].join('|'),list=read(),hit=list.find(e=>e.id===id);
  // word-by-word lyrics are kept; line-by-line ones are looked up again after a day, in case better ones appear
  if(hit&&(hit.found.words||Date.now()-hit.at<DAY))return hit.found;
  const found=await search(s)||(hit&&hit.found)||null;
  if(found)write([{id,at:Date.now(),found},...read().filter(e=>e.id!==id)].slice(0,MAX));
  return found};
})();
