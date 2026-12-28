'use strict';
/* Lyrics v1: blur on other lines as a gradient. Clear at the sung line, stronger toward the top and bottom edges. */
(()=>{
const P=LyricView.prototype,place=P.place;
/* --edge per line: 0 at the sung line's spot, 1 near the top or bottom edge */
P.place=function(instant){
  place.call(this,instant);
  if(!this.els.length||this.solo()||this.browsing)return;
  const spot=this.h*(this.opts.anchor||.46);
  const at=this.els.map(o=>o.div.offsetTop+o.div.offsetHeight/2+this.scroll-spot);     // read all, then write
  this.els.forEach((o,i)=>{const room=(at[i]<0?spot:this.h-spot)*.85||1;
    o.div.style.setProperty('--edge',Math.pow(Math.min(1,Math.abs(at[i])/room),1.6).toFixed(3))})};
/* one more #id than the older blur rules, so this wins over them without editing those files */
const css=document.createElement('style');document.head.append(css);
function render(){
  const bl=(store.get('fin_lines')||{}).bl??40;                                        // the "Blur on other lines" slider
  const out='html body:not(#_):not(#__):not(#___):not(#____) .lv:not(.solo):not(.browse) .line:not(.on){filter:'+
    (bl>0?'blur(calc(var(--edge,0) * '+(bl/100*.22).toFixed(4)+'em))':'none')+'!important}';
  if(out!==css.textContent)css.textContent=out}
render();setInterval(render,400);
const out=document.getElementById('signout');
if(out)out.insertAdjacentHTML('beforebegin','<p class="hint">Lyrics v1</p>');
dispatchEvent(new Event('resize'));
})();
