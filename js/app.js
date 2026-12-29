// =====================================================================
// ORRERY · the maps. Art is drawn at low resolution into two buffers: marks
// (a brightness and a palette colour) and paint (a finished colour, for planets
// and photographs). Both are Bayer-dithered between close tones and laid over the
// backdrop canvas. Labels go on a sharp canvas above that.
// =====================================================================
(() => {
"use strict";
const S=window.SKY, MODELS=window.MODELS, C=window.CAT, O=S.O, {D2R,TAU,AU,LIGHT}=S;
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem('orrery.'+k));return v===null?d:v;}catch(_){return d;}},set(k,v){try{localStorage.setItem('orrery.'+k,JSON.stringify(v));}catch(_){}}};

// ---- palette ----------------------------------------------------------
// 0 ink 1 gold 2 coral 3 blue 4 teal 5 dim 6-13 planets 14 lime 15 pink 16 violet 17 frost 18 earth land 19 sun
const PAL=[[232,230,222],[243,207,122],[255,132,104],[125,183,255],[126,214,196],[122,119,110],[196,184,168],[242,216,152],[120,190,255],[242,124,80],[234,192,142],[240,216,152],[150,226,226],[112,150,255],[186,226,120],[255,160,182],[186,164,255],[216,200,196],[150,206,190],[255,214,120],[34,62,60],[60,66,96]];
const GROUND=20|128, HAZE=21|128, RICH=255, isBg=c=>c===GROUND||c===HAZE;
const css=c=>`rgb(${PAL[c].join()})`;
const pack=(r,g,b,a=255)=>(a<<24|b<<16|g<<8|r)>>>0;
// Each colour has eight tones. Dim ones lean toward blue, as faint light does; the brightest leans to white.
const P1=new Uint32Array(PAL.length), P8=new Uint32Array(PAL.length*8);
PAL.forEach((c,i)=>{ P1[i]=pack(...c); for(let k=1;k<8;k++){ const f=k/7, cool=.28*(1-f), hot=k===7?.18:0, m=[70,84,170].map((q,j)=>{ const v=c[j]+(q-c[j])*cool; return Math.round(v+(255-v)*hot); }); P8[i*8+k]=pack(...m,isBg(i|128)?255:Math.round(255*Math.pow(f,.92))); } });
const BAYER=(()=>{ const b=[[0]]; let m=b; for(let n=1;n<8;n*=2){ const r=[]; for(let y=0;y<n*2;y++){ r[y]=[]; for(let x=0;x<n*2;x++) r[y][x]=4*m[y%n][x%n]+[[0,2],[3,1]][y/n|0][x/n|0]; } m=r; } const o=new Float32Array(64); for(let i=0;i<64;i++) o[i]=(m[i>>3][i&7]+.5)/64; return o; })();
// Paint: any colour, dithered to 22 steps a channel. The steps are even in square-root space because eyes are.
const QT=(()=>{ const q=new Uint8Array(256*64), N=22; for(let v=0;v<256;v++)for(let b=0;b<64;b++){ const z=Math.floor(Math.sqrt(v/255)*N+BAYER[b]*.96+.02)/N; q[v<<6|b]=Math.min(255,Math.round(z*z*255)); } return q; })();
const tint=(r,g,b,k,a)=>pack(QT[(r>255?255:r<0?0:r|0)<<6|k],QT[(g>255?255:g<0?0:g|0)<<6|k],QT[(b>255?255:b<0?0:b|0)<<6|k],a);
// Colour ramps, dark to light: what a surface or a cloud of gas looks like at each brightness.
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const ramp=(...st)=>{ const o=new Float32Array(257*3), q=st.map((x,i)=>typeof x==='string'?[i/(st.length-1),hex(x)]:[x[0],hex(x[1])]); for(let i=0;i<=256;i++){ const v=i/256; let j=1; while(j<q.length-1&&q[j][0]<v) j++; const a=q[j-1],b=q[j],f=clamp((v-a[0])/(b[0]-a[0]||1),0,1); for(let k=0;k<3;k++) o[i*3+k]=a[1][k]+(b[1][k]-a[1][k])*f; } return o; };
const SKIN={moon:ramp('#16171c','#4d4d52','#9d998f','#f8f2e4'),mercury:ramp('#1a1614','#6d5f54','#b9a48c','#f6e9d4'),venus:ramp('#4a2c12','#b3772f','#ecc37c','#fff2cc'),
 earth:ramp([0,'#0b2a5e'],[.09,'#14488c'],[.16,'#1c5a50'],[.34,'#2c6a3a'],[.5,'#7c8c48'],[.62,'#c2a868'],[.76,'#e6cf98'],[.86,'#f2f4f6'],[1,'#ffffff']),
 mars:ramp('#240c0d','#7c2d17','#cf6a34','#f6b27c','#fff0e0'),jupiter:ramp('#3c1c12','#8f5030','#cf9a68','#f0d8b0','#fff8ea'),saturn:ramp('#4a3216','#a98046','#e0c286','#fff2cf'),uranus:ramp('#1d5a66','#5fb4bc','#a6e4e2','#eaffff'),neptune:ramp('#0b1c62','#2850c4','#6b98fa','#e2eeff'),
 io:ramp('#4a2206','#b2801a','#efd65a','#fffcdc'),europa:ramp('#44301f','#a4866a','#ddd3c4','#ffffff'),ganymede:ramp('#26201c','#6e645a','#b4a99a','#f4eee0'),callisto:ramp('#17130f','#4e443a','#8d7f6d','#ece0c8'),titan:ramp('#5c3206','#bd7a22','#e9b24e','#ffe8a8'),
 enceladus:ramp('#34424e','#9fb4c0','#e2eef2','#ffffff'),mimas:ramp('#22262a','#767c82','#bcc0c2','#ffffff'),tethys:ramp('#2a2e34','#848a90','#cccfd0','#ffffff'),dione:ramp('#24282e','#7a8088','#c2c6c8','#ffffff'),rhea:ramp('#28282a','#7e7c78','#c4c0b8','#fffdf6'),iapetus:ramp('#120c08','#4c3826','#b8a88e','#fff8e8'),
 ceres:ramp('#141416','#45444a','#86848a','#f4f4f8'),vesta:ramp('#1c1a18','#5e5852','#a49c90','#f6eee0'),pluto:ramp('#2c1a12','#96684a','#dcbc98','#fff4e4'),
 sun:ramp('#8a1c02','#e8640a','#ffb52e','#fff0a8','#ffffff')};
const GAS={N:ramp('#1a0510','#7c1636','#dc4a62','#ffb3a6','#fff6ea'),R:ramp('#050a24','#1c3f94','#6ea6f2','#d8ebff','#ffffff'),B:ramp('#14061a','#6c1c50','#d05a80','#ffc4bc','#ffffff'),P:ramp('#04141c','#0e5a66','#46c4b4','#c8f8dc','#ffffff'),S:ramp('#0c0a26','#4a2c80','#d0566e','#ffc48a','#fffbea'),
 G:ramp('#070a1e','#2e3f78','#93a0c6','#f0d8ae','#fff8e4'),U:ramp('#0a0a1a','#54466a','#c89c74','#ffe6b4','#ffffff'),C:ramp('#050a1e','#2b4d96','#8cb8ff','#e6f1ff','#ffffff'),O:ramp('#140c0a','#6e4622','#dca45c','#ffe6b0','#ffffff'),D:ramp('#0c0a12','#3e3454','#86789c','#d8ccdc','#ffffff')}; GAS.X=GAS.C; GAS.Q=GAS.G; GAS['?']=GAS.G;
const flatRamp={}; const skin=c=>flatRamp[c]||(flatRamp[c]=(()=>{ const h=a=>'#'+a.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join(''), q=PAL[c]; return ramp(h(q.map((v,i)=>v*.12+[6,8,20][i])),h(q.map(v=>v*.5)),h(q),h(q.map(v=>v+(255-v)*.6))); })());


// ---- surfaces ---------------------------------------------------------
const stage=$('stage'), art=$('art'), ink=$('ink'), actx=art.getContext('2d'), ictx=ink.getContext('2d');
let bg=window.BACKDROP&&BACKDROP.make($('bg'),'img/milkyway.jpg',()=>{dirty=true;}), chunky=store.get('chunky',0);
let W=10,H=10,PX=2,DPR=1,CW=20,CH=20,lum,col,rich,img,u32;
function resize(){
  const r=stage.getBoundingClientRect(); CW=Math.max(40,Math.round(r.width)); CH=Math.max(40,Math.round(r.height));
  DPR=Math.min(3,devicePixelRatio||1); PX=Math.max(1,Math.round((chunky?2.4:CW>1500?1.9:1.5)*DPR))/DPR; // one art pixel is always a whole number of screen pixels
  W=Math.ceil(CW/PX); H=Math.ceil(CH/PX); art.width=W; art.height=H; ink.width=CW*DPR; ink.height=CH*DPR; for(const c of[art,$('bg')]){ c.style.width=W*PX+'px'; c.style.height=H*PX+'px'; } if(bg) bg.size(W,H);
  lum=new Float32Array(W*H); col=new Uint8Array(W*H); rich=new Uint32Array(W*H); img=actx.createImageData(W,H); u32=new Uint32Array(img.data.buffer); dirty=true;
}
function put(x,y,v,c){ if(!(x>=0&&y>=0&&x<W&&y<H)) return; x|=0;y|=0; const i=y*W+x; if(v>=lum[i]||isBg(col[i])){ lum[i]=v; col[i]=c; } }
function set(x,y,v,c){ x|=0;y|=0; if(x<0||y<0||x>=W||y>=H) return; const i=y*W+x; lum[i]=v; col[i]=c; }
function flush(){
  for(let y=0,i=0;y<H;y++){ const by=(y&7)<<3; for(let x=0;x<W;x++,i++){ const c=col[i],v=lum[i]; if(c===RICH){ u32[i]=rich[i]; continue; } if(v<=0){ u32[i]=0; continue; }
    const b=BAYER[by|(x&7)]; if(c&128){ const q=v*7+b; u32[i]=P8[(c&127)*8+(q>=7?7:q|0)]; } else u32[i]=v>b?P1[c]:0; } }
  actx.putImageData(img,0,0);
}
// Paint one pixel. a below 1 lets the backdrop show through, for light that has no edge of its own.
function paint(x,y,g,v,l=1,a=1,keep=.55){ const i=y*W+x, k=(y&7)<<3|(x&7), j=(v>=1?256:v<=0?0:v*256|0)*3; let A=255; if(a<1){ const n=a*12+BAYER[k]; A=(n>=12?12:n|0)*21; if(!A) return; } rich[i]=tint(g[j]*l,g[j+1]*l,g[j+2]*l,k,A); col[i]=RICH; lum[i]=keep; }
function line(x0,y0,x1,y1,v,c,dash){
  if(!isFinite(x0+y0+x1+y1)) return;
  if(Math.max(x0,x1)<0||Math.min(x0,x1)>W||Math.max(y0,y1)<0||Math.min(y0,y1)>H) return;
  let a=0,b=1; const dx=x1-x0,dy=y1-y0; // clip
  for(const [p,q] of [[-dx,x0],[dx,W-x0],[-dy,y0],[dy,H-y0]]){ if(p===0){ if(q<0) return; } else { const r=q/p; if(p<0){ if(r>a) a=r; } else if(r<b) b=r; } } if(a>b) return;
  const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))), k0=Math.floor(a*n), k1=Math.ceil(b*n);
  c|=128; for(let k=k0;k<=k1;k++){ if(dash&&k%dash) continue; put(x0+dx*k/n,y0+dy*k/n,v,c); }
}
function poly(pts,v,c,fade,dash){ for(let k=1;k<pts.length;k++){ const a=pts[k-1],b=pts[k]; if(a&&b) line(a[0],a[1],b[0],b[1],fade?v+(fade-v)*k/pts.length:v,c,dash); } }
function ring(cx,cy,r,v,c,on=1,off=0){ const n=Math.max(16,Math.round(TAU*r)); if(n>30000) return; c|=128; for(let k=0;k<n;k++){ if(off&&k%(on+off)>=on) continue; const a=k/n*TAU; put(cx+r*Math.cos(a),cy+r*Math.sin(a),v,c); } }
function disc(cx,cy,r,v,c){ const R=Math.ceil(r); for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++) if(x*x+y*y<=r*r) set(cx+x,cy+y,v,c); }

// ---- surface maps ------------------------------------------------------
const HASMAP=new Set(['callisto','ceres','dione','earth','enceladus','europa','ganymede','iapetus','io','jupiter','mars','mercury','mimas','moon','neptune','rhea','saturn','tethys','titan','venus','vesta']);
const TEX=new Proxy({},{get(o,k){ if(k in o||!HASMAP.has(k)) return o[k]; o[k]=null; const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0); // fetched the first time each is needed
  const d=g.getImageData(0,0,c.width,c.height).data, a=new Float32Array(c.width*c.height); for(let i=0;i<a.length;i++) a[i]=k==='moon'?Math.pow(d[i*4]/255,1.35)*.94:Math.pow(d[i*4]/255,['earth','jupiter','saturn','neptune'].includes(k)?1:1.15); o[k]={id:k,w:c.width,h:c.height,a}; dirty=true; }; im.src='img/maps/'+k+'.jpg'; return null; }});
const smooth=(T,lon,lat)=>{ const x=S.mod((lon+180)/360*T.w-.5,T.w), y=clamp((90-lat)/180*T.h-.5,0,T.h-1.001), i=x|0,j=y|0,f=x-i,g=y-j,i1=i+1>=T.w?0:i+1,p=j*T.w,q=p+T.w; return (T.a[p+i]*(1-f)+T.a[p+i1]*f)*(1-g)+(T.a[q+i]*(1-f)+T.a[q+i1]*f)*g; };
const sample=(T,lon,lat)=>{ const x=S.mod(Math.floor((lon+180)/360*T.w),T.w), y=clamp(Math.floor((90-lat)/180*T.h),0,T.h-1); return T.a[y*T.w+x]; };

// ---- camera ------------------------------------------------------------
// Orthographic. az turns, el tilts (90 = looking straight down on the plane)
const mkCam=o=>Object.assign({az:0,el:55,ext:5,f:[0,0,0],tExt:null,min:.01,max:300},o);
let B; // current screen basis
function lens(cam,cx=W/2,cy=H/2){
  const a=cam.az*D2R,e=cam.el*D2R, r=[Math.cos(a),Math.sin(a),0], tv=[Math.cos(e)*Math.sin(a),-Math.cos(e)*Math.cos(a),Math.sin(e)];
  B={r,u:S.cross(tv,r),t:tv,z:Math.min(W,H)/2*.92/cam.ext,cx,cy,f:cam.f};
}
const proj=p=>{ const x=p[0]-B.f[0],y=p[1]-B.f[1],z=p[2]-B.f[2]; return [B.cx+(x*B.r[0]+y*B.r[1]+z*B.r[2])*B.z, B.cy-(x*B.u[0]+y*B.u[1]+z*B.u[2])*B.z, x*B.t[0]+y*B.t[1]+z*B.t[2]]; };
const toView=v=>[S.dot(v,B.r),S.dot(v,B.u),S.dot(v,B.t)];

// Shaded ball. L = light direction in view space. body = [X,Y,Z] axes of the surface in world space
const AIR={earth:[96,170,255],venus:[255,214,140],mars:[255,150,96],titan:[255,186,80],neptune:[110,160,255],uranus:[170,240,240],jupiter:[255,214,170],saturn:[255,226,170]};
function ball(cx,cy,R,c,o={}){
  const L=o.L||[-.5,.4,.75], T=o.tex, g=SKIN[o.id]||T&&SKIN[T.id]||skin(c&127), air=AIR[o.id||T&&T.id], amb=o.amb===undefined?.1:o.amb, R2=R*R, X=o.body&&toView(o.body[0]),Y=o.body&&toView(o.body[1]),Z=o.body&&toView(o.body[2]), pick=T&&R*2>T.w*.12?smooth:sample, wet=T&&T.id==='earth', soft=air?1.35:2.1;
  const x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(W-1,Math.ceil(cx+R)),y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(H-1,Math.ceil(cy+R));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const dx=x+.5-cx,dy=cy-y-.5,q=dx*dx+dy*dy; if(q>R2) continue;
    const nx=dx/R,ny=dy/R,nz=Math.sqrt(1-q/R2), l=nx*L[0]+ny*L[1]+nz*L[2]; let a=.72;
    if(T&&X){ const bx=nx*X[0]+ny*X[1]+nz*X[2],by=nx*Y[0]+ny*Y[1]+nz*Y[2],bz=nx*Z[0]+ny*Z[1]+nz*Z[2]; a=pick(T,Math.atan2(by,bx)/D2R,Math.asin(clamp(bz,-1,1))/D2R); }
    const lit=clamp(l*soft+.1,0,1), s=o.flat?1:amb+(1-amb)*lit*(.72+.28*nz), i=y*W+x, k=(y&7)<<3|(x&7), j=(a>=1?256:a*256|0)*3; let r=g[j]*s,G=g[j+1]*s,b=g[j+2]*s;
    if(!o.flat){ const sh=(1-lit)*amb*60; b+=sh; G+=sh*.4; if(air){ const rim=Math.pow(1-nz,2.6)*(.12+.88*lit)*.75; r+=air[0]*rim; G+=air[1]*rim; b+=air[2]*rim; } if(wet&&a<.12){ const h=Math.max(0,2*l*nz-L[2]); const f=Math.pow(h,22)*170*lit; r+=f; G+=f*.95; b+=f*.8; } }
    rich[i]=tint(r,G,b,k,255); lum[i]=.55; col[i]=RICH;
  }
}
const RINGS=ramp('#3a2c1a','#8a7048','#cdb384','#f6e6c0');
function saturnRing(cx,cy,R,P,c,L){ // R = planet radius in px, P = pole in world space
  const pv=toView(P), o=R*2.27, x0=Math.max(0,Math.floor(cx-o)),x1=Math.min(W-1,Math.ceil(cx+o)),y0=Math.max(0,Math.floor(cy-o)),y1=Math.min(H-1,Math.ceil(cy+o));
  if(Math.abs(pv[2])<.02) return;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){ const dx=x+.5-cx,dy=cy-y-.5,d=-(dx*pv[0]+dy*pv[1])/pv[2], r=Math.sqrt(dx*dx+dy*dy+d*d)/R;
    if(r<1.24||r>2.27||(r>1.95&&r<2.03)||(d<0&&dx*dx+dy*dy<R*R)) continue;
    const kk=L?dx*L[0]+dy*L[1]+d*L[2]:1, sh=kk<0&&dx*dx+dy*dy+d*d-kk*kk<R*R, v=(r<1.52?.36+.3*(r-1.24):r<1.95?.82+.12*Math.sin(r*47):.62)*(.93+.07*Math.sin(r*90)), a=r<1.52?.35+(r-1.24)*1.3:r<1.95?1:.86;
    paint(x,y,RINGS,v,sh?.1:1,a); }
}
// A star: a point if faint, and a core with its own coloured halo if bright. tw is how much it is twinkling just now.
function star5(x,y,m,c,tw=1){ c|=128; x|=0; y|=0; if(m>=3.1){ const v=clamp((1.3-m*.125)*tw,.3,1); put(x,y,v,c); if(m<4.3){ const q=v*(m<3.7?.42:.24); put(x+1,y,q,c); put(x-1,y,q,c); put(x,y+1,q,c); put(x,y-1,q,c); } return; }
  const v=clamp(1.28-m*.13,.6,1)*tw, r=m>2.2?1.5:m>1.4?2.6:clamp(4.4-m*1.5,3,9), n=Math.ceil(r); for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){ const d=Math.sqrt(i*i+j*j); if(d&&d<r){ const f=1-d/r; put(x+i,y+j,v*(m>2.2?.34:.62)*f*f+(d<1.1?.14:0),c); } }
  put(x,y,1,m<2?128:c); if(m<1.5) for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]) put(x+i,y+j,m<.6?1:.8,c); if(m<.7) for(let k=2,q=clamp(7-m*3,4,11);k<q;k++){ const f=.85*(1-k/q)*tw; put(x+k,y,f,c); put(x-k,y,f,c); put(x,y+k,f,c); put(x,y-k,f,c); } }

// ---- labels and touch targets -------------------------------------------
let labels=[], hits=[];
function tag(x,y,text,c,pri,id,o={}){ labels.push({x:x*PX,y:y*PX,text,c,pri,id,...o}); if(id) hits.push({x:x*PX,y:y*PX,id,r:o.r||0,pri}); }
function hit(x,y,id,pri=1,r=0){ hits.push({x:x*PX,y:y*PX,id,r,pri}); }
function drawLabels(){
  ictx.setTransform(DPR,0,0,DPR,0,0); ictx.clearRect(0,0,CW,CH); ictx.textBaseline='middle';
  { const seen=new Set(); if(aim&&!zoom) labels=labels.filter(l=>l.pri>=9||!seen.has(l.text)&&seen.add(l.text)); } const used=[], small=CW<600, inSky=aim&&!zoom, pad=inSky?(small?10:14):view==='solar'&&!zoom?7:0, cap=inSky?(small?11:20):view==='solar'&&!zoom?(small?13:26):1e9; let shown=0; labels.sort((a,b)=>b.pri-a.pri);
  const tb=$('tools'); if(!tb.hidden) for(const b of tb.children) used.push([b.offsetLeft+tb.offsetLeft-4,b.offsetTop+tb.offsetTop-4,b.offsetLeft+tb.offsetLeft+b.offsetWidth+4,b.offsetTop+tb.offsetTop+b.offsetHeight+4]);
  if(aim&&!zoom){ for(const i of ['a-top','a-n','a-d','a-s','a-w','acc','a-bot']){ const e=$(i); if(e.offsetWidth&&(i==='a-top'||i==='a-bot'||e.textContent)) used.push([e.offsetLeft-4,e.offsetTop-2,e.offsetLeft+(i==='a-w'||i==='a-s'?Math.min(e.offsetWidth,ictx.measureText('').width+e.textContent.length*9):e.offsetWidth)+4,e.offsetTop+e.offsetHeight+2]); } const z=$('zoom'); used.push([z.offsetLeft-4,z.offsetTop-4,CW,z.offsetTop+z.offsetHeight+4]); } else if(CW>120) used.push([CW-56,0,CW,200]); if(page) used.push([CW/2-160,0,CW/2+160,62]); if($('note').textContent&&CH>360) used.push([0,CH-(small?54:34),small?CW:CW*.55,CH]);
  for(const l of labels){
    if(l.x<-20||l.y<-10||l.x>CW+20||l.y>CH+10||shown>=cap&&l.pri<9) continue;
    const big=l.id&&l.id===sel; ictx.font=(l.f||(big||l.pri>=8?(small?19:21):(small?16:17))+"px VT323,monospace");
    const w=ictx.measureText(l.text).width, h=16, g=(l.r||0)+7; let spot=null;
    const tries=l.mid?[[l.x-w/2,l.y]]:[[l.x+g,l.y],[l.x-g-w,l.y],[l.x-w/2,l.y-g-7],[l.x-w/2,l.y+g+7]];
    if(l.left) tries.reverse(),tries.sort((p,q)=>(q===tries.find(t=>t[0]===l.x-g-w))-(p===tries.find(t=>t[0]===l.x-g-w)));
    for(const [x,y] of tries){ const b=[x-3,y-h/2,x+w+3,y+h/2]; if(b[0]<2||b[2]>CW-2||b[1]<2||b[3]>CH-2) continue; if(!used.some(u=>b[0]-pad<u[2]&&b[2]+pad>u[0]&&b[1]-pad*.6<u[3]&&b[3]+pad*.6>u[1])){ spot=[x,y,b]; break; } }
    if(!spot&&big) spot=[clamp(tries[0][0],4,CW-w-4),clamp(l.y,10,CH-10),[0,0,0,0]]; if(!spot) continue;
    used.push(spot[2]); shown++; ictx.lineWidth=4; ictx.strokeStyle='rgba(7,8,11,.82)'; ictx.strokeText(l.text,spot[0],spot[1]); ictx.fillStyle=css(l.c); ictx.globalAlpha=l.dim?.75:1; ictx.fillText(l.text,spot[0],spot[1]); ictx.globalAlpha=1;
  }
  const s=hits.find(h=>h.id===sel); // targeting brackets, as on the Voyager page
  if(s&&!(aim&&!zoom)){ const b=Math.max(11,(s.r||0)+7)+(calm?0:1.5*Math.sin(performance.now()/260)), k=6; ictx.strokeStyle=css(1); ictx.lineWidth=1.6; ictx.beginPath();
    for(const [i,j] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ const X=s.x+i*b,Y=s.y+j*b; ictx.moveTo(X-i*k,Y); ictx.lineTo(X,Y); ictx.lineTo(X,Y-j*k); } ictx.stroke(); }
}

// ---- state --------------------------------------------------------------
const VIEWS=[
 ['solar','SOLAR','<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9.5"/><circle cx="20" cy="7" r="1.6" fill="currentColor"/>'],
 ['deep','DEEP','<path d="M3.5 9a9 9 0 0 0 11.5 11.5Z"/><path d="M9.3 14.7 16 8"/><circle cx="17" cy="7" r="1.6"/>'],
 ['earth','EARTH','<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-28 12 12)"/>'],
 ['sky','SKY','<path d="M2 19a10 10 0 0 1 20 0Z"/><path d="M12 13v-2M8 15l-1-1M16 15l1-1"/><path d="M12 2v4M10 4h4"/>'],
 ['worlds','WORLDS','<path d="M2 5l6-2.500 8 2.500 6-2.500v16.500L16 21.500 8 19 2 21.500Z"/><path d="M8 2.500V19M16 5v16.500"/>'],
 ['stars','STARS','<path d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200Z"/>'],
 ['voyager','VOYAGER','<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.800" fill="currentColor"/>'],
];
let view='solar', sel='v1', setup=false, unit=store.get('unit','km'), dirty=true, inner=null; // inner = planet whose moons we are visiting
let world='moon', wGlobe=false, eFlat=false, galaxy=false, query='';
const T0MIN=2341973, T0MAX=2561118; // the years 1700 to 2300
const T={live:true,jd:S.jdNow(),k:0};
const RATES=[-365,-30,-7,-1,-1/24,-1/1440,0,1/1440,1/24,1,7,30,365], RN=['1 YR/S','1 MO/S','1 WK/S','1 DAY/S','1 HR/S','1 MIN/S'];
const LAY=Object.assign({planet:1,probe:1,visitor:1,craft:1,asteroid:0,comet:1,dwarf:1,belts:0},store.get('lay',{}));
const GRP=Object.assign({st:1,sc:1,we:1,gp:1,re:1,ge:1,vi:1,sl:1,im:1},store.get('grp',{}));
C.GROUPS.im=['IMPORTED',17,'From your file'];
const tzCity=(Intl.DateTimeFormat().resolvedOptions().timeZone||'').split('/').pop().replace(/_/g,' ');
let here=store.get('here',null)||(c=>({name:c[0],lat:c[1],lon:c[2]}))(C.CITIES.find(c=>c[0]===tzCity)||C.CITIES[0]);

const cams={
  solar:mkCam({az:-20,el:58,ext:3.9,min:.12,max:9}), deep:mkCam({az:28,el:22,ext:195,min:3,max:900}),
  moons:mkCam({az:0,el:50,ext:1,min:.02,max:40}), earth:mkCam({az:0,el:22,ext:9800,min:6700,max:90000}),
  worlds:mkCam({az:0,el:12,ext:1.18,min:.3,max:3}), stars:mkCam({az:30,el:34,ext:13.5,min:2,max:60}), galaxy:mkCam({az:20,el:62,ext:58,min:6,max:90}),
};
let logScale=true, setSpot=false;
const flat={worlds:{x:0,y:0,z:1},earth:{x:0,y:0,z:1}}, dome={z:1,x:0,y:0};
const camKey=()=>view==='solar'&&inner?'moons':view==='stars'&&galaxy?'galaxy':view;
const isFlat=()=>view==='worlds'&&!wGlobe||view==='earth'&&eFlat;
const jd=()=>T.jd;

const fmt=n=>Math.round(n).toLocaleString('en-US');
function dist(km,short){ const v=unit==='mi'?km/1.609344:km, u=unit==='mi'?'MI':'KM';
  if(!short) return [fmt(v),u]; if(v>=1e9) return (v/1e9).toFixed(2)+' B '+u; if(v>=1e6) return (v/1e6).toFixed(v>=1e8?0:1)+' M '+u; return fmt(v)+' '+u; }
function light(s){ if(s<1) return (s*1000).toFixed(1)+' MS'; if(s<60) return s.toFixed(1)+' SEC'; const h=Math.floor(s/3600),m=Math.floor(s/60)%60,q=Math.floor(s%60); const z=n=>String(n).padStart(2,'0'); return h?h+'H '+z(m)+'M '+z(q)+'S':m+'M '+z(q)+'S'; }
const valid=(o,t)=>!o.valid||(t>=o.valid[0]&&t<=o.valid[1]);
const fromEarth=(o,t)=>S.len(S.sub(o.pos(t),O.earth.pos(t)))*AU;

// ---- the solar system ----------------------------------------------------
const lg=r=>Math.log(1+r/.15);
const warp=p=>{ if(!logScale) return p; const r=S.len(p); if(r<1e-9) return p; const k=lg(r)/r; return [p[0]*k,p[1]*k,p[2]*k]; };
const DUST=[]; { let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647; const g=()=>(rnd()+rnd()+rnd()-1.5)/1.5;
  for(let i=0;i<620;i++){ const a=2.72+g()*.42; DUST.push([a,rnd()*TAU,g()*.18,0]); } for(let i=0;i<560;i++){ const a=43.5+g()*4.5; DUST.push([a,rnd()*TAU,g()*.12,1]); } }
