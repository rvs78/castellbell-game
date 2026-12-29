// Baile de fiesta mayor: ficha, pasos a tiempo, fallos, resultado y propina.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(async f => {
    game.state.d.day = 1
    game.state.d.hour = 21.5
    const { x, z } = (await import(f)).SQUARES.festa
    tp(x, z + 4, 0, 0.2)
  }, '/src/places/exterior.ts')
  await w(900)
  ok('se ofrece', (await D(() => label())) === 'Bailar')
  await D(() => void act())
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await foto('ficha')
  await p.getByRole('button', { name: /Baile de plaza/ }).click()
  await p.waitForFunction(() => game.expuesto.baile, null, { timeout: 20000 })
  await w(1500)
  await foto('plaza')
  const c = await D(() => ({ ...game.r.info.render }))
  console.log('llamadas', c.calls, 'triángulos', c.triangles)
  ok('coste', c.calls < 150 && c.triangles < 400000)
  const shot = await ligero(p, foto)
  // pausa: se repasan las instrucciones, Escape vuelve al juego y la música vuelve a encajar
  await p.getByRole('button', { name: 'Pausa e instrucciones' }).click()
  await w(200)
  const s0 = await D(() => game.expuesto.baile.s)
  await w(900)
  ok('se pausa', s0 === (await D(() => game.expuesto.baile.s)) && /silueta/.test(await p.locator('#sheet').textContent()))
  await p.keyboard.press('Escape')
  await w(700)
  const error = await D(() => game.expuesto.baile?.error)
  console.log('error con la música', error)
  ok('sigue y al compás', error !== undefined && error !== null && Math.abs(error) < 0.12)
  // baila sola: pisa cada nota cuando toca, menos las diez últimas
  await D(() => {
    const L = game.expuesto.baile.b.notas
    const fin = L.length - 10
    window.auto = setInterval(() => {
      const q = game.expuesto.baile
      if (!q) return clearInterval(window.auto)
      L.forEach((n, i) => {
        if (!n.e && !n.ya && i < fin && q.s >= n.t * q.b.corchea - 0.01) {
          n.ya = true
          q.pulsa(n.d)
        }
      })
    }, 8)
  })
  await p.waitForFunction(() => game.expuesto.baile?.b.combo >= 6, null, { timeout: 25000 })
  await shot('pasos')
  // el botón de la pantalla también cuenta
  const antes = await D(() => game.state.d.money)
  await p.waitForFunction(() => !game.expuesto.baile, null, { timeout: 60000 })
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await shot('final')
  const r = await D(() => ({ m: game.state.d.money, b: game.state.d.record?.baile }))
  console.log(await p.locator('#sheet').textContent())
  ok('precisión alta', r.b > 60 && r.b < 100)
  ok('propina', r.m > antes && r.m <= antes + 15)
  await p.locator('.opt').last().click()
  await w(300)
  ok('vuelve a la fiesta', await D(() => game.mode === 'walk' && !game.escenario && !document.querySelector('.escenario')))
  if (mal.length) throw new Error(mal.join(' | '))
}
