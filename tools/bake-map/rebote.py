"""Luz rebotada del centro: cuánto cielo tapan las casas a ras de suelo y de qué color son las que lo tapan.
Uso: python3 tools/bake-map/rebote.py. Lee map.dat, height.dat y alturas.dat; escribe public/map/rebote.dat, 512 x 512 celdas de 2 m
en cuatro bytes: rojo, verde y azul de lo tapado, y cota del suelo ((y - 120) / 0,6)."""
import json, gzip, math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
N, P, X0, Z0 = 512, 2, -400, -512 # los mismos valores que en src/world/rebote.ts
g = lambda n: gzip.open(f'public/map/{n}.dat').read()
m = json.loads(g('map')); med = json.loads(g('alturas')); S = m['s']
q = np.frombuffer(g('height'), '<u2').reshape(m['nz'] + 1, m['nx'] + 1); suelo = (np.cumsum(q.astype(np.int64), 1) & 0xffff) / 50 + 50
zz, xx = np.mgrid[0:N, 0:N]; G = nd.map_coordinates(suelo, [(Z0 + (zz + .5) * P - m['z0']) / S, (X0 + (xx + .5) * P - m['x0']) / S], order=1)
def rnd(n): v = math.sin(n * 127.1 + 311.7) * 43758.5453; return v - math.floor(v)
MURO = [np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]) ** 2.2 for c in 'e9dcc0 dcb98f f2ead9 cf9a72 e6cdab f4f0e6 c08f6c d9d2c2 b06d4f e3b9a0 eadfa9'.split()]
I = Image.new('I', (N, N), 0); D = ImageDraw.Draw(I)
for k, b in enumerate(m['buildings']): D.polygon([((b[i] - X0) / P, (b[i + 1] - Z0) / P) for i in range(4, len(b) - 1, 2)], fill=k + 1)
I = np.asarray(I); top = np.array([0] + [b[2] + (a[0] / 10 if a else b[1] * 3) for a, b in zip(med, m['buildings'])]); col = np.array([[.3, .28, .24]] + [MURO[int(rnd(b[0] * 1.37) * 11)] for b in m['buildings']])
H = np.where(I > 0, top[I], G); C = col[I]; ojo = G + .8; R = np.zeros((N, N, 3)); K = 24
for a in range(K):
    s, c = math.sin(2 * math.pi * a / K), math.cos(2 * math.pi * a / K); t = np.zeros((N, N)); w = np.zeros((N, N, 3))
    for d in range(1, 24):
        j, i = np.clip(zz + round(s * d), 0, N - 1), np.clip(xx + round(c * d), 0, N - 1); e = (H[j, i] - ojo) / (d * P); f = e > t
        t = np.where(f, e, t); w[f] = C[j, i][f]
    R += w * (t ** 2 / (1 + t ** 2))[..., None] / K # parte del cielo que tapa esa dirección
# dentro de las casas se copia lo de la calle más cercana, para que no se cuele al interpolar
_, (j, i) = nd.distance_transform_edt(I > 0, return_indices=True); R = nd.gaussian_filter(R[j, i], (1, 1, 0)); G = G[j, i]
o = np.dstack([np.clip(R, 0, 1), np.clip((G - 120) / 153, 0, 1)]); o = (o * 255 + .5).astype('uint8')
f = 'public/map/rebote.dat'; open(f, 'wb').write(gzip.compress(o.tobytes(), 9, mtime=0)); print(os.path.getsize(f), 'bytes; tapado medio', R.mean((0, 1)), 'cota', G.min(), G.max())
