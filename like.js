'use strict';
/* the plus beside the song: adds it to Liked Songs, and shows a tick when it is already there */
(()=>{
const b=document.createElement('button');b.id='like';b.title='Liked Songs';
b.innerHTML='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path class="add" d="M12 7v10M7 12h10"/><path class="yes" d="M7 12.5l3.5 3.5L17 9"/></svg>';
$('deck').appendChild(b);
b.onclick=async()=>{b.blur();if(!song||!song.id)return;const was=!!song.liked;b.classList.toggle('on',!was);if(!await command('like'))b.classList.toggle('on',was)};
/* sit exactly between the song name and the artist, whatever the layout */
let dy=0;const centre=()=>{if(b.hidden)return;const t=$('title').getBoundingClientRect(),a=$('artist').getBoundingClientRect(),r=b.getBoundingClientRect();
  const d=(t.top+a.bottom)/2-(r.top+r.height/2);if(Math.abs(d)>.7){dy+=d;b.style.translate='0 '+dy.toFixed(1)+'px'}};
setInterval(centre,200);
setInterval(()=>{b.hidden=!(song&&song.id);if(!b.hidden&&song.liked!=null)b.classList.toggle('on',!!song.liked);
  document.body.classList.toggle('repeatall',!!song&&song.repeat==='context')},400);
})();
