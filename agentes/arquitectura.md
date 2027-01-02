# Arquitectura

## Recorrido de un fotograma

`index.html` lleva dentro la pantalla de carga y pide ya mapa y texturas; `src/world/pide.ts` los recoge. `main.ts` crea `Game`, muestra la portada y solo entonces trae a las personas (`loadPeople`): `prota` basta para el creador y `todos`, para salir a la calle. Nada de lo que hace `Game.build` puede depender de ellas. `game.ts` avanza el mundo y dibuja a través de `post.ts`. Con `?debug`, o en desarrollo, el juego está en `window.game`.

| Módulo | Contenido |
|---|---|
| `src/game.ts` | Bucle, modos (a pie, conduciendo, ocupado), cámara, conducción y calidad |
| `src/world/map.ts` | Terreno, calles, edificios, colisiones y lugares. `Level` es la interfaz que comparten la calle y los interiores |
| `src/world/town.ts`, `terrain.ts`, `nature.ts`, `detail.ts` | Casas y calles, relieve, cielo y árboles, balcones y hierba |
| `src/world/rio.ts` | Agua con corriente: `cauce(m)` calcula el mapa y `materialRio(F)` lo dibuja. También la usan el azud y la pesca |
| `src/places/bures.ts` | Canal del Burés y rasante del Pont Vell, sin Three.js. `WorldMap.canal` da el borde, el suelo y el nivel del agua; `canal.celdas` son las que `terrain.ts` dibuja recortadas. El dibujo está en `pontvell.ts` y `calles/bures.ts` |
| `src/world/arboles.ts` | Lámina de hojas, material del follaje y las tres mallas del árbol. El color de cada ejemplar lleva especie, tono y sequedad, no un color |
| `src/world/life.ts` | Tráfico, peatones, aparcados, aparcabicis, policía y tren |
| `src/juegos/escenario.ts` | Marco de los minijuegos con escena propia |
| `src/world/refuerzos.ts` | Línea de visión, uniformes, drones y control de carretera |
| `src/systems/busqueda.ts` | Qué acude con cada estrella y cuánto tardan en olvidarte |
| `src/world/scenes.ts` | Rutinas de los vecinos |
| `src/places/` | Contenido editable y edificios modelados a mano |
| `src/vehicles/cars.ts`, `bikes.ts` | Formas. `vehicle.ts` contiene modelos, física y partes móviles |
| `src/places/personal.ts` | Quién atiende en cada local, su turno, su aspecto y sus frases; los datos, en `datos/personal.json` |
| `src/player/` | Personas (`people.ts`), poses (`avatar.ts`), manos y pies sobre un vehículo (`ik.ts`), vestidor y mandos |
| `src/player/pelo.ts`, `complementos.ts` | Peinados prestados de otra figura, calvo, rapado y barba; gafas, gorros, bolsos y demás. `admite()` dice qué peinado encaja en cada cara |
| `src/systems/` | Acciones y menús, minijuegos y reglas puras (`state.ts`) |
| `src/systems/modulos.ts` | Lista de mecánicas. Cada una es un `Modulo` (`registro.ts`) con sus acciones de calle, de lugar, de interior y su `update`: **lo nuevo va aquí**, no en `actions.ts` ni en `game.ts` |
| `src/vehicles/choque.ts`, `src/systems/golpes.ts` | Impulso, inercia y abolladuras; atropellos, heridos, piezas y ambulancia. `personas(g)` lista a quien puede caer y `tumba()` la tira al suelo |
| `src/systems/ley.ts` | Cuándo hay estrellas: 4 robos, 10 choques o 3 atropellos en 5 minutos (`TOPE`), o una herida. Lo demás es `state.multa()` |
| `src/systems/pelea.ts` | Golpes con las manos: el vecino se encara (`Ped.encara`) o huye, y al segundo golpe (`AGRESION`) llega un agente andando. `masPersonas` en `golpes.ts` deja añadir gente alcanzable desde otros módulos |
| `src/systems/averia.ts` | Humo por debajo del 10 % de estado, fuego y cuenta atrás a cero, explosión. `game.pierde(v)` manda el coche propio al taller |
| `src/world/siembra.ts` | Dónde nace cada árbol, sin dibujar: lo usan el bosque y las pruebas. `map.tronco()` lo hace sólido y `map.matas` guarda los arbustos, que solo frenan |
| `src/systems/arsenal.ts`, `armas.ts`, `caza.ts` | Armas en la mano, vista de tirador (`Game.tirador`, `visor`, `zoom`), daño por calibre y jabalíes |
| `src/systems/botin.ts` | Dinero, armas y cajas de munición. Las cajas se reparten con `tools/municion.mjs` y se recuerdan en `Save.botin` como `m0`…`m15` |
| `src/systems/botin.ts` | Dinero y armas escondidos; los puntos están en `datos/botin.json` |
| `src/juegos/pesca.ts`, `pescar.ts` | Pesca (carga diferida) y sus reglas |
| `src/juegos/` | Minijuegos con carga diferida: petanca, pesca, pádel, tragaperras, bingo, baile, recreativas y helicóptero |
| `src/systems/bares.ts`, `copas.ts` | Efecto de la cerveza y máquinas de los bares |
| `src/places/padel.ts` | Pista provisional; posición en `PADEL` de `ajustes.ts` |
| `src/systems/ambiente.ts`, `src/places/ambiente.ts` | Gente en la puerta del Jackpot y franjas en que se llenan los bares. Fija `life.corro`, `life.lleno` y `scenes.lleno`, con los que la calle descuenta peatones, tráfico y escenas. Los recados, en `datos/recados.json` |
| `src/systems/probador.ts`, `src/places/tiendaRopa.ts` | Probador e interior de la tienda de ropa; el catálogo, en `datos/ropa.json` |
| `src/systems/escala.ts`, `aire.ts` | Escala de dinero, ropa, alcaldía y helicóptero aparcado; precios en `datos/escala.json` y `datos/ropa.json` |
| `src/places/casa.ts` | Casa en venta, su interior y el helipuerto; posición en `CASA` y `HELI` de `ajustes.ts` |
| `src/juegos/helicoptero.ts` | Modelo y vuelo |
| `src/systems/autobus.ts` | Línea Bauma–Borràs–Vilar (inventada): recorrido sobre la red viaria, paradas, viaje y billete |
| `src/systems/encargos.ts` | Encargos de vecinos (`datos/encargos.json`): diálogo, búsqueda, entrega, propuestas y meta de diez |
| `src/systems/armadura.ts` | Garaje, traje (`player/coraza.ts`), rayos, destrozos, vuelo y ruptura de la valla |
| `src/ui/chat.ts` y `servidor/chat/` | Panel del chat y su servidor en Cloudflare; comparten `reglas.ts` |
| `src/ui/pantalla.ts` | Pantalla completa y su preferencia en el dispositivo |
| `src/ui/comparte.ts` | Ficha de compartir: código QR, enlace, instalación como app e imagen del código. El QR es `public/qr.svg`, que dibuja `npm run qr` (`tools/qr.mjs`) |
| `src/ui/sitio.ts` | Dirección oficial del juego y mudanza desde las anteriores: la partida viaja tras la almohadilla del enlace |
| `src/ui/sobre.ts` y `src/ui/novedades.ts` | Ficha «Sobre el juego»: créditos, versión y novedades por fecha. La lista de novedades es para jugadores y tiene reglas propias (`agentes/flujos/publicar.md`) |
| `src/ui/estadisticas.ts` | Recuento de uso: `cuenta(suceso, valor)` apunta y envía agrupado a `/api/e`; `firma(look)` añade el nombre escrito, solo si `look.apodo` es `true`. Apagado en desarrollo (`?cuenta` lo enciende en las pruebas). Solo valores de la lista cerrada |
| `api/` | Funciones de Vercel, en JavaScript con tipos en comentarios (Vercel las publica sin compilar): `e.js` recoge, `panel.js` da los totales, `admin.js` sirve el panel en `/admin`. `_lib/listas.js` es la lista cerrada que comparten juego y servidor; `_lib/cuenta.js`, las órdenes al almacén; `_lib/acceso.js`, la contraseña. `tools/panel.mjs` lo levanta en local con datos de ejemplo |
| `src/ui/buzon.ts` | Buzón para escribir al autor. Envía a Web3Forms desde el navegador; sin clave en `PUBLICADA`, no se ofrece |
| `src/places/traduccion.ts` y `datos/traducciones.json` | Idioma en que se leen los diálogos. **Toda frase hablada nueva necesita su traducción**: `tests/traduccion.test.ts` lo exige. Las correcciones se hacen en el JSON, a la derecha; la frase original va ligada a su grabación |
| `src/ui/final.ts` | Las dos pantallas finales |
| `src/systems/pintadas.ts` | Espráis, tapias pintables (`datos/paredes.json`), racha y premio |
| `src/juegos/partido.ts` | Partido automático de 22: reglas puras y cuotas de la porra |
| `src/places/futbol.ts`, `src/systems/futbol.ts` | Campo, gradas, pantalla gigante; asiento, porra y segunda pantalla |
| `src/places/banistas.ts` | Bañistas de la piscina, solo en horario de apertura |
| `src/places/plantas.ts` | Interiores hechos con los croquis del autor: La Cova, Jackpot, bonÀrea y Cal Misto |
| `src/places/iglesia.ts`, `src/places/calles/bauma-plaza.ts` | Interior de la iglesia de la Bauma y su plaza |
| `src/places/datos/`, `src/places/salas.ts` | Valores editables e interiores añadidos |
| `src/audio/`, `src/ui/` | Sonido generado por código y radio; interfaz |

