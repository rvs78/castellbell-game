// Helicóptero: compra, despegue, vuelo, límite y aterrizaje. También la Yamaha TZR.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 11
    game.state.d.hitos = ['ropa', 'tzr', 'casa', 'alcaldia']
    game.state.d.money = 18500
    tp(-45, -164.4, Math.PI, 0.2)
  })
  await w(4500)
  await shot('helipuerto')
  ok('se vende', (await D(() => label())) === 'Mirar el helicóptero')
  await D(() => {
    act()
  })
  await p.locator('.opt.main').click()
  await w(700)
  ok('es tuyo', await D(() => game.state.d.hitos.includes('helicoptero')))
  await D(() => tp(-42.4, -170, -1.57, 0.2))
  await w(700)
  ok('se pilota', (await D(() => label())) === 'Pilotar el helicóptero')
  await D(() => {
    act()
  })
  await p.waitForSelector('#sheet:not([hidden]) .opt.main')
  ok('instrucciones', /rotor/.test(await p.locator('#sheet').textContent()))
  await p.locator('.opt.main').click()
  await p.waitForSelector('.vuelo')
  await p.keyboard.down('Space')
  await w(5500)
  await p.keyboard.up('Space')
  const alto = await D(() => game.y - game.map.terrain(game.x, game.z))
  ok('sube', alto > 12)
  console.log('altura', alto)
  await shot('vuelo')
  await p.getByRole('button', { name: 'Pausa e instrucciones' }).click()
  await w(300)
  const parado = await D(() => game.y)
  await w(700)
  ok('se pausa', parado === (await D(() => game.y)))
  await shot('pausa')
  await p.keyboard.press('Escape')
  await w(300)
  ok('sigue en vuelo', await D(() => game.mode === 'busy' && game.fondo === 'llobregat' && !!document.querySelector('.vuelo')))
  await p.keyboard.down('ArrowUp')
  await w(4000)
  await shot('pueblo')
  await p.keyboard.up('ArrowUp')
  ok('avanza', await D(() => Math.hypot(game.x + 45, game.z + 170) > 25))
  await w(1800)
  // aterriza en un llano conocido
  await p.keyboard.down('KeyG')
  const fin = Date.now() + 22000
  while (Date.now() < fin && (await p.locator('.vuelo .sec:not(.ayuda):disabled').count())) await w(300)
  await p.keyboard.up('KeyG')
  ok('aterriza', !(await p.locator('.vuelo .sec:not(.ayuda):disabled').count()))
  await shot('aterrizado')
  if (await p.locator('.vuelo .sec:not(.ayuda):not(:disabled)').count()) {
    await p.locator('.vuelo .sec:not(.ayuda)').click()
    await w(700)
    ok('a pie', await D(() => game.mode === 'walk'))
  }
  await D(async () => {
    const s = game.state.d
    s.dos = { id: 'tzr', color: '#b3202a', health: 100, fuel: 60 }
    const q = game.map.place('taller')
    at('taller', 5, 0)
    game.bringCar(q, 'dos')
  })
  await w(900)
  for (const [n, a] of [
    ['tzr-lado', 1.57],
    ['tzr-frente', 0.5],
  ]) {
    await D(a => {
      const d = game.dos
      const y = d.yaw + a
      game.x = d.x + Math.sin(y) * 1.2
      game.z = d.z + Math.cos(y) * 1.2
      game.yaw = game.camYaw = y + Math.PI
      game.camPitch = 0.12
      game.me.root.visible = false
      const V = game.cam.position.constructor
      game.fija = [new V(d.x + Math.sin(y) * 2.5, d.y + 1, d.z + Math.cos(y) * 2.5), new V(d.x, d.y + 0.55, d.z)]
    }, a)
    await w(900)
    await shot(n)
  }
  if (mal.length) throw new Error(mal.join(' | '))
}
