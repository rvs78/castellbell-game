/**
 * Sucesos que el juego puede contar, con sus valores. Es una lista cerrada: lo que no esté aquí, el servidor lo descarta.
 * No cabe texto libre. Lo único que se sale de la lista es el nombre del jugador, que va aparte y con aviso (`nombre`). La usan el juego (src/ui/estadisticas.ts) y el servidor (api/).
 * Va en JavaScript, como todo `api/`: Vercel publica estas funciones tal cual, sin compilarlas.
 */
export const SUCESOS = /** @type {const} */ ({
  /** Una por página abierta. */ visita: [''],
  /** Tipo de aparato. */ dis: ['movil', 'tableta', 'pc'],
  nav: ['chrome', 'safari', 'firefox', 'edge', 'samsung', 'otro'],
  /** Idioma de los diálogos. */ idi: ['es', 'ca'],
  /** Dirección desde la que se juega. */ sitio: ['nueva', 'antigua', 'otra'],
  /** De dónde llega: solo la familia, nunca la dirección. */ ref: ['directo', 'buscador', 'red', 'mensajeria', 'otra'],
  /** Abierto desde el icono instalado. */ app: ['si', 'no'],
  /** Familia de la tarjeta gráfica. */ gpu: ['intel', 'nvidia', 'amd', 'apple', 'adreno', 'mali', 'powervr', 'procesador', 'otra'],
  /** Calidad gráfica al empezar. */ cal: ['0', '1', '2'],
  /** Imágenes por segundo a los veinte segundos. */ fps: ['0-14', '15-29', '30-49', '50+'],
  partida: ['nueva', 'continuar'],
  mision: ['arrivada', 'volant', 'poble'],
  /** Ordinal del encargo completado: cuántos llegan al primero, al segundo… */
  encargo: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'],
  final: ['normal', 'secreto'],
  juego: ['baile', 'bingo', 'pesca', 'petanca', 'padel', 'tragaperras'],
  fallo: ['sin3d', 'sombreador', 'contexto', 'error'],
  /** La calidad ha bajado sola. */ baja: ['portada', 'partida'],
})

/** @typedef {keyof typeof SUCESOS} Suceso */
/** @typedef {[Suceso, string]} Par */
/** @typedef {'movil' | 'tableta' | 'pc'} Aparato */
/**
 * Lo que viaja en cada envío.
 * @typedef {object} Envio
 * @property {string} s Señal de la pestaña: al azar, vive solo en memoria y sirve para contar quién está ahora.
 * @property {Aparato} d Aparato, para la lista de lo último que ha pasado.
 * @property {number} t Segundos con el juego a la vista desde el envío anterior.
 * @property {Par[]} e
 * @property {string} [n] Nombre que ha escrito el jugador, si sabe que se envía y no se ha negado.
 */

export const SENAL = /^[0-9a-f]{16}$/
export const MAXIMO = 40

/** Largo máximo del nombre: el mismo que deja escribir el creador de personaje. */
export const LARGO = 14

/**
 * Deja un nombre en letras, cifras y poco más. Si parece un correo, un enlace o un teléfono, no queda nada.
 * @param {unknown} x
 * @returns {string}
 */
export function nombre(x) {
  if (typeof x !== 'string' || x.length > 60) return ''
  const t = x.normalize('NFC')
  if (/[@<>/\\:]|\S\.\S/.test(t) || t.replace(/\D/g, '').length > 6) return ''
  return [
    ...t
      .replace(/[^\p{L}\p{M}\p{N} _'’·-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim(),
  ]
    .slice(0, LARGO)
    .join('')
    .trim()
}

/**
 * @param {unknown} t
 * @param {unknown} v
 * @returns {boolean}
 */
export const valido = (t, v) =>
  typeof t === 'string' &&
  typeof v === 'string' &&
  Object.hasOwn(SUCESOS, t) &&
  /** @type {readonly string[]} */ (SUCESOS[/** @type {Suceso} */ (t)]).includes(v)

/**
 * Deja el envío en lo que se puede contar, o nada si no tiene la forma esperada.
 * @param {unknown} x
 * @returns {Envio | null}
 */
export function limpia(x) {
  if (!x || typeof x !== 'object') return null
  const { s, d, t, e, n } = /** @type {Record<string, unknown>} */ (x)
  if (typeof s !== 'string' || !SENAL.test(s) || !valido('dis', d) || !Array.isArray(e)) return null
  const pares = /** @type {Par[]} */ (e.slice(0, MAXIMO).filter(p => Array.isArray(p) && p.length === 2 && valido(p[0], p[1])))
  const quien = nombre(n)
  return {
    s,
    d: /** @type {Aparato} */ (d),
    t: typeof t === 'number' && t > 0 ? Math.min(60, Math.round(t)) : 0,
    e: pares,
    ...(quien ? { n: quien } : {}),
  }
}

/**
 * Campo del total del día.
 * @param {Par} p
 */
export const campo = ([t, v]) => (v ? `${t}:${v}` : t)
