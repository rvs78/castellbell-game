/** Dirección oficial del juego y mudanza desde las anteriores. La partida viaja en el enlace, detrás de la almohadilla: esa parte no llega a ningún servidor. */
import type { Idioma } from '../places/traduccion'

/** La que lleva el código QR. */
export const SITIO = 'https://castellbell.vercel.app/',
  NOMBRE = new URL(SITIO).host
const ANTIGUAS = ['rvs78.github.io'],
  /** En desarrollo, `?antigua` imita la dirección de antes y la nueva es `localhost`, que guarda aparte de `127.0.0.1`. */
  PRUEBA = import.meta.env.DEV
export const antigua = () => ANTIGUAS.includes(location.hostname) || (PRUEBA && new URLSearchParams(location.search).has('antigua'))
function destino() {
  if (!PRUEBA) return SITIO
  const q = new URLSearchParams(location.search)
  q.delete('antigua')
  return `http://localhost:${location.port}/${q.size ? `?${q}` : ''}`
}
/** Enlace a la dirección nueva con la partida, si la hay, y el idioma de los diálogos. */
export const enlace = (codigo: string | null, l: Idioma, base = destino()) =>
  `${base}#${new URLSearchParams({ ...(codigo ? { p: codigo } : {}), l })}`
/** Lo que trae un enlace de mudanza; null si la dirección no lo es. */
export function llegada(hash: string): { codigo: string | null; l: Idioma | null } | null {
  const q = new URLSearchParams(hash.replace(/^#/, '')),
    l = q.get('l'),
    codigo = q.get('p')
  return codigo || l ? { codigo, l: l === 'es' || l === 'ca' ? l : null } : null
}
