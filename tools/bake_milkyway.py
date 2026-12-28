#!/usr/bin/env python3
"""Paints img/milkyway.jpg, the all-sky glow behind the stars. Run from the repository root.

Light comes from three real things: counts of catalogued stars (data/stars9.js), the Milky Way brightness
outline from d3-celestial (data/milkyway.jpg) and the places of catalogued glowing nebulae (data/deep.js).
The fine grain and the exact shape of the dust lanes are painted, so this is a picture, not a survey.
Equirectangular, J2000. Left edge is RA 180, right ascension grows to the right, north is up.
"""
import re, base64, sys
import numpy as np
from PIL import Image

W, H = 1440, 720
D = np.pi / 180
rng = np.random.default_rng(1977)

ra = ((np.arange(W) + .5) / W * 360 - 180) * D
de = (90 - (np.arange(H) + .5) / H * 180) * D
RA, DE = np.meshgrid(ra, de)
v = np.stack([np.cos(DE) * np.cos(RA), np.cos(DE) * np.sin(RA), np.sin(DE)], -1)
G = np.array([[-.0548755604, -.8734370902, -.4838350155], [.4941094279, -.4448296300, .7469822445], [-.8676661490, -.1980763734, .4559837762]])
g = v @ G.T
l = np.arctan2(g[..., 1], g[..., 0]) / D            # galactic longitude, -180..180, 0 is the centre
b = np.arcsin(np.clip(g[..., 2], -1, 1)) / D

# smooth value noise on the sphere, so there is no seam anywhere
def noise3(p, seed):
    r = np.random.default_rng(seed); T = r.random((32, 32, 32))
    i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); i %= 32; j = (i + 1) % 32
    c = lambda a, b_, c_: T[a, b_, c_]
    x0, y0, z0 = i[..., 0], i[..., 1], i[..., 2]; x1, y1, z1 = j[..., 0], j[..., 1], j[..., 2]
    fx, fy, fz = f[..., 0], f[..., 1], f[..., 2]; m = lambda a, b_, t: a + (b_ - a) * t
    return m(m(m(c(x0, y0, z0), c(x1, y0, z0), fx), m(c(x0, y1, z0), c(x1, y1, z0), fx), fy),
             m(m(c(x0, y0, z1), c(x1, y0, z1), fx), m(c(x0, y1, z1), c(x1, y1, z1), fx), fy), fz)
def fbm(scale, seed, oct=5, ridged=False):
    s = 0; a = .5; t = 0
    for o in range(oct):
        n = noise3((g + 1.7) * scale * 2 ** o + o * 7.3, seed + o)
        s = s + a * ((1 - np.abs(2 * n - 1)) if ridged else n); t += a; a *= .55
    return s / t

