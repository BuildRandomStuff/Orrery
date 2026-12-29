// =====================================================================
// ORRERY · the part that calibrates itself. No drawing and no page here,
// so it can be tested on its own (tests/calibrate.test.mjs).
//
// A phone has two ideas of where it points. The gyro is smooth and steady but
// does not know where north is. The magnet knows north but is pulled about by
// steel, cases and speakers. The filter below keeps five numbers and how sure
// it is of each, and works them out from whatever arrives:
//
//   north     how far the gyro's own zero is from true north
//   skew      a small fixed error left in every magnetic reading
//   bx by bz  the magnetism the phone carries around with itself
//
// A magnet inside the phone pulls the needle one way when you face north and the
// other way when you face south. So simply looking around separates the phone's own
// magnetism from true north. Seeing the Sun or the Moon settles it completely, and
// also teaches the filter how wrong the magnet is here, so that afterwards the
// magnet can hold back the gyro's slow drift.
//
// What it learns about the phone's own magnetism is kept between visits (keep and
// recall), so it only has to be learned once.
// =====================================================================
(root => {
const wrap = a => ((a + 180) % 360 + 360) % 360 - 180;
const D2R = Math.PI / 180;

function Filter() {
  const N = 5, PRIOR = [180 ** 2, 2.5 ** 2, 9 ** 2, 9 ** 2, 9 ** 2];
  const DRIFT = .010, WANDER = .0012;                  // square degrees gained each second by the gyro and by the magnet's surroundings
  let x, P, t, started, missed, sector, fixes, lastFix;
  const reset = () => { x = [0, 0, 0, 0, 0]; P = PRIOR.map((v, i) => PRIOR.map((_, j) => i === j ? v : 0)); t = null; started = false; missed = 0; sector = new Uint8Array(24); fixes = 0; lastFix = null; };
  reset();
  function step(now) {
    if (t !== null && now > t) { const d = Math.min(now - t, 600); P[0][0] += DRIFT * d; for (let i = 2; i < N; i++) P[i][i] = Math.min(P[i][i] + WANDER * d * 4, PRIOR[i] * 1.5); P[1][1] = Math.min(P[1][1] + WANDER * d, PRIOR[1] * 1.5); }
    if (t === null || now > t) t = now;
  }
  function learn(h, off, r) {                          // the ordinary Kalman update for one reading
    const Ph = P.map(row => row.reduce((s, v, j) => s + v * h[j], 0)), S = h.reduce((s, v, i) => s + v * Ph[i], 0) + r, k = Ph.map(v => v / S);
    for (let i = 0; i < N; i++) x[i] += k[i] * off;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) P[i][j] -= k[i] * Ph[j];
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) P[i][j] = P[j][i] = (P[i][j] + P[j][i]) / 2;
    x[0] = wrap(x[0]);
  }
  return {
    reset,
    // One magnetic reading. offset: true-north bearing by magnet minus the gyro's bearing. axes: how far east the phone's
    // own x, y and z axes point (each -1 to 1), from the current best guess. sigma: how rough this reading is, in degrees.
    // facing: which way the phone points, to keep track of how much of the horizon has been covered.
    magnet(offset, axes, sigma, now, facing) {
      step(now);
      const h = [1, 1, axes[0], axes[1], axes[2]];
      if (!started) {
        started = true; if (P[2][2] + P[3][3] + P[4][4] > 3 * 6 ** 2) { x[0] = wrap(offset); P[0][0] = sigma ** 2 + 14 ** 2; return true; }
        x[0] = wrap(offset - h.reduce((s, v, i) => s + (i ? v * x[i] : 0), 0)); P[0][0] = 180 ** 2; learn(h, 0, sigma ** 2); return true; // the phone's own magnetism is known, so north follows at once
      }
      const off = wrap(offset - h.reduce((s, v, i) => s + v * x[i], 0));
      const spread = Math.sqrt(h.reduce((s, v, i) => s + v * h.reduce((q, w, j) => q + w * P[i][j], 0), 0) + sigma ** 2);
      if (Math.abs(off) > Math.max(4 * spread, 14)) {  // a fridge, a car, a railing: do not believe it, unless it goes on and on
        if (++missed > 80 && !fixes) { for (let i = 2; i < N; i++) P[i][i] = PRIOR[i]; P[0][0] += 20 ** 2; missed = 0; }
        return false;
      }
      missed = Math.max(0, missed - 2); learn(h, off, sigma ** 2);
      if (facing !== undefined) sector[Math.floor((((facing % 360) + 360) % 360) / 15) % 24] = 1;
      return true;
    },
    // Something in the sky was seen, so the gyro's zero is known directly.
    fix(offset, sigma, now) {
      step(now); const was = started ? wrap(offset - x[0]) : null;
      if (!started || Math.abs(was) > 4 * Math.sqrt(P[0][0]) + 3) { const p0 = P[0][0]; x[0] = wrap(offset); P[0][0] = sigma ** 2; for (let i = 1; i < N; i++) { P[0][i] = P[i][0] = 0; if (p0 < 1e4) P[i][i] = PRIOR[i]; x[i] = 0; } started = true; }
      else learn([1, 0, 0, 0, 0], was, sigma ** 2);
      fixes++; lastFix = now; missed = 0; return was;
    },
    tick: step,
    lost() { P[0][0] = 180 ** 2; for (let i = 1; i < N; i++) P[0][i] = P[i][0] = 0; started = false; lastFix = null; fixes = 0; }, // the gyro started again from nothing
    keep() { return { x: x.slice(1), p: P.slice(1).map(r => r.slice(1)) }; },
    // last visit's knowledge of this phone, trusted a little less than it was then: a new case or a nearby speaker may have changed it
    recall(s, days) {
      if (!s || !Array.isArray(s.x) || s.x.length !== 4 || !Array.isArray(s.p) || s.p.length !== 4 || ![...s.x, ...s.p.flat()].every(Number.isFinite) || s.p.flat().length !== 16 || s.x.some(v => Math.abs(v) > 60)) return false;
      const more = 2.2 ** 2 + Math.min(60, Math.max(0, days)) * .4; if (s.p.some((r, i) => r[i] < 0 || r[i] + more > PRIOR[i + 1] * 1.5 && i)) return false;
      for (let i = 0; i < 4; i++) { x[i + 1] = s.x[i]; for (let j = 0; j < 4; j++) P[i + 1][j + 1] = s.p[i][j] + (i === j ? (i ? more : .25) : 0); P[0][i + 1] = P[i + 1][0] = 0; }
      return true;
    },
    shift(d) { x[0] = wrap(x[0] + d); },
    seed(offset, sigma) { x[0] = wrap(offset); P[0][0] = sigma ** 2; for (let i = 1; i < N; i++) P[0][i] = P[i][0] = 0; started = true; },
    get offset() { return x[0]; }, get ready() { return started; }, get sigma() { return started ? Math.sqrt(Math.max(0, P[0][0])) : 180; },
    get turned() { let n = 0; for (const s of sector) n += s; return n / 24; }, get sector() { return sector; }, get fixes() { return fixes; }, get lastFix() { return lastFix; },
    get own() { return Math.hypot(x[2], x[3], x[4]); }, get state() { return x.slice(); }, get rejecting() { return missed > 12; },
  };
}

