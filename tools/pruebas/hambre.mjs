// Hambre, energía, mochila, bonÀrea, estanco y centro médico.
import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = f => p.evaluate(f)
  const boton = async t => {
    await p.waitForFunction(t => document.querySelector('#act').textContent.includes(t) && !document.querySelector('#act').hidden, t, {
      timeout: 5000,
    })
    await p.click('#act')
  }
  const elige = async t => {
    await p.locator('#sheet:not([hidden]) .opt', { hasText: t }).first().click()
    await p.waitForTimeout(250)
  }
  ok('empieza con 100 €', await D(() => game.state.d.money === 100))
  // bonÀrea: se ve lo que se compra
  await D(() => {
    game.state.d.money = 200
    game.state.d.hambre = 28
    at('bonarea', 1.5)
  })
  await boton('bonÀrea')
  await p.waitForFunction(() => game.room && game.mode === 'walk')
  await p.waitForTimeout(500)
  await D(() => {
    game.x = 4.2
    game.z = -4.3
    game.yaw = game.camYaw = Math.PI
    game.camPitch = 0.55
  })
  await p.waitForTimeout(900)
  await D(() => {
    game.camPitch = 0.75
  })
  await p.waitForTimeout(500)
  await shot('pescado')
  await boton('pescado')
  await p.waitForTimeout(300)
  await shot('mostrador')
  await elige('Merluza')
  await elige('Gambas')
  await elige('Seguir mirando')
  await D(() => {
    game.x = -4.2
    game.z = -4.3
  })
  await p.waitForTimeout(900)
  await shot('carne')
  await boton('carne')
  await elige('Butifarra')
  await elige('Seguir mirando')
  await D(() => {
    game.x = 4.4
    game.z = 5
    game.yaw = game.camYaw = Math.PI
  })
  await p.waitForTimeout(700)
  await shot('cesto')
  ok('el cesto se llena', await D(() => game.room.items.cesto.children.length === 4))
  await boton('caja')
  await p.waitForTimeout(300)
  await shot('caja')
  await elige('Pagar')
  const h0 = await D(() => game.state.d.hambre)
  await p.click('#bBag')
  await p.waitForTimeout(300)
  await shot('mochila')
  await elige('Butifarra')
  ok('comer sacia', (await D(() => game.state.d.hambre)) > h0 + 30)
  ok('se gasta', await D(() => !game.state.d.bag.botifarra && !!game.state.d.bag.lluc))
  await D(() => game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  // estanco
  await D(() => at('estanc', 9))
  await p.waitForTimeout(700)
  await shot('estanco-calle')
  await D(() => at('estanc', 1.2))
  await boton('Riera')
  await p.waitForFunction(() => game.room && game.mode === 'walk')
  await D(() => {
    game.z = 0.2
    game.x = -0.4
  })
  await p.waitForTimeout(900)
  await shot('estanco')
  await boton('Comprar tabaco')
  await elige('Cajetilla')
  const e0 = await D(() => game.state.d.energia)
  await p.click('#bBag')
  await elige('Cigarrillos')
  ok('fumar resta energía', (await D(() => game.state.d.energia)) < e0 - 5)
  await D(() => {
    game.x = -4.2
    game.z = 0
  })
  await boton('Pan y despensa')
  await elige('Pan')
  ok('Riera vende comestibles', await D(() => !!game.state.d.bag.pa))
  await D(() => game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  // pescadería
  await D(() => at('peixos', 1.2))
  await boton('Peixos 92')
  await p.waitForFunction(() => game.room && game.mode === 'walk')
  await D(() => {
    game.x = 0
    game.z = 0
  })
  await p.waitForTimeout(700)
  await shot('peixos')
  await boton('Comprar pescado')
  await elige('Sard')
  ok('Peixos 92 vende pescado', await D(() => !!game.state.d.bag.sardines))
  await D(() => game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  // tienda del final de la calle
  await D(() => at('queviures', 1.2))
  await boton('Entrar en la tienda')
  await p.waitForFunction(() => game.room && game.mode === 'walk')
  await p.waitForTimeout(700)
  await shot('queviures')
  await D(() => {
    game.x = 0
    game.z = 1.4
  })
  await boton('Fruta')
  await elige('Manzanas')
  ok('la tienda del final vende fruta', await D(() => !!game.state.d.bag.pomes))
  await D(() => game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  // centro médico
  await D(() => {
    at('cap', 1)
    game.state.d.energia = 20
  })
  await p.waitForTimeout(400)
  await shot('cap-calle')
  await boton('centro médico')
  await p.waitForFunction(() => game.room && game.mode === 'walk')
  await D(() => {
    game.x = -2.6
    game.z = -0.4
  })
  await p.waitForTimeout(900)
  await shot('cap')
  await boton('doctora')
  await elige('Descansar')
  await p.waitForFunction(() => game.state.d.energia >= 99)
  ok('el centro médico repone', true)
  await D(() => game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk')
  // marcha lenta y muerte
  const paso = h =>
      p.evaluate(h => {
        game.state.d.hambre = h
        game.state.d.energia = 100
        game.input.my = 1
        for (let i = 0; i < 40; i++) game.step(0.033, false)
        const v = game.speed
        game.input.my = 0
        return v
      }, h),
    a = await paso(100),
    b = await paso(5)
  ok(`con hambre se va más lento (${a.toFixed(2)} y ${b.toFixed(2)} m/s)`, b < a * 0.8)
  await D(() => {
    game.state.d.energia = 0
  })
  await p.waitForFunction(() => game.ui.open, null, { timeout: 9000 })
  ok(
    'sin energía, empieza otra vez junto al centro médico con 20 €',
    await D(() => game.near('cap') < 25 && Math.round(game.state.d.energia) === 60 && game.state.d.money === 20),
  )
  if (mal.length) throw new Error(mal.join(' | '))
}
