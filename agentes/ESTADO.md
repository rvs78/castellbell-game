# Estado del juego y relevo

Actualizado el 02/01/2027. Es la memoria compartida entre modelos: **léela al empezar y añade una línea al registro al terminar**. Los pendientes con sus criterios están solo en [`tareas.json`](tareas.json); el porqué de cada decisión, en [`decisiones.md`](decisiones.md).

## Dónde está cada cosa

- Publicado en https://castellbell.vercel.app/ (Vercel, proyecto `castellbell`, plan gratuito) y en https://rvs78.github.io/castellbell-game/ (GitHub Pages), que avisa de la mudanza. `main` es siempre lo que está en línea en las dos.
- Las ramas `tarea/*` ya integradas siguen en GitHub porque la sesión que las creó no podía borrarlas. `npm run tareas` las distingue: «en curso» significa que hay confirmaciones sin integrar.
- `tarea/DOC-01` es de otro agente y tiene una confirmación sin integrar, anterior a este documento. No la mezcles sin revisarla: propone `EXP-02` (recorrer a pie la Ruta del Borràs) y `CON-01` (marcha atrás con freno prolongado), que conviene contrastar con el juego actual.

## Qué funciona

| Parte | Estado |
|---|---|
| Relieve | Modelo de 1 m del ICGC. En 60 cotas de calle: mediana de 0,09 m; peor, 1,05 m |
| Edificios | Alturas y cubiertas del LiDAR. Con fachada propia: Joaquim Borràs hasta el 78, l'Avinguda, plaça de Barcelona y parroquia. El resto, fachada genérica |
| Controles | Los botones usan `Input.toca`, que responde con dos dedos. **No uses `click` en botones de acción** |
| A pie | 2,4 m/s andando y 7,2 corriendo, solo con el botón |
| Portada | Cinco planos en `src/world/portada.ts`; el último, el sol por la Foradada. La música se intenta desde la pantalla de carga y suena, como tarde, con el primer toque |
| Imagen, todas las calidades | Desgaste y humedad en muros y suelo, barniz en coches, tonos AgX, halos de noche |
| Zona del azud | Once efectos en calidad media ([`zona-natural.md`](flujos/zona-natural.md)); el resto del río sigue como antes |
| Imagen, solo en alta | Reflejos en el agua, niebla del río, desenfoque al conducir, penumbra (`penumbra.ts`) y volumen cercano (`cerca.ts`) |
| Misiones, policía, minijuegos y final | Completos según [`REVISION.md`](REVISION.md) |
| Partida | Una por dispositivo, en `localStorage` (`src/systems/partida.ts`). Se guarda cada 20 s y al ocultar la página. No hay cuentas: borrar los datos del navegador la borra. Pasa a otro dispositivo con un código (`src/systems/traspaso.ts`), sin los dibujos de las pintadas ni la calidad gráfica |
| Voces | 594 grabaciones en `public/voces`, castellano y catalán. Cuatro voces para la calle y una propia para cada vecino con encargo. Se descargan al sonar. Volumen propio en Ajustes |
| Chat | Programado, sin servidor publicado (`CHAT-01`) |

## Para que otro modelo refine

| Tema | Archivos | Qué mejorar |
|---|---|---|
| Penumbra y oclusión | `src/world/penumbra.ts`, `lejos.ts`, `post.ts` | Cambia el sombreador de Three.js por sustitución de texto: al subir de versión, comprueba que las dos sustituciones siguen encontrando su línea. `FONDO` depende de la cámara de sombra de `nature.ts`. Cuesta de un 6 a un 17 % más por fotograma en la calle y **un 39 % en la cabina**, sin causa conocida: investígalo primero; si pesa en un equipo real, baja las 16 y 10 lecturas. Descartado: contacto más nítido (dientes de sierra), radio de 16 (borra las sombras al ocaso) y salir sin filtrar (puntos blancos). Comprobado en alta de noche y pescando; sin comprobar, el retrovisor y las pantallas de densidad 2 |
| Farolas sin sombra | `src/places/exterior.ts` | Se crean sin `castShadow`; activarlo suma triángulos: mide antes |
| Aleros y bordillos | `src/world/cerca.ts` | Por encima de 85 m los aleros se ven como puntos negros: no subas `R_ALERO` sin mirarlo. Desde el aire, el remate de las azoteas claras queda como un ribete blanco. Sin comprobar: ruedas sobre el bordillo |
| Terreno más denso | `src/world/terrain.ts` | **Descartado**: el suelo físico son los mismos triángulos de 4 m; darles relieve haría flotar o hundirse a la gente |
| Fachadas al oeste del 78 | `src/places/calles` | `FAC-06`, con lo que se ve en las fotos libres |
| Rendimiento | [`recomendaciones.md`](recomendaciones.md) | La plaza está al límite en media: mediana de 203 llamadas y 490.000 triángulos, y peor muestra de 222 y 501.000. No añadas nada allí sin recortar antes. Falta medir en un móvil real (`REN-03`) |

