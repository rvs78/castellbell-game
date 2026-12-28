// Dinero escondido, armas en la mano, puntería y heridos.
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
  const boton = async t => {
    await p.waitForFunction(t => document.querySelector('#act').textContent.includes(t) && !document.querySelector('#act').hidden, t, {
      timeout: 6000,
    })
    await p.click('#act')
  }
  // dinero y arma del suelo: posiciones de src/places/datos/botin.json
  const B = JSON.parse(await (await import('node:fs/promises')).readFile('src/places/datos/botin.json', 'utf8'))
  await D(q => tp(q[0] + 1, q[1] + 0.6, Math.atan2(-1, -0.6), 0.55), B.fijos[0])
  await w(900)
  await shot('dinero')
  await boton('Coger el dinero')
  await w(300)
  await shot('coge')
  await w(700)
  ok('dinero hallado', (await D(() => game.state.d.money)) === 100 + B.fijos[0][2])
  await D(q => tp(q[0] + 1, q[1] + 0.6, Math.atan2(-1, -0.6), 0.55), B.armas.pistola[0])
  await w(900)
  await shot('pistola-suelo')
  await boton('Coger pistola')
  await w(1100)
  ok('pistola en la mano, 24 balas', await D(() => game.state.d.mano === 'pistola' && game.state.d.armas.pistola === 24))
  // tirador en la calle con un vecino delante
  await D(() => {
    game.state.d.hour = 12
    const r = game.map.nearestRoad(0, -19)
    tp(r.x, r.z, r.dir, 0.12)
    const s = Math.sin(r.dir),
      c = Math.cos(r.dir)
    window.pon = (d = 9) => {
      const q = game.life.peds[0]
      q.x = game.x + s * d
      q.z = game.z + c * d
      q.stop = 30
      q.huye = 0
      q.y = game.map.ground(q.x, q.z, 1e4)
      return q
    }
  })
  await w(700)
  for (let i = 0; i < 20 && !(await D(() => game.life.peds.length)); i++) await w(300)
  await D(() => {
    for (const v of game.life.cars) v.v.v = 0
    window.q = pon()
  })
  await w(500)
  await shot('apunta')
  ok('la mira marca el blanco', await D(() => document.querySelector('#mira').className === 'on'))
  await p.click('#bUse')
  await w(130)
  await shot('dispara')
  await w(400)
  ok('cae herido', await D(() => q.a.pose === 'caido'))
  ok('gasta una bala', await D(() => game.state.d.armas.pistola === 23))
  ok('herir trae estrellas', await D(() => game.state.d.wanted >= 1))
  await D(() => {
    game.state.d.wanted = game.state.d.heat = 0
    Object.assign(game.state.d.armas, { bate: 0, tirachinas: 20, revolver: 12, escopeta: 10, rifle: 10 })
  })
  for (const id of ['bate', 'tirachinas', 'revolver', 'escopeta', 'rifle']) {
    await D(id => {
      game.state.d.mano = id
      game.camYaw += 0.9
    }, id)
    await w(500)
    await D(() => {
      game.camYaw = game.yaw + 1.2
      game.camPitch = 0.1
      game.camDist = 2.6
      game.input.use = true
    })
    await w(260)
    await D(() => {
      game.camYaw += 0.5
    })
    await w(120)
    await shot(id)
    await D(() => {
      game.camYaw -= 1.2
    })
  }
  ok('cinco armas usadas', await D(() => game.state.d.armas.rifle === 9 && game.state.d.armas.escopeta === 9))
  await p.click('#bBag')
  await w(300)
  await shot('mochila')
  await p.locator('.opt', { hasText: 'Rifle' }).click()
  await w(300)
  ok('se guarda', await D(() => game.state.d.mano === null && document.querySelector('#bUse').hidden))
  const v = await D(() => {
    game.state.d.hambre = game.state.d.energia = 100
    game.input.corre = true
    game.input.my = 1
    for (let i = 0; i < 30; i++) game.step(0.033, false)
    const v = game.speed
    game.input.my = 0
    game.input.corre = false
    return v
  })
  ok(`correr con el botón (${v.toFixed(1)} m/s)`, v > 4.5)
  if (mal.length) throw new Error(mal.join(' | '))
}
