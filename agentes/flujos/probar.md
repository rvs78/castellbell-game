# Probar

1. `npm run check`: tipos.
2. `npm test`: reglas, mapa y física de los vehículos.
3. `npm run build`: versión publicable.
4. `npm run prueba -- <nombres>`: el juego real en un móvil emulado. Abre el servidor si no está en marcha, usa dos navegadores como máximo y deja las capturas en `capturas/<prueba>/`.
5. Cada prueba falla sola si no se cumple lo esperado. Abre también las capturas: lo que se ve mal no lo detecta ninguna.

| Si has tocado… | Pasa |
|---|---|
| Vehículos o conducción | `conduccion cabina dosruedas manillar caida` |
| Tráfico, policía o aparcamientos | `rutinas persecuciones policia despiste mossos trafico aparcabicis` |
| Fachadas, mapa o vallas | `limites edificios aparcabicis mobiliario` |
| Vecinos, cruces o patrullas | `vecinos patrulla rutinas persecuciones` |
| Menús, tiendas o guardado | `compras conduccion caida portada` |
| Cualquier cosa que se dibuje | además, `rendimiento` |

Variables: `URL` (otra dirección, por ejemplo la pública con `?debug&calidad=0`), `IDS` en `dosruedas`, y `LUGAR` y `RADIO` en `edificios`. `edificios` necesita el servidor de desarrollo.

**Añadir una prueba:** crea `tools/pruebas/<nombre>.mjs` con una función por defecto `(pagina, captura)`, empieza con `await start(pagina)` y descríbela en `pruebas.json`. Usa `const { ok, fin } = comprueba()` de `lib.mjs`: `ok(nombre, condición, dato)` por cada cosa que deba cumplirse y `fin()` al final, para que falle sola. Que termine en menos de un minuto.

**Modelos sueltos:** `/tools/coches.html?v=f` enseña los coches; `?ids=vespa,mtb&v=r` elige modelos y vista (`f` delante, `r` detrás, `l` izquierda, `d` derecha, `i` interior de los coches).
