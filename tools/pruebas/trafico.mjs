import { comprueba, start } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  const w = ms => p.waitForTimeout(ms)
  await p.evaluate(() => {
    at('lacova', 6)
    window.busca = () => {
      const l = game.life.parked
        .filter(v => v.m.f)
        .map(v => [v, Math.hypot(v.x - game.x, v.z - game.z)])
        .sort((a, b) => a[1] - b[1])[0][0]
      const [s, c] = l.dir
      tp(l.x + s * 4.5 + c * 3, l.z + c * 4.5 - s * 3, 0, 0.15)
      game.camYaw = Math.atan2(l.x - game.x, l.z - game.z)
    }
  })
  await p.waitForFunction(() => game.life.parked.some(v => v.m.f))
  await p.evaluate(() => busca())
  await w(1800)
  await shot('aparcado')
  await p.waitForFunction(() => game.life.cars.some(c => c.v.m.f && c.v.v > 1))
  await p.evaluate(() => {
    const c = game.life.cars.find(c => c.v.m.f && c.v.v > 1)
    const [s, k] = c.v.dir
    tp(c.v.x + s * 9 + k * 3, c.v.z + k * 9 - s * 3, 0, 0.1)
    game.camYaw = Math.atan2(c.v.x - game.x, c.v.z - game.z)
  })
  await w(700)
  await shot('trafico')
  const ids = await p.evaluate(() => game.life.all().map(v => v.m.id))
  ok('hay modelos variados', new Set(ids).size >= 5, ids.join())
  ok('hay coches en marcha', await p.evaluate(() => game.life.cars.some(c => c.v.v > 1)))
  await p.evaluate(() => {
    at('lacova', 6)
    game.enterCar(game.mine)
    game.dentro = true
    game.lente()
  })
  await w(1500)
  await shot('cabina')
  await p.evaluate(() => {
    game.vista()
    game.cambia()
  })
  await w(1200)
  await shot('retro')
  fin()
}
