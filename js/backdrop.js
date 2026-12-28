// =====================================================================
// ORRERY · what lies behind everything: the Milky Way, twilight, moonlight and
// the ground. Drawn by the graphics chip on its own low-resolution canvas under
// the art, then dithered to a few levels so it belongs with the rest.
// If WebGL is missing, make() returns null and the app falls back to flat tones.
// =====================================================================
window.BACKDROP = (() => {
const VERT = 'attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }';
const FRAG = `precision highp float;
uniform vec2 uC; uniform float uH,uK,uProj,uWay,uSky,uSun,uGlass,uMoonLit,uT,uGain,uDay;
uniform vec3 uR,uU,uF,uLR,uLU,uLF,uSunV,uMoonV; uniform sampler2D uTex;
const float PI=3.14159265;
float hash(float n){ return fract(sin(n)*43758.5453); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(hash(i),hash(i+1.),f); }
float n1w(float x,float w){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(hash(mod(i,w)),hash(mod(i+1.,w)),f); } // meets itself after w steps, so the hills have no seam
float hill(float az,float s,float seed){ return n1w(az*s,360.*s+.0)*.6+n1w(az*s*2.+seed,720.*s)*.28+n1w(az*s*5.+seed*2.,1800.*s)*.12; }
float bayer2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float bayer8(vec2 a){ return (bayer2(a*.25)*.25+bayer2(a*.5))*.25+bayer2(a); }
void main(){
  vec2 s=vec2(gl_FragCoord.x,uH-gl_FragCoord.y); vec2 q=vec2(s.x-uC.x,uC.y-s.y)/uK; vec3 e,l;
  if(uProj<.5){ float m=dot(q,q),a=(1.-m)/(1.+m),b=2./(1.+m); e=a*uF+b*(q.x*uR+q.y*uU); l=a*uLF+b*(q.x*uLR+q.y*uLU); }
  else { e=normalize(uF+q.x*uR+q.y*uU); l=vec3(0.,0.,1.); }
  vec3 c=vec3(0.);
  // the galaxy
  vec2 uv=vec2(atan(e.y,e.x)/(2.*PI)+.5,.5-asin(clamp(e.z,-1.,1.))/PI); vec3 g=texture2D(uTex,uv).rgb; g=g*g*1.25+g*.32;
  float dark=1.-smoothstep(-15.,-5.,uSun)*uSky; dark*=1.-.45*uMoonLit*uSky;
  c+=g*uWay*mix(1.,dark,uSky)*uGain;
  if(uSky>.5){
    float up=max(l.z,0.),h=pow(1.-up,3.);                                  // h: 1 at the horizon, 0 overhead
    float az=atan(l.x,l.y),toward=.5+.5*dot(normalize(l.xy+1e-5),normalize(uSunV.xy+1e-5)),ang=acos(clamp(dot(l,uSunV),-1.,1.));
    vec3 night=mix(vec3(.013,.019,.046),vec3(.040,.058,.105),h)+vec3(.004,.022,.018)*pow(1.-up,9.);
    float tw=smoothstep(-18.,-3.,uSun)*(1.-smoothstep(2.,14.,uSun)),dy=smoothstep(-6.,10.,uSun)*uDay;
    vec3 dusk=mix(vec3(.05,.075,.21),vec3(.17,.12,.29),h); float band=pow(1.-up,5.)*pow(toward,2.2);
    dusk=mix(dusk,vec3(.86,.34,.22),band*.62); dusk=mix(dusk,vec3(1.,.66,.30),pow(1.-up,16.)*pow(toward,3.)*.8);
    dusk+=vec3(.28,.12,.20)*pow(1.-up,4.)*pow(1.-toward,2.)*.38;            // the pink belt opposite the Sun
    vec3 day=mix(vec3(.055,.155,.40),vec3(.24,.44,.66),pow(1.-up,2.6));
    c+=night; c=mix(c,c*.35+dusk,tw*(1.-dy)); c=mix(c,day,dy*.92);
    float gl=(exp(-ang*9.)*.62+exp(-ang*2.6)*.17)*smoothstep(-6.,3.,uSun)*step(0.,l.z)*uGain*uGain*uGain; c=mix(c,mix(vec3(1.,.66,.34),vec3(1.,.95,.82),smoothstep(3.,22.,uSun)),gl);
    float ma=acos(clamp(dot(l,uMoonV),-1.,1.)); c+=vec3(.55,.62,.80)*(exp(-ma*7.)*.20+exp(-ma*1.6)*.05)*uMoonLit*(1.-dy)*smoothstep(-.02,.05,uMoonV.z);
    // the ground: ridge behind ridge, all of them below the true horizon so nothing real is hidden
    float a=l.z<0.?asin(clamp(-l.z,0.,1.))*180./PI:0.; if(l.z<0.){ float deg=az*180./PI+180.; vec3 far=mix(vec3(.050,.082,.094),vec3(.15,.13,.17),tw*(1.-dy)); far=mix(far,vec3(.11,.20,.17),dy); vec3 k=far;
      float r1=1.2+hill(deg,.05,3.)*5.,r2=6.+hill(deg,.1,9.)*7.,r3=15.+hill(deg,.2,5.)*10.;
      if(a>r1) k*=.72; if(a>r2) k*=.66; if(a>r3) k*=.6; k*=1.-.5*smoothstep(20.,80.,a); k+=vec3(.05,.10,.09)*exp(-a*1.4)*(1.-.6*dy); c=uGlass>.5?mix(c*.55,k,.35):k; }
  }
  // the eye reads dark tones closely, so the steps are even in square-root space
  float b=bayer8(gl_FragCoord.xy); vec3 z=sqrt(clamp(c,0.,1.))*26.; z=floor(z+b*.98+.01)/26.; c=z*z;
  gl_FragColor=vec4(max(c,vec3(.0275,.0314,.0431)),1.);
}`;
function make(canvas, src, ready) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) return null;
  let P, U, tex, img = null, ok = false;
  const build = () => {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || 'shader'); return o; };
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    U = new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(P, k)) });
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (img) fill(); ok = true;
  };
  const fill = () => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); };
  try { build(); } catch (e) { console.warn('Backdrop:', e.message); return null; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; }); canvas.addEventListener('webglcontextrestored', () => { try { build(); } catch (_) { ok = false; } });
  const im = new Image(); im.onload = () => { img = im; if (ok) fill(); ready && ready(); }; im.src = src;
  return {
    size(w, h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    // o: c (centre, px), k (px per unit), r u f (screen basis in J2000 equatorial), proj (0 stereographic, 1 straight lens),
    //    and for the sky from the ground: lr lu lf (the same basis as east, north, up), sun and moon (east, north, up), sunAlt, moonLit, glass
    draw(o) {
      if (!ok) return; const f = (k, v) => gl.uniform1f(U[k], v), v3 = (k, v) => gl.uniform3f(U[k], v[0], v[1], v[2]), Z = [0, 0, 1];
      gl.uniform2f(U.uC, o.c[0], o.c[1]); f('uH', canvas.height); f('uK', o.k); f('uProj', o.proj || 0); f('uWay', o.way === undefined ? 1 : o.way); f('uSky', o.lr ? 1 : 0); f('uSun', o.lr ? o.sunAlt : -90); f('uGlass', o.glass ? 1 : 0); f('uMoonLit', o.moonLit || 0); f('uGain', o.gain || 1); f('uDay', o.day === undefined ? 1 : o.day);
      v3('uR', o.r); v3('uU', o.u); v3('uF', o.f); v3('uLR', o.lr || Z); v3('uLU', o.lu || Z); v3('uLF', o.lf || Z); v3('uSunV', o.sun || Z); v3('uMoonV', o.moon || Z); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
return { make };
})();
