# Medir y recortar el coste de dibujo

1. `npm run prueba -- rendimiento` antes y después del cambio. Mide La Cova en las tres calidades, y la plaça de Barcelona y l'Avinguda en la media. Con el tráfico cambiante, decide la mediana de siete muestras. **Falla** si la calidad media pasa de 220 llamadas o 500.000 triángulos; la plaza tiene un tope propio, más alto, hasta cerrar `REN-04`.
2. En calidad media desglosa por grupo los miles de triángulos de la imagen y de la sombra, y las llamadas.
3. Lo que ya recorta el juego, para no repetirlo ni estropearlo:
   - `nivel.q` (`src/world/geo.ts`) es la calidad activa. La alta no recorta.
   - `Geo` deja al final del índice las piezas de menos de 20 cm y las cuenta en `userData.gruesas`. No dan sombra en calidad baja ni media. `basta(g, true)` tampoco las dibuja: se usa en las fachadas a más de 90 m.
   - `Geo.sinSombra(i0)`: lo añadido desde ese índice no da sombra. Sirve para interiores.
   - `Vehicle.aleja`: ruedas fundidas en la carrocería. `Vehicle.proyecta`: qué partes dan sombra.
   - `Terrain`: las losetas lejanas se agrupan en bloques, y a más de 900 m van a media resolución.
4. Si hace falta más, por orden de provecho: mallas sencillas para personas lejanas (`REN-02`), instanciar lo repetido, y menos lados en cilindros y esferas pequeños.
5. **Antes de ocultar algo por distancia, míralo desde el aire.** La parroquia, el castillo o la Bauma no tienen un muro liso debajo: si se oculta su malla, desaparece el edificio.
6. Apunta el resultado en `agentes/recomendaciones.md`.

La fluidez real solo se conoce en un móvil: `?debug` muestra fotogramas, calidad, llamadas y triángulos.
