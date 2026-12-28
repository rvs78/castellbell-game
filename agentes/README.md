# Trabajar en el juego con varios agentes

Esta carpeta contiene lo que necesita una persona o una IA para continuar el proyecto sin haber estado en las conversaciones anteriores.

| Archivo | Para qué |
|---|---|
| [`tareas.json`](tareas.json) | **Única lista de pendientes**, con criterios de aceptación, archivos, pruebas y dependencias. Formato en [`tareas.schema.json`](tareas.schema.json) |
| [`coordinacion.md`](coordinacion.md) | Reservar una tarea, evitar choques, entregar y revisar |
| [`arquitectura.md`](arquitectura.md) | Cómo está hecho el juego y convenciones que no se deducen a simple vista |
| [`decisiones.md`](decisiones.md) | Lo que ya se decidió y por qué |
| [`recomendaciones.md`](recomendaciones.md) | Por dónde seguir, trampas conocidas y medidas de rendimiento |
| [`flujos/`](flujos) | Guías paso a paso |

## Relevo tras la publicación de EXP-01

El 28/12/2026 se integró la [PR #1](https://github.com/rvs78/castellbell-game/pull/1) en `main` y se publicó [el juego](https://rvs78.github.io/castellbell-game/). La [memoria EXP-01](EXP-01.md) distingue las pruebas locales de las públicas. Parte de `origin/main` actualizado. Si este relevo sigue en revisión, consulta también el tablero de `tarea/DOC-01` y evita duplicar sus cambios.

**Siguiente paso recomendado** si sigue libre, reservar `CON-01` y ejecutar `npm run prueba -- conduccion` antes de editar. Compara la línea «D+freno largo» con el criterio del tablero. Una consola limpia no valida la velocidad.

- Para rendimiento, consulta `REN-01`. Comparte `src/vehicles` con `CON-01`. Acuerda el orden antes de tocar esos archivos.
- Para recorrido y guardado, consulta `EXP-02`. El reto es opcional. El objetivo final sigue reservado al autor en `OBJ-01`.
- Si falla la consulta de ramas, sigue [coordinacion.md](coordinacion.md) antes de reservar. Las prioridades generales de [recomendaciones.md](recomendaciones.md) se aplican cuando se pueda garantizar la exclusividad.

## Guías

| Guía | Cuándo |
|---|---|
| [`probar.md`](flujos/probar.md) | Siempre, antes de entregar |
| [`publicar.md`](flujos/publicar.md) | Al incorporar cambios y si falla la publicación |
| [`fachada.md`](flujos/fachada.md) | Modelar un edificio a partir de fotografías |
| [`vehiculo.md`](flujos/vehiculo.md) | Añadir o corregir un coche, moto o bici |
| [`escena-vecinal.md`](flujos/escena-vecinal.md) | Dar una rutina nueva a los vecinos |
| [`lugar.md`](flujos/lugar.md) | Añadir un local, una carta, un diálogo o una misión |
| [`radio.md`](flujos/radio.md) | Añadir canciones |
| [`rendimiento.md`](flujos/rendimiento.md) | Medir y recortar el coste de dibujo |
| [`mapa.md`](flujos/mapa.md) | Regenerar relieve, calles y edificios |

## Empezar en cinco minutos

```bash
npm install
npm run dev                      # http://localhost:5173/?debug
npm run tareas                   # libres, en curso y en espera
npm run prueba                   # lista de pruebas en el juego real
npm run prueba -- conduccion     # ejecuta una; capturas en capturas/
```

Las pruebas de juego necesitan Playwright, que no figura entre las dependencias para no cargar la publicación: `npm i -g playwright && npx playwright install chromium`.

## Texto para encargar trabajo a otro modelo

> Trabajas en el repositorio castellbell-game. Lee `AGENTS.md` y `agentes/README.md`. Ejecuta `npm run tareas`, reserva la tarea **[ID]** como explica `agentes/coordinacion.md` y complétala según sus criterios de aceptación. No toques archivos ajenos a la tarea. Pasa las pruebas que indica, revisa las capturas y abre una solicitud de cambios explicando qué has comprobado y qué no. Si falta algo del autor, pregúntalo en vez de suponerlo.

Si el modelo no tiene acceso a Git ni a una terminal, pásale además `arquitectura.md`, la guía correspondiente y los archivos de la tarea, y pídele que devuelva un parche (`git diff`). Quien lo aplique debe pasar las pruebas.

La visión general está en [`specs/`](../specs): principios (`constitution.md`), especificación (`spec.md`) y plan por fases (`workflow.md`).
