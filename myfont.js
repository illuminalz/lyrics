'use strict';
/* + Add font: fonts you pick from this device. Names are kept in localStorage, the files in IndexedDB */
(()=>{
const names=()=>{const n=store.get('myfonts');return Array.isArray(n)?n:[]};
const db=()=>new Promise((ok,no)=>{const q=indexedDB.open('myfonts',1);q.onupgradeneeded=()=>q.result.createObjectStore('f');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const run=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>{d.close();ok(r.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}})};
/* runs before the font list is built, so your fonts are in it */
for(const name of names()){FONTS[name]='"Mine '+name+'"';
  run('readonly',s=>s.get(name)).then(bytes=>bytes&&new FontFace('Mine '+name,bytes).load()).then(face=>{if(face){document.fonts.add(face);dispatchEvent(new Event('resize'))}}).catch(()=>{})}
const after=document.getElementById('restoref');if(!after)return;
const add=document.createElement('button');add.className='wide';add.textContent='+ Add font';
const file=document.createElement('input');file.type='file';file.hidden=true;
const msg=document.createElement('p');msg.className='hint';
after.after(add,file,msg);
add.onclick=()=>{add.blur();msg.textContent='';file.value='';file.click()};
file.onchange=async()=>{const f=file.files[0];if(!f)return;
  if(!/\.(ttf|otf|woff2?)$/i.test(f.name)){msg.textContent='Pick a TTF, OTF or WOFF font file.';return}
  if(f.size>8e6){msg.textContent='That font is over 8 MB.';return}
  const name=f.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,24)||'My font';
  if(FONTS[name]){msg.textContent='A font called '+name+' is already there.';return}
  try{const bytes=await f.arrayBuffer();await new FontFace('check',bytes.slice(0)).load();
    await run('readwrite',s=>s.put(bytes,name));store.set('myfonts',[...names(),name]);store.set('font',name);location.reload()}
  catch(e){msg.textContent='That font could not be added.'}};
})();
