// Pádel por parejas: ficha, saque cargado, peloteo automático, final y vuelta al pueblo.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 11
    const q = game.map.places.find(l => l.id === 'padel')
    tp(q.x + q.nx * 0.6, q.z + q.nz * 0.6, Math.atan2(q.nx, q.nz) + Math.PI, 0.3)
  })
  await w(900)
  await foto('lugar')
  ok('se ofrece', (await D(() => label())) === 'Jugar a pádel')
  await D(() => void act())
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await foto('ficha')
  const antes = await D(() => game.state.d.money)
  await p.getByRole('button', { name: /Nivel domingo/ }).click()
  await p.waitForFunction(() => game.expuesto.padel?.fase === 'saque' && document.querySelector('.escenario'), null, { timeout: 20000 })
  await w(2500)
  await foto('saque')
  const c = await D(() => ({ ...game.r.info.render }))
  console.log('llamadas', c.calls, 'triángulos', c.triangles)
  ok('coste', c.calls < 150 && c.triangles < 400000)
  const shot = await ligero(p, foto)
  // quien juega: saca a media fuerza y golpea cuando la bola entra en su alcance
  await D(() => {
    const t = (k, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: k, bubbles: true }))
    window.visto = new Set()
    let listo = false
    window.auto = setInterval(() => {
      const P = game.expuesto.padel
      if (!P || game.ui.open) return
      visto.add(P.fase + P.K.texto)
      const y = P.J[0]
      if (P.fase === 'saque' && !P.quien) t('Space', P.f < 0.45)
      else if (P.b.de > 0 && P.b.x < 0 && P.turno === 0 && Math.hypot(P.b.x - y.x, P.b.z - y.z) < 1.5) {
        t('Space', !listo)
        listo = true
      } else {
        listo = false
        t('Space', false)
      }
    }, 25)
  })
  await p.waitForFunction(() => game.expuesto.padel?.golpes >= 3, null, { timeout: 30000 })
  await shot('peloteo')
  await p.waitForFunction(() => game.expuesto.padel?.K.p.some(q => q), null, { timeout: 40000 })
  await shot('punto')
  ok('se puntúa', true)
  // lo demás ya lo simula Vitest: se adelanta a la última bola
  await D(() => {
    const K = game.expuesto.padel.K
    K.juegos = [1, 0]
    K.p = [3, 0]
  })
  await p.waitForFunction(() => !game.expuesto.padel, null, { timeout: 45000 })
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await shot('final')
  const [m, r] = await D(() => [game.state.d.money, game.state.d.record?.padel ?? 0])
  ok('cobra solo si gana', r ? m === antes - 4 + 12 : m === antes - 4)
  await p.locator('.opt').last().click()
  await w(400)
  ok('vuelve a andar', await D(() => game.mode === 'walk' && !game.escenario && !document.querySelector('.escenario')))
  if (mal.length) throw new Error(mal.join(' | '))
}
