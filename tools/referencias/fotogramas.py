"""Selección privada de vistas de calle. Requiere Python 3, OpenCV y NumPy.
Uso: python tools/referencias/fotogramas.py <carpeta_de_vídeos> <lote> --propios [--intervalo 4] [--todas] [--gpx recorrido.gpx --inicio 2027-01-05T10:32:00Z]
Solo para grabaciones hechas por el autor en la calle: ni Google Maps ni Street View, tampoco grabados de la pantalla.
Escribe en referencias/<lote>, que Git ignora: el repositorio es público."""
import argparse
import csv
import datetime as dt
import json
import math
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

import cv2
import numpy as np


LA, LO = 41.6290, 1.8620
KX, KZ = 111320 * math.cos(math.radians(LA)), 111132  # el mismo origen que bake.py


def hora(s):
    return dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()


def recorrido(gpx):
    """Instantes y posiciones del juego (x este, z sur) de un GPX."""
    puntos = []
    for e in ET.parse(gpx).iter():
        if e.tag.endswith('trkpt'):
            t = next((c.text for c in e if c.tag.endswith('time')), None)
            if t:
                puntos.append((hora(t), (float(e.get('lon')) - LO) * KX, -(float(e.get('lat')) - LA) * KZ))
    return np.array(sorted(puntos))


def vistas(video, intervalo, todas=False):
    lector = cv2.VideoCapture(str(video))
    try:
        fps = lector.get(cv2.CAP_PROP_FPS)
        total = int(lector.get(cv2.CAP_PROP_FRAME_COUNT))
        if not lector.isOpened() or not math.isfinite(fps) or fps <= 0 or total <= 0:
            raise ValueError(f"No se puede medir {video.name}")
        paso = max(1, round(fps * intervalo))
        anterior = None
        for inicio in range(0, total, paso):
            mejor = None
            # Tres candidatos por intervalo. Se comparan miniaturas sin los bordes.
            for fraccion in (0.25, 0.5, 0.75):
                numero = inicio + int(min(paso, total - inicio) * fraccion)
                lector.set(cv2.CAP_PROP_POS_FRAMES, numero)
                ok, imagen = lector.read()
                if not ok:
                    continue
                h, w = imagen.shape[:2]
                centro = imagen[h // 5:4 * h // 5, w // 8:7 * w // 8]
                gris = cv2.cvtColor(cv2.resize(centro, (320, 160), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
                if gris.std() < 12 and not todas:
                    continue
                foco = cv2.Laplacian(gris, cv2.CV_32F).var()
                if mejor is None or foco > mejor[0]:
                    mejor = foco, numero, imagen, gris
            if mejor is None:
                continue
            foco, numero, imagen, gris = mejor
            if not todas and anterior is not None and cv2.absdiff(anterior, gris).mean() < 6:
                continue
            anterior = gris
            yield numero, round(numero / fps, 3), round(float(foco), 1), imagen
    finally:
        lector.release()


def extraer(ruta, salida, intervalo, todas=False, ruta_gps=None, inicio=0.0):
    if not math.isfinite(intervalo) or intervalo <= 0:
        raise ValueError("El intervalo debe ser positivo")
    videos = sorted(p for p in ruta.iterdir() if p.is_file() and p.suffix.lower() in {'.mp4', '.mov', '.m4v'})
    if not videos:
        raise ValueError("No hay vídeos")
    salida.mkdir(parents=True, exist_ok=False)
    fuentes = {}
    with (salida / 'indice.csv').open('w', encoding='utf-8', newline='') as archivo:
        tabla = csv.writer(archivo)
        tabla.writerow(['vista', 'video', 'fotograma', 'segundos', 'nitidez', 'x', 'z', 'tramo', 'edificio', 'observacion'])
        for i, video in enumerate(videos, 1):
            fuentes[str(i)] = video.name
            contador = 0
            for n, segundos, foco, imagen in vistas(video, intervalo, todas):
                clave = f'v{i}-{n:07d}'
                if not cv2.imwrite(str(salida / (clave + '.jpg')), imagen, [cv2.IMWRITE_JPEG_QUALITY, 90]):
                    raise OSError(clave)
                x = z = ''
                if ruta_gps is not None and ruta_gps[0, 0] <= inicio + segundos <= ruta_gps[-1, 0]:
                    x, z = (round(float(np.interp(inicio + segundos, ruta_gps[:, 0], ruta_gps[:, k])), 1) for k in (1, 2))
                tabla.writerow([clave, i, n, segundos, foco, x, z, '', '', ''])
                contador += 1
            if not contador:
                raise ValueError(f"Sin muestras utilizables en {video.name}")
            print(f'Vídeo {i}: {contador} vistas')
    (salida / 'fuentes.json').write_text(json.dumps(fuentes, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('carpeta', type=Path)
    parser.add_argument('lote', help='Nombre de carpeta nueva dentro de referencias/')
    parser.add_argument('--propios', action='store_true', help='Confirma que los vídeos los grabó el autor en la calle')
    parser.add_argument('--intervalo', type=float, default=4)
    parser.add_argument('--todas', action='store_true', help='Una toma por intervalo, aunque se parezca a la anterior')
    parser.add_argument('--gpx', help='Recorrido de un solo vídeo')
    parser.add_argument('--inicio', help='Hora UTC en que empieza ese vídeo')
    args = parser.parse_args()
    if not args.propios:
        parser.error('Añade --propios si los vídeos son grabaciones tuyas de la calle. Los de Google Maps o Street View no se pueden usar.')
    if bool(args.gpx) != bool(args.inicio):
        parser.error('--gpx e --inicio van juntos')
    raiz = Path(__file__).resolve().parents[2]
    base = raiz / 'referencias'
    destino = (base / args.lote).resolve()
    if destino.parent != base.resolve():
        parser.error('El lote debe ser un nombre simple')
    if subprocess.run(['git', '-C', str(raiz), 'check-ignore', '-q', str(destino)]).returncode:
        parser.error('Git no ignora referencias/: el repositorio es público')
    extraer(args.carpeta, destino, args.intervalo, args.todas, recorrido(args.gpx) if args.gpx else None, hora(args.inicio) if args.inicio else 0.0)
