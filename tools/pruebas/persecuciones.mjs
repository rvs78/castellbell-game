import { start } from './lib.mjs'
export default async p => {
  await start(p)
  await p.evaluate(() => {
    game.post.render = () => {}
    let s = 7
    Math.random = () => {
      s = (s * 16807) % 2147483647
      return s / 2147483647
    }
  })
  const out = []
  for (let k = 0; k < 10; k++)
    out.push(
      await p.evaluate(k => {
        const L = game.life,
          r = game.map.nearestRoad(k * 9 - 40, 0)
        L.cops.forEach(c => c.v.root.removeFromParent())
        L.cops = []
        L.ultima = null
        let t = 0,
          ll = 0,
          trab = 0,
          max = 0,
          donde = ''
        const y = game.map.ground(r.x, r.z, 1e4)
        for (; t < 45 * 30; t++) {
          L.update(1 / 30, r.x, r.z, y, [], 1, 22)
          {
            const T = L.all()
            for (const v of T) if (!L.cops.some(c => c.v === v)) v.inercia(1 / 30, game.map, T)
          }
          L.chase(1 / 30, 1, r.x, y, r.z, true, 0, 2)
          const c = L.cops[0]
          if (!c) continue
          const d = Math.hypot(c.v.x - r.x, c.v.z - r.z)
          if (Math.abs(c.v.v) < 1) {
            trab++
            if (d > 12)
              donde =
                `${Math.round(c.v.x)},${Math.round(c.v.z)}: ` +
                L.all()
                  .filter(v => v !== c.v && Math.hypot(v.x - c.v.x, v.z - c.v.z) < 6)
                  .map(v => v.m.id)
                  .join(' ')
          }
          if (d < 9) {
            ll = 1
            break
          }
        }
        return [ll, Math.round(t / 30), trab, donde]
      }, k),
    )
  console.log(
    'llegan',
    out.filter(o => o[0]).length,
    'de',
    out.length,
    '| s:',
    out.map(o => o[1]).join(' '),
    '\n',
    out
      .filter(o => !o[0])
      .map(o => o[3])
      .join(' | '),
  )
  const n = out.filter(o => o[0]).length
  if (n < 9) throw new Error(`llegan ${n} de 10, y deben ser 9 o más`)
}
