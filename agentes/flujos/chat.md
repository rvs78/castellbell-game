# Chat: probar, publicar y moderar

## Probar en local, sin cuenta

```bash
cd servidor/chat && npm install && npm run dev
# en otra terminal, desde la raíz
npm run prueba -- chat
```
A mano: `http://localhost:5173/?chat=ws://localhost:8787/sala` en dos ventanas.

## Publicar (solo con la cuenta del autor)

1. Cuenta gratuita en Cloudflare, plan Workers Free. No contrates nada.
2. `cd servidor/chat && npx wrangler login && npm run publicar`. Devuelve una dirección `https://castellbell-chat.….workers.dev`.
3. `npx wrangler secret put CLAVE` y escribe una clave larga. **Nunca la guardes en el repositorio.**
4. En `src/ui/chat-url.ts`, pon `PUBLICADO = 'wss://castellbell-chat.….workers.dev/sala'` y publica el juego.
5. Comprueba con dos móviles en redes distintas.

Para apagarlo, vacía `PUBLICADO`. El juego no depende de nada más.

## Leer las denuncias

`curl -H "Authorization: Bearer $CLAVE" https://….workers.dev/denuncias`. Se borran a los siete días.

## Cambiar reglas

Edita `servidor/chat/src/reglas.ts` o `palabras.ts` y añade a `tests/chat.test.ts` un caso que se deba parar **y otro normal que deba pasar**: «Muy bien. Es que…» o «el tren va amb retard» ya fueron falsos positivos. Publica de nuevo el servidor; el juego solo avisa.

No añadas mensajes privados, imágenes ni historial: es una decisión de protección de menores.
