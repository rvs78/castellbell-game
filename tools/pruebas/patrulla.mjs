// Patrulla de ronda, rotativos, unión a la persecución y cesión en pasos y cruces. Simula deprisa, sin dibujar.
import { start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a)
  await D(() => {
    window.r0 = game.post.render
    game.post.render = () => {}
    game.step = () => {}
    let s = 11
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647
    let ms = 0
    window.reloj0 = performance.now
    performance.now = () => (ms += 7)
    window.L = game.life
    window.P = game.map.place('lacova')
    P.X = P.x + P.nx * 1.5
    P.Z = P.z + P.nz * 1.5
  })
  const r = await D(() => {
    const pasos = game.map.pasos
    let cerca = 0,
      primera = 0,
      cruces = 0,
      susto = 0,
      ceden = 0,
      atasco = 0,
      antes = new Set()
    for (let t = 0; t < 420 * 20; t++) {
      L.update(1 / 20, P.X, P.Z, P.y, [], 2, 12)
      const c = L.cars.find(c => c.cop)
      if (c && Math.hypot(c.v.x - P.X, c.v.z - P.Z) < 45) {
        cerca += 0.05
        primera ||= t / 20
      }
      const ahora = new Set(L.peds.filter(q => q.cruza?.ya))
      for (const q of ahora) {
        if (!antes.has(q)) cruces++
        if (L.cars.some(c => c.v.v > 2.5 && Math.hypot(c.v.x - q.x, c.v.z - q.z) < 1.6)) susto++
      }
      antes = ahora
      ceden += L.cars.filter(c => c.cede > 0 && c.v.v < 0.6).length ? 0.05 : 0
      atasco += L.cars.filter(c => c.stuck > 6).length
    }
    return { pasos: pasos.length, cerca, primera, cruces, susto, ceden, atasco }
  })
  console.log(JSON.stringify(r))
  ok('patrulla en cinco minutos', r.cerca > 1 && r.primera < 300)
  ok('los vecinos cruzan', r.cruces > 0)
  ok('nadie atropellado en el paso', r.susto === 0)
  ok('sin atascos', r.atasco < 200)
  // un coche se detiene ante quien espera en el paso
  const e = await D(() => {
    const q = game.map.pasos.map(q => ({ q, d: Math.hypot(q.x - P.X, q.z - P.Z) })).sort((a, b) => a.d - b.d)[0].q,
      G = L.graph
    let m = null
    G.adj.forEach((A, i) =>
      A.forEach(e => {
        const a = G.pos(i),
          b = G.pos(e.to),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          t = (q.x - a[0]) * u[0] + (q.z - a[1]) * u[1],
          s = Math.abs((q.x - a[0]) * u[1] - (q.z - a[1]) * u[0])
        if (t > 4 && t < l - 1 && s < 2.5 && (!m || t > m.t)) m = { i, e, a, u, t, l }
      }),
    )
    if (!m) return null
    for (const k of ['cars', 'peds']) {
      for (const c of L[k]) (c.v?.root ?? c.a.root).removeFromParent()
      L[k] = []
    }
    const c = L.spawn(m.i, false)
    c.to = m.e.to
    c.hw = m.e.hw
    const at = Math.max(0, m.t - 24)
    c.v.set(m.a[0] + m.u[0] * at, m.a[1] + m.u[1] * at, Math.atan2(...m.u), game.map)
    c.v.v = 6
    L.cars = [c]
    // quien juega espera al borde
    const x = q.x + q.nx * (q.l + 0.5),
      z = q.z + q.nz * (q.l + 0.5),
      f = () => (q.x - c.v.x) * m.u[0] + (q.z - c.v.z) * m.u[1]
    L.population = () => {}
    let parado = 0,
      pasa = false,
      d = 0
    for (let t = 0; t < 30 * 20; t++) {
      L.update(1 / 20, x, z, P.y, [], 0, 12)
      if (c.v.v < 0.4 && f() > 1) {
        parado += 0.05
        d = f()
      }
      if (f() < -4) pasa = true
    }
    delete L.population
    return { parado, d, pasa }
  })
  console.log('cesión', JSON.stringify(e))
  ok('para ante el paso', !!e && e.parado > 3 && e.d > 3 && e.d < 9)
  ok('luego sigue', !!e && e.pasa)
  // dos coches llegan a la vez a un cruce: uno cede y no se tocan
  const j = await D(() => {
    const G = L.graph,
      N = game.map.raw.nodes
    for (let n = 0; n < N.length; n++) {
      if (G.adj[n].length < 3) continue
      const E = []
      G.adj.forEach((A, i) => A.forEach(e => e.to === n && e.w > 22 && E.push([i, e])))
      for (const [i, a] of E)
        for (const [k, b] of E) {
          const ya = Math.atan2(N[n][0] - N[i][0], N[n][1] - N[i][1]),
            yb = Math.atan2(N[n][0] - N[k][0], N[n][1] - N[k][1])
          if (i === k || Math.abs(Math.cos(ya - yb)) > 0.3) continue
          L.cars = [
            [i, a, ya],
            [k, b, yb],
          ].map(([f, e, y]) => {
            const c = L.spawn(f, false)
            c.to = n
            c.hw = e.hw
            c.v.set(N[n][0] - Math.sin(y) * 14, N[n][1] - Math.cos(y) * 14, y, game.map)
            c.v.v = 6
            return c
          })
          L.population = () => {}
          const [A, B] = L.cars.map(c => c.v),
            min = [9, 9]
          let d = 99
          for (let t = 0; t < 6 * 20; t++) {
            L.update(1 / 20, N[n][0] + 90, N[n][1] + 90, 0, [], 0, 12)
            d = Math.min(d, Math.hypot(A.x - B.x, A.z - B.z))
            if (t < 50) [A, B].forEach((v, q) => (min[q] = Math.min(min[q], v.v)))
          }
          delete L.population
          return { d, min }
        }
    }
  })
  console.log('cruce', JSON.stringify(j))
  ok('uno cede en el cruce', !!j && j.d > 2.6 && Math.min(...j.min) < 1 && Math.max(...j.min) > 3)
  // la patrulla cercana se une a la persecución con los rotativos encendidos
  const u = await D(() => {
    const i = L.graph.nearest(P.X + 40, P.Z),
      c = L.spawn(i, true)
    L.cars = [c]
    L.chase(1 / 30, 3, P.X, P.y, P.Z, false, 0, 1, 1, 22)
    window.C = c
    return { une: L.cops.includes(c) && !L.cars.includes(c), azul: c.v.rotativo, n: L.cops.length }
  })
  console.log(JSON.stringify(u))
  ok('se une', u.une && u.azul && u.n === 1)
  await D(() => {
    performance.now = reloj0
    const v = C.v,
      V = game.cam.position.constructor
    v.v = 0
    v.root.visible = true
    game.state.d.hour = 21.3
    game.x = v.x
    game.z = v.z
    game.post.render = function (...a) {
      v.detalle(true)
      v.alumbra(1)
      const [s, c] = v.dir
      game.cam.position.set(v.x + s * 5.5 + c * 3, v.y + 2, v.z + c * 5.5 - s * 3)
      game.cam.lookAt(new V(v.x, v.y + 0.9, v.z))
      game.cam.updateMatrixWorld()
      if (v.azul?.visible) window.brilla = (window.brilla ?? 0) + 1
      if (v.azul) v.azul.visible = true
      return r0.apply(game.post, a)
    }
  })
  await p.waitForFunction(() => window.brilla > 1)
  ok('destella', true)
  await foto('rotativos')
  if (mal.length) throw new Error(mal.join(' | '))
}
