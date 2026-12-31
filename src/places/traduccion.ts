/** Idioma en que el jugador lee los diálogos. Las voces no cambian: cada frase se dice como está escrita y aquí solo se busca su traducción. */
import { almacen } from '../systems/partida'
import T from './datos/traducciones.json'

export type Idioma = 'es' | 'ca'
const CLAVE = 'castellbell.idioma',
  /** Frase original → lengua en que se dice y traducción. */ HAY = new Map<string, [Idioma, string]>(),
  /** Las que llevan una cifra {n} o un producto {i}. */ MOLDES: [RegExp, Idioma, string][] = [],
  PRODUCTO = T.productos as Record<string, string>
for (const l of ['es', 'ca'] as const)
  for (const [t, v] of Object.entries(T[l]))
    if (t.includes('{')) MOLDES.push([new RegExp(`^${t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{[ni]\}/, '(.+?)')}$`), l, v])
    else HAY.set(t, [l, v])

let elegido: Idioma | null = null
/** El que se eligió en este dispositivo o, la primera vez, el del navegador. */
export const idioma = (): Idioma => {
  if (!elegido) {
    const v = almacen()?.getItem(CLAVE)
    elegido = v === 'es' || v === 'ca' ? v : /^ca\b/i.test(globalThis.navigator?.language ?? '') ? 'ca' : 'es'
  }
  return elegido
}
export function eligeIdioma(i: Idioma) {
  elegido = i
  try {
    almacen()?.setItem(CLAVE, i)
  } catch {
    /* sin almacenamiento */
  }
}
export const LENGUA: Record<Idioma, string> = { es: 'Castellano', ca: 'Català' }

/** Lengua en que se dice una frase y su traducción; null si no es un diálogo conocido. */
export function busca(t: string): [Idioma, string] | null {
  const h = HAY.get(t)
  if (h) return h
  for (const [r, l, v] of MOLDES) {
    const m = r.exec(t)
    if (m) return [l, v.replace(/\{[ni]\}/, () => PRODUCTO[m[1]] ?? m[1])]
  }
  return null
}
const letras = (t: string) => t.toLowerCase().replace(/[^\p{L}\d]/gu, '')
/** Traducción que hay que enseñar. Null si ya se dice en el idioma elegido o si se escribe igual («¡Bingo!»). */
export function traduce(t: string): string | null {
  const h = busca(t)
  return h && h[0] !== idioma() && letras(h[1]) !== letras(t) ? h[1] : null
}
/** Escribe lo que alguien dice y, debajo, su traducción si hace falta. */
export function escribe(e: HTMLElement, t: string, tr = traduce(t)) {
  const a = document.createElement('span'),
    l = busca(t)?.[0]
  a.textContent = t
  if (l) a.lang = l
  e.replaceChildren(a)
  if (!tr) return
  const b = document.createElement('span')
  b.className = 'tra'
  b.lang = idioma()
  b.textContent = tr
  e.append(b)
}
