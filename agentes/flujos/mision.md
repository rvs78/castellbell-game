# Añadir un encargo

Los encargos están en `src/places/datos/encargos.json`; la lógica, en `src/systems/encargos.ts`. Para uno nuevo basta con el JSON:

1. `quien` es un nombre ficticio y `cara`, una persona del reparto (`CAST` en `people.ts`) que encaje con él. No aludas a vecinos reales.
2. `idioma` es `es` o `ca`. **Una persona habla siempre la misma lengua**: escribe en ella todo el diálogo, también las respuestas de quien juega. `resumen` y `titulo` son interfaz: `resumen`, en castellano y en imperativo.
3. `sitio` y `tarea.en` se dan respecto a un lugar de `places.json`: `d` metros hacia la calle y `u` a lo largo de la fachada.
4. `tarea.tipo`:
   - `busca`: objeto en el suelo. Su dibujo se añade en `objeto()`.
   - `compra`: `item` y `n`, de los que se venden en alguna tienda.
   - `hecho`: espera un suceso (`EventType` en `state.ts`), con `id` y `n` opcionales. Añade su destino en `destino()`.
5. `dialogo` es un grafo que empieza en `inicio`. Cada respuesta es `[texto, nodo, cambio de pago]`; `si` acepta y `no` rechaza. Las respuestas deben tener consecuencias.
6. `vuelta` es la entrega: `[texto, propina, réplica]`.
7. Añade la traducción de cada frase y respuesta en `src/places/datos/traducciones.json`, en el grupo de su lengua (`es` o `ca`). `tests/traduccion.test.ts` avisa de las que falten.

`tests/encargos.test.ts` comprueba que todos los nodos existen, que se puede aceptar y rechazar, y que los lugares y artículos son reales. Actualiza en él el número de encargos.

**Final.** Con `META` (10) encargos sale `pantallaFinal` una sola vez y se puede seguir jugando. Es una decisión del autor: no la cambies.

**Propuestas.** `propone(g, texto, alAceptar)` muestra un aviso con «Aceptar» y «Ahora no» que no detiene el juego y se va solo.