## Reparto sin pisarse

Un agente por fila. Reserva la rama antes de empezar ([cómo](coordinacion.md)).

| Agente | Tareas | Archivos suyos | No toca |
|---|---|---|---|
| Fachadas | `FAC-06`, `FAC-02` | un archivo nuevo en `src/places/calles/` | `town.ts`, `game.ts` |
| Imagen | `IMG-02` y la tabla anterior | `surface.ts`, `post.ts`, `penumbra.ts`, `cerca.ts` | `src/places` |
| Juego y controles | errores que indique el autor | `src/systems`, `src/player`, `src/ui` | `src/world` |
| Integrador | rebase, pruebas y publicación | `game.ts`, `tareas.json`, este documento | |

El mapa (`public/map/*`) solo lo cambia una persona a la vez, y obliga a repetir las pruebas de los demás.

## Memoria: lo que ha dicho el autor

- **Comercios del Borràs** (29/12/2026), todos abiertos: academia de inglés en el 60, ropa hacia el 64, peluquería en el 68, Peixos 92 en el 49 y la tienda del final en la calle siguiente al callejón de Correos. El veterinario **cambió de acera**; falta saber adónde.
- **Riera** vende comestibles y tabaco. **Peixos 92** está a dos puertas y delante hay siempre una furgoneta blanca suya. No es un coche más: no la quites ni dejes que se pueda coger.
- La terraza de El Refugi está cruzando la calle, junto al talud, con sillas y techo.
- La pista cubierta está abierta por los lados y tiene una sola grada, interior, que mira al campo de fútbol.
- En los rótulos va el nombre real si se conoce y, si no, el oficio en catalán. Nunca el origen de quien lo lleva.
- La Cova tiene la terraza en la acera de enfrente.
- La armadura está en el garaje del 60 del mapa. No escribas el número de la finca real.
- Google Maps y Street View no se usan ni como referencia, tampoco en vídeo.
- No quiere pagar servicios ni usar Supabase.
- Prefiere entregas publicadas y comprobadas, y que se le diga qué no se ha podido verificar.

## Preguntas sin respuesta

- Foto de la fachada del estanco Cal Misto (`IMG-13`).
- El Caliu (`FAC-12`): por qué puerta se entra y cómo es, y cómo ha quedado la fachada después de 2018. Sirve una foto propia.
- Bauma (`FAC-11`): horario de la iglesia, cómo es el presbiterio y de qué local son las mesas de la plaza.
- Si el instituto se rotula «Institut Bages Sud», su nombre oficial.
- Fluidez en su móvil en calidad media y alta, y si la carrera le parece suficiente.
- Si reconoce Joaquim Borràs tal como está.
- Si los contenedores de la plaza van junto a la calzada (`MAP-03`).
- Si la portada sigue sin la tercera estrofa, el título exacto de «Universe is not AI» y si su plan de Suno permite publicar las canciones.

## Trampas al trabajar

- **Dos navegadores de prueba como mucho.** Con más, el paso por el creador agota su tiempo aunque todo esté bien.
- No edites `src` mientras corre una prueba contra ese servidor: la recarga en caliente la interrumpe.
- `npm run prueba -- toques` simula dedos reales. Pásala siempre que cambies un botón.
- Una prueba unitaria del mapa («se llega andando desde La Cova…») puede agotar sus 5 s si hay un navegador abierto. Repítela sola antes de darla por rota.
- Si `deploy-pages` falla con «No artifacts named github-pages», es un tropiezo de GitHub: relanza la misma ejecución.
- Al publicar mientras alguien juega, los archivos antiguos desaparecen. `actions.ts` guarda la partida y recarga.
- El buzón no se puede probar de verdad desde un entorno en la nube: Web3Forms responde 403 sin cabeceras de origen a lo que no sale del navegador de un usuario, y el juego muestra «No se ha podido enviar». `npm run prueba -- buzon` simula el servicio. El envío real lo comprueba una persona desde su dispositivo.

## Registro

Lo más reciente, arriba. Una línea por entrega: fecha, tarea, qué cambia y qué queda.

