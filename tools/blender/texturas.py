"""Modela en Blender las superficies propias del Borràs y las fotografía desde arriba (color, relieve, rugosidad y oclusión).
Uso: python texturas.py <carpeta_salida> [nombre…]   (requiere el paquete `bpy`)"""
import bpy, sys, os, math, random
import numpy as np
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); ONLY = sys.argv[2:]; N = 512

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 24; s.cycles.use_denoising = False
    s.render.resolution_x = s.render.resolution_y = N; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGB'; s.render.image_settings.color_depth = '8'
    s.world = bpy.data.worlds.new('w'); c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 1; o = bpy.data.objects.new('c', c); o.location = (.5, .5, 5); s.collection.objects.link(o); s.camera = o; return s

def grid(h, col, rough):
    """Malla de alturas periódica (n×n) con color y rugosidad por vértice; h en fracción del lado."""
    n = h.shape[0]; k = np.arange(-8, n + 9); i, j = np.meshgrid(k, k); H = h[j % n, i % n]; V = np.stack([(i + .5) / n, (j + .5) / n, H], -1).reshape(-1, 3); m = len(k); a = (np.arange(m - 1)[:, None] * m + np.arange(m - 1)).ravel(); F = np.stack([a, a + 1, a + m + 1, a + m], 1)
    me = bpy.data.meshes.new('g'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool))
    c = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); C = np.concatenate([col[j % n, i % n], rough[j % n, i % n][..., None]], -1).reshape(-1, 4); c.data.foreach_set('color', C.ravel()); o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o); return o

def shoot(name, o, bump):
    s = bpy.context.scene
    for kind in ('col', 'nor', 'arm'):
        m = bpy.data.materials.new(kind); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); n, L = T.nodes.new, T.links.new; out = n('ShaderNodeOutputMaterial'); e = n('ShaderNodeEmission'); L(e.outputs[0], out.inputs[0]); a = n('ShaderNodeAttribute'); a.attribute_name = 'col'
        if kind == 'col': L(a.outputs['Color'], e.inputs[0])
        elif kind == 'nor':
            g = n('ShaderNodeNewGeometry'); v = n('ShaderNodeVectorMath'); v.operation = 'MULTIPLY_ADD'; v.inputs[1].default_value = (.5, .5, .5); v.inputs[2].default_value = (.5, .5, .5); L(g.outputs['Normal'], v.inputs[0]); L(v.outputs[0], e.inputs[0])
        else:
            q = n('ShaderNodeAmbientOcclusion'); q.inputs['Distance'].default_value = .03; q.samples = 1; c = n('ShaderNodeCombineColor'); L(q.outputs['AO'], c.inputs[0]); L(a.outputs['Alpha'], c.inputs[1]); L(c.outputs[0], e.inputs[0])
        o.data.materials.clear(); o.data.materials.append(m); s.cycles.samples = {'arm': 32, 'nor': 6, 'col': 4}[kind]; s.render.filepath = f'{OUT}/{name}_{kind}.png'; bpy.ops.render.render(write_still=True)

M = 768; Y, X = np.mgrid[0:M, 0:M] / M; R = np.random.default_rng(7)
def noise(f, oct=5, seed=0, fy=None):
    """Ruido periódico por suma de octavas."""
    r = np.random.default_rng(seed); t = np.zeros((M, M)); a, w = 1., 0.
    for _ in range(oct):
        gy = fy or f; g = r.random((gy, f)); x, y = X * f, Y * gy; i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); G = lambda b, c: g[c % gy, b % f]
        t += a * ((G(i, j) * (1 - u) + G(i + 1, j) * u) * (1 - v) + (G(i, j + 1) * (1 - u) + G(i + 1, j + 1) * u) * v); w += a; a *= .5; f *= 2; fy = fy and fy * 2
    return t / w
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); rgb = lambda h: (np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255) ** 2.2
mix = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
def tiles(nx, ny, gap, bev, off=0):
    """Junta, identificador y distancia al borde de cada pieza."""
    y = Y * ny; r = y.astype(int); x = (X * nx + (r % 2) * off) % nx; c = x.astype(int); fx, fy = x - c, y - r; d = np.minimum(np.minimum(fx, 1 - fx) / nx, np.minimum(fy, 1 - fy) / ny); return ss(gap, gap + bev, d), r * nx + c, d

def panot(): # acera de losetas de 20 cm con cuatro pastillas; lado: 1,6 m
    a, i, _ = tiles(16, 16, .0018, .004); b, k, _ = tiles(8, 8, .0012, .002); t = R.random(64)[k]; n = noise(12, 5, 1); f = noise(90, 2, 2); c = mix(rgb('#6d675d') * np.ones((M, M, 3)), rgb('#a9a294') * (.86 + .2 * t + .22 * (n - .5) + .16 * (f - .5))[..., None], a * .85 + .15 * b); st = ss(.60, .72, noise(5, 4, 9)); return a * .0045 + b * .002 + f * .0008, c * (1 - .22 * st)[..., None], .86 - .1 * a
