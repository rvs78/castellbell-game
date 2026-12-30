// Pintadas: compra de espráis, primera pared con estrella, detención y premio a la quinta.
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
    { width: W, height: H } = p.viewportSize()
  const ve = i =>
    D(i => {
      const [x, z, nx, nz] = game.expuesto.paredes[i]
      tp(x + nx * 1.5, z + nz * 1.5, Math.atan2(-nx, -nz), 0.1)
    }, i)
  const pinta = async () => {
    await p.waitForFunction(() => label() === 'Pintar la pared', null, { timeout: 9000 })
    await D(() => {
      act()
    })
    await p.locator('.opt.main').click()
    await p.waitForSelector('.lienzo')
    await w(350)
    for (const [c, y] of [
      [0, 0.4],
      [1, 0.48],
      [3, 0.56],
    ]) {
      await p.locator('.paleta button').nth(c).click()
      await p.mouse.move(W * 0.3, H * y)
      await p.mouse.down()
      for (let i = 0; i <= 10; i++) await p.mouse.move(W * (0.3 + i * 0.04), H * (y + Math.sin(i * 0.9) * 0.05))
      await p.mouse.up()
    }
    await w(120)
  }
  await D(() => {
    game.state.d.hour = 12
    tp(32.1 - 0.243 * 1.8 + 0.97 * 4.2, 26.7 + 0.97 * 1.8 + 0.243 * 4.2, 3, 0.1)
  })
  await p.waitForFunction(() => label() === 'Hablar con Dani', null, { timeout: 9000 })
  await shot('dani')
  await D(() => {
    act()
  })
  await p.locator('.opt').nth(1).click()
  // el botón de acción descansa 0,45 s al cerrar una ficha
  await w(700)
  await D(() => {
    act()
  })
  await p.waitForSelector('.opt')
  await p.locator('.opt').nth(1).click()
  await w(300)
  ok('compra seis juegos', await D(() => game.state.d.bag.esprai === 6 && game.state.d.money === 60))
  await ve(0)
  await pinta()
  await shot('pared')
  ok('la primera trae estrella', await D(() => game.state.d.wanted === 1))
  await p.locator('.pintar .sec').click()
  await w(300)
  ok(
    'cuenta y se guarda',
    await D(() => game.state.d.racha.length === 1 && Object.values(game.state.d.pintadas)[0].startsWith('data:image')),
  )
  await D(() => {
    game.state.bust()
    game.state.d.wanted = 0
  })
  ok('la detención borra la racha', await D(() => game.state.d.racha.length === 0))
  await D(() => {
    game.state.d.racha = ['p6', 'p7', 'p8', 'p9']
    game.state.d.money = 0
  })
  await ve(2)
  await pinta()
  await p.locator('.pintar .sec').click()
  await w(400)
  ok('la quinta paga 500 €', await D(() => game.state.d.money === 500 && game.state.d.racha.length === 0 && game.mode === 'walk'))
  await shot('premio')
  if (mal.length) throw new Error(mal.join(' | '))
}
