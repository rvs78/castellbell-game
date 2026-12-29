import { comprueba, start } from './lib.mjs'
export default async (p, shot) => {
  const { ok, fin } = comprueba()
  await start(p)
  const w = ms => p.waitForTimeout(ms),
    ids = (process.env.IDS ?? 'vespa,mtb,patin').split(',')
  await p.evaluate(() => {
    document.querySelector('#hud').style.opacity = 0
    at('lacova', 6)
  })
  for (const id of ids) {
    await p.evaluate(id => {
      if (game.car) game.exitCar(true)
      game.state.d.dos = {
        id,
        color: {
          vespa: '#8fb7a8',
          naked: '#1c3769',
          mtb: '#c8501e',
          patin: '#ff7a1a',
          sh: '#e6e6e2',
          senda: '#c1272d',
          carretera: '#c1272d',
          electrica: '#2d5a46',
        }[id],
        health: 90,
        fuel: 40,
      }
      at('ajuntament', 9)
      game.bringCar(undefined, 'dos')
      game.enterCar(game.dos)
      if (game.dentro) game.vista()
      const v = game.car
      v.v = 5
      v.steer = 0.3
      for (let i = 0; i < 12; i++) game.step(0.016)
      window.st ??= game.step
      game.step = () => {}
      window.cm ??= game.camera
      game.camera = () => {
        const V = game.cam.position
        v.root.updateMatrixWorld()
        V.set(-1.45, 1.35, 1.75)
        v.root.localToWorld(V)
        const t = V.clone().set(0, 0.85, 0.05)
        v.root.localToWorld(t)
        game.cam.fov = 48
        game.cam.up.set(0, 1, 0)
        game.cam.updateProjectionMatrix()
        game.cam.lookAt(t)
      }
    }, id)
    await w(700)
    await shot(id + 'a')
    ok(id + ': va montado', await p.evaluate(() => !!game.car?.m.two && !!game.me.apoyo))
    await p.evaluate(() => {
      game.camera = window.cm
      game.vista()
      game.camYaw = game.yawAntes = game.car.yaw
    })
    await w(500)
    await shot(id + 'b')
    await p.evaluate(() => {
      game.vista()
      game.step = window.st
    })
  }
  fin()
}
