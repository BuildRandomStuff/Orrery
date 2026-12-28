// Checked against published dates: NASA eclipse tables, the USNO and the IMO meteor calendar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url); globalThis.window = globalThis;
globalThis.Astronomy = need('../js/vendor/astronomy.min.js'); for (const f of ['catalogue', 'patterns', 'minor']) need(`../js/${f}.js`);
const S = need('../js/orbits.js'), A = need('../js/almanac.js');
const jd = s => Date.parse(s) / 864e5 + 2440587.5, near = (t, s, min) => Math.abs(t - jd(s)) * 1440 < min, all = g => [...g].filter(Boolean);
const DALLAS = { lat: 32.78, lon: -96.8 }, BILLINGS = { lat: 45.78, lon: -108.5 }, LUXOR = { lat: 25.69, lon: 32.64 }, TROMSO = { lat: 69.65, lon: 18.96 }, SYDNEY = { lat: -33.87, lon: 151.21 };

test('planets agree with JPL to within an arcminute', () => { // Horizons, apparent geocentric RA/Dec, 2000-01-01 12:00 TT is in the engine's own tests; here, one well-known sight
  assert.ok(A.between('jupiter', 'saturn', jd('2020-12-21T18:20Z')) * 60 < 6.4 && A.between('jupiter', 'saturn', jd('2020-12-21T18:20Z')) * 60 > 5.8, 'the 2020 great conjunction was 6.1 arcminutes');
});
test('solar eclipses: the ones in the almanacs', () => {
  const e = all(A.solar(jd('2024-01-01'), jd('2028-01-01'), DALLAS)), find = d => e.find(x => near(x.peak, d, 5));
  const a = find('2024-04-08T18:17Z'); assert.ok(a && a.total && a.here, 'Dallas was in the path in 2024'); assert.ok(a.secs > 200 && a.secs < 250, 'about 3 min 50 s, got ' + a.secs);
  assert.equal(find('2026-08-12T17:46Z').what, 'total'); assert.equal(find('2027-08-02T10:07Z').what, 'total');
  const l = all(A.solar(jd('2027-07-01'), jd('2027-09-01'), LUXOR))[0]; assert.ok(l.total && l.secs > 370 && l.secs < 400, 'Luxor gets more than six minutes: ' + l.secs);
});
test('lunar eclipses', () => { const e = all(A.lunar(jd('2028-01-01'), jd('2029-07-01'), BILLINGS)); assert.ok(e.some(x => x.what === 'total' && near(x.t, '2028-12-31T16:52Z', 4))); assert.ok(e.some(x => x.what === 'total' && near(x.t, '2029-06-26T03:22Z', 4) && Math.abs(x.mins - 102) < 3)); });
test('the coming year', () => {
  const e = all(A.events(jd('2026-12-28T20:00Z'), 400, BILLINGS)), of = k => e.filter(x => x.kind === k); assert.ok(e.length > 40, e.length + ' events');
  assert.ok(of('moon').length >= 13 && of('moon').some(x => near(x.t, '2027-01-22T12:17Z', 5)), 'full Moon of 22 January 2027');
  assert.ok(of('meteor').some(x => x.id === 'x:Perseids' && Math.abs(x.t - jd('2027-08-13T09:00Z')) < .7)); assert.ok(of('planet').some(x => x.id === 'mars' && Math.abs(x.t - jd('2027-02-19T16:00Z')) < 1), 'Mars opposition, 19 February 2027');
  assert.ok(e.every(x => x.title && x.text && x.star && isFinite(x.t) && !/undefined|NaN/.test(x.title + x.text)));
  for (const x of e) if (x.kind === 'pair' && x.here) assert.ok(A.up('sun', x.look, BILLINGS)[0] < -4, x.title + ' should be shown in the dark');
});
test('tonight makes sense everywhere', () => {
  const n = A.tonight(jd('2026-12-28T22:40Z'), BILLINGS); assert.ok(near(n.sunset, '2026-12-28T23:37Z', 6), S.jdDate(n.sunset).toISOString()); assert.ok(n.sunset < n.dusk && n.dusk < n.dark && n.dark < n.dawn && n.dawn < n.sunrise); assert.ok(n.line.length > 20);
  const late = A.tonight(jd('2026-12-29T09:00Z'), BILLINGS); assert.ok(Math.abs(late.sunset - n.sunset) < .01, 'at 2 in the morning it is still the same night'); const morning = A.tonight(jd('2026-12-29T17:00Z'), BILLINGS); assert.ok(morning.sunset > n.sunset + .9, 'after sunrise it is the next one');
  const mid = A.tonight(jd('2026-06-21T12:00Z'), TROMSO); assert.equal(mid.sunset, null); assert.match(mid.line, /does not set/); assert.ok(A.tonight(jd('2026-12-21T12:00Z'), TROMSO).line); assert.ok(A.tonight(jd('2026-12-21T12:00Z'), SYDNEY).sunset);
});
test('one lifetime', () => {
  const b = jd('2010-05-04T12:00Z'), l = all(A.life(b, jd('2026-12-28'), DALLAS)); assert.ok(l.some(x => /HALLEY/.test(x.title)) && l.some(x => /APOPHIS/.test(x.title))); assert.ok(l.some(x => x.kind === 'solar' && x.total && near(x.peak, '2024-04-08T18:17Z', 5)));
  assert.deepEqual(l.filter(x => /GREAT CONJ/.test(x.title)).map(x => S.jdDate(x.t).getUTCFullYear()), [2020, 2040, 2060, 2080, 2100]); const e = A.ages(b, jd('2026-12-28')).find(x => x.id === 'earth'); assert.equal(Math.floor(e.age), 16);
});
test('the calendar file is well formed', () => { const t = A.ics(all(A.events(jd('2026-12-28'), 60, BILLINGS))); assert.match(t, /^BEGIN:VCALENDAR\r\n/); assert.equal(t.match(/BEGIN:VEVENT/g).length, t.match(/END:VEVENT/g).length); assert.ok(t.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)); });
