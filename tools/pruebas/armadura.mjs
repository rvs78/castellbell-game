// Armadura: garaje, rayos, destrozos, vuelo, inmunidad, valla del límite y final secreto.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto),
    mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    L = t => p.waitForFunction(t => label() === t, t, { timeout: 9000 })
  await D(() => {
    game.state.d.hour = 12
    const G = { x: -153.9, z: -68.95, nx: 0.15, nz: 0.989 }
    tp(G.x + G.nx * 2.4 - 0.6, G.z + G.nz * 2.4, Math.atan2(-G.nx, -G.nz), 0.12)
  })
  await p.waitForFunction(() => game.expuesto.garaje)
  await w(500)
  await shot('garaje')
  await D(() => {
    tp(-153.9 - 0.55 * 0.989 + 0.15 * 1.2, -68.95 + 0.55 * 0.15 + 1.2, Math.PI, 0.12)
  })
  await L('Levantar la persiana')
  await D(() => {
    act()
  })
  await L('Mirar la armadura')
  await shot('dentro')
  await D(() => {
    act()
  })
  await p.waitForSelector('.opt.main')
  await p.locator('.opt.main').click()
  await w(300)
  ok('se la pone', await D(() => game.inmune && game.state.d.armadura))
  await D(() => {
    tp(-20, 20, 2.4, 0.15)
  })
  await w(500)
  await D(() => {
    game.camYaw = game.yaw + 2.6
    game.camPitch = 0.05
  })
  await shot('traje')
  const c = await D(() => {
    const v = game.life.parked
      .filter(v => v.root.visible)
      .sort((a, b) => Math.hypot(a.x - game.x, a.z - game.z) - Math.hypot(b.x - game.x, b.z - game.z))[0]
    if (!v) return null
    window.V = v
    tp(v.x + 9, v.z, -Math.PI / 2, 0.15)
    return Math.hypot(v.x - game.x, v.z - game.z)
  })
  console.log('coche a', c)
  await p.locator('.rayo').dispatchEvent('pointerdown')
  await p.waitForFunction(() => window.V.health === 0, null, { timeout: 8000 }).catch(() => {})
  await p.locator('.rayo').dispatchEvent('pointerup')
  await shot('explosion')
  ok('destroza un coche', await D(() => V.health === 0))
  const y0 = await D(() => game.y)
  await p.locator('.vuela').dispatchEvent('pointerdown')
  await p.waitForFunction(y => game.y > y + 6, y0, { timeout: 9000 }).catch(() => {})
  await shot('vuelo')
  ok('vuela', await D(y => game.y > y + 5, y0))
  await p.locator('.vuela').dispatchEvent('pointerup')
  await p.waitForFunction(() => !game.air, null, { timeout: 15000 })
  await D(() => {
    game.derriba(5, 0)
  })
  ok('inmune', await D(() => game.mode === 'walk'))
  await D(() => {
    const m = game.map
    let q
    for (let z = -400; z < 400 && !q; z += 10) {
      const x = m.x0 + 16 + 14,
        y = m.terrain(x, z)
      if (Math.abs(y - m.terrain(x - 12, z)) < 1.5 && m.waterLevelAt(x, z) === null && !m.blocked(x, z, 2, y + 0.4)) q = [x, z]
    }
    tp(q[0], q[1], -Math.PI / 2, 0.1)
  })
  await w(400)
  await p.locator('.rayo').dispatchEvent('pointerdown')
  await p.waitForSelector('.final', { timeout: 15000 })
  await w(700)
  await shot('secreto')
  ok('final secreto', await D(() => game.state.d.truco && /Rubén te felicita/.test(document.querySelector('.final').textContent)))
  await p.locator('.final .si').click()
  await w(300)
  await D(() => {
    document.querySelector('.quita').click()
  })
  ok('se la quita', await D(() => !game.inmune && !document.querySelector('.traje')))
  if (mal.length) throw new Error(mal.join(' | '))
}
