// Escala de dinero: ropa, casa, alcaldía y aviso de cada peldaño.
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
    w = ms => p.waitForTimeout(ms),
    pulsa = async t => {
      await p.locator('#sheet:not([hidden]) .opt', { hasText: t }).first().click()
      await w(300)
    }
  await D(() => {
    game.state.d.hour = 11
    game.state.d.money = 5200
    at('taller', 6, 0)
  })
  ok(
    'avisa',
    await p
      .waitForFunction(() => game.state.d.avisos?.length > 0, null, { timeout: 15000 })
      .then(
        () => true,
        () => false,
      ),
  )
  const T = await D(() => ({ ...game.expuesto.tienda }))
  ok('la tienda tiene puerta', T.x !== 0)
  await D(t => tp(t.x, t.z, Math.PI, 0.2), T)
  await w(800)
  ok('se ofrece ropa', (await D(() => label())) === 'Entrar en la tienda de ropa')
  await D(() => {
    act()
  })
  await p.waitForFunction(() => game.room?.kind === 'ropa', null, { timeout: 15000 })
  await D(async () => void (await import('/src/systems/probador.ts')).probador(game, 'top'))
  await p.waitForSelector('#probador')
  for (const [tab, t] of [
    ['top', 'Sudadera negra'],
    ['bottom', 'Vaqueros'],
    ['shoes', 'Zapatillas blancas'],
  ]) {
    await p.locator(`#probador [data-tab="${tab}"]`).click()
    await p.locator('#probador .perchas button', { hasText: t }).first().click()
    await p.locator('#probador .big').click()
  }
  await shot('tienda')
  await p.locator('#probador [data-sal]').click()
  ok('ropero', await D(() => game.state.d.ropero.length === 3 && game.state.d.look.marca.t === 'NIKE'))
  await D(() => {
    game.act.leave()
  })
  await w(1200)
  await D(() => tp(-20, -136.5, Math.PI, 0.16))
  await w(1500)
  await shot('casa')
  await D(() => tp(-20, -142.2, Math.PI, 0.2))
  await w(800)
  ok('casa en venta', (await D(() => label())) === 'Casa en venta')
  await D(() => {
    act()
  })
  await w(400)
  await pulsa('Comprar la casa')
  await shot('comprada')
  await pulsa('Entrar a verla')
  await w(1500)
  ok('dentro', await D(() => game.room?.kind === 'casa'))
  await D(() => {
    game.camPitch = 0.45
  })
  await w(600)
  await shot('salon')
  await D(() => {
    game.x = 3.6
    game.z = -2.6
    game.yaw = game.camYaw = Math.PI
  })
  await w(700)
  ok('nevera', (await D(() => label())) === 'Abrir la nevera')
  await shot('nevera')
  await D(() => {
    game.state.d.hambre = 20
    act()
  })
  await w(400)
  await pulsa('Tabla de quesos')
  ok('come', await D(() => game.state.d.hambre > 60))
  await D(() => {
    game.x = 4.4
    game.z = 1
    game.yaw = game.camYaw = 0
  })
  await w(600)
  await D(() => {
    act()
  })
  await w(900)
  await shot('jacuzzi')
  ok('sentado', await D(() => game.mode === 'sit'))
  await D(() => {
    act()
  })
  await w(500)
  await D(() => {
    game.x = 1.4
    game.z = 2.9
  })
  await w(500)
  const dia = await D(() => game.state.d.day)
  await D(() => {
    act()
  })
  await w(1600)
  ok('duerme', await D(d => game.state.d.day === d + 1 && Math.round(game.state.d.hour) === 8, dia))
  await D(() => game.act.leave())
  await w(900)
  await D(async () => {
    game.state.d.money = 9500
    game.state.d.fines = 80
    game.state.d.hour = 10 // el Ajuntament abre a las 9
    const q = game.map.place('ajuntament')
    await game.act.enter(q, q.kind)
    game.x = 5.2
    game.z = -1.2
    game.yaw = game.camYaw = Math.PI
  })
  await w(700)
  ok('urna', (await D(() => label())) === 'Mesa de candidaturas')
  await shot('urna')
  await D(() => {
    act()
  })
  await w(400)
  await pulsa('Presentar')
  await shot('alcaldia')
  await pulsa('Celebrarlo')
  ok(
    'sin multas ni estrellas',
    await D(() => {
      game.state.addWanted(3)
      return game.state.d.fines === 0 && game.state.d.wanted === 0
    }),
  )
  await D(() => {
    game.act.leave()
  })
  await w(900)
  await D(() => {
    game.act.menu()
  })
  await w(400)
  await pulsa('Tu escala')
  await shot('escala')
  if (mal.length) throw new Error(mal.join(' | '))
}
