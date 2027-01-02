/**
 * Del envío a las órdenes del almacén, y de vuelta para el panel. Son totales por día; lo único por persona es la tabla
 * de jugadores: el nombre que cada cual ha escrito, con sus visitas y su tiempo. Caduca sola y no se cruza con nada más.
 */
import { campo } from './listas.js'

/** @typedef {import('./almacen.js').Orden} Orden */
/** @typedef {import('./almacen.js').Almacen} Almacen */
/** @typedef {import('./listas.js').Envio} Envio */
/** @typedef {{ f: string, u: number, c: Record<string, number> }} Dia Fecha, visitantes distintos aproximados y totales por campo. */
/** @typedef {{ t: number, e: string, d: string, p: string }} Noticia */
/** @typedef {{ n: string, v: number, s: number, d: number, u: number }} Jugador Nombre, visitas, segundos, días distintos y última señal. */
/** @typedef {{ ahora: number, ultimos: Noticia[], dias: Dia[], jugadores: Jugador[], generado: number }} Panel */
/** @typedef {{ ms: number, pais: string, huella: string }} Contexto `pais`: dos letras, de la cabecera de Vercel; vacío si no la hay. */

const P = 'est:'
/** Los totales se guardan algo más de un año. */
const VIDA = 400 * 86400
/** Los nombres se borran solos a los treinta días: es lo que se dice a quien juega. */
export const DIAS_NOMBRE = 30
/** Sin señal en este tiempo, la pestaña ya no cuenta como «ahora». */
export const AHORA = 90
/** Sucesos que salen en la lista de lo último. */
const NOTICIA = new Set(['visita', 'partida', 'mision', 'encargo', 'final', 'juego', 'fallo'])
export const ULTIMOS = 30

const reloj = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
})
/**
 * Día y hora de Castellbell.
 * @param {number} ms
 */
export function momento(ms) {
  const p = Object.fromEntries(reloj.formatToParts(new Date(ms)).map(x => [x.type, x.value]))
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: p.hour }
}

/** @param {string} t */
export const resumen = async t =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('')

/**
 * Huella para contar visitantes distintos: mezcla la dirección, el navegador, el día y un secreto del servidor.
 * Cambia cada día y no se puede invertir; la dirección IP no se guarda en ningún sitio.
 * @param {string} ip
 * @param {string} navegador
 * @param {string} dia
 * @param {string} secreto
 */
export const huella = async (ip, navegador, dia, secreto) => (await resumen([ip, navegador, dia, secreto].join('|'))).slice(0, 32)

/**
 * Órdenes que apuntan un envío.
 * @param {Envio} x
 * @param {Contexto} c
 * @returns {Orden[]}
 */
export function apunta(x, c) {
  const { dia, hora } = momento(c.ms),
    d = `${P}d:${dia}`,
    /** @type {Orden[]} */ o = [['ZADD', `${P}ahora`, Math.round(c.ms / 1000), x.s]],
    /** @type {string[]} */ noticias = []
  if (x.t) o.push(['HINCRBY', d, 'seg', x.t])
  for (const p of x.e) {
    o.push(['HINCRBY', d, campo(p), 1])
    if (p[0] === 'visita') {
      o.push(['HINCRBY', d, `h:${hora}`, 1], ['PFADD', `${P}u:${dia}`, c.huella], ['EXPIRE', `${P}u:${dia}`, VIDA], ['EXPIRE', d, VIDA])
      if (c.pais) o.push(['HINCRBY', d, `pais:${c.pais}`, 1])
    }
    if (NOTICIA.has(p[0]) && noticias.length < 3)
      noticias.push(JSON.stringify({ t: Math.round(c.ms / 1000), e: campo(p), d: x.d, p: c.pais }))
  }
  if (x.n) {
    const j = `${P}j:${dia}`
    o.push(['HSET', j, `u|${x.n}`, Math.round(c.ms / 1000)])
    if (x.t) o.push(['HINCRBY', j, `s|${x.n}`, x.t])
    if (x.e.some(p => p[0] === 'partida')) o.push(['HINCRBY', j, `v|${x.n}`, 1])
    // en cada envío, para que ninguna tabla se quede sin fecha de borrado
    o.push(['EXPIRE', j, DIAS_NOMBRE * 86400])
  }
  if (noticias.length) o.push(['LPUSH', `${P}ult`, ...noticias], ['LTRIM', `${P}ult`, 0, ULTIMOS - 1])
  return o
}

