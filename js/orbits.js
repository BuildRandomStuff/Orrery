// =====================================================================
// ORRERY · where things are. Pure maths, no drawing.
// Planets, the Moon and Jupiter's big moons: Astronomy Engine (Don Cross, MIT), good to about an arcminute
// for centuries either way. Everything else: two-body orbits.
// Frames: heliocentric ecliptic J2000 in AU unless a name says otherwise.
// =====================================================================
(root => {
root.SKY = (() => {
const C = root.CAT, D2R = Math.PI/180, TAU = Math.PI*2;
const AU = 149597870.7, LIGHT = 299792.458, K = 0.01720209895, EPS = 23.43928*D2R;
const jdNow = () => Date.now()/864e5 + 2440587.5;
const jdDate = jd => new Date(Math.round((jd-2440587.5)*864e5));
const mod = (x,m) => ((x%m)+m)%m;
const len = v => Math.hypot(v[0],v[1],v[2]);
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm = v => { const l=len(v)||1; return [v[0]/l,v[1]/l,v[2]/l]; };
const toEq = v => [v[0], v[1]*Math.cos(EPS)-v[2]*Math.sin(EPS), v[1]*Math.sin(EPS)+v[2]*Math.cos(EPS)];
const toEc = v => [v[0], v[1]*Math.cos(EPS)+v[2]*Math.sin(EPS), -v[1]*Math.sin(EPS)+v[2]*Math.cos(EPS)];
const radec = v => { const l=len(v); return [mod(Math.atan2(v[1],v[0])/D2R,360), Math.asin(v[2]/l)/D2R]; };
const fromRD = (ra,de,r=1) => { const a=ra*D2R,d=de*D2R; return [r*Math.cos(d)*Math.cos(a), r*Math.cos(d)*Math.sin(a), r*Math.sin(d)]; };

function solveE(M,e){ // elliptical, radians
  M = mod(M+Math.PI,TAU)-Math.PI;
  let E = e>0.8 ? Math.PI*Math.sign(M||1) : M;
  for(let k=0;k<40;k++){ const d=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E)); E-=d; if(Math.abs(d)<1e-10) break; }
  return E;
}
function solveH(M,e){ // hyperbolic
  let H = Math.asinh(M/e);
  for(let k=0;k<60;k++){ const d=(e*Math.sinh(H)-H-M)/(e*Math.cosh(H)-1); H-=d; if(Math.abs(d)<1e-10) break; }
  return H;
}
function basis(i,node,w){ // orbital plane axes P (to periapsis) and Q
  const ci=Math.cos(i*D2R),si=Math.sin(i*D2R),co=Math.cos(node*D2R),so=Math.sin(node*D2R),cw=Math.cos(w*D2R),sw=Math.sin(w*D2R);
  return [[co*cw-so*sw*ci, so*cw+co*sw*ci, sw*si],[-co*sw-so*cw*ci, -so*sw+co*cw*ci, cw*si]];
}
const lin = (B,x,y) => [B[0][0]*x+B[1][0]*y, B[0][1]*x+B[1][1]*y, B[0][2]*x+B[1][2]*y];

// One orbit about the Sun given e, q, i, node, w, Tp
function orbitQ(e,q,i,node,w,tp){
  const B=basis(i,node,w), a=q/Math.abs(1-e), n=K/Math.pow(a,1.5);
  const at = E => e<1 ? lin(B,a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E)) : lin(B,a*(e-Math.cosh(E)),a*Math.sqrt(e*e-1)*Math.sinh(E));
  const anom = t => e<1 ? solveE(n*(t-tp),e) : solveH(n*(t-tp),e);
  return {e,a,q,at,anom,pos:t=>at(anom(t)),period:e<1?TAU/n:0};
}
function planetEl(p,t){
  const c=(t-2451545)/36525, a=p[2]+p[8]*c, e=p[3]+p[9]*c, i=p[4]+p[10]*c, L=p[5]+p[11]*c, lp=p[6]+p[12]*c, nd=p[7]+p[13]*c;
  return {a,e,B:basis(i,nd,lp-nd),M:(L-lp)*D2R};
}
function planetPos(p,t){ const o=planetEl(p,t), E=solveE(o.M,o.e); return lin(o.B,o.a*(Math.cos(E)-o.e),o.a*Math.sqrt(1-o.e*o.e)*Math.sin(E)); }

const Eng=root.Astronomy, BODY={mercury:'Mercury',venus:'Venus',earth:'Earth',mars:'Mars',jupiter:'Jupiter',saturn:'Saturn',uranus:'Uranus',neptune:'Neptune'};
const when=t=>new Eng.AstroTime(t-2451545);
const memo=(f,n=48)=>{ const m=new Map(); return t=>{ let v=m.get(t); if(v===undefined){ v=f(t); if(m.size>=n) m.delete(m.keys().next().value); m.set(t,v); } return v; }; }; // the same instant is asked for many times in a frame
const fine=id=>memo(t=>{ const v=Eng.HelioVector(BODY[id],when(t)); return toEc([v.x,v.y,v.z]); });

// The Moon, geocentric km. The rough one is quick enough for drawing a whole orbit.
function moonRough(t){
  const T=(t-2451545)/36525, s=x=>Math.sin(x*D2R), c=x=>Math.cos(x*D2R);
  const L=218.3164477+481267.88123421*T, D=297.8501921+445267.1114034*T, M=357.5291092+35999.0502909*T, m=134.9633964+477198.8675055*T, F=93.2720950+483202.0175233*T;
  const lon=L-1.396971*T+6.288774*s(m)+1.274027*s(2*D-m)+0.658314*s(2*D)+0.213618*s(2*m)-0.185116*s(M)-0.114332*s(2*F)+0.058793*s(2*D-2*m)+0.057066*s(2*D-M-m)+0.053322*s(2*D+m)+0.045758*s(2*D-M)-0.040923*s(M-m)-0.034720*s(D)-0.030383*s(M+m);
  const lat=5.128122*s(F)+0.280602*s(m+F)+0.277693*s(m-F)+0.173237*s(2*D-F)+0.055413*s(2*D-m+F)+0.046271*s(2*D-m-F)+0.032573*s(2*D+F);
  const r=385000.56-20905.355*c(m)-3699.111*c(2*D-m)-2955.968*c(2*D)-569.925*c(2*m)+246.158*c(2*D-2*m)-204.586*c(2*D-M)-170.733*c(2*D+m)-152.138*c(2*D-M-m);
  return [r*c(lat)*c(lon), r*c(lat)*s(lon), r*s(lat)];
}

const moonGeo=memo(t=>{ const v=Eng.GeoMoon(when(t)); return toEc([v.x*AU,v.y*AU,v.z*AU]); });

const O = {}, ORDER = [];
const add = o => { O[o.id]=o; ORDER.push(o.id); return o; };
add({id:'sun',name:'THE SUN',kind:'star',col:19,tag:'STAR',rk:695700,txt:'Everything on this map falls around it. Light needs just over eight minutes to reach us from here.',pos:()=>[0,0,0]});
for(const p of C.PLANETS){
  const T=C.PTXT[p[0]];
  add({id:p[0],name:p[1],kind:'planet',col:p[15],rk:p[14],tag:T[0],txt:T[1],el:p,pos:fine(p[0]),rough:t=>planetPos(p,t)});
}

for(const s of C.SMALL){
  const orb=orbitQ(s[3],s[4],s[5],s[6],s[7],s[8]);
  add({id:s[0],name:s[1],kind:s[2],col:{visitor:2,dwarf:17,asteroid:4,comet:3}[s[2]],rk:s[9],tag:s[10],txt:s[11],valid:s[12],orb,pos:orb.pos});
}
{ // hundreds more asteroids and comets; drawn as plain dots
  const nm=x=>x.toUpperCase().replace(/[^A-Z0-9]/g,''), had=ORDER.map(i=>nm(O[i].name)), day=t=>jdDate(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  for(const l of (root.XMINOR||'').split('\n')){ const r=l.split('|'); if(r.length<9) continue; const nice=r[0].replace(/ \(20\d\d\)$/,'').replace('SidingSpring','Siding Spring'), bare=nm(nice.replace(/^\d+ /,'')), com=r[1]==='comet'; if(had.some(h=>h===nm(nice)||h===bare||(com&&/^\d+P/.test(nice)&&h.startsWith(nice.match(/^\d+P/)[0])))||/^141P-/.test(nice)) continue; had.push(nm(nice)); if(!com) had.push(bare);
    const f=r.slice(2,8).map(Number); if(!f.every(isFinite)||f[1]<=0||Math.abs(f[0]-1)<1e-6) continue; const orb=orbitQ(...f), tno=!com&&r[1]!=='asteroid', H=+r[8], big=r[9]?+r[9]*2:r[8]!==''?Math.round(3552*Math.pow(10,-H/5)):0;
    add({id:'m:'+bare.toLowerCase()+(com?'c':''),minor:1,name:nice.toUpperCase(),kind:com?'comet':tno?'dwarf':'asteroid',col:com?3:tno?17:4,rk:r[9]?+r[9]:undefined,tag:com?'COMET':tno?'ICY WORLD PAST NEPTUNE':'ASTEROID',
      txt:com?(f[0]<1?'Rounds the Sun about every '+(orb.period/365.25).toFixed(orb.period<36525?1:0)+' years. ':'On its way out for good. ')+'Closest to the Sun on '+day(f[5])+', at '+f[1].toFixed(2)+' times Earth\u2019s distance.':big?'About '+(big<2?'one kilometre':big.toLocaleString('en-US')+' km')+' across'+(r[9]?'.':', judging by how bright it looks.'):'',valid:com?[f[5]-1460,f[5]+1460]:undefined,orb,pos:orb.pos}); } }
for(const p of C.PROBES){
  const pts=p.s.split(';').map(r=>r.split(',').map(Number)).map(r=>[r[0]+2440000,r[1],r[2],r[3]]);
  const st=p.st; pts.push([C.SNAP,st[0],st[1],st[2]]);
  const o=add({id:p.id,name:p.name,kind:'probe',col:1,tag:p.tag,txt:p.txt,ahead:p.ahead,launch:p.launch,status:p.status,pts,st:st.slice(),ep:C.SNAP,valid:[pts[0][0],2470000]});
  o.pos = t => {
    const e=o.ep, S=o.st, P=o.pts;
    if(t>=e-1461) return [S[0]+S[3]*(t-e),S[1]+S[4]*(t-e),S[2]+S[5]*(t-e)];
    if(t<=P[0][0]) return P[0].slice(1);
    let k=1; while(k<P.length-1&&P[k][0]<t) k++;
    const a=P[k-1],b=P[k],f=Math.min(1,(t-a[0])/(b[0]-a[0]));
    return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[3]+(b[3]-a[3])*f];
  };
}
for(const c of C.CRAFT){
  const o=add({id:c[0],name:c[1],kind:'craft',col:3,hz:c[2],tag:c[9],launch:c[10],status:c[11],txt:c[12]});
  o.set=(e,q,i,n,w,tp,ep)=>{ o.orb=orbitQ(e,q,i,n,w,tp); o.pos=o.orb.pos; o.valid=[ep-45,ep+300]; };
  o.set(c[3],c[4],c[5],c[6],c[7],c[8],C.SNAP);
}
for(const m of C.MOONS){
  const [host,id,name,e,a,i,nd,w,ma,n,rk,txt]=m, B=basis(i,nd,w);
  const kep = id==='moon' ? moonRough : t => { const E=solveE((ma+n*(t-C.SNAP))*D2R,e); return lin(B,a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E)); };
  const rel = id==='moon' ? moonGeo : ['io','europa','ganymede','callisto'].includes(id) ? memo(t=>{ const v=Eng.JupiterMoons(when(t))[id]; return toEc([v.x*AU,v.y*AU,v.z*AU]); }) : kep;
  const o=add({id,name,kind:'moon',col:4,host,rk,a,rel,kep,B,period:360/n,tag:'MOON OF '+(O[host]?O[host].name:''),txt});
  o.pos = t => { const h=O[host].pos(t), r=rel(t); return [h[0]+r[0]/AU,h[1]+r[1]/AU,h[2]+r[2]/AU]; };
}
for(const p of C.PARKED){
  const [id,name,host,tag,launch,txt]=p, l=host==='L1'?0.99:host==='L2'?1.01:0;
  add({id,name,kind:'parked',col:3,host:l?'earth':host,lp:l,tag,launch,txt,status:l?'AT SUN\u2013EARTH '+host:'AT '+O[host].name,
    pos:l?t=>O.earth.pos(t).map(v=>v*l):t=>O[host].pos(t)});
}