const BG=[]; { let s=99; const rnd=()=>(s=(s*16807)%2147483647)/2147483647; for(let i=0;i<420;i++) BG.push([rnd(),rnd(),.2+rnd()*.7]); }
const behind={o:null}; // what the backdrop canvas should show this frame
function backdrop(k=1,stars=1){ // the real sky, seen past whatever map is up. Maps are flat projections, so it turns with them but never zooms.
  const f=B.t.map(v=>-v), F=Math.max(W,H)*.62; behind.o={c:[B.cx,B.cy],k:F,proj:1,r:S.toEq(B.r),u:S.toEq(B.u),f:S.toEq(f),way:.62*k}; if(!bg){ for(const b of BG) put(b[0]*W,b[1]*H,b[2]*.8*k,5); return; }
  if(stars) for(const s of SKYV){ const v=toView(s.v); if(v[2]>-.2) continue; const x=B.cx+v[0]/-v[2]*F,y=B.cy-v[1]/-v[2]*F; if(x<0||y<0||x>=W||y>=H) continue; put(x,y,clamp(.86-s.m*.12,.2,.8)*k,128); } }
const pole=id=>{ const m=C.MOONS.filter(m=>m[0]===id&&m[1]!=='iapetus'&&m[1]!=='triton').pop(); if(id==='earth') return S.toEc([0,0,1]); if(!m) return id==='mars'?[.446,-.055,.893]:[0,0,1]; const o=O[m[1]].B; return S.nrm(S.cross(o[0],o[1])); };
const POLES={}; for(const p of C.PLANETS) POLES[p[0]]=pole(p[0]); POLES.neptune=S.toEc(S.fromRD(299.3,43)); POLES.pluto=S.toEc(S.fromRD(132.99,-6.16));
const SPIN={mercury:58.6,venus:-243,mars:1.026,jupiter:.4135,saturn:.444,uranus:-.718,neptune:.671,pluto:6.387};
function bodyAxes(id,t){ // surface axes in the ecliptic frame
  if(id==='earth'){ const g=S.gmst(t)*D2R; return [S.toEc([Math.cos(g),Math.sin(g),0]),S.toEc([-Math.sin(g),Math.cos(g),0]),S.toEc([0,0,1])]; }
  const Z=POLES[id]||[0,0,1], n=S.nrm(S.cross([.01,0,1],Z)), m=S.cross(Z,n), a=TAU*((t-2451545)/(SPIN[id]||1)%1), c=Math.cos(a),s=Math.sin(a);
  return [[n[0]*c+m[0]*s,n[1]*c+m[1]*s,n[2]*c+m[2]*s],[m[0]*c-n[0]*s,m[1]*c-n[1]*s,m[2]*c-n[2]*s],Z];
}
const BASE={mercury:2,venus:3,earth:3,mars:2.500,jupiter:5.500,saturn:4.600,uranus:3.600,neptune:3.600};
let orbCache={};
function orbitPts(o,t,n){
  if(o.el){ const e=S.planetEl(o.el,t),E0=S.solveE(e.M,e.e),r=[]; for(let k=0;k<=n;k++){ const E=E0-TAU*k/n; r.push(S.lin(e.B,e.a*(Math.cos(E)-e.e),e.a*Math.sqrt(1-e.e*e.e)*Math.sin(E))); } return r; }
  const c=orbCache[o.id]; if(c&&c.orb===o.orb) return c.p; const r=[], q=o.orb;
  if(q.e<1) for(let k=0;k<=n*2;k++) r.push(q.at(TAU*k/(n*2)-Math.PI)); else { const lim=Math.acosh((60/q.a+1)/q.e); for(let k=0;k<=n*2;k++) r.push(q.at(-lim+2*lim*k/(n*2))); }
  orbCache[o.id]={orb:o.orb,p:r}; return r;
}
function drawSystem(cam,deep){
  const keep=logScale; if(deep) logScale=false; const t=jd(), F0=O[follow]||(!deep&&O[cam.on])||O.sun, wantF=warp((F0.kind==='moon'?O[F0.host]:F0).pos(t)); for(let k=0;k<3;k++) cam.f[k]+=(wantF[k]-cam.f[k])*(cam.snap?1:.18); cam.snap=false;
  lens(cam); backdrop();
  const ez=logScale?cam.ext:lg(cam.ext), zf=clamp(4.2/ez,.55,9), W2=p=>proj(warp(p));
  const ringAt=(r,v,c,on,off)=>{ const n=260,p=[]; for(let k=0;k<=n;k++) p.push(W2([r*Math.cos(k/n*TAU),r*Math.sin(k/n*TAU),0])); for(let k=1;k<=n;k++) if(k%(on+off)<on) line(p[k-1][0],p[k-1][1],p[k][0],p[k][1],v,c); return p; };
  if(LAY.belts) for(const d of DUST){ const a=d[1]+t*.01720209895/Math.pow(d[0],1.5), p=W2([d[0]*Math.cos(a),d[0]*Math.sin(a),d[0]*d[2]]); put(p[0],p[1],d[3]?.42:.5,d[3]?17:5); }
  // the edge of the Sun's bubble: a sphere, so its outline is always a circle
  const hr=(logScale?lg(120):120)*B.z, c0=proj([0,0,0]);
  if(hr>30&&hr<W*3){ ring(c0[0],c0[1],hr,.75,16,7,5); tag(c0[0]-hr*.72,c0[1]-hr*.70,'HELIOPAUSE',16,3,null,{mid:1,dim:1}); }
  if(deep){ for(const r of [50,100,150]) { const p=ringAt(r,.34,5,1,1); const q=p[Math.round(260*.03)]; tag(q[0],q[1],r+' AU',5,2,null,{mid:1}); }
    const p=ringAt(173.145,.7,1,3,4), q=p[Math.round(260*.94)]; tag(q[0],q[1],'ONE LIGHT-DAY',1,3,null,{mid:1,dim:1}); }
  const show=[]; for(const id of S.ORDER){ const o=O[id]; if(o.kind==='moon'||o.kind==='parked'&&id!==sel) continue; if(id!==sel&&id!=='sun'&&!LAY[o.kind]) continue; if(deep&&id!==sel&&!['star','planet','probe','visitor'].includes(o.kind)) continue; if(!valid(o,t)) continue; show.push(o); }
  for(const o of show){
    const on=o.id===sel;
    if(o.kind==='planet'){ const p=orbitPts(o,t,logScale?200:240).map(W2); for(let k=1;k<p.length;k++) line(p[k-1][0],p[k-1][1],p[k][0],p[k][1],on?.95:.62-.42*k/p.length,o.col); }
    else if(o.orb&&(on||o.kind==='visitor'||o.kind==='dwarf'&&!deep&&!o.minor)) poly(orbitPts(o,t,240).map(W2),on?.9:o.kind==='visitor'?.5:.2,o.col,0,on?0:2);
    else if(o.pts){ const p=o.pts.filter(q=>q[0]<t).map(q=>q.slice(1)); p.push(o.pos(t)); if(t>o.ep) p.splice(-1,0,o.st.slice(0,3)); let last=null;
      for(let k=0;k<p.length;k++){ const a=p[k]; if(last){ const n=logScale?6:1; let u=W2(last); for(let j=1;j<=n;j++){ const f=j/n,w=W2([last[0]+(a[0]-last[0])*f,last[1]+(a[1]-last[1])*f,last[2]+(a[2]-last[2])*f]); line(u[0],u[1],w[0],w[1],on?1:.6,1); u=w; } } last=a; } }
  }
  const items=show.map(o=>{ const w=o.pos(t); return {o,w,p:W2(w)}; }).sort((a,b)=>a.p[2]-b.p[2]);
  for(const {o,w,p} of items){
    const on=o.id===sel; if(o.minor&&!on){ put(p[0],p[1],1,o.col); if(ez<1.5&&!deep) tag(p[0],p[1],o.name,o.col,.5,o.id,{dim:1}); else hit(p[0],p[1],o.id,.1); continue; }
    if((deep||on)&&(o.kind==='probe'||o.kind==='visitor'||on&&o.kind!=='star')){ const f=W2([w[0],w[1],0]); if(!logScale||on) line(p[0],p[1],f[0],f[1],.6,o.col,3); put(f[0],f[1],1,o.col);put(f[0]+1,f[1],1,o.col);put(f[0]-1,f[1],1,o.col); }
    const L=toView(S.nrm([-w[0],-w[1],-w[2]])); let R=1.2;
    if(o.kind==='star'){ R=clamp((deep?4:7)*zf,3,26); for(let y=-R*3;y<=R*3;y++)for(let x=-R*3;x<=R*3;x++){ const d=Math.hypot(x,y); if(d>R*.8&&d<R*3.4) put(p[0]+x,p[1]+y,.72*Math.pow(1-(d-R*.8)/(R*2.6),2.4),19|128); } boil(p[0],p[1],R,19,performance.now()/1000); if(!deep) for(let k=R+2;k<R*3.4;k++){ const v=1-(k-R)/(R*2.4); const g=19|128; put(p[0]+k,p[1],v*.7,g);put(p[0]-k,p[1],v*.7,g);put(p[0],p[1]+k,v*.7,g);put(p[0],p[1]-k,v*.7,g); } }
    else if(o.kind==='planet'){ R=deep?1.3:clamp(BASE[o.id]*zf,1.3,70); if(R<2.2) disc(p[0],p[1],R,1,o.col); else { const ax=R>6?bodyAxes(o.id,t):null; ball(p[0],p[1],R,o.col,{L,id:o.id,tex:R>6?TEX[o.id]:null,body:ax,amb:.14}); if(o.id==='saturn') saturnRing(p[0],p[1],R,POLES.saturn,o.col,L); } }
    else if(o.kind==='dwarf') { R=clamp(1.5*zf,1.2,3); disc(p[0],p[1],R,1,o.col); }
    else if(o.kind==='comet'||o.kind==='visitor'){ const r=S.len(w); if(r<9&&o.id!=='1i'){ const n=clamp(26-r*2.6,6,26), d=toView(S.nrm(w)); for(let k=1;k<n;k++) for(let j=-2;j<=2;j++) put(p[0]+d[0]*k-j*d[1]*k*.08,p[1]-d[1]*k-j*d[0]*k*.08,.8*(1-k/n)*(1-Math.abs(j)*.3),o.col|128); } disc(p[0],p[1],1.5,1,o.col); }
    else if(o.kind==='probe'||o.kind==='craft'||o.kind==='parked'){ const b=calm?1:.55+.45*Math.sin(performance.now()/420+p[0]); disc(p[0],p[1],o.kind==='probe'?1.5:1,1,o.col); for(let k=3;k<=(o.kind==='probe'?5:4);k++){ put(p[0]+k,p[1],b,o.col);put(p[0]-k,p[1],b,o.col);put(p[0],p[1]+k,b,o.col);put(p[0],p[1]-k,b,o.col); } }
    else disc(p[0],p[1],1,1,o.col);
    const pri=on?10:{star:8,planet:7,probe:8.500,visitor:8.200,craft:5,dwarf:4,comet:3,asteroid:2}[o.kind]||1;
    if(deep&&o.kind==='planet'&&!on){ hit(p[0],p[1],o.id,.5); if(o.id==='neptune'||cam.ext<70) tag(p[0],p[1],o.name,o.col,4,o.id,{dim:1}); }
    else tag(p[0],p[1],o.name,o.col,pri,o.id,{r:R*PX});
  }
  logScale=keep;
}

// ---- one planet and its moons ---------------------------------------------
function enter(id){ inner=id; const ms=C.MOONS.filter(m=>m[0]===id), far=Math.max(...ms.map(m=>m[4])); const c=cams.moons; c.ext=c.tExt=null; c.host=O[id]; c.unit=far; c.def=id==='earth'?1.12:id==='saturn'?.42:1.14; c.ext=c.def; c.el=id==='uranus'?35:id==='mars'?45:36; if(sel!==id&&!(O[sel]&&O[sel].host===id)) sel=id; go('solar',true); }
function drawMoons(cam){
  const h=O[inner], t=jd(), U=cam.unit, fo=O[follow]&&O[follow].kind==='moon'&&O[follow].host===inner?O[follow].rel(t).map(v=>v/U):[0,0,0]; cam.f=cam.f.map((v,i)=>v+(fo[i]-v)*.2); lens(cam); backdrop(.8); const kpx=B.z/U, hp=h.pos(t), L=toView(S.nrm([-hp[0],-hp[1],-hp[2]])), P=v=>proj([v[0]/U,v[1]/U,v[2]/U]);
  const inn=Math.min(...C.MOONS.filter(m=>m[0]===inner).map(m=>m[4]))*kpx, big=Math.max(3,h.rk*kpx,Math.min(inn*(inner==='saturn'?.36:.5),30));
  const ms=C.MOONS.filter(m=>m[0]===inner).map(m=>O[m[1]]), items=[];
  for(const m of ms){ const pts=[], now=t; for(let k=0;k<=150;k++) pts.push(P(m.rel(now-m.period*k/150))); const on=m.id===sel, R=big, c=proj([0,0,0]);
    for(let k=1;k<pts.length;k++){ const a=pts[k-1],b=pts[k]; if(a[2]<0&&Math.hypot(a[0]-c[0],a[1]-c[1])<R) continue; line(a[0],a[1],b[0],b[1],on?.95:.6-.42*k/150,on?1:4); } items.push({m,p:P(m.rel(t))}); }
  if(inner==='earth'){ const e=O.earth.pos(t), n=S.nrm(e); for(const id of ['jwst','euclid','roman','soho','imap']){ const o=O[id], a=id==='euclid'?.5:id==='roman'?-.5:id==='imap'?.35:0, v=[n[0]*1.5e6*Math.sign(o.lp-1)-n[1]*a*6e5,n[1]*1.5e6*Math.sign(o.lp-1)+n[0]*a*6e5,a*2e5]; items.push({m:o,p:P(v),craft:1}); }
    for(let k=0;k<=1;k++){ const s=k?1:-1,a=P([n[0]*9e4*s,n[1]*9e4*s,0]),b=P([n[0]*1.5e6*s,n[1]*1.5e6*s,0]); line(a[0],a[1],b[0],b[1],.35,5,4); if(!k){ const q=P([n[0]*-7e5,n[1]*-7e5,0]); tag(q[0],q[1],'TO THE SUN',5,2,null,{mid:1}); } } 
    const g=[]; for(let k=0;k<=80;k++) g.push(P(S.toEc([42164*Math.cos(k/80*TAU),42164*Math.sin(k/80*TAU),0]))); poly(g,.5,0,0,2); tag(g[10][0],g[10][1],'TV SATELLITE RING',0,1.500,null,{dim:1}); }
  const c=proj([0,0,0]), R=big, me=()=>{ ball(c[0],c[1],R,h.col,{L,id:inner,tex:TEX[inner],body:bodyAxes(inner,t),amb:.1}); if(inner==='saturn') saturnRing(c[0],c[1],R,POLES.saturn,h.col,L); if(inner==='uranus'){ const pv=toView(POLES.uranus); for(let k=0;k<360;k++){ const X=S.nrm(S.cross(POLES.uranus,[0,0,1])),Y=S.cross(POLES.uranus,X),a=k*D2R,r=51149/U,q=proj([(X[0]*Math.cos(a)+Y[0]*Math.sin(a))*r,(X[1]*Math.cos(a)+Y[1]*Math.sin(a))*r,(X[2]*Math.cos(a)+Y[2]*Math.sin(a))*r]); if(q[2]>0||Math.hypot(q[0]-c[0],q[1]-c[1])>R) put(q[0],q[1],.55,h.col); } } tag(c[0],c[1],h.name,h.col,9,inner,{r:R*PX}); };
  items.sort((a,b)=>a.p[2]-b.p[2]); let done=false;
  for(const {m,p,craft} of items){ if(!done&&p[2]>0){ me(); done=true; } if(craft){ disc(p[0],p[1],1.2,1,3); for(const k of [-4,-3,3,4]){ put(p[0]+k,p[1],.8,3); put(p[0],p[1]+k,.8,3); } tag(p[0],p[1],m.name,3,5,m.id); continue; }
    if(p[2]<0&&Math.hypot(p[0]-c[0],p[1]-c[1])<R-1) continue; const r=Math.max(m.rk>1200?4.5:m.rk>400?3.2:2.2,m.rk*kpx); if(r<3) disc(p[0],p[1],r,1,m.id==='io'?7:4); else ball(p[0],p[1],r,0,{L,id:m.id,tex:TEX[m.id],body:[[1,0,0],[0,1,0],[0,0,1]]}); tag(p[0],p[1],m.name,m.id===sel?1:0,7,m.id,{r:r*PX}); }
  if(!done) me();
}

// ---- earth: globe and ground track --------------------------------------------
const satCol=s=>C.GROUPS[s.g]?C.GROUPS[s.g][1]:0;
const satOk=()=>S.SATS.length&&Math.abs(jd()-S.SATS[0].ep)<75;
const tmp=[0,0,0];
function drawGlobe(cam){
  const t=jd(), g=S.gmst(t)*D2R, sun=S.sunEq(t); cam.f=[0,0,0]; const fs=S.SBY[follow]; if(fs){ const p=S.satPos(fs,t),za=Math.atan2(p[1],p[0])/D2R+90; cam.az+=(S.mod(za-cam.az+180,360)-180)*.15; cam.el+=(clamp(Math.asin(p[2]/S.len(p))/D2R,-70,70)-cam.el)*.15; } lens(cam); backdrop();
  const R=S.RE*B.z, body=[[Math.cos(g),Math.sin(g),0],[-Math.sin(g),Math.cos(g),0],[0,0,1]], c=proj([0,0,0]);
  for(let k=0;k<3;k++) ring(c[0],c[1],R+.8+k,.62-.17*k,3);
  ball(c[0],c[1],R,8,{L:toView(sun),tex:TEX.earth,body,amb:.2});
  const o=S.observer(here.lat,here.lon,t), op=proj(o); if(op[2]>0){ disc(op[0],op[1],1.5,1,2); if(cam.ext<20000) tag(op[0],op[1],here.name.toUpperCase(),2,6); }
  if(!satOk()) return;
  const behind=p=>p[2]<0&&(p[0]-c[0])**2+(p[1]-c[1])**2<R*R;
  const s=S.SBY[sel];
  if(s){ const pts=[],T0=1/s.n; for(let k=0;k<=220;k++){ const p=proj(S.satPos(s,t-T0*k/220)); pts.push(behind(p)?null:p); } for(let k=1;k<pts.length;k++) if(pts[k]&&pts[k-1]) line(pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1],1-.6*k/220,1);
    const q=S.satPos(s,t), l=S.RE/S.len(q), gp=proj([q[0]*l,q[1]*l,q[2]*l]), p=proj(q); if(!behind(gp)) line(p[0],p[1],gp[0],gp[1],.7,1,2); }
  for(const x of S.SATS){ if(!GRP[x.g]&&x.id!==sel) continue; const p=proj(S.satPos(x,t,tmp)); if(behind(p)) continue; const c=satCol(x), far=p[2]<0;
    if(x.g==='sl'){ put(p[0],p[1],far?.5:.9,c); hit(p[0],p[1],x.id,.2); continue; }
    disc(p[0],p[1],x.g==='st'?2:1,far?.6:1,c); const big=x.no===25544||x.no===48274||x.no===20580; tag(p[0],p[1],x.name,x.id===sel?1:c,x.id===sel?10:big?8:x.g==='ge'||x.g==='gp'?1:3,x.id,{dim:far}); }
}
// Flat map shared by EARTH and WORLDS
function flatFrame(f){ const w0=Math.min(W,H*2), z=w0*f.z/360; const maxY=Math.max(0,90-H/2/z); f.y=clamp(f.y,-maxY,maxY); return {z,xy:(lat,lon)=>{ const d=S.mod(lon-f.x+180,360)-180; return [W/2+d*z,H/2-(lat-f.y)*z]; }}; }
function drawFlat(id,f,c,shade){
  const F=flatFrame(f), T=TEX[id], g=SKIN[id]||skin(c), look1=T&&F.z>T.w/360*.7?smooth:sample; 
  for(let y=0;y<H;y++){ const lat=f.y-(y+.5-H/2)/F.z; if(lat>90||lat<-90) continue; const sl=Math.sin(lat*D2R),cl=Math.cos(lat*D2R);
    for(let x=0;x<W;x++){ const lon=f.x+(x+.5-W/2)/F.z; if(Math.abs(lon-f.x)>180) continue; const v=T?look1(T,lon,lat):.5; paint(x,y,g,v,shade?shade(sl,cl,lon*D2R):1,1,.3); } }
  for(let L=-150;L<=180;L+=30){ const p=F.xy(0,L)[0]; for(let y=0;y<H;y+=4){ const lat=f.y-(y-H/2)/F.z; if(Math.abs(lat)<90) put2(p,y,L===0?.9:.55); } }
  for(let l=-60;l<=60;l+=30){ const y=F.xy(l,0)[1]; for(let x=0;x<W;x+=4) if(Math.abs((x-W/2)/F.z)<180) put2(x,y,l===0?.9:.55); }
  return F;
}
function put2(x,y,v){ x|=0;y|=0; if(x<0||y<0||x>=W||y>=H) return; const i=y*W+x, q=rich[i], k=v*.32; if(col[i]!==RICH) return; const r=q&255,g=q>>8&255,b=q>>16&255; rich[i]=pack(Math.round(r+(255-r)*k),Math.round(g+(255-g)*k),Math.round(b+(255-b)*k)); }
function drawTrack(){
  const t=jd(), sun=S.sunEq(t), g=S.gmst(t)*D2R, sx=Math.atan2(sun[1],sun[0])-g, sd=Math.asin(sun[2]), ss=Math.sin(sd),cs=Math.cos(sd);
  if(S.SBY[follow]){ const q=S.subPoint(S.satPos(S.SBY[follow],t),t); flat.earth.x=q[1]; flat.earth.y=q[0]; }
  const F=drawFlat('earth',flat.earth,8,(sl,cl,lon)=>.24+.76*clamp((sl*ss+cl*cs*Math.cos(lon-sx))*5+.5,0,1));
  const sp=F.xy(sd/D2R,sx/D2R); disc(sp[0],sp[1],4,1,19); tag(sp[0],sp[1],'SUN OVERHEAD',19,4,null,{r:8});
  const op=F.xy(here.lat,here.lon); disc(op[0],op[1],1.8,1,2); tag(op[0],op[1],here.name.toUpperCase(),2,6);
  if(!satOk()) return; const s=S.SBY[sel];
  if(s){ let last=null; const n=360,T0=1/s.n; for(let k=-n;k<=n;k++){ const tt=t+T0*1.5*k/n,q=S.subPoint(S.satPos(s,tt),tt),p=F.xy(q[0],q[1]); if(last&&Math.abs(p[0]-last[0])<W/3) line(last[0],last[1],p[0],p[1],k<0?.55:1,1,k<0?2:0); last=p; }
    const q=S.subPoint(S.satPos(s,t),t), a=Math.acos(S.RE/(S.RE+q[2]))/D2R; for(let k=0;k<200;k++){ const b=k/200*TAU, la=Math.asin(Math.sin(q[0]*D2R)*Math.cos(a*D2R)+Math.cos(q[0]*D2R)*Math.sin(a*D2R)*Math.cos(b)), lo=q[1]*D2R+Math.atan2(Math.sin(b)*Math.sin(a*D2R)*Math.cos(q[0]*D2R),Math.cos(a*D2R)-Math.sin(q[0]*D2R)*Math.sin(la)); const p=F.xy(la/D2R,lo/D2R); put(p[0],p[1],.9,0); } }
  for(const x of S.SATS){ if(!GRP[x.g]&&x.id!==sel) continue; const q=S.subPoint(S.satPos(x,t,tmp),t),p=F.xy(q[0],q[1]),c=satCol(x); if(x.g==='sl'){ set(p[0],p[1],1,0); hit(p[0],p[1],x.id,.2); continue; }
    disc(p[0],p[1],x.g==='st'?2.500:1.500,1,c); const big=x.no===25544||x.no===48274||x.no===20580; tag(p[0],p[1],x.name,x.id===sel?1:c,x.id===sel?10:big?8:2,x.id); }
}

// ---- the sky over you -----------------------------------------------------------
function drawSky(){
  const t=jd(), R=(Math.min(W,H)/2-15)*dome.z, cx=W/2+dome.x*R, cy=H/2+dome.y*R, D=(alt,az)=>{ const r=Math.tan((90-alt)/2*D2R)*R; return [cx-Math.sin(az*D2R)*r,cy-Math.cos(az*D2R)*r]; };
  const sun=S.sunEq(t), sr=S.radec(sun), sa=S.altaz(sr[0],sr[1],here.lat,here.lon,t), day=clamp((sa[0]+12)/18,0,1);
  { const J=ground2J(t), r=[-1,0,0],u=[0,1,0],f=[0,0,1], mn=whereIs(O.moon,t), l=moonNow(t).lit; behind.o={c:[cx,cy],k:R,proj:0,r:J(r),u:J(u),f:J(f),lr:r,lu:u,lf:f,sun:enu(sa[0],sa[1]),moon:enu(...mn),sunAlt:sa[0],moonLit:mn[0]>-2?l*l:0,way:1.15}; const R2=(R+1)*(R+1); for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++) if((x-cx)**2+(y-cy)**2>R2){ rich[i]=pack(7,8,11); lum[i]=.01; col[i]=RICH; } }
  ring(cx,cy,R,1,0); ring(cx,cy,R*Math.tan(30*D2R),.4,5,1,3); ring(cx,cy,R*Math.tan(15*D2R),.4,5,1,3);
  for(const [n,a] of [['N',0],['NE',45],['E',90],['SE',135],['S',180],['SW',225],['W',270],['NW',315]]){ const p=[cx-Math.sin(a*D2R)*(R+8),cy-Math.cos(a*D2R)*(R+8)]; tag(p[0],p[1],n,n.length>1?5:0,9,null,{mid:1,f:"900 "+(n.length>1?13:18)+"px Doto,monospace"}); }
  const st=(ra,de)=>S.altaz(ra,de,here.lat,here.lon,t);
  for(const L of window.CLINES){ let a=null; for(let k=0;k<L.length;k+=2){ const q=st(L[k],L[k+1]),p=q[0]>0?D(q[0],q[1]):null; if(a&&p) line(a[0],a[1],p[0],p[1],.42,3); a=p; } }
  for(const s of window.STARS){ const q=st(s[0],s[1]); if(q[0]<=0) continue; const p=D(q[0],q[1]); star5(p[0],p[1],s[2],0); if(s[3]&&s[2]<1.6) tag(p[0],p[1],s[3],0,3-s[2]*.3,null,{dim:1}); }
  for(const n of window.CNAMES){ if(n[3]>2&&dome.z<1.6) continue; const q=st(n[1],n[2]); if(q[0]>8){ const p=D(q[0],q[1]); tag(p[0],p[1],n[0].toUpperCase(),3,1.500,null,{mid:1,dim:1}); } }
  const E=O.earth.pos(t), look=o=>{ if(o.id==='moon'){ const m=o.rel(t),ob=S.observer(here.lat,here.lon,t),e=S.toEq(m); return S.radec(S.sub(e,ob)); } return S.radec(S.toEq(S.sub(o.pos(t),E))); };
  for(const id of ['v1','v2','p10','p11','nh','3i','2i','1i','sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto'].concat(O[sel]&&O[sel].kind!=='star'?[sel]:[])){
    const o=O[id]; if(id==='earth'||!valid(o,t)) continue; const rd=look(o), q=st(rd[0],rd[1]); if(q[0]<=0) continue; const p=D(q[0],q[1]);
    if(id==='sun'){ disc(p[0],p[1],7,1,19); ring(p[0],p[1],9,.6,19,2,2); }
    else if(id==='moon'){ const m=S.nrm(S.toEq(o.rel(t))),c=-S.dot(m,sun),lx=(sr[0]-rd[0])*D2R; B={r:[1,0,0],u:[0,1,0],t:[0,0,1]}; const k=Math.sqrt(Math.max(0,1-c*c)),dx=D(sa[0],sa[1]),a=Math.atan2(-(dx[1]-p[1]),dx[0]-p[0]); ball(p[0],p[1],7,0,{L:[Math.cos(a)*k,Math.sin(a)*k,c],tex:TEX.moon,body:[[0,0,1],[1,0,0],[0,1,0]],amb:.06}); }
    else if(o.kind==='planet'){ const b=id==='uranus'||id==='neptune'; disc(p[0],p[1],b?1.500:id==='venus'||id==='jupiter'?3.200:2.400,1,o.col); }
    else { put(p[0],p[1],1,o.col); for(const k of [-4,-3,-2,2,3,4]){ put(p[0]+k,p[1],1,o.col); put(p[0],p[1]+k,1,o.col); } }
    tag(p[0],p[1],o.name,o.col,id===sel?10:o.kind==='probe'?6:o.kind==='planet'||id==='sun'||id==='moon'?8:4,id,{r:id==='sun'||id==='moon'?14:3});
  }
  { const o=subject(sel); if(o.kind==='deep'){ const w=whereIs(o,t); if(w[0]>0){ const p=D(w[0],w[1]); ring(p[0],p[1],5,1,o.col); disc(p[0],p[1],1,1,o.col); tag(p[0],p[1],title(o),1,10,sel,{r:10}); } } }
  if(satOk()) for(const x of S.SATS){ if(!GRP[x.g]&&x.id!==sel) continue; const l=S.satLook(x,here.lat,here.lon,t,sun); if(l.alt<=0) continue; const p=D(l.alt,l.az),c=satCol(x),seen=l.lit&&sa[0]<-5&&l.range<4000;
    if(x.g==='sl'){ put(p[0],p[1],.7,c); hit(p[0],p[1],x.id,.2); continue; } disc(p[0],p[1],seen?1.600:.800,1,c); tag(p[0],p[1],x.name,x.id===sel?1:c,x.id===sel?10:x.g==='st'?8:x.g==='gp'||x.g==='ge'?.5:2,x.id,{dim:!seen}); }
}

