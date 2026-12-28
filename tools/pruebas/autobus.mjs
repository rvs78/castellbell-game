// Autobús: circula, para, lleva a la persona y cobra el billete.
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
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 12
  })
  await p.waitForFunction(() => game.expuesto.linea)
  const L = await D(async () => {
    const L = game.expuesto.linea
    return {
      n: L.paradas.length,
      orden: L.paradas.every((q, i, l) => !i || q.s > l[i - 1].s),
      cerca: Math.max(...L.paradas.map(q => Math.hypot(q.x - L.en(q.s)[0], q.z - L.en(q.s)[1]))),
      seco: L.paradas.every(q => game.map.classAt(q.x, q.z) !== 4),
      cota: Math.max(
        ...L.l.map((s, i) =>
          i % 5 ? 0 : (([x, z]) => (Math.abs(game.map.classAt(x, z) - 7) > 0 && !game.map.deckAt(x, z) ? 1 : 0))(L.en(s)),
        ),
      ),
    }
  })
  console.log(JSON.stringify(L))
  ok('ocho paradas en orden y junto al recorrido', L.n === 8 && L.orden && L.cerca < 9 && L.seco)
  await D(async () => {
    const L = game.expuesto.linea,
      q = L.paradas[2]
    L.lleva(q, 45)
    tp(q.x, q.z, L.en(q.s)[2] + Math.PI, 0.1)
  })
  await w(900)
  ok('en la parada se puede esperar', (await D(() => label())) === 'Esperar el autobús')
  await p.waitForFunction(() => label() === 'Subir al autobús', null, { timeout: 25000 })
  ok('llega y abre', true)
  await shot('parada')
  await D(() => {
    act()
  })
  await p.locator('.opt').nth(2).click()
  await p.waitForSelector('.viaje')
  await D(async () => {
    game.expuesto.linea.quieto = 0.1
  })
  await w(3500)
  await shot('viaje')
  const a = await D(() => [game.x, game.z])
  await w(1500)
  const b = await D(() => [game.x, game.z])
  ok('avanza con la persona dentro', Math.hypot(a[0] - b[0], a[1] - b[1]) > 2)
  await p.locator('.viaje .cam').click()
  await w(500)
  await shot('ventanilla')
  await p.locator('.viaje .sec').last().click()
  await p.waitForFunction(() => game.mode === 'walk', null, { timeout: 12000 })
  ok(
    'llega a destino y ha pagado',
    await D(
      () =>
        game.state.d.money === 98.5 &&
        Math.hypot(game.x - game.map.place('cap').x, game.z - game.map.place('cap').z) < 90 &&
        game.me.root.visible,
    ),
  )
  if (mal.length) throw new Error(mal.join(' | '))
}
