# Instrucciones para agentes

Juego 3D de mundo abierto para el navegador del móvil, ambientado en Castellbell i el Vilar. Three.js, TypeScript y Vite. Usan servidor solo el chat, opcional (`servidor/chat`), y el recuento de uso con su panel privado (`api/`, funciones de Vercel). **Cada subida a `main` se publica al momento** en https://castellbell.vercel.app/, la dirección oficial, y en https://rvs78.github.io/castellbell-game/, la anterior, que sigue abierta para la mudanza.

Para trabajo de Three.js consulta las guías locales en `agentes/skills/threejs-<tema>/SKILL.md` según corresponda (fundamentals, geometry, materials, textures, lighting, shaders, animation, physics, interaction, loaders, asset-pipeline, postprocessing, audio, performance). Son referencias técnicas. Prevalecen las reglas del proyecto. No ejecutes ejemplos de instalación ni cambies la versión del motor por una guía.

Antes de tocar nada, lee [`agentes/README.md`](agentes/README.md) y [`agentes/ESTADO.md`](agentes/ESTADO.md), la memoria compartida y el reparto actual. **Si vienes a revisar**, empieza por [`agentes/REVISION.md`](agentes/REVISION.md): los 29 puntos del autor con su archivo, su prueba y sus límites.

Lo imprescindible:

1. `npm run tareas` muestra qué está libre. Elige una y resérvala creando la rama `tarea/<ID>` ([cómo](agentes/coordinacion.md)).
2. No trabajes en `main` ni hagas fuerza sobre ramas ajenas. Entrega con una solicitud de cambios.
3. Antes de entregar: `npm run check`, `npm test`, `npm run build` y las pruebas de juego que indique la tarea (`npm run prueba -- <nombres>`). Mira las capturas: la consola limpia no demuestra que se vea bien.
4. Cambia lo mínimo. El código va con Prettier: pasa `npm run formato` antes de entregar y no cambies sus reglas.
5. Interfaz en español con topónimos en catalán. Código, comentarios y confirmaciones, en español.

## Límites que no se negocian

- Nombres reales sin logotipos, personajes ficticios, ningún negocio en mal lugar y aviso visible de obra no oficial.
- Acción sin sangre: ningún vecino muere y a los niños no se les puede herir. Solo muere el jugador, cuando su energía llega a cero (decisión del autor). Ningún negocio real vende armas.
- **Nada de Google Maps para modelar**: ni calcar, ni extraer geometría, ni usar sus imágenes. Sus condiciones lo prohíben.
- Las fotografías del autor son solo una referencia visual: no se suben, no se usan como textura y no se reproducen personas ni matrículas.
- Solo recursos con licencia libre, citada en el README.
- Ni claves, ni correos, ni datos personales en el repositorio: es público.
- El final lo ha decidido el autor: diez encargos completos, y un final secreto con la armadura. No lo cambies.
- El chat puede reunir a menores: sin historial, sin mensajes privados, apagado hasta que cada persona lo activa. No aflojes sus reglas.
- El recuento de uso guarda totales por día con valores de la lista cerrada de `api/_lib/listas.js`. Lo único por persona es el nombre que escribe cada jugador, con sus visitas y su tiempo: **siempre con aviso donde se escribe**, solo si no se ha negado, durante 30 días y sin cruzarlo con el país, el aparato ni nada más. Si cambia lo que se guarda, cambian a la vez los avisos (`AVISO_NOMBRE` en `src/player/creator.ts` y `src/ui/sobre.ts`). Ni cookies, ni identificadores guardados en el aparato, ni direcciones IP, ni otro texto libre. La contraseña del panel vive en Vercel, nunca en el repositorio.
- No gastes dinero en servicios de pago sin permiso expreso del autor.