// ---- satellites -------------------------------------------------------
const MU=398600.4418, RE=6378.137, J2=0.00108263;
let SATS=[]; const SBY={};
function mkSat(g,name,no,inc,node,e,w,ma,n,ep,nd=0,src=''){
  const v=[inc,node,e,w,ma,n,ep,nd].map(Number); if(!v.every(isFinite)||v[5]<=0||v[2]<0||v[2]>=1) return null;
  const a=Math.cbrt(MU/Math.pow(v[5]*TAU/86400,2)), p=a*(1-v[2]*v[2]), k=1.5*J2*(RE/p)**2*v[5]*360, ci=Math.cos(v[0]*D2R), si=Math.sin(v[0]*D2R);
  return {id:'s'+no,no:+no,name:String(name).slice(0,40),g,kind:'sat',inc:v[0],node:v[1],e:v[2],w:v[3],ma:v[4],n:v[5],ep:v[6],nd:v[7],a,od:-k*ci,wd:k*(2-2.5*si*si),src};
}
function setGroup(g,list){ SATS=SATS.filter(s=>s.g!==g); const seen=new Set(SATS.map(s=>s.id)); for(const s of list) if(s&&!seen.has(s.id)){ seen.add(s.id); SATS.push(s); }
  for(const k in SBY) delete SBY[k]; for(const s of SATS) SBY[s.id]=s; }
{ const by={}; for(const r of C.SATS.split('\n')){ const f=r.split(','); (by[f[0]]=by[f[0]]||[]).push(mkSat(f[0],f[1],f[2],f[3],f[4],f[5],f[6],f[7],f[8],C.SNAP)); } for(const g in by) setGroup(g,by[g]); }
function satPos(s,t,out){ // ECI km, mean elements with the J2 drift
  const d=t-s.ep, E=solveE((s.ma+360*(s.n*d+s.nd*d*d))*D2R,s.e), x=s.a*(Math.cos(E)-s.e), y=s.a*Math.sqrt(1-s.e*s.e)*Math.sin(E);
  const o=(s.node+s.od*d)*D2R, w=(s.w+s.wd*d)*D2R, ci=Math.cos(s.inc*D2R), si=Math.sin(s.inc*D2R), co=Math.cos(o),so=Math.sin(o),cw=Math.cos(w),sw=Math.sin(w);
  out=out||[0,0,0];
  out[0]=(co*cw-so*sw*ci)*x+(-co*sw-so*cw*ci)*y; out[1]=(so*cw+co*sw*ci)*x+(-so*sw+co*cw*ci)*y; out[2]=sw*si*x+cw*si*y; return out;
}
const gmst = t => mod(280.46061837+360.98564736629*(t-2451545),360);
const subPoint = (p,t) => { const l=len(p); return [Math.asin(p[2]/l)/D2R, mod(Math.atan2(p[1],p[0])/D2R-gmst(t)+180,360)-180, l-RE]; };
function parseTLE(text,g,keep){
  const L=String(text).split(/\r?\n/), out=[]; let c=0;
  for(let i=0;i<L.length-1;i++){
    if(L[i][0]!=='1'||L[i+1][0]!=='2'||L[i].length<63||L[i+1].length<63) continue;
    const a=L[i],b=L[i+1],nm=(i&&!/^[12] /.test(L[i-1])?L[i-1].replace(/^0 /,''):'').trim()||'OBJECT '+a.slice(2,7);
    if(keep&&!keep(nm,c++)) continue;
    const yy=+a.slice(18,20), ep=Date.UTC(yy<57?2000+yy:1900+yy,0,1)/864e5+2440587.5+(+a.slice(20,32))-1;
    out.push([g,nm.replace(/,/g,' '),a.slice(2,7).trim(),b.slice(8,16).trim(),b.slice(17,25).trim(),'0.'+b.slice(26,33).trim(),b.slice(34,42).trim(),b.slice(43,51).trim(),b.slice(52,63).trim(),ep.toFixed(5),+a.slice(33,43)||0].join(','));
  }
  return out;
}
const loadRows = (g,rows) => { const l=rows.map(r=>{ const f=String(r).split(','); return mkSat(g,f[1],f[2],f[3],f[4],f[5],f[6],f[7],f[8],f[9]||C.SNAP,f[10]||0,'live'); }).filter(Boolean); if(l.length) setGroup(g,l); return l.length; };

