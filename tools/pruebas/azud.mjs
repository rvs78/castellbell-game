/** Zona de prueba del azud: viaje desde el menú, tarima, muro, agua a dos niveles, efectos en marcha y coste. */
import { start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const D = (f, a) => p.evaluate(f, a),
    o = {}
  await D(() => void game.act.menu())
  await p.getByText('Zona de prueba: el azud').click()
  await D(() => {
    game.azud.monta(game)
    game.state.d.hour = 9
  })
  await p.waitForFunction(() => game.azud.agua?.visible && game.particulas.vivas > 20)
  o.enLaTarima = await D(() => Math.abs(game.y - 130.62) < 0.1 && game.mode === 'walk')
  o.montada = await D(() => game.azud.group.children.length > 10 && game.azud.agua.visible)
  o.bruma = await D(() => game.particulas.vivas > 20)
  o.sinNaN = await D(() =>
    game.azud.group.children.every(m =>
      ['position', 'normal'].every(k => !m.geometry.attributes[k] || m.geometry.attributes[k].array.every(Number.isFinite)),
    ),
  )
  // la barandilla aguanta un empujón largo hacia el agua
  o.barandilla = await D(() => {
    for (let i = 0; i < 200; i++) {
      game.yaw = Math.PI
      const q = game.map.blocked(257, game.z - 0.05, 0.3, game.y)
      if (q) return true
      game.z -= 0.05
      if (game.z < 263) return false
    }
    return false
  })
  o.muro = await D(() => {
    // `tp` se aparta de los sólidos, y el muro lo es: se coloca encima a mano
    Object.assign(game, { x: 230.9, z: 224, y: 131 })
    for (let i = 0; i < 54; i++) game.step(1 / 60)
    return game.y > 130 && game.y < 130.7 && Math.hypot(game.x - 230.9, game.z - 224) < 0.5
  })
  o.dosNiveles = await D(() => game.map.water(224, 225) - game.map.water(238, 224) > 2)
  o.nadaAbajo = await D(() => {
    Object.assign(game, { x: 256, z: 232, y: 127 })
    for (let i = 0; i < 90; i++) game.step(1 / 60)
    return game.y < 128 && game.y > 125
  })
  await D(() => game.act.alAzud())
  for (const q of [0, 1]) {
    await D(q => game.setQuality(q), q)
    await p.waitForTimeout(1500)
    o['reflejo' + q] = await D(q => game.azud.aqui && (q === 0 || !!game.reflejo.rt), q)
  }
  await foto('azud')
  console.log(o)
  const fallos = Object.keys(o).filter(k => !o[k])
  if (fallos.length) throw new Error(fallos.join(', '))
}
