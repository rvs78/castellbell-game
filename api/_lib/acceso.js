/** Puerta del panel: usuario y contraseña del navegador, comparados sin dar pistas por el tiempo, y freno a quien prueba muchas. */
import { resumen } from './cuenta.js'
import { variable } from './almacen.js'

const FALLOS = 8,
  ESPERA = 10 * 60_000,
  /** @type {Map<string, { n: number, hasta: number }>} */ fallos = new Map()

/**
 * Compara dos textos en tiempo constante.
 * @param {string} a
 * @param {string} b
 */
function igual(a, b) {
  let d = a.length ^ b.length
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1))
  return d === 0
}

/** @typedef {'dentro' | 'fuera' | 'frenado' | 'sin-configurar'} Paso */

/**
 * `quien` distingue a quien llama sin guardar su dirección: es un resumen que solo vive en memoria.
 * @param {string | null} cabecera
 * @param {string} quien
 * @returns {Promise<Paso>}
 */
export async function paso(cabecera, quien, ahora = Date.now()) {
  const usuario = variable('PANEL_USUARIO'),
    clave = variable('PANEL_CLAVE')
  if (!usuario || !clave) return 'sin-configurar'
  const f = fallos.get(quien)
  if (f && f.n >= FALLOS && f.hasta > ahora) return 'frenado'
  let dado = ''
  try {
    dado =
      cabecera && /^Basic .+$/.test(cabecera)
        ? new TextDecoder().decode(Uint8Array.from(atob(cabecera.slice(6)), c => c.charCodeAt(0)))
        : ''
  } catch {
    dado = ''
  }
  const [a, b] = await Promise.all([resumen(dado), resumen(`${usuario}:${clave}`)])
  if (dado && igual(a, b)) {
    fallos.delete(quien)
    return 'dentro'
  }
  if (cabecera) {
    if (fallos.size > 5000) fallos.clear()
    fallos.set(quien, { n: (f && f.hasta > ahora ? f.n : 0) + 1, hasta: ahora + ESPERA })
  }
  return 'fuera'
}

const COMUN = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
}

/** @param {Record<string, string>} [mas] */
export const cabeceras = (mas = {}) => ({ ...COMUN, ...mas })

const TEXTO = { 'Content-Type': 'text/plain; charset=utf-8' }
export const FALTA =
  'El panel aún no está configurado. En Vercel, proyecto castellbell: conecta una base «Upstash for Redis» en Storage y añade PANEL_USUARIO y PANEL_CLAVE en Settings, Environment Variables. Después, vuelve a desplegar.'

/**
 * Respuesta para quien no pasa; nada si pasa.
 * @param {Paso} p
 * @returns {Response | null}
 */
export function rechazo(p) {
  if (p === 'dentro') return null
  if (p === 'sin-configurar') return new Response(FALTA, { status: 503, headers: cabeceras(TEXTO) })
  if (p === 'frenado')
    return new Response('Demasiados intentos. Espera diez minutos.', {
      status: 429,
      headers: cabeceras({ ...TEXTO, 'Retry-After': '600' }),
    })
  return new Response('Hace falta usuario y contraseña.', {
    status: 401,
    headers: cabeceras({ ...TEXTO, 'WWW-Authenticate': 'Basic realm="Castellbell City: panel", charset="UTF-8"' }),
  })
}

/**
 * Dirección de quien llama, solo para contar en memoria y hacer la huella del día.
 * @param {Request} r
 */
export const direccion = r => (r.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || r.headers.get('x-real-ip') || ''

/**
 * Comprueba la puerta de una petición.
 * @param {Request} r
 */
export const puerta = async r => rechazo(await paso(r.headers.get('authorization'), (await resumen('puerta|' + direccion(r))).slice(0, 16)))
