# Probar

1. `npm run check`: tipos.
2. `npm test`: reglas, mapa y física de los vehículos.
3. `npm run build`: versión publicable.
4. `npm run prueba -- <nombres>`: el juego real en un móvil emulado. Abre el servidor si no está en marcha, usa dos navegadores como máximo y deja las capturas en `capturas/<prueba>/`.
5. Abre las capturas y compara la salida con la línea «Esperado».

| Si has tocado… | Pasa |
|---|---|
| Vehículos o conducción | `conduccion cabina dosruedas manillar caida` |
| Tráfico, policía o aparcamientos | `rutinas persecuciones policia despiste mossos trafico aparcabicis` |
| Fachadas, mapa o vallas | `limites edificios aparcabicis` |
| Menús, tiendas o guardado | `compras conduccion caida portada` |
| Cualquier cosa que se dibuje | además, `rendimiento` |

Variables: `URL` (otra dirección, por ejemplo la pública con `?debug&calidad=0`), `IDS` en `dosruedas`, y `LUGAR` y `RADIO` en `edificios`. `edificios` necesita el servidor de desarrollo.

**Añadir una prueba:** crea `tools/pruebas/<nombre>.mjs` con una función por defecto `(pagina, captura)`, empieza con `await start(pagina)` y descríbela en `pruebas.json`. Mejor si lanza un error cuando algo no cuadra. Que termine en menos de un minuto.

**Modelos sueltos:** `/tools/coches.html?v=f` enseña los coches; `?ids=vespa,mtb&v=r` elige modelos y vista (`f` delante, `r` detrás, `l` izquierda, `d` derecha, `i` interior de los coches).
