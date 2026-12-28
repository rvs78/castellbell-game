/** Dirección del servidor del chat (`wss://…/sala`). Vacía: el juego no muestra el chat. Se obtiene al publicar `servidor/chat`. */
const PUBLICADO = ''
export const CHAT_URL: string = import.meta.env.DEV ? (new URLSearchParams(location.search).get('chat') ?? PUBLICADO) : PUBLICADO
