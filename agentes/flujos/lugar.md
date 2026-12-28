# Lugares, cartas, diálogos y misiones

Se editan sin tocar los sistemas.

- **Lugar:** una línea en `src/places/places.json` con `id`, `name`, `kind`, coordenadas y `color`. `street` ayuda a situar la puerta en la calle correcta. Obtén las coordenadas de OpenStreetMap, no de Google Maps.
- **Carta de un bar:** `MENUS` en `src/places/content.ts`; `drunk` es el efecto del alcohol. **Tiendas:** `SHOP`.
- **Conversaciones:** `CHAT` y `DOOR`. Tono amable; ninguna mención a personas reales.
- **Patrimonio:** `HERITAGE`, siempre con fuente comprobable en `src`.
- **Misiones:** `MISSIONS`. Cada paso espera un suceso (`on`) de la lista `EventType` de `state.ts`; `STEP_PLACE` indica qué señala el minimapa. El objetivo final está reservado (`OBJ-01`).

Después, `npm test` (comprueba que se llega andando a cada puerta) y `npm run prueba -- compras portada`.
