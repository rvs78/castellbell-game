# Publicar

`.github/workflows/deploy.yml` se ejecuta con cada subida a `main`: instala, prueba, compila y publica en GitHub Pages en menos de un minuto. `.github/workflows/revisar.yml` hace las mismas comprobaciones en cada solicitud de cambios, sin publicar, y valida `agentes/tareas.json`.

1. Incorpora la solicitud de cambios cuando `revisar` esté en verde.
2. Comprueba la publicación: `gh run list -L1`.
3. Prueba la versión pública:
   ```bash
   URL='https://castellbell.vercel.app/?debug&calidad=0' npm run prueba -- portada conduccion
   ```

**Dos direcciones.** Vercel (proyecto `castellbell`, enlazado al repositorio) publica `main` en https://castellbell.vercel.app/, la oficial; `vercel.json` impide que publique otras ramas. GitHub Pages mantiene la anterior, cuya portada avisa de la mudanza. La dirección oficial está en `src/ui/sitio.ts`: si cambia, añade la vieja a `ANTIGUAS`, vuelve a dibujar el código QR con `npm run qr` y añade el origen nuevo a `servidor/chat/wrangler.jsonc`. Las partidas se guardan por dirección; `npm run prueba -- mudanza` comprueba el traslado.

**Novedades.** Si la entrega cambia algo que el jugador nota, añade su frase en `src/ui/novedades.ts`: en la versión de hoy si ya existe, o en una nueva arriba (sube también `version` en `package.json` y `package-lock.json`). Reglas, que vigila `tests/novedades.test.ts`:

- Una frase corta, sin punto final, que diga qué puede hacer o ver ahora el jugador.
- Nada interno: ni códigos de tarea, ni herramientas, servicios, costes, fuentes o pruebas.
- Ningún dato personal ni detalle de seguridad, y sin destripar el final.

**Buzón.** La clave del formulario está en `PUBLICADA`, en `src/ui/buzon.ts`. La crea el autor con su correo en web3forms.com y es pública. Si llega correo basura, el autor genera otra y se cambia aquí. El plan gratuito admite 250 mensajes al mes.

**Estadísticas y panel.** El juego envía sucesos a `/api/e` (`src/ui/estadisticas.ts`) y el autor los ve en https://castellbell.vercel.app/admin. Está activo. Depende de dos cosas en Vercel: una base «Upstash for Redis» conectada al proyecto (Storage; plan gratuito, región europea; solo la puede crear el autor en vercel.com), que pone sola `KV_REST_API_URL` y `KV_REST_API_TOKEN`, y las variables `PANEL_USUARIO` y `PANEL_CLAVE` (Settings, Environment Variables; también con el conector de Vercel, que puede volver a desplegar). Tras cambiarlas hay que volver a desplegar. Sin ellas, el panel responde que falta configurarlo y el juego no cuenta nada. Para contar algo nuevo, añádelo a la lista cerrada de `api/_lib/listas.js` (y a `listas.d.ts`), llama a `cuenta()` y ponle nombre en `api/_lib/pagina.js`; nunca texto libre. El nombre del jugador va aparte (`n`, tabla `est:j:<día>`, caduca a los 30 días) y solo con aviso: reglas en `AGENTS.md`. `npm run panel` enseña el panel en local con datos inventados. Si se agota el cupo gratuito, se deja de contar y el juego sigue igual.

**Si falla la publicación:** `gh run view <número> --log-failed`. Lo publicado antes sigue en línea.

**Si lo publicado está roto:** `git revert <commit>` en una rama y nueva solicitud de cambios. No reescribas la historia de `main`.

Las rutas son relativas (`base: './'`): no uses direcciones que empiecen por `/` en el código del juego.
