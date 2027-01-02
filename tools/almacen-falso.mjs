// Almacén en memoria con las órdenes de Redis que usa el recuento. Sirve a las pruebas y al panel de ejemplo (tools/panel.mjs).
export function falso() {
  /** @type {Map<string, any>} */
  const m = new Map(),
    /** @type {(string | number)[][]} */ vistas = [],
    de = (k, vacio) => (m.has(k) ? m.get(k) : (m.set(k, vacio()), m.get(k))),
    ORDENES = {
      ZADD: (k, s, x) => (de(k, () => new Map()).set(String(x), Number(s)), 1),
      ZREMRANGEBYSCORE: (k, a, b) => {
        const z = de(k, () => new Map())
        let n = 0
        for (const [x, s] of z) if (s >= Number(a) && s <= Number(b)) (z.delete(x), n++)
        return n
      },
      ZCARD: k => de(k, () => new Map()).size,
      ZCOUNT: (k, a, b) => [...de(k, () => new Map()).values()].filter(s => s >= Number(a) && (b === '+inf' || s <= Number(b))).length,
      HINCRBY: (k, f, n) => {
        const h = de(k, () => new Map())
        h.set(String(f), (h.get(String(f)) ?? 0) + Number(n))
        return h.get(String(f))
      },
      HSET: (k, f, v) => (de(k, () => new Map()).set(String(f), Number(v)), 1),
      HGETALL: k => [...de(k, () => new Map())].flatMap(([f, v]) => [f, String(v)]),
      PFADD: (k, x) => (de(k, () => new Set()).add(String(x)), 1),
      PFCOUNT: k => de(k, () => new Set()).size,
      EXPIRE: () => 1,
      LPUSH: (k, ...x) => de(k, () => []).unshift(...x.map(String).reverse()),
      LTRIM: (k, a, b) => (m.set(k, de(k, () => []).slice(Number(a), Number(b) + 1)), 'OK'),
      LRANGE: (k, a, b) => de(k, () => []).slice(Number(a), Number(b) + 1),
    }
  /** @param {(string | number)[][]} ordenes */
  const almacen = async ordenes =>
    ordenes.map(o => {
      vistas.push(o)
      const f = ORDENES[String(o[0])]
      if (!f) throw new Error(`orden desconocida: ${o[0]}`)
      return f(...o.slice(1))
    })
  return { almacen, vistas, datos: m }
}
