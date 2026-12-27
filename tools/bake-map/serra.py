"""Relieve detallado de Montserrat (Terrain Tiles, AWS Open Data) y posición de sus agujas.
Uso: python3 tools/bake-map/serra.py <carpeta_temporal>"""
import sys, os, math, json, gzip, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image
T, Z, X, Y = sys.argv[1], 13, range(4135, 4139), range(3051, 3055); os.makedirs(T, exist_ok=True)
def tile(q):
    p = f'{T}/{q[0]}_{q[1]}.png'
    if not os.path.exists(p): open(p, 'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{q[0]}/{q[1]}.png', timeout=40).read())
    a = np.asarray(Image.open(p).convert('RGB'), np.float32); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
with cf.ThreadPoolExecutor(8) as p: R = list(p.map(tile, [(x, y) for y in Y for x in X]))
H = np.vstack([np.hstack(R[k * 4:k * 4 + 4]) for k in range(4)]); N = 2 ** Z * 256; X0, Y0 = X[0] * 256, Y[0] * 256
LA, LO = 41.6290, 1.8620; KX, KZ = 111320 * math.cos(math.radians(LA)), 111132
def px(x, z):
    lon, lat = LO + x / KX, LA - z / KZ; return (lon + 180) / 360 * N - X0, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N - Y0
def world(i, j):
    lon = (X0 + i) / N * 360 - 180; lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (Y0 + j) / N)))); return (lon - LO) * KX, (LA - lat) * KZ
def at(x, z):
    i, j = px(x, z); a, b = int(i), int(j); u, v = i - a, j - b; return (H[b, a] * (1 - u) + H[b, a + 1] * u) * (1 - v) + (H[b + 1, a] * (1 - u) + H[b + 1, a + 1] * u) * v
s, x0, z0, nx, nz = 50, -9000, -400, 148, 112
h = [[round(float(at(x0 + i * s, z0 + j * s))) for i in range(nx + 1)] for j in range(nz + 1)]
nee = []
for j in range(10, H.shape[0] - 10):
    for i in range(10, H.shape[1] - 10):
        v = H[j, i]
        if v < 620 or v < H[j - 2:j + 3, i - 2:i + 3].max(): continue
        pr = v - H[j - 7:j + 8, i - 7:i + 8].mean()
        if pr < 9: continue
        x, z = world(i, j)
        if x0 < x < x0 + nx * s and z0 < z < z0 + nz * s: nee += [round(x), round(z), round(float(v)), round(float(pr))]
b = gzip.compress(json.dumps({'s': s, 'x': x0, 'z': z0, 'nx': nx, 'nz': nz, 'h': sum(h, []), 'n': nee}, separators=(',', ':')).encode(), 9, mtime=0)
open('public/map/serra.dat', 'wb').write(b); print(len(b), 'bytes', len(nee) // 4, 'agujas', max(map(max, h)))
