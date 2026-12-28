import { start } from './lib.mjs'
export default async (p, shot) => {
  await start(p)
  const w = ms => p.waitForTimeout(ms)
  await p.evaluate(() => {
    document.querySelector('#debug').style.display = 'none'
  })
  console.log(
    await p.evaluate(() => {
      const o = {}
      for (const s of game.life.slots)
        if (s.dos)
          (o[game.map.places.map(q => [Math.hypot(q.x - s.x, q.z - s.z), q.id]).sort((a, b) => a[0] - b[0])[0][1]] ??= []).push(
            s.dos + ' ' + Math.round(s.x) + ',' + Math.round(s.z),
          )
      return JSON.stringify(o)
    }),
  )
  for (const id of ['piscina', 'renfe', 'taller']) {
    await p.evaluate(id => {
      const P = game.map.place(id),
        s = game.life.slots.filter(s => s.dos).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[1]
      tp(s.x + P.nx * 3.6, s.z + P.nz * 3.6, Math.atan2(-P.nx, -P.nz) + 0.5, 0.25)
      game.camDist = 2.6
    }, id)
    await w(1500)
    await shot(id)
  }
  console.log(
    await p.evaluate(() => {
      at('jackpot', 5)
      let n = {}
      for (let k = 0; k < 6; k++) {
        const i = game.life.graph.nearest(game.x + 20, game.z + 5)
        const c = game.life.spawn(i, false, 1)
        if (c) {
          game.life.cars.push(c)
          n[c.v.m.id] = 1
          for (let t = 0; t < 40 + k * 30; t++) game.life.update(0.033, game.x, game.z, game.y, [], 1, 12)
        }
      }
      const c = game.life.cars
        .filter(c => c.rider)
        .sort((a, b) => Math.hypot(a.v.x - game.x, a.v.z - game.z) - Math.hypot(b.v.x - game.x, b.v.z - game.z))[0]
      const v = c.v
      tp(v.x + 3.5 * v.dir[0] + 3 * v.dir[1], v.z + 3.5 * v.dir[1] - 3 * v.dir[0], v.yaw + Math.PI + 0.7, 0.15)
      return JSON.stringify(n)
    }),
  )
  await w(250)
  await shot('trafico')
}
