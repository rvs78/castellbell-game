"""Saca fotogramas nítidos de un vídeo propio, con su marca de tiempo y, si hay recorrido, su posición en el mapa del juego.
Uso: python3 tools/referencias/fotogramas.py <vídeo> <carpeta_fuera_del_repositorio> [--cada 1.5] [--gpx recorrido.gpx --inicio 2027-01-05T10:32:00Z]
Solo para grabaciones hechas por el autor: ni Google Maps ni Street View. Necesita opencv-python-headless.
De cada intervalo guarda el fotograma menos movido y descarta los casi iguales al anterior. Escribe indice.csv."""
import argparse, csv, datetime as dt, math, os, sys, xml.etree.ElementTree as ET
import cv2, numpy as np
LA, LO = 41.6290, 1.8620; KX, KZ = 111320 * math.cos(math.radians(LA)), 111132 # el mismo origen que bake.py
p = argparse.ArgumentParser(); p.add_argument('video'); p.add_argument('carpeta'); p.add_argument('--cada', type=float, default=1.5)
p.add_argument('--gpx'); p.add_argument('--inicio', help='hora UTC en que empieza el vídeo'); a = p.parse_args()
raiz = os.path.realpath(os.path.join(os.path.dirname(__file__), '../..'))
if os.path.commonpath([raiz, os.path.realpath(a.carpeta)]) == raiz: sys.exit('La carpeta debe quedar fuera del repositorio: es público.')
if bool(a.gpx) != bool(a.inicio): sys.exit('--gpx e --inicio van juntos.')
hora = lambda s: dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
ruta = []
if a.gpx:
    for e in ET.parse(a.gpx).iter():
        if e.tag.endswith('trkpt'):
            t = next((c.text for c in e if c.tag.endswith('time')), None)
            if t: ruta.append((hora(t), float(e.get('lat')), float(e.get('lon'))))
    ruta.sort()
def lugar(t):
    "Latitud, longitud y coordenadas del juego (x este, z sur), o vacío si el recorrido no cubre ese instante."
    if not ruta: return [''] * 4
    k = hora(a.inicio) + t; R = np.array(ruta)
    if not R[0, 0] <= k <= R[-1, 0]: return [''] * 4
    la, lo = np.interp(k, R[:, 0], R[:, 1]), np.interp(k, R[:, 0], R[:, 2])
    return [round(la, 6), round(lo, 6), round((lo - LO) * KX, 1), round(-(la - LA) * KZ, 1)]
v = cv2.VideoCapture(a.video)
if not v.isOpened(): sys.exit('No se puede abrir el vídeo.')
os.makedirs(a.carpeta, exist_ok=True); filas, mejor, tramo, previo = [], None, 0, None
def guarda():
    global previo
    if mejor is None: return
    _, t, f, mini = mejor
    if previo is not None and np.abs(mini.astype(int) - previo).mean() < 3: return
    previo = mini.astype(int); n = f'{int(t // 60):02d}m{t % 60:04.1f}s.jpg'
    cv2.imwrite(os.path.join(a.carpeta, n), f, [cv2.IMWRITE_JPEG_QUALITY, 90]); filas.append([n, round(t, 2), *lugar(t)])
fps, i = v.get(cv2.CAP_PROP_FPS) or 30, 0
while True:
    ok, f = v.read()
    if not ok: break
    t = v.get(cv2.CAP_PROP_POS_MSEC) / 1000 or i / fps; i += 1
    if int(t / a.cada) != tramo: guarda(); mejor, tramo = None, int(t / a.cada)
    mini = cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (320, 180), interpolation=cv2.INTER_AREA); q = cv2.Laplacian(mini, cv2.CV_64F).var()
    if mejor is None or q > mejor[0]: mejor = (q, t, f, mini)
guarda()
with open(os.path.join(a.carpeta, 'indice.csv'), 'w', newline='') as h: w = csv.writer(h); w.writerow(['archivo', 'segundo', 'lat', 'lon', 'x', 'z']); w.writerows(filas)
print(len(filas), 'fotogramas de', i)
