// Drives the real app in a browser with a pretend phone: a gyro with an unknown north, a compass that is
// well off, and a camera that sees the Sun. Needs Playwright and a server:  npm start & npm run test:browser
const { chromium } = require('playwright'), shots = process.env.SHOTS, url = process.env.URL || 'http://localhost:8123/index.html';
const lon = ((12 - (new Date().getUTCHours() + new Date().getUTCMinutes() / 60)) * 15 + 540) % 360 - 180 + 14; // somewhere the Sun is well up right now

const fake = ({ ios, lon }) => {
  const D = Math.PI / 180, turn = (v, a) => { const c = Math.cos(a * D), s = Math.sin(a * D); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; }, bearing = v => Math.atan2(v[0], v[1]) / D;
  const P = window.PHONE = { az: 150, alt: 32, roll: 2, zero: 137, iron: [16, 20, 9], lens: 70, sun: null, frames: 0, mag: true };
  localStorage.setItem('orrery.intro', '1'); localStorage.setItem('orrery.here', JSON.stringify({ name: 'Test town', lat: 24, lon })); localStorage.setItem('orrery.pmode', '"manual"');
  if (ios) DeviceOrientationEvent.requestPermission = async () => { if (!navigator.userActivation.isActive) throw new DOMException('needs a tap', 'NotAllowedError'); P.allowed = true; return 'granted'; };
  P.pose = () => { const { az, alt, roll } = P, f = [Math.cos(alt * D) * Math.sin(az * D), Math.cos(alt * D) * Math.cos(az * D), Math.sin(alt * D)], r = [Math.cos(az * D), -Math.sin(az * D), 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], c = Math.cos(roll * D), s = Math.sin(roll * D); return [r.map((v, i) => v * c + u[i] * s), u.map((v, i) => v * c - r[i] * s), f.map(v => -v)]; };
  const angles = ([X, Y, Z]) => Z[2] > 0 ? { alpha: (Math.atan2(-Y[0], Y[1]) / D + 360) % 360, beta: Math.asin(Y[2]) / D, gamma: Math.atan2(-X[2], Z[2]) / D } : { alpha: (Math.atan2(Y[0], -Y[1]) / D + 360) % 360, beta: 180 - Math.asin(Y[2]) / D, gamma: Math.atan(X[2] / Math.abs(Z[2])) / D };
  const g = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.7;
  setInterval(() => { if (ios && !P.allowed) return; const T = P.pose(), dec = window.ORRERY ? ORRERY.decl(24, lon) : 0, swing = P.iron[0] * T[0][0] + P.iron[1] * T[1][0] + P.iron[2] * T[2][0] + g() * 2, G = T.map(v => turn(v, -P.zero)), M = T.map(v => turn(v, swing - dec));
    const e = new DeviceOrientationEvent('deviceorientation', { ...angles(G), absolute: false });
    if (ios) { const v = M[2][2] > .6 ? M[1] : [0, 1, 2].map(i => M[1][i] - M[2][i]), w = M[2][2] > .15 ? bearing(v) : bearing(M[2].map(q => -q)) + 180 * (M[2][2] < -.35); Object.defineProperty(e, 'webkitCompassHeading', { value: (w + 720) % 360 }); Object.defineProperty(e, 'webkitCompassAccuracy', { value: 15 }); }
    dispatchEvent(e); if (!ios && P.mag) dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { ...angles(M), absolute: true })); }, 33);
  // the camera: 9:16 video, the Sun where it would really be
  const cam = document.createElement('canvas'); cam.width = 360; cam.height = 640; const c = cam.getContext('2d');
  setInterval(() => { if (!window.ORRERY || !P.on) return; const S = ORRERY.S, w = ORRERY.whereIs(ORRERY.O.sun, S.jdNow()), a = (w[0] + 1.02 / Math.tan((w[0] + 10.3 / (w[0] + 5.11)) * D) / 60) * D, s = [Math.cos(a) * Math.sin(w[1] * D), Math.cos(a) * Math.cos(w[1] * D), Math.sin(a)], T = P.pose(), f = T[2].map(v => -v), k = 320 / Math.tan(P.lens / 2 * D), z = S.dot(s, f);
    const sky = c.createLinearGradient(0, 0, 0, 640); sky.addColorStop(0, '#2c5684'); sky.addColorStop(1, '#6f94b4'); c.fillStyle = sky; c.fillRect(0, 0, 360, 640); c.fillStyle = '#dfe6ea'; c.globalAlpha = .5; c.beginPath(); c.ellipse(90 - P.az % 40, 460, 120, 34, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    if (z > .3) { const x = 180 + S.dot(s, T[0]) / z * k, y = 320 - S.dot(s, T[1]) / z * k, h = c.createRadialGradient(x, y, 0, x, y, 120); h.addColorStop(0, '#fff'); h.addColorStop(.16, '#fff'); h.addColorStop(.24, 'rgba(255,250,230,.55)'); h.addColorStop(1, 'rgba(255,250,230,0)'); c.fillStyle = h; c.fillRect(0, 0, 360, 640); } P.frames++; }, 60);
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => { P.on = true; await new Promise(f => setTimeout(f, 120)); return cam.captureStream(20); } } });
};
const run = async (b, ios) => {
  const name = ios ? 'iphone' : 'android', ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage(), out = [], bad = []; p.setDefaultTimeout(4000); p.on('pageerror', e => bad.push((e.stack || e.message).split('\n').slice(0, 3).join(' | ')));
  await p.addInitScript(fake, { ios, lon }); await p.goto(url + '#sky');
  const err = () => p.evaluate(() => { const D = Math.PI / 180, s = ORRERY.sens; if (!s.f) return null; const T = PHONE.pose()[2].map(v => -v), a = Math.atan2(T[0], T[1]) / D, b = Math.atan2(s.f[0], s.f[1]) / D; return { off: +Math.abs((b - a + 540) % 360 - 180).toFixed(1), claims: +ORRERY.sure().toFixed(1), help: document.getElementById('a-help').textContent, buttons: document.getElementById('a-btn').innerText.replace(/\n/g, ' / ') }; });
  const move = (to, ms) => p.evaluate(([to, ms]) => new Promise(done => { const a = { az: PHONE.az, alt: PHONE.alt }, t0 = performance.now(), i = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); PHONE.az = a.az + (to.az - a.az) * e; PHONE.alt = a.alt + (to.alt - a.alt) * e + (to.wave || 0) * Math.sin(k * 12); if (k === 1) { clearInterval(i); done(); } }, 20); }), [to, ms]);
  const step = async (label, wait = 500) => { await p.waitForTimeout(wait); const e = await err(); out.push([label, e]); if (shots) await p.screenshot({ path: `${shots}/${name}-${out.length}.png` }); return e; };
  let first, round, lock, later, thru; try {
  if (ios) { await p.evaluate(() => { PHONE.alt = -40; }); await p.locator('[data-m=start]').tap(); await p.waitForTimeout(2500); await move({ az: 150, alt: 32 }, 1200); } else await p.waitForTimeout(2500);
  first = await step('just opened'); await move({ az: 510, alt: 32, wave: 14 }, 15000); round = await step('after one look around', 1200);
  const sun = await p.evaluate(() => { const w = ORRERY.whereIs(ORRERY.O.sun, ORRERY.S.jdNow()); return { alt: w[0], az: w[1] }; }); await move({ az: 360 + sun.az - 13, alt: sun.alt - 9 }, 2500);
  lock = round; if (await p.locator('[data-m=cal-go]').count()) { await p.locator('[data-m=cal-go]').first().tap(); await step('camera open, Sun not centred', 300); await move({ az: 360 + sun.az - 4, alt: sun.alt - 3 }, 1200); await p.waitForFunction(() => !ORRERY.sens.cal, null, { timeout: 12000 }).catch(() => {}); lock = await step('locked on', 900); }
  await move({ az: 360 + sun.az + 60, alt: 30 }, 2500); later = await step('looking somewhere else', 700); await move({ az: 360 + sun.az + 5, alt: sun.alt - 6 }, 1500); await p.locator('[data-m=ar]').tap(); thru = await step('see through', 2500);
  } catch (e) { bad.push(e.message.split('\n')[0]); if (shots) await p.screenshot({ path: `${shots}/${name}-stuck.png` }); }
  await ctx.close(); return { name, out, bad, ok: !bad.length && first && round.off < 6 && lock.off < 1.5 && later.off < 2 && thru.off < 2 };
};
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), R = await Promise.all([run(b, false), run(b, true)]); await b.close();
  for (const r of R) { console.log(`\n${r.name}: ${r.ok ? 'PASS' : 'FAIL'}`); for (const [l, e] of r.out) console.log(`  ${l.padEnd(30)} ${e ? `${String(e.off).padStart(5)}\u00b0 off, claims \u00b1${e.claims}\u00b0  ${e.help}  [${e.buttons}]` : 'no reading'}`); r.bad.forEach(x => console.log('  error: ' + x)); } process.exit(R.every(r => r.ok) ? 0 : 1); })();
