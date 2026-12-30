import { comprueba, start, go } from './lib.mjs'
const card = async (p, i) => {
  console.log('  carta:', (await p.$$eval('#sheet:not([hidden]) .opt', e => e.map(q => q.textContent))).join(' | '))
  await p.locator('.opt').nth(i).click()
  await p.waitForTimeout(500)
}
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  const M = () =>
    p
      .evaluate(() => ({ m: game.state.d.money, bolsa: Object.keys(game.state.d.bag).length, fuel: game.car && +game.car.fuel.toFixed(0) }))
      .then(q => (console.log(JSON.stringify(q)), q))
  await go(p, () => {
    game.state.d.money = 200
    at('bonarea', 1.5)
  })
  await p.click('#act')
  await p.waitForTimeout(1700)
  await go(p, () => {
    game.x = 0.75
    game.z = -6.4
  })
  await p.click('#act')
  await p.waitForTimeout(400)
  await card(p, 0)
  await card(p, 3)
  await go(p, () => {
    game.x = -0.2
    game.z = 4.8
  })
  await shot('bonarea')
  await p.click('#act')
  await p.waitForTimeout(400)
  await card(p, 0)
  const pagado = await M()
  ok('paga en la caja', pagado.m < 200, pagado.m)
  ok('se lleva la compra', pagado.bolsa > 0)
  await p.waitForTimeout(500)
  await go(p, () => {
    game.z = game.room.d / 2 - 0.8
    game.x = game.room.start.x
  })
  await p.click('#act')
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  await go(p, () => {
    const m = game.mine
    tp(m.x + 2, m.z, 0)
  })
  await p.waitForFunction(() => label() === 'Subir a tu coche')
  await p.evaluate(() => {
    act()
  })
  await p.waitForFunction(() => game.car)
  await go(p, () => {
    const g = game,
      q = g.map.place('benzinera'),
      r = g.map.nearestRoad(q.x + q.nx * 6, q.z + q.nz * 6)
    g.car.set(r.x, r.z, r.dir, g.map)
    g.car.fuel = 20
  })
  await p.click('#act')
  await p.waitForTimeout(500)
  await card(p, 0)
  await p.waitForTimeout(500)
  const lleno = await M()
  ok('llena el depósito', lleno.fuel >= 59, lleno.fuel)
  ok('paga la gasolina', lleno.m < pagado.m, lleno.m)
  await shot('gasolina')
  fin()
}
