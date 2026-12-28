// Partido de pádel: pista, saque, peloteo automático y final.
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
    tp(-34, -228, -2.4, 0.3)
  })
  await w(1200)
  await shot('pista')
  await D(() => tp(-44, -236, Math.PI, 0.3))
  await w(900)
  ok('se ofrece', (await D(() => label())) === 'Jugar a pádel')
  await D(() => {
    act()
  })
  await p.locator('.opt.main').click()
  await p.waitForSelector('.padel')
  await w(900)
  await shot('saque')
  // jugador automático: golpea sin parar y se coloca solo
  const fin = Date.now() + 55000
  let n = 0,
    vistos = new Set()
  while (Date.now() < fin && (await p.locator('.padel').count())) {
    await p.keyboard.press(n % 9 === 8 ? 'KeyG' : 'Space')
    n++
    vistos.add(await D(() => document.querySelector('.tanteo strong')?.textContent))
    if (n === 12) await shot('peloteo')
    if (vistos.size === 3)
      await D(() => {
        const K = game.marcador
        if (K && !K.juegos[0]) {
          K.juegos = [2, 0]
          K.p = [3, 0]
        }
      })
    await w(140)
  }
  console.log([...vistos].join(' | '))
  ok('hay varios puntos', vistos.size >= 3)
  if (await p.locator('.padel').count()) await p.locator('.padel .sec').click()
  await w(900)
  if (await p.locator('#sheet:not([hidden]) .opt').count()) {
    await shot('final')
    ok('cobra el premio', await D(() => game.state.d.money === 116 && game.state.d.record.padel === 1))
    await p.locator('.opt').last().click()
  }
  await w(300)
  ok('vuelve a andar', await D(() => game.mode === 'walk' && !game.fija))
  await shot('despues')
  if (mal.length) throw new Error(mal.join(' | '))
}
