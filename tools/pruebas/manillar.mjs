import { comprueba, start } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  const w = ms => p.waitForTimeout(ms)
  await p.evaluate(() => {
    document.querySelector('#debug').style.display = 'none'
    document.querySelector('#toasts').style.display = 'none'
  })
  for (const id of ['sh', 'naked', 'electrica', 'patin']) {
    await p.evaluate(id => {
      if (game.car) game.exitCar(true)
      game.state.d.dos = { id, color: '#1c5a69', health: 90, fuel: 40 }
      at('ajuntament', 9)
      game.bringCar(undefined, 'dos')
      game.enterCar(game.dos)
      if (!game.dentro) game.vista()
      game.car.v = 5
      game.input.gas = 1
    }, id)
    await w(700)
    await shot(id)
    ok(id + ': en marcha y desde el manillar', await p.evaluate(() => game.car.v > 1 && game.dentro && !!game.me.apoyo))
    await p.evaluate(() => {
      game.input.gas = 0
    })
  }
  fin()
}
