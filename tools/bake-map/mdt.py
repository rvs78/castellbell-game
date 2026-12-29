"""Terreno real del ICGC: modelo de 1 m con LiDAR 2021-2023 (CC BY 4.0), leído del WMS elevacions-territorial.
El servidor estira los grises de cada imagen: cada tesela se calibra con cinco cotas consultadas. Las teselas se guardan en raw/mdt."""
import io, json, math, os, re, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
B, CAPA = 256, 'model-elevacions-terreny-catalunya-lidar-1m-2021-2023'
def mdt(X0, Z0, W, H, geo, carpeta):
    "Devuelve f(x, z) con la cota en metros. geo(x, z) da longitud y latitud. Fuera del recuadro repite el borde."
    os.makedirs(carpeta, exist_ok=True)
    def pide(i, j, resto):
        x, z = X0 + i * B, Z0 + j * B; (a, d), (c, b) = geo(x, z), geo(x + B, z + B)
        u = ('https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms?SERVICE=WMS&VERSION=1.1.1'
            f'&LAYERS={CAPA}&STYLES=&SRS=EPSG:4326&BBOX={a},{b},{c},{d}&WIDTH={B}&HEIGHT={B}&FORMAT=image/png&{resto}')
        for k in range(4):
            try: return urllib.request.urlopen(u, timeout=60).read()
            except OSError:
                if k == 3: raise
    def tile(q):
        i, j = q; p = f'{carpeta}/{i}_{j}'
        if not os.path.exists(p + '.json'):
            d = pide(i, j, 'REQUEST=GetMap'); g = np.asarray(Image.open(io.BytesIO(d)).convert('RGB'))[..., 0].astype(float); K = []
            for v in np.linspace(g.min(), g.max(), 5):
                y, x = np.unravel_index(np.argmin(np.abs(g - v)), g.shape)
                t = pide(i, j, f'REQUEST=GetFeatureInfo&QUERY_LAYERS={CAPA}&INFO_FORMAT=text/plain&X={x}&Y={y}').decode()
                K.append([g[y, x], float(re.search(r"value_0 = '([-\d.e]+)", t)[1])])
            open(p + '.png', 'wb').write(d); json.dump(K, open(p + '.json', 'w'))
        K = np.array(json.load(open(p + '.json'))); a, b = np.polyfit(K[:, 0], K[:, 1], 1)
        return q, a * np.asarray(Image.open(p + '.png').convert('RGB'), np.float32)[..., 0] + b, a, np.abs(a * K[:, 0] + b - K[:, 1]).max()
    n, m = math.ceil(W / B), math.ceil(H / B); A = np.zeros((m * B, n * B), np.float32); E = []
    with cf.ThreadPoolExecutor(4) as p:
        for (i, j), g, a, e in p.map(tile, [(i, j) for i in range(n) for j in range(m)]): A[j * B:(j + 1) * B, i * B:(i + 1) * B] = g; E.append((a, e))
    E = np.array(E); print('MDT: escalón máximo %.2f m, error máximo %.2f m' % tuple(E.max(0)))
    return lambda x, z: map_coordinates(A, [np.asarray(z) - Z0 - .5, np.asarray(x) - X0 - .5], order=1, mode='nearest')
