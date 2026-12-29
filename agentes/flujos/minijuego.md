# Añadir un minijuego

Los minijuegos viven en `src/juegos/` y se cargan con `import()` al abrirlos: no pesan en el arranque.

**De recreativa (2D).** Escribe una clase que cumpla `Partida` (`marco.ts`): `paso(dt, mando)` con la lógica y `pinta(c)` sobre 240 × 288. No uses el DOM en `paso`: así se prueba con Vitest. Añádela a `RETOS` en `recreativa.ts` con sus premios y coloca el mueble en `interior.ts`.

**Con escena propia (3D).** Es la forma preferida. Sigue `petanca.ts`:
1. Empieza con `if (buscado(g)) return` y una ficha con las instrucciones, los niveles y la práctica.
2. `new Escenario(g, { nombre, musica, ayuda })` crea la escena, el cielo, la salida, la música baja y el botón «?», que pausa y repite las instrucciones (`ayuda`, el mismo texto que la ficha de entrada). Mientras dura, el pueblo ni avanza ni se dibuja.
3. Añade tus mallas a `E.grupo`; las de geometría propia, con `propia()`, se liberan solas. Material `solid` para lo que lleve textura.
4. Bucle: `const dt = await E.paso()`; si es negativo, quien juega ha salido. `E.lleva()` mueve la cámara y `E.di()` cambia el rótulo.
5. `E.cierra()` en `finally`, dentro de `g.ui.fade`.

**En el mundo (3D).** Sigue `helicoptero.ts`:
1. Pon `g.mode = 'busy'`: detiene los mandos normales. Usa `mandos()` y `reloj()` de `marco.ts`.
2. Cámara fija con `g.fija = [desde, hacia]`; vuelve a `null` al salir.
3. Oculta el resto de la interfaz con la clase `jugando` en `#hud`.
4. Limpia todo en `finally`: oyentes, mallas, geometrías, cámara y modo.
5. Ofrece la acción desde un módulo de `src/systems/modulos.ts` (`calle` o `sala`).

Dinero siempre del juego, con salida visible en todo momento. Reglas puras en un archivo aparte, con pruebas. Los niveles de plataformas se comprueban solos: `tests/recreo.test.ts` recorre todos los saltos posibles y falla si algo no se alcanza.

Prueba de juego: `ligero()` de `tools/pruebas/lib.mjs` deja de dibujar entre capturas y acelera la ejecución.