## Convenciones

- **Coordenadas:** metros; `x` = este, `z` = sur, `y` = altitud. Origen: 41.6290, 1.8620.
- **Rumbo:** `dirección = [sin(yaw), cos(yaw)]`. Girar a la derecha **reduce** `yaw`.
- **Vehículos:** morro hacia +z, `x > 0` es su **izquierda**, raíz en el suelo. Un `rotateZ` positivo inclina hacia la derecha.
- **Fachadas:** `u` hacia la derecha de quien la mira, `y` sobre la acera, `v` hacia la calle.
- **`Geo`** (`geo.ts`) acumula piezas en una sola malla con color por vértice. `layer` elige el material: en edificios, `L.<material> + 1` o `GLASS`, `METAL`, `CLOTH`, `SMOOTH`; en vehículos, `PINTURA`, `MATE`, `CROMO`, `NEGRO`, `TELA`, `OPTICA`. Devuélvelo a 0 al terminar.
- **Azar repetible:** usa `rnd(n)` para lo que forma parte del pueblo; `Math.random` solo para lo que cambia en cada partida.
- **Partida guardada:** `localStorage`, clave `castellbell.v1`. Los campos nuevos de `Save` deben ser opcionales, para no romper partidas existentes. Añádelos también a `OTROS` en `src/systems/traspaso.ts`; si no, no viajan en el código. Si retiras un modelo de vehículo, añade su equivalente en `ANTES`.
- **Voces:** `src/audio/guion.ts` dice qué frases se graban, con qué papel y carácter; `voces.ts`, qué voz tiene cada persona. El archivo se busca por la huella del texto: si cambias una frase, se lee en silencio y `tests/voces.test.ts` avisa. Para grabarla, `node tools/voces.mjs` (cuesta dinero: pide permiso al autor). Las frases de quien atiende están en `DICE` (`content.ts`); se dicen con `ui.say(nombre, texto, papel)` o con `voz` en `ui.card`.
- **Calidad:** 0 baja, 1 media (móvil por defecto), 2 alta. Las sombras empiezan en 1.
- **Pantalla de carga:** `window.carga(avance, texto)` mueve el coche y levanta los arcos. El trazado sale de las medidas de `src/places/bures.ts`; si cambian los arcos, hay que rehacer los SVG de `index.html`.
- **Personas:** se cargan de forma progresiva. Hasta entonces se ve un `Avatar` sencillo, así que toda pose nueva debe funcionar en `Avatar` y en `Person`.
- **Índices de edificio:** las fachadas apuntan a posiciones de `map.buildings`. Si se regenera el mapa y cambia el orden, se descolocan todas.

## Funciones útiles en la consola

Con `npm run dev`: `game.map.place('lacova')`, `game.setQuality(1)`, `game.state.d` (partida), `game.bringCar()`, `game.life.cars`. Las pruebas añaden `at(lugar, distancia)` y `tp(x, z, rumbo)` (`tools/pruebas/lib.mjs`).