| Fecha | Tarea | Resultado |
|---|---|---|
| 02/01/2027 | PUB-02 | Recuento anónimo de uso y panel privado en `/admin`: visitas y jugadores ahora, progreso, aparato y gráficos, país y procedencia. Solo totales por día, sin cookies ni direcciones IP. Aviso en «Sobre el juego». Versión 1.6. Activo desde el mismo día: el autor conectó la base y el acceso está puesto en Vercel |
| 02/01/2027 | PUB-03 | El panel enseña los jugadores por el nombre que escriben: última vez, visitas, días y minutos, durante 30 días. Se avisa bajo el campo del nombre y, una vez, a las partidas de antes. Versión 1.7 |
| 02/01/2027 | JUE-30 | Vista de tirador al llevar un arma, el tirachinas o algo para lanzar, con tres miras, aumento al apuntar y munición a la vista. Dieciséis cajas de munición en los mapas |
| 02/01/2027 | JUE-31 | El título y el autor de la radio del coche se desplazan en bucle si no caben, también en el salpicadero. Versión 1.8 |
| 01/01/2027 | JUE-28 | «Sobre el juego» con versión y novedades por fecha, desde la portada y el menú. El juego pasa a la versión 1.5 |
| 01/01/2027 | REN-07 | Presentación de la portada en ordenador y tableta: los planos van con el reloj y no por fotograma, la calidad baja sola en la portada si no se llega a 24 imágenes por segundo, arranque en calidad baja cuando el navegador dibuja sin tarjeta gráfica, portada encajada en pantallas grandes y aviso si no hay gráficos 3D. Reproducido aquí sin tarjeta gráfica; falta que el autor lo confirme en su PC |
| 01/01/2027 | JUE-29 | Buzón para escribir al autor en «Sobre el juego», activo con la clave del autor. Envía con Web3Forms desde el navegador. El autor ha confirmado que un envío real desde su móvil le llega |
| 31/12/2026 | JUE-26 | Diálogos con traducción al castellano o al catalán, a elegir en la portada; las voces no cambian |
| 31/12/2026 | PUB-01 | Dirección oficial castellbell.vercel.app; la de GitHub avisa y lleva la partida en el enlace |
| 31/12/2026 | JUE-27 | Botón QR en la portada: compartir, copiar, guardar el código e instalar el juego como app |
| 31/12/2026 | JUE-25 | Pantalla completa en la portada y en Ajustes, ficha para el iPhone y autoría en la portada |
| 31/12/2026 | IMG-16 | El juego se llama «Castellbell City»: título elegido por el autor en la carga, la portada y el final, e icono nuevo |
| 31/12/2026 | REN-06 | Portada con 3,7 MB en lugar de 7,7; personas en segundo plano; pantalla de carga con el Pont Vell; música desde la carga y toma de la Bauma desde la plaza |
| 31/12/2026 | FAC-13 | El Caliu con explanada de tierra gris, diez coches y chopos. Carla, Mireia y Txell en el Forn, con gorro y delantal |
| 31/12/2026 | MAP-08 | Pont Vell con cuatro arcos, tajamares y rasante real; canal del Burés con agua, muros, pasarela y escaleras |
| 30/12/2026 | JUE-24 | Bingo en El Refugi: noventa bolas, cartón de 2 o 5 €, cinco rivales que cantan y cobran, números que se tachan a mano, botones de línea y bingo, y tres ritmos. Elenin canta los números, grabados. Queda completa la petición de quince puntos. |
| 30/12/2026 | JUE-23 | Puerta del Jackpot llena el viernes por la tarde y el fin de semana, con tres recados pagados; La Cova llena las mañanas del fin de semana; tienda de ropa con Paula, probador y 51 prendas. |
| 30/12/2026 | IMG-14 | Creador con calvo, rapado, quince peinados, tipo de pelo, barba y complementos rehechos; diez personas con nombre, aspecto y voz en La Cova, el Jackpot, El Refugi, bonÀrea y Cal Misto |
| 30/12/2026 | FAC-12 | El Caliu y su explanada: tres cuerpos con cota y cubiertas medidas, puerta al noroeste, porche, terraza y cuatro coches. Falta que el autor confirme la puerta real y el aspecto posterior a 2018 |
| 30/12/2026 | JUE-22 | Botón para golpear, vecinos que responden o huyen, agente a pie, insultos suaves grabados y policía al invadir el campo durante el partido |
| 30/12/2026 | JUE-21 | Árboles, barandas y muros bajos sólidos; coche con barra de estado, humo, fuego y explosión; atropellos con caída más real y cifras nuevas de la policía. Sigue el resto de la petición: `JUE-22`, `IMG-14`, `JUE-23` y `JUE-24` |
| 30/12/2026 | FAC-11 | Plaza de la Bauma e interior de la iglesia |
| 30/12/2026 | IMG-13 | Cuatro interiores según los croquis del autor y el Estanc Cal Misto en la Bauma |
| 30/12/2026 | REN-05 | Revisión con las guías de Three.js: descargas repetidas de figuras, memoria gráfica, sombras estables y sombreadores precompilados |
| 30/12/2026 | FAC-10 | La tienda del final es Super Castellbell, Joaquim Borràs 104, esquina con Joan Valls |
| 30/12/2026 | FAC-09 | Iglesia de la Bauma rehecha con las fotos del autor; la fachada mira a la plaza |
| 30/12/2026 | VEH-01 | Filas de coches aparcados en Borràs, l'Avinguda y Camí del Puig. La ambulancia llega siempre |
| 29/12/2026 | FAC-02 | Cruce de El Racó: ocho fachadas con fotos libres de 2019. La puerta pasa al chaflán |
| 29/12/2026 | FAC-08 | Correos, tienda del final con interior, ropa hacia el 64, peluquería en el 68 y rótulo del instituto. Fachadas 80 a 84 |
| 29/12/2026 | FAC-07 | Terraza de El Refugi, Riera (antes «Estanc», en el 24), Peixos 92 con su furgoneta, academia de inglés y grada de la pista cubierta. Lo aproximado, en la [tabla](flujos/actualizar-mapa.md) |
| 29/12/2026 | FAC-06 | Unas cincuenta fachadas de Joaquim Borràs al oeste del 78, con altura del LiDAR. El Refugi abre en su esquina real. Tres construcciones que faltaban. Arreglada la prueba `bares` |
| 29/12/2026 | MAP-06 | MAP-05 contrastada con fuentes libres e integrada. Añade pista cubierta, tenis, pádel en su sitio, módulos escolares, 11 pasos, tapias y plátanos. Ver la [tabla](flujos/actualizar-mapa.md) |
| 29/12/2026 | MAP-05 | Revisión visual local en `capturas/MAP-05/revision.html`. Comparar las cámaras lateral/portal, hilera/muro y rampa/acceso en ambos sentidos. El 711 es patio, sin volumen ni choque. Verificar el 133 y la orientación de la Bauma. No dar por revisado todo el mapa. |
| 29/12/2026 | MAP-05 | [Inventario y revisión](flujos/actualizar-mapa.md), cinco casas de poniente y corrección de cotas y ventanas del grupo 334. FAC-06 sigue parcial |
| 29/12/2026 | IMG-07 | Aleros, cornisas y bordillos con volumen cerca, en alta. Terreno denso, descartado |
| 29/12/2026 | IMG-06 | Penumbra que crece con la distancia y paredes sin rayas de oclusión, en alta |
| 29/12/2026 | FAC-01 | Joaquim Borràs, del 22 al 78 y acera sur. Falta que el autor lo reconozca |
| 29/12/2026 | MAP-04 | Relieve real de 1 m |
| 29/12/2026 | JUE-17 | Pesca, carrera, coche robado, mochila y presentación |
| 29/12/2026 | IMG-05, 08 y 09 | Superficies, barniz y reflejos, niebla, desenfoque, halos y tonos |
| Antes | — | En la `nota` de cada tarea hecha y en `git log` |
| 30/12/2026 | MAP-07 y JUE-18 | Joan Valls asfaltado, Institut Bages Sud, explosivos, objetos con física, caídas, muerte sin energía y lista de armas |
| 30/12/2026 | IMG-10 | Zona de prueba en el azud del Borràs con los once efectos, viaje desde el menú y `?azud`. |
| 30/12/2026 | JUE-19 | Guardado continuo, «Guardar y salir», finalizar la partida y portada con el resumen de lo guardado |
| 30/12/2026 | JUE-20 | Código para copiar y pegar que lleva la partida a otro dispositivo |
| 30/12/2026 | SON-01 | Voces de los vecinos con Gemini; nombre, figura y voz concuerdan |
| 30/12/2026 | IMG-11 | Agua con corriente en todo el río y en la pesca, y árboles con hojas recortadas, dos especies y ramillas en los nueve más próximos |
| 30/12/2026 | [IMG-15](IMG-15.md) | Giro de ruedas por tiempo simulado, derrape con marcas y humo en media y alta, recorte de vallas lejanas y de haces de sol invisibles. |
