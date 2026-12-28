// Fútbol: porra, asiento, segunda pantalla y cobro.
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
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 12
    tp(84, -262, 2.6, 0.25)
  })
  await w(1500)
  await shot('campo')
  ok(
    'el césped es llano',
    await D(() => {
      const h = []
      for (const [x, z] of [
        [56, -291],
        [30, -330],
        [100, -290],
        [10, -290],
        [85, -250],
      ])
        h.push(game.map.terrain(x, z))
      return Math.max(...h) - Math.min(...h) < 0.3
    }),
  )
  await D(() => {
    const q = game.map.place('futbol')
    tp(q.x + q.nx, q.z + q.nz, 0, 0.3)
  })
  await p.waitForFunction(() => label() === 'Ver el partido', null, { timeout: 9000 })
  await D(() => {
    act()
  })
  await p.locator('.opt').nth(1).click()
  await p.locator('.opt').nth(1).click()
  await p.waitForSelector('.partido canvas')
  ok('cobra la porra', await D(() => game.state.d.money === 80))
  await w(2500)
  await shot('grada')
  await p.locator('.partido .cam').click()
  await w(1500)
  await shot('cerca')
  await D(async () => {
    const q = game.expuesto.partido
    q.goles = [3, 0]
    q.parte = 2
    q.t = 74
  })
  await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 25000 })
  ok('paga el acierto', await D(() => game.state.d.money === 120))
  ok('deja a la persona fuera de la grada', await D(() => !game.map.blocked(game.x, game.z, 0.3, game.y + 0.4)))
  if (mal.length) throw new Error(mal.join(' | '))
}
