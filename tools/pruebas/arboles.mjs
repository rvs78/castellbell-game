// Los troncos y los obstáculos del campo detienen al coche, y los arbustos lo frenan.
import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a)
  await D(() => {
    game.state.d.hour = 12
    tp(game.mine.x + 2, game.mine.z)
  })
  await p.waitForTimeout(700)
  await D(() => act())
  await p.waitForFunction(() => game.mode === 'drive')
  // árboles con doce metros llanos y libres por delante
  const n = await D(() => {
    const m = game.map,
      L = []
    window.T = []
    for (const l of m.troncos.values()) for (const t of l) if (!L.some(q => q[0] === t[0] && q[1] === t[1])) L.push(t)
    for (const [x, z, r] of L)
      for (let a = 0; a < 6.28 && T.length < 40; a += 0.785) {
        let libre = true
        for (let d = 2.6; d < 16 && libre; d += 0.7) {
          const X = x - Math.sin(a) * d,
            Z = z - Math.cos(a) * d
          libre =
            !m.blocked(X, Z, 1.1, m.terrain(X, Z) + 0.4) &&
            m.slope(X, Z) < 0.18 &&
            m.water(X, Z) === null &&
            m.inside(X, Z, 25) &&
            m.deckAt(X, Z) < -100
        }
        if (libre) {
          T.push([x, z, r, a])
          break
        }
      }
    return [L.length, T.length]
  })
  console.log('troncos y pistas', n.join())
  ok('hay árboles con los que probar', n[0] > 100 && n[1] >= 4)
  const lanza = (i, v) =>
    D(
      ([i, v]) => {
        const [x, z, r, a] = T[i],
          c = game.car
        game.life.despeja(x, z, 20)
        c.set(x - Math.sin(a) * 6, z - Math.cos(a) * 6, a, game.map)
        c.health = 100
        c.v = v
        Object.assign(c, { ex: 0, ez: 0, giro: 0, lastHit: -1e9 })
        // con el volante recto: la distancia hacia delante no puede pasar del tronco
        let max = -99,
          min = 99
        for (let k = 0; k < 40; k++) {
          game.step(0.033, k === 39)
          const dx = c.x - x,
            dz = c.z - z
          max = Math.max(max, dx * Math.sin(a) + dz * Math.cos(a))
          min = Math.min(min, Math.hypot(dx, dz) - r)
        }
        return { max, min, salud: c.health, v: c.v }
      },
      [i, v],
    )
  const cuantos = Math.min(6, n[1])
  for (const kmh of [30, 90]) {
    let bien = 0,
      dano = 0
    for (let i = 0; i < cuantos; i++) {
      const r = await lanza(i, kmh / 3.6)
      if (r.min > 0.55) bien++
      if (r.salud < 100) dano++
      if (kmh === 90 && !i) await shot('tronco')
      if (r.min <= 0.55) console.log(JSON.stringify(r))
    }
    ok(`a ${kmh} km/h no atraviesa ningún tronco`, bien === cuantos)
    ok(`a ${kmh} km/h el golpe deja daños`, dano >= cuantos - 1)
  }
  // a pie tampoco se atraviesan
  ok(
    'a pie se rodean',
    await D(() => {
      const [x, z, r] = T[0]
      game.exitCar(true)
      return game.map.blocked(x, z, 0.3, game.map.terrain(x, z) + 0.35) && r > 0.1
    }),
  )
  // un arbusto frena sin parar en seco
  const mata = await D(() => {
    const m = game.map,
      C = game.car ?? game.mine
    for (const [x, z, r] of m.matas) {
      if (r < 0.5 || m.blocked(x, z, 1.2, m.terrain(x, z) + 0.4)) continue
      C.set(x, z, 0, m)
      C.v = 8
      C.step(0.1, { gas: 0, steer: 0, brake: false }, m, [])
      return [m.matas.length, C.v]
    }
    return [m.matas.length, 0]
  })
  ok('los arbustos frenan sin detener', mata[1] > 4 && mata[1] < 7)
  if (mal.length) throw new Error(mal.join(' | '))
}