// ---- surface maps ------------------------------------------------------------------
const WORLDS=['moon','mars','earth','mercury','venus','jupiter','io','europa','ganymede','callisto','saturn','mimas','enceladus','tethys','dione','rhea','titan','iapetus','neptune','ceres','vesta'];
const wcol=id=>({moon:0,io:7,europa:0,ganymede:6,callisto:6,titan:10,iapetus:6,ceres:17,vesta:17}[id]??(O[id].kind==='planet'?O[id].col:0));
function drawWorld(){
  const c=wcol(world), sites=C.SITES[world]||[];
  const mark=(p,s,k)=>{ const id='site:'+world+':'+k,on=id===sel; disc(p[0],p[1],2.400,0,c); disc(p[0],p[1],1.500,1,on?1:2); tag(p[0],p[1],s[2],on?1:0,on?10:6-k*.1,id); };
  if(wGlobe){ const cam=cams.worlds; cam.f=[0,0,0]; lens(cam); backdrop(); const b=[[1,0,0],[0,1,0],[0,0,1]], m=proj([0,0,0]); ball(m[0],m[1],B.z,c,{L:[-.45,.35,.82],tex:TEX[world],body:b,amb:.16}); if(world==='saturn') saturnRing(m[0],m[1],B.z,[0,0,1],c,[-.45,.35,.82]);
    sites.forEach((s,k)=>{ const p=proj(S.fromRD(s[1],s[0],1)); if(p[2]>0) mark(p,s,k); }); }
  else { const F=drawFlat(world,flat.worlds,c); sites.forEach((s,k)=>mark(F.xy(s[0],s[1]),s,k)); }
}

// ---- stars and the galaxy ------------------------------------------------------------
const NEAR=C.NEAR.map((n,k)=>({id:'star:'+k,name:n[0],p:S.toEc(S.fromRD(n[1],n[2],n[3])),ly:n[3],type:n[4],col:n[5],txt:n[6]}));
function drawStars(cam){
  cam.f=[0,0,0]; lens(cam); backdrop();
  for(const r of [5,10,15]){ const p=[]; for(let k=0;k<=160;k++) p.push(proj([r*Math.cos(k/160*TAU),r*Math.sin(k/160*TAU),0])); poly(p,.42,5,0,2); tag(p[128][0],p[128][1],r+' LIGHT-YEARS',5,2,null,{mid:1}); }
  const o=proj([0,0,0]);
  for(const id of ['v1','v2','p10','p11','nh']){ const s=O[id].st,d=S.nrm([s[3],s[4],s[5]]),p=proj([d[0]*3.6,d[1]*3.6,d[2]*3.6]); line(o[0],o[1],p[0],p[1],.95,1,2); disc(p[0],p[1],1,1,1); tag(p[0],p[1],O[id].name,1,id===sel?10:5,id); }
  const L=NEAR.map(n=>({n,p:proj(n.p),f:proj([n.p[0],n.p[1],0])})).sort((a,b)=>a.p[2]-b.p[2]);
  for(const {n,p,f} of L){ line(p[0],p[1],f[0],f[1],.4,n.col,2); put(f[0],f[1],.9,5); const big=/^[AFG]/.test(n.type); star5(p[0],p[1],big?0:1.500,n.col); disc(p[0],p[1],big?2.500:1.600,1,n.col); tag(p[0],p[1],n.name,n.id===sel?1:n.col,n.id===sel?10:9-n.ly*.3,n.id,{r:4}); }
  disc(o[0],o[1],3,1,19); ring(o[0],o[1],5.500,.7,19,2,2); tag(o[0],o[1],'THE SUN',19,9,'sun',{r:9});
}
const GAL=(()=>{ let s=4242; const rnd=()=>(s=(s*16807)%2147483647)/2147483647, g=()=>(rnd()+rnd()+rnd()+rnd()-2)/2, P=[];
  const arms=[['PERSEUS ARM',-10],['SAGITTARIUS ARM',80],['SCUTUM\u2013CENTAURUS ARM',170],['NORMA ARM',260]];
  for(let i=0;i<15000;i++){ const u=rnd(); if(u<.24){ const r=8.5*Math.pow(rnd(),1.4),a=rnd()*TAU; P.push([r*Math.cos(a),r*Math.sin(a),g()*2.6*(1-r/12),.95]); }
    else if(u<.34){ const x=g()*15,y=g()*3.4,b=27*D2R+Math.PI/2*0; P.push([x*Math.cos(b)-y*Math.sin(b),x*Math.sin(b)+y*Math.cos(b),g()*1.5,.9]); }
    else if(u<.86){ const k=i%4,r=10+41*Math.pow(rnd(),.8),a=(arms[k][1])*D2R+Math.log(r/10)/Math.tan(12.8*D2R),w=1.7+r*.03; P.push([r*Math.cos(a)+g()*w,r*Math.sin(a)+g()*w,g()*.7,.85-r*.008,rnd()<.07]); }
    else { const r=52*Math.sqrt(rnd()),a=rnd()*TAU; P.push([r*Math.cos(a),r*Math.sin(a),g(),.45]); } }
  const lab=arms.map((a,k)=>{ const r=[34,20,27,40][k],t=a[1]*D2R+Math.log(r/10)/Math.tan(12.8*D2R); return [a[0],[r*Math.cos(t),r*Math.sin(t),0]]; }); return {P,lab}; })();
const SUNG=[0,-26.7,0];
function drawGalaxy(cam){
  cam.f=[0,0,0]; lens(cam); backdrop(.7);
  for(const p of GAL.P){ const q=proj(p); put(q[0],q[1],p[3]*.8,(p[3]>.88?19:p[4]?15:p[3]>.5?3:16)|128); }
  for(const l of GAL.lab){ const q=proj(l[1]); tag(q[0],q[1],l[0],3,4,null,{mid:1}); }
  const c=proj([0,0,0]); tag(c[0],c[1],'GALACTIC CENTRE',19,7,null,{r:6});
  const s=proj(SUNG); disc(s[0],s[1],3,0,1); disc(s[0],s[1],2,1,2); ring(s[0],s[1],7,1,2,2,2); tag(s[0],s[1],'YOU ARE HERE',2,10,null,{r:12});
  for(let k=0;k<=150;k++){ const a=k/150*TAU,q=proj([26.7*Math.cos(a),26.7*Math.sin(a),0]); if(k%2) put(q[0],q[1],.8,2); }
}

// ---- close-ups: click anything and fly to it ---------------------------------------------
let zoom=null, follow=null, fx=null, zRef=null, zb=new Float32Array(1);
const cc=mkCam({az:30,el:16,ext:1.25,min:.3,max:2.7});
const small=matchMedia('(max-width:600px),(max-width:860px) and (min-height:501px)'), phone=()=>small.matches;
const visH=()=>{ if(!phone()||!document.body.classList.contains('open')) return H; const a=$('panel').getBoundingClientRect().top-stage.getBoundingClientRect().top; return clamp(a/PX,70,H); };
const SKYV=window.STARS.map(s=>({v:S.toEc(S.fromRD(s[0],s[1])),e:S.fromRD(s[0],s[1]),m:s[2]}));
const ROVER={percy:'PERSEVERANCE',curiosity:'CURIOSITY'};
function snap(){ return {l:lum.slice(),c:col.slice(),r:rich.slice(),w:W,h:H}; }
function hitPt(id){ const h=hits.find(h=>h.id===id); return h?[h.x/PX,h.y/PX]:[W/2,visH()/2]; }
function zoomTo(id){ did('zoom'); if(page){ closePage(); go(S.SBY[id]?'earth':'sky'); if(aim) sel=id; }
  const o=subject(id);
  if(o.kind==='site'){ if(view!=='worlds'||world!==o.world){ setWorld(o.world); sel=id; go('worlds'); } sel=id; centerSite(); if(!wGlobe){ flat.worlds.z=Math.max(flat.worlds.z,phone()?5:4.5); flat.worlds.y=o.lat; } else preset(cams.worlds,.62); card(); mark(); if(phone()){ document.body.classList.add('half'); $('panel').scrollTop=0; sheet(true); if(!wGlobe){ const z=flatFrame(flat.worlds).z; flat.worlds.y=o.lat-(H/2-visH()/2)/z; } } return; }
  if(ROVER[id]){ return zoomTo('site:mars:'+C.SITES.mars.findIndex(s=>s[2]===ROVER[id])); }
  if(aim){ document.body.classList.remove('aiming'); $('aim').hidden=true; } if(view==='voyager') go('deep'); if(o.kind==='deep'&&view!=='sky'){ goAim(id); return zoomTo(id); }
  const s=zoom?null:snap(), at=hitPt(id); sel=id; zoom=id; follow=null; cc.ext=1.25; cc.tExt=null; cc.el=16; cc.user=false; cc.vaz=cc.vel=0;
  const t=jd(), DP=o.kind==='deep'; if(o.kind!=='sat'&&!o.ly&&!DP&&o.id!=='sun'){ const p=o.pos(t); cc.az0=Math.atan2(-p[1],-p[0])/D2R+90+(id==='jwst'?122:o.kind==='probe'?38:48); } else cc.az0=o.kind==='sat'?35:20; cc.az=cc.az0;
  zRef={jd:t,p:o.kind==='sat'||o.ly||DP?null:o.pos(t),real:performance.now()};
  if(s&&!calm) fx={in:true,s,at,t0:performance.now()}; document.body.classList.add('zoomed'); $('panel').scrollTop=0; tools(); show(); notes(); if(phone()) sheet(true);
}
function unzoom(quiet){ if(!zoom) return; const s=snap(); zoom=null; document.body.classList.remove('zoomed'); if(!calm&&!quiet) fx={in:false,s,t0:performance.now()}; if(phone()) sheet(false); if(aim) document.body.classList.add('aiming'); tools(); show(); notes(); aimUI(); }
function setFollow(id){ unzoom(); follow=id; const o=subject(id);
  if(view==='solar'&&!inner){ cams.solar.on=id; preset(cams.solar,logScale?1.7:Math.max(.3,S.len(o.pos(jd()))*.25)); } if(view==='deep') preset(cams.deep,o.kind==='probe'?48:30);
  if(view==='earth'&&!eFlat){ const p=S.satPos(o,jd()); preset(cams.earth,Math.max(8200,S.len(p)*1.08)); } if(view==='earth'&&eFlat) flat.earth.z=Math.max(flat.earth.z,2.2);
  if(view==='solar'&&inner&&o.kind==='moon') preset(cams.moons,Math.max(.06,o.a/cams.moons.unit*.8)); tools(); notes(); }
function unfollow(){ if(!follow) return; follow=null; if(view==='solar') cams.solar.on='sun'; tools(); notes(); }
function runFx(){ // pixels rush past while one picture dissolves into the other
  const k=(performance.now()-fx.t0)/(fx.in?760:560); if(k>=1||fx.s.w!==W||fx.s.h!==H){ fx=null; return false; }
  const cur=snap(), A=fx.s, e=k*k*(3-2*k), at=fx.at||hitPt(sel), vy=visH()/2;
  const old=fx.in?A:cur, sc=fx.in?1+e*e*9:1+(1-e)*(1-e)*9, mix=fx.in?clamp((k-.3)/.65,0,1):clamp(k/.65,0,1), mx=fx.in?at[0]+(W/2-at[0])*e:at[0]+(W/2-at[0])*(1-e), my=fx.in?at[1]+(vy-at[1])*e:at[1]+(vy-at[1])*(1-e);
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){ const fresh=BAYER[(y&7)<<3|(x&7)]<mix, zoomed=fx.in?!fresh:fresh; let src=fx.in?cur:A, j=i; if(zoomed){ src=old; const sx=Math.floor(at[0]+(x-mx)/sc),sy=Math.floor(at[1]+(y-my)/sc); if(sx<0||sy<0||sx>=W||sy>=H){ lum[i]=0; col[i]=0; continue; } j=sy*W+sx; } lum[i]=src.l[j]; col[i]=src.c[j]; rich[i]=src.r[j]; }
  return true;
}
function solid(M,cx,cy,k,X,Y,Z,L,amb,tint){ // point model with depth
  if(zb.length!==W*H) zb=new Float32Array(W*H); zb.fill(-1e9); const a=toView(X),b=toView(Y),c=toView(Z), s=Math.max(1,Math.ceil(k*.0125));
  for(let i=0;i<M.length;i+=8){ const x=M[i],y=M[i+1],z=M[i+2], d=a[2]*x+b[2]*y+c[2]*z, sx=(cx+(a[0]*x+b[0]*y+c[0]*z)*k)|0, sy=(cy-(a[1]*x+b[1]*y+c[1]*z)*k)|0; if(sx<0||sy<0||sx>=W||sy>=H) continue;
    const nx=M[i+3],ny=M[i+4],nz=M[i+5]; let v=M[i+6]; if(nx||ny||nz){ let p=a[0]*nx+b[0]*ny+c[0]*nz,q=a[1]*nx+b[1]*ny+c[1]*nz,r=a[2]*nx+b[2]*ny+c[2]*nz; if(r<0){p=-p;q=-q;r=-r;} v*=amb+(1-amb)*clamp((p*L[0]+q*L[1]+r*L[2])*1.15,0,1)+.1*r; } else v*=.55+amb*.6;
    const C0=(tint===undefined?M[i+7]:tint)|128; v=clamp(v,0,1); for(let q=0;q<s;q++)for(let p=0;p<s;p++){ const X=sx+p,Y=sy+q; if(X>=W||Y>=H) continue; const j=Y*W+X; if(d>=zb[j]){ zb[j]=d; lum[j]=v; col[j]=C0; } } }
}
function starfield(eq,cx,cy){ const F=Math.min(W,H)*.95; behind.o={c:[cx,cy],k:F,proj:1,r:S.toEq(B.r),u:S.toEq(B.u),f:S.toEq(B.t.map(v=>-v)),way:.8}; for(const s of SKYV){ const v=toView(eq||s.v); if(v[2]>-.25) continue; const x=cx+v[0]/-v[2]*F,y=cy-v[1]/-v[2]*F; if(x<0||y<0||x>=W||y>=H) continue; star5(x,y,s.m+.7,0); } }
function glow(cx,cy,R,k,c,p=2.2){ const M=R*k; for(let y=-M;y<=M;y++)for(let x=-M;x<=M;x++){ const d=Math.hypot(x,y); if(d>=R*.92&&d<M) put(cx+x,cy+y,.85*Math.pow(1-(d-R*.92)/(M-R*.92),p),c|128); } }
function pointer(cx,cy,R,d,text,c){ const v=toView(d),m=Math.hypot(v[0],v[1]); if(m<.16) return; const x=v[0]/m,y=-v[1]/m, n=8+18*m, ax=cx+x*(R+n),ay=cy+y*(R+n); line(cx+x*R,cy+y*R,ax,ay,1,c,2); for(let k=0;k<5;k++) for(const s of[-1,1]) put(ax-x*k-y*k*.6*s,ay-y*k+x*k*.6*s,1,c); tag(ax+x*5,ay+y*5,text,c,7,null,{dim:v[2]<-.3,left:x<0}); }
function drawClose(){
  const o=subject(zoom), t=jd(); if(o.kind==='deep') return drawDeep(o); const vh=visH(), cx=W/2, cy=vh/2+(phone()?6:0), half=Math.min(W,vh)/2, now=performance.now()/1000;
  if(!cc.user&&!calm) cc.az=cc.az0+22*Math.sin((now-zRef.real/1000)*.22); cc.f=[0,0,0]; lens(cc,cx,cy); B.z=half*.92/cc.ext; const R=B.z, tw=d=>dist(d,1);
  if(o.kind==='sat'){
    const p=S.satPos(o,t),q=S.satPos(o,t+1e-4),Z=S.nrm(p),V=S.nrm(S.sub(q,p)),X=S.nrm(S.cross(V,Z)),Y=S.cross(Z,X), loc=v=>[S.dot(v,X),S.dot(v,Y),S.dot(v,Z)], sun=S.sunEq(t), k=S.dot(p,sun), lit=k>0||Math.sqrt(Math.max(0,S.dot(p,p)-k*k))>S.RE;
    const F=Math.min(W,H)*.95, back=b=>[0,1,2].map(i=>X[i]*b[0]+Y[i]*b[1]+Z[i]*b[2]); behind.o={c:[cx,cy],k:F,proj:1,r:back(B.r),u:back(B.u),f:back(B.t.map(v=>-v)),way:.8}; for(const s of SKYV){ const v=toView(loc(s.e)); if(v[2]>-.25) continue; star5(cx+v[0]/-v[2]*F,cy-v[1]/-v[2]*F,s.m+.7,0); }
    const g=S.gmst(t)*D2R, f=Math.pow(S.RE/S.len(p),3), Rb=Math.max(half*.16,W*1.25*f), ex=cx-W*.3*(1-f), ey=cy+vh*.24+Rb*(f>.5?1:0)+(f>.5?0:half*.3), L=toView(loc(sun));
    if(f>.5) for(let r=1;r<5;r++) ring(ex,ey,Rb+r,.75-.15*r,8); ball(ex,ey,Rb,8,{L,tex:TEX.earth,body:[loc([Math.cos(g),Math.sin(g),0]),loc([-Math.sin(g),Math.cos(g),0]),loc([0,0,1])],amb:.1});
    solid(MODELS.craft(zoom),cx,cy-(f>.5?vh*.06:0),R,[1,0,0],[0,1,0],[0,0,1],lit?L:[0,0,1],lit?.32:.12); const l=S.subPoint(p,t);
    tag(cx,cy+vh*.4,'OVER '+Math.abs(l[0]).toFixed(0)+(l[0]<0?'S ':'N ')+Math.abs(l[1]).toFixed(0)+(l[1]<0?'W':'E'),1,6,null,{mid:1}); if(!lit) tag(cx,Math.max(CH<500?30:26,cy-half*.86),'IN EARTH\u2019S SHADOW',16,7,null,{mid:1}); return;
  }
  starfield(0,cx,cy);
  if(o.ly){ const two=/\+|PAIR/.test(o.type), wd=/WD/.test(o.type), r=R*(/^[AF]/.test(o.type)?.6:/^G/.test(o.type)?.5:/^K/.test(o.type)?.4:.28); const a=now*.25, dx=two?R*.62*Math.cos(a):0,dy=two?R*.2*Math.sin(a):0; const one=(x,y,q,c)=>{ glow(x,y,q,2.3,c); boil(x,y,q,c,now); };
    if(two&&Math.sin(a)>0) one(cx+dx,cy-dy,wd?3:r*.7,wd?0:2); one(cx-dx*.3,cy+dy*.3,r,o.col===3?3:o.col); if(two&&Math.sin(a)<=0) one(cx+dx,cy-dy,wd?3:r*.7,wd?0:2); return; }
  const w=o.pos(t), E=O.earth.pos(t), sd=S.nrm([-w[0],-w[1],-w[2]]), ed=S.nrm(S.sub(E,w)), L=toView(sd), r=S.len(w);
  if(o.id==='sun'){ glow(cx,cy,R*.72,1.75,19,1.7); boil(cx,cy,R*.72,19,now); pointer(cx,cy,R*.86,S.nrm(E),'TO EARTH '+tw(S.len(E)*AU),8); return; }
  let out=R*.98;
  if(['planet','dwarf','moon'].includes(o.kind)&&!['haumea'].includes(o.id)){ let body=bodyAxes(o.id,t); if(o.kind==='moon'){ const X=S.nrm(o.rel(t).map(v=>-v)),n=o.B&&o.id!=='moon'?S.nrm(S.cross(o.B[0],o.B[1])):[0,0,1],Y=S.nrm(S.cross(n,X)); body=[X,Y,S.cross(X,Y)]; }
    const k=o.id==='saturn'?.46:.8, q=R*k; if(['venus','earth','titan','neptune','uranus'].includes(o.id)) for(let j=1;j<4;j++) ring(cx,cy,q+j,.7-.18*j,o.kind==='moon'?10:o.col);
    ball(cx,cy,q,o.kind==='moon'?wcol(o.id)||0:o.col,{L,id:o.id,tex:TEX[o.id],body,amb:.07}); if(o.id==='saturn') saturnRing(cx,cy,q,POLES.saturn,o.col,L);
    if(o.id==='uranus') for(let a=0;a<900;a++){ const P=POLES.uranus,X=S.nrm(S.cross(P,[0,0,1])),Y=S.cross(P,X),A=a/900*TAU,v=toView([0,1,2].map(j=>X[j]*Math.cos(A)+Y[j]*Math.sin(A))),x=v[0]*q*1.98,y=v[1]*q*1.98; if(v[2]>0||Math.hypot(x,y)>q) put(cx+x,cy-y,.6,o.col); }
    out=o.id==='saturn'?R*1.02:q*1.12; }
  else if(['asteroid','comet','visitor','dwarf'].includes(o.kind)){ const ice=o.kind==='comet'||o.id==='2i'||o.id==='3i', act=ice?clamp(1.25-r/9,0,1):0, a=now*.12, k=R*(act>.05?.55:1), X=[Math.cos(a),Math.sin(a),0],Y=[-Math.sin(a),Math.cos(a),0];
    if(act>.05){ glow(cx,cy,k*.5,1.5+act*2.3,o.col,1.8); const v=toView(sd.map(q=>-q)),n=W*.8*act; for(let j=0;j<n;j+=1) for(let q=-j*.16-k*.3;q<=j*.16+k*.3;q+=1.4) put(cx+v[0]*(j+k*.3)-v[1]*q,cy-v[1]*(j+k*.3)-v[0]*q,act*.62*(1-j/n)*(1-Math.abs(q)/(j*.17+k*.31)),o.col|128); }
    solid(MODELS.rock(o.id),cx,cy,k,X,Y,[0,0,1],L,.07,o.kind==='visitor'?2:o.kind==='comet'?17:o.id==='psyche16'?6:0); out=k*1.05; }
  else { const Z=o.kind==='probe'?ed:sd, X=S.nrm(S.cross(Math.abs(Z[2])>.9?[1,0,0]:[0,0,1],Z)),Y=S.cross(Z,X); solid(MODELS.craft(o.id),cx,cy,R,X,Y,Z,L,o.id==='jwst'?.6:r>20?.24:.15); }
  const d=.02, pv=S.nrm(S.sub(o.pos(t+d),o.pos(t-d))); pointer(cx,cy,out,sd,'TO THE SUN '+tw(r*AU),19); if(o.id!=='earth') pointer(cx,cy,out,ed,'TO EARTH '+tw(o.id==='moon'?S.len(o.rel(t)):S.len(S.sub(E,w))*AU),8); if(o.kind!=='moon') pointer(cx,cy,out,pv,'HEADING',o.kind==='probe'?1:5);
}
function drawDeep(o){ // the real photograph if there is one, otherwise a drawing made from what the catalogue says
  const vh=visH(), cx=W/2, cy=vh/2+(phone()?6:0), half=Math.min(W,vh)/2, k=half*1.02/cc.ext*1.2, now=performance.now()/1000, n=BY0(o);
  const jf=o.v, ju=S.nrm(S.sub([0,0,1],jf.map(v=>v*jf[2]))), jr=S.cross(jf,ju), span=(o.photo?sep(o.photo.p[0],o.photo.p[1]):Math.max(.02,o.a/60||.5))*D2R, mid=o.photo?S.nrm([0,1,2].map(i=>o.photo.p[1][i]+o.photo.p[2][i])):jf, m0=[S.dot(mid,jr),S.dot(mid,ju)];
  const P=v=>{ const z=S.dot(v,jf); return z<.2?null:[cx+(S.dot(v,jr)/z-m0[0])/span*2*k,cy-(S.dot(v,ju)/z-m0[1])/span*2*k]; };
  { const Fk=2*k/span; behind.o={c:[cx-m0[0]*Fk,cy+m0[1]*Fk],k:Fk,proj:1,r:jr,u:ju,f:jf,way:o.photo?.25:.8}; }
  if(o.photo&&drawPhoto(o,P)){} 
  else { for(const s of n) star5(cx+s[0]*W*.6,cy+s[1]*H*.6,s[2],0); const R=k*.8;
    if(o.t==='s'||o.t==='e'){ const r=R*(o.col===3?.55:o.col===2?.5:.42); glow(cx,cy,r,2.4,o.col,1.9); boil(cx,cy,r,o.col,now); if(o.dbl){ const a=now*.12,x=cx+R*.95,y=cy-R*.55; glow(x,y,r*.42,2.2,3,1.9); boil(x,y,r*.42,3,now); } if(o.exo) for(let i=0;i<Math.min(8,o.exo);i++){ const q=r*(1.7+i*.42),a=now*.5/(1+i*.6)+i*2.1; for(let j=0;j<360;j+=3) put(cx+q*Math.cos(j*D2R),cy+q*.32*Math.sin(j*D2R),.4,5); disc(cx+q*Math.cos(a),cy+q*.32*Math.sin(a),2.2,1,[4,1,17,3][i%4]); } }
    else if(o.t==='h'){ const r=R*.34; for(let a=0;a<TAU;a+=.004) for(let q=1.5;q<3.1;q+=.045){ const x=Math.cos(a)*q*r,y=Math.sin(a)*q*r*.26; if(y<0&&Math.hypot(x,y)<r*1.25) continue; put(cx+x,cy+y,clamp((1.1-(q-1.5)/1.8)*(.55-.45*Math.cos(a))*(.7+.6*noise(q*6,a*4-now*1.6/q,3)),0,1),1); } for(let j=0;j<9;j++) ring(cx,cy,r*(1.2+j*.028),.95-.09*j,1); for(let a=0;a<TAU;a+=.004) for(let q=1.5;q<3;q+=.05){ const x=Math.cos(a)*q*r,y=Math.sin(a)*q*r*.26; if(y>0) put(cx+x,cy+y,clamp((1.1-(q-1.5)/1.8)*(.55-.45*Math.cos(a))*(.7+.6*noise(q*6,a*4-now*1.6/q,3)),0,1),1); } }
    else if(o.t==='p'){ const a=now*(calm?.2:1.6); for(const s of[-1,1]) for(let j=4;j<R*1.2;j++){ const w=j*.09+1,ux=Math.cos(a)*s,uy=Math.sin(a)*.42*s-.55*s,m=Math.hypot(ux,uy)||1; for(let q=-w;q<=w;q++) put(cx+ux/m*j-uy/m*q,cy+uy/m*j+ux/m*q,.85*(1-j/(R*1.2)),16); } glow(cx,cy,7,3,0); disc(cx,cy,7,1,0); }
    else if(o.t==='k'){ const L=SKYL.filter(l=>l.p.some(d=>conAt(d)===o.names[0].toUpperCase())), pj=d=>{ const z=S.dot(d,jf); return z<.2?null:[cx+S.dot(d,jr)/z*k*2.3,cy-S.dot(d,ju)/z*k*2.3]; }; for(const l of L){ let a=null; for(const d of l.p){ const p=pj(d); if(a&&p) line(a[0],a[1],p[0],p[1],.6,3,2); a=p; } } for(const s of SKYV){ const p=pj(s.e); if(p) star5(p[0],p[1],s.m-.8,0); } for(const s of DEEP.SETS.star) if(s.names.length&&s.mag<4){ const p=pj(s.v); if(p) tag(p[0],p[1],s.names[0],0,4-s.mag,null,{dim:1}); } }
    else if(o.t==='m'){ for(let i=0;i<34;i++){ const a=i*2.4,f=(now*.35+i*.137)%1,d=R*(.1+f*1.5),l=R*.5*f; for(let j=0;j<l;j+=.5) for(const w of f>.4?[0,1]:[0]) put(w+cx+Math.cos(a)*(d+j),cy+Math.sin(a)*(d+j),(1-f)*(.3+.7*j/l),i%3?0:1); } ring(cx,cy,R*.07,.8,1,2,2); }
    else if(o.t==='v'||o.t==='n'){ const f=.6+.4*Math.sin(now*1.3); glow(cx,cy,R*.1,3+3*f,2,1.6); disc(cx,cy,R*.1,1,0); for(let j=R*.1;j<R;j++){ const v=1-j/R; put(cx+j,cy,v,2);put(cx-j,cy,v,2);put(cx,cy+j,v,2);put(cx,cy-j,v,2); } }
    else if(o.t==='w'||o.t==='a') { for(let i=0;i<4;i++) ring(cx,cy,R*(.25+.25*i),.7-.15*i,14,3,3); line(cx-R,cy,cx+R,cy,.5,14,3); line(cx,cy-R,cx,cy+R,.5,14,3); }
    else { const keep=o.sa; o.sa=o.pa?(90+o.pa)*D2R*-1:.5; symbol(o,cx,cy,R,1); o.sa=keep; } }
  tag(cx,cy+vh/2-(phone()?16:20),o.photo?'NORTH IS UP'+(o.a?', '+(span/D2R>=1?(span/D2R).toFixed(1)+'\u00b0':(span/D2R*60).toFixed(0)+'\u2032')+' WIDE':''):'DRAWING, NOT A PHOTO',5,6,null,{mid:1});
}
const BY0=o=>{ let s=Math.floor(o.ra*1000)+7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647; return Array.from({length:120},()=>[rnd()*2-1,rnd()*2-1,2.4+rnd()*3.4]); };
const noise=(x,y,z)=>{ const h=(a,b,c)=>{ let n=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1442695041)|0; n=Math.imul(n^(n>>>13),1274126177); return((n^(n>>>16))>>>0)/4294967296; }, X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=x-X,g=y-Y,q=z-Z,m=(a,b,t)=>a+(b-a)*t*t*(3-2*t); return m(m(m(h(X,Y,Z),h(X+1,Y,Z),f),m(h(X,Y+1,Z),h(X+1,Y+1,Z),f),g),m(m(h(X,Y,Z+1),h(X+1,Y,Z+1),f),m(h(X,Y+1,Z+1),h(X+1,Y+1,Z+1),f),g),q); };
function boil(cx,cy,R,c,now){ for(let y=-R|0;y<=R;y++)for(let x=-R|0;x<=R;x++){ const q=(x*x+y*y)/(R*R); if(q>1) continue; const z=Math.sqrt(1-q),u=9/Math.max(1,1); const n=noise(x/R*u+20+now*.05,y/R*u+20,z*u+now*.12)*.6+noise(x/R*21+50,y/R*21+50+now*.1,z*21)*.4; const X=(cx+x)|0,Y=(cy+y)|0; if(X>=0&&Y>=0&&X<W&&Y<H) paint(X,Y,c===19?SKIN.sun:skin(c),clamp(.3+.5*z+(n-.5)*.8,0,1)); } }

