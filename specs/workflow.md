# Plan de trabajo: del prototipo a un Borràs realista

Visión general por fases. El detalle de lo pendiente, con criterios y pruebas, está en [`agentes/tareas.json`](../agentes/tareas.json).

Meta: un mundo abierto cerrado y vivo, centrado en el Borràs, con el acabado de un juego de mundo abierto de hace varias generaciones que funcione en un móvil actual. Cada fase termina jugable, con pruebas y capturas de antes y después.

## 1. Fuentes

| Necesidad | Fuente | Estado |
|---|---|---|
| Edificios, plantas y calles | Catastro y OpenStreetMap | En uso |
| Relieve y Montserrat | Terrain Tiles | En uso |
| Aceras, tejados, árboles, aparcamientos | Ortofoto del ICGC (CC BY 4.0) | En uso: tejados y árboles |
| Alturas y cubiertas reales | LiDAR del ICGC (CC BY 4.0) | Acceso permitido, sin usar todavía |
| Colores, rótulos, contenedores y decoración | Fotografías propias | Las aporta el autor del juego |
| Personas | Microsoft Rocketbox (MIT), 115 personajes y más de 600 animaciones | En uso: 40 personajes y 25 animaciones |
| Materiales | Poly Haven (CC0) y ocho superficies propias modeladas en Blender | En uso: 20 capas |

**Google Maps.** `mapstools.googleapis.com/mcp` ofrece búsqueda de lugares, rutas y tiempo; no da fotografías ni geometría, y necesita una clave. Sus condiciones (apartado 3.2.3 c) prohíben crear modelos 3D o calcar elementos a partir de su contenido. No se usa para modelar.

## 2. Fases

### A. Cierre del mapa y entorno
- [x] Vallas de obra en todo el perímetro y cortes señalizados en las calles
- [x] Tráfico limitado al interior
- [x] Montserrat con relieve real y agujas
- [ ] Ajustar el perímetro al término municipal

### B. El Borràs, calle a calle
- [x] Terraza de La Cova en la acera de enfrente
- [x] Islas de contenedores (posiciones provisionales)
- [x] Color de los 2290 tejados y arbolado urbano según la ortofoto
- [x] La Cova, forn de Cabrianes, Casino, Ajuntament, Jackpot, Hostal Nou y piscina según fotografías (`src/places/borras.ts`, `piscina.ts`)
- [ ] Mismo tratamiento para el resto de fachadas
- [ ] Mobiliario: papeleras, bancos, farolas, señales, pasos de peatones, bolardos, cables, árboles de alineación, macetas
- [ ] Orden: Joaquim Borràs, av. Catalunya, pl. Barcelona, Sant Geroni y calles interiores
- Aceptación: el autor reconoce cada tramo sin leer los rótulos

### C. Personas realistas
- [x] Vecinos, camareros, niños y policía con personajes de Rocketbox y carga progresiva
- [x] Animaciones propias: correr, nadar, conducir, pedalear, bailar, llevar bolsas, lanzar
- [x] Creador de personaje realista: 27 cabezas y 27 conjuntos combinables dentro de cada cuerpo, colores, altura, complexión y complementos
- [ ] Segundo nivel de detalle para personas lejanas
- Aceptación: 14 personas a la vez en calidad media sin superar el presupuesto

### D. Tráfico
- [x] Coches y furgonetas con carrocería curva, cristales, interior y conductor visible
- [x] Motos y ciclistas en circulación; los coches frenan ante quien cruza
- [x] Que el protagonista pueda conducir motos, bicicletas y patinetes eléctricos
- [ ] Patrulla de la policía local con rotativos que destellen (el coche ya existe y persigue)
- [ ] Ceda el paso, pasos de peatones y aparcamiento

### E. Vida cotidiana
Cada vecino sigue una rutina con horario: origen, destino, tarea y objeto en la mano.

| Escena | Lugar | Horario |
|---|---|---|
| Comprar y salir con bolsas | bonÀrea, farmacia | 9–14 y 17–20 h |
| Tirar la basura | Contenedores | 8–10 y 20–23 h |
| Charlar o fumar en la puerta | Bares | 10–24 h |
| Terraza servida por camareros que cruzan la calle | La Cova | 10–23 h |
| Petanca | Pista | 17–20 h |
| Niños con su madre o su padre | Parque junto a la piscina | 17–20 h y fines de semana |
| Pasear al perro, barrer, regar (pendiente) | Calles interiores | Todo el día |

- [x] Compras, basura, puerta de los bares, camarero de La Cova, petanca y parque infantil
- [ ] Pasear al perro, barrer y regar
- Aceptación: observando 3 minutos cada lugar se ven sus escenas, y nadie atraviesa paredes ni coches

### E bis. Vehículos
- [x] Trece modelos reconocibles, sin logotipos: Kadett, Ibiza, Almera, Clio, Golf, Cupra León, Mercedes Clase C, Audi A4, Qashqai, Berlingo, Kangoo, Proace y un único Testarossa escondido
- [x] Interior propio según el tipo de coche, con cuadro, volante y radio en funcionamiento; vista desde el asiento
- [x] Velocidad máxima, aceleración, agarre y sonido de cada modelo; marcha atrás con palanca, luces y cámara trasera
- [x] Conductores visibles; el tráfico rodea los coches mal aparcados
- [x] Conducir motos, bicicletas y patinetes eléctricos: 8 modelos, postura propia, inclinación en curva, caídas sin daño y aparcabicis
- Aceptación: `tests/vehicles.test.ts` comprueba velocidades, marcha atrás, frenada y medidas

### E ter. Exploración opcional (EXP-01)

- Ruta del Casino al Ajuntament y al Jackpot, tres escondites y mochila. Probar con partida nueva y anterior.
- Cinco niveles de alerta. Las patrullas siguen limitadas por calidad.
- Ver [registro y plan de validación](../agentes/EXP-01.md). La meta final sigue abierta.

### F. Imagen
- [ ] Sombras en cascada, texturas de 1K cerca, suciedad y grietas, charcos tras la lluvia
- [ ] Suavizado temporal y luz rebotada precalculada en el Borràs
- [ ] Interiores visibles tras los cristales

### G. Rendimiento, sonido y publicación
- [x] Repositorio y GitHub Pages
- [ ] Medición en teléfonos reales y música de Suno
- [ ] Objetivo del juego: se pregunta al autor cuando todo lo anterior esté terminado

## 3. Requisitos nuevos

| | Antes | Ahora |
|---|---|---|
| Carga inicial | 15 MB | 15 MB, y hasta 60 MB más mientras se juega |
| Calidad media | 150 llamadas, 300 000 triángulos | 220 llamadas, 500 000 triángulos |
| Calidad alta | sin definir | 350 llamadas, 1 000 000 triángulos |
| Móvil recomendado | cualquiera | gama media de los últimos 4 años; el resto, calidad baja |

El motor sigue siendo Three.js: permite todo lo anterior y se publica gratis como web.
