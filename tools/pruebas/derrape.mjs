import { comprueba, start } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba()
  await start(p)
  await p.evaluate(() => {
    document.querySelector('#hud').style.opacity = 0
    at('lacova', 6)
    game.enterCar(game.mine)
    for (let i = 0; i < 30; i++) game.me.update(1 / 60)
    game.step = () => {}
    game.state.d.hour = 15
    const v = game.car,
      m = game.map,
      calle = m.nearestRoad(-55, 4)
    game.camera = () => {
      game.cam.position.set(v.x - 6 * Math.sin(v.yaw) + 2 * Math.cos(v.yaw), v.y + 3, v.z - 6 * Math.cos(v.yaw) - 2 * Math.sin(v.yaw))
      game.cam.lookAt(v.x, v.y + 0.35, v.z)
    }
    window.frena = q => {
      game.setQuality(q)
      v.set(calle.x, calle.z, calle.dir, m)
      v.v = 22
      v.steer = 0.55
      const t = performance.now()
      for (let i = 0; i < 30; i++) {
        v.step(1 / 60, { gas: 0, brake: true, steer: 0.82 }, m, [])
        game.derrape.update(1 / 60, v, q, game.particulas)
        game.particulas.update(1 / 60)
      }
      game.x = v.x
      game.z = v.z
      game.y = v.y
      return { tramos: game.derrape.total, humo: game.particulas.vivas, angulo: v.deriva, ms: performance.now() - t }
    }
  })
  for (const q of [0, 1, 2]) {
    const r = await p.evaluate(q => frena(q), q)
    ok('frenada en curva en calidad ' + q, r.angulo > 0.04 && (q ? r.tramos > 6 && r.humo >= 6 : !r.tramos && !r.humo), JSON.stringify(r))
    await p.waitForFunction(() => game.compila === 0)
    await p.waitForTimeout(500)
    await foto('curva' + q)
    const limpio = await p.evaluate(() => {
      game.derrape.update(9, null, game.quality, game.particulas)
      game.particulas.update(9)
      return !game.derrape.malla.visible && game.particulas.vivas === 0
    })
    ok('se disipan sin dejar geometría visible', limpio)
  }
  fin()
}
