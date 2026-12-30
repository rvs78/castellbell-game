# Plan aprobado: acción, economía, minijuegos y final del juego (29 puntos)

Cada entrega es una tarea `JUE-0N` de [`tareas.json`](tareas.json). Los números entre paréntesis son los 29 puntos que pidió el autor; están resumidos al final.

## Contexto
El Borràs ya se reconoce y se recorre, pero falta juego: motivos para ganar dinero, riesgo, retos y un final. Has pedido 29 mejoras antes de las tareas BASE. El plan las reparte en ocho entregas, cada una publicada y jugable. Con el punto 28 queda definido el objetivo pendiente (`OBJ-01`): **completar 10 misiones**.

### Decisiones tomadas
| Tema | Decisión |
|---|---|
| Tono | Acción sin sangre ni muertes: la persona cae, queda herida y llega la ambulancia. A los niños no se les puede herir. Desde el 30/12/2026, el jugador sí muere si su energía llega a cero. Sustituye a la regla «Sin violencia» de `specs/constitution.md` |
| Chat | Texto libre moderado en **Cloudflare gratuito** (Workers + Durable Objects). Supabase, descartado |
| Armadura | Garaje de la persiana a medio abrir de tu foto (Joan Grau). Es una finca real: se modela la persiana, sin número, matrícula ni señal que la identifique |
| Estanco y pádel | Provisionales (Joaquim Borràs; zona deportiva, junto al tenis) hasta que envíes fotos |
| Marcas | Nombre escrito, sin logotipos, como en los coches |

### Datos comprobados
- **Fútbol:** 105 × 62 m, centro en x 56, z −291. Césped estrenado en noviembre de 2026. Las gradas no constan: lado provisional, a corregir con foto.
- **Centro médico:** CAP de Rosa d'Abril, en x −10, z −120. Es el edificio 167, ya modelado junto a la parroquia.
- **Iglesia de la Bauma:** ficha del Mapa de Patrimoni (Diputació): 1905–1908, Joan Vial, inaugurada el 3 de mayo de 1908 por Torras i Bages, vitrales tapiados, cerrada por desprendimientos (dato de 2016).
- **Pádel:** la ordenanza municipal lo menciona, sin ubicación.
- **Cloudflare gratuito:** 100.000 peticiones al día; al agotarse falla hasta el día siguiente. Sin comprobar: si pide tarjeta al registrarse.

## Enfoque técnico
`actions.ts` y `game.ts` ya son muy densos. Lo nuevo va en módulos propios que se registran, sin engordarlos:

- **`src/systems/registro.ts`**: cada módulo aporta `spots(g)`, `update(g, dt)` y `room(id)`. `Actions.spots()`, `Actions.update()` y `roomSpot()` los recorren.
- **`src/systems/state.ts`**: campos nuevos en `Save` con valor por defecto en `newSave`; `State.load` ya los fusiona, así que **las partidas actuales se conservan**. Reglas puras y probadas con Vitest.
- **`src/places/datos/*.json`**: objetos, ropa, armas, botín, misiones y diálogos, editables sin tocar código.
- **Se reutiliza:** `Room` (interiores), `timing()` (puntería), `UI.card/toast/goal`, `human()`, `Vehicle`, `Life.chase`, `map.collide`, `Fireworks.burst`, `Fachada` y `utiles()`.
- **Carga diferida** con `import()` para arcades, pádel, fútbol, helicóptero y chat: no retrasan el arranque.
- `src/player/input.ts` y `ui.ts`: botones **Usar**, **Correr** y **Mochila**; teclas R/clic, Mayús e I. Los botones solo aparecen cuando sirven.

## Entregas

### 1. Cimientos: dinero, hambre, energía y mochila (6, 7, 17, 22)
- Saldo inicial de 100 €. Barras de **hambre** y **energía**; avisos al 30 % y 10 %, y marcha más lenta (hasta −45 %).
- La comida va a la mochila con su dibujo y se come desde ahí. En bonÀrea se ve cada producto en el mostrador y en el cesto; se añaden carnicería y **pescadería** como mostradores.
- Estanco con interior: el tabaco baja la energía, igual que el exceso de cerveza. La energía se recupera comiendo y en el CAP.

### 2. Golpes, atropellos y policía (1, 5)
- Choques con masa y ángulo, giro del coche golpeado, chispas, piezas y abolladuras. Persona atropellada: caída con inercia, se levanta o la recoge la ambulancia.
- **Las estrellas solo se activan** al robar 2 coches seguidos, chocar 4 veces, atropellar o herir a alguien, o pintar una pared. Radar, piscina y conducir bebido pasan a ser aviso y multa, sin estrella.
- «Seguidos» y «4 veces»: dentro de 5 minutos de juego; el contador se ve en pantalla. Se toca `Life.chase`, `State.addWanted` y sus llamadas.

