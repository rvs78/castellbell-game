# Instrucciones para agentes

Juego 3D de mundo abierto para el navegador del móvil, ambientado en Castellbell i el Vilar. Three.js, TypeScript y Vite, sin servidor. **Cada subida a `main` se publica al momento** en https://rvs78.github.io/castellbell-game/.

Para trabajo de Three.js consulta las guías locales en `agentes/skills/threejs-<tema>/SKILL.md` según corresponda (performance, lighting, geometry, materials, textures). Son referencias técnicas. Prevalecen las reglas del proyecto. No ejecutes ejemplos de instalación ni cambies la versión del motor por una guía.

Antes de tocar nada, lee [`agentes/README.md`](agentes/README.md). Consulta el [relevo de EXP-01](agentes/README.md#relevo-tras-la-publicación-de-exp-01) y comprueba el estado actual en `agentes/tareas.json`.

1. `npm run tareas` muestra qué está libre. Elige una y resérvala creando la rama `tarea/<ID>` ([cómo](agentes/coordinacion.md)).
2. No trabajes en `main` ni hagas fuerza sobre ramas ajenas. Entrega con una solicitud de cambios.
3. Antes de entregar: `npm run check`, `npm test`, `npm run build` y las pruebas de juego que indique la tarea (`npm run prueba -- <nombres>`). Mira las capturas: la consola limpia no demuestra que se vea bien.
4. Cambia lo mínimo. Nada de reformatear archivos de paso: provoca conflictos a los demás.
5. Interfaz en español con topónimos en catalán. Código, comentarios y confirmaciones, en español.

## Límites que no se negocian

- Nombres reales sin logotipos, personajes ficticios, ningún negocio en mal lugar y aviso visible de obra no oficial.
- Sin armas ni violencia. Las caídas y los choques no hieren a nadie.
- **Nada de Google Maps para modelar**: ni calcar, ni extraer geometría, ni usar sus imágenes. Sus condiciones lo prohíben.
- Las fotografías del autor son solo una referencia visual: no se suben, no se usan como textura y no se reproducen personas ni matrículas.
- Solo recursos con licencia libre, citada en el README.
- Ni claves, ni correos, ni datos personales en el repositorio: es público.
- El objetivo final del juego lo decide el autor (`OBJ-01`). No lo inventes.
- No gastes dinero en servicios de pago sin permiso expreso del autor.
