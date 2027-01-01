import { comprueba } from './lib.mjs'
/** Presentación de la portada en ordenador y tableta: encuadre, planos a su tiempo, calidad que baja sola y aviso sin gráficos 3D. */
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  const mide = () =>
    p.evaluate(() => {
      const r = q => document.querySelector(q).getBoundingClientRect(),
        [t, s, g] = ['#home .nom', '#home .sitio', '#home .go'].map(r),
        pisa = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
        dentro = a => a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight
      return {
        entero: dentro(t) && dentro(s) && dentro(g),
        libre: !pisa(t, s) && !pisa(t, g) && !pisa(s, g),
        ancho: Math.round(t.width),
        menu: Math.round(g.width),
      }
    })
  const rotulo = () => p.evaluate(() => document.querySelector('#home .sitio').textContent)
  const cambia = async de => {
    await p.waitForFunction(q => document.querySelector('#home .sitio').textContent !== q, de, { timeout: 30000 })
    return Date.now()
  }
  await p.setViewportSize({ width: 1366, height: 768 })
  await p.waitForSelector('[data-k=info]')
  await p.waitForFunction(() => document.querySelector('#home .sitio').textContent)
  await p.waitForTimeout(1500)
  let m = await mide()
  await shot('ordenador')
  ok('ordenador: título, rótulo y menú enteros y sin pisarse', m.entero && m.libre && m.ancho > 400 && m.menu === 420, JSON.stringify(m))

  // equipo lento: calidad alta sin tarjeta gráfica. Los planos duran lo suyo y la calidad baja sola
  await p.evaluate(() => {
    game.pedida = false
    game.setQuality(2)
  })
  const a = await rotulo(),
    t1 = await cambia(a),
    b = await rotulo(),
    t2 = await cambia(b),
    c = await rotulo(),
    dura = { Borràs: 9, 'La Bauma': 8, 'El Burés': 9, 'El Vilar': 8 }[b] ?? 11,
    real = (t2 - t1) / 1000
  ok('los planos se suceden', a !== b && b !== c, [a, b, c].join(' > '))
  ok('cada plano dura lo previsto aunque se dibuje despacio', Math.abs(real - dura) < 3, `${b}: ${real.toFixed(1)} s de ${dura}`)
  const q = await p.evaluate(() => game.quality)
  ok('la calidad baja sola en la portada', q < 2, 'calidad ' + q)
  await p.evaluate(() => ((game.pedida = true), game.setQuality(0)))

  await p.setViewportSize({ width: 820, height: 1180 })
  await p.waitForTimeout(1200)
  m = await mide()
  await shot('tableta')
  ok('tableta de pie: título, rótulo y menú enteros y sin pisarse', m.entero && m.libre && m.ancho > 560, JSON.stringify(m))
  await p.setViewportSize({ width: 1280, height: 550 })
  await p.waitForTimeout(800)
  m = await mide()
  ok('ventana baja de ordenador: nada se pisa', m.entero && m.libre, JSON.stringify(m))
  await p.setViewportSize({ width: 844, height: 390 })
  await p.waitForTimeout(800)
  m = await mide()
  ok('móvil tumbado: sigue como estaba', m.entero && m.libre && m.menu === 380, JSON.stringify(m))

  // sin gráficos 3D la carga no se queda esperando: lo dice
  const otro = await p.context().browser().newContext(),
    o = await otro.newPage()
  await o.addInitScript(() => {
    const de = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (t, ...r) {
      return /webgl/.test(t) ? null : de.call(this, t, ...r)
    }
  })
  await o.goto(p.url())
  const aviso = await o
    .waitForSelector('#boot.mal', { timeout: 30000 })
    .then(() => o.textContent('#bootmsg'))
    .catch(() => '')
  await o.waitForTimeout(2500)
  const sigue = await o.textContent('#bootmsg').catch(() => '')
  ok('sin gráficos 3D lo avisa y el aviso se queda', /gráficos 3D/.test(aviso) && sigue === aviso, sigue)
  await otro.close()
  fin()
}
