// Avinguda, parroquia, paseo y pisos: accesos a pie, calzadas libres y puertas en su sitio.
import { start } from './lib.mjs'
export default async p => {
  await start(p)
  const r = await p.evaluate(() => {
    const m = game.map,
      mal = []
    // inundación a pie dentro de una ventana; la altura sigue al suelo o al tablero
    const llega = (nombre, [X, Z], [x1, z1, x2, z2], metas) => {
      const q = 0.5,
        h = (x, z, y) => {
          const t = m.terrain(x, z),
            d = m.ground ? m.ground(x, z, y + 0.6) : t
          return Math.max(t, d)
        },
        vis = new Map([['0,0', h(X, Z, m.terrain(X, Z))]]),
        cola = [[0, 0]]
      while (cola.length) {
        const [i, j] = cola.shift(),
          y = vis.get(i + ',' + j)
        for (const [a, c] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const u = i + a,
            v = j + c,
            k = u + ',' + v,
            x = X + u * q,
            z = Z + v * q
          if (vis.has(k) || x < x1 || x > x2 || z < z1 || z > z2) continue
          const n = h(x, z, y)
          if (Math.abs(n - y) > 0.75 || m.blocked(x, z, 0.3, n + 0.5)) continue
          vis.set(k, n)
          cola.push([u, v])
        }
      }
      return metas.map(([n, x, z]) => {
        let ok = false
        for (let a = -2; a <= 2; a++)
          for (let b = -2; b <= 2; b++) if (vis.has(Math.round((x - X) / q) + a + ',' + (Math.round((z - Z) / q) + b))) ok = true
        if (!ok) mal.push(nombre + ': no se llega a ' + n)
        return n + ' ' + ok
      })
    }
    const pl = id => m.place(id),
      o = {}
    const f = pl('farmacia'),
      t = pl('taller')
    o.lugares = [f, t].map(q => q.id + ' ' + q.x.toFixed(1) + ',' + q.z.toFixed(1))
    o.avinguda = llega(
      'avinguda',
      [93, -26],
      [30, -80, 140, -5],
      [
        ['farmacia', f.x, f.z],
        ['taller', t.x, t.z],
        ['patio Grau', 40, -50],
      ],
    )
    o.parroquia = llega(
      'parroquia',
      [-24, -66],
      [-70, -125, 0, -55],
      [
        ['puerta', -25, -89.3],
        ['calle', -14, -110],
      ],
    )
    o.paseo = llega(
      'paseo',
      [-150, -109],
      [-200, -135, -100, -85],
      [
        ['mediana', -160, -110],
        ['bici', -160, -118],
      ],
    )
    // ninguna pieza sobre las calzadas de la avinguda ni sobre el carril bici
    let n = 0,
      malos = []
    for (const v of m.roads)
      if (v.n === 'Avinguda de Catalunya' && !v.b)
        for (let i = 0; i + 3 < v.p.length; i += 3) {
          const x = v.p[i],
            z = v.p[i + 2]
          if (x < -570 || x > 135) continue
          n++
          if (m.blocked(x, z, v.k === 'cycleway' ? 0.7 : 1.6, m.terrain(x, z) + 0.5)) malos.push(x.toFixed(0) + ',' + z.toFixed(0))
        }
    o.calzada = n + ' puntos, ocupados ' + malos.length
    if (malos.length) mal.push('calzada ocupada en ' + malos.slice(0, 6).join(' '))
    return { o, mal }
  })
  console.log(JSON.stringify(r.o, null, 1))
  if (r.mal.length) throw new Error('avinguda: ' + r.mal.join(' | '))
}