// ---- the 3D sky: look around, search, and be pointed to anything -------------------------------
const DEEP=window.DEEP;
let more=false, aim=false, dirNow=null, skySet='best', eye=false, slew=null;
const look=Object.assign({az:180,alt:35,fov:75},store.get('look',{}));
const CAL=window.CALIBRATE, north=CAL.Filter(), watch=CAL.Watcher(); watch.lens=store.get('lens',1);
// g: the camera's forward and up in the gyro's own frame. f r u: the same in the real world, once north is known.
const sens={live:false,base:null,raw:{},g:null,f:null,r:null,u:null,yaw:null,rough:false,spin:0,acc:null,ask:'',msg:'',tilt:0,locked:false,cal:null,calId:null,force:false,spot:null,magT:0,frameT:0};
let ar=false; // the live camera behind the sky
const SL=Object.assign({lines:1,names:1,milky:1,deep:1,planets:1,sats:0,grid:0,exo:0,odd:0,day:1,murk:0},store.get('sl',{})), MURK=[99,5.6,4.4,3.3]; // murk: how much light pollution to pretend there is
const SCOPES=[['NAKED EYE',0],['BINOCULARS 10\u00d750',6.5],['FINDER 8\u00d750',6],['MY TELESCOPE',-1]]; let scope=store.get('scope',0);
const tel=Object.assign({fl:1200,ep:25,af:52,flip:'normal'},store.get('tel',{}));
const tfov=()=>{ const s=SCOPES[scope][1]; return s<0?tel.af/(tel.fl/tel.ep):s; };
const wrap180=a=>S.mod(a+180,360)-180;
const decl=(la,lo)=>{ const y=clamp((la+85)/5,0,33.999),x=S.mod(lo+180,360)/10,i=Math.floor(y),j=Math.floor(x),D=C.DECL,g=(a,b)=>D[a*36+b%36],m=(a,b,t)=>a+wrap180(b-a)*t; return m(m(g(i,j),g(i,j+1),x-j),m(g(i+1,j),g(i+1,j+1),x-j),y-i); };
// The sky drifts about a degree every 72 years: J2000 catalogue places to today's
let pmT=0,PM=null;
function precess(t){ if(PM&&Math.abs(t-pmT)<30) return PM; const T=(t-2451545)/36525,s=D2R/3600,z=2306.2181*T*s,q=2004.3109*T*s,cz=Math.cos(z),sz=Math.sin(z),cq=Math.cos(q),sq=Math.sin(q); pmT=t; return PM=[[cz*cq*cz-sz*sz,-cz*cq*sz-sz*cz,-cz*sq],[sz*cq*cz+cz*sz,-sz*cq*sz+cz*cz,-sz*sq],[sq*cz,-sq*sz,cq]]; }
const toDate=(v,t)=>{ const m=precess(t); return [S.dot(m[0],v),S.dot(m[1],v),S.dot(m[2],v)]; };
const toJ=(v,t)=>{ const m=precess(t); return [0,1,2].map(i=>m[0][i]*v[0]+m[1][i]*v[1]+m[2][i]*v[2]); };
function whereIs(o,t){ // [altitude, azimuth] of anything, from where you are
  const top=v=>{ const rd=S.radec(v); return S.altaz(rd[0],rd[1],here.lat,here.lon,t); };
  if(o.kind==='deep') return top(toDate(o.v,t)); if(o.kind==='sat'){ const l=S.satLook(o,here.lat,here.lon,t,S.sunEq(t)); return [l.alt,l.az]; } if(o.ly) return top(toDate(S.toEq(o.p),t));
  if(o.kind==='site'){ if(o.world==='earth') return top(S.sub(S.observer(o.lat,o.lon,t),S.observer(here.lat,here.lon,t))); o=O[o.world]; }
  if(o.id==='earth') return [-90,0]; if(o.id==='moon') return top(S.sub(toDate(S.toEq(o.rel(t)),t),S.observer(here.lat,here.lon,t))); return top(toDate(S.toEq(S.sub(o.pos(t),O.earth.pos(t))),t));
}
const enu=(alt,az)=>[Math.cos(alt*D2R)*Math.sin(az*D2R),Math.cos(alt*D2R)*Math.cos(az*D2R),Math.sin(alt*D2R)];
const sep=(a,b)=>Math.acos(clamp(S.dot(a,b),-1,1))/D2R;
const P16=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
let riseKey='', riseTxt='';
function rises(o){ const t=jd(), k=[o.id,here.lat,here.lon,Math.floor(t*96)].join(); if(k===riseKey) return riseTxt; riseKey=k; if(o.id==='earth'||o.kind==='site'&&o.world==='earth') return riseTxt='It is through the ground, so point at the floor.';
  const st=o.kind==='sat'?1/1440:5/1440, n=o.kind==='sat'?2880:290; for(let i=1;i<n;i++) if(whereIs(o,t+i*st)[0]>0){ const m=Math.round(i*st*1440); return riseTxt='Rises in '+(m<60?m+' min':Math.floor(m/60)+' h '+m%60+' min')+'.'; } return riseTxt='It never rises from '+spot()+'.'; }
const sunAlt=t=>whereIs(O.sun,t)[0];
let nightKey='',nightV=null;
function night(){ const t=jd(), k=[here.lat,here.lon,Math.floor(t*24)].join(); if(k===nightKey) return nightV; nightKey=k; const d=[]; for(const lim of[-14,-8,-1]){ d.length=0; for(let i=0;i<144;i++) if(sunAlt(t+i/144)<lim) d.push(t+i/144); if(d.length>2) break; } return nightV=d.slice(); }
function best(o){ const N=night(); if(!N.length) return null; let b=-99,bt=0; for(let i=0;i<N.length;i+=2){ const a=whereIs(o,N[i])[0]; if(a>b){ b=a; bt=N[i]; } } return {alt:b,t:bt}; }
const clock=t=>S.jdDate(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
// Catalogues list the opacity of a dark cloud (1 to 6) where others have a magnitude, and for many glowing clouds the magnitude of the star
// that lights them. Neither says what an eye can see, so clouds are judged by which ones observers really do see.
const EYE=new Set(['M 45','M 42','C 92','M 31','PGC 17223','NGC 292']), listed=o=>/^(M|C) /.test(o.key);
function need(o){ if(o.t==='D') return o.a>100?'VERY DARK SKY':'CAMERA ONLY'; if('NRBPSG'.includes(o.t)&&o.kind==='deep'&&!EYE.has(o.key)&&!(o.mag>5.2)){ if('NRB'.includes(o.t)&&!listed(o)) return 'CAMERA ONLY'; if(o.mag!==null&&o.mag!==undefined) return 'BINOCULARS'; } if(o.mag===null||o.mag===undefined) return ''; const m=o.mag+('GUPDRS'.includes(o.t)?1.6:'NBOC'.includes(o.t)?.8:0)+(o.t!=='C'&&o.t!=='X'&&o.a>100&&o.mag>3.6?1.6:0); return m<5.2?'NAKED EYE':m<8.8?'BINOCULARS':m<11.8?'SMALL TELESCOPE':m<14?'LARGE TELESCOPE':'CAMERA ONLY'; }

const mixv=(p,q,k)=>p?S.nrm([0,1,2].map(i=>p[i]+(q[i]-p[i])*k)):q, bearing=v=>Math.atan2(v[0],v[1])/D2R;
const spun=(v,yaw)=>{ const c=Math.cos(yaw*D2R),q=Math.sin(yaw*D2R); return [v[0]*c+v[1]*q,-v[0]*q+v[1]*c,v[2]]; }; // turn a direction clockwise about the vertical
function onTilt(e){ // two kinds of reading: 'abs' knows north from the magnet, 'rel' is gyro only and is steadier near metal
  if((e.alpha===null||e.alpha===undefined)&&(e.beta===null||e.beta===undefined)) return;
  const now=performance.now(), hc=e.webkitCompassHeading, ios=typeof hc==='number', kind=!ios&&(e.type==='deviceorientationabsolute'||e.absolute===true)?'abs':'rel', A=CAL.axes(e.alpha||0,e.beta||0,e.gamma||0), was=sens.raw[kind]; sens.raw[kind]={A,t:now};
  const base=sens.raw.rel&&now-sens.raw.rel.t<800?'rel':'abs', dec=decl(here.lat,here.lon);
  if(base!==sens.base){ sens.base=base; sens.g=null; sens.yaw=null; north.lost(); if(base==='abs') north.seed(dec,12); } // a phone with no gyro: the magnet is all there is
  if(kind===base&&was){ const gap=now-was.t, jump=Math.abs(CAL.turnBetween(A,was.A)[0]); if(gap>3000||jump>30&&gap<200&&Math.abs(A[2][2]-was.A[2][2])<.05){ sens.g=null; if(base==='rel') north.lost(); } // the phone started its gyro again
    else if(gap>4){ const dot=Math.acos(clamp(S.dot(A[2],was.A[2]),-1,1))/D2R+jump*.5; sens.spin+=(dot/gap*1000-sens.spin)*.15; } }
  // what the magnet says, compared with the gyro, about ten times a second and not while the phone is being swung about
  if(base==='rel'&&now-sens.magT>95&&sens.spin<110){ const G=sens.raw.rel.A, [X,Y,Z]=G; let off=null, rough=7;
    if(kind==='abs'){ const [d,m]=CAL.turnBetween(A,G); if(m>1.7){ off=d+dec; sens.rough=false; } }
    else if(ios&&hc>=0&&!((sens.acc=e.webkitCompassAccuracy)<0)){ rough=clamp((sens.acc||10)*.5,6,25); const v=Z[2]>.6?Y:[Y[0]-Z[0],Y[1]-Z[1]], d=CAL.wrap(hc+dec-bearing(v));
      if(Z[2]>.15){ off=d; sens.rough=false; } // an iPhone's heading can only be trusted while the screen faces up a little; past upright it may turn half way round, so take whichever fits
      else if(Math.abs(X[2])<.3){ const w=CAL.wrap(hc+dec-bearing(Z.map(q=>-q))); if(!north.ready){ north.seed(w,45); sens.rough=true; } else if(north.sigma<35&&!sens.rough){ off=Math.abs(CAL.wrap(w-north.offset))<90?w:w+180; rough+=5; } } }
    if(off!==null){ sens.magT=now; const y=north.ready?north.offset:off, W3=G.map(v=>spun(v,y)); north.magnet(off,W3.map(v=>v[0]),rough,now/1000,bearing(W3[2][2]>.75?W3[1]:W3[2].map(v=>-v))); } }
  if(kind!==base) return; north.tick(now/1000);
  const sc=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*D2R,cs=Math.cos(sc),ss=Math.sin(sc), f=A[2].map(v=>-v), u=[0,1,2].map(i=>A[0][i]*ss+A[1][i]*cs);
  sens.now={f,u,r:S.nrm(S.cross(f,u))}; const k=sens.g?clamp(.07+Math.acos(clamp(S.dot(sens.g.f,f),-1,1))/D2R*.11,.07,.8):1; sens.g=sens.g?{f:mixv(sens.g.f,f,k),u:mixv(sens.g.u,u,k)}:{f,u}; // steady when still, quick when moving
  steer(); if(!sens.live){ sens.live=true; sens.ask=''; sens.msg=''; aimUI(); }
}
function steer(){ // the gyro's directions become real ones; a correction to north glides in instead of jumping
  if(!sens.g||!north.ready){ sens.f=null; return; } sens.yaw=sens.yaw===null||calm?north.offset:CAL.wrap(sens.yaw+CAL.wrap(north.offset-sens.yaw)*.09); let f=spun(sens.g.f,sens.yaw),u=spun(sens.g.u,sens.yaw);
  if(sens.tilt){ const h=S.nrm([-f[1],f[0],0]), c=Math.cos(sens.tilt*D2R),q=Math.sin(sens.tilt*D2R), rot=v=>{ const k=S.cross(h,v),d=S.dot(h,v)*(1-c); return [0,1,2].map(i=>v[i]*c-k[i]*q+h[i]*d); }; f=rot(f); u=rot(u); }
  sens.f=f; sens.r=S.nrm(S.cross(f,u)); sens.u=S.cross(sens.r,f); }
const pointed=()=>!!(sens.live&&sens.f&&north.ready);
const sure=()=>north.sigma; // one standard deviation, in degrees

// ---- locking on: the sky itself is the best compass there is ------------------------------------
let camStream=null, eyeC=null, eyeG=null;
const LENS=66; // degrees across the long side of a typical phone's video; the watcher learns the real figure
const air=a=>a<-1?a:a+1.02/Math.tan((a+10.3/(a+5.11))*D2R)/60; // the atmosphere lifts things near the horizon
function calBodies(){ const t=jd(), out=[], a=id=>whereIs(subject(id),t)[0], sn=a('sun'); if(sn>3) out.push('sun'); if(a('moon')>6&&moonNow(t).lit>.12) out.push('moon');
  if(sn<-5){ const c=['venus','jupiter','saturn','mars'].filter(i=>a(i)>12); if(DEEP.st.ready) for(const o of DEEP.SETS.star.slice(0,40)) if(o.mag<1.4&&a(o.id)>18&&a(o.id)<78) c.push(o.id); out.push(...c.slice(0,3)); } return out; }
const lamp=()=>{ const t=jd(), sn=whereIs(O.sun,t)[0]; return sn>3?'sun':whereIs(O.moon,t)[0]>6&&moonNow(t).lit>.12?'moon':null; }; // what the camera could find by itself just now
async function camOn(){ if(camStream) return true; if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return false;
  try{ camStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false}); const v=$('cam'); v.srcObject=camStream; v.hidden=false; await v.play().catch(()=>{}); document.body.classList.add('camon'); return true; }catch(_){ camStream=null; return false; } }
function camOff(){ auto.id=null; document.body.classList.remove('peek'); if(camStream){ camStream.getTracks().forEach(t=>t.stop()); camStream=null; } ar=false; watch.clear(); sens.spot=null; $('spot').hidden=true; $('cam').srcObject=null; $('cam').hidden=true; document.body.classList.remove('camon','ar'); }
async function calStart(id){ if(auto.id) camOff(); sens.calId=id; sens.force=false; sens.msg=''; sens.cal='aim'; watch.clear(); ar=false; document.body.classList.remove('ar'); aimUI(); const ok=await camOn(); if(sens.cal!=='aim') return camOff(); if(!ok&&id==='sun') sens.cal='shadow'; aimUI(); }
async function arToggle(){ if(auto.id) camOff(); if(ar){ camOff(); return aimUI(); } if(!await camOn()){ sens.msg='The camera is not available. Allow it for this site in your browser\u2019s settings.'; return aimUI(); } ar=true; look.fov0=look.fov; document.body.classList.add('ar'); aimUI(); }
function lensPx(){ const v=$('cam'),w=v.videoWidth,h=v.videoHeight; if(!w) return null; const fit=Math.max(CW/w,CH/h); return {fit,focal:Math.max(w,h)/2/Math.tan(LENS/2*D2R)/watch.lens*fit}; } // screen pixels per radian at the middle of the picture
function watchSky(now){ // look for the Sun or Moon in the camera picture, a few times a second
  if(!camStream||!(ar||sens.cal==='aim'||auto.id)||!sens.now||now-sens.frameT<115) return; sens.frameT=now; const v=$('cam'); if(v.readyState<2||!v.videoWidth) return;
  const t=jd(), id=sens.cal==='aim'?sens.calId:auto.id||lamp(); if(!id) return; const k=160/Math.max(v.videoWidth,v.videoHeight), w=Math.round(v.videoWidth*k), h=Math.round(v.videoHeight*k);
  if(!eyeC){ eyeC=document.createElement('canvas'); eyeG=eyeC.getContext('2d',{willReadFrequently:true}); } if(eyeC.width!==w||eyeC.height!==h){ eyeC.width=w; eyeC.height=h; } eyeG.drawImage(v,0,0,w,h);
  const d=eyeG.getImageData(0,0,w,h).data, px=new Uint8Array(w*h); for(let i=0;i<px.length;i++) px[i]=(d[i*4]*77+d[i*4+1]*150+d[i*4+2]*29)>>8;
  const b=CAL.findLight(px,w,h,LENS*watch.lens,id==='sun'?'sun':'moon'), pos=whereIs(subject(id),t); if(!b||sens.spin>16){ if(!b&&sens.spot&&now-sens.spot.t>600){ sens.spot=null; watch.clear(); } if(b) sens.spot={x:b.x/k,y:b.y/k,part:0,t:now,fast:true}; return showSpot(); }
  const r=watch.see({f:sens.now.f,r:sens.now.r,u:sens.now.u,x:b.x,y:b.y,focal:80/Math.tan(LENS/2*D2R),az:pos[1],alt:air(pos[0])-0,expect:north.ready?north.offset:0,sigma:north.ready?Math.max(sure(),4):180,strict:!!auto.id},now/1000);
  sens.spot={x:b.x/k,y:b.y/k,part:r.ok?r.part:0,t:now,why:r.ok?'':r.why}; showSpot(); if(!r.done) return;
  if(auto.id&&Math.abs(CAL.wrap(r.offset-north.offset))>Math.max(6,2.5*sure())) return autoEnd(false); // nobody is watching this one, so it has to be believable
  const off=north.fix(r.offset,r.sigma,now/1000); sens.tilt=clamp(r.tilt,-4,4); sens.rough=false; store.set('lens',watch.lens); watch.clear(); if(auto.id) return autoEnd(true,off); if(sens.cal==='aim'){ try{ navigator.vibrate&&navigator.vibrate([30,50,30,50,140]); }catch(_){} const keep=ar; sel=id; store.set('aimsel',sel); calDone(off); show(); if(keep) arToggle(); } }
function showSpot(){ const e=$('spot'), q=sens.spot, l=q&&lensPx(); e.hidden=!l||!!auto.id||!!ar&&!(q.part>.2); if(!l) return; e.style.transform=`translate(${CW/2+q.x*l.fit}px,${CH/2-q.y*l.fit}px)`; e.style.setProperty('--p',Math.round(q.part*100)); e.classList.toggle('no',!!q.why);
  if(sens.cal==='aim'){ const m=q.fast?'Hold still\u2026':q.why==='height'?'That light is at the wrong height. Try the real one.':q.why?'That light is in the wrong place. Try the real one.':q.part?'Got it. Hold still\u2026':''; if(m&&$('a-help').textContent!==m) $('a-help').textContent=m; } }
function calDone(off){ const d=off===null?0:Math.abs(Math.round(off)); calEnd('Locked on. '+(d>2?'The compass was '+d+'\u00b0 off, and now it is not.':'It was already spot on.')+' It keeps itself true from here.'); }
function calEnd(msg){ camOff(); sens.cal=null; sens.force=false; sens.msg=msg||''; aimUI(); if(msg) setTimeout(()=>{ if(sens.msg===msg){ sens.msg=''; aimUI(); } },8000); }
function calSet(){ const q=sens.now&&sens.raw[sens.base]; if(!q||performance.now()-q.t>900){ sens.msg='No reading from the phone. Move it a little and try again.'; return aimUI(); } const t=jd(), f=sens.now.f, up=f[2]<-.9, now=performance.now()/1000;
  if(sens.cal==='aim'){ const w=whereIs(subject(sens.calId),t), got=Math.asin(clamp(f[2],-1,1))/D2R; if(Math.abs(got-w[0])>12&&!sens.force){ sens.force=true; sens.msg='That does not look like it: the phone is aimed '+got.toFixed(0)+'\u00b0 up, but '+(sens.calId==='sun'?'the Sun':title(subject(sens.calId)))+' is '+w[0].toFixed(0)+'\u00b0 up. Centre it and press SET again.'; return aimUI(); } sens.tilt=clamp(air(w[0])-got,-20,20); const off=north.fix(CAL.wrap(w[1]-bearing(f)),1.2,now); sel=sens.calId; store.set('aimsel',sel); sens.rough=false; calDone(off); return show(); }
  if(!up){ sens.msg='Lay the phone flatter, screen up, then press SET.'; return aimUI(); } sens.tilt=0; sens.rough=false; const top=q.A[1], off=north.fix(CAL.wrap((sens.cal==='shadow'?whereIs(O.sun,t)[1]+180:0)-bearing(top)),sens.cal==='shadow'?2:4,now); if(sens.cal==='shadow'){ sel='sun'; store.set('aimsel',sel); } calDone(off); show(); }
function calUI(B2){ const c=sens.cal, id=sens.calId, nm=id==='sun'?'the Sun':id==='moon'?'the Moon':id?title(subject(id)):'';
  if(c==='menu'){ const L=calBodies(); if(!knowPlace()) B2('cal-place','FIRST: SET MY PLACE','go'); for(const i of L) B2('cal-go',i==='sun'?'THE SUN':esc(title(subject(i))),'go','data-id="'+esc(i)+'"'); if(L.includes('sun')) B2('cal-shadow','A SHADOW'); B2('cal-drag','DRAG IT INTO PLACE'); B2('cal-north','I KNOW WHERE NORTH IS'); B2('cal-x','CANCEL'); return L.length?'Line it up by hand. Which of these can you see, by eye or in your telescope?':'No Sun, Moon or bright star is well placed, so use one of these.'; }
  if(c==='aim'){ const auto=id==='sun'||id==='moon'; B2('cal-set',sens.force?'SET ANYWAY':auto&&camStream?'SET BY HAND':'SET',auto&&camStream?'':'go'); if(id==='sun') B2('cal-shadow','USE A SHADOW'); B2('cal-x','CANCEL'); return camStream?auto?'Bring '+nm+' into the picture. It locks on by itself.'+(id==='sun'?' Look only at the screen, never at the Sun.':''):'Put '+nm+' in the middle of the cross, then press SET.':'Aim the back of the phone straight at '+nm+', like taking its photo, or centre it in your eyepiece. Then press SET.'; }
  if(c==='shadow'){ B2('cal-set','SET','go'); B2('cal-x','CANCEL'); return 'Keep your back to the Sun. Lay the phone flat and stand a pen upright on the gold dot. Turn the phone until the shadow lies along the gold line, then press SET.'; }
  if(c==='north'){ B2('cal-set','SET','go'); B2('cal-x','CANCEL'); return 'Lay the phone flat with its top edge pointing true north, for example along a north-south street on a map. Then press SET.'; }
  if(c==='drag'){ B2('cal-done','DONE','go'); B2('cal-x','CANCEL'); return 'Point the phone at something you recognise, such as the Moon or a star pattern. Drag the picture sideways until it matches, then press DONE.'; } return ''; }
function drawCalCard(){ const cx=W/2,y1=$('a-bot').offsetTop/PX-12,y0=20,sh=sens.cal==='shadow',c=sh?1:2; if(sh){ const by=y1-10; disc(cx,by,4,1,1); ring(cx,by,8,1,1); for(let y=y0;y<by-8;y++) for(const k of[-1,0,1]) put(cx+k,y,1,1); arrow(cx,y0+4,0,-1,16,1); tag(cx,by-(by-y0)/2,'SHADOW GOES THIS WAY',1,12,null,{r:6}); tag(cx,by,'PEN HERE',1,11,null,{r:20}); } else { arrow(cx,(y0+y1)/2,0,-1,Math.min(50,(y1-y0)*.4),c); tag(cx,y0+8,'NORTH',2,12,null,{mid:1}); } }
async function startSensors(quiet,ask=!quiet){ // quiet: just listen. Android sends readings without being asked; an iPhone stays silent until a button is tapped
  const D=window.DeviceOrientationEvent, M=window.DeviceMotionEvent; sens.msg=''; store.set('aimsel',sel); if(!T.live&&!quiet){ T.live=true; T.k=0; }
  if(!D){ sens.ask='none'; return aimUI(); }
  if(ask) try{ const asks=[D,M].filter(x=>x&&typeof x.requestPermission==='function').map(x=>x.requestPermission()); if(asks.length){ const r=await Promise.allSettled(asks); if(!r.some(x=>x.value==='granted')){ sens.ask=r.some(x=>x.value==='denied')?'denied':'none'; return aimUI(); } } }catch(_){ sens.ask='none'; return aimUI(); }
  if(auto.on&&!auto.recalled){ auto.recalled=true; const m=store.get('iron',null); if(m&&m.s) north.recall(m.s,(Date.now()-m.at)/864e5); }
  addEventListener('deviceorientationabsolute',onTilt); addEventListener('deviceorientation',onTilt); sens.ask='wait'; aimUI(); setTimeout(()=>{ if(!sens.live){ stopSensors(); sens.ask=quiet&&typeof D.requestPermission==='function'?'tap':'none'; aimUI(); } else store.set('moved',1); },quiet?1400:2500);
}
function stopSensors(){ removeEventListener('deviceorientationabsolute',onTilt); removeEventListener('deviceorientation',onTilt); if(sens.f){ look.alt=Math.max(20,Math.asin(clamp(sens.f[2],-1,1))/D2R); look.az=S.mod(Math.atan2(sens.f[0],sens.f[1])/D2R,360); } camOff(); sens.live=false; sens.f=sens.u=sens.g=null; sens.yaw=null; sens.base=null; sens.rough=false; sens.tilt=0; sens.raw={}; sens.cal=null; north.lost(); }
// ---- calibrating without being asked ------------------------------------------------------------
// 1. What was learned about this phone last time is put back the moment the compass starts.
// 2. If that is not enough, a ring asks for one slow turn. It fills up and goes away by itself.
// 3. When the Sun or the Moon happens to be in front of the phone, the camera opens unseen for a few seconds, lines up on it and closes.
//    That needs a yes, once. No picture is kept, shown to anyone or sent anywhere.
const auto={on:store.get('auto',1),cam:store.get('autocam',null),id:null,t0:0,out:0,next:0,fails:0,saved:0,sweep:0,s0:9,done:0,ask:null,askT:0,recalled:false,seen:0};
const did=k=>{ const d=store.get('did',{}); if(!d[k]){ d[k]=Date.now(); store.set('did',d); } };
function autoStep(now){
  if(!auto.on||!aim||page||zoom||sens.cal||!pointed()||sens.rough){ if(auto.id) camOff(); return sweepUI(now); }
  const s=sure(); if(!auto.seen) auto.seen=now; if(s<3.5) did('aim');
  if(sens.base==='rel'&&s<3.2&&(north.turned>.4||north.fixes)&&now-auto.saved>15000){ auto.saved=now; store.set('iron',{at:Date.now(),s:north.keep()}); }
  if(auto.sweep===0&&now-auto.seen>1500&&s>5&&!north.fixes&&sens.base==='rel'){ auto.sweep=1; auto.s0=Math.max(s,6); aimUI(); }
  if(auto.sweep===1&&(s<3.3||north.fixes)){ auto.sweep=2; auto.done=now; store.set('iron',{at:Date.now(),s:north.keep()}); try{ navigator.vibrate&&navigator.vibrate([30,50,120]); }catch(_){} say4('Tuned. It will remember this phone from now on.',6000); }
  sweepUI(now);
  const id=T.live&&!ar?lamp():null, w=id&&whereIs(O[id],jd()), f=sens.f, falt=Math.asin(clamp(f[2],-1,1))/D2R;
  const due=!north.fixes||s>1.6||now/1000-north.lastFix>900, hit=!!id&&due&&w[0]>(id==='sun'?6:12)&&(id==='sun'||moonNow(jd()).lit>.2)&&Math.abs(w[0]-falt)<26&&Math.abs(wrap180(w[1]-bearing(f)))*Math.cos(w[0]*D2R)<13+Math.min(18,s*2);
  if(auto.id){ if(hit) auto.out=0; else if(!auto.out) auto.out=now; if(auto.out&&now-auto.out>2500||now-auto.t0>16000) autoEnd(false); return; }
  if(document.body.classList.contains('touring')&&auto.cam!==1) return;
  if(auto.ask){ if(hit) auto.askT=now; else if(now-auto.askT>4000){ auto.ask=null; aimUI(); } return; }
  if(!hit||now<auto.next||sens.spin>45||auto.sweep===1) return;
  if(auto.cam===1) autoBegin(id); else if(auto.cam===null){ auto.ask=id; auto.askT=now; aimUI(); }
}
let awake=null; async function wake(){ const want=(sens.live&&aim||document.body.classList.contains('touring'))&&!document.hidden; if(want&&!awake&&navigator.wakeLock){ awake='asking'; try{ awake=await navigator.wakeLock.request('screen'); awake.addEventListener('release',()=>{ awake=null; }); }catch(_){ awake=null; } } else if(!want&&awake&&awake.release){ const w=awake; awake=null; w.release().catch(()=>{}); } } setInterval(wake,3000);
const say4=(m,ms)=>{ sens.msg=m; aimUI(); setTimeout(()=>{ if(sens.msg===m){ sens.msg=''; aimUI(); } },ms); };
async function autoBegin(id){ auto.id=id; auto.t0=performance.now(); auto.out=0; document.body.classList.add('peek'); watch.clear(); aimUI(); const ok=await camOn(); if(!auto.id){ if(ok&&!ar&&sens.cal!=='aim') camOff(); return; } if(!ok){ camOff(); auto.cam=0; store.set('autocam',0); say4('The camera is not available, so it will tune itself from the way you turn instead.',7000); } else if(auto.cam!==1){ auto.cam=1; store.set('autocam',1); } aimUI(); }
function autoEnd(ok,off){ const id=auto.id, now=performance.now(); camOff(); if(ok){ auto.fails=0; auto.next=now+60e3; did('sky'); store.set('iron',{at:Date.now(),s:north.keep()}); try{ navigator.vibrate&&navigator.vibrate([30,50,120]); }catch(_){} const d=Math.abs(Math.round(off||0)); say4('Lined itself up on '+(id==='sun'?'the Sun':'the Moon')+(d>1?', a '+d+'\u00b0 correction.':'. It was already right.'),6000); } else { auto.fails++; auto.next=now+Math.min(600e3,20e3*2**auto.fails); aimUI(); } }
function sweepUI(now){ const e=$('tune'), on=auto.sweep===1&&aim&&!zoom&&!page&&!sens.cal&&pointed()||auto.sweep===2&&now-auto.done<1400&&aim&&!page; if(e.hidden===on){ e.hidden=!on; document.body.classList.toggle('tuning',on); aimUI(); } if(!on) return;
  const full=auto.sweep===2, v=[...north.sector].join('')+full; if(e.dataset.v!==v){ e.dataset.v=v; const p=full?1:clamp(Math.max(north.turned/.8,(auto.s0-sure())/(auto.s0-3.3)),0,.99); $('t-ring').innerHTML=Array.from(north.sector,(q,i)=>{ const a=(i*15+1.5-90)*D2R,b=(i*15+13.5-90)*D2R,P=(r,z)=>(r*Math.cos(z)).toFixed(2)+' '+(r*Math.sin(z)).toFixed(2); return `<path class="${q||full?'y':''}" d="M${P(44,a)}A44 44 0 0 1 ${P(44,b)}"/>`; }).join('')+'<path class="n" d="M0 -39l-3 6h6Z"/>'; $('t-pc').textContent=full?'DONE':Math.round(p*100)+'%'; }
  $('t-ring').style.transform=`rotate(${(-bearing(sens.f)).toFixed(1)}deg)`; }
