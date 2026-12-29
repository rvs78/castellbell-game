import { start } from './lib.mjs'
export default async p => {
  await start(p)
  const r = JSON.parse(
    await p.evaluate(() => {
      const m = game.map,
        out = {}
      game.post.render = () => {}
      // nadie sale: camina en línea recta contra cada lado de la valla
      const T = m.terme
      let fuera = 0
      for (let i = 0; i < T.length; i += 2) {
        const X = (T[i] + T[(i + 2) % T.length]) / 2,
          Z = (T[i + 1] + T[(i + 3) % T.length]) / 2,
          [x, z] = m.dentro(X, Z, 20),
          dx = X - x,
          dz = Z - z
        game.x = x
        game.z = z
        game.y = m.terrain(x, z)
        game.camYaw = Math.atan2(dx, dz)
        const r = game.input.read
        game.input.read = () => ({ x: 0, y: 1, run: true })
        for (let i = 0; i < 400; i++) game.walk(1 / 30, m)
        game.input.read = r
        if (!m.inside(game.x, game.z, 16)) fuera++
      }
      out.fuera = fuera
      const G = game.life.graph
      out.nodosFuera = G.adj.filter((a, i) => a.length && !m.inside(...G.pos(i), 30)).length
      const p0 = m.place('lacova'),
        r = m.nearestRoad(p0.x, p0.z),
        V = (x, z) => (x - p0.x) * p0.nx + (z - p0.z) * p0.nz,
        s = game.ext.seats.filter(q => q.place === 'lacova')
      out.sillas = s.length
      out.mismaAcera = s.filter(q => V(q.x, q.z) < V(r.x, r.z)).length
      out.enCalzada = s.filter(q => m.nearestRoad(q.x, q.z).d < r.w / 2 - 0.3).length
      return JSON.stringify(out)
    }),
  )
  console.log(JSON.stringify(r))
  for (const k of ['fuera', 'nodosFuera', 'mismaAcera', 'enCalzada']) if (r[k]) throw new Error(`${k}: ${r[k]}, y debe ser 0`)
}
