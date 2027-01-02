/** Recogida de sucesos del juego. Apunta totales por día y, si el jugador lo sabe, su nombre con visitas y tiempo; no guarda direcciones. */
import { almacen, configurado, secreto } from './_lib/almacen.js'
import { apunta, huella, momento } from './_lib/cuenta.js'
import { direccion } from './_lib/acceso.js'
import { limpia } from './_lib/listas.js'

/** Desde dónde se puede contar: las dos direcciones del juego. */
const ORIGENES = ['https://castellbell.vercel.app', 'https://rvs78.github.io']
/** Envíos por minuto que se aceptan de una misma huella. Es holgado: una clase entera puede compartir conexión y navegador. */
const TOPE = 120
/** @type {Map<string, { n: number, hasta: number }>} */
const ritmo = new Map()

/**
 * @param {string} h
 * @param {number} ms
 */
function frena(h, ms) {
  const r = ritmo.get(h)
  if (!r || r.hasta < ms) {
    if (ritmo.size > 5000) ritmo.clear()
    ritmo.set(h, { n: 1, hasta: ms + 60_000 })
    return false
  }
  return ++r.n > TOPE
}

export default {
  /** @param {Request} r */
  async fetch(r) {
    const o = r.headers.get('origin') ?? '',
      suyo = ORIGENES.includes(o),
      /** @type {Record<string, string>} */ c = suyo
        ? { 'Access-Control-Allow-Origin': o, Vary: 'Origin', 'Cache-Control': 'no-store' }
        : { 'Cache-Control': 'no-store' },
      sale = (/** @type {number} */ status) => new Response(null, { status, headers: c })
    if (r.method === 'OPTIONS')
      return new Response(null, {
        status: 204,
        headers: { ...c, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' },
      })
    if (r.method !== 'POST') return sale(405)
    if (!suyo) return sale(403)
    // sin almacén todavía, se acepta y no se apunta: el juego no tiene por qué notarlo
    if (!configurado()) return new Response(null, { status: 204, headers: { ...c, 'X-Recuento': 'sin configurar' } })
    let x = null
    try {
      const t = await r.text()
      x = t.length <= 4000 ? limpia(JSON.parse(t)) : null
    } catch {
      x = null
    }
    if (!x) return sale(400)
    const ms = Date.now(),
      h = await huella(direccion(r), r.headers.get('user-agent') ?? '', momento(ms).dia, secreto()),
      pais = r.headers.get('x-vercel-ip-country') ?? ''
    if (frena(h, ms)) return sale(429)
    try {
      await almacen(apunta(x, { ms, pais: /^[A-Z]{2}$/.test(pais) ? pais : '', huella: h }))
    } catch (e) {
      console.error('estadísticas', e instanceof Error ? e.message : e)
      return sale(503)
    }
    return sale(204)
  },
}
