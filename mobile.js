'use strict';
/* iPhone layout, iPad clock, device-wide timing, and a backdrop shaped like the screen */
(()=>{
const phone=Math.min(screen.width,screen.height)<500;
document.body.classList.toggle('phone',phone);
document.body.classList.toggle('pad',!phone);document.body.classList.add('tall');   // the tall rules only apply upright
// first time on an iPhone: the scrolling list; any style picked afterwards stays
if(phone&&store.get('phoneIntro')!==true){store.set('look','apple');store.set('phoneIntro',true)}

/* clock above the cover (iPad) */
let on=store.get('bigclock')!==false;
function show(){document.body.classList.toggle('bigclock',on&&!phone&&innerWidth>innerHeight);
  document.body.classList.toggle('cornerclock',on&&!phone&&innerHeight>=innerWidth);
  for(const b of $('clockseg').children)b.classList.toggle('sel',(b.dataset.v==='on')===on)}
for(const b of $('clockseg').children)b.onclick=()=>{b.blur();on=b.dataset.v==='on';store.set('bigclock',on);show();dispatchEvent(new Event('resize'))};
$('clockrow').hidden=phone;show();
function tick(){const d=new Date();
  $('bctime').textContent=d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}).replace(/\s?[ap]\.?\s?m\.?/i,'');
  $('bcdate').textContent=d.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'})}
tick();setInterval(tick,1000);

/* timing for every song */
const label=v=>v?Math.abs(v).toFixed(1)+'s '+(v>0?'sooner':'later'):'no change';
function move(d){shift=Math.round((shift+d)*10)/10;store.set('shift',shift);$('shiftv').textContent=label(shift)}
$('soonall').onclick=e=>{e.currentTarget.blur();move(.1)};$('laterall').onclick=e=>{e.currentTarget.blur();move(-.1)};
addEventListener('DOMContentLoaded',()=>$('shiftv').textContent=label(shift));

/* frame rate: 30, 60 or 120, with what the screen is really giving underneath */
function rate(){for(const b of $('fpsseg').children)b.classList.toggle('sel',+b.dataset.v===mfps)}
for(const b of $('fpsseg').children)b.onclick=()=>{b.blur();mfps=+b.dataset.v;store.set('mfps',mfps);$('fpsnow').textContent='Measuring...';rate()};
addEventListener('DOMContentLoaded',rate);
setInterval(()=>{const m=$('fps').textContent.match(/(\d+) fps/);if(m)$('fpsnow').textContent='Running at '+m[1]+' fps now'},1000);

/* the backdrop canvas takes the screen's shape, so the colours are not stretched */
function shape(){const c=$('backdrop'),w=innerWidth,h=innerHeight,k=256/Math.max(w,h);
  const cw=Math.round(w*k),ch=Math.round(h*k);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}}
addEventListener('resize',shape);addEventListener('resize',show);shape();


/* iPhone: where the sung line sits in the list, upright or sideways */
function seat(){if(!phone||typeof view==='undefined')return;view.opts.anchor=innerHeight>innerWidth?.42:.45;view.measure()}
addEventListener('resize',seat);addEventListener('DOMContentLoaded',seat);
})();
