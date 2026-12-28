// Tercera cerveza, tragaperras en todos los bares y las dos recreativas del Jackpot.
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
  const entra = async id => {
      await D(async id => {
        if (game.room) await game.act.leave()
        const q = game.map.places.find(p => p.id === id)
        await game.act.enter(q, q.kind)
      }, id)
      await w(700)
    },
    ve = async (id, yaw) => {
      await D(
        ([id, yaw]) => {
          const s = game.room.spots.find(s => s.id === id)
          game.x = s.x
          game.z = s.z
          game.yaw = game.camYaw = yaw
          game.camPitch = 0.25
        },
        [id, yaw],
      )
      await w(500)
    }
  const sin = await D(() => {
    const L = game.map.places.filter(p => p.kind === 'bar')
    return L.map(p => p.id)
  })
  console.log(sin.length, 'bares')
  await entra('lacova')
  await ve('slot', Math.PI / 2)
  ok('tragaperras en La Cova', (await D(() => label())) === 'Jugar a la tragaperras')
  await shot('cova')
  await ve('order', Math.PI)
  for (let i = 0; i < 3; i++) {
    await D(() => {
      act()
    })
    await p.waitForSelector('#sheet:not([hidden]) .opt')
    await p.locator('.opt', { hasText: 'Caña' }).click()
    await w(350)
  }
  await w(3800)
  ok('borracho dos minutos', await D(() => game.state.d.copas.ebrio > 100 && game.ebrio > 0.9))
  await D(() => game.act.leave())
  await w(900)
  await D(() => at('lacova', 9, 3))
  await w(500)
  await shot('borracho')
  await D(() => {
    game.state.d.suave = true
  })
  await w(300)
  await shot('reducido')
  await D(() => {
    game.state.d.copas.ebrio = 0.2
  })
  await w(900)
  ok('se pasa', await D(() => game.ebrio === 0 && document.querySelector('.ebrio').textContent === ''))
  await entra('jackpot')
  await ve('naves', Math.PI / 2)
  await shot('muebles')
  await ve('slot', Math.PI)
  await shot('rodillos-sala')
  await D(() => {
    game.state.d.money = 50
    act()
  })
  await p.waitForSelector('.maquina')
  await p.keyboard.press('Space')
  await w(700)
  await shot('girando')
  await w(1500)
  ok('la tirada se resuelve', /Premio|Nada/.test(await p.locator('.maquina p').textContent()))
  await p.locator('.apuestas button').nth(2).click()
  await p.locator('.maquina .sec').click()
  await w(200)
  ok('sale andando', await D(() => game.mode === 'walk'))
  for (const [id, tecla] of [
    ['naves', 'Space'],
    ['saltos', 'KeyD'],
  ]) {
    await ve(id, Math.PI / 2)
    await D(() => {
      act()
    })
    await p.waitForSelector('#sheet:not([hidden]) .opt.main')
    await p.locator('.opt.main').click()
    await p.waitForSelector('.arcade canvas')
    await p.keyboard.down(tecla)
    await w(1500)
    await shot(id)
    await p.keyboard.up(tecla)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#sheet:not([hidden]) .opt')
    ok(`${id} anota la partida`, (await p.locator('.card p').first().textContent()).includes('puntos'))
    await p.locator('.opt').last().click()
    await w(200)
  }
  if (mal.length) throw new Error(mal.join(' | '))
}
