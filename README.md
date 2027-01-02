# Castellbell City

Mundo abierto en 3D para el navegador del móvil, ambientado en Castellbell i el Vilar, el pueblo real. Eliges o creas un personaje y te mueves libremente: conduces, llevas el coche al taller, nadas en la piscina, tomas algo en los bares, repartes encargos o descubres el patrimonio.

Se juega en **https://castellbell.vercel.app/**.

**Obra no oficial y sin ánimo de lucro.** No está vinculada al Ajuntament ni a los negocios que aparecen. Todos los personajes son ficticios.

## Ponerlo en marcha

```bash
npm install
npm run dev      # desarrollo
npm test         # pruebas de lógica y del mapa
npm run build    # versión publicable en dist/
npm run prueba   # pruebas en el juego real, con capturas
npm run tareas   # trabajo pendiente
npm run audios   # comprime la música de public/audios y la añade a la radio
```

Se publica solo en GitHub Pages al subir cambios a `main` (`.github/workflows/deploy.yml`). La primera vez hay que elegir *Settings → Pages → Source: GitHub Actions*.

## Colaborar

El trabajo pendiente, las guías paso a paso y las normas para personas y agentes de IA están en [`agentes/`](agentes/README.md); el resumen, en [`AGENTS.md`](AGENTS.md).

## Estadísticas

El juego cuenta las visitas en totales por día, sin cookies y sin guardar direcciones IP. Si alguien escribe un nombre para su personaje, el autor lo ve con sus visitas y su tiempo de juego durante 30 días; se avisa al escribirlo y basta con dejarlo vacío para que no se envíe. Lo explica la ficha «Sobre el juego». El autor los ve en un panel privado, con usuario y contraseña. Detalle en [`agentes/flujos/publicar.md`](agentes/flujos/publicar.md); `npm run panel` lo enseña en local con datos de ejemplo.

## Chat

Opcional y apagado hasta que cada persona lo activa. No guarda mensajes, salvo los denunciados, que se borran a los siete días. Detalle en [`specs/chat`](specs/chat/spec.md). Mientras no se publique su servidor, el juego no lo muestra.

## Controles

| | Móvil | Teclado |
|---|---|---|
| Moverse o girar | Joystick o volante | WASD o flechas |
| Cámara | Arrastrar | Arrastrar |
| Acción | Botón amarillo | E |
| Usar lo que llevas en la mano | La vista pasa a los ojos, con su mira y la munición que queda. Botón rojo: un toque tira a la mira; mantenido acerca la vista, arrastrar dirige y soltar dispara | R o clic, igual. T o la rueda cambian de arma |
| Guardar o sacar el arma | Botón «Guardar» o la mochila | Q |
| Anular el tiro | Cancelar, o soltar sobre ese botón | C o botón derecho |
| Saltar o frenar | Botón de flecha o Freno | Espacio |
| Marcha atrás | Palanca D/R y Gas, o mantener Freno con el coche parado | S, o X para cambiar la palanca |
| Recular en moto, bici o patinete | Mantener Freno en parado | S |
| Ver el interior del coche o por encima del manillar | Botón del ojo | C |
| Radio (al conducir) | Flechas, encendido y lista al tocar la pantalla | R |
| Claxon o timbre y bajar | Botones | H y F |

Con `?debug` en la dirección aparecen los fotogramas por segundo, los triángulos y las coordenadas. En desarrollo hay además un botón para exportar el mapa a GLB.

## Dónde está cada cosa

- `src/places/places.json`: lugares (nombre, coordenadas, tipo y color).
- `src/places/content.ts`: cartas de los bares, diálogos, fichas de patrimonio y misiones.
- `src/vehicles/cars.ts`: medidas, carrocería e interior de cada coche; `vehicle.ts`: velocidad, aceleración y agarre. `tools/coches.html` los enseña todos (`npm run dev` y abrir `/tools/coches.html?v=f`, `r`, `l` o `i`).
- `src/vehicles/bikes.ts`: motos, bicicletas y patinete (medidas, piezas y puntos de apoyo); `src/player/ik.ts` coloca manos y pies sobre ellos..
- `public/music/`: canciones de la radio; instrucciones en `LEEME.md`.
- `tools/bake-map/`: generación del mapa a partir de datos abiertos.
- `src/player/people.ts`: personas realistas, reparto y poses propias. `ligera.ts`: su versión sencilla para verlas de lejos.
- `src/player/wardrobe.ts` y `creator.ts`: vestidor (cabeza, ropa, colores, complexión y complementos) y su pantalla.
- `src/places/fachada.ts`: piezas para componer fachadas y rótulos; `suelo.ts`: suelo, señales y mobiliario comunes.
- `src/places/calles/`: un archivo por calle modelada a mano; `borras.ts` las monta. `piscina.ts`: la piscina; `ajustes.ts` corrige el mapa base.
- `src/world/scenes.ts`: rutinas de los vecinos con su horario y parque infantil.
- `src/world/surround.ts`: Montserrat, vallas del límite y contenedores (posiciones en `CONTAINERS`).
- `src/world/surface.ts`, `detail.ts` y `post.ts`: materiales, detalle cercano y efectos de imagen.
- `api/`: funciones de Vercel del recuento de uso y del panel privado; `src/ui/estadisticas.ts`, lo que envía el juego.
- `agentes/`: tareas, coordinación, arquitectura, decisiones, recomendaciones y guías.
- `tools/pruebas/`: guiones que juegan de verdad y hacen capturas.
- `specs/`: constitución, especificación, plan y tareas.