function autoSet(v){ auto.on=v; store.set('auto',v); if(!v){ if(auto.id) camOff(); auto.ask=null; } else if(auto.cam===0){ auto.cam=null; store.set('autocam',null); } auto.next=0; }
function autoForget(){ store.set('iron',null); north.reset(); sens.g=null; sens.yaw=null; auto.sweep=0; auto.seen=0; auto.saved=performance.now(); }
// what the middle of the view is on, so the app can say its name
let midT=0, midId=null;
function middle(){ const now=performance.now(); if(now-midT<350) return midId; midT=now; if(sens.live&&sens.spin>14) return midId; const t=jd(), f=view3().f, fJ=ground2J(t)(f), tol=pointed()?clamp(sure()*1.5,2.5,6.5):clamp(look.fov*.05,1,4), day=sunAlt(t)>-5; let b=null, m=1e9; const look4=(id,d,k)=>{ if(d<tol*(k>2?1.35:1)&&d-k<m){ m=d-k; b=id; } };
  if(f[2]>-.02){ for(const id of ['sun','moon','venus','jupiter','saturn','mars','mercury']) if(!day||id==='sun'||id==='moon'||id==='venus') look4(id,sep(f,enu(...whereIs(O[id],t))),3); if(!day&&DEEP.st.ready){ for(const s of DEEP.SETS.star){ if(s.mag>3.3||!s.names.length) continue; look4(s.id,sep(fJ,s.v),(3.3-s.mag)*.6); } for(const k of EYE){ const o=DEEP.BY['x:'+k]; if(o) look4(o.id,sep(fJ,o.v),1.6); } } } return midId=b; }
const inWords=id=>{ const o=subject(id), n=o.kind==='deep'?o.names[0]||o.key:id==='sun'?'the Sun':id==='moon'?'the Moon':o.name[0]+o.name.slice(1).toLowerCase(); return 'You are pointing at '+n+'. '+(o.kind==='deep'&&o.txt?o.txt.split(/(?<=\.) /)[0]:''); };
let domeOn=false, inAim=false, skyTab='objects';
const SETN=[['best','BEST TONIGHT',1],['messier','MESSIER LIST',15],['nebula','NEBULAE',15],['planetary','PLANETARIES',4],['cluster','STAR CLUSTERS',3],['galaxy','GALAXIES',0],['star','STARS',0],['double','DOUBLE STARS',1],['con','CONSTELLATIONS',3],['solar','SOLAR SYSTEM',8],['comet','COMETS + ASTEROIDS',4],['sat','SATELLITES',8],['meteor','METEOR SHOWERS',1],['hole','BLACK HOLES',2],['exo','STARS WITH PLANETS',14],['pulsar','PULSARS',16],['quasar','QUASARS',2],['nova','EXPLODED STARS',2],['odd','ODDITIES',14]];
const skyPick=()=>{ const k=store.get('aimsel',''), t=jd(), up=i=>whereIs(O[i],t)[0]>12; return k&&k!=='v1'?k:up('moon')?'moon':['jupiter','saturn','mars','venus'].find(up)||'moon'; }; // something real to look at first
function goAim(id){ const keep=id||sel; if(page) closePage(); domeOn=false; inAim=true; if(zoom) unzoom(true); fx=null; if(view!=='sky'){ go('sky'); } if(!aim&&!sens.live&&look.alt<15){ look.alt=32; look.fov=Math.max(look.fov,70); } inAim=false; sel=keep; aim=true; if(!sens.live&&!sens.ask&&hasCompass()&&!intro){ sens.ask='wait'; startSensors(true); } notes(); store.set('aimsel',sel); document.body.classList.add('aiming'); if(placeMode==='auto'&&!located&&!intro) locate(); sheet(false); try{ history.replaceState(null,'','#point'); }catch(_){} tools(); show(); aimUI(); loadDeep(); }
function loadDeep(){ if(DEEP.st.ready) return; DEEP.load(m=>{ sens.msg=m; aimUI(); }).then(()=>{ sens.msg=''; window.PAGES&&page&&window.PAGES.ready(); const k=store.get('aimsel',''); if(k&&DEEP.BY[k]) sel=k; aimUI(); show(); }).catch(()=>{ sens.msg='The big star catalogue did not load. Check the connection and reopen SKY.'; aimUI(); }); }
function stopAim(){ if(!aim) return; aim=false; eye=false; document.body.classList.remove('aiming'); $('aim').hidden=true; try{ history.replaceState(null,'','#'+view); }catch(_){} tools(); show(); notes(); }
const title=o=>o.id==='moon'?'THE MOON':o.name;
function aimUI(){
  if(!aim||zoom){ $('aim').hidden=true; return; } $('aim').hidden=false; const o=subject(sel), b=[], B2=(k,l,c='',x='')=>b.push(`<button data-m="${k}" class="${c}" ${x}>${l}</button>`); let h='';
  $('a-n').textContent=title(o);
  document.body.classList.toggle('caling',!!sens.cal); const tuning=document.body.classList.contains('tuning');
  if(tuning&&!sens.cal){ $('a-n').textContent='TUNING ITSELF'; h=auto.sweep===2?'':'Hold the phone up and turn slowly, all the way round. It is learning its own magnetism, and it will remember.'; if(auto.sweep===1) B2('tune-x','NOT NOW'); }
  else if(auto.ask&&!sens.cal&&!sens.msg){ h=(auto.ask==='sun'?'The Sun':'The Moon')+' is right in front of you. May the camera line it up, now and whenever it helps? It takes seconds, and no picture is kept or sent.'+(auto.ask==='sun'?' Look only at the screen, never at the Sun.':''); B2('auto-y','YES, ALWAYS','solid'); B2('auto-n','NO'); }
  else if(sens.cal){ $('a-n').textContent=sens.cal==='aim'&&['sun','moon'].includes(sens.calId)&&camStream?'FIND '+title(subject(sens.calId)):'LINE IT UP'; h=calUI(B2); }
  else {
    if(!sens.live&&sens.ask==='tap') B2('start','TURN ON THE COMPASS','solid'); if(!sens.live) B2('there','TAKE ME THERE','go');
    if(sens.live){ const L=lamp(), s=sure(); h=!pointed()?'This browser gives no compass heading. Press ALIGN to set one.':sens.rough?' ':north.rejecting?'Something magnetic is close by. Holding the last good direction.':s>6&&!knowPlace()?'Set your town under PLACE so the sky is right for you.':auto.id?'Lining itself up on '+(auto.id==='sun'?'the Sun. Look only at the screen.':'the Moon')+(auto.id==='sun'?'':'\u2026'):s>6?'Look slowly around you and it tunes itself.':T.live&&midId&&midId!==sel?inWords(midId):'';
      if(L&&s>1.6&&!(auto.on&&auto.cam===1)) B2('cal-go',L==='sun'?'LOCK ON THE SUN':'LOCK ON THE MOON','go','data-id="'+L+'"'); B2('ar',ar?'CAMERA OFF':'CAMERA',ar?'on':''); }
    else if(sens.ask==='none'){ if(phone()) h='No compass on this device. Drag to look around instead.'; B2('start','COMPASS'); }
    else if(sens.ask==='denied'){ h='Motion access was turned down. Reload the page and allow it.'; B2('start','COMPASS'); } else if(sens.ask==='wait') h='Waking up the compass\u2026'; else if(sens.ask!=='tap') B2('start','COMPASS');
    if(!T.live) B2('now','BACK TO NOW'); B2('tour','GUIDE ME'); B2('saw','I SAW IT'); B2('more',more?'LESS':'MORE',more?'on':''); if(more||eye){ if(sens.live){ B2('cal','ALIGN BY HAND'); B2('stop','COMPASS OFF'); } B2('scope','RING: '+(scope?esc(SCOPES[scope][0]):'OFF'),scope?'on':''); if(scope) B2('eye',eye?'WIDE VIEW':'EYEPIECE VIEW',eye?'on':'');
    if(T.live&&!sens.live&&sunAlt(jd())>-4) B2('tonight','SHOW TONIGHT');
    B2('dome','DOME CHART'); B2('snap','SAVE PICTURE'); }
    if(!knowPlace()&&!sens.live&&!h&&!sens.msg) h='Pick your town under PLACE so the sky is right for you.';
  }
  const now=sens.msg||h; if($('a-help').textContent!==now) $('a-help').textContent=now; const html=b.join(''); if($('a-btn').dataset.h!==html){ $('a-btn').innerHTML=html; $('a-btn').dataset.h=html; } accUI(); lastHelp=helpKey();
}
let lastHelp=''; const helpKey=()=>[sens.live,pointed(),sens.rough,north.rejecting,sure()>6,sure()>1.6,lamp(),auto.id,auto.ask,pointed()&&middle()].join();
function accUI(){ // how sure it is, and which way it has already looked
  const e=$('acc'), on=aim&&!zoom&&sens.live&&north.ready&&!sens.cal&&!sens.rough; e.hidden=!on; if(!on) return; const s=sure()*2, txt='\u00b1'+(s<1?'1':s.toFixed(0))+'\u00b0'; /* 19 times out of 20 */ if(e.dataset.v!==txt+north.turned){ e.dataset.v=txt+north.turned; const hd=S.mod(bearing(sens.f)/15,24)|0;
    e.innerHTML='<svg viewBox="-12 -12 24 24" aria-hidden="true">'+Array.from(north.sector,(v,i)=>{ const a=(i*15-90)*D2R,b=((i+.72)*15-90)*D2R; return `<path d="M${(9*Math.cos(a)).toFixed(2)} ${(9*Math.sin(a)).toFixed(2)}A9 9 0 0 1 ${(9*Math.cos(b)).toFixed(2)} ${(9*Math.sin(b)).toFixed(2)}" class="${v||north.fixes?'y':''}"/>`; }).join('')+'</svg><b>'+txt+'</b>'; e.className=s<4?'good':s<11?'fair':'poor'; e.title=s<4?'Aim is good':s<11?'Aim is fair and improving':'Still tuning: look around'; } }
let hopKey='',hopV=null;
function hop(o,t){ // a bright star to start from
  if(!DEEP.st.ready||o.kind!=='deep'||'ka'.includes(o.t)||o.mag!==null&&o.mag<2.5) return null; if(hopKey===o.id) return hopV; hopKey=o.id; let b=null,m=22; for(const s of DEEP.SETS.star){ if(s.mag>3.3||!s.names.length||s.id===o.id) continue; const d=sep(s.v,o.v)+s.mag*1.6; if(sep(s.v,o.v)>.3&&d<m){ m=d; b=s; } } return hopV=b?{s:b,d:sep(b.v,o.v)}:null; }
function aimTick(){ if(aim&&!sens.cal&&sens.live&&!zoom){ accUI(); if(helpKey()!==lastHelp) aimUI(); } if(!aim||!dirNow||sens.cal&&sens.cal!=='drag') return; const [alt,az]=dirNow,o=subject(sel),f=view3().f, T1=enu(alt,az), ang=sep(f,T1), falt=Math.asin(clamp(f[2],-1,1))/D2R, flat=pointed()&&falt<-55&&alt>-50, hv=flat?sens.u:f, da=wrap180(az-Math.atan2(hv[0],hv[1])/D2R), dt=alt-falt; let say;
  const near=Math.max(.6,Math.min(4,look.fov*.06)), lock=ang<(sens.locked?near*1.5:near); if(lock&&!sens.locked&&sens.live){ try{ navigator.vibrate&&navigator.vibrate([40,60,120]); }catch(_){} } sens.locked=lock;
  if(lock) did('find'); say=lock?(sens.live?'LOCKED ON':'THERE IT IS'):flat?(Math.abs(da)<4?'Straight ahead. Now raise the phone.':'Turn '+(da<0?'left ':'right ')+Math.abs(da).toFixed(0)+'\u00b0, then raise the phone.'):[Math.abs(da)<1||Math.abs(alt)>80?'':(sens.live?'Turn ':'Look ')+(da<0?'left ':'right ')+Math.abs(da).toFixed(0)+'\u00b0',Math.abs(dt)<1?'':(sens.live?'tilt ':'')+(dt>0?'up ':'down ')+Math.abs(dt).toFixed(0)+'\u00b0'].filter(Boolean).join(', ').replace(/^t/,'T').replace(/^(up|down)/,m=>'Look '+m)+'.';
  const t=jd(), sn=whereIs(O.sun,t), risky=sn[0]>-2&&alt>-5&&sep(T1,enu(...sn))<18;
  let w=alt<0?'Below the horizon. '+rises(o):P16[Math.round(az/22.5)%16]+', '+alt.toFixed(0)+'\u00b0 up.'; if(alt>0&&sn[0]>-4&&!['sun','moon','venus'].includes(o.id)) w+=' Hidden by daylight.'; if(risky) w='Close to the Sun. Never look at the Sun itself.'; if(sens.live&&!T.live) w='The time is not live. Press the time button.';
  const wait=sens.live&&(sens.rough||!pointed()); if(wait){ say='Lay the phone flat, screen up'; w='Hold it there for a second, then raise it.'; sens.locked=false; }
  $('a-d').hidden=wait||lock&&!sens.live; $('a-d').textContent=ang.toFixed(ang<10?1:0)+'\u00b0'; $('a-s').textContent=say; if($('a-w').textContent!==w) $('a-w').textContent=w; $('a-w').classList.toggle('hot',risky); $('aim').classList.toggle('lock',lock&&!wait); }
const look0={az:180,alt:26,fov:88,ground:.55}; // ground: how far down the screen the horizon sits
const look1=()=>look;
function view3(){ if(pointed()) return sens; const look=show0?look0:look1(); if(show0) look0.alt=2*Math.atan((look0.ground-.3)*H*Math.tan(look0.fov*D2R/4)/Math.min(W/2,H*(phone()?.36:.44)))/D2R; const f=enu(look.alt,look.az),r=[Math.cos(look.az*D2R),-Math.sin(look.az*D2R),0]; return {f,r,u:S.cross(r,f)}; }
function drawPhoto(o,P,mix=1){ // map the picture's three corners onto the screen
  const A=DEEP.atlas(o.photo.at); if(!A) return false; const p=o.photo,a=P(p.p[0]),b=P(p.p[1]),d=P(p.p[2]); if(!a||!b||!d) return false;
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1],det=ux*vy-uy*vx; if(Math.abs(det)<9) return false; const X=[a[0],b[0],d[0],b[0]+vx],Y=[a[1],b[1],d[1],b[1]+vy], x0=Math.max(0,Math.floor(Math.min(...X))),x1=Math.min(W-1,Math.ceil(Math.max(...X))),y0=Math.max(0,Math.floor(Math.min(...Y))),y1=Math.min(H-1,Math.ceil(Math.max(...Y)));
  const g=GAS[o.hue||o.t]||GAS.G, step=Math.max(1,Math.round(p.S/Math.sqrt(Math.abs(det)))), whole=o.id===zoom, E=whole?60:14;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){ const qx=x+.5-a[0],qy=y+.5-a[1],u=(qx*vy-qy*vx)/det,v=(ux*qy-uy*qx)/det; if(u<0||v<0||u>=1||v>=1) continue; const fx=u*p.S,fy=(1-v)*p.S,sx=p.x+(fx|0),sy=p.y+(fy|0),e=p.x+p.S-1,h=p.y+p.S-1; let q;
    if(step>1){ const k=step>>1; q=(A.a[sy*A.w+sx]+A.a[sy*A.w+Math.min(e,sx+k)]+A.a[Math.min(h,sy+k)*A.w+sx]+A.a[Math.min(h,sy+k)*A.w+Math.min(e,sx+k)])/4; } else { const r=fx%1,t=fy%1,x2=Math.min(e,sx+1),y2=Math.min(h,sy+1); q=(A.a[sy*A.w+sx]*(1-r)+A.a[sy*A.w+x2]*r)*(1-t)+(A.a[y2*A.w+sx]*(1-r)+A.a[y2*A.w+x2]*r)*t; }
    q=q/255*mix*Math.min(1,u*E,v*E,(1-u)*E,(1-v)*E); if(q<.035) continue; const i=y*W+x; if(q<lum[i]*.6&&!isBg(col[i])) continue; paint(x,y,g,Math.pow(q,.82),1,Math.min(1,q*2.4),q*.8); }
  return true; }
