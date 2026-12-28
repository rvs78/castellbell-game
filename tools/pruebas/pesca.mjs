// Pesca completa: lance, picada, tensión, cesta y caña buena.
import { start } from './lib.mjs'
export default async (p, foto0) => {
  await start(p)
  await p.evaluate(() => {
    game.r0 = game.post.render
    game.post.render = () => {}
  })
  const shot = async n => {
    await p.evaluate(() => {
      game.post.render = game.r0
    })
    await p.waitForTimeout(110)
    await foto0(n)
    await p.evaluate(() => {
      game.post.render = () => {}
    })
  } // sin dibujar entre capturas va más rápido
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  const sitio = await D(() => {
    const m = game.map,
      L = m.raw.water.line
    let b = null
    for (let i = 0; i < L.length; i += 2)
      for (let a = 0; a < 6.28; a += 0.2)
        for (let r = 6; r < 45; r += 1.5) {
          const x = L[i] + Math.sin(a) * r,
            z = L[i + 1] + Math.cos(a) * r,
            n = m.waterLevelAt(x, z),
            y = m.terrain(x, z)
          if (n === null || m.classAt(x, z) === 4 || y < n + 0.1 || y > n + 2.2 || !m.inside(x, z, 40) || m.blocked(x, z, 0.6, y + 0.4))
            continue
          const yaw = Math.atan2(L[i] - x, L[i + 1] - z)
          if (![3, 5, 7, 9].every(d => m.classAt(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d) === 4)) continue
          const d = Math.hypot(x, z)
          if (!b || d < b.d) b = { x, z, yaw, d }
          break
        }
    if (!b) return null
    game.state.d.hour = 11
    tp(b.x, b.z, b.yaw, 0.3)
    return b
  })
  console.log('orilla', JSON.stringify(sitio))
  await w(900)
  ok('se ofrece pescar', (await D(() => label()))?.includes('Pescar'))
  await D(() => {
    let s = 5
    window.R0 = Math.random
    act()
  })
  await p.waitForSelector('.pesca')
  await w(900)
  await shot('orilla')
  // jugador automático: espera la picada y dosifica la tensión
  const una = async foto => {
    const n = await D(() => game.state.d.pesca.total)
    let clavado = false,
      vista = false
    for (let i = 0; i < 700; i++) {
      const t = await D(() => [
        document.querySelector('.pesca p')?.textContent ?? '',
        document.querySelector('.pesca .big')?.textContent,
        parseFloat(document.querySelector('.tension i')?.style.width || 0),
        game.state.d.pesca.total,
      ])
      if (t[3] > n) return true
      const tecla = k => p.keyboard[k]('KeyE')
      if (t[1] === 'Lanzar' && t[0].startsWith('Mira')) {
        await p.keyboard.up('KeyE')
        await p.keyboard.press('KeyE')
        clavado = false
      } else if (t[0].startsWith('¡Pica')) {
        if (foto) await shot('pica')
        await p.keyboard.press('KeyE')
        clavado = true
      } else if (t[1] === 'Recoger') {
        await tecla(t[2] > 66 ? 'up' : 'down')
        if (foto && !vista && i > 5 && t[2] > 40) {
          vista = true
          await shot('pelea')
        }
      }
      await w(45)
    }
    return false
  }
  ok('primera captura', await una(true))
  await p.keyboard.up('KeyE')
  await w(500)
  await shot('cesta')
  await D(() => {
    const q = game.state.d.pesca
    q.total = 4
    q.cesta = [
      { e: 1, kg: 1.2 },
      { e: 2, kg: 3 },
      { e: 0, kg: 0.1 },
      { e: 1, kg: 0.8 },
    ]
  })
  ok('quinta captura', await una(false))
  await p.keyboard.up('KeyE')
  await w(1700)
  ok('caña buena', await D(() => game.state.d.pesca.buena))
  await p.locator('.pesca .sec').click()
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await shot('venta')
  const m = await D(() => game.state.d.money)
  await p.locator('.opt').first().click()
  await w(400)
  ok('se cobra', (await D(() => game.state.d.money)) > m + 5)
  ok('cesta vacía', await D(() => !game.state.d.pesca.cesta.length && game.mode === 'walk' && !document.querySelector('.pesca')))
  if (mal.length) throw new Error(mal.join(' | '))
}
