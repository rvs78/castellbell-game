# Regenerar el mapa

Es una operación delicada: resérvala como tarea y no la mezcles con otra.

- `tools/bake-map/bake.py` combina OpenStreetMap, Catastro (`raw/`) y relieve, y escribe `public/map/`. Necesita Python con numpy, scipy, shapely y Pillow, y descarga el relieve la primera vez.
- `tools/bake-map/terme.py` descarga el término municipal del ICGC y escribe `public/map/terme.dat`, el recorrido de las vallas. `map.inside(x, z, m)` lo respeta; `map.enMapa` solo mira si hay terreno.
- `tools/bake-map/alturas.py <carpeta>` mide alero, cumbrera y pendiente de cada edificio con el LiDAR del ICGC y escribe `public/map/alturas.dat`. El servidor estira los grises en cada imagen: hay que calibrar cada tesela con valores consultados, como hace el guion. Las fachadas modeladas (`MUROS`) no usan la medida.
- `tejados.py` obtiene de la ortofoto del ICGC el color de los tejados y los árboles, y `serra.py` genera Montserrat. Ejecútalos desde la raíz del proyecto, después de `bake.py`.
- **Las fachadas y la piscina apuntan a edificios por su índice.** Si cambian los datos de Catastro o el orden, compara antes y después la posición de los edificios que aparecen en `src/places/calles/` (`cara(…)`) y corrige los números.
- Las correcciones manuales no van en el mapa generado, sino en `src/places/ajustes.ts`.
- Al terminar: `npm test`, y `npm run prueba -- limites edificios aparcabicis rutinas`.

Fuentes permitidas: OpenStreetMap, Catastro, ICGC y Terrain Tiles, con su atribución. Google Maps, no.