def blur(a, deg):                                    # wraps in RA, widens toward the poles near enough for a glow
    n = int(deg / 180 * H * 3) * 2 + 1; k = np.exp(-.5 * ((np.arange(n) - n // 2) / (deg / 180 * H)) ** 2); k /= k.sum()
    p = n // 2; q = np.concatenate([a[:, -p:], a, a[:, :p]], 1)
    q = np.apply_along_axis(lambda r: np.convolve(r, k, 'valid'), 1, q)
    q = np.concatenate([np.repeat(q[:1], p, 0), q, np.repeat(q[-1:], p, 0)], 0)
    return np.apply_along_axis(lambda r: np.convolve(r, k, 'valid'), 0, q)

# 1. star counts
raw = base64.b64decode(re.search(r"XSTARS='([^']+)'", open('data/stars9.js').read()).group(1))
s = np.frombuffer(raw[:len(raw) // 6 * 6], dtype=np.dtype([('ra', '<u2'), ('de', '<u2'), ('m', 'u1'), ('c', 'u1')]))
sra = (s['ra'] / 65536 * 360 + 180) % 360; sde = s['de'] / 65535 * 180 - 90
cnt = np.histogram2d(90 - sde, sra, bins=[H, W], range=[[0, 180], [0, 360]])[0]
area = np.cos(DE).clip(.03)
stars = blur(cnt, 2.4) / blur(area, 2.4); stars = np.clip((stars / np.median(stars) - .8) / 2.6, 0, 1.2)

# 2. the outline, softened (its left edge is RA 180 too)
out = np.asarray(Image.open('data/milkyway.jpg').resize((W, H), Image.BICUBIC), float) / 255
out = blur(out, .8)

# 3. a plain model of the disc and the central bulge, to give it an even falloff
al = np.abs(l)
h = 5.5 + 7 * np.exp(-(al / 22) ** 2)
disc = np.exp(-(np.abs(b + .8) / h) ** 1.35) * (.30 + .5 * np.exp(-(al / 55) ** 2) + .16 * np.exp(-((l - 78) / 14) ** 2) + .2 * np.exp(-((l + 72) / 16) ** 2))
bulge = np.exp(-(l / 11) ** 2 - ((b + 1.5) / 6.5) ** 2) * .75

grain = fbm(5, 11, 6); fine = fbm(17, 37, 4)
lum = (disc * (.45 + .9 * out / .45) * .62 + bulge * .8 + out * .42 + stars * disc * .5) * (.45 + 1.1 * grain) * (.75 + .5 * fine)

# dust: the Great Rift, thickest just north of the plane from the centre to Cygnus, thinner everywhere else
rift = np.exp(-((b - 1.0 - 2.4 * np.sin(np.clip(l, 0, 90) * 2 * D)) / 3.0) ** 2) * (np.exp(-((l - 28) / 42) ** 2) + .45)
web = np.clip((fbm(6.5, 71, 6, True) - .52) * 3.4, 0, 1); veil = np.clip((fbm(3.2, 91, 5) - .36) * 3, 0, 1)
coal = np.exp(-(((l + 57) / 3.2) ** 2 + ((b + .5) / 2.6) ** 2))              # the Coalsack
tau = np.clip(rift * (1.9 * web + 1.1 * veil) + 1.5 * coal + .9 * web * np.exp(-(b / 7) ** 2), 0, 3)

warm = np.exp(-(al / 48) ** 2) * np.exp(-(b / 16) ** 2)
base = np.array([.60, .69, 1.0]) * (1 - warm[..., None]) + np.array([1.0, .80, .58]) * warm[..., None]
rgb = lum[..., None] * base
rgb *= np.exp(-tau[..., None] * np.array([.75, .95, 1.15]))                 # dust eats blue first
rgb += (np.exp(-(b / 9) ** 2) * (.2 + warm) * np.clip(tau, 0, 1) * lum)[..., None] * np.array([.10, .035, .03])

# 4. nebulae that glow, and the two Magellanic Clouds, where they really are
def spot(r, d, size, col, amt):
    c = np.array([np.cos(d * D) * np.cos(r * D), np.cos(d * D) * np.sin(r * D), np.sin(d * D)])
    a = np.arccos(np.clip(v @ c, -1, 1)) / D
    global rgb; rgb = rgb + (amt * np.exp(-(a / size) ** 2) * (.45 + 1.1 * fbm_f))[..., None] * np.array(col)
fbm_f = fbm(26, 137, 3); n = 0
for row in re.search(r'XDSO="([^"]+)"', open('data/deep.js').read()).group(1).split('\\n'):
    f = row.split('|')
    if len(f) < 9 or f[3] not in 'NB' or not f[7] or float(f[7]) < 35: continue
    r_, d_ = float(f[4]) * D, float(f[5]) * D
    lat = np.arcsin(np.clip(G[2] @ np.array([np.cos(d_) * np.cos(r_), np.cos(d_) * np.sin(r_), np.sin(d_)]), -1, 1)) / D
    if float(f[7]) > 90 and abs(lat) > 24: continue   # huge clouds of faint dust, not things that glow
    size = min(float(f[7]) / 60, 5); spot(float(f[4]), float(f[5]), max(.55, size * .55), [1.0, .30, .42], min(.20, .06 + .035 * size)); n += 1
spot(80.9, -69.7, 2.6, [.75, .82, 1.0], .50); spot(80.2, -69.0, 1.2, [1, .85, .8], .22); spot(13.2, -72.8, 1.3, [.75, .84, 1.0], .36); spot(10.68, 41.27, .8, [1, .9, .75], .28)

rgb = 1 - np.exp(-rgb * 1.55)                                              # roll the highlights off
rgb = np.clip(rgb + (rng.random(rgb.shape) - .5) / 255, 0, 1)
Image.fromarray((rgb * 255).round().astype('uint8')).save('img/milkyway.jpg', quality=82, optimize=True, progressive=True)
print('nebulae', n, 'max', rgb.max().round(2)); 
