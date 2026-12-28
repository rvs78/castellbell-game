# Añadir un minijuego

Los minijuegos viven en `src/juegos/` y se cargan con `import()` al abrirlos: no pesan en el arranque.

**De recreativa (2D).** Escribe una clase que cumpla `Partida` (`marco.ts`): `paso(dt, mando)` con la lógica y `pinta(c)` sobre 240 × 288. No uses el DOM en `paso`: así se prueba con Vitest. Añádela a `RETOS` en `recreativa.ts` con sus premios y coloca el mueble en `interior.ts`.

**En el mundo (3D).** Sigue `padel.ts` o `src/systems/pesca.ts`:
1. Pon `g.mode = 'busy'`: detiene los mandos normales. Usa `mandos()` y `reloj()` de `marco.ts`.
2. Cámara fija con `g.fija = [desde, hacia]`; vuelve a `null` al salir.
3. Oculta el resto de la interfaz con la clase `jugando` en `#hud`.
4. Limpia todo en `finally`: oyentes, mallas, geometrías, cámara y modo.
5. Ofrece la acción desde un módulo de `src/systems/modulos.ts` (`calle` o `sala`).

Dinero siempre del juego, con salida visible en todo momento. Reglas puras en un archivo aparte, con pruebas. Los niveles de plataformas se comprueban solos: `tests/recreo.test.ts` recorre todos los saltos posibles y falla si algo no se alcanza.

Prueba de juego: `ligero()` de `tools/pruebas/lib.mjs` deja de dibujar entre capturas y acelera la ejecución.
