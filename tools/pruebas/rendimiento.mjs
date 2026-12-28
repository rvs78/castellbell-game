import { start, go } from './lib.mjs'
export default async p => {
  await start(p)
  await p.waitForTimeout(500)
  console.log(
    JSON.stringify(
      await p.evaluate(async () => {
        const out = {},
          w = ms => new Promise(r => setTimeout(r, ms))
        at('lacova', 9)
        for (const q of [0, 1, 2]) {
          game.setQuality(q)
          for (let i = 0; i < 40; i++) game.forest.update(game.x, game.z, q)
          await w(1800)
          const R = () => {
            const i = game.r.info
            i.autoReset = false
            i.reset()
            game.render(0)
            const v = [i.render.calls, Math.round(i.render.triangles / 1000)]
            i.autoReset = true
            return v
          }
          const base = R(),
            o = (out['q' + q] = { base })
          if (q === 1)
            for (const c of [
              ...game.scene.children,
              ...game.scene.children.filter(o => o.children.length === 5).flatMap(o => o.children),
            ]) {
              if (!c.visible || c.isLight) continue
              c.visible = false
              const v = R()
              c.visible = true
              const d = [base[0] - v[0], base[1] - v[1]]
              if (d[0] > 2 || d[1] > 4) o[c.constructor.name + c.id + '/' + c.children.length] = d
            }
          if (q === 1) {
            game.sky.sun.castShadow = false
            const v = R()
            o.sombras = [base[0] - v[0], base[1] - v[1]]
            game.sky.sun.castShadow = true
          }
        }
        game.setQuality(0)
        return out
      }),
      null,
      0,
    ),
  )
}