// The turn about the vertical that carries one set of phone axes onto the other. Uses all three axes, so it works in any pose.
function turnBetween(A, R) { let s = 0, c = 0; for (let i = 0; i < 3; i++) { c += A[i][0] * R[i][0] + A[i][1] * R[i][1]; s += R[i][1] * A[i][0] - R[i][0] * A[i][1]; } return [Math.atan2(s, c) / D2R, Math.hypot(s, c)]; }

// Phone axes in the world (x east, y north, z up) from the angles a browser reports.
function axes(alpha, beta, gamma) {
  const a = alpha * D2R, b = beta * D2R, g = gamma * D2R, cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
  return [[cA * cG - sA * sB * sG, sA * cG + cA * sB * sG, -cB * sG], [-cB * sA, cA * cB, sB], [cG * sA * sB + cA * sG, sA * sG - cA * cG * sB, cB * cG]];
}

// ---- finding the Sun or the Moon in a camera frame ------------------------
// px: brightness 0-255, w by h, upright. deg: how many degrees the long side covers.
// Returns the centre of the light in pixels from the middle of the frame (x right, y up), or null when nothing fits.
function findLight(px, w, h, deg, kind) {
  const n = w * h, hist = new Uint32Array(256); let top = 0, sum = 0;
  for (let i = 0; i < n; i++) { hist[px[i]]++; sum += px[i]; if (px[i] > top) top = px[i]; }
  const mean = sum / n; if (top < (kind === 'sun' ? 235 : 120) || top - mean < 45) return null;
  const lone = Math.max(1, Math.round(n * .00012)); let c = 0, hi = 255; while (hi > 0 && (c += hist[hi]) < lone) hi--;
  const cut = Math.max(mean + (hi - mean) * .72, hi - 40), seen = new Uint8Array(n), scale = deg / Math.max(w, h); let best = null, second = 0;
  for (let i = 0; i < n; i++) {
    if (seen[i] || px[i] < cut) continue;
    const q = [i]; seen[i] = 1; let m = 0, mx = 0, my = 0, xx = 0, yy = 0, xy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, area = 0;
    while (q.length) { const k = q.pop(), x = k % w, y = (k - x) / w, v = px[k] - cut + 1; m += v; mx += v * x; my += v * y; xx += x * x; yy += y * y; xy += x * y; area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!seen[j] && px[j] >= cut) { seen[j] = 1; q.push(j); } } }
    const cx = mx / m, cy = my / m, b = { x: cx, y: cy, area, mass: m, wide: x1 - x0 + 1, tall: y1 - y0 + 1, edge: x0 < 2 || y0 < 2 || x1 > w - 3 || y1 > h - 3 };
    if (!best || b.mass > best.mass) { second = best ? best.mass : 0; best = b; } else second = Math.max(second, b.mass);
  }
  if (!best || best.edge) return null;
  const across = Math.sqrt(best.area * 4 / Math.PI) * scale, long = Math.max(best.wide, best.tall), short = Math.min(best.wide, best.tall);
  if (across > (kind === 'sun' ? 16 : 6)) return null;                      // a bright cloud, a window, a lamp close by
  if (long > 4 && (short / long < .5 || best.area / (best.wide * best.tall) < .45)) return null; // a streak or a strip light
  if (second > best.mass * .55) return null;                               // two lights: which one is it?
  // the surroundings must fall away, as they do around the Moon and the Sun but not beside a lit wall
  let ring = 0, rn = 0; const rr = Math.max(4, long * 1.6); for (let k = 0; k < 48; k++) { const X = Math.round(best.x + Math.cos(k / 48 * 6.2832) * rr), Y = Math.round(best.y + Math.sin(k / 48 * 6.2832) * rr); if (X >= 0 && Y >= 0 && X < w && Y < h) { ring += px[Y * w + X]; rn++; } }
  if (rn && ring / rn > hi * (kind === 'sun' ? .93 : .72)) return null;
  return { x: best.x - (w - 1) / 2, y: (h - 1) / 2 - best.y, across, bright: hi, sharp: 1 - ring / Math.max(1, rn) / hi };
}

