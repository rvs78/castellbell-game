# Decisiones tomadas

No las cambies sin consultar al autor.

| Decisión | Motivo |
|---|---|
| Three.js y web estática, no Unity ni Godot | Carga rápida en el móvil y publicación gratuita |
| Un jugador, sin registro, partida en el dispositivo | Sin tratamiento de datos. Excepción: el chat voluntario |
| Chat en Cloudflare gratuito, texto libre moderado | El autor descarta servicios de pago; permite moderar sin exponer la IP de cada jugador a los demás |
| Prioridad al Borràs | Es donde el autor quiere el detalle |
| Mapa cerrado con vallas de obra | Evita mostrar un exterior vacío |
| Montserrat al fondo | Se ve desde el pueblo |
| Mapa generado una vez y guardado | El juego no depende de servicios externos |
| Personas de Microsoft Rocketbox | Realistas y con licencia MIT; se han retirado las marcas de la ropa |
| Marcas de vehículos con su nombre, sin logotipos | Reconocibles sin usar signos distintivos |
| Ferrari Testarossa único y escondido | Petición expresa: premio para quien explora |
| La terraza de La Cova está en la acera de enfrente | Es así en la realidad |
| La plaça de Barcelona se rebaja respecto al modelo de elevaciones | Las fotos muestran una explanada con poca pendiente; el dato original dibujaba un montículo |
| Dos pistas de petanca, `PISTAS` en `exterior.ts` | La de la plaza es la real que pidió el autor; se conserva la anterior |
| El rótulo del bar va sin la marca de refresco | Regla general: nombres reales sin logotipos |
| Las dos calzadas del paseo miden 4,6 m y no 6 (`CALZADA`) | El ancho del mapa era estimado y dejaba la mediana en un metro; en las fotos es un paseo ancho |
| La parroquia se asienta sobre un terraplén (`PARROQUIA` en `ajustes.ts`) | El modelo de elevaciones casi no recoge el desnivel que se ve en las fotos |
| La farmacia está en la esquina con el carrer Londres | Así aparece en las fotos; la coordenada de origen la situaba a mitad del bloque |
| Bar Jackpot abierto en el juego | Petición expresa del autor |
| Acción sin sangre ni muertes; los niños no pueden ser heridos | Decisión del autor: sustituye a «sin violencia» y sigue siendo apto para compartir |
| Gradas del campo en posición provisional | El autor enviará fotos |
| La armadura está en un garaje de Joan Grau, sin número ni datos que identifiquen la finca | Lugar elegido por el autor; es una propiedad real |
| Alcohol: solo baja con el tiempo; conducir bebido se multa | Rigor sanitario |
| Tragaperras con dinero ficticio y ventaja de la casa | No presentar el juego como rentable |
| Radio con canciones de Suno del autor | Las emisoras sin canciones suenan con música generada por código |
| Voces grabadas de antemano con Gemini, elegido por el autor tras comparar con ElevenLabs | Se pagan una vez y no exponen ninguna clave. En directo costarían dinero en cada partida |
| Los niños del juego no tienen voz | No se sintetizan voces infantiles |
| El tema de la portada va sin su tercera estrofa | Alude a personas reales reconocibles; solo el autor decide si se restituye |
| El juego acaba al completar 10 misiones; final secreto con la armadura | Decisión del autor |
| Casa, helipuerto y alcaldía ficticios | No señalar una vivienda ni a un cargo reales; la casa está en un prado sin edificar |
| Ropa de marca con el nombre en letra neutra | Se piden marcas reales, pero sin logotipos |
| La alcaldía exige casa y el helicóptero, alcaldía | Mantiene el orden de la escala pedido por el autor |
| Recorrido del autobús inventado | No consta una línea urbana vigente; no debe presentarse como información real |
| Las pintadas van sobre tapias añadidas, no sobre fachadas reales; vende los espráis un personaje ficticio | No señalar fincas ni negocios |
| Primera pintada, una estrella; la quinta sin detención, 500 € (60 € al repetir el reto) | Petición del autor; el segundo importe evita que sea un ingreso infinito |
| Rival de fútbol ficticio y cuotas con margen para la casa | No aludir a clubes reales ni presentar las apuestas como rentables |
| Bañistas con bañador corriente; no son objetivo de golpes ni armas | Obra apta para compartir |
| La armadura destruye vehículos, mobiliario y vallas; ni edificios ni el autobús | Romper edificios rompería el mapa; el autobús lleva pasaje |
| El garaje de la armadura es el edificio 60 del mapa | Lo confirmó el autor sobre un plano numerado. Se cambia en `GARAJE` |
| En calidad baja y media, las piezas de menos de 20 cm no dan sombra ni se dibujan a más de 90 m | A esa distancia ocupan menos de un píxel. Ocultar la fachada entera borraba edificios sin muro liso debajo, como la parroquia |
| Nadie resulta herido dentro de un vehículo destruido y los niños se apartan | Acción sin sangre ni muertes |
| El jugador muere sin energía y empieza otra vez en el centro médico con 20 € | Decisión del autor. Conserva encargos hechos, vehículo, ropa y armas: borrarlos echaría por tierra horas de juego por una caída |
| Los objetos con física usan un simulador propio (`src/systems/objetos.ts`), no una biblioteca | Una biblioteca de física pesa más que el resto del código y aquí bastan caer, rebotar, rodar y asentarse. Una sola llamada de dibujo |
| Chat en Cloudflare gratuito; Supabase, descartado | El autor no quiere pagar ni usar Supabase |
| Chat sin mensajes privados, imágenes ni historial, y sin ver a otros en el mapa | Puede haber menores |
| Comercios de 9 a 20 h y domingo cerrado; bonÀrea, domingo de 9 a 15 h; bares hasta las 00 h | Decisión del autor. Se cambia en `datos/horarios.json`; no son los horarios reales de cada negocio |
| Con la puerta cerrada se puede esperar a que abra, salvo si te busca la policía | La noche dura 13 minutos reales |
| Salir sin pagar avisa una vez y da una estrella; que cierre la tienda no es robo | Petición del autor, sin castigar un descuido |
| Mossos y ejército cercan y detienen, sin disparar | Decisión del autor. Los soldados no llevan armas |
| La policía solo ve con línea de visión y busca donde te vio por última vez | Petición del autor: esconderse tiene que servir |
| Uniformes y vehículos oficiales con texto, sin escudos; blindado y camión de diseño genérico | Regla de no usar logotipos |
| Con cuatro estrellas o más se retiran el tráfico y casi todos los peatones | Deja sitio al despliegue dentro del presupuesto de dibujo |
| Un toque dispara a la mira, con un margen de 22 cm alrededor de las personas, y mantener apunta a mano | En el móvil hace falta una forma rápida. Desde JUE-30 ya no elige blanco por su cuenta |
| La lengua de cada persona depende de su nombre | Así habla siempre igual, como pidió el autor |
| Las referencias de edificios y paisajes son vídeos y fotos del autor; los de Google Maps no se abren | Las condiciones de Google prohíben crear datos a partir de Street View |
| Mapillary como referencia de calle, solo para mirar | Su licencia CC BY-SA lo permite. En el pueblo hay un recorrido de 2019; lo que diga el autor pesa más |
| Alturas y cubiertas, del LiDAR y la ortofoto del ICGC; el PNOA del IGN no se añade | Los datos del ICGC ya cubren terreno, volúmenes y color de tejados con el mismo nivel de detalle |
| FastNoise Lite, solo para preparar texturas; Jolt, Effekseer y ozz-animation, descartadas | Jolt añade unos 3 MB y obliga a rehacer la física de conducción; las otras dos duplican partículas y animación que el juego ya tiene |
| Los once efectos se prueban en el azud, no en la plaza | Es un lugar real con agua, roca y árboles, y la plaza está al límite del presupuesto de dibujo |
| Sin agua, roca ni hojas en fotografías: todo sale de código | Así no hay licencias que citar ni descargas que esperar |
| Al morir se conservan encargos, vehículo, ropa y armas, y solo se pierde el dinero | Decisión del autor |
| La partida se guarda en el dispositivo, sin cuentas | Puede haber menores, y una cuenta obligaría a tratar datos personales y a mantener un servidor |
| El traspaso entre dispositivos es un código que contiene la partida entera | Un código corto exigiría un servidor. Lo pegado se trata como ajeno: se filtra y se acota al leerlo |
| La corriente del río sale de la pendiente del cauce | No hay medidas de caudal: el agua corre donde el nivel baja y se remansa donde es llano |
| Las sombras avanzan a saltos de un punto exacto del mapa y el sol, a pasos de un cuarto de grado | Si se movieran de forma continua, los bordes temblarían al andar |
| Seis figuras sin uso se quedan en la memoria gráfica; las demás se liberan | El reparto entero ocupa unos 170 MB. Lo liberado vuelve a subir solo si se dibuja |
| Los sombreadores se compilan en segundo plano solo si el navegador lo admite | Sin la extensión, pedirlos antes no evita el tirón y alarga la carga |
| No se añade Rapier ni otro motor de física | El integrador propio ya usa pasos acotados y colisiones explícitas, como piden las guías |
| Los interiores con croquis del autor van en `src/places/plantas.ts`; los demás siguen con la sala genérica | Una planta real no cabe en un rectángulo con parámetros |
| Muros exteriores y techo de una sola cara; tabiques, macizos | La cámara puede salir de la sala sin perder de vista al jugador, y no atraviesa lo que está dentro |
| Un solo foco con sombra en cada interior | Cada foco se calcula en todos los puntos de la pantalla, y cambiar su número obliga a recompilar los materiales |
| Cuatro robos, diez choques y tres atropellos por estrella; los tres cuentan igual sea cual sea la gravedad | Decisión del autor |
| Al 0 % el coche arde cinco segundos antes de explotar | Decisión del autor: da tiempo a salir. Se cambia en `MECHA` (`averia.ts`) |
| El coche propio destruido se recupera en el taller | Perderlo del todo dejaría sin avanzar a quien empieza |
| Los arbustos frenan y los troncos detienen | Parar en seco contra un arbusto resulta injusto campo a través |
| El personal de los locales es inventado: nombres y rasgos los ha escrito el autor | Confirmado por el autor el 30/12/2026 |
| Insultos suaves, aptos para menores | Decisión del autor |
| Al pisar el césped, el partido se detiene y hay tres segundos para salir | Cruzar una esquina por error no debe traer a la policía |
| El agente que acude por una pelea llega andando y pone una multa; solo persigue si se huye o se sigue golpeando | Petición del autor |
| El creador solo ofrece los peinados que encajan en cada cara | En otras quedan huecos en la frente o la nuca |
| Las caras de aspecto local salen primero y el resto queda en «Más caras»; no se reordena `GENTE` | Lo pide el autor. El orden de `GENTE` es el de las láminas de miniaturas |
| Juan es menor: no recibe golpes ni trabaja a partir de las 21 h | Es adolescente en la descripción del autor |
| El Jackpot se llena sábado y domingo desde el mediodía | El autor escribió «12.00am» para el sábado y «12.00h» para el domingo |
| Los recados de la puerta se cobran, se repiten y no cuentan para el final | Los diez encargos del final son decisión del autor |
| Donde se junta gente hay menos peatones, coches y escenas, y las figuras pasan antes a la versión sencilla | Esa esquina ya superaba el presupuesto de dibujo sin nadie en la puerta |
| En baja y media, las fachadas pequeñas hechas a mano dejan de dibujarse a 135 m, y las piezas de menos de medio metro, a 150 m | Detrás queda el volumen sencillo del edificio. A esa distancia ocupan un par de píxeles |
| La ropa se vende por el corte que ya tienen las figuras; solo se ofrece lo que hay para cada una | Un corte sin figura que lo lleve no se puede poner |
| El bingo reparte el 20 % de lo recaudado en la línea y el 60 % en el bingo; el resto es de la casa | Como la tragaperras, a la larga se pierde. El dinero es siempre del juego |
| En el bingo nadie avisa al jugador de un número que se le escapa ni canta por él | El autor pide que tache y cante a mano. El contador solo mira lo tachado |
| El tablero del Pont Vell sube hasta 156 m, cinco más que antes | Lo mide el LiDAR. Con la rasante anterior, casi plana, no cabían los arcos ni el lomo de las fotos |
| El canal del Burés corta el terreno en vez de hundir sus nudos | Los nudos están cada 4 m y el canal mide 8: los muros saldrían en rampa. Las celdas cortadas se dibujan recortadas por la orilla |
| La orilla del canal siempre lleva muro o baranda, y solo se sale por cuatro escaleras | Evita caídas por descuido y que los coches acaben en el agua. Se puede saltar a propósito |
| Tres dependientas en el Forn hasta las 13 h y dos después; el gorro de panadera no se puede comprar | Petición del autor. Fuera del horno confundiría a los vecinos con el personal |
| El mapa y las texturas se piden con `fetch` desde `index.html`, no con `preload` | Con `preload`, Chromium fallaba a veces al reutilizar una descarga a medias y el pueblo salía sin texturas |
| La música no se baja entera hasta acabar la carga | Pesa casi lo mismo que todo lo que necesita la portada |
| El juego se llama «Castellbell City», con «i el Vilar» en vertical | Decisión del autor. Las letras recuerdan a los juegos de acción urbana sin copiar la tipografía ni el logotipo de ninguno |
| La pantalla completa se elige y se guarda en el dispositivo, no en la partida | El navegador solo la concede tras un toque, y cada pantalla es distinta. El iPhone no la admite en una página web: se abre sin barras desde el icono |
| Cada persona habla siempre en su lengua y la elección de idioma solo añade la traducción escrita | Decisión del autor. Conserva las voces grabadas y ayuda a aprender el otro idioma. Menús y fichas siguen en castellano |
| La dirección oficial es castellbell.vercel.app y la de GitHub sigue abierta | Decisión del autor: gratuita y con el nombre del pueblo. El navegador guarda las partidas por dirección, así que la antigua avisa y lleva la partida dentro del enlace, sin servidor |
| El código QR se dibuja al preparar el juego y se guarda en `public/qr.svg` | El móvil no carga ninguna biblioteca para enseñarlo. Una prueba avisa si deja de corresponder a la dirección oficial |
| El juego se instala como aplicación web, sin tiendas | Decisión del autor: «descargar la app» es añadirla a la pantalla de inicio. Sigue necesitando conexión |
| Las novedades se escriben para jugadores, una versión por día con cambios | Decisión del autor. No cuentan tareas, herramientas, servicios, costes ni cómo se hizo, y no destripan el final. `tests/novedades.test.ts` lo vigila |
| El buzón envía con Web3Forms desde el navegador, sin servidor propio | Decisión del autor. El correo del autor no aparece en el juego ni en el repositorio. La clave del formulario es pública por diseño, como un alias: no es un secreto y puede estar en el código |
| El buzón no lleva captcha | Cargaría un programa de terceros en un juego que usan menores. Se frena con casilla oculta, tiempo mínimo y tope por dispositivo; si llega correo basura, se cambia la clave o se añade el captcha |
| Las estadísticas son propias: funciones de Vercel y una base Redis gratuita de Upstash, sin servicios de analítica | Decisión del autor: panel privado en `/admin`. Ningún programa ajeno se carga en un juego que usan menores, y lo que se guarda lo decide el proyecto |
| Se guardan solo totales por día, con valores de una lista cerrada | Decisión del autor: privacidad ante todo. No hay cookies ni nada guardado en el aparato. La dirección IP se usa un instante para una huella que cambia cada día y no se puede invertir, y no se guarda. El país lo da Vercel |
| «Jugando ahora» usa una señal al azar por pestaña, que vive en memoria y caduca a los 90 segundos | Permite contar en directo sin identificar a nadie ni reconocerlo al día siguiente |
| El panel pide usuario y contraseña del navegador, guardados como variables en Vercel | Así la contraseña no pasa por el repositorio, que es público. Sin ellas, el panel dice que falta configurarlo y no enseña nada |
| Las funciones de `api/` están en JavaScript con tipos en comentarios | Vercel las publica tal cual. Su constructor no se ha probado con la versión de TypeScript del proyecto, y así no depende de él. `tsc -p api` las comprueba igual |
| Aviso del recuento en «Sobre el juego», sin interruptor | Decisión del autor. No se guarda nada por persona, así que no hay nada que cada jugador pueda activar o borrar |
| El panel enseña el nombre que escribe cada jugador, con visitas, días y minutos, 30 días (PUB-03) | Petición del autor. Cambia la decisión anterior de no guardar nada por persona. Se avisa bajo el campo del nombre, y a las partidas de antes una sola vez, porque el nombre puede ser real y puede haber menores. No se envían los nombres de serie. Sin identificador por aparato: dos personas con el mismo nombre salen juntas |
| Con algo para disparar o lanzar en la mano, la cámara pasa a los ojos; al mantener pulsado, aumenta (JUE-30) | Decisión del autor. El bate se queda en la vista normal porque no apunta |
| Cada cosa tiene su mira: lente en el rifle, cruz en las demás armas y marcas de caída en lo que se lanza | Decisión del autor. Lo lanzado cae con la distancia, y las marcas dicen dónde estará a cada una |
| Dieciséis cajas de munición, con icono en los dos mapas, gratis y llenas cada día de juego | Decisión del autor. Solo dan para armas que ya se tienen. Ninguna junto a un comercio ni a menos de 60 m del colegio, el parque infantil, la academia, la piscina o el centro médico |
| El título y el autor de la radio corren en bucle solo si no caben (JUE-31) | Petición del autor. Lo que cabe se lee mejor quieto. Con el movimiento reducido del móvil, avanza a saltos |
