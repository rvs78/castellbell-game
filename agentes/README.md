# Trabajar en el juego con varios agentes

Esta carpeta contiene lo que necesita una persona o una IA para continuar el proyecto sin haber estado en las conversaciones anteriores.

| Archivo | Para qué |
|---|---|
| [`ESTADO.md`](ESTADO.md) | **Empieza aquí**: qué funciona, reparto entre agentes, memoria de lo que ha dicho el autor y registro de entregas |
| [`tareas.json`](tareas.json) | **Única lista de pendientes**, con criterios de aceptación, archivos, pruebas y dependencias. Formato en [`tareas.schema.json`](tareas.schema.json) |
| [`coordinacion.md`](coordinacion.md) | Reservar una tarea, evitar choques, entregar y revisar |
| [`arquitectura.md`](arquitectura.md) | Cómo está hecho el juego y convenciones que no se deducen a simple vista |
| [`decisiones.md`](decisiones.md) | Lo que ya se decidió y por qué |
| [`REVISION.md`](REVISION.md) | **Para revisar**: cada punto del autor con su archivo, su prueba y lo que queda provisional |
| [`PLAN-JUEGO.md`](PLAN-JUEGO.md) | Plan aprobado: los 29 puntos del autor en ocho entregas, `JUE-01` a `JUE-08` |
| [`recomendaciones.md`](recomendaciones.md) | Por dónde seguir, trampas conocidas y medidas de rendimiento |
| [`flujos/`](flujos) | Guías paso a paso |

La [memoria EXP-01](EXP-01.md) recoge las fuentes visuales y el contrato de la Ruta del Borràs, ya integrada. Es histórica: para el estado actual manda `ESTADO.md`.

## Guías

| Guía | Cuándo |
|---|---|
| [`probar.md`](flujos/probar.md) | Siempre, antes de entregar |
| [`publicar.md`](flujos/publicar.md) | Al incorporar cambios y si falla la publicación |
| [`fachada.md`](flujos/fachada.md) | Modelar un edificio a partir de fotografías |
| [`actualizar-mapa.md`](flujos/actualizar-mapa.md) | Selección local de fotogramas, inventario del mapa y doce comprobaciones de imagen |
| [`grabar.md`](flujos/grabar.md) | El autor: grabar calles como referencia |
| [`vehiculo.md`](flujos/vehiculo.md) | Añadir o corregir un coche, moto o bici |
| [`escena-vecinal.md`](flujos/escena-vecinal.md) | Dar una rutina nueva a los vecinos |
| [`lugar.md`](flujos/lugar.md) | Añadir un local, una carta, un diálogo o una misión |
| [`mision.md`](flujos/mision.md) | Añadir un encargo con diálogo |
| [`chat.md`](flujos/chat.md) | Probar, publicar y moderar el chat |
| [`minijuego.md`](flujos/minijuego.md) | Añadir una recreativa o un minijuego en el mundo |
| [`arma.md`](flujos/arma.md) | Añadir un arma u otro objeto que se use con el botón «Usar» |
| [`zona-natural.md`](flujos/zona-natural.md) | Tocar la zona de prueba del azud o llevar sus efectos a otro lugar |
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

> Trabajas en el repositorio castellbell-game. Lee `AGENTS.md`, `agentes/README.md` y `agentes/ESTADO.md`. Ejecuta `npm run tareas`, reserva la tarea **[ID]** como explica `agentes/coordinacion.md` y complétala según sus criterios de aceptación. No toques archivos ajenos a la tarea. Pasa las pruebas que indica, revisa las capturas y abre una solicitud de cambios explicando qué has comprobado y qué no. Añade una línea al registro de `agentes/ESTADO.md`. Si falta algo del autor, pregúntalo en vez de suponerlo.

Si el modelo no tiene acceso a Git ni a una terminal, pásale además `arquitectura.md`, la guía correspondiente y los archivos de la tarea, y pídele que devuelva un parche (`git diff`). Quien lo aplique debe pasar las pruebas.

La visión general está en [`specs/`](../specs): principios (`constitution.md`), especificación (`spec.md`) y plan por fases (`workflow.md`).
