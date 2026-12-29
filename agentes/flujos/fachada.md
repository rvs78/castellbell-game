# Modelar una fachada

**Hace falta:** fotografía del autor de frente, con calle y número. Sin ella no se empieza: se trata de que el vecindario reconozca el edificio.

1. Localiza el índice del edificio: `LUGAR=bonarea npm run prueba -- edificios`. Lista los que hay alrededor de un lugar, con su posición, plantas y si ya tienen fachada.
2. Anota de la foto: número de huecos por planta, tipo (puerta, ventana, persiana, escaparate), balcones y barandilla, zócalo, colores, cornisa, bajantes y rótulo.
3. Crea la fachada con `cara(índice, dirección, colorDelMuro)`; la dirección es la normal hacia la calle (`N` y `S` en Joaquim Borràs). Sustituye el dibujo genérico de esa pared y devuelve un objeto con `f.w` (ancho) y `f.h` (alto).
4. Compón con las piezas de `Fachada`: `plinth` (zócalo), `panel`, `win`, `door`, `shutter`, `balcony`, `cornice`, `eave`, `awning`, `pipe`, `plaque` y `text`. Fíjate en las casas 77 y 76 de `src/places/calles/borras-casas.ts`.
   **Calle nueva:** crea `src/places/calles/<calle>.ts` con una función `(o: Obra) => void` y añádela al final de la lista de `calles/index.ts`; no hace falta tocar `borras.ts`. `comun.ts` explica qué trae `Obra`. Crea tu propia lámina con `o.rotulos()`: la compartida está casi llena. Abre una `o.zona()` por manzana.
5. Los rótulos se dibujan con `text`, en letra genérica. **Nunca un logotipo.**
6. Si la puerta real está en otro sitio, corrígela en `src/places/ajustes.ts`.
7. Si algo ocupa acera (terraza, maceta grande), añade su choque con `map.addSolid` y comprueba que se puede pasar.
8. Pasa `limites`, `edificios` y `rendimiento`, y compara la captura con la foto. Colores, proporción de los huecos y rótulo importan más que las molduras.

Referencia de coste: las cinco casas del tramo de La Cova suman 12.300 triángulos, unos 2.500 cada una. No subas las fotografías al repositorio.

**Altura.** `cara` fija la altura por plantas del Catastro. `medida` conserva el alero y la cubierta del LiDAR: úsala en las calles nuevas. Con `alto` fijas el alero sobre la acera cuando la calle trasera está más baja.
