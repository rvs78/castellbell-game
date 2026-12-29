import { comprueba, start, go } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  await p.evaluate(() => {
    game.r0 = game.post.render
    game.post.render = () => {}
  })
  await go(p, () => {
    const c = game.mine
    tp(c.x + 2, c.z, 0)
  })
  await p.evaluate(() => {
    act()
  })
  await p.waitForTimeout(800)
  await go(p, () => {
    game.state.d.hour = 22
    const r = game.map.nearestRoad(0, 0)
    game.car.set(r.x, r.z, r.dir, game.map)
    game.state.addWanted(2)
  })
  // un coche patrulla empieza cerca: aquí se prueba la detención; las rutas largas, en persecuciones.mjs
  await p.waitForFunction(() => game.life.cops.length)
  await p.evaluate(() => {
    const G = game.life.graph,
      v = game.life.cops[0].v,
      [x, z] = G.adj
        .map((a, i) => (a.length ? G.pos(i) : [1e6, 0]))
        .filter(q => {
          const d = Math.hypot(q[0] - game.x, q[1] - game.z)
          return d > 18 && d < 60
        })
        .sort((a, b) => Math.hypot(a[0] - game.x, a[1] - game.z) - Math.hypot(b[0] - game.x, b[1] - game.z))[0]
    v.set(x, z, Math.atan2(game.x - x, game.z - z), game.map)
  })
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(1000)
    const q = await p.evaluate(() => [
      game.ui.open,
      game.life.cops.map(c => Math.hypot(c.v.x - game.x, c.v.z - game.z) | 0),
      game.life.officers.length,
    ])
    if (i % 5 === 0 || q[0]) console.log(i + 's', JSON.stringify(q))
    if (q[0]) break
  }
  await p.evaluate(() => {
    game.post.render = game.r0
  })
  await p.waitForTimeout(900)
  await shot('detenido')
  const titulo = await p.textContent('#sheet h2')
  ok('lo detienen', titulo === 'Alto, Guàrdia Municipal', titulo)
  console.log((await p.$$eval('#sheet:not([hidden]) .opt', e => e.map(q => q.textContent))).join(' | '))
  await p.locator('.opt').first().click()
  await p.waitForTimeout(1500)
  const d = await p.evaluate(() => ({ dinero: game.state.d.money, busqueda: game.state.d.wanted, multas: game.state.d.fines }))
  console.log(JSON.stringify(d))
  ok('paga la multa', d.dinero < 100)
  ok('deja de buscarlo', d.busqueda === 0)
  fin()
}