// ---- looking up from the ground --------------------------------------
function altaz(ra,de,lat,lon,t){ const H=(gmst(t)+lon-ra)*D2R,d=de*D2R,f=lat*D2R; const alt=Math.asin(Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(H));
  const az=Math.atan2(-Math.cos(d)*Math.sin(H), Math.sin(d)*Math.cos(f)-Math.cos(d)*Math.cos(H)*Math.sin(f)); return [alt/D2R,mod(az/D2R,360)]; }
function observer(lat,lon,t){ const f=lat*D2R, th=(gmst(t)+lon)*D2R, C1=1/Math.sqrt(1-0.00669438*Math.sin(f)**2); return [RE*C1*Math.cos(f)*Math.cos(th),RE*C1*Math.cos(f)*Math.sin(th),RE*C1*0.99330562*Math.sin(f)]; }
function satLook(s,lat,lon,t,sun){ const p=satPos(s,t), o=observer(lat,lon,t), d=sub(p,o), rd=radec(d), aa=altaz(rd[0],rd[1],lat,lon,t);
  const k=dot(p,sun), lit=k>0||Math.sqrt(Math.max(0,dot(p,p)-k*k))>RE; return {alt:aa[0],az:aa[1],range:len(d),lit}; }
const sunEq = memo(t => { const e=O.earth.pos(t); return nrm(toEq([-e[0],-e[1],-e[2]])); });
const sunRough = t => { const e=O.earth.rough(t); return nrm(toEq([-e[0],-e[1],-e[2]])); };
function passes(s,lat,lon,t0,days){
  const out=[]; let cur=null; const step=20/86400;
  for(let t=t0;t<t0+days;t+=step){
    const sun=sunRough(t), rd=radec(sun), sa=altaz(rd[0],rd[1],lat,lon,t)[0];
    if(sa>-5){ if(cur){out.push(cur);cur=null;} t+=step*8; continue; }
    const l=satLook(s,lat,lon,t,sun);
    if(l.alt>10&&l.lit){ if(!cur) cur={s,t,az:l.az,max:l.alt,end:t}; cur.end=t; cur.endAz=l.az; if(l.alt>cur.max) cur.max=l.alt; }
    else if(cur){ out.push(cur); cur=null; }
    if(l.alt<-20) t+=step*5;
  }
  return out.filter(p=>p.end-p.t>40/86400&&p.max>15);
}
return {D2R,TAU,AU,LIGHT,RE,O,ORDER,jdNow,jdDate,mod,len,sub,dot,cross,nrm,toEq,toEc,radec,fromRD,planetEl,lin,orbitQ,moonGeo,solveE,basis,Eng,when,
  get SATS(){return SATS;},SBY,satPos,gmst,subPoint,parseTLE,loadRows,altaz,satLook,sunEq,passes,observer};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=root.SKY;
})(typeof window!=='undefined'?window:globalThis);
