// =====================================================================
// ORRERY · the almanac. What tonight looks like from where you are, what is
// coming, and the big sky events of one person's lifetime. No drawing here.
// Everything is worked out on the device, so it keeps working for decades
// without a server. Times are Julian dates (UT) throughout.
// =====================================================================
(root => {
const S = root.SKY, E = S.Eng, { when, O, D2R } = S;
const BODY = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' };
const NAME = { sun: 'the Sun', moon: 'the Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' };
const EYE = ['mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const YEAR = { mercury: 87.9691, venus: 224.701, earth: 365.25636, mars: 686.98, jupiter: 4332.59, saturn: 10759.22, uranus: 30688.5, neptune: 60182 };
const jd = t => t.ut + 2451545, cap = s => s[0].toUpperCase() + s.slice(1);
const spot = p => new E.Observer(p.lat, p.lon, 0);

// [altitude, azimuth] of a solar-system body, seen through the air
function up(id, t, p) { const T = when(t), ob = spot(p), q = E.Equator(BODY[id], T, ob, true, true), h = E.Horizon(T, ob, q.ra, q.dec, 'normal'); return [h.altitude, h.azimuth]; }
const between = (a, b, t) => E.AngleBetween(E.GeoVector(BODY[a], when(t), true), E.GeoVector(BODY[b], when(t), true));

// The night that matters now: this one if the Sun is down, otherwise the coming one.
function tonight(t, p) {
  const ob = spot(p), rs = (id, dir, from, days = 1) => { const r = E.SearchRiseSet(BODY[id], ob, dir, when(from), days); return r ? jd(r) : null; }, dip = (dir, a, from) => { const r = E.SearchAltitude('Sun', ob, dir, when(from), 1, a); return r ? jd(r) : null; };
  let start = Math.floor(t + p.lon / 360) - p.lon / 360, rise = rs('sun', 1, start + .02); if (rise === null ? false : t > rise) { start += 1; rise = rs('sun', 1, start + .02); }
  const N = { start, end: start + 1, sunset: rs('sun', -1, start), dusk: dip(-1, -6, start), dark: dip(-1, -18, start), dawn: dip(1, -18, start + .4), light: dip(1, -6, start + .4), sunrise: rise };
  const STEP = 1 / 144, n = 145; N.sun = Array.from({ length: n }, (_, i) => up('sun', start + i * STEP, p)[0]); N.step = STEP; N.lowest = Math.min(...N.sun);
  N.bodies = ['moon', ...EYE, 'uranus', 'neptune'].map(id => {
    const alt = [], az = []; for (let i = 0; i < n; i++) { const a = up(id, start + i * STEP, p); alt.push(a[0]); az.push(a[1]); }
    const need = id === 'venus' || id === 'jupiter' || id === 'moon' ? -4 : id === 'uranus' || id === 'neptune' ? -14 : -8, low = id === 'mercury' ? 4 : 8; let a = -1, b = -1, k = -1;
    for (let i = 0; i < n; i++) if (alt[i] > low && N.sun[i] < need) { if (a < 0) a = i; b = i; if (k < 0 || alt[i] > alt[k]) k = i; }
    const ill = E.Illumination(BODY[id], when(start + .5)), good = a >= 0 && b - a >= 2;
    return { id, alt, az, mag: ill.mag, seen: good, from: good ? start + a * STEP : null, to: good ? start + b * STEP : null, top: good ? { t: start + k * STEP, alt: alt[k], az: az[k] } : null, up: rs(id, 1, start), down: rs(id, -1, start) };
  });
  N.moon = moon(start + .5, p); N.moon.up = N.bodies[0].up; N.moon.down = N.bodies[0].down; N.line = headline(N, t); return N;
}
function moon(t, p) {
  const a = E.MoonPhase(when(t)), lit = (1 - Math.cos(a * D2R)) / 2, q = [], names = ['NEW MOON', 'FIRST QUARTER', 'FULL MOON', 'LAST QUARTER']; let m = E.SearchMoonQuarter(when(t - .5)); for (let i = 0; i < 4; i++) { q.push({ name: names[m.quarter], quarter: m.quarter, t: jd(m.time) }); m = E.NextMoonQuarter(m); }
  return { angle: a, lit, age: a / 360 * 29.530588, name: a < 6 || a > 354 ? 'New Moon' : a < 84 ? 'Waxing crescent' : a < 96 ? 'First quarter' : a < 174 ? 'Waxing gibbous' : a < 186 ? 'Full Moon' : a < 264 ? 'Waning gibbous' : a < 276 ? 'Last quarter' : 'Waning crescent', next: q, km: S.len(S.moonGeo(t)) };
}
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
function headline(N) {
  if (N.sunset === null && N.lowest > -1) return 'The Sun does not set tonight.';
  const mid = N.start + .5, ps = N.bodies.filter(b => EYE.includes(b.id) && b.seen), eve = ps.filter(b => b.from < mid - .06), morn = ps.filter(b => !eve.includes(b)), n = a => list(a.map(b => NAME[b.id])), be = a => a.length > 1 ? ' are' : ' is';
  const one = eve.length ? cap(n(eve)) + be(eve) + ' up after dark' : '', two = morn.length ? cap(n(morn)) + (morn.length > 1 ? ' rise' : ' rises') + ' before dawn' : ''; let s = one ? one + (two ? '. ' + two : '') + '.' : two ? two + '.' : 'No bright planets tonight.';
  const m = N.moon; s += m.lit < .06 ? ' No Moon: the darkest sky of the month.' : m.lit > .985 ? ' The Moon is full.' : ''; return s;
}

// ---- what is coming --------------------------------------------------------
// solar longitude of the peak (J2000), meteors an hour at best, name in the catalogue, radiant
const SHOWERS = [['Quadrantids', 283.15, 110, 230, 49], ['Lyrids', 32.32, 18, 271, 34], ['Eta Aquariids', 45.5, 50, 338, -1], ['Southern Delta Aquariids', 127.6, 25, 340, -16], ['Perseids', 140, 100, 48, 58], ['Orionids', 208, 20, 95, 16], ['Leonids', 235.27, 12, 152, 22], ['Geminids', 262.2, 140, 112, 33], ['Ursids', 270.7, 10, 217, 76]];
const RADIANT = { Lyrids: 'April Lyrids', 'Eta Aquariids': 'Eta-Aquariids', 'Southern Delta Aquariids': 'Southern Delta-Aquariids' }; // what the catalogue calls them
const ONCE = [ // things that cannot be found by searching orbits, or deserve a word of their own
  [2462240.407, 'apophis', 3, 'APOPHIS SKIMS PAST EARTH', 'An asteroid as wide as three football pitches passes 32,000 km up, closer than TV satellites. It will miss. From Europe and Africa it can be seen with the naked eye.'],
  [2474033.5, 'halley', 3, 'HALLEY\u2019S COMET RETURNS', 'Closest to the Sun on 28 July 2061. It was last here in 1986, and this time it should look far brighter.'],
];
// the best moment to look: dark, and the thing well up, as near as possible to t
function bestTime(id, t, p, span = .5, low = 8, dark = -7) { let b = null, m = 9; for (let k = -span; k <= span; k += 1 / 96) { const a = up(id, t + k, p); if (a[0] < low || up('sun', t + k, p)[0] > dark) continue; const c = Math.abs(k) - Math.min(a[0], 40) / 900; if (c < m) { m = c; b = t + k; } } return b; }

function* solar(t0, t1, p, min = 0) {
  let g = E.SearchGlobalSolarEclipse(when(t0)); const ob = p && spot(p); let next = null;
  while (jd(g.peak) < t1) {
    const t = jd(g.peak), kind = g.kind === 'total' ? 'TOTAL' : g.kind === 'annular' ? 'RING' : 'PARTIAL'; let here = null;
    if (p) { if (!next || jd(next.peak.time) < t - 1) next = E.SearchLocalSolarEclipse(when(t - 1), ob); if (Math.abs(jd(next.peak.time) - t) < 1) here = next; }
    let e = null; if (here) { const seen = [here.partial_begin, here.peak, here.partial_end].some(x => x.altitude > 0); if (seen) { const pk = here.peak.altitude > 0 ? here.peak : here.partial_begin.altitude > 0 ? here.partial_begin : here.partial_end, full = here.kind !== 'partial'; e = { t: jd(here.peak.time), look: jd(pk.time), here: true, cover: here.obscuration, total: here.kind === 'total', from: jd(here.partial_begin.time), to: jd(here.partial_end.time), low: here.peak.altitude < 0, full, secs: here.total_begin && here.total_end ? (jd(here.total_end.time) - jd(here.total_begin.time)) * 86400 : 0 }; } }
    yield Object.assign({ kind: 'solar', id: 'sun', what: g.kind, t, look: t, here: false, cover: 0, path: g.latitude !== undefined ? { lat: g.latitude, lon: g.longitude } : null, peak: t, title: kind === 'RING' ? '\u201cRING OF FIRE\u201d SOLAR ECLIPSE' : kind + ' SOLAR ECLIPSE' }, e || {});
    g = E.NextGlobalSolarEclipse(g.peak);
  }
}
function* lunar(t0, t1, p) {
  let e = E.SearchLunarEclipse(when(t0)); while (jd(e.peak) < t1) { const t = jd(e.peak); if (e.kind !== 'penumbral') { const half = (e.kind === 'total' ? e.sd_total : e.sd_partial) / 1440, seen = p ? [t - half, t, t + half].filter(x => up('moon', x, p)[0] > 2) : []; yield { kind: 'lunar', id: 'moon', what: e.kind, t, look: seen.includes(t) ? t : seen[0] || t, here: seen.length > 0, whole: seen.length === 3, from: t - e.sd_partial / 1440, to: t + e.sd_partial / 1440, mins: e.sd_total * 2, cover: e.obscuration, title: e.kind === 'total' ? 'TOTAL LUNAR ECLIPSE' : 'PARTIAL LUNAR ECLIPSE' }; } e = E.NextLunarEclipse(e.peak); }
}
const pct = x => Math.max(1, Math.min(99, Math.round(x * 100))) + '%', hm = t => S.jdDate(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
function words(e) { // one plain sentence for an eclipse, for this place
  if (e.kind === 'solar') return !e.here ? 'Not visible from where you are.' : e.full ? (e.total ? 'You are in the path. Day turns to night for ' + (e.secs >= 60 ? Math.floor(e.secs / 60) + ' min ' : '') + Math.round(e.secs % 60) + ' s at ' + hm(e.t) + '.' : 'You are in the path of the ring at ' + hm(e.t) + '. Eye protection the whole time.') : `From here ${pct(e.cover)} of the Sun is covered${e.low ? ', but it is greatest while the Sun is down' : ' at ' + hm(e.t)}. Never look without eclipse glasses.`;
  return !e.here ? 'The Moon is below your horizon for this one.' : (e.what === 'total' ? `The full Moon turns copper red for ${Math.round(e.mins)} minutes, middle at ${hm(e.t)}.` : `Earth\u2019s shadow bites ${pct(e.cover)} of the Moon at ${hm(e.t)}.`) + (e.whole ? '' : ' Only part of it happens while the Moon is up here.');
}

// Close pairs among the bright planets and the Moon. Steps a day at a time and closes in on each minimum.
function* pairs(t0, t1, p, set, limit, step = 1) {
  for (const [a, b] of set) { let x = between(a, b, t0 - step), y = between(a, b, t0); for (let t = t0 + step; t < t1 + step; t += step) { const z = between(a, b, t); if (y <= x && y < z && y < limit * 3 + step * 13 * (a === 'moon')) { let lo = t - 2 * step, hi = t; for (let i = 0; i < 18; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (between(a, b, m1) < between(a, b, m2)) hi = m2; else lo = m1; } const T = (lo + hi) / 2, s = between(a, b, T); if (s < limit && T >= t0 && T < t1) yield { t: T, a, b, sep: s }; } x = y; y = z; } }
}
const gap = d => d >= 1 ? d.toFixed(1) + '\u00b0' : Math.round(d * 60) + '\u2032';
function* events(t0, days, p) { // yields as it goes so the page never stalls
  const t1 = t0 + days, y0 = S.jdDate(t0).getUTCFullYear(), y1 = S.jdDate(t1).getUTCFullYear();
  let q = E.SearchMoonQuarter(when(t0)); while (jd(q.time) < t1) { const t = jd(q.time); if (q.quarter === 2) { const km = S.len(S.moonGeo(t)); yield { kind: 'moon', id: 'moon', t, look: bestTime('moon', t, p, .5, 10, -4) || t, here: true, star: km < 360500 ? 2 : 1, title: km < 360500 ? 'FULL MOON, AND A BIG ONE' : 'FULL MOON', text: km < 360500 ? `Closer than usual at ${Math.round(km).toLocaleString('en-US')} km, so a little larger and brighter.` : 'Up all night. Good for the Moon itself, poor for anything faint.' }; } if (q.quarter === 0) yield { kind: 'new', id: 'moon', t, look: null, here: true, star: 1, title: 'NEW MOON', text: 'No moonlight, so these are the darkest nights of the month: the time for galaxies and nebulae.' }; q = E.NextMoonQuarter(q); }
  yield null; for (const e of lunar(t0, t1, p)) { e.star = e.here ? 3 : 1; e.text = words(e); yield e; }
  yield null; for (const e of solar(t0, t1, p)) { e.star = e.here ? 3 : e.what === 'total' ? 2 : 1; e.text = words(e); yield e; }
  yield null;
  for (let y = y0 - 1; y <= y1; y++) for (const [n, lon, zhr, ra, de] of SHOWERS) { const at = E.SearchSunLongitude(lon + (y - 2000) * .013969, when(Date.UTC(y, 0, 1) / 864e5 + 2440587.5), 370); if (!at) continue; const t = jd(at); if (t < t0 || t >= t1) continue;
    const m = moon(t), ob = spot(p); let b = null, ba = 12; for (let k = -.5; k <= .5; k += 1 / 48) { const h = E.Horizon(when(t + k), ob, ra / 15, de, null); if (h.altitude > ba && up('sun', t + k, p)[0] < -10) { ba = h.altitude; b = t + k; } }
    yield { kind: 'meteor', id: 'x:' + (RADIANT[n] || n), t, look: b || t, here: !!b, star: zhr >= 90 ? 3 : zhr > 17 ? 2 : 1, title: n.toUpperCase() + ' AT THEIR PEAK', text: `${b ? 'Up to ' + zhr + ' meteors an hour under a perfect sky, best around ' + hm(b) + '.' : 'The source stays too low from here.'} ${m.lit < .25 ? 'Little or no moonlight.' : m.lit > .7 ? 'Bright moonlight will hide the faint ones.' : 'Some moonlight.'}` }; }
  yield null;
  for (const id of ['mars', 'jupiter', 'saturn', 'uranus', 'neptune']) { let r = E.SearchRelativeLongitude(BODY[id], 0, when(t0)); while (jd(r) < t1) { const t = jd(r), au = E.GeoVector(BODY[id], r, true).Length(), near = id === 'mars' && au < .4; yield { kind: 'planet', id, t, look: bestTime(id, t, p, .5, 10) || t, here: true, star: near ? 3 : id === 'uranus' || id === 'neptune' ? 1 : 2, title: NAME[id].toUpperCase() + ' AT ITS BEST', text: `Opposite the Sun, so up all night and at its nearest: ${(au * 149.597871).toFixed(0)} million km.${id === 'saturn' ? ' Any telescope shows the rings.' : id === 'jupiter' ? ' Binoculars show its four big moons.' : near ? ' One of its closest visits in years.' : ''}` }; r = E.SearchRelativeLongitude(BODY[id], 0, when(t + 60)); } yield null; }
  for (const id of ['mercury', 'venus']) { let r = E.SearchMaxElongation(BODY[id], when(t0)); while (jd(r.time) < t1) { const t = jd(r.time), eve = r.visibility === 'evening', b = bestTime(id, t, p, .5, 3, -4); yield { kind: 'planet', id, t, look: b || t, here: !!b, star: id === 'venus' ? 2 : 1, title: NAME[id].toUpperCase() + ' FARTHEST FROM THE SUN', text: `${r.elongation.toFixed(0)}\u00b0 out. Look ${eve ? 'west after sunset' : 'east before sunrise'}${id === 'mercury' ? '; this is one of the few chances to see it' : ''}.` }; r = E.SearchMaxElongation(BODY[id], when(t + 5)); } yield null; }
  const pl = []; for (let i = 0; i < EYE.length; i++) for (let j = i + 1; j < EYE.length; j++) pl.push([EYE[i], EYE[j]]);
  for (const pr of pl) { for (const c of pairs(t0, t1, p, [pr], 2.2)) { const l = bestTime(c.a, c.t, p, .6, 5, -5); yield { kind: 'pair', id: c.b, t: c.t, look: l || c.t, here: !!l, star: c.sep < .6 && l ? 3 : l ? 2 : 1, title: `${NAME[c.a]} MEETS ${NAME[c.b]}`.toUpperCase(), text: `Only ${gap(c.sep)} apart. ${l ? 'Both fit in one binocular view.' : 'Too close to the Sun to see from here.'}` }; } yield null; }
  for (const b of EYE) { for (const c of pairs(t0, t1, p, [['moon', b]], 3)) { const l = bestTime(b, c.t, p, .4, 6, -5); if (l) yield { kind: 'pair', id: b, t: l, look: l, here: true, star: c.sep < 1.3 && b !== 'mercury' ? 2 : 1, title: `THE MOON VISITS ${NAME[b].toUpperCase()}`, text: `A pretty pairing for the naked eye, ${gap(between('moon', b, l))} apart at ${hm(l)}.` }; } yield null; }
  for (let y = y0; y <= y1; y++) { const s = E.Seasons(y); for (const [k, n, x] of [['mar_equinox', 'EQUINOX', 'Day and night are nearly equal everywhere on Earth.'], ['jun_solstice', 'SOLSTICE', (p.lat >= 0 ? 'The longest day of the year here.' : 'The shortest day of the year here.')], ['sep_equinox', 'EQUINOX', 'Day and night are nearly equal everywhere on Earth.'], ['dec_solstice', 'SOLSTICE', (p.lat >= 0 ? 'The longest night of the year here.' : 'The longest day of the year here.')]]) { const t = jd(s[k]); if (t >= t0 && t < t1) yield { kind: 'season', id: 'sun', t, look: null, here: true, star: 1, title: n, text: x }; } }
  for (const id of ['mercury', 'venus']) { const r = E.SearchTransit(BODY[id], when(t0)); if (jd(r.peak) < t1) yield transit(id, r, p); }
  for (const [t, id, star, title, text] of ONCE) if (t >= t0 && t < t1) yield { kind: 'once', id, t, look: t, here: true, star, title, text };
}
const transit = (id, r, p) => { const t = jd(r.peak), a = p ? up('sun', t, p)[0] : 1; return { kind: 'transit', id: 'sun', t, look: t, here: a > 0, star: 3, title: NAME[id].toUpperCase() + ' CROSSES THE SUN', text: 'A tiny black dot creeps across the face of the Sun. ' + (a > 0 ? 'Needs a telescope with a proper solar filter.' : 'It happens at night here.') }; };

// ---- one lifetime ------------------------------------------------------------
function ages(birth, t) { const d = t - birth; return Object.keys(YEAR).map(id => { const n = d / YEAR[id]; return { id, name: id === 'earth' ? 'Earth' : NAME[id], age: n, next: Math.floor(n + 1), at: birth + Math.floor(n + 1) * YEAR[id] }; }); }
// stars whose light left them in the year you were born: [{name, ly, id}] nearest in age first
function birthStars(birth, t, stars) { const y = (t - birth) / 365.25; return { ly: y, passed: stars.filter(s => s.ly && s.ly <= y).length, near: stars.filter(s => s.ly && s.names && s.names.length).map(s => ({ s, d: Math.abs(s.ly - y) })).sort((a, b) => a.d - b.d).slice(0, 3).map(x => x.s), next: stars.filter(s => s.ly && s.names && s.names.length && s.ly > y).sort((a, b) => a.ly - b.ly)[0] || null }; }
function* life(birth, t, p) { // the rare things, from birth to a hundred and one
  const t1 = birth + 101 * 365.25, big = [];
  for (const [T, id, star, title, text] of ONCE) if (T > birth && T < t1) yield { kind: 'once', id, t: T, look: T, here: true, star: 3, title, text };
  if (2446470 > birth) yield { kind: 'once', id: 'halley', t: 2446470.95, look: 2446470.95, here: true, star: 2, title: 'HALLEY\u2019S COMET PASSED BY', text: 'Its last visit. Spacecraft flew out to meet it.' };
  yield null; let n = 0; for (const e of solar(birth, t1, p)) { if (e.here && (e.full || e.cover > .75)) { e.star = e.total ? 3 : 2; e.text = words(e); yield e; } if (++n % 6 === 0) yield null; }
  for (const e of lunar(Math.max(birth, t), Math.min(t1, t + 40 * 365.25), p)) if (e.what === 'total' && e.whole) { e.star = 2; e.text = words(e); yield e; }
  yield null; for (const c of pairs(birth, t1, p, [['jupiter', 'saturn']], 1.6, 6)) yield { kind: 'pair', id: 'saturn', t: c.t, look: bestTime('jupiter', c.t, p, .6, 4, -4) || c.t, here: true, star: 3, title: 'THE GREAT CONJUNCTION', text: `Jupiter and Saturn meet, ${gap(c.sep)} apart. It happens about every 20 years.` };
  yield null; for (const id of ['mercury', 'venus']) { let r = E.SearchTransit(BODY[id], when(birth)), k = 0; while (jd(r.peak) < t1 && k++ < 20) { const e = transit(id, r, p); if (id === 'venus' || e.here && e.t > t) yield e; r = E.NextTransit(BODY[id], r.finish); } yield null; }
  let r = E.SearchRelativeLongitude('Mars', 0, when(Math.max(birth, t))); while (jd(r) < t1) { const au = E.GeoVector('Mars', r, true).Length(); if (au < .385) yield { kind: 'planet', id: 'mars', t: jd(r), look: bestTime('mars', jd(r), p, .5, 8) || jd(r), here: true, star: 2, title: 'MARS COMES CLOSE', text: `${(au * 149.597871).toFixed(1)} million km away, about as near as it gets.` }; r = E.SearchRelativeLongitude('Mars', 0, when(jd(r) + 60)); }
}

// A calendar file that any phone or computer can import.
function ics(evs) {
  const z = t => S.jdDate(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), x = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n'), fold = l => { const out = []; let s = l; while (new TextEncoder().encode(s).length > 73) { let k = 73; while (new TextEncoder().encode(s.slice(0, k)).length > 73) k--; out.push(s.slice(0, k)); s = ' ' + s.slice(k); } out.push(s); return out.join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orrery//Sky events//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Orrery sky', ...evs.flatMap(e => { const t = e.look || e.t; return ['BEGIN:VEVENT', `UID:${e.kind}-${e.t.toFixed(3)}-${String(e.id).replace(/[^a-z0-9]/gi, '')}@orrery`, 'DTSTAMP:' + z(S.jdNow()), 'DTSTART:' + z(t), 'DTEND:' + z(t + 1 / 24), 'SUMMARY:' + x(nice(e.title)), 'DESCRIPTION:' + x(e.text || ''), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + x(nice(e.title)), 'TRIGGER:-PT3H', 'END:VALARM', 'END:VEVENT']; }), 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
const nice = s => { const l = s.toLowerCase().replace(/\b(sun|moon|earth|mercury|venus|mars|jupiter|saturn|uranus|neptune|halley|apophis|perseids|geminids|quadrantids|lyrids|orionids|leonids|ursids|eta aquariids|southern delta aquariids|tv)\b/g, m => m === 'tv' ? 'TV' : m.replace(/\b[a-z]/g, c => c.toUpperCase())); return l[0] === '\u201c' ? '\u201c' + cap(l.slice(1)) : cap(l); };

root.ALMANAC = { tonight, moon, events, life, ages, birthStars, solar, lunar, words, up, between, bestTime, ics, nice, NAME, EYE, YEAR, SHOWERS };
if (typeof module !== 'undefined' && module.exports) module.exports = root.ALMANAC;
})(typeof window !== 'undefined' ? window : globalThis);
