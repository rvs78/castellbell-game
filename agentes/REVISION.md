# Revisión de los 29 puntos del autor

Para revisar sin haber estado en la conversación. El plan está en [`PLAN-JUEGO.md`](PLAN-JUEGO.md) y las razones, en [`decisiones.md`](decisiones.md).

**Cómo revisar:** `npm install && npm run check && npm test && npm run build`, y después `npm run prueba -- <prueba>` por filas. Cada prueba dice en consola qué comprueba; mira también sus capturas en `capturas/`. No te fíes de esta tabla: ejecútalas.

| N.º | Petición | Dónde | Prueba | Estado y límites |
|---|---|---|---|---|
| 1 | Física de golpes y atropellos | `vehicles/choque.ts`, `systems/golpes.ts` | `atropello` | Hecho. La ambulancia puede retrasarse por el tráfico y hacer fallar la prueba; repítela sola |
| 2 | Dinero oculto | `systems/botin.ts`, `datos/botin.json` | `armas` | Hecho |
| 3 | Ropa con diseños y texturas | `player/wardrobe.ts` | `escala` | Hecho. La pantalla del creador con tejidos no se ha revisado en captura |
| 4 | Correr, coger y usar armas | `systems/arsenal.ts`, `player/input.ts` | `armas` | Hecho |
| 5 | Reglas de las estrellas | `systems/ley.ts` | `atropello`, `policia` | Hecho. Ventana de cinco minutos de juego |
| 6 | 100 € al empezar | `systems/state.ts` | `npm test` | Hecho |
| 7 | Hambre | `systems/vital.ts`, `necesidades.ts` | `hambre` | Hecho |
| 8 | Tercera cerveza | `systems/copas.ts`, `bares.ts` | `bares` | Hecho. Con opción de efecto reducido |
| 9 | Tragaperras | `src/juegos/` | `bares` | Hecho. Dinero ficticio y ventaja de la casa |
| 10 | Dos recreativas en el Jackpot | `juegos/naves.ts`, `juegos/saltos.ts` | `bares` | Hecho |
| 11 | Ropa de marca | `systems/escala.ts`, `datos/ropa.json` | `escala` | Hecho. Nombre escrito, sin logotipos |
| 12 | TZR y casa equipada | `systems/escala.ts`, `places/casa.ts` | `escala`, `helicoptero` | Hecho. Casa ficticia |
| 13 | Alcaldía y helicóptero | `systems/escala.ts`, `juegos/helicoptero.ts` | `escala`, `helicoptero` | Hecho. Helicóptero en vertical, sin captura revisada |
| 14 | Pesca | `juegos/pesca.ts` | `pesca` | Hecho. El tope de 50 es por partida |
| 15 | Armas por el mapa y calibres | `systems/armas.ts`, `datos/armas.json` | `armas` | Hecho |
| 16 | Chat | `servidor/chat`, `ui/chat.ts` | `chat` | **Hecho en local; sin publicar.** Falta la cuenta de Cloudflare del autor |
| 17 | Comida visible que sacia | `ui/dibujos.ts`, `datos/comida.json` | `compras`, `hambre` | Hecho |
| 18 | Autobús | `systems/autobus.ts` | `autobus` | Hecho. **Recorrido inventado** |
| 19 | Caza de jabalíes | `systems/caza.ts` | `caza` | Hecho |
| 20 | Pintadas | `systems/pintadas.ts` | `pintadas` | Hecho. En tapias añadidas, no en fincas reales |
| 21 | Historia de la Bauma | `places/content.ts` | sin prueba | Hecho, con fuente. La ficha ampliada no se ha revisado en captura |
| 22 | Estanco, tabaco y centro médico | `systems/necesidades.ts` | `hambre` | Hecho. Está en Riera, situado por el autor. **Interior aproximado** |
| 23 | Bañistas | `places/banistas.ts` | `piscina` | Hecho |
| 24 | Fútbol, grada y apuesta | `places/futbol.ts`, `systems/futbol.ts`, `juegos/partido.ts` | `futbol` | Hecho. **Lado de las gradas, provisional** |
| 25 | Armadura y final secreto | `systems/armadura.ts`, `player/coraza.ts` | `armadura` | Hecho. El autor confirmó la posición del garaje (`GARAJE`) |
| 26 | Encargos con diálogo | `systems/encargos.ts`, `datos/encargos.json` | `misiones` | Hecho: 14. La prueba recorre dos; el resto se valida con `npm test` |
| 27 | Castellano o catalán | `datos/encargos.json`, `places/content.ts` | `npm test` | Hecho. El catalán convendría que lo leyera una persona nativa |
| 28 | Avisos y final a las diez | `systems/encargos.ts`, `ui/final.ts` | `misiones` | Hecho. Se puede seguir jugando |
| 29 | Pádel | `places/padel.ts`, `juegos/` | `padel` | Hecho. Situado con la ortofoto (`MAP-06`) |

