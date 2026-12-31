# Publicar

`.github/workflows/deploy.yml` se ejecuta con cada subida a `main`: instala, prueba, compila y publica en GitHub Pages en menos de un minuto. `.github/workflows/revisar.yml` hace las mismas comprobaciones en cada solicitud de cambios, sin publicar, y valida `agentes/tareas.json`.

1. Incorpora la solicitud de cambios cuando `revisar` esté en verde.
2. Comprueba la publicación: `gh run list -L1`.
3. Prueba la versión pública:
   ```bash
   URL='https://castellbell.vercel.app/?debug&calidad=0' npm run prueba -- portada conduccion
   ```

**Dos direcciones.** Vercel (proyecto `castellbell`, enlazado al repositorio) publica `main` en https://castellbell.vercel.app/, la oficial; `vercel.json` impide que publique otras ramas. GitHub Pages mantiene la anterior, cuya portada avisa de la mudanza. La dirección oficial está en `src/ui/sitio.ts`: si cambia, añade la vieja a `ANTIGUAS`, vuelve a dibujar el código QR con `npm run qr` y añade el origen nuevo a `servidor/chat/wrangler.jsonc`. Las partidas se guardan por dirección; `npm run prueba -- mudanza` comprueba el traslado.

**Si falla la publicación:** `gh run view <número> --log-failed`. Lo publicado antes sigue en línea.

**Si lo publicado está roto:** `git revert <commit>` en una rama y nueva solicitud de cambios. No reescribas la historia de `main`.

Las rutas son relativas (`base: './'`): no uses direcciones que empiecen por `/` en el código del juego.
