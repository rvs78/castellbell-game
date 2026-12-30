// Horarios, cesto del bonÀrea, salida sin pagar, sirena y música de los locales.
import { start, ligero } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto),
    mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    boton = async t => {
      await p.waitForFunction(t => !document.querySelector('#act').hidden && document.querySelector('#act').textContent.includes(t), t, {
        timeout: 8000,
      })
      await p.click('#act')
    },
    opcion = async t => {
      await p.locator('#sheet .opt', { hasText: t }).first().click()
      await w(350)
    },
    dentro = () => p.waitForFunction(() => game.room && game.mode === 'walk', null, { timeout: 9000 }),
    fuera = () => p.waitForFunction(() => !game.room && game.mode === 'walk' && !game.act.busy, null, { timeout: 9000 }),
    sirena = () => D(() => !!game.audio.si)
  // cerrado de noche y espera hasta la apertura
  await D(() => {
    game.state.d.money = 200
    game.state.d.hour = 21
    at('bonarea', 1.5)
  })
  await boton('bonÀrea: cerrado')
  await w(400)
  await shot('cerrado')
  await opcion('Esperar a que abra')
  await p.waitForFunction(() => game.state.d.hour >= 9 && game.state.d.hour < 9.2, null, { timeout: 9000 })
  ok('espera hasta el día siguiente', await D(() => game.state.d.day === 2))
  for (const [id, h, dia, si] of [
    ['lacova', 23, 2, true],
    ['lacova', 1, 2, false],
    ['estanc', 12, 3, false],
    ['ajuntament', 20.5, 4, false],
    ['cap', 3, 3, true],
  ]) {
    await D(
      ([id, h, dia]) => {
        game.state.d.hour = h
        game.state.d.day = dia
        at(id, 1.5)
      },
      [id, h, dia],
    )
    await w(900)
    ok(`${id} a las ${h} h del día ${dia}: ${si ? 'abierto' : 'cerrado'}`, (await D(() => label() ?? '')).includes('cerrado') !== si)
  }
  // domingo por la mañana, con la policía detrás
  await D(() => {
    game.state.d.day = 3
    game.state.d.hour = 11
    at('bonarea', 1.5)
    game.state.d.wanted = 1
    game.state.d.heat = 1
    game.audio.siren(0.5)
  })
  await boton('Comprar en bonÀrea')
  await dentro()
  await w(300)
  ok('la sirena calla dentro', !(await sirena()))
  ok('suena el hilo musical', await D(() => game.audio.synth > game.audio.ctx.currentTime))
  ok('el cesto está a la vista', await p.isVisible('#bCesta'))
  await D(() => {
    game.state.d.wanted = game.state.d.heat = 0
    game.x = -0.3
    game.z = -2.9
  })
  await boton('Pan y despensa')
  await w(300)
  await opcion('Pan de payés')
  await opcion('Galletas')
  await opcion('Seguir mirando')
  await shot('cesto')
  await p.click('#bCesta')
  await w(300)
  await shot('lista')
  await p.locator('.cuenta li[data-k=pa] button[data-n="1"]').click()
  await w(400)
  ok('añade otra unidad', (await D(() => document.querySelector('.cuenta output').textContent)) === '2')
  await opcion('Ir a pagar')
  await p.waitForSelector('#sheet:not([hidden]) h2', { timeout: 5000 })
  await w(500)
  await shot('caja')
  ok('está en caja', (await D(() => document.querySelector('#sheet h2').textContent)) === 'Caja')
  await opcion('Pagar')
  ok(
    'pagado y en la mochila',
    await D(() => game.state.d.bag.pa === 2 && game.state.d.bag.galetes === 1 && Math.abs(game.state.d.money - 193.3) < 0.01),
  )
  // la caja responde también desde el lado de los pasillos
  await D(() => {
    game.x = -0.2
    game.z = 3.3
  })
  await w(500)
  ok('caja desde los pasillos', (await D(() => label())) === 'Pagar en caja')
  // salir sin pagar
  await D(() => {
    game.x = -2.7
    game.z = -0.2
  })
  await boton('Fruta y bebidas')
  await w(300)
  await opcion('Manzanas')
  await opcion('Seguir mirando')
  await D(() => {
    game.x = game.room.start.x
    game.z = game.room.d / 2 - 0.8
  })
  await boton('Salir a la calle')
  await w(400)
  await shot('aviso')
  await opcion('Salir sin pagar')
  await fuera()
  // irse sin pagar cuenta como un robo; la policía acude al cuarto
  ok('salir sin pagar cuenta como un robo', await D(() => game.state.d.wanted === 0 && game.state.d.bag.pomes === 1))
  await D(() => {
    for (let i = 0; i < 3; i++) game.state.falta('robos')
  })
  ok('el cuarto trae a la policía', await D(() => game.state.d.wanted === 1))
  // cierre con alguien dentro
  await D(() => {
    game.state.d.wanted = game.state.d.heat = 0
    game.state.d.hour = 14.9
    at('bonarea', 1.5)
  })
  await boton('Comprar en bonÀrea')
  await dentro()
  await p.waitForFunction(() => document.querySelector('#toasts').textContent.includes('cierra a las 15:00'), null, { timeout: 5000 })
  await D(() => {
    game.act.cart.pa = 1
    game.state.d.hour = 15.001
  })
  await fuera()
  ok('al cerrar no es robo', await D(() => game.state.d.wanted === 0 && game.state.d.bag.pa === 2))
  // la sirena no se queda sonando con una ficha abierta
  await D(() => {
    game.audio.siren(0.5)
    void game.ui.card('Prueba', '')
  })
  await w(300)
  ok('la sirena calla en pausa', !(await sirena()))
  if (mal.length) throw new Error(mal.join(' | '))
}
