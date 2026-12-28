'use strict';
/* One lyric display. The lyrics window and the island each make their own; lyrics.css styles both. */
class LyricView{
  constructor(root,opts={}){
    this.root=root;this.opts=opts;root.classList.add('lv');
    root.innerHTML='<div class="ring"></div><div class="list"></div><div class="under"></div>';
    this.list=root.querySelector('.list');this.under=root.querySelector('.under');
    this.look='apple';this.lines=[];this.els=[];this.active=-2;this.at=0;this.scroll=0;this.tops=[];this.tap=null;this.browsing=false;this.browsedAt=0;
    new ResizeObserver(()=>this.measure()).observe(root);
    if(!opts.noWheel)root.addEventListener('wheel',e=>this.wheel(e.deltaY),{passive:true});
  }
  shown(){return this.tap!==null?'apple':this.look}              // tapping needs the whole list on screen
  solo(){return !['apple','ripple'].includes(this.shown())}
  cont(){const s=this.shown();return CONT.includes(s)||(!!CUSTOM[s]&&CUSTOM[s].layout==='one')}
  setLook(look){this.look=look;this.apply()}
  setTap(line){const was=this.tap!==null;this.tap=line;if(was!==(line!==null))this.apply()}
  apply(){const s=this.shown();this.root.dataset.look=CUSTOM[s]?'custom':PAIRS[s]||s;this.root.dataset.custom=CUSTOM[s]?s:'';this.root.classList.toggle('solo',this.solo());this.render(this.lines)}
  setLines(lines){this.lines=lines;this.apply()}
  measure(){const h=this.root.clientHeight;this.h=h;this.tops=this.els.map(o=>o.div.offsetTop+Math.min(o.div.offsetHeight,h*.2)/2);this.place(true);
    if(this.shown()==='ribbon'&&this.seen&&this.els.includes(this.seen.o))this.ribbon(this.seen.o,this.seen.cur)}
  render(ls){
    if(this.tap===null&&PAIRS[this.shown()])ls=ls.map(l=>{const words=[];
      for(let i=0;i<l.words.length;i+=2){const a=l.words[i],b=l.words[i+1];
        words.push(b?{text:a.text.replace(/\s*$/,' ')+b.text,start:a.start,end:b.end,parts:[a,b]}:a)}
      return{...l,words}});
    if(this.tap===null&&this.cont()&&ls.length)ls=[{start:ls[0].start,end:ls.at(-1).end,words:ls.flatMap(l=>l.words.map((w,j)=>j===l.words.length-1&&!/\s$/.test(w.text)?{...w,text:w.text+' '}:w))}];
    this.cut=ls;const box=this.list;box.textContent='';this.root.classList.remove('browse');this.active=-2;this.at=0;this.browsing=false;this.under.textContent='';
    this.last=-1e9;this.els=ls.map(l=>{const div=document.createElement('div');div.className='line';const letters=[],words=[];
      div.style.setProperty('--n',l.words.length);
      let n0=0;
      l.words.forEach((w,j)=>{const ws=document.createElement('span');ws.className='w s'+(j%6);ws.style.setProperty('--step',j%4);ws.dataset.t=w.text.trim();ws.style.setProperty('--slot',j%6);ws.style.setProperty('--j',j);ws.style.setProperty('--sway',[-1.5,-.5,.5,1.5,.5,-.5][j%6]);
        let gap='';ws.style.setProperty('--c',Math.max(3,Array.from(w.text).length));
        for(const part of w.parts||[w]){const chars=Array.from(part.text);const n=chars.filter(c=>c.trim()).length||1;let i=0;
          for(const ch of chars){if(!ch.trim()){gap+=ch;continue}
            if(gap&&ws.firstChild){ws.append(gap);gap=''}
            const e=document.createElement('span');e.className='l';e.textContent=ch;e.style.setProperty('--i',n0++);ws.appendChild(e);
            const len=(part.end-part.start)*QUICK/n;letters.push({e,start:part.start+i*len,len,v:''});i++}}
        ws.onclick=()=>{if(this.opts.onJump&&this.tap===null)this.opts.onJump(w.start)};div.appendChild(ws);if(gap)div.append(gap);
        words.push({e:ws,start:w.start,len:(w.end-w.start)*QUICK,p:-1,state:''})});
      let peek=null;const after=ls[ls.indexOf(l)+1];
      if(after&&this.solo()&&after.words[0]){peek=document.createElement('span');const j=l.words.length,t=after.words[0].text.trim();
        peek.className='w peek s'+(j%6);peek.textContent=t;peek.style.setProperty('--step',j%4);peek.style.setProperty('--c',Math.max(3,t.length));div.appendChild(peek)}
      div.style.setProperty('--cur',0);
      if(this.cont())words.forEach((w,j)=>w.e.classList.toggle('far',j>4));
      let at=0;for(const w of words){w.l0=at;at+=Array.from(w.e.textContent).filter(c=>c.trim()).length;w.l1=at}
      box.appendChild(div);return{peek,div,letters,words,text:l.text||l.words.map(w=>w.text).join('')}});
    this.h=this.root.clientHeight;this.tops=this.els.map(o=>o.div.offsetTop+Math.min(o.div.offsetHeight,this.h*.2)/2);
    this.style();this.place(true)}
  /* Apple Music scroll: each line springs up a beat after the one above it */
  place(instant){
    if(!this.els.length||this.solo()){this.els.forEach(o=>{o.div.style.transform='';o.div.style.transitionDelay=''});return}
    if(!this.browsing)this.scroll=this.h*(this.opts.anchor||.46)-(this.tops[this.at]||0);
    this.els.forEach((o,i)=>{o.div.style.transitionDelay=instant||this.browsing?'0ms':Math.min(9,Math.max(0,i-this.at+1))*45+'ms,0ms';
      o.div.style.transform='translate3d(0,'+Math.round(this.scroll*devicePixelRatio)/devicePixelRatio+'px,0)'})}
  style(){const solo=this.solo(),tapping=this.tap!==null,a=this.active;
    this.els.forEach((o,i)=>{const d=a<0?i+1:Math.abs(i-a),on=i===a||(a<0&&i===0&&!solo);
      o.div.classList.toggle('on',on);o.div.classList.toggle('past',a>=0&&i<a);o.div.classList.toggle('near',d<=8);
      const blur=false;                                          // live blur costs too many frames
      o.div.classList.toggle('blur',blur);if(blur)o.div.style.setProperty('--blur',Math.min(.085,.022*d)+'em');
      o.div.style.opacity=solo?'':on?1:tapping?.7:Math.max(.25,.7-d*.09);
      o.div.style.visibility=!solo&&!this.browsing&&!tapping&&d>9?'hidden':'';
      if(i!==a){o.div.style.setProperty('--cur',0);this.paint(o,i<a?1e9:-1e9,true);o.cur=undefined;o.peek&&o.peek.classList.remove('next');o.words.forEach(w=>{w.state='';w.p=-1;w.e.classList.remove('in','now','old','gone','next','n2','n3','a1','a2','a3','carried');o.div.classList.remove('handoff');w.e.style.removeProperty('--p');w.e.style.animation=''})}});
    const bare=NOAHEAD.includes(this.shown());this.root.classList.toggle('noahead',bare);
    this.under.textContent=''}
  paintWords(o,t){
    const hi=this.shown()==='highlighter';let cur=-1;o.words.forEach((w,j)=>{if(t>=w.start)cur=j});
    if(cur===o.cur&&!hi)return;o.cur=cur;o.div.style.setProperty('--cur',Math.max(0,cur));
    if(o.peek)o.peek.classList.toggle('next',cur===o.words.length-1);
    const prev=this.seen&&this.seen.o===o?this.seen.cur:cur;this.seen={o,cur};
    const cont=this.cont(),all=hi||o.words.length<=40;
    const lo=all?0:Math.max(0,Math.min(prev,cur)-12),top=all?o.words.length-1:Math.min(o.words.length-1,Math.max(prev,cur)+12);
    for(let j=lo;j<=top;j++){const w=o.words[j];
      if(cont)w.e.classList.toggle('far',j>cur+5||j<cur-8);
      const state=j===cur?'now':j<cur?'in':'';
      if(state!==w.state){w.state=state;w.e.classList.toggle('in',state!=='');w.e.classList.toggle('now',state==='now')}
      const age=cur-j;w.e.classList.toggle('old',age>5);w.e.classList.toggle('gone',age>3);
      for(let k=1;k<4;k++)w.e.classList.toggle('a'+k,age===k);
      w.e.classList.toggle('next',j===cur+1);w.e.classList.toggle('n2',j===cur+2);w.e.classList.toggle('n3',j===cur+3);
      if(hi){const p=Math.round(Math.min(1,Math.max(0,(t-w.start)/Math.max(.07,w.len)))*60)/60;
        if(p!==w.p){w.p=p;w.e.style.setProperty('--p',p)}}}
    if(this.shown()==='ribbon')this.ribbon(o,cur)}
  paint(o,t,flat){
    const look=this.shown(),hi=!flat&&look==='highlighter';
    let from=0,to=o.letters.length;
    if(!flat&&o.words.length>40){const c=Math.max(0,o.cur??0);from=o.words[Math.max(0,c-10)].l0;to=o.words[Math.min(o.words.length-1,c+8)].l1}
    for(let n=from;n<to;n++){const L=o.letters[n];
      const p=Math.min(1,Math.max(0,(t-L.start)/Math.max(.07,L.len)));
      const a=flat?(p?.92:.33):Math.round((.33+.67*p)*40)/40;
      const lift=flat||hi||p<=0||look==='wave'?0:Math.round(Math.min(1,(t-L.start)/.35)*20)/20;
      const dark=hi&&p>.45,lit=!flat&&p>0;
      const id=a+'|'+lift+dark+lit;if(id===L.v)continue;L.v=id;
      L.e.classList.toggle('lit',lit);
      L.e.style.setProperty('--a',hi?Math.max(.5,a):a);L.e.classList.toggle('dark',dark);
      L.e.style.transform=lift?'translate3d(0,'+(-lift*.015)+'em,0)':''}}
  /* a new line: its first word is already on screen, waiting under the old one. Glide it into place */
  waiting(i){
    const old=this.els[this.active];if(!old||i!==this.active+1||!old.peek||!old.peek.classList.contains('next'))return null;
    const r=old.peek.getBoundingClientRect();return r.width?r:null}
  carry(line,from){
    const w=line.words[0]&&line.words[0].e;if(!w)return;
    line.div.classList.add('handoff');w.classList.add('carried');
    const to=w.getBoundingClientRect();if(!to.width)return;
    const k=this.root.getBoundingClientRect().width/this.root.offsetWidth||1;
    w.animate([{translate:(from.left+from.width/2-to.left-to.width/2)/k+'px '+(from.top+from.height/2-to.top-to.height/2)/k+'px',scale:from.height/to.height,opacity:.4},
      {translate:'0px 0px',scale:1,opacity:1}],{duration:420,easing:'cubic-bezier(.22,1,.36,1)'})
      /* once it has landed, let it behave like every other word (keyframes stay off so it does not enter twice) */
      .onfinish=()=>{if(!w.classList.contains('carried'))return;w.style.animation='none';w.classList.remove('carried')}}
  /* ribbon: one row, spaced by the real width of each word, sliding sideways */
  ribbon(o,cur){
    const at=Math.max(0,cur),gap=this.root.clientWidth*.05,size=j=>cur<0||j!==at?.55:1.09,wide=j=>o.words[j].e.offsetWidth*size(j);
    const set=(j,x)=>o.words[j].e.style.setProperty('--x',x.toFixed(1)+'px');
    let x=cur<0?this.root.clientWidth*.3:0;set(at,x);
    for(let j=at+1,p=x;j<=Math.min(o.words.length-1,at+4);j++){p+=wide(j-1)/2+gap+wide(j)/2;set(j,p)}
    for(let j=at-1,p=x;j>=Math.max(0,at-4);j--){p-=wide(j+1)/2+gap+wide(j)/2;set(j,p)}}
  /* t = song time including the lead */
  frame(t,now){
    if(!this.els.length)return;
    if(t<this.last&&this.last-t<.6)t=this.last;this.last=t;
    if(this.tap===null){
      let i=-1;while(i+1<this.cut.length&&this.cut[i+1].start<=t+.1)i++;
      const from=i!==this.active?this.waiting(i):null;
      if(i!==this.active){this.active=i;this.style()}
      if(this.active>=0){this.paint(this.els[this.active],t,false);this.paintWords(this.els[this.active],t)}
      if(from)this.carry(this.els[this.active],from)}
    const want=Math.min(this.tap!==null?this.tap:Math.max(0,this.active),this.els.length-1);
    if(this.browsing&&now-this.browsedAt>3000){this.browsing=false;this.root.classList.remove('browse');this.at=want;this.style();this.place(false)}
    else if(!this.browsing&&want!==this.at){this.at=want;this.place(false)}}
  wheel(dy){
    if(!this.els.length||this.solo())return;
    const first=!this.browsing;this.browsing=true;this.browsedAt=performance.now();this.root.classList.add('browse');
    const top=this.h*(this.opts.anchor||.46);
    this.scroll=Math.min(top,Math.max(top-this.tops[this.tops.length-1],this.scroll-dy));
    if(first)this.style();this.place(true)}
  resume(){this.browsedAt=-1e9}
}
