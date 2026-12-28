# Añadir o cambiar un arma

1. Datos en `src/places/datos/armas.json`: alcance en metros, cadencia en segundos, daño por impacto y número de impactos. Una persona cae con 30 puntos y necesita ambulancia con 60 (`armas.ts`).
2. Modelo en `modeloArma()` (`src/systems/arsenal.ts`): cañón hacia +z y empuñadura en el origen. Diseño genérico, sin marca.
3. Dibujo de la mochila en `src/ui/dibujos.ts`, con el mismo identificador.
4. Escondite en `src/places/datos/botin.json`. Se edita a mano o se recalcula con `node tools/play.mjs capturas/botin tools/botin.mjs`.
5. Prueba: `npm run prueba -- armas caza`.

Límites: sin sangre ni muertes, los niños no reciben daño (`lastima` y `tumba` lo impiden) y ningún negocio real vende armas.

Otro objeto que se use con el botón «Usar» (por ejemplo, un aerosol): guarda su identificador en `state.d.mano` y responde en `usa()` de tu módulo.
