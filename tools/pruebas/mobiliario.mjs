// Mobiliario genérico: hay de todo, no estorba en calzadas, puertas ni aceras, y se ve bien.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a)
  const shot = await ligero(p, foto)
  const r = await D(() => {
    const M = game.map,
      P = game.ext.muebles.piezas,
      n = {},
      sueltas = P.filter(q => q.t !== 'cable')
    for (const q of P) n[q.t] = (n[q.t] || 0) + 1
    return {
      n,
      calzada: sueltas.filter(q => {
        const r = M.nearestRoad(q.x, q.z)
        return r.d < r.w / 2
      }).length,
      puertas: sueltas.filter(q => M.doors.some(d => Math.hypot(d.x + d.nx - q.x, d.z + d.nz - q.z) < 1)).length,
      fuera: sueltas.filter(q => !M.enMapa(q.x, q.z, 16)).length,
      mallas: game.ext.muebles.group.children.length,
    }
  })
  console.log(JSON.stringify(r))
  for (const t of ['bolardo', 'banco', 'papelera', 'jardinera', 'cable']) ok('hay ' + t, r.n[t] > 3)
  ok('calzada libre', r.calzada === 0)
  ok('puertas libres', r.puertas === 0)
  ok('con terreno debajo', r.fuera === 0)
  for (const [t, i] of [
    ['bolardo', 0],
    ['banco', 0],
    ['banco', 5],
    ['jardinera', 1],
    ['cable', 3],
    ['cable', 12],
  ]) {
    await D(
      ([t, i]) => {
        const L = game.ext.muebles.piezas.filter(q => q.t === t),
          q = L[Math.min(i, L.length - 1)],
          M = game.map,
          y = M.terrain(q.x, q.z),
          // el tramo de calzada más cercano
          T = M.roads
            .flatMap(r => {
              const o = []
              for (let i = 0; i + 5 < r.p.length; i += 3) o.push([r.p[i], r.p[i + 2], r.p[i + 3] - r.p[i], r.p[i + 5] - r.p[i + 2]])
              return o
            })
            .reduce((a, b) => (Math.hypot(b[0] - q.x, b[1] - q.z) < Math.hypot(a[0] - q.x, a[1] - q.z) ? b : a)),
          e = Math.hypot(T[2], T[3]) || 1,
          dx = T[0] - q.x,
          dz = T[1] - q.z,
          l = Math.hypot(dx, dz) || 1,
          V = game.cam.position.constructor
        game.state.d.hour = 11
        game.me.root.visible = false
        game.x = q.x
        game.z = q.z
        game.y = y
        // Al saltar de barrio hay que actualizar lo visible antes de congelar la simulación.
        game.half()
        game.step = () => {}
        const a = t === 'cable' ? [T[2] / e, T[3] / e] : [dx / l, dz / l]
        game.camera = () => {
          const C = t === 'cable' ? 9 : 4.5
          game.cam.position.set(q.x + a[0] * C - a[1] * 1.5, y + (t === 'cable' ? 1.7 : 2), q.z + a[1] * C + a[0] * 1.5)
          game.cam.lookAt(new V(q.x, y + (t === 'cable' ? 4.5 : 0.5), q.z))
        }
      },
      [t, i],
    )
    await shot(t + i)
  }
  if (mal.length) throw new Error(mal.join(' | '))
}
