import { start, go } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const w = ms => p.waitForTimeout(ms)
  await p.evaluate(() => {
    at('lacova', 6)
    game.enterCar(game.mine)
  })
  await w(2500)
  await shot('fuera')
  await p.evaluate(() => game.vista())
  await w(2000)
  await shot('dentro')
  await p.evaluate(() => {
    document.querySelector('#rDial').click()
  })
  await w(500)
  await shot('emisoras')
  await p.evaluate(() => {
    document.querySelectorAll('#emisoras button')[2].click()
    game.cambia()
  })
  await w(1500)
  await shot('retro')
  await p.evaluate(() => {
    game.vista()
    game.input.gas = 1
  })
  await w(1800)
  await shot('atras')
  console.log(
    await p.evaluate(() => {
      const v = game.car.v
      game.input.gas = 0
      return 'v ' + v.toFixed(2) + ' ' + game.audio.sesion
    }),
  )
  await p.evaluate(() => {
    game.exitCar(true)
    tp(-586, -836, -0.7)
  })
  await w(2500)
  await shot('ferrari')
}