## Datos y licencias

- Calles, río y puntos de interés: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Edificios y número de plantas: Dirección General del Catastro.
- Límite municipal de las vallas: Divisions administratives 1:5.000 de l'Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0), con `tools/bake-map/terme.py`.
- Relieve: model d'elevacions 1 m, LiDAR 2021-2023, de l'Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0), con `tools/bake-map/mdt.py`. Horizonte lejano: Terrain Tiles, AWS Open Data (Mapzen).
- Altura e inclinación de las cubiertas: LiDAR territorial 2021-2023 de l'Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0), con `tools/bake-map/alturas.py`.
- Tejados y arbolado urbano: ortofoto de l'Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0), con `tools/bake-map/tejados.py`.
- Montserrat: Terrain Tiles, con `tools/bake-map/serra.py`; las agujas se añaden sobre las cumbres reales.
- Personas y animaciones: Microsoft Rocketbox (MIT), reducidas con `tools/people/strip.mjs`, sin marcas (`sin-marcas.mjs`) y con máscaras de color (`mascaras.mjs`); licencia en `public/people/`.
- Título: letras dibujadas con un modelo de imagen de Google a partir de una descripción propia, sin partir de otros logotipos. «i el Vilar», en [Bowlby One](https://fonts.google.com/specimen/Bowlby+One) (OFL).
- Traducciones de los diálogos entre castellano y catalán: hechas con IA. Se corrigen en `src/places/datos/traducciones.json`.
- Voces de los vecinos: sintéticas, generadas con Gemini 3.8 Flash TTS (`tools/voces.mjs`) a partir de los diálogos del juego. Usan voces de catálogo y no imitan a ninguna persona.
- Referencia visual de fachadas y mobiliario: fotografías de colaboradores de [Mapillary](https://www.mapillary.com) (CC BY-SA 4.0), consultadas con `tools/referencias/mapillary.py`; no se incluyen en el juego.
- Texturas: [Poly Haven](https://polyhaven.com), dominio público (CC0). Se empaquetan con `tools/textures/bake.py`. Panot, losa, persiana, mampostería, revoco, tarima, lona y granito son propias, generadas con Blender (`tools/blender/texturas.py`).
- Código QR de la portada: dibujado con [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), con `npm run qr`. El juego no carga la biblioteca.
- Buzón «Escribir al autor»: el mensaje sale del navegador hacia [Web3Forms](https://web3forms.com), que lo reenvía por correo al autor. El juego no guarda nada ni carga programas de ese servicio.
- Ruido de suciedad y desgaste: generado con [FastNoise Lite](https://github.com/Auburn/FastNoiseLite) (MIT), con `tools/textures/ruido.mjs`. El juego no carga la biblioteca.
- Tipografías: Bowlby One y Barlow Semi Condensed (SIL Open Font License).

## Ruta del Borràs

En Pausa, abre **Ruta del Borràs** para activar el recorrido o consultar una pista. Acércate a cada parada a pie y pulsa la acción. Los escondites se pueden descubrir fuera del reto. Usa sus objetos en **Mochila**. Las tres etapas son opcionales y se guardan en la partida actual.

Guías técnicas de [CloudAI-X](https://github.com/CloudAI-X/threejs-skills/tree/9dd1234d3a3bbc23be6d0d46bce63c2962b940c6) bajo [licencia MIT](agentes/skills/LICENSE-CloudAI-X.txt). Referencias de arquitectura y alcance en [EXP-01](agentes/EXP-01.md). Las fotografías de consulta no se distribuyen.