function symbol(o,x,y,px,v){ // px = half the long axis on screen
  if(!'COXU'.includes(o.t)&&px>9){ const sb=o.mag===null?20:o.mag+5*Math.log10(Math.max(1,o.a)); v*=clamp((20.5-sb)/6.5,.13,1); if(px>H*.4) v*=.6; if(v<.45&&o.id!==zoom){ ring(x,y,Math.min(px,W),1/3,o.col|128,2,3); return; } }
  const t=o.t,c=o.col|128; if(px<2.2){ put(x,y,v,c); if(v>.6){ put(x+1,y,v*.6,c);put(x-1,y,v*.6,c);put(x,y+1,v*.6,c);put(x,y-1,v*.6,c); } return; } px=Math.min(px,W);
  const seed=o.ra*77+o.de*31, rnd=i=>{ const s=Math.sin(seed+i*12.9898)*43758.5453; return s-Math.floor(s); };
  if(t==='C'||t==='X'||t==='O'||t==='B'||t==='U'){ const n=clamp(Math.round((t==='O'?46:t==='U'?16:20)*Math.min(4,px/10)),9,260); for(let i=0;i<n;i++){ const a=rnd(i)*TAU,r=px*Math.pow(rnd(i+500),t==='O'?1.9:t==='U'?1:.75),q=rnd(i+900); put(x+r*Math.cos(a),y+r*Math.sin(a),.45+.55*q,t==='U'?128:c); if(q>.86&&px>14&&t!=='O'){ put(x+r*Math.cos(a)+1,y+r*Math.sin(a),.6,c);put(x+r*Math.cos(a),y+r*Math.sin(a)+1,.6,c); } } if(t==='O') glow(x,y,px*.16,3.4,c,1.6); if(t!=='B') return; }
  if(t==='D'){ ring(x,y,px,.45,c,2,3); return; }
  const R=Math.ceil(px), k=o.b&&o.a?Math.max(.18,o.b/o.a):1, pa=o.sa||0,ca=Math.cos(pa),sa=Math.sin(pa); for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){ const p=(i*ca+j*sa)/px,q=(-i*sa+j*ca)/(px*k),d=Math.sqrt(p*p+q*q); if(d>1) continue; let m;
    if(t==='G'||t==='Q'){ m=Math.pow(1-d,1.5)*.95; if(px>16&&k>.35){ const an=Math.atan2(q,p); m*=.72+.45*Math.cos(2*an-Math.log(d+.05)*4.2+seed); } } else if(t==='P') m=Math.exp(-Math.pow((d-.66)/.2,2))*.95+.16; else if(t==='S') m=Math.exp(-Math.pow((d-.82)/.13,2))*.8*(.4+noise(i*.22+seed,j*.22,3)); else m=(1-d)*(.25+1.1*noise(i*5/px+seed,j*5/px+9,2)); 
    { const X=(x+i)|0,Y=(y+j)|0; if(X>=0&&Y>=0&&X<W&&Y<H&&(m*v>lum[Y*W+X]||isBg(col[Y*W+X])&&m*v>.3)){ lum[Y*W+X]=m*v; col[Y*W+X]=c; } } }
}
// from east, north, up where you stand to the catalogue's J2000 frame
function ground2J(t){ const L=(S.gmst(t)+here.lon)*D2R, la=here.lat*D2R, E=[-Math.sin(L),Math.cos(L),0],N=[-Math.sin(la)*Math.cos(L),-Math.sin(la)*Math.sin(L),Math.cos(la)],Z=[Math.cos(la)*Math.cos(L),Math.cos(la)*Math.sin(L),Math.sin(la)]; return v=>toJ([0,1,2].map(i=>v[0]*E[i]+v[1]*N[i]+v[2]*Z[i]),t); }
let show0=false; // the quiet version behind the TONIGHT page
function corona(x,y,R,t){ const n=Math.ceil(R*4.2); for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){ const d=Math.hypot(i,j)/R; if(d<.96||d>4.2) continue; const a=Math.atan2(j,i), ray=.62+.38*noise(a*2.6+9,1.5,7)+.3*Math.pow(Math.abs(Math.cos(a+.35)),3), v=Math.pow(1.04/d,2.5)*ray; const w=v*clamp((4.2-d)/2.4,0,1); if(w>.03) put(x+i,y+j,Math.min(1,w),128); } }
function bite(m,R,s0,Rs,all){ const n=Math.ceil(R); for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){ const x=(m[0]+i)|0,y=(m[1]+j)|0; if(i*i+j*j>R*R||x<0||y<0||x>=W||y>=H||!all&&Math.hypot(x-s0[0],y-s0[1])>Rs+1) continue; const k=y*W+x; rich[k]=pack(9,10,15); lum[k]=.01; col[k]=RICH; } } // the Moon in front of the Sun
function drawFinder(){
  const t=jd(), o=show0?O.sun:subject(sel); dirNow=whereIs(o,t); const [alt,az]=dirNow;
  if(slew){ const k=clamp((performance.now()-slew.t0)/slew.ms,0,1),e=k*k*(3-2*k); look.az=S.mod(slew.az+wrap180(az-slew.az)*e,360); look.alt=slew.alt+(alt-slew.alt)*e; look.fov=slew.fov*Math.pow(slew.to/slew.fov,e)*(1+Math.sin(k*Math.PI)*slew.lift); if(k>=1){ slew=null; store.set('look',look); } }
  if(sens.live){ steer(); autoStep(performance.now()); watchSky(performance.now()); } const cam=view3(), {f}=cam, live=cam===sens, glassy=ar&&live?lensPx():null, falt=Math.asin(clamp(f[2],-1,1))/D2R; if(live&&falt<-55&&alt>-50&&!show0) return drawDial(o,alt,az);
  const ring0=scope&&!show0?tfov():0, ev=eye&&ring0; const flipX=ev&&tel.flip==='mirror'&&scope===3?-1:ev&&tel.flip==='down'&&scope===3?-1:1, flipY=ev&&tel.flip==='down'&&scope===3?-1:1, r=cam.r.map(v=>v*flipX),u=cam.u.map(v=>v*flipY);
  const cx=W/2, cy=show0?H*.3:glassy?H/2:H*(document.body.classList.contains('touring')?(phone()?.29:.46):phone()?.55:.53), half=Math.min(W/2,H*(phone()?.36:.44)), fov=ev?ring0*1.12:glassy?4*Math.atan(half*PX/(2*glassy.focal))/D2R:show0?look0.fov:look.fov, k2=half/Math.tan(fov*D2R/4), ppd=k2*D2R/2, lim=Math.cos(Math.min(172,2*Math.atan((Math.hypot(W,H)/2+Math.abs(cy-H/2))/k2)/D2R+1.5)*D2R);
  // screen basis in catalogue (J2000) coordinates
  const J=ground2J(t), jf=J(f),jr=J(r),ju=J(u),jz=J([0,0,1]);
  const pr=(d,F,R,U)=>{ const z=S.dot(d,F); if(z<lim) return null; const k=k2/(1+z); return [cx+S.dot(d,R)*k,cy-S.dot(d,U)*k,z]; }, PJ=d=>pr(d,jf,jr,ju), PE=d=>pr(d,f,r,u), at=(A,Zz)=>PE(enu(A,Zz)), inb=p=>p&&p[0]>-30&&p[1]>-30&&p[0]<W+30&&p[1]<H+30;
  // the ground and the Milky Way as flat dark tones, so nothing sits in front of the stars
  const sa=sunAlt(t), mw=DEEP.st.mw, mk=SL.milky&&mw&&fov>14, glass=falt<0&&alt<0; // looking down at something that has set: see through the ground
  const sw=whereIs(O.sun,t), mn=whereIs(O.moon,t), mln=moonNow(t).lit, dayl=SL.day?clamp((sw[0]+7)/14,0,1):0; behind.o={c:[cx,cy],k:k2,proj:0,r:jr,u:ju,f:jf,lr:r,lu:u,lf:f,sun:enu(...sw),moon:enu(...mn),sunAlt:SL.day?sa:Math.min(sa,-19),moonLit:mn[0]>-2?mln*mln:0,glass,way:SL.milky?1.5:0,gain:fov<14?.55+fov/31:1};
  let cover=0; { const d=sep(behind.o.sun,behind.o.moon); if(d<.6&&sw[0]>-2){ const rs=Math.asin(O.sun.rk/fromEarth(O.sun,t))/D2R, rm=Math.asin(O.moon.rk/S.len(O.moon.rel(t)))/D2R; cover=clamp((rs+rm-d)/(2*rs),0,1); if(rm>=rs&&d<=rm-rs) cover=1.01; const k=clamp((cover-.9)/.1,0,1); if(SL.day) behind.o.sunAlt=sa+(-9.5-sa)*k*k*(cover>1?1:.55); } }
  if(!bg&&(fov>14||falt<fov)) for(let y=0;y<H;y+=2){ const Y=(cy-y-1)/k2; for(let x=0;x<W;x+=2){ const X=(x+1-cx)/k2,q=X*X+Y*Y,a=(1-q)/(1+q),b=2/(1+q), up=a*f[2]+b*(X*r[2]+Y*u[2]); let v=0,c=0; if(up<0&&!glass){ v=1/3; c=GROUND; }
      else if(mk){ const dx=a*jf[0]+b*(X*jr[0]+Y*ju[0]),dy=a*jf[1]+b*(X*jr[1]+Y*ju[1]),dz=a*jf[2]+b*(X*jr[2]+Y*ju[2]); let lo=Math.atan2(dy,dx)/D2R; if(lo>180) lo-=360; const m=mw.a[clamp((90-Math.asin(clamp(dz,-1,1))/D2R)*2|0,0,359)*720+clamp((lo+180)*2|0,0,719)]; if(m>.12){ v=m>.42?2/3:1/3; c=HAZE; } }
      if(c){ const i=y*W+x; for(const j of[i,i+1,i+W,i+W+1]) if(j<lum.length){ lum[j]=v; col[j]=c; } } } }
  const hid=d=>!glass&&S.dot(d,jz)<0;
  if(SL.grid) for(let A=-80;A<=80;A+=10) for(let q=0;q<360;q+=1.5){ const p=at(A,q); if(p) put(p[0],p[1],.4,5); }
  for(let q=0;q<360;q+=Math.max(.4,fov/120)){ const p=at(0,q); if(p) put(p[0],p[1],.5,4|128); }
  for(let i=0;i<16;i++){ const p=at(0,i*22.5); if(inb(p)&&(i%2===0||fov<40)) tag(p[0],p[1]+8,P16[i],i%4?5:0,i%4?9.2:9.5,null,{mid:1}); }
  if(SL.lines) for(const G of SKYL){ let a=null; for(const d of G.p){ const p=hid(d)?null:PJ(d); if(a&&p&&(inb(a)||inb(p))) line(a[0],a[1],p[0],p[1],show0?.24:.33,3); a=p; } }
  if(SL.lines&&fov>18) for(const n of window.CNAMES){ if(n[3]>(fov>45?1:2)) continue; const v=n[4]||(n[4]=S.fromRD(n[1],n[2])),p=hid(v)?null:PJ(v); if(inb(p)) tag(p[0],p[1],n[0].toUpperCase(),3,1.5+(3-n[3])*.3,null,{mid:1,dim:1}); }
  const D=DEEP.st, ml=Math.min(clamp(6.1+1.5*Math.log2(62/fov),5.5,9.1),fov>8?MURK[SL.murk||0]:99), tws=performance.now()/1000;
  if(!D.ready) for(const s of SKYV){ const p=hid(s.e)?null:PJ(s.e); if(p&&p[0]>=0&&p[1]>=0&&p[0]<W&&p[1]<H) star5(p[0],p[1],s.m,0); }
  if(D.ready){
    const n0=SL.deep?DEEP.SETS.draw:[], dl=clamp(5+2*Math.log2(62/fov),4.4,22), isT=o.kind==='deep'; let count=0;
    for(const d of n0){ const m=d.dm; if(m>dl) break; const z=d.v[0]*jf[0]+d.v[1]*jf[1]+d.v[2]*jf[2]; if(z<lim||!show0&&d.id===sel||hid(d.v)) continue; const p=PJ(d.v); if(!inb(p)) continue; object(d,p,m,dl); if(++count>900) break; }
    if(isT&&!['s','e','k','a'].includes(o.t)){ const p=PJ(o.v); if(inb(p)) object(o,p,o.mag??8,99); }
    const V=D.sv,M=D.sm,K=D.sc,n=M.length,f0=jf[0],f1=jf[1],f2=jf[2],sh=clamp((1.5*Math.log2(62/fov))*.78,-.5,2.4); for(let i=0,j=0;i<n;i++,j+=3){ if(M[i]>ml) break; const z=V[j]*f0+V[j+1]*f1+V[j+2]*f2; if(z<lim) continue; const k=k2/(1+z),x=cx+(V[j]*jr[0]+V[j+1]*jr[1]+V[j+2]*jr[2])*k,y=cy-(V[j]*ju[0]+V[j+1]*ju[1]+V[j+2]*ju[2])*k; if(x<0||y<0||x>=W||y>=H) continue; const up=V[j]*jz[0]+V[j+1]*jz[1]+V[j+2]*jz[2]; if(up<0&&!glass){ if(M[i]<3) put(x,y,.3,4|128); } else { const m=M[i]-sh; star5(x,y,m,K[i],(1-dayl*.5)*(m<4&&!calm?1-.2*Math.min(1,.25+.75*(1-up))*(.5+.5*Math.sin(tws*(5+i%7)+i*1.7)):1)); } }
    if(SL.names){ const nl=clamp(.7+1.6*Math.log2(62/fov),.5,7.5); for(const s of DEEP.SETS.star){ if(s.mag>nl+(s.names.length?.9:0)) { if(s.mag>nl+1) continue; } if(s.id===sel||hid(s.v)) continue; const p=PJ(s.v); if(inb(p)) tag(p[0],p[1],s.names[0]||s.name,s.col,4-s.mag*.35,s.id,{dim:1,r:3}); } }
    for(const [on,set] of [[SL.exo,'exo'],[SL.odd,'hole'],[SL.odd,'odd'],[SL.odd,'pulsar'],[SL.odd,'nova'],[SL.odd,'meteor']]) if(on) for(const d of DEEP.SETS[set]){ if(set==='exo'&&(d.mag??30)>ml+2||set==='pulsar'&&fov>30&&!d.names.length) continue; const p=PJ(d.v); if(!inb(p)||d.id===sel) continue; for(const k of[-3,-2,2,3]){ put(p[0]+k,p[1],.9,d.col); put(p[0],p[1]+k,.9,d.col); } tag(p[0],p[1],d.name,d.col,2,d.id,{dim:1}); }
  }
  function object(d,p,m,dl){ const px=d.a/120*ppd, big=px>7, v=clamp(1.02-(m-dl+4.5)*.13,.35,1); d.sa=0; if(d.t==='G'&&big){ const n=[-Math.sin(d.de*D2R)*Math.cos(d.ra*D2R),-Math.sin(d.de*D2R)*Math.sin(d.ra*D2R),Math.cos(d.de*D2R)],e=[-Math.sin(d.ra*D2R),Math.cos(d.ra*D2R),0],a=d.pa*D2R,w=[0,1,2].map(i=>n[i]*Math.cos(a)+e[i]*Math.sin(a)); d.sa=Math.atan2(-S.dot(w,ju),S.dot(w,jr)); }
    if(!(d.photo&&px>3.5&&drawPhoto(d,PJ,d.id===sel||px>14?1:.85))) symbol(d,p[0],p[1],px,v); const T0=d.id===sel; if(!T0&&(big&&d.names.length||(d.names.length||/^M \d/.test(d.key))&&m<dl-(fov>45?1:.5)&&fov<70||fov<9)) tag(p[0],p[1],d.names[0]&&(m<dl-1.5||big)?d.names[0]:d.key,d.col,(d.names.length?3.4:2)+(/^M \d/.test(d.key)?1.2:0)-m*.14+(big?1:0),d.id,{dim:1,r:Math.min(40,big?px*PX*.7:2)}); }
  let selR=0;
  // the solar system, at its true size once you zoom in
  if(SL.planets){ let sunAt=null; selR=0; const sv=enu(...whereIs(O.sun,t)); for(const id of new Set(['sun','moon','mercury','venus','mars','jupiter','saturn','uranus','neptune','pluto','v1','v2','p10','p11','nh','3i','ceres','vesta'].concat(O[sel]?[sel]:[],fov<3?['io','europa','ganymede','callisto','titan','rhea','dione','tethys','iapetus']:[]))){ const q=O[id]; if(!q||id==='earth'||!valid(q,t)||fov>42&&id!==sel&&!['planet','star','moon'].includes(q.kind)) continue; const w=whereIs(q,t),d=enu(...w),p=w[0]<0&&!glass&&id!==sel?null:PE(d); if(!inb(p)) continue; const km=id==='moon'?S.len(q.rel(t)):fromEarth(q,t), px=Math.asin(clamp((q.rk||0)/km,0,1))/D2R*ppd; let R=px;
      const s=PE(S.nrm([0,1,2].map(i=>d[i]+(sv[i]-d[i])*.02)))||[p[0]+1,p[1]], an=Math.atan2(-(s[1]-p[1]),s[0]-p[0]);
      if(id==='sun'){ R=Math.max(5,px); sunAt=[p[0],p[1],R]; if(cover>1) corona(p[0],p[1],R,tws); glow(p[0],p[1],R,cover>1?1.6:3.2,19); if(px>4) boil(p[0],p[1],R,19,tws); else disc(p[0],p[1],R,1,19); }
      else if(id==='moon'||px>3.5){ R=Math.max(id==='moon'?5:3,px); if(id==='moon'&&cover&&px<=5) R=cover>1?5.6:5; if(id==='moon'&&cover&&sunAt){ bite(p,R,sunAt,sunAt[2],cover>1); tag(p[0],p[1],title(q),q.col,8,id,{r:R*PX}); continue; } const toS=S.nrm(S.sub(O.sun.pos(t),q.pos(t))),toE=S.nrm(S.sub(O.earth.pos(t),q.pos(t))),c=S.dot(toS,toE),kk=Math.sqrt(Math.max(0,1-c*c)); const keep=B; B={r:[1,0,0],u:[0,1,0],t:[0,0,1],z:1,cx,cy,f:[0,0,0]}; ball(p[0],p[1],R,q.col===4?0:q.col,{L:[Math.cos(an)*kk,Math.sin(an)*kk,c],id,tex:TEX[id],body:id==='moon'?[[0,0,1],[1,0,0],[0,1,0]]:[[0,.1,1],[1,0,0],[0,1,-.1]],amb:id==='moon'?.045:.05}); if(id==='saturn'&&R>3) saturnRing(p[0],p[1],R,S.nrm([.1,.94,.2]),q.col); B=keep; }
      else if(q.kind==='planet'){ R=id==='venus'||id==='jupiter'?2.6:id==='uranus'||id==='neptune'?1.2:2; if(R>1.5) glow(p[0],p[1],R,id==='venus'?4.6:3.6,q.col,2.4); disc(p[0],p[1],R,1,q.col); } else if(q.kind==='moon'){ R=1; disc(p[0],p[1],1,1,0); } else for(const k of[-4,-3,-2,2,3,4]){ put(p[0]+k,p[1],1,q.col); put(p[0],p[1]+k,1,q.col); }
      if(id===sel) selR=R; if(id!==sel) tag(p[0],p[1],title(q),q.col,q.kind==='planet'||id==='sun'||id==='moon'?8:q.kind==='moon'?6:3.6,id,{r:R*PX}); } }
  if((SL.sats||o.kind==='sat')&&satOk()){ const sun=S.sunEq(t); for(const x of S.SATS){ if(!SL.sats&&x.id!==sel||!GRP[x.g]&&x.id!==sel) continue; const l=S.satLook(x,here.lat,here.lon,t,sun); if(l.alt<0&&x.id!==sel) continue; const p=PE(enu(l.alt,l.az)); if(!inb(p)) continue; disc(p[0],p[1],l.lit&&sa<-5?1.5:.8,1,satCol(x)); if(x.g!=='sl'&&x.id!==sel) tag(p[0],p[1],x.name,satCol(x),x.g==='st'?7:1.4,x.id,{dim:!l.lit}); } }
  if(show0) return;
  // where to look
  const d=enu(alt,az), p=PE(d), c=o.kind==='sat'?satCol(o):o.kind==='site'?2:o.col||0, hp=hop(o,t); if(hp&&!ev){ const a=PJ(hp.s.v); if(a&&p&&(inb(a)||inb(p))){ line(a[0],a[1],p[0],p[1],.95,14,4); ring(a[0],a[1],6,1,14); tag(a[0],a[1],'START: '+hp.s.names[0],14,10.5,hp.s.id,{r:12}); } }
  if(ring0&&!ev&&p){ const rr=ring0/2*ppd; if(rr>3&&rr<W) ring(cx,cy,rr,1,14); } const cr=Math.max(9,ev?0:Math.min(half*.3,3*ppd)); if(!ev){ ring(cx,cy,cr,.9,sens.locked?14:0,2,sens.locked?0:4); for(const k of[-1,1]){ line(cx+k*cr,cy,cx+k*(cr+6),cy,1,0); line(cx,cy+k*cr,cx,cy+k*(cr+6),1,0); } }
  if(ev){ const rr=half*.985; for(let y=0;y<H;y++)for(let x=0;x<W;x++) if((x-cx)**2+(y-cy)**2>rr*rr){ const i=y*W+x; rich[i]=pack(4,5,8); lum[i]=.01; col[i]=RICH; } ring(cx,cy,rr,1,0); ring(cx,cy,rr+1.5,.6,0); labels=labels.filter(l=>Math.hypot(l.x/PX-cx,l.y/PX-cy)<rr); }
  if(p&&Math.hypot(p[0]-cx,p[1]-cy)<half*1.25){ const tr=Math.max(9,selR>5?selR+5:0,Math.min(half*.8,(o.a||0)/120*ppd*1.15,W))+(calm?0:1.5*Math.sin(performance.now()/160)); if(!(ev&&tr>half*.5)) ring(p[0],p[1],tr,1,1,4,3); if(o.kind!=='deep'||'sekhwapvnmQ'.includes(o.t)) if(!['planet','star','moon'].includes(o.kind)) disc(p[0],p[1],o.t==='s'?0:1.6,1,c); tag(p[0],p[1],title(o),1,12,sel,{r:Math.min(tr*PX,90)}); }
  else if((!sens.live||!sens.rough)&&auto.sweep!==1){ let x=S.dot(d,r),y=-S.dot(d,u); const m=Math.hypot(x,y)||1; arrow(cx+x/m*half*.5,Math.max(cy+y/m*half*.5,($('a-w').offsetTop+$('a-w').offsetHeight)/PX+18),x/m,y/m,Math.min(26,half*.22),1); }
}
const SKYL=window.CLINES.map(L=>{ const p=[]; for(let k=0;k+3<L.length;k+=2){ const a=S.fromRD(L[k],L[k+1]),b=S.fromRD(L[k+2],L[k+3]),n=Math.max(1,Math.ceil(sep(a,b)/5)); for(let i=0;i<n;i++) p.push(S.nrm([0,1,2].map(q=>a[q]+(b[q]-a[q])*i/n))); if(k+5>=L.length) p.push(b); } return {p}; });
function drawDial(o,alt,az){ // the phone is lying flat: a compass card
  const y0=($('a-w').offsetTop+$('a-w').offsetHeight)/PX+10,y1=$('a-bot').offsetTop/PX-10,cx=W/2,cy=(y0+y1)/2,R=Math.max(30,Math.min(W-26,y1-y0)/2-8),c=o.col||0,hd=Math.atan2(sens.u[0],sens.u[1])/D2R,dir=a=>[Math.sin((a-hd)*D2R),-Math.cos((a-hd)*D2R)];
  ring(cx,cy,R,1,0); for(let a=0;a<360;a+=5){ const d=dir(a),n=a%90?a%30?4:7:11; line(cx+d[0]*(R-n),cy+d[1]*(R-n),cx+d[0]*R,cy+d[1]*R,a%30?.6:1,a%90?5:0); } for(let i=0;i<8;i++){ const d=dir(i*45); tag(cx+d[0]*(R-20),cy+d[1]*(R-20),P16[i*2],i%2?5:i?0:2,i%2?6:9,null,{mid:1}); }
  const d=dir(az); arrow(cx+d[0]*R*.42,cy+d[1]*R*.42,d[0],d[1],Math.min(30,R*.34),1); line(cx-d[0]*R*.3,cy-d[1]*R*.3,cx+d[0]*R*.3,cy+d[1]*R*.3,1,1); disc(cx,cy,2.5,1,0); disc(cx+d[0]*(R+7),cy+d[1]*(R+7),2.6,1,c);
}
function arrow(x,y,dx,dy,n,c){ const px=-dy,py=dx; for(let i=0;i<=n;i+=.5){ const w=i<n*.55?i*.95:n*.2; for(let j=-w;j<=w;j+=.5) put(x+dx*(n*.55-i)+px*j,y+dy*(n*.55-i)+py*j,1,c); } }
function takeThere(wide){ const w=dirNow||whereIs(subject(sel),jd()), o=subject(sel), to=o.photo?clamp(sep(o.photo.p[0],o.photo.p[1])*3.6,.4,14):o.a?clamp(o.a/60*3.2,1.2,60):'ka'.includes(o.t)?45:o.kind==='planet'?look.fov>20?18:look.fov:o.kind==='star'||o.id==='moon'?6:clamp(look.fov,6,30), d=sep(view3().f,enu(...w)); slew={az:look.az,alt:look.alt,fov:look.fov,to:wide||to,t0:performance.now(),ms:calm?1:900+d*9,lift:d>25?.5:0}; }

// everything searchable from the solar system, in one shape
let nearIdx=null,nearN=0;
function solarIdx(){ const n=S.ORDER.length+S.SATS.length; if(nearIdx&&nearN===n) return nearIdx; nearN=n; const pr={planet:-9,star:-9,moon:-5,probe:-8,visitor:-6,craft:-3,parked:-3,dwarf:-3}; nearIdx=S.ORDER.map(i=>Object.assign(O[i],{pr:O[i].minor?4:pr[O[i].kind]??0})); for(const s of S.SATS){ s.pr=s.g==='st'?-7:s.g==='sl'?9:3; nearIdx.push(s); } for(const x of NEAR){ x.pr=6; nearIdx.push(x); } for(const w in C.SITES) C.SITES[w].forEach((_,k)=>{ const s=subject('site:'+w+':'+k); s.pr=5; nearIdx.push(s); }); return nearIdx; }
const kindTag=o=>o.kind==='sat'?'SATELLITE':o.kind==='site'?'PLACE ON '+title(O[o.world]):o.ly&&o.kind!=='deep'?'NEARBY STAR':o.tag||'';
function findBar(q){ const box=$('f-res'); if(!q.trim()){ box.hidden=true; return; } const r=DEEP.search(q,solarIdx(),12); box.innerHTML=r.length?r.map(o=>`<button data-id="${esc(o.id)}"><i style="background:${css(kcol(o))}"></i><span>${esc(title(o))}</span><em>${esc(kindTag(o))}</em></button>`).join(''):`<p>${DEEP.st.ready?'Nothing by that name. Try a catalogue number such as M 13 or NGC 253.':'Still unpacking the catalogues\u2026'}</p>`; box.hidden=false; }
function target(id){ sel=id; eye=false; store.set('aimsel',id); slew=null; $('f-q').value=''; $('f-res').hidden=true; $('f-q').blur(); sheet(false); show(); aimUI(); }
let bestKey='',bestL=[];
function bestTonight(){ if(!DEEP.st.ready) return []; const N=night(), k=[nightKey].join(); if(k===bestKey) return bestL; bestKey=k; if(!N.length) return bestL=[]; const pick=DEEP.SETS.draw.filter(o=>(o.mag??99)<9.2&&(o.names.length||/^(M|C) /.test(o.key))&&need(o)!=='CAMERA ONLY'&&o.t!=='D').concat(DEEP.SETS.double,['moon','mercury','venus','mars','jupiter','saturn','uranus','neptune'].map(i=>O[i])), R=[]; const ts=[N[Math.floor(N.length*.12)],N[Math.floor(N.length*.3)]]; for(const o of pick){ const a=Math.max(whereIs(o,ts[0])[0],whereIs(o,ts[1])[0]); if(a<22) continue; const m=o.mag??({moon:-12,venus:-4,jupiter:-2.5,mars:0,saturn:.7,mercury:0,uranus:5.7,neptune:7.8}[o.id]??6); R.push([(o.kind==='deep'?m*1.1+('GNPS'.includes(o.t)?1.4:0):-9+m*.7)-a*.045-(o.photo?1.2:0)-(o.txt&&o.kind==='deep'?2:0),o]); } return bestL=R.sort((a,b)=>a[0]-b[0]).slice(0,45).map(x=>x[1]); }


// ---- frame loop --------------------------------------------------------------------------
let lastF=0, lastUI=0, lastList=0;
function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden) return;
  const dt=Math.min(.1,(now-lastF)/1000); if(dt<.028) return; lastF=now;
  if(T.live) T.jd=S.jdNow(); else if(T.k){ T.jd=clamp(T.jd+RATES[T.k+6]*dt,T0MIN,T0MAX); if(T.jd<=T0MIN||T.jd>=T0MAX) setRate(0); }
  const cam=zoom?cc:cams[camKey()]; if(cam){ if(cam.tExt){ cam.ext+=(cam.tExt-cam.ext)*.2; if(Math.abs(cam.ext/cam.tExt-1)<.002){ cam.ext=cam.tExt; cam.tExt=null; } } if(cam.vaz&&!drag){ cam.az+=cam.vaz*dt; cam.el=clamp(cam.el+cam.vel*dt,-90,90); cam.vaz*=.9; cam.vel*=.9; if(Math.abs(cam.vaz)+Math.abs(cam.vel)<.5) cam.vaz=cam.vel=0; } }
  if(page&&page!=='tonight'&&!zoom){ if(!$('bg').hidden) $('bg').hidden=true; } else if(view!=='voyager'||page){
    lum.fill(0); col.fill(0); labels=[]; hits=[]; behind.o=null;
    if(zoom) drawClose(); else if(page) drawFinder(); else if(aim) sens.cal==='shadow'||sens.cal==='north'?drawCalCard():drawFinder(); else if(view==='solar') inner?drawMoons(cam):drawSystem(cam,false);
    else if(view==='deep') drawSystem(cam,true);
    else if(view==='earth') eFlat?drawTrack():drawGlobe(cam);
    else if(view==='sky') drawSky(); else if(view==='worlds') drawWorld(); else galaxy?drawGalaxy(cam):drawStars(cam);
    const busy=fx&&runFx(); flush(); const bc=$('bg'); if(bg&&behind.o&&(!camStream||auto.id)){ bg.draw(behind.o); if(bc.hidden) bc.hidden=false; } else if(!bc.hidden) bc.hidden=true; if(busy) ictx.clearRect(0,0,CW,CH); else drawLabels();
  }
  if(now-lastUI>100){ lastUI=now; if(!page||zoom) tick(now); else pageTick(now); }
}

// ---- readouts ------------------------------------------------------------------------------
const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function stamp(d){ const z=n=>String(n).padStart(2,'0'); return [z(d.getDate())+' '+MON[d.getMonth()]+' '+d.getFullYear(), z(d.getHours())+':'+z(d.getMinutes())+':'+z(d.getSeconds())]; }
function subject(id){ // whatever is selected, in one shape
  if(O[id]) return O[id]; if(S.SBY[id]) return S.SBY[id]; if(DEEP.BY[id]) return DEEP.BY[id]; if(id.startsWith('star:')) return NEAR[+id.slice(5)];
  if(id.startsWith('site:')){ const [,w,k]=id.split(':'),s=C.SITES[w]&&C.SITES[w][+k]; if(s) return {id,name:s[2],kind:'site',world:w,lat:s[0],lon:s[1],txt:s[3]}; } return O.v1;
}
const lyTxt=n=>n>=1e9?[(n/1e9).toFixed(1),'BILLION LIGHT-YEARS']:n>=1e6?[(n/1e6).toFixed(n<1e7?2:0),'MILLION LIGHT-YEARS']:[n<100?n.toFixed(1):fmt(n>1e4?+n.toPrecision(3):n),'LIGHT-YEARS'];
function reading(o,t){ // [big number, unit, light text]
  if(o.kind==='deep'){ if(o.ly){ const l=lyTxt(o.ly),y=new Date().getFullYear()-o.ly; return [l[0],l[1],o.ly<3?'':o.ly<9000?'THE LIGHT YOU SEE LEFT IN '+(y>0?'THE YEAR '+Math.round(y):Math.abs(Math.round(y))+' BC'):'ITS LIGHT SET OUT '+l[0]+' '+l[1].replace(/ ?LIGHT-YEARS/,'').trim()+(l[1]==='LIGHT-YEARS'?'':' ')+'YEARS AGO']; } return o.mag!==null?[o.mag.toFixed(1),'MAGNITUDE','SMALLER NUMBERS ARE BRIGHTER']:['','','']; }
  if(o.kind==='sat'){ const q=S.subPoint(S.satPos(o,t),t); const d=dist(q[2]); return [d[0],d[1],'ABOVE THE GROUND']; }
  if(o.ly) return [o.ly.toFixed(2),'LIGHT-YEARS','FROM THE SUN']; if(o.kind==='site') return ['','','ON '+(o.world==='moon'?'THE MOON':O[o.world].name)];
  if(!valid(o,t)) return ['\u2014','','NO POSITION FOR THIS DATE'];
  if(o.id==='earth'){ const k=S.len(o.pos(t))*AU,d=dist(k); return [d[0],d[1],'FROM THE SUN']; }
  const near=o.id==='moon'?S.len(o.rel(t)):fromEarth(o,t), d=dist(near); return [d[0],d[1],light(near/LIGHT)+' AT LIGHT SPEED'];
}
function speed(o,t){ const h=.02,a=o.pos(t-h),b=o.pos(t+h); return S.len(S.sub(b,a))*AU/(2*h*86400); }
const con=(ra,de)=>conAt(S.fromRD(ra,de));
// which constellation a place on the sky belongs to (official 1930 borders, drawn for the year 1875)
let SPAN=null; function conAt(v){ SPAN=SPAN||C.SPANS.split(';').map(r=>r.split(',')).map(r=>[+r[0],+r[1],+r[2],r[3]]); const m=precess(2405889.258), q=S.radec([0,1,2].map(i=>S.dot(m[i],v))), h=q[0]/15; for(const s of SPAN) if(q[1]>=s[2]&&h>=s[0]&&h<s[1]) return C.CON[s[3]]||s[3]; return 'OCTANS'; }
function moonNow(t){ const m=S.nrm(O.moon.rel(t)),e=S.nrm(O.earth.pos(t)); return {lit:(1-S.dot(m,e.map(v=>-v)))/2,v:S.nrm(S.toEq(O.moon.rel(t)))}; }
const solDate=l=>{ const t0=Math.floor(jd()); for(let i=0;i<370;i++){ const lon=t=>{ const e=O.earth.pos(t); return S.mod(Math.atan2(-e[1],-e[0])/D2R,360); }, a=S.mod(l-lon(t0+i),360), b=S.mod(l-lon(t0+i+1),360); if(b>a) return t0+i+(a/(a+360-b)); } return t0; };
const dm=t=>{ const d=S.jdDate(t); return d.getDate()+' '+MON[d.getMonth()]; };
function skyCells(o,t){ const r=[], w=whereIs(o,t), bt=o.id==='earth'||o.kind==='sat'||o.kind==='site'?null:best(o); r.push(['Right now',w[0]>0?w[0].toFixed(0)+'\u00b0 UP, '+P16[Math.round(w[1]/22.5)%16]:'BELOW HORIZON']); if(bt&&o.id!=='sun') r.push(['Highest tonight',bt.alt<5?'NOT TONIGHT':clock(bt.t).toUpperCase()+', '+bt.alt.toFixed(0)+'\u00b0']); return r; }
let cellKey='',cellV=[];
function cells(o,t){
  const k=[o.id,view,aim,!!zoom,unit,here.lat,here.lon,Math.floor(t*1440)].join(); if(o.kind==='deep'){ if(k===cellKey) return cellV; cellKey=k; return cellV=deepCells(o,t).filter((c,i)=>zoom||i<2||['See it with','Start from','Constellation','Planets found','One spin takes','Next peak','Meteors an hour','Seen to flare'].includes(c[0])).slice(0,zoom?20:4); }
  const r=cells0(o,t); return aim&&(O[o.id]||o.kind==='sat')?skyCells(o,t).concat(r.filter(c=>!/^From /.test(c[0])||o.kind!=='sat')).slice(0,6):r; }
function deepCells(o,t){ const r=skyCells(o,t), n=need(o), m=moonNow(t), hp=hop(o,t); if(hp&&aim) r.push(['Start from',(hp.s.names[0]+', '+hp.d.toFixed(hp.d<10?1:0)+'\u00b0').toUpperCase()]);
  if(o.mag!==null&&o.ly&&o.t!=='D') r.push(['Brightness','MAG '+o.mag.toFixed(1)]); if(n) r.push(['See it with',n]); if(o.a) r.push(['Size in the sky',o.a>=60?(o.a/60).toFixed(1)+'\u00b0':o.a>=1?o.a.toFixed(o.a<10?1:0)+'\u2032':(o.a*60).toFixed(0)+'\u2033']);
  if(o.t!=='k') r.push(['Constellation',conAt(o.v)]);
  if(o.spect&&o.t!=='e') r.push(['Star type',o.spect.slice(0,9)]); if(o.exo) r.push(['Planets found',String(o.exo)]); if(o.per) r.push(['One spin takes',o.per<1?(o.per*1000).toFixed(1)+' MS':o.per.toFixed(2)+' SEC']); if(o.z) r.push(['Redshift',String(o.z)]);
  if(o.when){ const y=S.jdDate(o.when); r.push(['Seen to flare',(y.getUTCFullYear()<1700?'YEAR ':y.getUTCDate()+' '+MON[y.getUTCMonth()]+' ')+y.getUTCFullYear()],['At its brightest','MAG '+o.peak]); }
  if(o.sol){ r.push(['Next peak',dm(solDate(o.sol[1]))],['Meteors an hour',o.zhr&&+o.zhr>0?'UP TO '+o.zhr:'VARIES'],['Meteor speed',unit==='mi'?fmt(o.kms*2236.936)+' MPH':o.kms+' KM/S']); }
  if('GUNPDRBSOCQ'.includes(o.t)&&m.lit>.2&&whereIs(O.moon,t)[0]>0) r.push(['Moonlight',(m.lit*100).toFixed(0)+'% MOON, '+sep(m.v,o.v).toFixed(0)+'\u00b0 OFF']);
  r.push(['Coordinates',Math.floor(o.ra/15)+'H '+String(Math.floor(o.ra*4%60)).padStart(2,'0')+'M '+(o.de<0?'\u2212':'+')+Math.abs(o.de).toFixed(1)+'\u00b0']); return r; }
