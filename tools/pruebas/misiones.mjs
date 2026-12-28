// Encargos: diálogo, búsqueda, entrega, propuestas y final del juego.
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
    opt = i => p.locator('.opt').nth(i).click(),
    L = t => p.waitForFunction(t => label() === t, t, { timeout: 9000 })
  await p.waitForFunction(() => game.expuesto.vecinos)
  const va = id =>
    D(id => {
      const v = game.expuesto.vecinos.find(q => q.e.id === id),
        s = Math.sin(v.yaw),
        c = Math.cos(v.yaw)
      game.state.d.hour = 12
      tp(v.x + s * 1.6, v.z + c * 1.6, Math.atan2(-s, -c), 0.1)
    }, id)
  await va('claus')
  await L('Hablar con Roser')
  await shot('vecina')
  await D(() => {
    act()
  })
  await p.waitForSelector('.opt')
  await shot('dialogo')
  await opt(1)
  await opt(1)
  await p.waitForTimeout(300)
  ok('acepta y regatea', await D(() => game.state.d.encargos.activo?.extra === 15 && game.mode === 'walk'))
  await p.waitForFunction(() => game.expuesto.cosa)
  await D(() => {
    const c = game.expuesto.cosa
    tp(c.x, c.z + 1.2, Math.PI, 0.3)
  })
  await L('Recoger')
  await shot('objeto')
  await D(() => {
    act()
  })
  await p.waitForFunction(() => game.state.d.encargos.activo.n === 1)
  const m = await D(() => game.state.d.money)
  await va('claus')
  await L('Entregar a Roser')
  await D(() => {
    act()
  })
  await p.waitForSelector('.opt')
  await opt(1)
  await p.waitForTimeout(200)
  await opt(0)
  await p.waitForTimeout(300)
  ok('cobra 60 €', await D(m => game.state.d.money === m + 60 && game.state.d.encargos.hechos.length === 1, m))
  await D(() => {
    game.state.d.encargos.hechos = game.expuesto.vecinos
      .map(v => v.e.id)
      .filter(i => i !== 'barra')
      .slice(0, 9)
    game.state.d.bag.pa = 2
  })
  await va('barra')
  await L('Hablar con Antonio')
  await D(() => {
    act()
  })
  await p.waitForSelector('.opt')
  await opt(1)
  await opt(0)
  await L('Entregar a Antonio')
  await D(() => {
    act()
  })
  await p.waitForSelector('.opt')
  await opt(0)
  await p.waitForTimeout(200)
  await opt(0)
  await p.waitForSelector('.final')
  await p.waitForTimeout(900)
  await shot('final')
  ok('el décimo encargo termina el juego', await D(() => game.state.d.fin && !game.state.d.bag.pa))
  await p.locator('.final .si').click()
  ok('se puede seguir', await D(() => game.mode === 'walk' && !game.ui.open))
  if (mal.length) throw new Error(mal.join(' | '))
}
