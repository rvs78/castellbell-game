import { start } from './lib.mjs'
// simula 4 minutos de rutinas y mide atascos, paredes atravesadas y ciclos completos
export default async p => {
  await start(p)
  // quien sirve la terraza tiene figura propia: se descarga antes, porque la simulación va de un tirón
  await p.waitForFunction(
    () => {
      const S = game.life.scenes,
        s = S.list.find(q => q.id === 'camarero' && q.from <= 12 && q.to > 12)
      S.update(1, s.x + 9, s.z + 9, 2, 12, false)
      return S.actors.some(a => a.s.id === 'camarero')
    },
    null,
    { timeout: 60000, polling: 500 },
  )
  const r = JSON.parse(
    await p.evaluate(() => {
      const g = game,
        L = g.life,
        S = L.scenes,
        r = {}
      g.post.render = () => {}
      for (const [id, h] of [
        ['compra', 12],
        ['basura', 20],
        ['camarero', 12],
        ['parque', 18],
        ['barre', 9],
        ['riega', 9],
      ]) {
        const s = S.list.find(q => q.id === id && h >= q.from && h < q.to)
        let muro = 0,
          ciclos = 0,
          calls = 0
        const last = new Map()
        for (let t = 0; t < 240 * 15; t++) {
          S.update(1 / 15, s.x + 9, s.z + 9, 2, h, false)
          for (const a of S.actors)
            if (a.s.id === id) {
              calls++
              if (
                a.a.root.visible &&
                a.s.swing === undefined &&
                id !== 'parque' &&
                a.s.steps[a.i].hide !== true &&
                g.map.blocked(a.x, a.z, 0.12, a.y + 0.5)
              )
                muro++
              if (last.get(a.s) > a.i) ciclos++
              last.set(a.s, a.i)
            }
        }
        r[id] = { ciclos, dentroDeMuro: +((muro / calls) * 100).toFixed(1) + ' %' }
      }
      // tráfico: dos minutos con motos y bicis
      const P = g.map.place('lacova')
      let n = {},
        atasco = 0
      for (let t = 0; t < 120 * 20; t++) {
        L.update(1 / 20, P.x + P.nx * 1.5, P.z + P.nz * 1.5, P.y, [], 2, 12)
        for (const c of L.cars) {
          n[c.cop ? 'policia' : c.v.m.id] = 1
          if (c.stuck > 6) atasco++
        }
      }
      r.trafico = Object.keys(n).join(' ')
      r.atascos = atasco
      r.actores = S.actors.length
      return JSON.stringify(r)
    }),
  )
  console.log(JSON.stringify(r))
  const mal = Object.entries(r)
    .filter(([, q]) => q?.dentroDeMuro && (parseFloat(q.dentroDeMuro) >= 3 || !q.ciclos))
    .map(([k, q]) => `${k}: ${q.ciclos} ciclos, ${q.dentroDeMuro} dentro de muros`)
  if (r.atascos >= 150) mal.push(`atascos ${r.atascos}`)
  if (mal.length) throw new Error(mal.join(' | '))
}
