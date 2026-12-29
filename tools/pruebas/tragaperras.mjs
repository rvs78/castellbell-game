// Tragaperras: tirada, premio forzado, avances, retención y cuentas claras.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms),
    voz = () => D(() => document.querySelector('.escenario > p').textContent),
    dinero = () => D(() => game.state.d.money),
    tirar = p.locator('.escenario .accion'),
    /** Pulsa y espera a que paren los tambores. */
    tira = async () => {
      await p.keyboard.press('Space')
      await w(300)
      await p.waitForFunction(() => document.querySelector('.escenario > p').textContent, null, { timeout: 15000 })
      await w(200)
    }
  await D(async () => {
    game.state.d.hour = 11
    const q = game.map.places.find(p => p.id === 'jackpot')
    await game.act.enter(q, q.kind)
    const s = game.room.spots.find(s => s.id === 'slot')
    game.x = s.x
    game.z = s.z
  })
  await w(600)
  ok('se ofrece', (await D(() => label())) === 'Jugar a la tragaperras')
  await D(() => void act())
  await p.waitForSelector('#sheet:not([hidden]) .opt')
  await foto('ficha')
  await p.locator('.opt.main').click()
  await p.waitForFunction(() => game.expuesto.tragaperras, null, { timeout: 15000 })
  await w(1500)
  await foto('maquina')
  const c = await D(() => ({ ...game.r.info.render }))
  console.log('llamadas', c.calls, 'triángulos', c.triangles)
  ok('coste', c.calls < 90 && c.triangles < 150000)
  const shot = await ligero(p, foto)
  // tres sietes, apostando 5 €
  await p.getByRole('button', { name: '5 €' }).click()
  let antes = await dinero()
  await D(() => {
    const m = game.expuesto.tragaperras
    m.tira0 = m.tira
    m.tira = () => {
      m.pos = [7, 11, 5]
      m.avances = 0
      m.ofrece = false
      return 1000
    }
  })
  await tira()
  await shot('premio')
  ok('tres sietes', /sietes/.test(await voz()))
  ok('línea de sietes', await D(() => game.expuesto.tragaperras.linea.every(f => f === 'siete')))
  ok('paga 200 veces', (await dinero()) === antes - 5 + 1000)
  // un avance deja tres cerezas
  await p.getByRole('button', { name: '1 €' }).click()
  antes = await dinero()
  await D(() => {
    const m = game.expuesto.tragaperras
    m.tira = () => {
      m.pos = [0, 1, 5]
      m.avances = 2
      return 0
    }
  })
  await tira()
  await shot('avances')
  ok('ofrece avances', /2 avances/.test(await voz()))
  await p.locator('.tres button').nth(2).click()
  await w(900)
  ok('gasta uno', await D(() => game.expuesto.tragaperras.avances <= 1 && game.expuesto.tragaperras.pos[2] === 6))
  // retener conserva el tambor
  await D(() => {
    const m = game.expuesto.tragaperras
    m.avances = 0
    m.tira = () => {
      m.pos = [4, 9, 2]
      m.ofrece = true
      return 0
    }
  })
  await tira()
  await p.locator('.tres button').nth(0).click()
  await shot('retener')
  await D(() => (game.expuesto.tragaperras.tira = game.expuesto.tragaperras.tira0))
  await tira()
  ok('tambor retenido', await D(() => game.expuesto.tragaperras.pos[0] === 4))
  await D(() => (game.state.d.money = 0))
  await w(200)
  ok('sin dinero no deja', await tirar.isDisabled())
  await p.getByRole('button', { name: 'Salir' }).click()
  await p.waitForFunction(() => !document.querySelector('.escenario'), null, { timeout: 8000 })
  ok('vuelve al bar', await D(() => game.mode === 'walk' && !!game.room && game.me.root.visible))
  if (mal.length) throw new Error(mal.join(' | '))
}
