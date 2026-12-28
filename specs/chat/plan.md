# Chat: plan técnico

- **Servidor:** `servidor/chat`, un Worker de Cloudflare con un único Durable Object (`Sala`) y WebSocket en hibernación: mientras nadie escribe, no consume tiempo. [Documentación](https://developers.cloudflare.com/durable-objects/best-practices/websockets/).
- **Coste:** cero. El plan gratuito da 100.000 peticiones al día y cada veinte mensajes recibidos cuentan como una ([precios](https://developers.cloudflare.com/durable-objects/platform/pricing/)). Si se agota, el chat deja de responder hasta el día siguiente; no se cobra nada.
- **Reglas puras** en `servidor/chat/src/reglas.ts`, compartidas con el juego y probadas en `tests/chat.test.ts`. La lista de insultos (`palabras.ts`) no se envía al juego.
- **Cliente:** `src/ui/chat.ts`, cargado con `import()` al tocar el globo. La dirección está en `src/ui/chat-url.ts`; vacía, no hay globo.
- **Protección:** origen comprobado, 60 conexiones por IP y minuto (una clase entera comparte IP), aforo de 100, expulsión tras seis rechazos seguidos y texto pintado con `textContent`.

## Mensajes (JSON)

| Sentido | Mensaje |
|---|---|
| Juego → servidor | `hola {apodo}` · `di {texto}` · `denuncia {id}` · `ping` |
| Servidor → juego | `dentro {yo, gente}` · `entra` / `sale {id, apodo}` · `di {id, de, apodo, texto}` · `no {motivo}` · `denunciado {ok}` |

## Límites conocidos
- Ningún filtro automático lo para todo: por eso existen silenciar y denunciar.
- Los últimos 60 mensajes viven en memoria. Si la sala se duerme antes de la denuncia, esta no se guarda, aunque la persona queda silenciada.
- Con el origen se frenan otras webs, no a quien programe su propio cliente. El límite por IP y el aforo acotan el daño.
