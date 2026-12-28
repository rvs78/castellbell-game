# Servidor del chat

Worker de Cloudflare con una sala. Especificación en [`specs/chat`](../../specs/chat/spec.md); cómo publicarlo, en [`agentes/flujos/chat.md`](../../agentes/flujos/chat.md).

```bash
npm install
npm run dev        # http://localhost:8787, sin cuenta
npm run check
npm run publicar   # necesita la cuenta de Cloudflare
```
