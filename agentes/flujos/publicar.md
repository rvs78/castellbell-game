# Publicar

`.github/workflows/deploy.yml` se ejecuta con cada subida a `main`: instala, prueba, compila y publica en GitHub Pages en menos de un minuto. `.github/workflows/revisar.yml` hace las mismas comprobaciones en cada solicitud de cambios, sin publicar, y valida `agentes/tareas.json`.

1. Incorpora la solicitud de cambios cuando `revisar` esté en verde.
2. Comprueba la publicación: `gh run list -L1`.
3. Prueba la versión pública:
   ```bash
   URL='https://rvs78.github.io/castellbell-game/?debug&calidad=0' npm run prueba -- portada conduccion
   ```

**Si falla la publicación:** `gh run view <número> --log-failed`. Lo publicado antes sigue en línea.

**Si lo publicado está roto:** `git revert <commit>` en una rama y nueva solicitud de cambios. No reescribas la historia de `main`.

Las rutas son relativas (`base: './'`): no uses direcciones que empiecen por `/` en el código del juego.
