// A pretend phone with a pretend magnet in it, to check that the compass really does put itself right.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { Filter, Watcher, findLight, turnBetween, axes, wrap } = createRequire(import.meta.url)('../js/calibrate.js');

const D = Math.PI / 180;
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const gauss = r => { let s = 0; for (let i = 0; i < 12; i++) s += r(); return s - 6; };
const turn = (v, deg) => { const c = Math.cos(deg * D), s = Math.sin(deg * D); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c, v[2]]; }; // adds deg to a bearing
const bearing = v => Math.atan2(v[0], v[1]) / D;
// the phone's axes when its camera looks toward az at height alt, held upright with a little roll
function pose(az, alt, roll = 0) {
  const f = [Math.cos(alt * D) * Math.sin(az * D), Math.cos(alt * D) * Math.cos(az * D), Math.sin(alt * D)], r0 = [Math.cos(az * D), -Math.sin(az * D), 0];
  const u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]], c = Math.cos(roll * D), s = Math.sin(roll * D);
  const X = r0.map((v, i) => v * c + u0[i] * s), Y = u0.map((v, i) => v * c - r0[i] * s); return [X, Y, f.map(v => -v)];
}

// iron: the phone's own magnetism, in degrees of needle swing along each phone axis
// skew and soft: errors the filter has no way to work out for itself, as real phones have
function phone({ seed = 5, iron = [0, 0, 0], drift = 0, noise = 2.5, zero = 73, skew = 0, soft = 0 }) {
  const r = random(seed), F = Filter(); let t = 0, g = zero, upset = 0;
  const live = {
    F, get error() { return Math.abs(wrap(F.offset - g)); }, get t() { return t; }, upset(v) { upset = v; },
    run(seconds, path, useMagnet = true) {
      const t0 = t; for (; t < t0 + seconds; t += .1) {
        const [az, alt, roll] = path((t - t0) / seconds), true3 = pose(az, alt, roll); g = wrap(g + drift / 600 + gauss(r) * .003);
        const gyro = true3.map(v => turn(v, -g)), swing = iron[0] * true3[0][0] + iron[1] * true3[1][0] + iron[2] * true3[2][0] + upset + skew + soft * Math.sin(2 * az * D + 1);
        const mag = true3.map(v => turn(v, swing + gauss(r) * noise));
        if (!useMagnet) { F.tick(t); continue; }
        const [off] = turnBetween(mag, gyro), guess = gyro.map(v => turn(v, F.ready ? F.offset : off));
        F.magnet(off, guess.map(v => v[0]), 7, t, bearing(guess[2].map(v => -v)));
      } return live;
    },
    seen(sigma = .7) { F.fix(wrap(g + gauss(r) * .3), sigma, t); return live; },
  }; return live;
}
const still = () => [40, 30, 3], sweep = k => [40 + 360 * k, 30 + 14 * Math.sin(k * 9), 5 * Math.sin(k * 7)];

