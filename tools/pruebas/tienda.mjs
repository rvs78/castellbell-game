// Tienda de ropa junto al taller: Paula, percheros, probador, compra y cambio de prendas.
import { comprueba, start } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await start(p)
  await D(() => {
    game.state.d.hour = 11
    game.state.d.day = 1
    game.state.d.money = 600
    at('taller', 6, 0)
  })
  await w(800)
  const T = await D(() => ({ ...game.expuesto.tienda }))
  await D(t => tp(t.x, t.z, Math.PI, 0.2), T)
  await p.waitForFunction(() => label() === 'Entrar en la tienda de ropa', null, { timeout: 8000 }).catch(() => {})
  ok('se puede entrar', await D(() => label() === 'Entrar en la tienda de ropa'), await D(() => label()))
  await D(() => void act())
  await p.waitForFunction(() => game.room?.kind === 'ropa', null, { timeout: 15000 })
  ok(
    'atiende Paula',
    await p
      .waitForFunction(() => game.room.guests.some(q => q.name === 'Paula' && q.a.cara !== undefined), null, { timeout: 12000 })
      .then(() => true)
      .catch(() => false),
  )
  await D(() => {
    game.x = 0.6
    game.z = 2.6
    game.yaw = game.camYaw = Math.PI
    game.camPitch = 0.22
  })
  await w(1500)
  await foto('interior')
  await D(() => {
    game.x = -1.5
    game.z = -1.35
    game.yaw = game.camYaw = Math.PI
    game.camPitch = 0.12
    game.me.root.visible = false
  })
  await w(700)
  await foto('paula')
  await D(() => (game.me.root.visible = true))
  ok('mostrador', await D(() => label() === 'Hablar en el mostrador'), await D(() => label()))
  await D(() => void act())
  await p.locator('#sheet:not([hidden]) .opt', { hasText: 'Conjuntos' }).click()
  await p.waitForSelector('#probador')
  await w(1200)
  const antes = await D(() => JSON.stringify(game.state.d.look))
  const n = await p.locator('#probador .perchas button').count()
  ok('hay conjuntos de su talla', n > 1, n)
  await p.locator('#probador .perchas button').first().click()
  await w(2500)
  await foto('probador')
  ok(
    'se ve puesta sin pagar',
    await D(a => JSON.stringify(game.me.look) !== a && game.state.d.money === 600 && JSON.stringify(game.state.d.look) === a, antes),
  )
  await p.locator('#probador [data-sal]').click()
  await w(600)
  ok(
    'lo que no se paga se queda en la tienda',
    await D(a => JSON.stringify(game.state.d.look) === a && game.mode === 'walk' && !document.querySelector('#probador'), antes),
  )
  const abre = s => D(async s => void (await import('/src/systems/probador.ts')).probador(game, s), s)
  await abre('piezas')
  await p.waitForSelector('#probador')
  await p.locator('#probador .perchas button', { hasText: 'Gorra azul' }).click()
  await w(1500)
  await foto('gorra')
  await p.locator('#probador .big').click()
  ok(
    'compra la gorra',
    await D(() => game.state.d.look.gorro === 1 && game.state.d.money === 586 && game.state.d.ropero.includes('gorra-azul')),
  )
  await p.locator('#probador .big', { hasText: 'Quitártela' }).click()
  ok('se la quita', await D(() => !game.state.d.look.gorro && game.state.d.money === 586))
  await p.locator('#probador [data-tab="mias"]').click()
  await p.locator('#probador .perchas button', { hasText: 'Gorra azul' }).click()
  await p.locator('#probador .big', { hasText: 'Ponértela' }).click()
  ok('lo suyo no se paga dos veces', await D(() => game.state.d.look.gorro === 1 && game.state.d.money === 586))
  await D(() => (game.state.d.money = 5))
  await p.locator('#probador [data-tab="shoes"]').click()
  await p.locator('#probador .perchas button').first().click()
  ok('sin dinero no se compra', await p.locator('#probador .big').isDisabled(), await p.locator('#probador .big').textContent())
  // en vertical: el panel no tapa a la persona y los botones son manejables
  await p.setViewportSize({ width: 390, height: 844 })
  await w(1200)
  await foto('vertical')
  const m = await D(() => {
    const L = [...document.querySelectorAll('#probador button')].map(b => b.getBoundingClientRect()).filter(r => r.width)
    return {
      alto: Math.min(...L.map(r => r.height)),
      panel: document.querySelector('#probador .panel').getBoundingClientRect().height,
      ancho: document.querySelector('#probador .body').scrollWidth - document.querySelector('#probador .body').clientWidth,
    }
  })
  ok('botones de 40 px o más y sin desbordar', m.alto >= 40 && m.ancho <= 0 && m.panel < 560, JSON.stringify(m))
  await p.locator('#probador [data-sal]').click()
  await w(400)
  await D(() => game.act.leave())
  await w(1200)
  ok('vuelve a la calle', await D(() => !game.room && game.mode === 'walk'))
  fin()
}