def losa(): # playa de la piscina: baldosa crema antideslizante de 30 cm; lado: 1,8 m
    a, i, _ = tiles(6, 6, .0022, .0028); t = R.random(36)[i]; n = noise(8, 5, 3); f = noise(120, 2, 4); return a * .0035 + f * .0009, mix(rgb('#8f8677') * np.ones((M, M, 3)), rgb('#d9cfbd') * (.9 + .13 * t + .16 * (n - .5) + .1 * (f - .5))[..., None], a), .75 + .1 * f
def persiana(): # lamas curvas; lado: 1,2 m, 12 lamas
    y = (Y * 12) % 1; h = np.sqrt(np.clip(1 - ((y - .46) / .5) ** 2, 0, 1)); g = ss(0, .07, y) * ss(1, .93, y); n = noise(3, 5, 5, 24); st = noise(40, 3, 6, 2); return h * .012 * g, rgb('#b9bcbd') * ((.80 + .2 * g) * (.9 + .16 * (n - .5) - .14 * ss(.55, .8, st)))[..., None], .42 + .3 * n
def cells(k, seed, jit=.42, asp=1.0):
    r = np.random.default_rng(seed); ny = int(k * asp); P = [((i + .5 + (r.random() - .5) * 2 * jit + (j % 2) * .5) / k, (j + .5 + (r.random() - .5) * 2 * jit * .7) / ny) for j in range(ny) for i in range(k)]; d1 = np.full((M, M), 9.); d2 = d1.copy(); w = np.zeros((M, M), int)
    for q, (px, py) in enumerate(P):
        dx = np.abs(X - px % 1); dx = np.minimum(dx, 1 - dx); dy = np.abs(Y - py % 1); dy = np.minimum(dy, 1 - dy); d = np.hypot(dx, dy * asp); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); w = np.where(n, q, w); d1 = np.where(n, d, d1)
    return d2 - d1, w
def mamposteria(): # piedra irregular con mortero de cal; lado: 2,2 m
    e, w = cells(9, 11, .40, 1.45); wob = noise(30, 3, 12) - .5; e = e + wob * .012; a = ss(.006, .034, e); r = np.random.default_rng(4); t = r.random(400)[w]; u = r.random(400)[w]; n = noise(26, 5, 13); P = np.stack([rgb(c) for c in ('#8d8272', '#a48a6b', '#77736c', '#9a6f55', '#b3a083', '#6d6257')]); st = P[(u * 6).astype(int)] * (.72 + .4 * t + .6 * (n - .5))[..., None]
    return a * (.018 + .014 * t) + n * .012 * a + (1 - a) * noise(60, 3, 14) * .006, mix(rgb('#b5a78f') * (.8 + .4 * noise(40, 4, 15))[..., None], st, a), .9 - .08 * a
def desconchado(): # la misma piedra bajo un estuco que se cae
    h, c, r = mamposteria(); n = noise(4, 6, 21); m = ss(.485, .505, n); ed = ss(.40, .485, n) * (1 - m); k = noise(18, 5, 22); s = rgb('#d9cbb0') * (.82 + .36 * (k - .2))[..., None]; return h * (1 - m) + m * (.045 + k * .003), mix(c * (1 - .28 * ed)[..., None], s, m), r * (1 - m) + .93 * m
def tarima(): # terraza: tabla estriada de 14 cm; lado: 1,4 m
    x = X * 10; b = x.astype(int); f = x - b; g = ss(.03, .07, f) * ss(.97, .93, f); st = .5 + .5 * np.cos(f * 2 * math.pi * 8); jo = np.zeros((M, M)); r = np.random.default_rng(5)
    for q in range(10): jo += (b == q) * (np.abs(((Y - r.random()) + .5) % 1 - .5) < .0025)
    v = noise(60, 4, 31, 3); t = r.random(10)[b]; g = g * (1 - np.clip(jo, 0, 1)); return g * (.012 + .0022 * st), rgb('#6b4a33') * (g * (.62 + .3 * t + .75 * (v - .4)) * (.88 + .12 * st) + .08)[..., None], .72 + .2 * v
def lona(): # toldo acrílico; lado: 0,9 m
    a = np.sin(X * 2 * math.pi * 110); b = np.sin(Y * 2 * math.pi * 110); n = noise(4, 4, 41); f = noise(70, 3, 42, 6); return (a * b) * .0006 + n * .02, np.ones((M, M, 3)) * ((.72 + .06 * a * b) * (.9 + .16 * (n - .4) + .1 * (f - .5)))[..., None], .92 + 0 * X
def granito(): # zócalo de granito abujardado en placas; lado: 1,8 m
    a, i, _ = tiles(3, 3, .0012, .002, .5); f = noise(150, 2, 51); g = noise(110, 2, 52); n = noise(7, 5, 53); t = R.random(9)[i]; c = np.where((f > .66)[..., None], rgb('#4a4a4b'), np.where((g > .62)[..., None], rgb('#c3bfb8'), rgb('#8f8d8a'))); return a * .002 + f * .0012, c * ((.86 + .16 * t + .3 * (n - .5)) * (.55 + .45 * a))[..., None], .62 + .14 * n
for f in (panot, losa, persiana, mamposteria, desconchado, tarima, lona, granito):
    if ONLY and f.__name__ not in ONLY: continue
    reset(); h, c, r = f(); shoot(f.__name__, grid(h, np.clip(c, 0, 1), np.clip(r, 0, 1)), 1); print('ok', f.__name__, flush=True)