function cells0(o,t){
  const mk=(l,v)=>[l,v];
  if(o.kind==='sat'){ const p=S.satPos(o,t),q=S.subPoint(p,t),v=Math.sqrt(398600.4418*(2/S.len(p)-1/o.a)), k=S.satLook(o,here.lat,here.lon,t,S.sunEq(t)); const m=1440/o.n;
    return [mk('Over',Math.abs(q[0]).toFixed(1)+(q[0]<0?'S ':'N ')+Math.abs(q[1]).toFixed(1)+(q[1]<0?'W':'E')),mk('Speed',unit==='mi'?fmt(v*2236.936)+' MPH':v.toFixed(2)+' KM/S'),mk('One lap',m<200?m.toFixed(0)+' MIN':(m/60).toFixed(1)+' HR'),mk('From '+spot(),k.alt>0?k.alt.toFixed(0)+'\u00b0 UP':'BELOW HORIZON')]; }
  if(o.ly) return [mk('Star type',o.type),mk('Voyager 1 would take',fmt(o.ly*299792.458/16.9/1000)+'K YEARS')];
  if(o.kind==='site') return [mk('Latitude',Math.abs(o.lat).toFixed(1)+'\u00b0 '+(o.lat<0?'S':'N')),mk('Longitude',Math.abs(o.lon).toFixed(1)+'\u00b0 '+(o.lon<0?'W':'E'))];
  if(!valid(o,t)) return [];
  if(o.id==='sun') return [mk('Radius',dist(o.rk,1)),mk('Next star','4.25 LY')];
  const r=[]; const sp=o.kind==='moon'?TAU*o.a/(o.period*86400):speed(o,t);
  if(o.kind==='moon') r.push(mk('From '+O[o.host].name[0]+O[o.host].name.slice(1).toLowerCase(),dist(S.len(o.rel(t)),1))); else r.push(mk('From the Sun',(S.len(o.pos(t))).toFixed(2)+' AU'));
  r.push(mk('Speed',unit==='mi'?fmt(sp*2236.936)+' MPH':sp.toFixed(2)+' KM/S'));
  if(o.id!=='earth'&&o.kind!=='moon'&&!o.lp){ const h=.02,v=(fromEarth(o,t+h)-fromEarth(o,t-h))/(2*h*86400); r.push(mk(v>0?'Moving away at':'Getting closer at',unit==='mi'?fmt(Math.abs(v)*2236.936)+' MPH':Math.abs(v).toFixed(2)+' KM/S')); }
  if(o.launch) r.push(mk('Launched',o.launch)); if(o.rk) r.push(mk('Width',dist(o.rk*2,1)));
  if(o.id!=='earth'){ const E=O.earth.pos(t),rd=S.radec(S.toEq(S.sub(o.pos(t),E))); r.push(mk('In the sky near',String(con(rd[0],rd[1])).toUpperCase())); }
  if(o.period||o.orb&&o.orb.period||o.el){ const d=o.period||(o.el?365.25*Math.pow(o.el[2],1.5):o.orb.period); r.push(mk('One lap',d<2?(d*24).toFixed(1)+' HR':d<900?d.toFixed(d<100?1:0)+' DAYS':fmt(d/365.25)+' YEARS')); } else if(o.orb) r.push(mk('Orbit','NEVER RETURNS'));
  return r;
}
function card(){
  const o=subject(sel), t=jd(), r=reading(o,t), sat=o.kind==='sat', g=sat&&C.GROUPS[o.g], b=[];
  const deepO=o.kind==='deep'; if(!zoom&&o.kind!=='site') b.push(['zoom',deepO&&o.photo?'SEE THE PHOTO':'ZOOM IN + READ']); if(!aim||zoom) b.push(['aim',aim?'BACK TO THE SKY':'POINT ME TO IT']); if(zoom&&view!=='sky'&&view!=='stars'&&!deepO) b.push(['follow','TRACK ON THE MAP']);
  const facts=zoom&&C.MORE[o.id]||[]; if(deepO&&zoom&&o.alt.length+o.names.length) facts.push?.call(facts,...(()=>{ const a=[...new Set([...o.names,...o.alt])].filter(x=>x.toUpperCase()!==o.name).slice(0,8); return a.length?[['ALSO CALLED',a.join(', ')]]:[]; })());
  const txt=sat?(C.SATTXT[o.no]||(g?g[2]+'.':'')):deepO?[o.txt,DEEP.T[o.t][2]].filter(Boolean).slice(0,zoom?2:1).join(' '):o.txt||'';
  if(o.kind==='planet'||o.id==='pluto') if(C.MOONS.some(m=>m[0]===o.id)&&inner!==o.id) b.push(['moons',o.id==='earth'?'EARTH + MOON':'VISIT ITS MOONS']);
  if(WORLDS.includes(o.id)&&!(view==='worlds'&&world===o.id)) b.push(['world','SURFACE MAP']);
  if(O[o.id]&&o.kind!=='moon'&&view!=='solar') b.push(['solar','ON SOLAR MAP']);
  if(['probe','visitor'].includes(o.kind)&&view!=='deep') b.push(['deep','DEEP SPACE MAP']);
  if(sat&&view!=='earth') b.push(['orbit','SHOW ITS ORBIT']);
  
  if(o.kind==='probe'&&o.id==='v1') b.push(['voyager','ONE LIGHT DAY']);
  if(o.kind==='parked'&&!o.lp&&C.SITES[o.host]&&/ROVER/.test(o.tag)) b.push(['rover','SEE LANDING SITE']);
  if(zoom&&(deepO||['planet','moon','star','dwarf','comet'].includes(o.kind)||sat)&&o.id!=='earth') b.push(['saw','I SAW IT']);
  $('card').innerHTML=(deepO&&o.photo&&!zoom?`<button class="shot" data-go="zoom" aria-label="See the photo"><canvas></canvas></button>`:'')+`<div class="hd"><div><div class="tag">${esc(sat?(g?g[0]:'SATELLITE')+' \u00b7 NO. '+o.no:o.ly&&!deepO?'NEARBY STAR':o.kind==='site'?'PLACE ON '+(o.world==='moon'?'THE MOON':O[o.world].name):o.tag)}</div><h2>${esc(o.name)}</h2></div><button id="u" ${deepO?'hidden':''} aria-label="Switch between kilometres and miles">${unit.toUpperCase()}</button></div>`+
   `<div class="big" ${r[0]?'':'hidden'}><span id="c-n">${r[0]}</span><small>${r[1]}</small></div><div class="tag" id="c-l">${esc(r[2])}</div><div class="cells" id="c-c"></div>`+
   (o.status?`<div class="st">${esc(o.status)}</div>`:'')+`<p>${esc(txt)}</p>`+(o.ahead?`<p style="color:var(--dim)">${esc(o.ahead)}</p>`:'')+(b.length?`<div class="row">${b.map((x,i)=>`<button data-go="${x[0]}" class="${i?'':'go'}">${x[1]}</button>`).join('')}</div>`:'')+(facts.length?`<div class="facts">${facts.map(f=>`<div><b>${esc(f[0])}</b><span>${esc(f[1])}</span></div>`).join('')}</div>`:'')+(deepO&&o.photo&&zoom?`<p style="color:var(--dim)">Photo: ${esc(o.photo.credit)}. ${o.photo.url?`<a href="${esc(o.photo.url)}" target="_blank" rel="noopener">Source</a>`:''}</p>`:'');
  cellFill(o,t); $('u').onclick=()=>{ unit=unit==='km'?'mi':'km'; store.set('unit',unit); card(); list(); };
  $('sh-n').textContent=o.name; const shot=$('card').querySelector('.shot canvas'); if(shot&&window.PAGES) window.PAGES.pic(shot,o.id);
}
function cellFill(o,t){ $('c-c').innerHTML=cells(o,t).map(c=>`<div><span>${esc(c[0])}</span><b>${esc(c[1])}</b></div>`).join(''); }
let cellT=0;
function tick(now){
  const t=jd(), d=stamp(S.jdDate(t)), o=subject(sel), r=reading(o,t);
  $('clock').innerHTML=d[0]+'<small>'+d[1]+'</small>'; $('rate').textContent=T.live?'LIVE':T.k?(T.k<0?'\u2212':'+')+RN[6-Math.abs(T.k)]:'PAUSED';
  $('sh-d').textContent=r[0]?(r[0].length>11?dist(+r[0].replace(/,/g,'')*(unit==='mi'?1.609344:1),1):r[0]+' '+r[1].replace('LIGHT-YEARS','LY').replace('MILLION','M').replace('BILLION','B').replace('MAGNITUDE','MAG')):''; $('sh-t').textContent=r[2].replace('THE LIGHT YOU SEE LEFT','ITS LIGHT LEFT');
  $('m-n').textContent=o.name; $('m-d').textContent=r[0]?r[0]+' '+r[1]:'' ; $('m-l').textContent=r[2];
  if(!zoom) aimTick(); if(setup) return;
  const n=$('c-n'); if(n&&n.textContent!==r[0]) n.textContent=r[0]; const l=$('c-l'); if(l&&l.textContent!==r[2]) l.textContent=r[2];
  if(now-cellT>1000){ cellT=now; cellFill(o,t); } if(now-lastList>(T.live&&!zoom?2000:500)){ lastList=now; listValues(); notes(); }
}

// ---- lists ------------------------------------------------------------------------------------
const KN={star:'STAR',planet:'PLANETS',probe:'LEAVING THE SOLAR SYSTEM',visitor:'FROM ANOTHER STAR',craft:'SPACECRAFT EN ROUTE',parked:'SPACECRAFT ON STATION',dwarf:'DWARF PLANETS',asteroid:'ASTEROIDS',comet:'COMETS',moon:'MOONS'};
const km=(o,t)=>o.kind==='sat'?S.len(S.satPos(o,t))-S.RE:o.ly?o.ly*9.4607e12:o.kind==='site'?0:valid(o,t)?(o.id==='moon'?S.len(o.rel(t)):o.id==='earth'?0:fromEarth(o,t)):NaN;
let rows=[];
function sections(){
  const q=query.trim(), all=S.ORDER.map(i=>O[i]).filter(o=>!o.minor||o.id===sel);
  if(q){ const r=DEEP.search(q,solarIdx(),160); return [[r.length?'FOUND':DEEP.st.ready?'NOTHING BY THAT NAME':'STILL LOADING THE CATALOGUES',r]]; }
  if(aim){ if(skyTab!=='objects') return []; const S0=DEEP.SETS; if(!DEEP.st.ready) return [['LOADING THE CATALOGUES',[]]]; if(skySet==='best') return [['EASIEST TO FIND THIS EVENING',bestTonight()]]; if(skySet==='solar') return ['planet','moon','probe','visitor','dwarf'].map(k=>[KN[k],k==='moon'?[O.sun,O.moon]:all.filter(o=>o.kind===k&&o.id!=='earth')]).map((s,i)=>i===1?['SUN + MOON',s[1]]:s); if(skySet==='comet') return [['COMETS',S.ORDER.map(i=>O[i]).filter(o=>o.kind==='comet')],['ASTEROIDS',S.ORDER.map(i=>O[i]).filter(o=>o.kind==='asteroid')]]; if(skySet==='sat') return [['VISIBLE STATION PASSES','pass'],...Object.keys(C.GROUPS).filter(g=>g!=='sl').map(g=>[C.GROUPS[g][0],S.SATS.filter(s=>s.g===g).slice(0,60)]).filter(s=>s[1].length)]; const L=S0[skySet]||[]; return [[skySet==='messier'?'IN ORDER, M 1 TO M 110':'BEST KNOWN FIRST',L.slice(0,220),L.length]]; }
  const by=k=>[KN[k],all.filter(o=>o.kind===k)];
  if(view==='solar'&&inner) return [['MOONS OF '+O[inner].name,all.filter(o=>o.host===inner&&o.kind==='moon')],['SPACECRAFT HERE',all.filter(o=>o.kind==='parked'&&(o.host===inner||inner==='earth'&&o.host==='moon'))]].filter(s=>s[1].length);
  if(view==='solar') return ['star','planet','probe','visitor','craft','parked','dwarf','comet','asteroid','moon'].map(by);
  if(view==='deep'||view==='voyager') return [by('probe'),by('visitor')];
  if(view==='earth') return Object.keys(C.GROUPS).map(g=>[C.GROUPS[g][0],S.SATS.filter(s=>s.g===g).slice(0,150)]).filter(s=>s[1].length);
  if(view==='sky') return [['VISIBLE STATION PASSES','pass'],by('planet').map((x,i)=>i?x.filter(o=>o.id!=='earth').concat(O.moon,O.sun):x),by('probe'),by('visitor')];
  if(view==='worlds') return [['PLACES ON '+(world==='moon'?'THE MOON':O[world].name),(C.SITES[world]||[]).map((_,k)=>subject('site:'+world+':'+k))]];
  if(galaxy) return []; return [['NEAREST STARS',NEAR],by('probe')];
}
const kcol=o=>o.kind==='sat'?satCol(o):o.kind==='site'?2:o.col||0;
function list(){
  document.body.classList.toggle('finding',!!query&&!aim); if(setup) return; const bars=view==='deep'&&!query; let h='';
  if(aim&&!query&&skyTab!=='objects') h+=skyPanel(); else if(view==='sky'&&!aim&&!query) h+=placeForm();
  for(const [n,it,tot] of sections()){ if(it==='pass'){ h+=`<h3>${n}</h3><div id="pass">${passHTML()}</div>`; continue; }
    h+=`<h3><span>${esc(n)}</span><span>${tot>it.length?it.length+' OF '+fmt(tot):it.length||''}</span></h3>`+it.map(o=>`<button class="li${o.id===sel?' on':''}" data-id="${esc(o.id)}"><i style="color:${css(kcol(o))}"></i><span>${esc(title(o))}</span><em></em>${bars?`<div class="bar" style="color:${css(kcol(o))}"></div>`:''}</button>`).join(''); }
  if(aim&&!query&&skyTab==='objects'&&(DEEP.SETS[skySet]||[]).length>220) h+='<p style="padding:10px 0;color:var(--dim)">Search by name or number for any of the others.</p>';
  if(view==='worlds'&&!query&&!(C.SITES[world]||[]).length) h+='<p style="padding:10px 0;color:var(--dim)">No landing sites or named places marked here.</p>';
  $('list').innerHTML=h; rows=[...$('list').querySelectorAll('button.li')].map(b=>({b,em:b.querySelector('em'),bar:b.querySelector('.bar'),o:subject(b.dataset.id)})); listValues(); bindPlace(); if(aim) bindSky();
}
function listValues(){ const t=jd(), sun=view==='sky'?S.sunEq(t):0; for(const r of rows){ let s='';
  if(query) s=kindTag(r.o); else if(r.o.kind==='site') s='';
  else if(view==='sky'&&(r.o.kind!=='sat'||aim)&&r.o.id!=='earth'){ if(r.o.kind!=='site'&&!valid(r.o,t)){ s='\u2014'; } else { const q=whereIs(r.o,t); s=q[0]>0?q[0].toFixed(0)+'\u00b0 '+['N','NE','E','SE','S','SW','W','NW'][Math.round(q[1]/45)%8]:'SET'; } } else if(r.o.ly) s=r.o.kind==='deep'?'':r.o.ly.toFixed(2)+' LY';
  else { const k=km(r.o,t); s=isNaN(k)?'\u2014':r.o.id==='earth'?'HERE':dist(k,1); if(r.bar) r.bar.style.width=clamp(k/AU/180*100,1,100)+'%'; }
  if(r.em.textContent!==s) r.em.textContent=s; } }

// where you are, for SKY
function placeForm(){ return `<h3>LOOKING UP FROM</h3><div class="row"><select id="city" aria-label="City">${C.CITIES.map(c=>`<option${c[0]===here.name?' selected':''}>${c[0]}</option>`).join('')}${C.CITIES.some(c=>c[0]===here.name)?'':'<option selected>My spot</option>'}</select><input id="lat" inputmode="decimal" style="flex:1" aria-label="Latitude" value="${here.lat}"><input id="lon" inputmode="decimal" style="flex:1" aria-label="Longitude" value="${here.lon}"><button id="setp">SET</button></div>`; }
function bindPlace(){ if(!$('city')) return; $('city').onchange=e=>{ const c=C.CITIES.find(c=>c[0]===e.target.value); if(c) setHere(c[0],c[1],c[2]); }; $('setp').onclick=()=>{ const a=parseFloat($('lat').value),b=parseFloat($('lon').value); if(Math.abs(a)<=90&&Math.abs(b)<=180) setHere('My spot',a,b); else $('setp').textContent='CHECK NUMBERS'; }; }
const introSt={};
let placeMode=store.get('pmode',store.get('here',null)?'manual':'auto'), locMsg='', locErr=0, located=false, intro=false;
const knowPlace=()=>placeMode==='manual'||located, spot=()=>/ spot$/i.test(here.name)?'here':here.name;
function locate(){ // ask the device; until it answers, the time zone is used as a guess
  if(!navigator.geolocation) return Promise.resolve(false); locMsg='Finding you\u2026'; return new Promise(done=>navigator.geolocation.getCurrentPosition(p=>{ located=true; locMsg='Using this device\u2019s location.'; setHere('Your spot',+p.coords.latitude.toFixed(3),+p.coords.longitude.toFixed(3),true); done(true); if(intro&&!introSt.place) introUI(); },e=>{ locErr=e.code; locMsg=e.code===1?'Location is switched off for this app, so pick your town instead.':'This device could not find itself. Try again, or pick your town.'; if(aim&&skyTab==='place') list(); aimUI(); done(false); },{maximumAge:6e5,timeout:15000})); }
if(placeMode==='auto'&&navigator.permissions&&navigator.permissions.query) navigator.permissions.query({name:'geolocation'}).then(p=>{ if(p.state==='granted') locate(); }).catch(()=>{});
function setHere(name,lat,lon,auto){ placeMode=auto?'auto':'manual'; store.set('pmode',placeMode); here={name,lat,lon}; store.set('here',auto?null:here); window.PAGES&&setTimeout(()=>window.PAGES.moved(),0); passKey=nightKey=bestKey=riseKey=''; list(); if(aim) aimUI(); }
let passKey='',passOut='';
function passHTML(){
  const s=S.SBY.s25544,c=S.SBY.s48274; if(!s) return ''; const t=S.jdNow(), age=t-s.ep, k=[here.lat,here.lon,Math.floor(t*24),s.ep].join(); if(k===passKey) return passOut; passKey=k;
  if(age>6) return passOut=`<p style="padding:8px 0">The station orbits on file are ${Math.round(age)} days old, too old to time a pass. Open SETUP to refresh them.</p>`;
  const all=[s,c].filter(Boolean).flatMap(x=>S.passes(x,here.lat,here.lon,t,3)).sort((a,b)=>a.t-b.t).slice(0,6), dir=a=>['N','NE','E','SE','S','SW','W','NW'][Math.round(a/45)%8];
  passOut=all.length?all.map(p=>{ const d=stamp(S.jdDate(p.t)); return `<div style="display:flex;justify-content:space-between;border-bottom:1px dotted var(--line);padding:7px 2px"><span>${d[0].slice(0,6)} <b class="st">${d[1].slice(0,5)}</b> ${p.s.no===25544?'ISS':'TIANGONG'}</span><span>${dir(p.az)} \u2192 ${dir(p.endAz)}, ${p.max.toFixed(0)}\u00b0 UP</span></div>`; }).join('')+'<p style="padding:6px 0;color:var(--dim)">Your clock\u2019s time, good to about a minute. Look for a bright, steady light.</p>':'<p style="padding:8px 0">No good evening or morning passes in the next three days.</p>'; return passOut;
}
function notes(){
  let s=''; const t=jd(), far=S.SATS.length?t-S.SATS[0].ep:0;
  if(aim&&!zoom){ $('note').textContent=''; return; }
  if(zoom&&subject(zoom).kind==='deep'){ const o=subject(zoom); $('note').textContent=o.photo?'Photo: '+o.photo.credit:''; return; }
  if(zoom){ const o=subject(zoom), e=(performance.now()-zRef.real)/1000; $('note').textContent=o.kind==='sat'?'Model for illustration. The ground below is where it really is':zRef.p?'Since you arrived it has moved '+dist(S.len(S.sub(o.pos(t),zRef.p))*AU,1)+(o.kind==='planet'||o.kind==='moon'||o.id==='sun'?'':'. Shape is '+(['asteroid','comet','visitor','dwarf'].includes(o.kind)?'an artist\u2019s guess':'a simple model')):'An artist\u2019s impression'; return; }
  if(view==='earth'||view==='sky'){ if(!satOk()) s='No satellite positions for this date. Press LIVE to come back.'; else if(Math.abs(far)>12) s='Satellite orbits on file are '+Math.round(Math.abs(far))+' days from this date, so positions are rough.'; }
  if(view==='sky'&&!s){ const q=S.radec(S.sunEq(t)); if(S.altaz(q[0],q[1],here.lat,here.lon,t)[0]>-4) s='The Sun is up, so these stars are hidden in daylight'; else s='Hold it overhead: east is on the left, as it is when you look up'; }
  if(view==='solar'&&!inner) s=logScale?'Squeezed scale: outer distances are compressed so everything fits':'True distances. Planets are drawn larger than life';
  if(view==='solar'&&inner) s='Distances to scale. The planet and moons are drawn larger than life';
  if(view==='deep') s='True distances. Dotted lines drop to the plane of the planets';
  if(view==='stars') s=galaxy?'An artist\u2019s sketch of the arms, not a survey':'Gold lines show which way each probe is headed, not how far it has gone';
  $('note').textContent=s;
}

// ---- controls ------------------------------------------------------------------------------------
function tools(){
  const b=[]; const add=(k,l,on)=>b.push(`<button data-t="${k}" class="${on?'on':''}">${l}</button>`);
  if(zoom){ $('tools').innerHTML='<button data-t="unzoom">\u2039 BACK TO MAP</button>'; $('tools').hidden=false; $('zoom').hidden=false; return; }
  if(aim){ $('tools').innerHTML=''; $('tools').hidden=true; return; }
  if(follow) b.push(`<button data-t="unfollow" class="on">TRACKING ${esc(subject(follow).name)} \u00d7</button>`);
  if(view==='solar'&&inner) add('back','\u2039 SOLAR SYSTEM'); else if(view==='solar'){ add('p:1.7','INNER'); add('p:32','PLANETS'); add('p:185','EVERYTHING'); if(!phone()){ add('log','TRUE SCALE',!logScale); add('top','FROM ABOVE',cams.solar.el>85); } }
  if(view==='deep'){ add('d:195','ALL FIVE'); add('d:38','PLANETS'); add('side','SIDE ON',cams.deep.el<5); add('top','FROM ABOVE',cams.deep.el>85); }
  if(view==='earth'){ add('globe','GLOBE',!eFlat); add('track','GROUND TRACK',eFlat); if(!eFlat){ add('e:9800','LOW ORBIT'); add('e:46500','OUT TO TV RING'); } if(eFlat) add('spot',setSpot?'TAP WHERE YOU ARE':'SET MY SPOT',setSpot); add('iss','FIND ISS'); }
  if(view==='worlds'){ add('wmap','MAP',!wGlobe); add('wglobe','GLOBE',wGlobe); }
  if(view==='sky'){ add('find3','3D SKY'); add('now','NOW',T.live); add('tonight','TONIGHT 9 PM',false); }
  if(view==='stars'){ add('near','NEAREST STARS',!galaxy); add('gal','THE GALAXY',galaxy); }
  $('tools').innerHTML=b.join(''); $('tools').hidden=view==='voyager'; $('zoom').hidden=view==='voyager';
}
function chips(){
  let h=''; const c=(k,l,on,x)=>`<button data-c="${k}" class="${on?'on':''}" aria-pressed="${!!on}" style="--c:${css(x)}"><i></i>${l}</button>`;
  if(view==='solar'&&!inner) h=[['probe','PROBES',1],['visitor','VISITORS',2],['craft','CRAFT',3],['dwarf','DWARFS',17],['comet','COMETS',3],['asteroid','ASTEROIDS',4],['belts','BELTS',5]].map(x=>c(x[0],x[1],LAY[x[0]],x[2])).join('');
  if(view==='earth'||view==='sky') h=Object.keys(C.GROUPS).filter(g=>S.SATS.some(s=>s.g===g)).map(g=>c('g:'+g,C.GROUPS[g][0],GRP[g],C.GROUPS[g][1])).join('');
  if(view==='worlds') h=WORLDS.map(w=>`<button data-c="w:${w}" class="${w===world?'on':''}" style="--c:${css(wcol(w))}"><i></i>${O[w].name}</button>`).join('');
  if(aim) h=`<div class="seg">${[['objects','OBJECTS'],['layers','LAYERS'],['scope','TELESCOPE'],['place','PLACE']].map(x=>`<button data-c="y:${x[0]}" class="${skyTab===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`+(skyTab==='objects'?`<select id="sset" aria-label="What to list">${SETN.map(x=>`<option value="${x[0]}"${skySet===x[0]?' selected':''}>${x[1]}</option>`).join('')}</select>`:skyTab==='layers'?[['lines','STAR PATTERNS',3],['names','STAR NAMES',0],['milky','MILKY WAY',0],['deep','NEBULAE + GALAXIES',15],['planets','PLANETS + PROBES',1],['sats','SATELLITES',8],['exo','STARS WITH PLANETS',14],['odd','BLACK HOLES, PULSARS + ODDITIES',2],['grid','GRID',5]].map(x=>c('l:'+x[0],x[1],SL[x[0]],x[2])).join(''):'');
  $('chips').innerHTML=h; $('chips').hidden=!h||setup||!!zoom;
}
function preset(cam,ext){ cam.tExt=clamp(ext,cam.min,cam.max); }
function onTool(k){
  const cam=cams[camKey()], [a,v]=k.split(':');
  if(a==='unzoom') return unzoom(); if(a==='unfollow') return unfollow(); if(a==='spot') setSpot=!setSpot;
  if(a==='back'){ inner=null; unfollow(); }
  if(a==='p'||a==='d') follow=null; if(a==='p'){ cam.on='sun'; preset(cam,logScale?lg(+v)*1.06:+v*1.1); }
  if(a==='log'){ const e=cam.tExt||cam.ext; if(logScale){ logScale=false; cam.max=260; cam.min=.004; cam.ext=.15*(Math.exp(e)-1); } else { logScale=true; cam.max=9; cam.min=.12; cam.ext=lg(e); } cam.ext=clamp(cam.ext,cam.min,cam.max); cam.tExt=null; cam.snap=true; }
  if(a==='top'){ cam.el=cam.el>85?(view==='deep'?22:58):90; } if(a==='side') cam.el=cam.el<5?22:0;
  if(a==='d') preset(cam,+v); if(a==='e') preset(cam,+v);
  if(a==='globe') eFlat=false; if(a==='track'){ eFlat=true; fitFlat('earth'); }
  if(a==='find3'){ domeOn=false; return goAim(); } if(a==='iss') return zoomTo('s25544');
  if(a==='now'){ T.live=true; T.k=0; } if(a==='tonight'){ const d=new Date(); if(d.getHours()>=21) d.setDate(d.getDate()+1); d.setHours(21,0,0,0); T.live=false; T.k=0; T.jd=d.getTime()/864e5+2440587.5; }
  if(a==='wmap') wGlobe=false; if(a==='wglobe') wGlobe=true; if(a==='near') galaxy=false; if(a==='gal') galaxy=true;
  tools(); chips(); list(); notes();
}
function fitFlat(k){ const f=flat[k]; if(!f.set){ f.set=1; f.z=H>W/2*1.25?Math.min(3.2,H*1.6/W):1; f.x=k==='earth'?here.lon:0; } }
const setTime=t=>{ T.live=false; T.k=0; T.jd=clamp(t,T0MIN,T0MAX); riseKey=cellKey=passKey=''; lastList=0; if(aim) aimUI(); };
function setRate(k){ T.k=k; T.live=false; }
$('tback').onclick=()=>setRate(clamp((T.live?0:T.k)-1,-6,6)); $('tfwd').onclick=()=>setRate(clamp((T.live?0:T.k)+1,-6,6)); $('rate').onclick=()=>{ if(T.live) setRate(0); else { T.live=true; T.k=0; } if(aim) aimUI(); };
$('date').onchange=e=>{ const p=e.target.value.split('-').map(Number); if(p.length===3&&p[0]>=1700&&p[0]<=2299){ T.live=false; T.k=0; setTime(new Date(p[0],p[1]-1,p[2],12).getTime()/864e5+2440587.5); } };
$('tools').onclick=e=>{ const b=e.target.closest('button'); if(b) onTool(b.dataset.t); };
$('chips').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const k=b.dataset.c;
  if(k.startsWith('y:')){ skyTab=k.slice(2); chips(); return list(); } if(k.startsWith('l:')){ const g=k.slice(2); SL[g]=SL[g]?0:1; store.set('sl',SL); return chips(); }
  if(k.startsWith('g:')){ const g=k.slice(2); GRP[g]=GRP[g]?0:1; store.set('grp',GRP); } else if(k.startsWith('w:')){ setWorld(k.slice(2)); return; } else { LAY[k]=LAY[k]?0:1; store.set('lay',LAY); } chips(); };
$('chips').onchange=e=>{ if(e.target.id==='sset'){ skySet=e.target.value; list(); $('list').scrollTop=0; } };
function setWorld(w){ world=w; sel=w; const f=flat.worlds; f.set=0; f.y=0; fitFlat('worlds'); cams.worlds.az=90; chips(); card(); list(); }
$('list').onclick=e=>{ const b=e.target.closest('button[data-id]'); if(b){ const id=b.dataset.id; if(aim) return target(id); if(subject(id).kind==='deep'){ query=''; $('q').value=''; return goAim(id); } route(id); if(view!=='sky') setTimeout(()=>zoomTo(id),view==='worlds'?0:60); else if(phone()) sheet(false); } };
$('card').onclick=e=>{ const b=e.target.closest('[data-go]'); if(!b) return; const g=b.dataset.go,o=subject(sel); if(g==='saw') return window.ORRERY.saw(sel); if(g==='zoom') return zoomTo(sel); if(g==='aim') return goAim(); if(g==='follow') return setFollow(sel); sheet(false); if(aim) stopAim(); if(zoom) unzoom(true); fx=null;
  if(g==='moons') return enter(o.id); if(g==='world') { setWorld(o.id); return go('worlds'); } if(g==='rover'){ const s=C.SITES[o.host].findIndex(x=>x[2]===o.name); setWorld(o.host); sel='site:'+o.host+':'+s; centerSite(); return go('worlds'); }
  if(g==='orbit') return go('earth'); if(g==='solar'){ inner=null; go('solar'); return focus(sel); } go(g); };
