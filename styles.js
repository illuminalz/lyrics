'use strict';
/* Add-on styles. Apple-style ones reuse the Apple list and add one touch. */
(()=>{
const APPLE=['lift','bubble','pencil','swell','glint'],FLAT=['thump','dash','sticker','wipe','twin','thicken','boost','chalk','ledge','mist','drift','tide','hush'];
for(const n of [...APPLE,...FLAT])if(!BUILTIN.includes(n))BUILTIN.push(n);
syncCustom();
/* finer steps in the word fill, so it moves on every frame */
LyricView.prototype.paint=function(o,t,flat){const look=this.shown(),hi=!flat&&look==='highlighter';let from=0,to=o.letters.length;
  if(!flat&&o.words.length>40){const c=Math.max(0,o.cur??0);from=o.words[Math.max(0,c-10)].l0;to=o.words[Math.min(o.words.length-1,c+8)].l1}
  for(let n=from;n<to;n++){const L=o.letters[n],p=Math.min(1,Math.max(0,(t-L.start)/Math.max(.07,L.len)));
    const a=flat?(p?.92:.33):Math.round((.33+.67*p)*250)/250,lift=flat||hi||p<=0||look==='wave'?0:Math.round(Math.min(1,(t-L.start)/.35)*120)/120,dark=hi&&p>.45,lit=!flat&&p>0,id=a+'|'+lift+dark+lit;
    if(id===L.v)continue;L.v=id;L.e.classList.toggle('lit',lit);L.e.classList.toggle('dark',dark);L.e.style.setProperty('--a',hi?Math.max(.5,a):a);L.e.style.transform=lift?'translate3d(0,'+(-lift*.015)+'em,0)':''}};
const P=LyricView.prototype,solo=P.solo,apply=P.apply;
P.solo=function(){return APPLE.includes(this.shown())?false:solo.call(this)};
P.apply=function(){const s=this.shown(),a=APPLE.includes(s);
  apply.call(this);if(a){this.root.dataset.v=s;this.root.dataset.look='apple'}else delete this.root.dataset.v};
})();
