# Plan técnico

- **Vite, TypeScript y Three.js**, publicados como web estática.
- **Mapa precalculado** (`tools/bake-map/bake.py`): OpenStreetMap, Catastro y relieve de AWS se combinan una vez y se guardan en `public/map/` (menos de 1 MB). El juego no consulta ningún servidor de mapas.
- **Cambio respecto al plan inicial:** no se usa `three-map-terrain`. La generación propia permite aplanar calles, excavar el río y compartir la misma geometría entre dibujo y colisiones.
- **Física propia:** altura del terreno, puentes como superficies aparte y colisión con las huellas de los edificios.
- **Coordenadas:** metros; x = este, z = sur, y = altitud; origen 41.6290, 1.8620.
- **Sonido** sintetizado con Web Audio; las canciones solo se descargan al sonar.
- **Interiores** en escenas independientes; tráfico y peatones solo cerca del jugador.
- **Calidad** automática en tres niveles según los fotogramas por segundo.