## Correcciones posteriores

| Petición | Dónde | Prueba | Estado y límites |
|---|---|---|---|
| Horarios comerciales | `systems/horario.ts`, `datos/horarios.json` | `horarios` | Hecho |
| Cesto, caja y robo en el bonÀrea | `systems/actions.ts` | `horarios`, `compras` | Hecho |
| Sirena congelada y música en los locales | `game.ts`, `audio/audio.ts` | `horarios` | Hecho. Música generada; no se ha escuchado, solo se comprueba que suena |
| Apuntar, tensar y lanzar | `systems/arsenal.ts`, `punteria.ts`, `balistica.ts` | `punteria`, `armas` | Hecho. El tacto en un móvil real lo confirma el autor |
| Vista de tirador y munición | `systems/arsenal.ts`, `botin.ts`, `game.ts` (`camera`, `carrera`) | `tirador`, `municion` | Hecho. Ritmo del giro y del aumento en un móvil real, pendiente del autor |
| Título y autor de la radio en bucle | `ui/ui.ts` (`rotulo`), `vehicles/cuadro.ts` | `rotulo` | Hecho |
| Despistar a la policía, Mossos y ejército | `systems/busqueda.ts`, `systems/despiste.ts`, `world/refuerzos.ts`, `vehicles/militares.ts`, `chase` en `world/life.ts` | `despiste`, `mossos`, `persecuciones` | Hecho. Escondido, una estrella cada 25 s (tras un plazo inicial de otros 25); a la vista, una cada 150 s. Los soldados son personajes del reparto con uniforme teñido: no había modelos militares libres disponibles |
| Petanca en pantalla propia | `juegos/escenario.ts`, `juegos/petanca.ts`, `juegos/petancaReglas.ts` | `petanca` | Hecho. A siete puntos, tres niveles de rival y práctica |
| Pesca en pantalla propia | `juegos/pesca.ts`, `systems/pescar.ts` | `pesca` | Hecho. Cebo, lance con fuerza, zonas, pelea con la caña y récords |
| Pádel por parejas en pantalla propia | `juegos/padel.ts`, `juegos/padelPartido.ts`, `juegos/padelReglas.ts` | `padel` | Hecho. Saque cruzado con dos intentos, volea, remate, globo, dejada, cristal y tres niveles. Vitest simula partidos completos |
| Tragaperras en pantalla propia | `juegos/tragaperras.ts`, `juegos/tragaReglas.ts` | `tragaperras` | Hecho. Retención, avances y tabla de premios. Vitest comprueba que devuelve menos del 95 % incluso jugando de forma perfecta |
| Baile en pantalla propia | `juegos/baile.ts`, `juegos/baileReglas.ts` | `baile` | Hecho. Cuatro direcciones sobre el reloj de la música, tres niveles |
| Instrucciones, pausa y música en todos los juegos | `juegos/marco.ts` (`ayuda`), `juegos/recreativa.ts`, `juegos/helicoptero.ts` | `bares`, `helicoptero`, `baile` | Hecho. El botón «?» pausa y repite las instrucciones |

## Lo que solo puede cerrar el autor
- Fotografías de las gradas, el estanco y el centro médico.
- Cuenta gratuita de Cloudflare para el chat y revisión de su aviso de privacidad.
- Fluidez y tacto en un móvil real: todo se ha probado en un navegador de escritorio que simula el móvil.

## En qué fijarse
1. **Límites de `AGENTS.md`:** ningún vecino muere (el jugador sí, sin energía), a los niños no se les hiere, ningún negocio vende armas, no hay logotipos ni datos personales.
2. **Rendimiento:** la calidad media cumple 220 llamadas y 500.000 triángulos en La Cova, l'Avinguda y la plaça de Barcelona con atasco. En la plaza el margen de llamadas es corto (186-217 según el tráfico). La prueba `rendimiento` falla si algo empeora.
3. **Partidas antiguas:** los campos nuevos de `Save` son opcionales; comprueba que una partida guardada sigue abriendo.
4. **Formato:** todo el código sigue Prettier (`npm run formato`). Para que `git blame` se salte ese cambio: `git config blame.ignoreRevsFile .git-blame-ignore-revs`.
