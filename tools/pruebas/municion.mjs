// Cajas de munición: en los mapas, al cogerlas, llenas al día siguiente y sin gastarse con todo lleno; menú y entrar en un local.
import { comprueba, ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto),
    { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    const d = game.state.d
    d.hour = 12
    d.armas = { pistola: 0, rifle: 35 }
    d.bag.pedra = 0
    window.junto = () => {
      const c = game.ui.cajas[0],
        r = game.map.nearestRoad(c.x, c.z),
        l = Math.hypot(r.x - c.x, r.z - c.z)
      tp(c.x + ((r.x - c.x) / l) * 1.6, c.z + ((r.z - c.z) / l) * 1.6, 0, 0.45)
      game.yaw = game.camYaw = Math.atan2(c.x - game.x, c.z - game.z) + 0.5
    }
    junto()
  })
  await w(700)
  ok('dieciséis cajas', await D(() => game.ui.cajas.length === 16 && game.ui.cajas.every(c => c.llena)))
  await shot('caja')
  await p.waitForFunction(() => label() === 'Coger munición', null, { timeout: 8000 })
  await p.click('#act')
  await p.waitForFunction(() => game.state.d.armas.pistola === 24, null, { timeout: 8000 })
  ok('un lote para cada arma, sin pasar del máximo', await D(() => game.state.d.armas.rifle === 40 && game.state.d.bag.pedra === 3))
  await w(600)
  ok('queda vacía', await D(() => !game.ui.cajas[0].llena && label() !== 'Coger munición'))
  await shot('vacia')
  await D(() => game.openMap())
  await w(300)
  await foto('mapa')
  await p.click('#mapview button')
  await D(() => {
    game.state.d.day++
    game.state.d.armas = { pistola: 90, rifle: 40 }
    game.state.d.bag.pedra = 12
    junto()
  })
  await p.waitForFunction(() => label() === 'Coger munición', null, { timeout: 8000 })
  await p.click('#act')
  await w(500)
  ok('al día siguiente está llena, y con todo lleno no se gasta', await D(() => game.ui.cajas[0].llena))
  // menú: la caja más cercana queda como destino
  await D(() => {
    const r = game.map.nearestRoad(-42, 9)
    tp(r.x, r.z)
    game.act.menu()
  })
  await p.locator('.opt', { hasText: 'Armas y objetos' }).click()
  await w(300)
  await foto('menu')
  await p.locator('.opt', { hasText: 'Caja de munición' }).click()
  await w(300)
  ok('el menú la marca', await D(() => game.target?.name === 'Munición'))
  // en un local no se apunta
  await D(() => {
    game.state.d.mano = 'pistola'
    at('lacova', 1.5)
  })
  await w(900)
  ok('en la calle, vista de tirador', await D(() => game.tirador))
  await D(() => void game.act.enter(game.map.place('lacova'), 'bar'))
  await p.waitForFunction(() => game.room, null, { timeout: 15000 })
  await w(700)
  ok('en un local, no', await D(() => !game.tirador && game.me.root.visible && document.querySelector('#muni').hidden))
  await shot('local')
  fin()
}
