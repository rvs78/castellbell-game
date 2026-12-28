"""Descarga texturas CC0 de Poly Haven y las empaqueta en dos láminas (color y relieve+rugosidad).
Las ocho últimas capas se modelan en Blender con tools/blender/texturas.py.
Uso: python3 tools/textures/bake.py <carpeta_temporal> <carpeta_blender>"""
import json, sys, os, urllib.request, concurrent.futures as cf
from PIL import Image, ImageFilter
import numpy as np
A = ['yellow_plaster', 'rustic_stone_wall', 'red_brick_03', 'clay_roof_tiles_02', 'asphalt_04', 'concrete_pavement', 'leafy_grass', 'forrest_ground_01', 'rock_face_03', 'gravel_ground_01', 'concrete_wall_008', 'wood_planks_grey']
B = ['panot', 'losa', 'persiana', 'mamposteria', 'desconchado', 'tarima', 'lona', 'granito']
T, D, N, C = sys.argv[1], sys.argv[2], 512, 4
H = {'User-Agent': 'Mozilla/5.0 (texture-fetch)'}
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=50).read()
def one(a):
    f = json.loads(get('https://api.polyhaven.com/files/' + a)); o = {}
    for k in ('Diffuse', 'nor_gl', 'arm'):
        p = f'{T}/{a}_{k}.jpg'
        if not os.path.exists(p): open(p, 'wb').write(get(f[k]['1k']['jpg']['url']))
        o[k] = np.asarray(Image.open(p).convert('RGB').resize((N, N), Image.LANCZOS), np.float32) / 255
    return o
with cf.ThreadPoolExecutor(6) as p: L = list(p.map(one, A))
def two(a):
    r = lambda k: np.asarray(Image.open(f'{D}/{a}_{k}.png').convert('RGB'), np.float32) / 255
    return {'Diffuse': r('col') ** (1 / 2.2), 'nor_gl': r('nor'), 'arm': r('arm')}
L += [two(a) for a in B]
R = (len(L) + C - 1) // C; col = np.zeros((R * N, C * N, 3)); nor = np.zeros((R * N, C * N, 3)); mean = []
for i, t in enumerate(L):
    d = t['Diffuse'] ** 2.2
    # quita manchas de baja frecuencia (con envoltura) para que no se note la repetición
    big = np.tile(d, (3, 3, 1)); im = Image.fromarray((np.clip(big, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(90)); low = np.asarray(im, np.float32)[N:2 * N, N:2 * N] / 255 + .004
    m = d.mean((0, 1)); d = d * ((.35 + .65 * m / low) if i < len(A) else 1) * (.45 + .55 * t['arm'][..., :1]); d *= .30 / d.mean() # luminancia media común
    s = (slice(i // C * N, i // C * N + N), slice(i % C * N, i % C * N + N)); d = np.clip(d, 0, 1); col[s] = d ** (1 / 2.2); mean.append([round(float(v), 4) for v in d.mean((0, 1))])
    nor[s] = np.dstack([t['nor_gl'][..., 0], t['nor_gl'][..., 1], t['arm'][..., 1]])
for n, a, q in (('color', col, 82), ('relieve', nor, 84)): Image.fromarray((a * 255 + .5).astype('uint8')).save(f'public/tex/{n}.webp', quality=q, method=6)
json.dump(mean, open('src/world/texmeans.json', 'w')); print(mean, [os.path.getsize(f'public/tex/{n}.webp') for n in ('color', 'relieve')])