// ---- turning sightings into one bearing -------------------------------------
// Feed it a sighting for each frame. It answers when several in a row agree with each other, with the known height
// of the body, and with what the compass can plausibly be wrong by. It also works out how wide this camera sees.
function Watcher() {
  let S = [], lens = 1;
  const spread = a => { let s = 0, c = 0; for (const v of a) { s += Math.sin(v * D2R); c += Math.cos(v * D2R); } const m = Math.atan2(s, c) / D2R; return [m, Math.sqrt(a.reduce((q, v) => q + wrap(v - m) ** 2, 0) / a.length)]; };
  const ray = (s, k) => { const F = s.focal / k, v = [0, 1, 2].map(i => s.f[i] + s.r[i] * s.x / F + s.u[i] * s.y / F), l = Math.hypot(...v); return [Math.asin(v[2] / l) / D2R, Math.atan2(v[0], v[1]) / D2R]; };
  return {
    clear() { S = []; }, get count() { return S.length; }, get lens() { return lens; }, set lens(v) { lens = Math.min(1.35, Math.max(.75, v || 1)); },
    // f r u: forward, right and up of the camera in the gyro's own frame; x y: where the light is, in pixels from the middle; focal: pixels per radian
    // az alt: where the body truly is; expect sigma: the filter's current idea of north and how sure it is
    see(s, now) {
      const [alt, brg] = ray(s, lens), miss = alt - s.alt, off = wrap(s.az - brg);
      if (Math.abs(miss) > (s.strict ? 3.5 : 5) || s.sigma < 60 && Math.abs(wrap(off - s.expect)) > Math.max(20, 3.5 * s.sigma)) { S = S.filter(q => now - q.now < 1.2); if (S.length < 3) S = []; return { ok: false, why: Math.abs(miss) > (s.strict ? 3.5 : 5) ? 'height' : 'compass', miss }; }
      S.push({ ...s, now }); S = S.filter(q => now - q.now < 6).slice(-60);
      const ys = S.map(q => q.y / q.focal), wide = Math.max(...ys) - Math.min(...ys);
      if (S.length >= 14 && wide > .16) { let bk = lens, be = 1e9; for (let k = .75; k <= 1.35; k += .01) { const m = S.map(q => ray(q, k)[0] - q.alt), a = m.reduce((p, v) => p + v, 0) / m.length, e = m.reduce((p, v) => p + (v - a) ** 2, 0) / m.length + spread(S.map(q => wrap(q.az - ray(q, k)[1])))[1] ** 2 + a * a * .02; if (e < be) { be = e; bk = k; } } lens += (bk - lens) * .35; }
      const near = S.filter(q => now - q.now < 2.5), offs = near.map(q => wrap(q.az - ray(q, lens)[1])), [m, sd] = spread(offs), long = near.length ? now - near[0].now : 0;
      const tilt = near.reduce((p, q) => p + q.alt - ray(q, lens)[0], 0) / near.length;
      const need = 8, done = near.length >= need && long > 1 && sd < 1.1;
      return { ok: true, done, offset: m, sd, tilt, part: Math.min(1, near.length / need, long / 1.05) * (sd < 1.1 ? 1 : .6), sigma: Math.max(.6, sd * .8) + (s.alt > 60 ? (s.alt - 60) * .08 : 0) };
    },
  };
}

const API = { Filter, Watcher, findLight, turnBetween, axes, wrap };
if (typeof module !== 'undefined' && module.exports) module.exports = API; root.CALIBRATE = API;
})(typeof window !== 'undefined' ? window : globalThis);
