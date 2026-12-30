import { comprueba, start } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  const w = ms => p.waitForTimeout(ms)
  await p.evaluate(() => {
    document.querySelector('#debug').style.display = 'none'
    game.state.d.money = 3000
    at('taller', 4)
    void game.act.garage(game.map.place('taller'))
  })
  await w(700)
  await p.evaluate(() => [...document.querySelectorAll('.opt')].find(b => /una moto/.test(b.textContent)).click())
  await w(600)
  await shot('tienda')
  await p.evaluate(() => [...document.querySelectorAll('.opt')].find(b => /MT-07/.test(b.textContent)).click())
  await w(500)
  const [moto, dinero, coche] = await p.evaluate(() => [game.dos.m.name, game.state.d.money, game.mine.m.name])
  ok('compra la moto', moto === 'Yamaha MT-07', moto)
  ok('la paga', dinero === 400, dinero)
  ok('conserva el coche', !!coche, coche)
  await p.evaluate(() => {
    at('lacova', 6)
    game.bringCar(undefined, 'dos')
    game.enterCar(game.dos)
    if (!game.dentro) game.vista()
    game.car.v = 6
  })
  await w(500)
  await shot('primera')
  const cae = await p.evaluate(() => {
    game.vista()
    game.cae(game.car, 9)
    return game.mode
  })
  ok('se cae', cae === 'busy', cae)
  await w(900)
  await shot('caida')
  await p.waitForFunction(() => game.mode === 'walk' && game.me.pose === 'idle')
  const d = await p.evaluate(() => {
    game.save()
    const d = JSON.parse(localStorage.getItem('castellbell.v1'))
    return { modo: game.mode, pose: game.me.pose, escala: game.me.root.scale.x, apoyo: !!game.me.apoyo, dos: d.dos?.id, car: d.car?.id }
  })
  ok('se levanta', d.modo === 'walk' && d.pose === 'idle' && !d.apoyo && d.escala === 1, JSON.stringify(d))
  ok('queda guardada', d.dos === 'naked' && !!d.car)
  await shot('despues')
  console.log(
    await p.evaluate(() => {
      game.me.body.update(0.016)
      const b = game.me.body
      return JSON.stringify(b.a.scene.position)
    }),
  )
  fin()
}
