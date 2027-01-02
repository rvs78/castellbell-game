/** Almacén de totales: Redis de Upstash por HTTP, sin dependencias. Las credenciales las pone Vercel al conectar la base. */

/** @typedef {(string | number)[]} Orden */
/** @typedef {(ordenes: Orden[]) => Promise<unknown[]>} Almacen */

/** @param {string} n */
export const variable = n => /** @type {{ process?: { env: Record<string, string | undefined> } }} */ (globalThis).process?.env[n] ?? ''

const entorno = () => ({
  url: variable('KV_REST_API_URL') || variable('UPSTASH_REDIS_REST_URL'),
  llave: variable('KV_REST_API_TOKEN') || variable('UPSTASH_REDIS_REST_TOKEN'),
})

export const configurado = () => !!entorno().url && !!entorno().llave

/** Secreto del servidor para la huella diaria: la propia llave del almacén, que nunca sale de aquí. */
export const secreto = () => entorno().llave

/**
 * Manda varias órdenes de una vez y devuelve sus resultados en el mismo orden.
 * @type {Almacen}
 */
export const almacen = async ordenes => {
  if (!ordenes.length) return []
  const { url, llave } = entorno(),
    r = await fetch(`${url.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(ordenes),
      signal: AbortSignal.timeout(4000),
    })
  if (!r.ok) throw new Error(`almacén ${r.status}`)
  return /** @type {{ result?: unknown, error?: string }[]} */ (await r.json()).map(x => {
    if (x.error) throw new Error(x.error)
    return x.result
  })
}
