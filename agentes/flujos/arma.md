# Añadir o cambiar un arma

1. Datos en `src/places/datos/armas.json`: alcance en metros, cadencia en segundos, daño por impacto y número de impactos. Una persona cae con 30 puntos y necesita ambulancia con 60 (`armas.ts`).
2. Modelo en `modeloArma()` (`src/systems/arsenal.ts`): cañón hacia +z y empuñadura en el origen. Diseño genérico, sin marca.
3. Dibujo de la mochila en `src/ui/dibujos.ts`, con el mismo identificador.
4. Escondites en `src/places/datos/botin.json`. Se editan a mano. `tools/objetos.mjs` añade otros **detrás** de los que hay: las partidas guardadas los recuerdan por su orden, así que no los borres ni los cambies de sitio en la lista.
5. Prueba: `npm run prueba -- armas caza`.

El menú «Armas y objetos» (`arsenalMenu` en `necesidades.ts`) enseña cada una y su escondite más cercano sin tocar nada más.

Límites: sin sangre, los vecinos no mueren, los niños no reciben daño (`lastima` y `tumba` lo impiden) y ningún negocio real vende armas.

## Objetos que se lanzan

Peso, velocidad mínima y máxima, daño, rebote y tiempo de carga están en `TIROS` (`src/systems/balistica.ts`), con reglas puras y prueba en `tests/balistica.test.ts`. `punteria.ts` calcula choques, dibuja la trayectoria prevista y mueve lo lanzado. Un arrojadizo nuevo necesita también nombre en `ITEM_NAME` y dibujo. Prueba: `npm run prueba -- punteria`.

`input.use` es el toque corto, con ayuda de puntería. `input.pulsa` y `input.suelta` son el botón mantenido; `input.cancela` anula el tiro.

Otro objeto que se use con el botón «Usar» (por ejemplo, un aerosol): guarda su identificador en `state.d.mano` y responde en `usa()` de tu módulo.

## Explosivos

Un explosivo es un objeto de `TIROS` con `mecha` (segundos) y `f` (fuerza: 0,3 un petardo; 1 un cartucho). `estalla(g, x, y, z, f)` (`src/systems/explosion.ts`) hace todo: fuego, humo, chispas y polvo (`src/world/particulas.ts`), hollín en suelo y fachada, coches abollados o calcinados, mobiliario arrasado, vecinos por el suelo y energía del jugador. Llámala desde cualquier sitio; no repitas efectos.

## Objetos con física

`src/systems/objetos.ts`: clases en `CLASE` (masa, rebote, fuerza al estallar, golpe que lo rompe), modelo en `modelo()` y sitios en `src/places/datos/objetos.json`. Todos comparten una llamada de dibujo. Vuelven a su sitio cada día. Prueba: `npm run prueba -- explosivos`.