### 3. Acciones, objetos y armas (2, 4, 14, 15, 19)
- Correr, agacharse a coger, llevar objeto en la mano y botón **Usar**.
- Dinero escondido: 40 puntos fijos y otros que se renuevan cada día en campo y callejones.
- Seis armas genéricas repartidas por el mapa: bate, tirachinas, pistola 9 mm, revólver, escopeta y rifle de caza. Alcance, cadencia, munición y daño según calibre. No se venden en ningún negocio real.
- **Caza de jabalíes** en los bosques del río, solo con arma de fuego: huellas, huida o embestida. Se cambia por dinero o carne.
- **Pesca:** peces visibles, sedal con tensión, picada y cesta que se llena. Con 5 capturas se gana la caña buena (se guarda); tope de 50.

### 4. Bares y recreativas (8, 9, 10, 29)
- Con la tercera cerveza: aviso, visión borrosa y vibración durante 2 minutos (`post.ts`). Opción de reducir el efecto. Solo lo quita el tiempo.
- Tragaperras 777 en **todos** los bares, con rodillos animados y dinero ficticio.
- Jackpot: arcade de naves y arcade de plataformas, originales, con récord y premio.
- Pádel contra un rival del juego: mover, golpe y globo, puntuación real a un set corto.

### 5. Ropa y escala de dinero (3, 11, 12, 13)
Ropa con tejidos y estampados (`wardrobe.ts`, máscaras en `public/people`). Precios iniciales, ajustables en un JSON:

| Peldaño | Precio | Qué da |
|---|---|---|
| Ropa de marca (Nike, Adidas, New Balance y sudaderas) | 60–180 € | Aspecto |
| Yamaha TZR de los 80 | 900 € | Moto propia |
| Casa | 4.000 € | Aviso y punto en el mapa; TV grande, sofá, jacuzzi y nevera llena. Dormir y guardar |
| Alcaldía | 9.000 € | Sin estrellas y multas municipales perdonadas |
| Helicóptero | 18.000 € | Vuelo dentro del mapa |

La casa será un edificio ficticio, no una vivienda real identificable.

### 6. Pueblo vivo (18, 20, 21, 23, 24)
- **Autobús** con recorrido Bauma–Borràs–Vilar, paradas y viaje. Recorrido inventado: no he hallado una línea urbana vigente.
- **Pintadas:** sprays, trazo libre en paredes señaladas; la primera activa estrella y aviso de vandalismo. Cinco sin detención, 500 €.
- Ficha ampliada de la Bauma, con fuentes. Bañistas y gente al sol en la piscina, en bañador normal.
- **Campo de fútbol** con gradas, marcador y partido automático de 22 jugadores contra un rival ficticio. Asiento, segunda pantalla con el partido y apuesta previa con dinero del juego.

### 7. Misiones y final (25, 26, 27, 28)
- 14 misiones con personajes ficticios: encargo, búsqueda, entrega y recompensa. Diálogo por opciones con consecuencias. Cada persona habla **castellano o catalán**, siempre la misma lengua.
- Avisos de objetivos opcionales, con «Aceptar» o «Ahora no». Con **10 completas**, pantalla final y opción de seguir jugando.
- **Armadura:** láseres, explosiones, vuelo corto, aceleración e inmunidad. Destruye vehículos, mobiliario y vallas, no edificios (rompería el mapa). Romper la valla del límite lleva a: «¡Lo lograste! Eres el mejor. Rubén te felicita por haber encontrado el trucazo del siglo».
- Diseño propio, sin parecido con personajes registrados. La posición se cotejará con el Catastro.

### 8. Chat lateral (16)
- Antes, `specs/chat/{spec,plan,tasks}.md` según el método del proyecto (Spec Kit no se pudo instalar), con las opciones de interacción: ver quién está conectado, saludar, invitar a pádel, ver a otros en el mapa. **Primera versión: solo chat y personas conectadas.**
- `servidor/chat/`: Worker con un Durable Object y WebSocket con hibernación. Apodo sin registro, 200 caracteres, un mensaje cada 3 s, filtro de insultos, enlaces, correos y teléfonos, silenciar y denunciar. Sin historial; las denuncias se borran a los 7 días.
- Apagado hasta activarlo, con aviso de no dar datos personales. Si el servidor falla, el juego sigue igual.
- **Necesito de ti:** cuenta gratuita de Cloudflare y acceso para publicar; te guiaré al llegar. Nadie la necesita para las entregas 1 a 7.
- Conviene que revises el aviso de privacidad antes de difundirlo entre menores.

