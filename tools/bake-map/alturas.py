"""Alero, cumbrera e inclinación de cada cubierta según el LiDAR territorial del ICGC, 2021-2023 (CC BY 4.0).
Uso: python3 tools/bake-map/alturas.py <carpeta_temporal>. Escribe public/map/alturas.dat.

El modelo de alzadas del ICGC da metros sobre el terreno, pero el servidor estira los grises en cada imagen: cada tesela se
calibra con valores consultados. Por edificio se guarda 0, si no hay medida fiable, o [alero, cumbrera, ángulo, desplazamiento,
pendiente]: decímetros sobre el suelo, grados, decímetros y tanto por ciento. La cubierta es
cumbrera - pendiente * |t - desplazamiento|, con t la distancia al primer vértice en la dirección del ángulo.
Son alturas sobre el suelo, no cotas: el relieve del juego no es el del LiDAR."""
import sys, os, re, io, math, json, gzip, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
T = sys.argv[1]; os.makedirs(T, exist_ok=True); LA, LO = 41.6290, 1.8620; KX, KZ = 111320 * math.cos(math.radians(LA)), 111132
m = json.loads(gzip.open('public/map/map.dat').read()); S, B = m['s'], 512; W, H = m['nx'] * S, m['nz'] * S; X0, Z0 = m['x0'], m['z0']
CAPA = 'model-alcaries-catalunya-lidar-1m-2021-2023'
def pide(i, j, resto):
    x, z = X0 + i * B, Z0 + j * B; b = (LO + x / KX, LA - (z + B) / KZ, LO + (x + B) / KX, LA - z / KZ)
    return urllib.request.urlopen('https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms?SERVICE=WMS&VERSION=1.1.1'
        f'&LAYERS={CAPA}&STYLES=&SRS=EPSG:4326&BBOX={b[0]},{b[1]},{b[2]},{b[3]}&WIDTH={B}&HEIGHT={B}&FORMAT=image/png&{resto}', timeout=60).read()
def tile(q):
    i, j = q; p = f'{T}/b_{i}_{j}'
    if not os.path.exists(p + '.json'):
        d = pide(i, j, 'REQUEST=GetMap'); g = np.asarray(Image.open(io.BytesIO(d)).convert('RGB'))[..., 0]; K = []
        for v in np.linspace(g.min(), g.max(), 5): # cinco niveles de gris por tesela, con su valor en metros
            y, x = np.unravel_index(np.argmin(np.abs(g.astype(float) - v)), g.shape)
            t = pide(i, j, f'REQUEST=GetFeatureInfo&QUERY_LAYERS={CAPA}&INFO_FORMAT=text/plain&X={x}&Y={y}').decode()
            K.append([int(g[y, x]), float(re.search(r"value_0 = '([-\d.e]+)", t)[1])])
        open(p + '.png', 'wb').write(d); json.dump(K, open(p + '.json', 'w'))
    K = np.array(json.load(open(p + '.json'))); a, b = np.polyfit(K[:, 0], K[:, 1], 1); e = np.abs(a * K[:, 0] + b - K[:, 1]).max()
    return q, a * np.asarray(Image.open(p + '.png').convert('RGB'), np.float32)[..., 0] + b, a, e
A = np.zeros((math.ceil(H / B) * B, math.ceil(W / B) * B), np.float32); E = []
with cf.ThreadPoolExecutor(4) as p:
    for (i, j), g, a, e in p.map(tile, [(i, j) for i in range(math.ceil(W / B)) for j in range(math.ceil(H / B))]): A[j * B:(j + 1) * B, i * B:(i + 1) * B] = g; E.append((round(a, 3), round(float(e), 2)))
print('metros por nivel de gris y error de cada tesela', E)
def ajusta(M, h):
    "Mínimos cuadrados en tres pasadas: chimeneas, antenas y ramas quedan fuera."
    k = np.ones(len(h), bool)
    for _ in range(3):
        c = np.linalg.lstsq(M[k], h[k], rcond=None)[0]; e = np.abs(M @ c - h); k = e <= max(.35, np.percentile(e, 80))
    return c, float(np.sqrt(np.mean(np.minimum(e, 1.5) ** 2)))
out = []
for b in m['buildings']:
    r = np.array(b[4:], float).reshape(-1, 2); a = np.floor(r.min(0) - [X0, Z0]).astype(int) - 1; c = np.ceil(r.max(0) - [X0, Z0]).astype(int) + 2
    sup = 4; I = Image.new('L', tuple((c - a) * sup)); ImageDraw.Draw(I).polygon([tuple((p - [X0, Z0] - a) * sup) for p in r], fill=255)
    I = np.asarray(I, np.float32).reshape(c[1] - a[1], sup, c[0] - a[0], sup).mean((1, 3)) / 255
    if (a < 0).any() or c[1] > A.shape[0] or c[0] > A.shape[1]: out.append(0); continue
    F = I > .99; G = np.asarray(Image.fromarray(F).convert('L').filter(ImageFilter.MinFilter(3))) > 0
    if G.sum() >= 12: F = G # sin el borde: mezcla tejado y calle
    zz, xx = np.where(F); h = A[a[1]:c[1], a[0]:c[0]][F]
    if len(h) < 6 or np.median(h) < 1.8: out.append(0); continue
    x, z = xx + a[0] + X0 + .5, zz + a[1] + Z0 + .5; uno = np.ones(len(h)); w = r.mean(0)
    llano = np.stack([uno, x - w[0], z - w[1]], 1) # el suelo en cuesta inclina la alzada: se ajusta a la vez que la cubierta
    c0, e0 = ajusta(llano, h); mejor = (e0, None)
    d = np.roll(r, -1, 0) - r; L = np.hypot(*d.T)
    for g in {round(math.degrees(math.atan2(d[i][1], d[i][0])) + s) % 180 for i in np.argsort(-L)[:3] for s in (0, 90)}:
        n = np.array([math.cos(math.radians(g)), math.sin(math.radians(g))]); t = (np.stack([x, z], 1) - r[0]) @ n; v = (r - r[0]) @ n
        for t0 in np.linspace(v.min(), v.max(), 13)[2:-2]:
            k, e = ajusta(np.column_stack([llano, -np.abs(t - t0)]), h)
            if .12 <= k[3] <= .8 and e < mejor[0]: mejor = (e, (g, t0, k, v))
    e, f = mejor
    if f and e < .62 * e0 and len(h) >= 12:
        g, t0, k, v = f; cum, ale = k[0], k[0] - k[3] * np.abs(v - t0).max(); s = k[3]
    else: g = t0 = s = 0; cum = ale = float(c0[0])
    if ale < 2.2: # el alero no puede quedar bajo la puerta
        if cum < 2.4: out.append(0); continue
        ale = 2.2
    out.append([round(ale * 10), round(cum * 10), int(g), round(float(t0) * 10), round(float(s) * 100)])
d = gzip.compress(json.dumps(out, separators=(',', ':')).encode(), 9, mtime=0); open('public/map/alturas.dat', 'wb').write(d)
k = [o for o in out if o]; print(len(d), 'bytes;', sum(o[4] > 0 for o in k), 'inclinadas,', sum(o[4] == 0 for o in k), 'planas,', len(out) - len(k), 'sin medida')