function centerSite(){ const o=subject(sel); if(o.kind==='site'){ flat.worlds.x=o.lon; flat.worlds.y=o.lat*.7; cams.worlds.az=o.lon+90; cams.worlds.el=clamp(o.lat,-80,80); } }
function focus(id){ const o=O[id]; if(!o||view!=='solar'||inner) return; const cam=cams.solar; const t=jd(); if(['planet','star','dwarf','asteroid','comet','craft','parked'].includes(o.kind)){ cam.on=id; const r=S.len(o.pos(t)); if(r>0) preset(cam,logScale?clamp(1.7+lg(r)*.12,1,3):Math.max(.25,r*.4)); } else { cam.on='sun'; preset(cam,logScale?lg(S.len(o.pos(t)))*1.12:S.len(o.pos(t))*1.12); } }
const mark=()=>{ for(const r of rows) r.b.classList.toggle('on',r.o.id===sel); };
function pick(id){ sel=id; card(); mark(); const s=S.SBY[id]; if(s&&view==='earth'&&!eFlat){ const p=S.satPos(s,jd()),cam=cams.earth; cam.az=Math.atan2(p[1],p[0])/D2R+90; cam.el=clamp(Math.asin(p[2]/S.len(p))/D2R,-60,60); preset(cam,Math.max(9800,S.len(p)*1.12)); } if(s&&eFlat){ const q=S.subPoint(S.satPos(s,jd()),jd()); flat.earth.x=q[1]; } }
function route(id){ // choose from a list: go to a map that can show it
  const o=subject(id); sel=id;
  if(o.kind==='sat'){ if(view!=='earth'&&view!=='sky') go('earth'); } else if(o.ly){ galaxy=false; if(view!=='stars') go('stars'); } else if(o.kind==='site'){ if(world!==o.world) setWorld(o.world); sel=id; centerSite(); if(view!=='worlds') go('worlds'); }
  else if(o.kind==='moon'){ if(view!=='sky'&&!(view==='solar'&&inner===o.host)) { enter(o.host); sel=id; } } else if(o.kind==='parked'&&(o.lp||o.host==='moon')&&view==='solar'){ if(inner!=='earth') enter('earth'); sel=id; }
  else if(['earth','worlds','stars'].includes(view)&&!(view==='stars'&&o.kind==='probe')) { inner=null; go('solar'); sel=id; focus(id); } else if(view==='solar'&&!inner) focus(id);
  pick(id); if(query) list();
}
$('q').onfocus=()=>{ if(!DEEP.st.ready) DEEP.load().then(()=>{ if(query) list(); }).catch(()=>{}); }; $('q').oninput=e=>{ query=e.target.value; $('q').onfocus(); list(); };
const sheet=o=>{ if(!o){ document.body.classList.remove('half'); $('panel').scrollTop=0; } document.body.classList.toggle('open',o); $('sheet-h').setAttribute('aria-expanded',o); }; $('sheet-h').onclick=()=>sheet(!document.body.classList.contains('open'));
const TABS=[
 ['tonight','TONIGHT','<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a6.800 6.800 0 0 0 10.500 10.500Z"/><path d="M17 3v4M15 5h4"/>'],
 ['sky','SKY','<path d="M12 2l2.200 7.800L22 12l-7.800 2.200L12 22l-2.200-7.800L2 12l7.800-2.200Z"/>'],
 ['maps','MAPS','<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="9.500"/><circle cx="20" cy="7" r="1.800" fill="currentColor"/>'],
 ['photos','PHOTOS','<path d="M2.500 4.500h19v15h-19Z"/><path d="M2.500 16.500l5.500-6 4.500 5 3-3 6 5"/><circle cx="16" cy="8.500" r="1.400" fill="currentColor"/>'],
 ['log','LOG','<path d="M5 2.500h14v19H5Z"/><path d="M9 2.500v19M12 8h4M12 12h4"/>'],
];
const MAPS=VIEWS.filter(v=>v[0]!=='sky'), PAGES=['tonight','photos','log','review'], tabHTML=v=>`<button data-v="${v[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${v[2]}</svg><span>${v[1]}</span></button>`;
$('tabs').innerHTML=TABS.map(tabHTML).join(''); $('maps').innerHTML=MAPS.map(tabHTML).join('');
let page='', lastMap=MAPS.some(m=>m[0]===store.get('map',''))?store.get('map',''):'solar', pageTick=()=>{};
function openPage(v){ // TONIGHT, PHOTOS and LOG are pages; the maps sit underneath them
  if(zoom) unzoom(true); if(setup){ setup=false; $('cfg').classList.remove('on'); $('sys').hidden=true; } if(sens.cal) calEnd(); if(ar||camStream) camOff(); if(aim){ aim=false; eye=false; document.body.classList.remove('aiming'); $('aim').hidden=true; } if(phone()) sheet(false); fx=null; slew=null; follow=null; page=v; show0=v==='tonight';
  document.body.classList.add('paged'); document.body.dataset.page=v; const f=stage.querySelector('iframe'); if(f) f.remove(); tabMark(); try{ if(location.hash.slice(1)!==v) history.replaceState(null,'','#'+v); }catch(_){}
  $('page').hidden=false; $('page').scrollTop=0; window.PAGES&&window.PAGES.open(v,$('page')); if(show0) loadDeep(); resize(); }
function closePage(){ if(!page) return; window.PAGES&&window.PAGES.close(); page=''; show0=false; pageTick=()=>{}; document.body.classList.remove('paged'); delete document.body.dataset.page; $('page').hidden=true; $('page').innerHTML=''; resize(); }
function tabMark(){ const v=page||(view==='sky'?'sky':'maps'); document.body.dataset.tab=v; $('maps').hidden=v!=='maps'; for(const [box,on] of [['tabs',v],['maps',page?'':view]]) $(box).querySelectorAll('button').forEach(b=>{ const q=b.dataset.v===on; b.classList.toggle('on',q); b.setAttribute('aria-current',q?'page':'false'); }); }
$('maps').onclick=e=>{ const b=e.target.closest('button'); if(b){ if(b.dataset.v==='solar'&&view==='solar') inner=null; go(b.dataset.v); } };
$('tabs').onclick=e=>{ const b=e.target.closest('button'); if(b) go(b.dataset.v==='maps'?lastMap:b.dataset.v); };
$('cfg').onclick=()=>{ if(page) go('sky'); setup=!setup; show(); if(setup) sheet(true); };
function show(){ $('cfg').classList.toggle('on',setup); $('sys').hidden=!setup; for(const i of ['card','find','list']) $(i).hidden=setup||!!zoom&&i!=='card'||i==='find'&&aim; chips(); if(!setup){ card(); list(); } else window.ORRERY.renderSetup&&window.ORRERY.renderSetup($('sys')); }
function go(v,keepInner){
  if(v==='maps') v=lastMap; if(PAGES.includes(v)) return openPage(v); if(page) closePage(); if(v==='point') return goAim(store.get('aimsel','x:M 42')); if(!VIEWS.some(x=>x[0]===v)) v='solar'; if(zoom){ zoom=null; document.body.classList.remove('zoomed'); if(phone()) sheet(false); } fx=null; follow=null; setSpot=false; if(cams.solar.on!=='sun') cams.solar.on='sun'; if(aim){ aim=false; document.body.classList.remove('aiming'); $('aim').hidden=true; } const same=v===view; view=v; if(setup){ setup=false; }
  if(v!=='solar'&&!keepInner) inner=null;
  if(v!=='sky'){ lastMap=v; store.set('map',v); } tabMark();
  let f=stage.querySelector('iframe'); if(v==='voyager'&&!f){ f=document.createElement('iframe'); f.src='data/voyager.html'; f.title='Voyager 1: One Light Day'; stage.appendChild(f); } else if(f&&v!=='voyager') f.remove();
  if(!same){ query=''; $('q').value=''; if(v==='deep'&&!['probe','visitor'].includes(subject(sel).kind)) sel='v1'; if(v==='voyager') sel='v1'; if(v==='earth'&&!S.SBY[sel]) sel='s25544'; if(v==='worlds'&&!(sel.startsWith('site:')||WORLDS.includes(sel))){ sel=world; } if(v==='worlds'&&WORLDS.includes(sel)) world=sel; if(v==='stars'&&!sel.startsWith('star:')&&subject(sel).kind!=='probe') sel='star:0'; if(v==='solar'&&!O[sel]) sel='v1'; if(v==='sky'&&!(O[sel]||S.SBY[sel]||DEEP.BY[sel])) sel='v1';
    if(v==='worlds') fitFlat('worlds'); if(v==='earth'&&!cams.earth.set){ cams.earth.set=1; cams.earth.az=S.gmst(jd())+here.lon+90; cams.earth.el=clamp(here.lat*.6,-50,50); } if(v==='deep') cams.deep.snap=true; }
  try{ if(location.hash.slice(1)!==v) history.replaceState(null,'','#'+v); }catch(_){}
  document.title='Orrery'; tools(); show(); notes(); lastList=0; if(v==='sky'&&!domeOn&&!inAim) goAim(same||sel!=='v1'?sel:skyPick());
}
addEventListener('hashchange',()=>{ const h=location.hash.slice(1); if(window.REVIEW&&window.REVIEW.take(h)){ if(window.GUIDE.on) window.GUIDE.stop(true); return go('review'); } if(h&&h!==(page||view)&&!(h==='point'&&(aim||zoom))) go(h); });

// ---- save what is on the screen -------------------------------------------------------------------
async function savePicture(){ const k=DPR, c=document.createElement('canvas'), bar=Math.round(46*k); c.width=CW*k; c.height=CH*k+bar; const g=c.getContext('2d'); g.fillStyle='#07080b'; g.fillRect(0,0,c.width,c.height); g.imageSmoothingEnabled=false;
  if(camStream&&!auto.id){ const v=$('cam'), l=Math.max(CW/v.videoWidth,CH/v.videoHeight)*k, w=v.videoWidth*l, h=v.videoHeight*l; g.imageSmoothingEnabled=true; g.drawImage(v,(CW*k-w)/2,(CH*k-h)/2,w,h); g.imageSmoothingEnabled=false; } else if(bg&&behind.o){ bg.draw(behind.o); g.drawImage($('bg'),0,0,W*PX*k,H*PX*k); }
  g.drawImage(art,0,0,W*PX*k,H*PX*k); g.drawImage(ink,0,0,CW*k,CH*k); g.fillStyle='#07080b'; g.fillRect(0,CH*k,c.width,bar); const o=subject(sel), d=stamp(S.jdDate(jd()));
  g.fillStyle='#e8e6de'; g.font=`900 ${17*k}px Doto`; g.textBaseline='middle'; g.fillText('ORRERY',14*k,CH*k+bar/2); g.fillStyle='#98948a'; g.font=`${18*k}px VT323`; g.textAlign='right'; g.fillText((aim||zoom?title(o)+'   ':'')+d[0]+' '+d[1].slice(0,5)+(knowPlace()&&!/ spot$/i.test(here.name)&&(aim||view==='sky')?'   '+here.name.toUpperCase():''),c.width-14*k,CH*k+bar/2);
  const b=await new Promise(f=>c.toBlob(f,'image/png')), name='orrery-'+title(o).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.png', f=new File([b],name,{type:'image/png'}); if(phone()&&navigator.canShare&&navigator.canShare({files:[f]})){ try{ await navigator.share({files:[f]}); return; }catch(e){ if(e.name==='AbortError') return; } }
  const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); }

// drag, pinch, wheel, tap
const ptr=new Map(); let drag=false, moved=0, pin=0, lastT=0;
function zoomBy(f,x=CW/2,y=CH/2){
  if(aim&&!zoom){ slew=null; if(eye){ eye=false; aimUI(); } look.fov=clamp(look.fov*f,.12,130); store.set('look',look); return; } if(zoom){ const e=cc.ext*f; if(e>cc.max) return unzoom(); cc.ext=clamp(e,cc.min,cc.max); return; }
  if(view==='sky'){ const R0=(Math.min(CW,CH)/2-24)*dome.z, z=clamp(dome.z/f,1,7), k=z/dome.z, ax=(x-CW/2)/R0, ay=(y-CH/2)/R0; dome.x=(ax-(ax-dome.x)*k)/k; dome.y=(ay-(ay-dome.y)*k)/k; dome.z=z; if(z===1) dome.x=dome.y=0; return; }
  if(isFlat()){ const F=flat[view], b=flatFrame(F).z*PX, lon=F.x+(x-CW/2)/b, lat=F.y-(y-CH/2)/b; F.z=clamp(F.z/f,1,14); const c=flatFrame(F).z*PX; F.x=S.mod(lon-(x-CW/2)/c+180,360)-180; F.y=lat+(y-CH/2)/c; return; }
  const c=cams[camKey()]; c.ext=clamp((c.tExt||c.ext)*f,c.min,c.max); c.tExt=null;
}
art.addEventListener('pointerdown',e=>{ try{art.setPointerCapture(e.pointerId);}catch(_){} ptr.set(e.pointerId,[e.clientX,e.clientY]); drag=true; if(ptr.size===1) moved=0; if(ptr.size===2){ const [a,b]=[...ptr.values()]; pin=Math.hypot(a[0]-b[0],a[1]-b[1]); moved=99; } });
art.addEventListener('pointermove',e=>{ const p=ptr.get(e.pointerId); if(!p){ const n=near(e); art.style.cursor=zoom?'grab':setSpot?'crosshair':n?'pointer':'grab'; return; } const dx=e.clientX-p[0],dy=e.clientY-p[1]; ptr.set(e.pointerId,[e.clientX,e.clientY]); moved+=Math.abs(dx)+Math.abs(dy); if(moved<5) return;
  if(ptr.size===2){ const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),r=art.getBoundingClientRect(); if(pin) zoomBy(pin/d,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top); pin=d; return; }
  if(aim&&!zoom){ if(sens.live){ if(sens.cal==='drag'){ north.shift(-dx*look.fov/2/Math.min(CW/2,CH*.36)); sens.yaw=north.offset; } return; } slew=null; const hf=Math.min(CW/2,CH*(phone()?.36:.44)), k=look.fov/2/hf; look.az=S.mod(look.az-dx*k/Math.max(.2,Math.cos(look.alt*D2R)),360); look.alt=clamp(look.alt+dy*k,-89,89); clearTimeout(look.s); look.s=setTimeout(()=>store.set('look',{az:look.az,alt:look.alt,fov:look.fov}),400); return; } if(zoom){ cc.user=true; const k=.4; cc.az-=dx*k; cc.el=clamp(cc.el+dy*k,-88,88); cc.vaz=-dx*k*18; cc.vel=dy*k*18; return; } if(follow&&view==='earth') unfollow();
  if(view==='sky'){ if(dome.z>1){ const R=(Math.min(CW,CH)/2-24)*dome.z; dome.x=clamp(dome.x+dx/R,-1,1); dome.y=clamp(dome.y+dy/R,-1,1); } }
  else if(isFlat()){ const F=flat[view],z=flatFrame(F).z*PX; F.x=S.mod(F.x-dx/z+180,360)-180; F.y+=dy/z; }
  else { const c=cams[camKey()],k=Math.min(.4,150/Math.min(CW,CH)); c.az-=dx*k; c.el=clamp(c.el+dy*k,-90,90); c.vaz=-dx*k*22; c.vel=dy*k*22; } });
const near=e=>{ const r=art.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top; let b=null,m=1e9; const R=e.pointerType==='touch'?30:16; for(const h of hits){ const d=Math.max(0,Math.hypot(h.x-x,h.y-y)-(h.r||0)); if(d<R&&d-h.pri*1.200<m){ m=d-h.pri*1.200; b=h; } } return b; };
const up=e=>{ if(!ptr.delete(e.pointerId)) return; if(ptr.size<2) pin=0; if(!ptr.size) drag=false; if(moved>=5||e.type==='pointercancel'||ptr.size) return;
  const h=near(e), n=performance.now(); if(setSpot&&view==='earth'&&eFlat){ const r=art.getBoundingClientRect(),F=flat.earth,z=flatFrame(F).z*PX,la=F.y-(e.clientY-r.top-CH/2)/z,lo=wrap180(F.x+(e.clientX-r.left-CW/2)/z); setSpot=false; setHere('My spot',+clamp(la,-90,90).toFixed(2),+lo.toFixed(2)); tools(); notes(); return; }
  if(zoom) return; if(aim){ if(sens.cal) return; $('f-res').hidden=true; if(h) h.id===sel?zoomTo(h.id):target(h.id); lastT=n; return; } if(h){ if(h.id===sel&&n-lastT<450&&view==='solar'&&!inner&&C.MOONS.some(m=>m[0]===h.id)){ enter(h.id); } else { if(query){ query=''; $('q').value=''; } if(view==='sky') pick(h.id); else zoomTo(h.id); } } lastT=n; };
art.addEventListener('pointerup',up); art.addEventListener('pointercancel',up);
art.addEventListener('wheel',e=>{ e.preventDefault(); const r=art.getBoundingClientRect(); zoomBy(Math.exp(clamp(e.deltaY,-120,120)*.0018),e.clientX-r.left,e.clientY-r.top); },{passive:false});
$('zin').onclick=()=>zoomBy(.72); $('zout').onclick=()=>zoomBy(1.39);
$('zfit').onclick=()=>{ if(aim&&!zoom){ slew=null; eye=false; look.fov=75; look.alt=Math.max(look.alt,25); aimUI(); return; } if(zoom){ cc.ext=1.25; cc.el=16; cc.user=false; zRef.real=performance.now(); return; } unfollow(); const k=camKey(),c=cams[k]; if(view==='sky'){ dome.z=1; dome.x=dome.y=0; return; } if(isFlat()){ const f=flat[view]; f.set=0; f.y=0; fitFlat(view); return; } Object.assign(c,{az:{solar:-20,deep:28,moons:0,earth:c.az,worlds:90,stars:30,galaxy:20}[k],el:{solar:58,deep:22,moons:36,earth:22,worlds:12,stars:34,galaxy:62}[k],on:'sun'}); preset(c,k==='moons'?c.def:k==='solar'?(logScale?3.9:35):{deep:195,earth:9800,worlds:1.18,stars:13.5,galaxy:58}[k]); tools(); };
$('zaim').onclick=()=>goAim();
$('aim').onclick=async e=>{ const r=e.target.closest('#f-res [data-id]'); if(r) return target(r.dataset.id); const b=e.target.closest('[data-m]'); if(!b) return; const m=b.dataset.m;
  if(m==='dome'){ domeOn=true; stopAim(); return; } if(m==='more'){ more=!more; if(!more) eye=false; return aimUI(); } if(m==='there') return takeThere(); if(m==='tonight'||m==='now'){ if(m==='now'){ T.live=true; T.k=0; } else { const N=night(); T.live=false; T.k=0; T.jd=N.length?N[Math.floor(N.length*.12)]:T.jd; } riseKey=cellKey=''; card(); lastList=0; return aimUI(); } if(m==='start'){ sens.ask='wait'; startSensors(); } if(m==='stop'){ stopSensors(); sens.ask='off'; }
  if(m==='tour') return window.GUIDE.begin(); if(m==='tune-x'){ auto.sweep=3; sweepUI(performance.now()); return aimUI(); } if(m==='auto-y'){ const id=auto.ask; auto.ask=null; if(id) autoBegin(id); return; } if(m==='auto-n'){ auto.ask=null; auto.cam=0; store.set('autocam',0); return say4('Fine. It will tune itself from the way you turn. SETUP can change that.',6000); }
  if(m==='cal'){ sens.cal='menu'; sens.msg=''; } if(m==='cal-x') return calEnd(); if(m==='cal-go') return calStart(b.dataset.id); if(m==='cal-shadow'){ camOff(); sens.cal='shadow'; sens.msg=''; } if(m==='cal-north'){ sens.cal='north'; sens.msg=''; } if(m==='cal-set') return calSet(); if(m==='cal-done'){ north.fix(north.offset,2,performance.now()/1000); return calEnd('Lined up by hand.'); } if(m==='ar') return arToggle(); if(m==='saw') return window.ORRERY.saw&&window.ORRERY.saw(sel); if(m==='snap') return savePicture();
  if(m==='cal-drag'){ sens.rough=false; sens.cal='drag'; sens.msg=''; } if(m==='cal-place'){ calEnd(); skyTab='place'; locate(); chips(); list(); sheet(true); $('chips').scrollIntoView({block:'center'}); return; }
  if(m==='scope'){ scope=(scope+1)%SCOPES.length; store.set('scope',scope); if(!scope) eye=false; else if(look.fov>tfov()*9||look.fov<tfov()*1.3) look.fov=clamp(tfov()*5,1,75); } if(m==='eye') eye=!eye;
  aimUI(); };
$('f-q').oninput=e=>findBar(e.target.value); $('f-q').onfocus=e=>{ if(e.target.value) findBar(e.target.value); };
$('f-q').onkeydown=e=>{ const r=[...$('f-res').querySelectorAll('button')]; if(e.key==='Enter'&&r[0]) target(r[0].dataset.id); if(e.key==='Escape'){ e.target.value=''; $('f-res').hidden=true; e.target.blur(); } if(e.key==='ArrowDown'&&r[0]){ e.preventDefault(); r[0].focus(); } };
$('f-res').onkeydown=e=>{ const n=e.key==='ArrowDown'?e.target.nextElementSibling:e.key==='ArrowUp'?e.target.previousElementSibling||$('f-q'):null; if(n){ e.preventDefault(); n.focus(); } };
function skyPanel(){ if(skyTab==='place') return placeForm()+(navigator.geolocation?'<div class="row"><button id="geo" class="go">USE MY LOCATION</button></div>':'')+'<p style="padding:6px 0;color:var(--dim)">'+(locMsg||'Pick a town, or type your latitude and longitude. It is kept on this device only.')+'</p>';
  if(skyTab==='layers') return '<p style="padding:6px 0;color:var(--dim)">Zoom in for more. The narrower the view, the fainter the stars and galaxies it shows.</p>';
  const f=(k,l,v)=>`<label style="display:grid;grid-template-columns:1fr 110px;align-items:center;gap:10px;padding:5px 0"><span>${l}</span><input id="t-${k}" inputmode="decimal" value="${v}"></label>`, mg=tel.fl/tel.ep;
  return `<h3>MY TELESCOPE</h3>${f('fl','Telescope focal length, mm',tel.fl)}${f('ep','Eyepiece, mm',tel.ep)}${f('af','Eyepiece field, degrees',tel.af)}<label style="display:grid;grid-template-columns:1fr 170px;align-items:center;gap:10px;padding:5px 0"><span>View is</span><select id="t-flip"><option value="normal">Upright</option><option value="mirror">Mirrored</option><option value="down">Upside down</option></select></label><p id="t-out" style="color:var(--gold);padding:6px 0">${mg.toFixed(0)}\u00d7 magnification, ${(tel.af/mg).toFixed(2)}\u00b0 of sky in view.</p>`+
  `<h3>FINDING THINGS WITH IT</h3><p style="padding:8px 0">1. Search for a target and press TAKE ME THERE. The gold ring is what you would see in your binoculars or eyepiece; press the RING button to change it.</p><p style="padding:8px 0">2. Find the START star by eye, then follow the gold line from it. EYEPIECE VIEW shows what to expect when you arrive.</p><p style="padding:8px 0">3. With a phone, turn the compass on and strap the phone flat along the telescope tube with its back facing the sky. Press MORE, then ALIGN BY HAND, choose the Moon or a bright star, centre it in the eyepiece, then press SET. After that the phone steers the telescope. A phone is good to a degree or two, so finish with your lowest-power eyepiece.</p>`; }
function bindSky(){ if($('t-flip')){ $('t-flip').value=tel.flip; const up=()=>{ const g=k=>parseFloat($('t-'+k).value), v={fl:g('fl'),ep:g('ep'),af:g('af')}; if(v.fl>50&&v.fl<20000&&v.ep>1&&v.ep<80&&v.af>10&&v.af<130){ Object.assign(tel,v,{flip:$('t-flip').value}); store.set('tel',tel); scope=3; store.set('scope',3); const m=tel.fl/tel.ep; $('t-out').textContent=m.toFixed(0)+'\u00d7 magnification, '+(tel.af/m).toFixed(2)+'\u00b0 of sky in view.'; aimUI(); } else $('t-out').textContent='Check those numbers.'; }; for(const k of['fl','ep','af','flip']) $('t-'+k).onchange=up; }
  if($('geo')) $('geo').onclick=()=>{ locate(); list(); }; }
addEventListener('keydown',e=>{ if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const k=e.key; if(k==='Escape'){ if(zoom) unzoom(); else if(eye){ eye=false; aimUI(); } return; } if(k>='1'&&k<='9') go(['tonight','sky','solar','deep','earth','worlds','stars','photos','log'][+k-1]); else if(page&&!zoom) return; else if(k==='+'||k==='=') zoomBy(.8); else if(k==='-') zoomBy(1.25); else if(k===' '&&e.target.tagName!=='BUTTON'){ e.preventDefault(); $('rate').click(); } else if(k==='ArrowRight'&&!e.target.closest('#tabs')) $('tfwd').click(); else if(k==='ArrowLeft'&&!e.target.closest('#tabs')) $('tback').click(); else if(k==='/'){ e.preventDefault(); $(aim&&!zoom?'f-q':'q').focus(); } });

// the tiny window
const RACE=['v1','v2','p10','p11','nh','3i','2i','1i','s25544','moon'];
$('m-next').onclick=()=>{ sel=RACE[(RACE.indexOf(sel)+1)%RACE.length]; const v=sel==='s25544'?'earth':sel==='moon'?'solar':'deep'; if(v!==view){ const k=sel; go(v); sel=k; } if(sel==='moon') { enter('earth'); sel='moon'; } if(v==='earth') pick(sel); };

// ---- the opening screen: shown once, one button, no homework ------------------------------------
const hasCompass=()=>!!window.DeviceOrientationEvent&&matchMedia('(pointer:coarse)').matches;
const NEED={motion:['MOTION','So the sky turns when you turn. The compass calibrates itself.'],place:['LOCATION','The sky is different from every place. It stays on this device.'],cam:['CAMERA','Optional. It lines itself up when it sees the Sun or Moon. No picture is ever kept or sent.']};
function introUI(phase){ const ph=hasCompass(), mark={ok:'YES',no:'NO',wait:'\u2026'}, rows=(ph?['motion','place','cam']:['place']).filter(k=>phase!=='failed'||introSt[k]==='no'&&k!=='cam');
  $('intro').innerHTML=`<div><p class="brand">ORRERY</p><h2 id="i-h">${phase==='failed'?'ALMOST THERE':ph?'HOLD IT UP TO THE SKY':'THE WHOLE SKY, FROM WHERE YOU ARE'}</h2><p>${phase==='failed'?'Everything still works, with one difference:':ph?'It names what you are looking at and points you to 30,000 things you have not found yet.':'What is up tonight, when to look, and 30,000 things to find.'}</p>`+
   `<ul>${rows.map(k=>`<li><b>${NEED[k][0]}</b>${introSt[k]?`<em class="${introSt[k]}">${mark[introSt[k]]}</em>`:''}<span>${phase!=='failed'?NEED[k][1]:k==='motion'?(sens.ask==='denied'?'Motion was refused, so drag to look around. To change it, close the app, open it again and say yes.':'This device sent no compass readings, so drag to look around.'):(locErr===1?'Location is off for this app. Pick your town under SKY, PLACE.':'It could not find you. Pick your town under SKY, PLACE.')}</span></li>`).join('')}</ul>`+
   `<div class="row">${phase==='asking'?'<p role="status">Say yes when your device asks.</p>':phase==='failed'?'<button data-i="on" class="go">CARRY ON</button>':'<button data-i="go" class="go">START</button><button data-i="skip">JUST LOOK AROUND</button>'}</div></div>`;
  $('intro').hidden=false; const b=$('intro').querySelector('.go'); if(b) b.focus({preventScroll:true}); }
function introClose(){ intro=false; $('intro').hidden=true; store.set('intro',1); }
async function introGo(){ const ph=hasCompass(), nap=ms=>new Promise(f=>setTimeout(f,ms)); introSt.motion=ph?'wait':''; introSt.place=''; let asked=null;
  if(ph){ sens.ask='wait'; asked=startSensors(); } introUI('asking'); // the phone only shows the motion question if it is asked during the tap itself
  if(ph){ await asked; for(let i=0;i<30&&!sens.live&&sens.ask==='wait';i++) await nap(100); introSt.motion=sens.live?'ok':'no'; }
  if(placeMode==='manual') introSt.place='ok'; else { introSt.place='wait'; introUI('asking'); introSt.place=await locate()?'ok':'no'; }
  if(introSt.motion==='ok'&&auto.on&&auto.cam===null){ introSt.cam='wait'; introUI('asking'); const ok=await camOn(); camOff(); auto.cam=ok?1:0; store.set('autocam',auto.cam); introSt.cam=ok?'ok':'no'; }
  if(introSt.motion==='no'||introSt.place==='no') return introUI('failed'); introUI('asking'); await nap(400); introOn(); }
function introOn(){ introClose(); if(sens.live&&page!=='review') goAim(); else go(page||'tonight'); if(window.PAGES) window.PAGES.ready(); }
$('intro').onclick=e=>{ const b=e.target.closest('[data-i]'); if(!b) return; const k=b.dataset.i; if(k==='go') introGo(); if(k==='on') introOn(); if(k==='skip') introClose(); };
if(!store.get('intro',0)&&(hasCompass()||placeMode==='auto')){ intro=true; introUI(); }

window.ORRERY={auto,autoSet,autoForget,did,middle,near,decl,need:o=>need(o)||'',visit(name,lat,lon){ here={name,lat,lon}; passKey=nightKey=bestKey=riseKey=cellKey=''; if(!page) list(); },placeTab(){ skyTab='place'; chips(); list(); sheet(true); },setTime,jd,look0,here0:()=>here,knowPlace,locate,placeForm,bindPlace,best,bestTonight,night,passHTML,css,kcol,pack,GAS,SKIN,TEX,moonNow,savePicture,startSensors,stopSensors,pointed,sure,north,watch,CAL,phone,stamp,clock,dm,hasCompass,rises,skyTable:{get tab(){return skyTab;}},tickPage(f){ pageTick=f; },resize,get page(){return page;},get view(){return view;},get zoomed(){return zoom;},rect:()=>stage.getBoundingClientRect(),SL,get chunky(){return chunky;},set chunky(v){ chunky=v; store.set('chunky',v); resize(); },calBodies,DEEP,look,whereIs,target,takeThere,conAt,findBar,best,subject,title,zoomTo,unzoom,goAim,onTilt,sens,setHere,aimUI,esc,store,O,S,C,dist,light,fromEarth,refresh(){ passKey=''; orbCache={}; if(!setup){ card(); list(); } chips(); notes(); },get here(){return here;},get sel(){return sel;},go,pick,cams,T,set(k){ sel=k; }};
new ResizeObserver(()=>{ resize(); }).observe(stage); resize();
// an iPhone only lets the compass start during a tap, so once it has been allowed, any tap that ends in the sky will do
document.addEventListener('click',e=>{ if(aim&&!sens.live&&store.get('moved',0)&&typeof (window.DeviceOrientationEvent||{}).requestPermission==='function'&&!(e.target.closest&&e.target.closest('[data-m=start]'))&&!intro) startSensors(true,true); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(camStream) sens.cal==='aim'?calEnd():(camOff(),aimUI()); } else if(sens.live){ north.lost(); sens.g=null; } }); // the gyro may have drifted or restarted while the app was away
let BOOT; { const h=location.hash.slice(1); view=''; cams.solar.ext=lg(32)*1.06; BOOT=()=>{ if(window.REVIEW&&window.REVIEW.take(h)){ intro=false; $('intro').hidden=true; go('review'); } else go(h==='point'||h==='maps'||PAGES.includes(h)||VIEWS.some(v=>v[0]===h)?h:'tonight'); requestAnimationFrame(frame); }; }
document.fonts&&document.fonts.ready.then(()=>{dirty=true;});
window.ORRERY.start=()=>BOOT();
})();