/**
 * Los `n` últimos días, del más antiguo al de hoy.
 * @param {number} ms
 * @param {number} n
 */
export function fechas(ms, n) {
  const [a, m, d] = momento(ms).dia.split('-').map(Number)
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(a, m - 1, d - (n - 1 - i))).toISOString().slice(0, 10))
}

/** @param {unknown} x */
const tabla = x => {
  /** @type {Record<string, number>} */ const o = {}
  if (Array.isArray(x)) for (let i = 0; i + 1 < x.length; i += 2) o[String(x[i])] = Number(x[i + 1]) || 0
  else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) o[k] = Number(v) || 0
  return o
}

/** @param {unknown} l */
const noticias = l =>
  (Array.isArray(l) ? l : []).flatMap(x => {
    try {
      return [/** @type {Noticia} */ (typeof x === 'string' ? JSON.parse(x) : x)]
    } catch {
      return []
    }
  })

/**
 * Junta las tablas de jugadores de varios días, con quien ha jugado más tarde arriba.
 * @param {unknown[]} l
 * @returns {Jugador[]}
 */
function jugadores(l) {
  /** @type {Map<string, Jugador>} */ const m = new Map()
  for (const x of l) {
    /** @type {Set<string>} */ const hoy = new Set()
    for (const [k, v] of Object.entries(tabla(x))) {
      const n = k.slice(2),
        j = m.get(n) ?? { n, v: 0, s: 0, d: 0, u: 0 }
      m.set(n, j)
      if (k[0] === 'u') j.u = Math.max(j.u, v)
      else if (k[0] === 'v') j.v += v
      else if (k[0] === 's') j.s += v
      if (!hoy.has(n)) j.d++
      hoy.add(n)
    }
  }
  return [...m.values()].sort((a, b) => b.u - a.u)
}

/**
 * Lo que cambia de un momento a otro: quién juega ahora, lo último y los nombres de hoy. Son tres órdenes, para que tener el panel abierto gaste poco cupo.
 * @param {Almacen} almacen
 * @param {number} ms
 * @returns {Promise<Pick<Panel, 'ahora' | 'ultimos' | 'generado'> & { hoy: Jugador[] }>}
 */
export async function directo(almacen, ms) {
  const r = await almacen([
    ['ZCOUNT', `${P}ahora`, Math.round(ms / 1000) - AHORA + 1, '+inf'],
    ['LRANGE', `${P}ult`, 0, ULTIMOS - 1],
    ['HGETALL', `${P}j:${momento(ms).dia}`],
  ])
  return { ahora: Number(r[0]) || 0, ultimos: noticias(r[1]), hoy: jugadores([r[2]]), generado: ms }
}

/**
 * Lee el panel: quién hay ahora, lo último y los totales de `n` días.
 * @param {Almacen} almacen
 * @param {number} ms
 * @param {number} n
 * @returns {Promise<Panel>}
 */
export async function lee(almacen, ms, n) {
  const f = fechas(ms, n),
    con = f.slice(-DIAS_NOMBRE),
    r = await almacen([
      ['ZREMRANGEBYSCORE', `${P}ahora`, 0, Math.round(ms / 1000) - AHORA],
      ['ZCARD', `${P}ahora`],
      ['LRANGE', `${P}ult`, 0, ULTIMOS - 1],
      ...f.flatMap(x => [
        ['HGETALL', `${P}d:${x}`],
        ['PFCOUNT', `${P}u:${x}`],
      ]),
      ...con.map(x => ['HGETALL', `${P}j:${x}`]),
    ])
  return {
    ahora: Number(r[1]) || 0,
    ultimos: noticias(r[2]),
    dias: f.map((x, i) => ({ f: x, u: Number(r[4 + i * 2]) || 0, c: tabla(r[3 + i * 2]) })),
    jugadores: jugadores(r.slice(3 + f.length * 2)),
    generado: ms,
  }
}