test('browser angles become the right axes', () => {
  const flat = axes(0, 0, 0); assert.deepEqual(flat.map(v => v.map(Math.round)).map(v => v.map(n => n + 0)), [[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  const up = axes(0, 90, 0); assert.ok(up[2][1] < -.999, 'held upright facing north, the camera looks north');
  const west = axes(90, 0, 0); assert.ok(west[1][0] < -.999, 'alpha grows anticlockwise');
});
test('the turn between two frames is recovered in any pose', () => {
  for (const [az, alt, roll] of [[10, 80, 0], [200, -89, 20], [300, 2, 88], [120, 45, -40]]) { const p = pose(az, alt, roll); assert.ok(Math.abs(wrap(turnBetween(p.map(v => turn(v, 57)), p)[0] - 57)) < 1e-6); }
});
test('it admits it is unsure until you have looked around', () => {
  const p = phone({ iron: [9, -7, 4] }).run(20, still); assert.ok(p.F.sigma > 6, 'claimed ' + p.F.sigma.toFixed(1)); assert.ok(p.error > 4, 'the raw compass really is wrong here');
});
test('looking around once removes the phone\u2019s own magnetism', () => {
  let worst = 0, before = 0; for (let s = 1; s <= 40; s++) { const r = random(s * 971), iron = [0, 0, 0].map(() => gauss(r) * 8), p = phone({ seed: s, iron }).run(3, still); before += p.error / 40; p.run(16, sweep); worst = Math.max(worst, p.error); assert.ok(p.F.sigma < 4.5); }
  assert.ok(before > 5, 'average error before ' + before.toFixed(1)); assert.ok(worst < 4, 'worst error after ' + worst.toFixed(1)); console.log(`  before ${before.toFixed(1)}\u00b0 on average, after at worst ${worst.toFixed(1)}\u00b0`);
});
test('it still holds up with errors it has no model for', () => {
  let worst = 0, sum = 0, before = 0; for (let s = 1; s <= 40; s++) { const r = random(s * 353), iron = [0, 0, 0].map(() => gauss(r) * 8), p = phone({ seed: s, iron, skew: gauss(r) * 2, soft: gauss(r) * 3, drift: .5 }).run(3, still); before += p.error / 40; p.run(16, sweep); worst = Math.max(worst, p.error); sum += p.error / 40; }
  assert.ok(sum < 2.5 && worst < 7, `average ${sum.toFixed(1)}, worst ${worst.toFixed(1)}`); console.log(`  a messier phone: before ${before.toFixed(1)}\u00b0, after ${sum.toFixed(1)}\u00b0 on average, at worst ${worst.toFixed(1)}\u00b0`);
});
test('half a turn already helps', () => {
  let a = 0, b = 0; for (let s = 1; s <= 30; s++) { const r = random(s * 77), iron = [0, 0, 0].map(() => gauss(r) * 8), p = phone({ seed: s, iron }).run(3, still); a += p.error; p.run(9, k => [40 + 180 * k, 30, 0]); b += p.error; } assert.ok(b < a * .55, `${(a / 30).toFixed(1)} to ${(b / 30).toFixed(1)}`);
});
test('seeing the Moon settles it, and the magnet then holds back the drift', () => {
  const p = phone({ iron: [10, 6, -5], drift: .6 }).run(5, still).seen(); assert.ok(p.error < 1.2); assert.ok(p.F.sigma < 1);
  const q = phone({ iron: [10, 6, -5], drift: .6 }).run(5, still).seen(); for (let i = 0; i < 20; i++) { p.run(60, k => [40 + 60 * Math.sin(k * 6.3), 35, 0]); q.run(60, still, false); }
  assert.ok(q.error > 8, 'left alone the gyro wanders ' + q.error.toFixed(1)); assert.ok(p.error < 3.5, 'with the magnet ' + p.error.toFixed(1)); console.log(`  after 20 minutes: gyro alone ${q.error.toFixed(1)}\u00b0 off, Orrery ${p.error.toFixed(1)}\u00b0`);
});
test('a passing car is ignored', () => {
  const p = phone({ iron: [4, 4, 0] }).run(16, sweep).seen(); const e = p.error; p.upset(45); p.run(6, still); p.upset(0); assert.ok(p.F.rejecting); assert.ok(Math.abs(p.error - e) < 1.5);
});
test('when the phone restarts its gyro, it starts again without fuss', () => { const p = phone({ iron: [6, 0, 6] }).run(16, sweep); p.F.lost(); assert.ok(p.F.sigma > 90); p.run(12, sweep); assert.ok(p.error < 5); });

// ---- pictures ----
const W = 90, H = 160;
function scene({ sky = 8, lights = [], grain = 3, seed = 3 }) { const r = random(seed), a = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = typeof sky === 'function' ? sky(x, y) : sky; for (const [lx, ly, s, b, halo = 0] of lights) { const d = Math.hypot(x - lx, y - ly); v += b * Math.exp(-((d / s) ** 4)) + halo * Math.exp(-d / (s * 5)); } a[y * W + x] = Math.max(0, Math.min(255, v + gauss(r) * grain)); } return a; }
test('finds the Moon at night', () => { const f = findLight(scene({ lights: [[60, 50, 1.6, 240, 25]] }), W, H, 65, 'moon'); assert.ok(f); assert.ok(Math.abs(f.x - (60 - 44.5)) < .6 && Math.abs(f.y - (79.5 - 50)) < .6); });
test('finds the Sun in a blue sky, glare and all', () => { const f = findLight(scene({ sky: 120, lights: [[30, 90, 6, 200, 70]] }), W, H, 65, 'sun'); assert.ok(f); assert.ok(Math.hypot(f.x + 14.5, f.y + 10.5) < 1.5); });
test('is not fooled by', async t => {
  await t.test('an empty dark sky', () => assert.equal(findLight(scene({}), W, H, 65, 'moon'), null));
  await t.test('bright overcast', () => assert.equal(findLight(scene({ sky: 238 }), W, H, 65, 'sun'), null));
  await t.test('a window', () => assert.equal(findLight(scene({ sky: (x, y) => x > 20 && x < 70 && y > 30 && y < 90 ? 250 : 40 }), W, H, 65, 'sun'), null));
  await t.test('a strip light', () => assert.equal(findLight(scene({ sky: (x, y) => x > 20 && x < 60 && y > 78 && y < 82 ? 250 : 20 }), W, H, 65, 'moon'), null));
  await t.test('two street lamps', () => assert.equal(findLight(scene({ lights: [[30, 60, 2, 240], [62, 66, 2, 235]] }), W, H, 65, 'moon'), null));
  await t.test('a light half out of the picture', () => assert.equal(findLight(scene({ lights: [[1, 60, 3, 240]] }), W, H, 65, 'moon'), null));
});

// ---- the whole chain: wobbling hand, unknown lens, wrong compass ----
function film({ lens = 1, lamp = null, sigma = 12, wrong = 9 }) {
  const w = Watcher(), sun = [214, 33], zero = 51, r = random(8), long = H, focal = long / 2 / Math.tan(65 / 2 * D); let out = null, n = 0;
  for (let t = 0; t < 9; t += .12) {
    const az = sun[0] + 7 * Math.sin(t * .9), alt = sun[1] + 11 * Math.sin(t * .6 + 1), p = pose(az, alt, 6 * Math.sin(t)), [X, Y, Z] = p, F = Z.map(v => -v), at = lamp || sun;
    const d = [Math.cos(at[1] * D) * Math.sin(at[0] * D), Math.cos(at[1] * D) * Math.cos(at[0] * D), Math.sin(at[1] * D)], z = d.reduce((s, v, i) => s + v * F[i], 0); if (z < .3) continue;
    const real = focal / lens, x = d.reduce((s, v, i) => s + v * X[i], 0) / z * real + gauss(r) * .3, y = d.reduce((s, v, i) => s + v * Y[i], 0) / z * real + gauss(r) * .3; if (Math.abs(x) > W / 2 || Math.abs(y) > H / 2) continue;
    const q = [F, X, Y].map(v => turn(v, -zero)); const a = w.see({ f: q[0], r: q[1], u: q[2], x, y, focal, az: sun[0], alt: sun[1], expect: zero + wrong, sigma }, t); n++; if (a.done && t > 3) out = a;
  } return { out, lens: w.lens, zero, n };
}
test('locks on to the Sun to within a degree', () => { const f = film({}); assert.ok(f.out); assert.ok(Math.abs(wrap(f.out.offset - f.zero)) < .8, String(f.out.offset - f.zero)); });
test('learns how wide the camera sees', () => { for (const lens of [.86, 1.18]) { const f = film({ lens }); assert.ok(f.out); assert.ok(Math.abs(f.lens - lens) < .09, `${lens} read as ${f.lens.toFixed(2)}`); assert.ok(Math.abs(wrap(f.out.offset - f.zero)) < 1.2); } });
test('does not take a street lamp for the Moon', () => { assert.equal(film({ lamp: [220, 20] }).out, null); assert.equal(film({ lamp: [265, 33], sigma: 4, wrong: 2 }).out, null); });
test('it remembers the phone, so the next visit starts out right', () => {
  let cold = 0, warm = 0, worst = 0, claims = 0; const n = 40;
  for (let s = 1; s <= n; s++) {
    const r = random(s * 613), iron = [0, 0, 0].map(() => gauss(r) * 9), first = phone({ seed: s, iron }).run(3, still).run(16, sweep), saved = JSON.parse(JSON.stringify(first.F.keep()));
    const later = iron.map(v => v + gauss(r) * 2), a = phone({ seed: s + 500, iron: later, zero: -120 }).run(3, still), b = phone({ seed: s + 500, iron: later, zero: -120 }); assert.ok(b.F.recall(saved, 3)); b.run(3, still);
    cold += a.error / n; warm += b.error / n; worst = Math.max(worst, b.error); claims += b.F.sigma / n; assert.ok(b.error < 4 * b.F.sigma, `${b.error.toFixed(1)} off but claims ${b.F.sigma.toFixed(1)}`);
  }
  console.log(`  three seconds after opening: ${cold.toFixed(1)}\u00b0 off without memory, ${warm.toFixed(1)}\u00b0 with it (worst ${worst.toFixed(1)}\u00b0, claims \u00b1${claims.toFixed(1)}\u00b0)`); assert.ok(warm < 3 && warm < cold * .4, `${cold.toFixed(1)} to ${warm.toFixed(1)}`);
});
test('a wrong memory, such as from before a new magnetic case, is unlearned', () => {
  let worst = 0; for (let s = 1; s <= 30; s++) { const r = random(s * 419), old = [0, 0, 0].map(() => gauss(r) * 9), p = phone({ seed: s, iron: old }).run(3, still).run(16, sweep), q = phone({ seed: s + 90, iron: [0, 0, 0].map(() => gauss(r) * 12), zero: 10 }); q.F.recall(p.F.keep(), 1); q.run(3, still).run(16, sweep).run(16, sweep); worst = Math.max(worst, q.error); }
  console.log(`  after two looks around with a new case: worst ${worst.toFixed(1)}\u00b0`); assert.ok(worst < 6, 'worst ' + worst.toFixed(1));
});
test('nonsense in storage is refused', () => { const F = Filter(); for (const bad of [null, {}, { x: [1, 2], p: [] }, { x: [1, 2, 3, 'a'], p: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] }, { x: [0, 99, 0, 0], p: [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]] }]) assert.equal(F.recall(bad, 0), false); });
