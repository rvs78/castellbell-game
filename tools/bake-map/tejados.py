"""Color medio de cada tejado según la ortofoto vigente del ICGC (CC BY 4.0).
Uso: python3 tools/bake-map/tejados.py <carpeta_temporal>"""
import sys, os, io, math, json, gzip, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageDraw
T = sys.argv[1]; os.makedirs(T, exist_ok=True); LA, LO = 41.6290, 1.8620; KX, KZ = 111320 * math.cos(math.radians(LA)), 111132
m = json.loads(gzip.open('public/map/map.dat').read()); R, B = .5, 512; W, H = m['nx'] * 4, m['nz'] * 4
def tile(q):
    i, j = q; p = f'{T}/o_{i}_{j}.jpg'
    if not os.path.exists(p):
        x, z = m['x0'] + i * B, m['z0'] + j * B; b = (LO + x / KX, LA - (z + B) / KZ, LO + (x + B) / KX, LA - z / KZ)
        u = f'https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=ortofoto_color_vigent&STYLES=&SRS=EPSG:4326&BBOX={b[0]},{b[1]},{b[2]},{b[3]}&WIDTH={int(B / R)}&HEIGHT={int(B / R)}&FORMAT=image/jpeg'
        d = urllib.request.urlopen(u, timeout=45).read(); Image.open(io.BytesIO(d)).verify(); open(p, 'wb').write(d)
    return q, Image.open(p).convert('RGB')
Q = [(i, j) for i in range(math.ceil(W / B)) for j in range(math.ceil(H / B))]; O = Image.new('RGB', (int(math.ceil(W / B) * B / R), int(math.ceil(H / B) * B / R)))
with cf.ThreadPoolExecutor(6) as p:
    for (i, j), im in p.map(tile, Q): O.paste(im, (int(i * B / R), int(j * B / R)))
O.save(T + '/orto.jpg', quality=92); A = np.asarray(O, np.float32); out = {}
for k, b in enumerate(m['buildings']):
    r = b if isinstance(b[0], (int, float)) else b[-1]; r = r[4:] if len(b) > 5 else b[-1]
    P = [((r[i] - m['x0']) / R, (r[i + 1] - m['z0']) / R) for i in range(0, len(r) - 1, 2)]; xs, ys = [p[0] for p in P], [p[1] for p in P]
    a, c, e, f = int(max(0, min(xs))), int(max(0, min(ys))), int(min(A.shape[1], max(xs) + 1)), int(min(A.shape[0], max(ys) + 1))
    if e - a < 3 or f - c < 3: continue
    M = Image.new('L', (e - a, f - c)); ImageDraw.Draw(M).polygon([(x - a, y - c) for x, y in P], fill=1); s = A[c:f, a:e][np.asarray(M) > 0]
    if len(s) < 12: continue
    l = s.mean(1); s = s[l >= np.percentile(l, 45)]; out[k] = [int(v) for v in np.median(s, 0)] # la mitad iluminada evita las sombras
print(len(out), 'de', len(m['buildings'])); json.dump(out, open(T + '/tejados.json', 'w'))

# Arbolado urbano: manchas verdes oscuras fuera de edificios y calzadas
g = A[::2, ::2]; exg = 2 * g[..., 1] - g[..., 0] - g[..., 2]; lum = g.mean(2); veg = ((exg > 12) & (lum < 120)).astype(np.float32)
mask = Image.new('L', (g.shape[1], g.shape[0]), 1); D = ImageDraw.Draw(mask); X = lambda x, z: (x - m['x0'], z - m['z0'])
for b in m['buildings']: D.polygon([X(b[i], b[i + 1]) for i in range(4, len(b) - 1, 2)], fill=0)
KD = {'residential', 'tertiary', 'secondary', 'primary', 'trunk', 'living_street', 'unclassified', 'service', 'rail'}
for r in m['roads']:
    if r[0] in KD: D.line([X(r[5][i], r[5][i + 2]) for i in range(0, len(r[5]) - 2, 3)], fill=0, width=int(r[1] + 1))
veg *= np.asarray(mask)
def box(a, k):
    c = np.cumsum(np.cumsum(np.pad(a, ((k + 1, k), (k + 1, k))), 0), 1); w = 2 * k + 1; return (c[w:, w:] - c[:-w, w:] - c[w:, :-w] + c[:-w, :-w]) / w ** 2
f2, f4, trees = box(veg, 2), box(veg, 4), []; yy, xx = np.where(f2 > .55); order = np.argsort(-f2[yy, xx]); used = np.zeros(g.shape[:2], bool)
u = Image.new('L', (g.shape[1], g.shape[0]), 0); U = ImageDraw.Draw(u)
for b in m['buildings']: x, z = X(b[4], b[5]); U.ellipse((x - 28, z - 28, x + 28, z + 28), fill=1)
u = np.asarray(u)
for q in order:
    j, i = yy[q], xx[q]
    if used[j, i] or not u[j, i]: continue
    used[max(0, j - 5):j + 6, max(0, i - 5):i + 6] = True; r = 4 if f4[j, i] > .6 else 2.6
    trees += [int(i + m['x0']), int(j + m['z0']), int(r * 10)]
o = [0] * len(m['buildings'])
for k, c in out.items(): o[k] = c[0] << 16 | c[1] << 8 | c[2]
b = gzip.compress(json.dumps({'roofs': o, 'trees': trees}, separators=(',', ':')).encode(), 9, mtime=0); open('public/map/orto.dat', 'wb').write(b); print(len(b), 'bytes', len(trees) // 3, 'árboles')
