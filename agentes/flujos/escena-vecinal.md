# Dar una rutina a los vecinos

Las escenas están en el constructor de `Scenes`, `src/world/scenes.ts`. Cada una tiene lugar, horario y una lista de pasos que se repite.

1. Añádela con `add({ id, x, z, from, to, steps })`. `from` y `to` son horas; pueden cruzar la medianoche.
2. Cada paso lleva posición y, si hace falta, `t` (segundos de espera), `pose`, `face` (hacia dónde mira), `hide` (dentro de casa) y `prop` (lo que lleva en la mano).
3. Los puntos de partida se buscan con `home`, que evita paredes. Todos los tramos deben poder recorrerse en línea recta.
4. Una pose nueva se define en `Rig`, `src/player/avatar.ts`, y se añade a la lista `PROC` de `people.ts` para que la usen también las personas realistas.
5. Un objeto nuevo en la mano se añade en `prop`.
6. Añade el caso a `tools/pruebas/rutinas.mjs`: menos del 3 % del tiempo dentro de muros y ciclos completos.

Solo se activan las escenas cercanas y en su horario. Personajes ficticios y situaciones respetuosas: nadie debe reconocerse.
