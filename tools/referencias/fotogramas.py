"""Selección privada de vistas de calle. Requiere Python 3, OpenCV y NumPy."""
import argparse
import csv
import json
import math
from pathlib import Path

import cv2
import numpy as np


def vistas(video, intervalo):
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
                if gris.std() < 12:
                    continue
                foco = cv2.Laplacian(gris, cv2.CV_32F).var()
                if mejor is None or foco > mejor[0]:
                    mejor = foco, numero, imagen, gris
            if mejor is None:
                continue
            foco, numero, imagen, gris = mejor
            if anterior is not None and cv2.absdiff(anterior, gris).mean() < 6:
                continue
            anterior = gris
            yield numero, round(numero / fps, 3), round(float(foco), 1), imagen
    finally:
        lector.release()


def extraer(ruta, salida, intervalo):
    if not math.isfinite(intervalo) or intervalo <= 0:
        raise ValueError("El intervalo debe ser positivo")
    videos = sorted(p for p in ruta.iterdir() if p.is_file() and p.suffix.lower() in {'.mp4', '.mov', '.m4v'})
    if not videos:
        raise ValueError("No hay vídeos")
    salida.mkdir(parents=True, exist_ok=False)
    fuentes = {}
    with (salida / 'indice.csv').open('w', encoding='utf-8', newline='') as archivo:
        tabla = csv.writer(archivo)
        tabla.writerow(['vista', 'video', 'fotograma', 'segundos', 'nitidez', 'tramo', 'edificio', 'observacion'])
        for i, video in enumerate(videos, 1):
            fuentes[str(i)] = video.name
            contador = 0
            for n, segundos, foco, imagen in vistas(video, intervalo):
                clave = f'v{i}-{n:07d}'
                if not cv2.imwrite(str(salida / (clave + '.jpg')), imagen, [cv2.IMWRITE_JPEG_QUALITY, 90]):
                    raise OSError(clave)
                tabla.writerow([clave, i, n, segundos, foco, '', '', ''])
                contador += 1
            if not contador:
                raise ValueError(f"Sin muestras utilizables en {video.name}")
            print(f'Vídeo {i}: {contador} vistas')
    (salida / 'fuentes.json').write_text(json.dumps(fuentes, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('carpeta', type=Path)
    parser.add_argument('lote', help='Nombre de carpeta nueva dentro de capturas/')
    parser.add_argument('--intervalo', type=float, default=5)
    args = parser.parse_args()
    base = Path(__file__).resolve().parents[2] / 'capturas'
    destino = (base / args.lote).resolve()
    if destino.parent != base.resolve():
        parser.error('El lote debe ser un nombre simple')
    extraer(args.carpeta, destino, args.intervalo)
