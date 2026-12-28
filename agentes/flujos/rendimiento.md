# Medir y recortar el coste de dibujo

1. `npm run prueba -- rendimiento` antes y después del cambio. `q0`, `q1` y `q2` son las calidades; cada par es `[llamadas, miles de triángulos]`. En `q1` se desglosa lo que ahorra ocultar cada grupo; `sombras`, lo que ahorra quitarlas.
2. El nombre de cada grupo es `Tipo + número / hijos` y cambia en cada ejecución. Para saber cuál es, búscalo en la consola: `game.scene.getObjectById(n)`.
3. Recortes por orden de provecho:
   - menos objetos que proyectan sombra y a menor distancia;
   - pasar antes a la malla sencilla (`Vehicle.detalle`, `cochesCerca`);
   - fundir piezas del mismo material en una sola malla con `Geo`, o instanciar las repetidas;
   - menos lados en cilindros y esferas que ocupan pocos píxeles.
4. Apunta el resultado en `agentes/recomendaciones.md`.

La fluidez real solo se conoce en un móvil: `?debug` muestra fotogramas, calidad, llamadas y triángulos.
