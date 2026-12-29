import { comprueba, start, go } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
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
  ok('se ve desde dentro', await p.evaluate(() => game.dentro))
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
  // se mide al coger velocidad: después puede tocar algo aparcado detrás
  const atras = await p
    .waitForFunction(() => game.car.v < -0.5)
    .then(
      () => true,
      () => false,
    )
  await shot('atras')
  const sesion = await p.evaluate(() => {
    game.input.gas = 0
    return game.audio.sesion
  })
  ok('va marcha atrás', atras)
  ok('la radio tiene emisora', sesion !== undefined, sesion)
  await p.evaluate(() => {
    game.exitCar(true)
    tp(-586, -836, -0.7)
  })
  await w(2500)
  await shot('ferrari')
  fin()
}
