// Pesca en su escena: lance con fuerza, picada, pelea con la caña, cesta y caña buena.
import { start, ligero } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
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
  await D(() => void act())
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await foto('ficha')
  await p.getByRole('button', { name: /Empezar a pescar/ }).click()
  await p.waitForFunction(() => game.expuesto.pesca?.fase === 'lance', null, { timeout: 20000 })
  await w(1500)
  await foto('orilla')
  const c = await D(() => ({ ...game.r.info.render }))
  ok('coste', c.calls < 120 && c.triangles < 350000)
  console.log('llamadas', c.calls, 'triángulos', c.triangles)
  const shot = await ligero(p, foto)
  // quien juega: mantiene «Lanzar», clava al picar y dosifica la tensión con la caña al lado contrario
  await D(() => {
    window.auto = () => {
      const x = game.expuesto.pesca,
        t = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, bubbles: true }))
      window.pescador = { visto: {}, para: false, n: 0 }
      const q = window.pescador
      let antes = ''
      q.id = setInterval(() => {
        if (!game.expuesto.pesca || q.para || game.ui.open) return
        const f = x.fase
        q.visto[f] = 1
        if (f !== antes) {
          for (const k of ['KeyE', 'KeyA', 'KeyD']) t(k, false)
          antes = f
          q.t = performance.now()
        }
        const s = performance.now() - q.t
        if (f === 'lance') t('KeyE', s > 150 && s < 900)
        else if (f === 'pica') t('KeyE', s > 80)
        else if (f === 'pelea') {
          const l = x.lucha
          if (l.tension > 66) t('KeyE', false)
          else if (l.tension < 45) t('KeyE', true)
          t('KeyA', l.lado > 0)
          t('KeyD', l.lado < 0)
        }
      }, 30)
    }
    auto()
  })
  const llega = f => p.waitForFunction(f => game.expuesto.pesca?.fase === f, f, { timeout: 40000 })
  await llega('espera')
  await shot('espera')
  await llega('pelea')
  await w(900)
  await shot('pelea')
  await p.waitForSelector('#sheet:not([hidden]) .opt', { timeout: 45000 })
  await shot('captura')
  const n0 = await D(() => game.state.d.pesca.total)
  await p.getByRole('button', { name: /A la cesta/ }).click()
  await w(300)
  ok('va a la cesta', (await D(() => game.state.d.pesca.total)) === n0 + 1)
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
  await p.waitForSelector('#sheet:not([hidden]) .opt', { timeout: 45000 })
  await p.getByRole('button', { name: /A la cesta/ }).click()
  await w(500)
  ok('caña buena', await D(() => game.state.d.pesca.buena))
  await p.getByRole('button', { name: 'Estrenarla' }).click()
  await D(() => clearInterval(pescador.id))
  await p.getByRole('button', { name: 'Salir' }).click()
  await p.waitForFunction(() => !document.querySelector('.escenario'), null, { timeout: 8000 })
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await shot('venta')
  const m = await D(() => game.state.d.money)
  await p.locator('.opt').first().click()
  await w(400)
  ok('se cobra', (await D(() => game.state.d.money)) > m + 5)
  ok('cesta vacía', await D(() => !game.state.d.pesca.cesta.length && game.mode === 'walk'))
  if (mal.length) throw new Error(mal.join(' | '))
}
