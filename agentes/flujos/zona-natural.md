# Zona natural con relieve fino (azud del Borràs)

Es la zona de prueba de `IMG-10`. Se llega por el menú, «Zona de prueba: el azud», o con `?azud` en la dirección.

## Piezas

| Archivo | Qué hace |
|---|---|
| `src/places/azud.ts` | Datos y relieve, sin Three.js: contornos del agua, muro, losa, peñas, tarima y corriente. `Relieve.y(x, z)` da la cota cada medio metro y **es también el suelo físico** (`WorldMap.fino`) |
| `src/world/azud.ts` | Mallas y materiales. Se monta a trozos de 7 ms por fotograma al acercarse a 280 m |
| `src/world/horno.ts` | Texturas por código: `hornea(renderer, receta)`. R y G, pendiente; B, hondura; A, tono |
| `src/world/fractal.ts` | `arbol()` reparte cada rama en dos o tres; `lamina()` dibuja ramilla, helecho, hiedra y caña |

## Dónde está cada efecto

| Efecto | Dónde |
|---|---|
| Grietas en relieve | `losa()`, en la malla y en el suelo que se pisa |
| Árboles fractales y hojas recortadas | `arbol()`, `lamina()` y `Malla.carta()` |
| Texturas por código | `RECETAS` |
| Sombra suave | define `BLANDA` en el material; `penumbra.ts` toma menos muestras en media |
| Oclusión | la general de `post.ts`, más la horneada en el atributo `ex` |
| Reflejo | `Reflejo`: en media, solo a menos de 95 m, a 420 puntos de ancho y uno de cada dos fotogramas |
| Corriente | `corriente()` se hornea en `uFlu`: dirección, espuma y fondo. El sombreador es el de `src/world/rio.ts`, común a todo el río: aquí el mapa tiene un punto por metro y fuera, uno cada cuatro |
| Bruma, haces y faroles | `Azud.update()`, `luz()` y `tablas()` |

## Al tocarla

- El terreno de 4 m queda por debajo del fino. Si cambias el relieve, `tests/map.test.ts` comprueba bordes, pista, muro y tarima.
- Una normal a cero mancha de negro el desenfoque de toda la zona: la prueba `azud` busca valores no numéricos, pero mira también las capturas.
- Capturas: `SITIOS=azud,losa,salto,remanso,tarima,haces HORAS=8,12,22 CALIDAD=1 node tools/play.mjs <carpeta> tools/efectos.mjs landscape`.
- Real: la traza del muro (OpenStreetMap) y los contornos, a ojo sobre la ortofoto del ICGC. **Inventado**: la tarima, los faroles, el caudal que salta y la altura exacta de la caída.
