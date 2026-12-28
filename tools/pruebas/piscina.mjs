// Piscina: bañistas en horario de apertura y conversación.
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
    ve = (u, v, y) =>
      D(
        ([u, v, y]) => {
          const R = game.ext.poolBox,
            c = Math.cos(R.a),
            s = Math.sin(R.a)
          tp(R.x + u * c + v * s, R.z - u * s + v * c, y + R.a, 0.15)
        },
        [u, v, y],
      )
  await D(() => {
    game.state.d.hour = 13
    game.paid = true
  })
  await ve(-21, 26, 2.3)
  await w(1500)
  await shot('general')
  await ve(-12.6, 5.2, 1.4)
  await p.waitForFunction(() => label() === 'Hablar', null, { timeout: 9000 })
  ok('se puede hablar', true)
  await shot('borde')
  const gente = () =>
    D(() => {
      let n = 0
      game.scene.traverseVisible(o => {
        if (o.userData.banistas) n++
      })
      return n
    })
  ok('hay gente de día', (await gente()) === 1)
  await D(() => {
    game.state.d.hour = 21.5
  })
  await w(900)
  ok('de noche no queda nadie', (await gente()) === 0)
  if (mal.length) throw new Error(mal.join(' | '))
}
