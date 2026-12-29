// =====================================================================
// ORRERY · settings, fresh satellite orbits, installing, and credits.
// Satellite orbits come straight from CelesTrak's public files, once a day
// while the app is open and online. Nothing about you is ever sent.
// =====================================================================
(() => {
"use strict";
const A=window.ORRERY, {esc,store,S,C,O}=A, $=id=>document.getElementById(id), HOUR=36e5;
let host=null, busy=false, msg='', ages={}, installer=null;
const FEEDS=[['st','stations',n=>!/POISK|NAUKA|WENTIAN|MENGTIAN|DUPLEX|KNACK|PROGRESS|TIANZHOU|SZ-|SOYUZ|DRAGON|CYGNUS/.test(n)],['sc','science'],['we','weather'],['gp','gps-ops'],['re','resource'],['ge','geo'],['vi','visual'],['sl','starlink',(n,k)=>k%5===0]];
const nice={'CSS (TIANHE)':'TIANGONG (CSS)','HST':'HUBBLE','CXO':'CHANDRA X-RAY','FGRST (GLAST)':'FERMI GAMMA-RAY','SDO':'SOLAR DYNAMICS OBS.','ENVISAT':'ENVISAT (DEAD)'};
const rename=r=>{ const i=r.indexOf(',',3), n=r.slice(3,i); return r.slice(0,3)+(nice[n]||n)+r.slice(i); };

function apply(id,d){ if(!d||typeof d.rows!=='string'||!isFinite(d.at)||(ages[id]||0)>=d.at||!C.GROUPS[id]) return; if(!S.loadRows(id,d.rows.split('\n').slice(0,12000))) return; ages[id]=d.at; A.refresh(); render(); }
for(const [id] of FEEDS){ const d=store.get('feed.'+id,null); if(d) apply(id,d); }
async function refresh(quiet){
  if(busy) return; busy=true; let got=0, held=0, bad=''; msg=''; render();
  for(const [g,name,keep] of FEEDS){
    if(Date.now()-(ages[g]||0)<3*HOUR){ held++; continue; } // CelesTrak asks for no more than one download per update
    if(!quiet){ msg='Reading '+C.GROUPS[g][0].toLowerCase()+' orbits\u2026'; render(); }
    try{ const r=await fetch('https://celestrak.org/NORAD/elements/gp.php?GROUP='+name+'&FORMAT=tle'); if(!r.ok) throw new Error('CelesTrak answered '+r.status+'.'); const rows=S.parseTLE(await r.text(),g,keep).map(rename); if(rows.length){ const d={at:Date.now(),rows:rows.join('\n')}; apply(g,d); store.set('feed.'+g,d); got+=rows.length; } }
    catch(e){ bad=e instanceof TypeError?'Could not reach CelesTrak. Check the connection and try again.':e.message; break; } }
  msg=got?`Updated ${got.toLocaleString('en-US')} orbits.`:bad?(quiet?'':bad):held?'Everything is already up to date.':'Nothing came back. Try again later.'; busy=false; render(); }

// ---- the panel ---------------------------------------------------------
const ago=t=>{ const h=(Date.now()-t)/HOUR; return h<1?'less than an hour ago':h<48?Math.round(h)+' hours ago':Math.round(h/24)+' days ago'; };
const size=()=>store.get('size',1), setSize=()=>document.documentElement.style.setProperty('--z',size()); setSize();
const red=on=>{ document.body.classList.toggle('red',on); $('redeye').classList.toggle('on',on); $('redeye').setAttribute('aria-pressed',on); store.set('red',on?1:0); render(); }; $('redeye').onclick=()=>red(!document.body.classList.contains('red')); if(store.get('red',0)) red(true);
const pick=(k,opts,now)=>`<div class="row">${opts.map(([v,l])=>`<button data-s="${k}:${v}" class="${String(v)===String(now)?'on':''}" aria-pressed="${String(v)===String(now)}">${l}</button>`).join('')}</div>`;
function render(el){
  if(el) host=el; if(!host||host.hidden) return; const newest=Math.max(0,...Object.values(ages)), app=matchMedia('(display-mode:standalone)').matches||navigator.standalone, was=$('panel').scrollTop, focus=document.activeElement&&document.activeElement.dataset.s;
  let h='<h2 style="font-size:25px;margin-bottom:12px">SETUP</h2>';
  h+=`<div class="set"><b>RED LIGHT</b>${pick('red',[[0,'OFF'],[1,'ON']],document.body.classList.contains('red')?1:0)}<span>Turns everything red so your eyes stay used to the dark.</span></div>
  <div class="set"><b>TEXT</b>${pick('size',[[1,'A'],[1.15,'A+'],[1.32,'A++']],size())}<span>Larger words in the pages and lists.</span></div>
  <div class="set"><b>PIXELS</b>${pick('chunky',[[0,'FINE'],[1,'CHUNKY']],A.chunky)}<span>Chunky is easier on old phones and batteries.</span></div>
  <div class="set"><b>DAYLIGHT</b>${pick('day',[[1,'ON'],[0,'OFF']],A.SL.day)}<span>Off shows the stars even while the Sun is up.</span></div>
  <div class="set"><b>YOUR SKY</b>${pick('murk',[[0,'DARK'],[1,'RURAL'],[2,'TOWN'],[3,'CITY']],A.SL.murk||0)}<span>Hides the stars your street lights would hide, so the screen matches the sky.</span></div>`;
  if(A.hasCompass()) h+=`<div class="set"><b>AUTO CALIBRATE</b>${pick('auto',[[1,'ON'],[0,'OFF']],A.auto.on)}<span>It remembers how magnetic this phone is, tunes itself as you turn, and uses the camera for a few seconds when the Sun or Moon is in front of you. Pictures never leave the phone.</span></div>${A.auto.on?'<div class="row"><button data-a="forget">START OVER, I CHANGED MY CASE</button></div>':''}`;
  h+=`<div class="block" style="border:0;margin-top:10px"><h3>TEST AND RATE</h3><p>Try it, give it 0 to 5 stars and say what is good and bad. It is private.</p><div class="row"><button data-a="review" class="go">${window.REVIEW&&window.REVIEW.box.length?'OPEN THE REVIEW BOX':'TEST AND RATE'}</button></div></div>`;
  h+=`<div class="block"><h3>${app?'INSTALLED':'KEEP IT'}</h3>${app?'<p>Running as an app, with everything stored on this device.</p>':installer?'<p>Its own icon, and it opens without a connection.</p><div class="row"><button data-a="install" class="go">INSTALL ORRERY</button></div>':'<p><b>iPhone or iPad:</b> in Safari press Share, then Add to Home Screen.<br><b>Android:</b> in Chrome open the menu and choose Install app.<br><b>Computer:</b> press the install icon in the address bar of Chrome or Edge.</p><p>It gets its own icon and opens without a connection.</p>'}</div>`;
  h+=`<div class="block"><h3>FRESH ORBITS</h3><p>${S.SATS.length.toLocaleString('en-US')} satellites on file, ${newest?'refreshed '+ago(newest):'from 28 December 2026'}. Satellites drift, so this happens by itself once a day while you are online. Planets, moons, stars and eclipses are calculated here and never go out of date.</p><div class="row"><button data-a="refresh" class="go" ${busy?'disabled':''}>${busy?'WORKING\u2026':'REFRESH NOW'}</button></div><label for="tle">Or load a TLE text file</label><input type="file" id="tle" accept=".txt,.tle,text/plain" style="padding:6px 10px">${msg?`<p class="st" role="status">${esc(msg)}</p>`:''}</div>`;
  h+='<div class="block"><h3>KEYS</h3><p>1 to 9 change page. + and \u2212 zoom. Left and right arrows run time, Space goes back to live. / searches. Esc goes back.</p></div>';
  h+='<div class="block"><h3>WHERE THE NUMBERS COME FROM</h3><p>Sun, Moon, planets, Jupiter\u2019s moons, eclipses, rising and setting: Astronomy Engine by Don Cross (MIT). Spacecraft and other moons: NASA JPL Horizons. Asteroids, comets and interstellar objects: JPL Small-Body Database. Satellites: CelesTrak. Mission status: NASA, ESA and JAXA announcements to December 2026. Dust in the asteroid and Kuiper belts is decorative.</p><p>Surface maps: NASA, USGS and JPL imagery compiled by the Celestia Content project (CC BY and GPL). Coastlines: Natural Earth. Bright stars and patterns: d3-celestial. The Voyager page is the original One Light Day.</p><p>Nebulae, clusters, galaxies, pulsars, quasars, planet-hosting stars, meteor showers, supernovae, extra asteroids and comets, and constellation borders: Stellarium\u2019s catalogues (GPL). Faint stars: HYG database v4.1 by David Nash (CC BY-SA 4.0). The Milky Way is painted by this app from real star clouds and nebulae.</p><p>Each photograph\u2019s credit is shown with it. They come from ESO, NASA, ESA, NOIRLab, sky surveys and Wikimedia Commons, reduced to grey. The colours are added here by type of object, so they are not true colours.</p><p>Free software under the GNU GPL, version 2 or later.</p></div>';
  host.innerHTML=h; $('panel').scrollTop=was; if(focus){ const b=host.querySelector(`[data-s="${focus}"]`); if(b) b.focus({preventScroll:true}); }
}
A.renderSetup=render;
$('sys').addEventListener('click',e=>{ const s=e.target.closest('[data-s]'), b=e.target.closest('[data-a]'); if(s){ const [k,v]=s.dataset.s.split(':'); if(k==='red') red(v==='1'); if(k==='size'){ store.set('size',+v); setSize(); A.resize(); } if(k==='chunky') A.chunky=+v; if(k==='auto') A.autoSet(+v); if(k==='day'||k==='murk'){ A.SL[k]=+v; store.set('sl',A.SL); } return render(); }
  if(!b) return; if(b.dataset.a==='install'&&installer){ installer.prompt(); installer=null; render(); } if(b.dataset.a==='refresh') refresh(); if(b.dataset.a==='review') A.go('review'); if(b.dataset.a==='forget'){ A.autoForget(); msg=''; window.TOAST('Forgotten. It will learn this phone again the next time you turn around in SKY.'); } });
$('sys').addEventListener('change',async e=>{ if(e.target.id!=='tle'||!e.target.files[0]) return; const f=e.target.files[0]; if(f.size>8e6){ msg='That file is too large (limit 8 MB).'; return render(); } const r=S.parseTLE(await f.text(),'im'); if(r.length){ apply('im',{at:Date.now(),rows:r.join('\n')}); msg=r.length+' satellites loaded for this visit. Find them under IMPORTED on the EARTH map.'; } else msg='No satellite orbits found in that file.'; render(); });
addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); installer=e; render(); }); addEventListener('appinstalled',()=>{ installer=null; render(); });
const auto=()=>{ if(navigator.onLine&&Date.now()-(ages.st||0)>24*HOUR) refresh(true); }; setTimeout(auto,6000); setInterval(auto,HOUR);
if('serviceWorker' in navigator) addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
