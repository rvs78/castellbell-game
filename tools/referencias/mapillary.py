"""Descarga fotos libres a pie de calle (Mapillary, CC BY-SA 4.0) de un rectángulo del mapa del juego, y las señales y el mobiliario detectados.
Uso: MAPILLARY_TOKEN=… python3 tools/referencias/mapillary.py <carpeta_fuera_del_repositorio> <x0> <x1> <z0> <z1> [año]
Rectángulos de menos de 700 m de lado. Las fotos son referencia visual: no se suben ni se usan como textura, y no se reproducen personas ni matrículas."""
import concurrent.futures as cf, datetime, json, math, os, subprocess, sys
LA, LO = 41.6290, 1.8620; KX, KZ = 111320 * math.cos(math.radians(LA)), 111132 # el mismo origen que bake.py
if len(sys.argv) < 6: sys.exit(__doc__)
T, (x0, x1, z0, z1), anyo = sys.argv[1], map(float, sys.argv[2:6]), int(sys.argv[6]) if len(sys.argv) > 6 else 0
raiz = os.path.realpath(os.path.join(os.path.dirname(__file__), '../..'))
if os.path.commonpath([raiz, os.path.realpath(T)]) == raiz: sys.exit('La carpeta debe quedar fuera del repositorio: es público.')
os.makedirs(T, exist_ok=True); caja = f'{LO + x0 / KX:.6f},{LA - z1 / KZ:.6f},{LO + x1 / KX:.6f},{LA - z0 / KZ:.6f}'
def pide(ruta):
    r = subprocess.run(['curl', '-sS', '-m', '25', '-K', '-', 'https://graph.mapillary.com/' + ruta], input=f'header = "Authorization: Bearer {os.environ.get("MAPILLARY_TOKEN", "")}"', capture_output=True, text=True)
    d = json.loads(r.stdout or '{}')
    if not d or 'error' in d: sys.exit(f'Mapillary: {d.get("error", r.stderr)}')
    return d
def lugar(o): lo, la = (o.get('computed_geometry') or o['geometry'])['coordinates'][:2]; return round((lo - LO) * KX, 1), round((LA - la) * KZ, 1)
fotos = [{'id': o['id'], 'fecha': str(datetime.datetime.fromtimestamp(o['captured_at'] / 1000, datetime.timezone.utc))[:16], 'rumbo': round(o.get('compass_angle') or 0), 'x': lugar(o)[0], 'z': lugar(o)[1]}
    for o in pide(f'images?fields=id,captured_at,compass_angle,geometry,computed_geometry&limit=2000&bbox={caja}')['data']]
fotos = sorted((f for f in fotos if not anyo or f['fecha'][:4] == str(anyo)), key=lambda f: f['fecha'])
cosas = [{'que': o['object_value'], 'x': lugar(o)[0], 'z': lugar(o)[1], 'visto': (o.get('last_seen_at') or '')[:10]} for o in pide(f'map_features?fields=id,object_value,geometry,last_seen_at&limit=2000&bbox={caja}')['data']]
def baja(f):
    p = f'{T}/{f["id"]}.jpg'
    return os.path.exists(p) or subprocess.run(['curl', '-sf', '-m', '30', '-o', p, pide(f['id'] + '?fields=thumb_2048_url')['thumb_2048_url']]).returncode == 0
with cf.ThreadPoolExecutor(8) as p: bien = sum(p.map(baja, fotos))
for n, d in ('fotos', fotos), ('objetos', cosas): json.dump(d, open(f'{T}/{n}.json', 'w'), indent=1)
print(bien, 'de', len(fotos), 'fotos y', len(cosas), 'objetos')
