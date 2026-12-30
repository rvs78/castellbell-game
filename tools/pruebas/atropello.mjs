// Choques, atropello, ambulancia y reglas de las estrellas.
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
  // tramo recto y despejado de calle
  await D(() => {
    let b = null
    for (const r of game.map.roads)
      if (!r.b && r.k === 'residential')
        for (let i = 6; i + 6 < r.p.length; i += 3) {
          const dx = r.p[i + 3] - r.p[i],
            dz = r.p[i + 5] - r.p[i + 2],
            l = Math.hypot(dx, dz)
          if (l < 1) continue
          const ux = dx / l,
            uz = dz / l,
            x = r.p[i],
            z = r.p[i + 2]
          let libre = true
          for (let s = -10; s < 32; s += 1.5)
            if (
              game.map.blocked(x + ux * s, z + uz * s, 2, game.map.terrain(x + ux * s, z + uz * s) + 0.5) ||
              game.map.slope(x + ux * s, z + uz * s) > 0.1 ||
              !game.map.inside(x + ux * s, z + uz * s, 30)
            ) {
              libre = false
              break
            }
          if (libre) {
            const d = Math.hypot(x, z)
            if (!b || d < b.d) b = { x, z, ux, uz, d }
          }
        }
    window.T = b
    window.pon = v => {
      if (v === 15) {
        for (const q of game.life.peds) q.a.dispose()
        game.life.peds = []
      }
      for (const c of game.life.all())
        if (Math.hypot(c.x - b.x - b.ux * 12, c.z - b.z - b.uz * 12) < 26) (game.life.release(c), c.root.removeFromParent())
      game.car.set(b.x, b.z, Math.atan2(b.ux, b.uz), game.map)
      game.car.v = v
      Object.assign(game.car, { ex: 0, ez: 0, giro: 0 })
    }
    window.corre = n => {
      for (let i = 0; i < n; i++) game.step(0.033, i === n - 1)
    }
  })
  console.log('tramo', await D(() => JSON.stringify(T)))
  // choque por detrás contra un coche parado, algo descentrado
  const golpe = v =>
    D(v => {
      pon(v)
      if (window.otro) {
        game.extras = game.extras.filter(q => q !== otro)
        otro.root.removeFromParent()
      }
      const C = game.car.constructor
      window.otro = new C(game.car.m, '#9c2027')
      const s = 9
      otro.set(T.x + T.ux * s + T.uz * 0.6, T.z + T.uz * s - T.ux * 0.6, Math.atan2(T.ux, T.uz), game.map)
      game.scene.add(otro.root)
      game.extras.push(otro)
      const y0 = otro.yaw
      let p = otro.x
      for (let i = 0; i < 24; i++) game.step(0.033, false)
      game.car.v = 0
      return {
        avanza: Math.hypot(otro.x - T.x - T.ux * s, otro.z - T.z - T.uz * s),
        giro: Math.abs(otro.yaw - y0),
        bollos: [game.car.bollos.length, otro.bollos.length],
        choques: game.state.d.faltas?.choques.length ?? 0,
        estrellas: game.state.d.wanted,
      }
    }, v)
  let r = await golpe(15)
  console.log(JSON.stringify(r))
  await p.waitForTimeout(400)
  await shot('choque')
  ok('el otro coche sale empujado y gira', r.avanza > 0.8 && r.giro > 0.05)
  ok('se abollan', r.bollos[0] > 0 && r.bollos[1] > 0)
  ok('un choque no trae estrellas', r.estrellas === 0 && r.choques === 1)
  ok(
    'contador visible',
    (await D(() => {
      corre(8)
      return document.querySelector('#faltas').textContent
    })) === 'Choques 1 de 10',
  )
  // los siete siguientes, anotados sin conducir
  await D(() => {
    for (let i = 0; i < 7; i++) game.state.falta('choques')
  })
  for (let i = 0; i < 2; i++) {
    await p.waitForTimeout(500)
    r = await golpe(15)
    console.log(JSON.stringify(r))
    if (!i) ok('nueve choques, sin estrellas', r.estrellas === 0 && r.choques === 9)
  }
  ok('al décimo, una estrella', r.estrellas === 1)
  await D(() => {
    game.state.d.heat = game.state.d.wanted = 0
    game.extras = game.extras.filter(q => q !== otro)
    otro.root.removeFromParent()
    game.car.repara()
  })
  // atropello
  const atropella = v =>
    D(v => {
      pon(v)
      const q = game.life.peds.find(q => !q.usado) ?? game.life.peds[0]
      const d = v < 8 ? 4.5 : 8
      q.x = T.x + T.ux * d
      q.z = T.z + T.uz * d
      q.y = game.map.ground(q.x, q.z, 1e4)
      q.stop = 9
      const n = game.life.peds.length
      let min = n,
        alto = 0,
        vuelta = 0
      for (let i = 0; i < 24; i++) {
        if (q.stop) q.stop = 9
        game.step(0.033, false)
        const o = q.a.root
        alto = Math.max(alto, o.position.y - game.map.ground(o.position.x, o.position.z, o.position.y))
        vuelta = Math.max(vuelta, o.rotation.x)
        min = Math.min(min, game.life.peds.includes(q) ? n : n - 1)
      }
      window.V = q
      return {
        cae: min < n,
        alto,
        vuelta,
        salud: game.car.health,
        cuenta: game.state.d.faltas?.atropellos?.length ?? 0,
        pose: q.a.pose,
        lejos: Math.hypot(q.a.root.position.x - T.x, q.a.root.position.z - T.z),
        estrellas: game.state.d.wanted,
        amb: game.life.cars.some(c => c.aviso),
      }
    }, v)
  await D(() => {
    game.state.d.faltas = {}
    game.car.health = 100
  })
  r = await atropella(5)
  console.log(JSON.stringify(r))
  ok('despacio lo empuja, sin volar', r.cae && r.alto < 0.6 && r.vuelta < 0.1)
  ok('un atropello no trae estrellas', r.estrellas === 0 && r.cuenta === 1)
  r = await atropella(14)
  console.log(JSON.stringify(r))
  ok('deprisa sube al capó y da vueltas', r.cae && r.pose === 'caido' && r.lejos > 9 && r.alto > 0.9 && r.vuelta > 1.5)
  ok('el coche también se resiente', r.salud < 97)
  ok('dos atropellos, sin estrellas', r.estrellas === 0 && r.cuenta === 2)
  r = await atropella(12)
  console.log(JSON.stringify(r))
  ok('al tercero, una estrella y vuelta a contar', r.estrellas === 1 && r.cuenta === 0)
  await D(() => {
    game.car.v = 0
    game.exitCar?.(true)
    const q = V.a.root.position
    tp(q.x + T.ux * 4, q.z + T.uz * 4, Math.atan2(-T.ux, -T.uz), 0.3)
    game.car = null
    document.querySelector('#sub')?.remove()
  })
  await p.waitForTimeout(900)
  await shot('atropello')
  const amb = await D(() => {
    game.state.d.heat = game.state.d.wanted = 0
    const d = () => game.life.cars.find(c => c.aviso),
      t0 = d()
    let i = 0
    for (; i < 900 && d(); i++) (game.life.update(0.033, game.x, game.z, game.y, game.extras, 1, 12), (game.state.d.energia = 90))
    return { salio: !!t0, quedan: !!d(), s: i / 30 }
  })
  console.log('ambulancia', JSON.stringify(amb))
  ok('acude la ambulancia', amb.salio && !amb.quedan)
  // niños: nunca caen
  ok(
    'un niño no cae',
    await D(() => {
      const m = game.act
      void m
      const L = game.life.scenes.list.find(s => s.kid && s.swing === undefined)
      tp(L.x + 8, L.z + 8)
      game.state.d.hour = 17.5
      for (let i = 0; i < 60; i++) game.step(0.033, false)
      const k = game.life.scenes.actors.find(a => a.s.kid && a.s.swing === undefined)
      return k ? !k.caido : 'sin niño'
    }),
  )
  // robos
  const roba = () =>
    D(() => {
      const v = game.life.parked.find(v => !v.m.two)
      tp(v.x + 2, v.z)
      game.act.take(v)
    }).then(() => p.waitForTimeout(2500))
  await D(() => {
    tp(T.x, T.z)
    game.state.d.faltas = { robos: [], choques: [] }
    for (let i = 0; i < 30; i++) game.step(0.033, false)
  })
  await roba()
  ok('primer robo, sin estrellas', await D(() => game.state.d.wanted === 0 && game.state.d.faltas.robos.length === 1))
  await D(() => game.exitCar(true))
  await roba()
  ok('segundo robo, sin estrellas', await D(() => game.state.d.wanted === 0 && game.state.d.faltas.robos.length === 2))
  await D(() => {
    game.exitCar(true)
    game.state.falta('robos')
  })
  await roba()
  ok('cuarto robo, una estrella', await D(() => game.state.d.wanted === 1))
  await shot('robo')
  if (mal.length) throw new Error(mal.join(' | '))
}
