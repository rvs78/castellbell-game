// Jabalíes: solo con arma de fuego y en el bosque del río; abatir, embestida y trueque.
import { start } from './lib.mjs'
export default async (p, foto0) => {
  await start(p)
  await p.evaluate(() => {
    game.r0 = game.post.render
    game.post.render = () => {}
  })
  const shot = async n => {
    await p.evaluate(() => {
      game.post.render = game.r0
    })
    await p.waitForTimeout(110)
    await foto0(n)
    await p.evaluate(() => {
      game.post.render = () => {}
    })
  } // sin dibujar entre capturas va más rápido
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(async () => {
    window.C = await import(
      performance
        .getEntriesByType('resource')
        .map(e => e.name)
        .find(n => n.includes('/systems/caza.ts'))
    )
    let b = null
    for (let x = -700; x < 700; x += 12)
      for (let z = -900; z < 900; z += 12)
        if (
          C.esBosque(game, x, z) &&
          game.map.slope(x, z) < 0.18 &&
          !game.map.blocked(x, z, 2, game.map.terrain(x, z) + 0.5) &&
          [
            [8, 0],
            [-8, 0],
            [0, 8],
            [0, -8],
            [14, 14],
            [-14, 14],
          ].every(([a, c]) => game.map.classAt(x + a, z + c) === 0 && game.map.slope(x + a, z + c) < 0.35)
        ) {
          const d = Math.hypot(x, z)
          if (!b || d < b.d) b = { x, z, d }
        }
    window.B = b
    game.state.d.hour = 11
    tp(b.x, b.z, 0, 0.2)
  })
  console.log('bosque', await D(() => JSON.stringify(B)))
  await w(2500)
  ok('sin arma no hay jabalíes', await D(() => C.presas().length === 0))
  await D(() => {
    game.state.d.armas = { rifle: 10 }
    game.state.d.mano = 'rifle'
  })
  await p.waitForFunction(() => C.presas().length, null, { timeout: 15000 })
  ok('con arma aparecen', true)
  const cara = () =>
    D(() => {
      const q = C.presas()[0],
        a = Math.atan2(q.x - game.x, q.z - game.z)
      game.yaw = game.camYaw = a
      game.camPitch = 0.16
      return Math.hypot(q.x - game.x, q.z - game.z)
    })
  console.log('a', await cara())
  await w(500)
  await shot('huellas')
  await D(() => {
    const q = C.suelta(game, game.x + Math.sin(game.camYaw) * 6, game.z + Math.cos(game.camYaw) * 6)
    q.yaw = game.camYaw + 1.4
    window.J = q
    q.estado = 'pasta'
    q.fase = 9
  })
  await D(() => {
    J.vida = 100
    J.t = 9
  })
  await w(120)
  await shot('jabali')
  await D(() => {
    for (const q of C.presas()) if (q !== J) C.hiere(game, q, 999)
    J.estado = 'pasta'
    // los troncos detienen el disparo: se busca una línea despejada
    const libre = a =>
      [...Array(24)].every((_, i) => !game.map.blocked(game.x + Math.sin(a) * i * 0.45, game.z + Math.cos(a) * i * 0.45, 0.6, game.y + 1.2))
    for (let i = 0; i < 40 && !libre(game.camYaw); i++) game.camYaw += (i % 2 ? 1 : -1) * i * 0.08
    game.yaw = game.camYaw
    J.x = game.x + Math.sin(game.camYaw) * 10
    J.z = game.z + Math.cos(game.camYaw) * 10
    // la mira, a media altura del animal
    game.camPitch = Math.atan2(game.y + 1.59 - game.map.terrain(J.x, J.z) - 0.5, 10)
    game.input.use = true
  })
  await w(500)
  ok('el rifle lo abate', await D(() => J.estado === 'cae'))
  await D(() => tp(J.x + 1.3, J.z, -1.57, 0.4))
  await w(900)
  await shot('abatido')
  await D(() => {
    act()
  })
  await p.locator('.opt', { hasText: 'carne' }).click()
  await w(1000)
  ok('trueque por carne', await D(() => game.state.d.bag.senglar === 3))
  await D(() => {
    const q = C.suelta(game, game.x + 5, game.z)
    q.vida = 100
    q.estado = 'embiste'
    q.t = 6
    window.J = q
    window.E = game.state.d.energia
  })
  await p.waitForFunction(() => game.me.pose === 'caido', null, { timeout: 5000 })
  ok('embestida', await D(() => E - game.state.d.energia > 10))
  if (mal.length) throw new Error(mal.join(' | '))
}
