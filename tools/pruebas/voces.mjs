/** Los vecinos hablan con su voz: calle, encargo, bar, música más baja y silencio al cerrar. */
import { start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const D = (f, a) => p.evaluate(f, a),
    o = {}
  await D(() => {
    const A = game.audio,
      di = A.di.bind(A)
    window.dichas = []
    A.di = k => (dichas.push(k), di(k))
    window.suena = () => !!A.habla
  })
  const espera = f =>
    p.waitForFunction(f, null, { timeout: 15000 }).then(
      () => true,
      () => false,
    )
  // un vecino de la calle, con nombre y voz de su sexo
  await espera(() => game.life.peds.length > 3)
  o.calle = await D(() => {
    const q = game.life.peds.filter(q => q.a.id && !/Child/.test(q.a.id))
    game.act.talk(q[0].name, q[0].a)
    return /Female/.test(q[0].a.id) === /^vecina/.test(dichas.at(-1))
  })
  o.suena = await espera(() => suena())
  o.musicaBaja = await D(() => game.audio.music.gain.value < game.audio.volume.music * 0.5)
  await foto('calle')
  o.acaba = await espera(() => !suena())
  o.musicaVuelve = await D(() => Math.abs(game.audio.music.gain.value - game.audio.volume.music) < 0.01)
  // la barra de un bar: suena al abrir la carta y calla al cerrarla
  await D(async () => {
    const l = game.map.place('lacova')
    await game.act.enter(l, l.kind)
    void game.act.order('lacova', 'La Cova', [{ id: 'cafe', name: 'Café', price: 1 }])
  })
  o.barra = (await D(() => dichas.at(-1))).startsWith('barra-') && (await espera(() => suena()))
  await p.locator('#sheet .opt:last-child').click()
  o.calla = await D(() => !suena())
  // sin volumen no se descarga nada
  o.muda = await D(async () => {
    game.audio.setVolume({ ...game.audio.volume, voz: 0 })
    const n = performance.getEntriesByType('resource').filter(r => /voces\//.test(r.name)).length
    game.ui.say('Toni', '¿Bolsa? Gracias, ¡que vaya bien!', 'toni')
    await new Promise(r => setTimeout(r, 600))
    return !suena() && performance.getEntriesByType('resource').filter(r => /voces\//.test(r.name)).length === n
  })
  await D(() => void game.act.settings())
  await foto('ajustes')
  console.log(o)
}
