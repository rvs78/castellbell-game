// Golpear con las manos: reacción, respuesta que se puede esquivar, agente a pie al segundo golpe y menores protegidos.
import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 12
    // sin tráfico: nadie atropella a quien espera en la acera
    const F = game.life.cars.splice(0)
    F.forEach(c => c.v.root.removeFromParent())
    window.corre = s => {
      for (let i = 0; i < s * 30; i++) game.step(1 / 30, i > s * 30 - 2)
    }
    // un vecino delante, con el resto apartado
    window.pon = () => {
      const g = game
      game.life.peds.forEach((q, i) => i && ((q.x += 400), (q.huye = 0)))
      // también quien sirve la terraza o charla en la puerta: si queda más cerca, el golpe sería suyo
      game.life.scenes.actors.forEach(q => q.s.kid || q === window.J || (q.x += 400))
      const q = game.life.peds[0],
        [x, z] = g.free(g.x + Math.sin(g.camYaw) * 1.1, g.z + Math.cos(g.camYaw) * 1.1)
      Object.assign(q, { x, z, y: g.map.ground(x, z, g.y + 1), stop: 3, encara: undefined, huye: 0 })
      window.V = q
    }
    const m = game.map.place('lacova')
    tp(m.x + m.nx * 3, m.z + m.nz * 3)
  })
  await w(500)
  await D(() => {
    pon()
    corre(0.3)
  })
  ok('aparece el botón con alguien cerca', await D(() => !document.querySelector('#bUse').hidden))
  ok('y dice qué hace', await D(() => document.querySelector('#bUse').getAttribute('aria-label') === 'Golpear'))
  await shot('boton')
  // con el azar fijo, la persona se encara
  await D(() => {
    window.azar = Math.random
    Math.random = () => 0.3
  })
  await p.locator('#bUse').click()
  await w(400)
  ok('la persona responde', await D(() => !!V.encara && /./.test(document.querySelector('#speech').textContent)))
  ok('un golpe no llama a la policía', await D(() => !game.expuesto.pelea.guardia && game.state.d.wanted === 0))
  await shot('encara')
  const e0 = await D(() => game.state.d.energia)
  await D(() => corre(2.2))
  const e1 = await D(() => game.state.d.energia)
  console.log('energía', e0.toFixed(1), e1.toFixed(1))
  ok('devuelve el golpe', e0 - e1 > 5 && e0 - e1 < 16)
  // apartarse a tiempo lo evita
  const esq = await D(() => {
    for (let i = 0; i < 90 && !(V.encara?.brazo > 0.3); i++) game.step(1 / 30, false)
    const e = game.state.d.energia,
      alza = !!(V.encara?.brazo > 0)
    const [x, z] = [game.x, game.z]
    game.x += Math.sin(V.yaw) * 2.4
    game.z += Math.cos(V.yaw) * 2.4
    for (let i = 0; i < 16; i++) game.step(1 / 30, false)
    const r = e - game.state.d.energia
    game.x = x
    game.z = z
    return [alza, r]
  })
  console.log(JSON.stringify(esq))
  ok('se puede esquivar', esq[0] && esq[1] < 1)
  await D(() => {
    pon()
    corre(0.7)
    game.input.pulsa = true
    game.step(1 / 30, true)
  })
  await w(400)
  await D(() => (Math.random = azar))
  ok('al segundo golpe viene un agente', await D(() => !!game.expuesto.pelea.guardia && game.state.d.wanted === 0))
  const g0 = await D(() => Math.hypot(game.expuesto.pelea.guardia.x - game.x, game.expuesto.pelea.guardia.z - game.z))
  ok('aparece lejos', g0 > 15)
  await D(() => {
    for (const q of game.life.peds) q.encara = undefined
    game.life.peds.forEach(q => (q.x += 300))
    corre(3)
  })
  const g1 = await D(() => {
    const o = game.expuesto.pelea.guardia
    game.camYaw = Math.atan2(o.x - game.x, o.z - game.z)
    game.camPitch = 0.1
    game.step(1 / 30, true)
    return [Math.hypot(o.x - game.x, o.z - game.z), o.a.pose]
  })
  console.log(g0.toFixed(1), JSON.stringify(g1))
  ok('se acerca andando', g1[1] === 'walk' && g0 - g1[0] > 3 && g0 - g1[0] < 13)
  await w(200)
  await shot('agente')
  await D(() => {
    for (let i = 0; i < 1800 && !game.ui.open; i++) game.step(1 / 30, false)
  })
  await w(400)
  ok('multa al llegar', await D(() => game.ui.open && /multa/i.test(document.querySelector('#sheet').textContent)))
  await shot('multa')
  await p.locator('.opt').last().click()
  await w(500)
  // a un menor no se le alcanza
  const nino = await D(() => {
    const a = game.life.scenes.actors.find(q => q.s.kid)
    if (!a) return 'sin niños'
    const l = game.expuesto.pelea.golpes
    a.a.root.visible = true
    const [x, z] = game.free(a.x + 1, a.z)
    game.x = x
    game.z = z
    game.y = game.map.ground(x, z, a.y + 1)
    a.wait = 9
    corre(0.2)
    game.input.pulsa = true
    game.step(1 / 30, true)
    return [l, !!a.caido]
  })
  await w(350)
  ok('un menor no recibe golpes', nino === 'sin niños' || (await D(l => game.expuesto.pelea.golpes === l, nino[0])))
  // huir del agente trae la persecución normal
  await D(() => {
    const m = game.map.place('lacova')
    tp(m.x + m.nx * 3, m.z + m.nz * 3)
  })
  await w(400)
  // Juan sirve la terraza a esta hora y es menor: aunque esté delante, el golpe no cuenta
  const juan = await D(() => {
    const a = game.life.scenes.actors.find(q => q.s.fijo?.menor)
    if (!a) return null
    window.J = a
    a.x = game.x + Math.sin(game.camYaw) * 0.9
    a.z = game.z + Math.cos(game.camYaw) * 0.9
    a.y = game.y
    a.stop = 3
    a.a.root.visible = true
    pon()
    corre(0.2)
    const l = game.expuesto.pelea.golpes
    game.input.pulsa = true
    game.step(1 / 30, false)
    return l
  })
  await w(350)
  ok('Juan no recibe golpes', juan !== null && (await D(l => game.expuesto.pelea.golpes === l, juan)))
  // y se aparta para que no se cruce en lo que sigue
  await D(() => {
    window.J = null
    corre(0.7)
  })
  for (let i = 0; i < 2; i++) {
    await D(() => {
      pon()
      corre(0.7)
      game.input.pulsa = true
      game.step(1 / 30, false)
    })
    // el golpe llega un instante después de pulsar: se espera a que cuente, no un tiempo fijo
    await p
      .waitForFunction(n => (n ? !!game.expuesto.pelea.guardia : game.expuesto.pelea.golpes === 1), i, { timeout: 8000 })
      .catch(() => ok(`cuenta el golpe ${i + 1}`, false))
  }
  const huida = await D(() => {
    const o = game.expuesto.pelea.guardia
    if (!o) return null
    game.life.peds.forEach(q => ((q.encara = undefined), (q.x += 300)))
    o.x = game.x + 9
    o.z = game.z
    corre(0.2)
    o.x = game.x + 26
    corre(0.2)
    return [o.corre, game.state.d.wanted]
  })
  ok('huir del agente trae una estrella', huida?.[0] && huida[1] === 1)
  if (mal.length) throw new Error(mal.join(' | '))
}
