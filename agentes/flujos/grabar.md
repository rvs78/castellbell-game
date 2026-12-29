# Grabar una calle para modelarla

Para el autor. Un minuto de vídeo propio por acera sustituye a decenas de fotos. No sirven grabaciones de Google Maps ni de Street View.

## Cómo

1. Móvil en horizontal, a 1080p o más, de día y sin sol de cara.
2. Camina despacio por la acera **de enfrente** a la que grabas, con la cámara perpendicular a las casas. Que se vean la acera y el alero; si no caben, haz otra pasada mirando hacia arriba.
3. Al empezar, di en voz alta la calle, el sentido y el primer número. Repite el número en cada esquina o comercio.
4. Una toma por acera. En las plazas, una vuelta completa por el borde y otra desde el centro.
5. Detente dos segundos delante de cada comercio, portal singular, banco, parada o contenedor.
6. Si puedes, registra a la vez el recorrido con una aplicación que exporte GPX: sitúa cada fotograma en el mapa.
7. Evita grabar a personas de cerca. Las caras y las matrículas no se reproducen ni se guardan.

## Qué, por orden

1. Carrer de Joaquim Borràs, las dos aceras (`FAC-01`). El estanc y la parada de autobús, con detalle.
2. Avinguda de Catalunya, tramo de El Racó (`FAC-02`).
3. Sant Jeroni, de la plaça de Barcelona a la Bauma (`FAC-03`).
4. Carrer de Sant Geroni (`FAC-04`).
5. Calles interiores del Borràs (`FAC-05`).
6. CAP, demás paradas y contenedores (`MAP-03`).

Con la primera calle basta para empezar.

## Para quien modela

Los vídeos y sus fotogramas no se suben. `python3 tools/referencias/fotogramas.py <carpeta de vídeos> <lote> --propios --todas` saca una toma cada cuatro segundos, la más nítida del intervalo, en `referencias/<lote>/`, que Git ignora. Con `--gpx` e `--inicio` añade la posición en el mapa del juego. Se anotan plantas, huecos, balcones, colores y rótulos, y se sigue [`fachada.md`](fachada.md).