## Documentación para otros modelos
En cada entrega: `agentes/tareas.json` (un ID por bloque), `decisiones.md`, `arquitectura.md`, `coordinacion.md` y flujos nuevos (`minijuego.md`, `mision.md`, `arma.md`, `chat.md`). Al final, **`agentes/REVISION.md`**: los 29 puntos con archivo, prueba, estado y límites conocidos, y un `AGENTS.md` en la raíz que lleve a esa carpeta. Se actualizan `specs/constitution.md` y `spec.md` con el nuevo tono y el chat.

## Verificación
- **Vitest:** hambre, energía, umbrales de estrellas, daño por calibre, límites de pesca, escala de compras, apuestas, misiones, carga de partidas antiguas y filtro del chat.
- **Juego real** (`npm run prueba`, dos navegadores como máximo): pruebas nuevas `hambre`, `atropello`, `estrellas`, `armas`, `pesca`, `caza`, `arcades`, `padel`, `escala`, `pintadas`, `futbol`, `misiones`, `armadura` y `chat` (dos navegadores hablando contra el servidor local), más todas las actuales.
- **Rendimiento:** la calidad media ya supera su presupuesto junto a La Cova (569.000 triángulos frente a 500.000). Ninguna entrega la sube más de 15.000; lo nuevo se oculta por distancia.
- **Cada entrega:** capturas, `check`, `test`, `build`, publicación en `main` y comprobación de la web. La fluidez en un móvil real tendrás que confirmarla tú.

## Orden y pendiente de tu parte
Orden: 1 → 8. Tras la entrega 8 se retoman BASE-01 y BASE-02. Agradeceré, sin bloquear nada: fotos de las gradas, del estanco, del pádel y del CAP.

## Los 29 puntos

| N.º | Petición | Entrega |
|---|---|---|
| 1 | Mejor física de golpes y atropellos | JUE-02 |
| 2 | Dinero oculto en rincones y en el campo | JUE-03 |
| 3 | Ropa con diseños y texturas | JUE-05 |
| 4 | Correr, coger objetos y usar armas | JUE-03 |
| 5 | Estrellas solo tras 4 robos seguidos, 10 choques o 3 atropellos (antes 2, 4 y 1) | JUE-02 y JUE-21 |
| 6 | Partida con 100 € | JUE-01 |
| 7 | Contador de hambre con aviso y marcha lenta | JUE-01 |
| 8 | Tercera cerveza: aviso, visión borrosa y vibración durante 2 minutos | JUE-04 |
| 9 | Tragaperras en los bares, con premio | JUE-04 |
| 10 | Jackpot: máquina de naves y de plataformas | JUE-04 |
| 11 | Ropa de marca con dinero | JUE-05 |
| 12 | Escala: ropa, Yamaha TZR de los 80 y casa equipada | JUE-05 |
| 13 | Escala: alcaldía sin estrellas ni multas y helicóptero | JUE-05 |
| 14 | Pesca realista: peces, cesta, tope de 50 y caña mejor al quinto | JUE-03 |
| 15 | Armas repartidas, botón de usar y daño según calibre | JUE-03 |
| 16 | Chat lateral con quien esté jugando, con especificación previa | JUE-08 |
| 17 | Compras de comida visibles que sacian | JUE-01 |
| 18 | Autobús | JUE-06 |
| 19 | Caza de jabalíes junto al río, a canjear por dinero o comida | JUE-03 |
| 20 | Sprays: 5 paredes sin detención, 500 €; la primera activa estrella | JUE-06 |
| 21 | Más información de la iglesia de la Bauma | JUE-06 |
| 22 | Estanco, tabaco y energía; se recupera en el centro médico | JUE-01 |
| 23 | Bañistas y gente al sol en la piscina | JUE-06 |
| 24 | Campo de fútbol con gradas, partido y apuestas | JUE-06 |
| 25 | Armadura escondida en Joan Grau y pantalla final secreta | JUE-07 |
| 26 | Misiones con diálogo por opciones | JUE-07 |
| 27 | Vecinos en castellano o en catalán | JUE-07 |
| 28 | Avisos de objetivos; el juego acaba con 10 misiones | JUE-07 |
| 29 | Pádel contra un rival | JUE-04 |
