import { start } from './lib.mjs'
export default async (p, shot) => {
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
  console.log(await p.evaluate(() => JSON.stringify([game.dos.m.name, game.state.d.money, game.state.d.dos, game.mine.m.name])))
  await p.evaluate(() => {
    at('lacova', 6)
    game.bringCar(undefined, 'dos')
    game.enterCar(game.dos)
    if (!game.dentro) game.vista()
    game.car.v = 6
  })
  await w(500)
  await shot('primera')
  console.log(
    await p.evaluate(() => {
      game.vista()
      game.cae(game.car, 9)
      return game.mode
    }),
  )
  await w(900)
  await shot('caida')
  await w(3500)
  console.log(
    await p.evaluate(() => {
      game.save()
      const d = JSON.parse(localStorage.getItem('castellbell.v1'))
      return JSON.stringify([game.mode, game.me.pose, game.me.root.scale.x, !!game.me.apoyo, d.dos, d.car.id])
    }),
  )
  await shot('despues')
  console.log(
    await p.evaluate(() => {
      game.me.body.update(0.016)
      const b = game.me.body
      return JSON.stringify(b.a.scene.position)
    }),
  )
}
