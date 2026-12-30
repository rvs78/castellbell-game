// Coste de dibujo por calidad y por grupo. Falla si la calidad media, la de los móviles, o la alta se salen de su presupuesto.
import { start } from './lib.mjs'
const PRESUPUESTO = [220, 500],
  ALTA = [350, 1000]
/** [nombre, x, z, hacia x, hacia z, día y hora si no es un viernes a mediodía] */
const SITIOS = [
  ['lacova', null],
  ['plaza', 148.5, 2.5, 141, -16],
  ['avinguda', 104, -30, 60, -46],
]
const coloca = (p, s) => p.evaluate(([, x, z, X, Z]) => (x == null ? at('lacova', 9) : tp(x, z, Math.atan2(X - x, Z - z), 0.1)), s)
export default (p, foto) => midePuntos(p, foto, SITIOS)
export async function midePuntos(p, foto, puntos) {
  await start(p)
  const mal = []
  for (const s of puntos) {
    await p.evaluate(([, x, z, X, Z, dia = 1, hora = 12]) => {
      game.state.d.day = dia
      game.state.d.hour = hora
      x === null ? at('lacova', 9) : tp(x, z, Math.atan2(X - x, Z - z), 0.1)
    }, s)
    // las figuras de la gente que llena la puerta o la terraza entran de una en una
    if (s[5]) await p.waitForTimeout(14000)
    for (const q of s[0] === 'lacova' ? [0, 1, 2] : [1]) {
      await p.evaluate(q => {
        game.setQuality(q)
        for (let i = 0; i < 40; i++) game.forest.update(game.x, game.z, q)
      }, q)
      await p.waitForTimeout(2300)
      // el tráfico puede haber empujado al personaje: se mide siempre desde el mismo punto
      await coloca(p, s)
      await p.waitForTimeout(400)
      const mide = () =>
        p.evaluate(() => {
          // cada malla anota lo que dibuja en la imagen y en la sombra
          const NOMBRE = {
              life: 'tráfico y personas',
              forest: 'bosque',
              limits: 'vallas',
              terrain: 'terreno',
              grass: 'hierba',
              balconies: 'balcones',
            },
            raiz = new Map(Object.entries(NOMBRE).map(([k, n]) => [game[k]?.group ?? game[k]?.root, n])),
            suma = {},
            quita = []
          raiz.set(game.town, 'edificios').set(game.roads, 'calzadas')
          const grupo = m => {
            let personas = m.isSkinnedMesh
            for (let o = m; o; o = o.parent) {
              if (o.name === 'borras') return 'calles a mano'
              if (raiz.has(o)) return personas ? 'personas' : raiz.get(o)
              if (game.life.all().some(v => v.root === o) || game.extras.some(v => v.root === o)) return 'vehículos'
            }
            return personas ? 'personas' : m.name || 'otros'
          }
          game.scene.traverse(m => {
            if (!m.isMesh) return
            const g = grupo(m),
              n = () =>
                (Math.min(m.geometry.drawRange.count, (m.geometry.index ?? m.geometry.attributes.position)?.count ?? 0) / 3) *
                (m.isInstancedMesh ? m.count : 1),
              antes = [m.onBeforeRender, m.onBeforeShadow],
              nota =
                i =>
                (...a) => {
                  antes[i].apply(m, a)
                  const s = (suma[g] ??= [0, 0, 0])
                  s[i] += n() / 1000
                  s[2]++
                }
            m.onBeforeRender = nota(0)
            m.onBeforeShadow = nota(1)
            quita.push(() => ([m.onBeforeRender, m.onBeforeShadow] = antes))
          })
          const i = game.r.info
          i.autoReset = false
          i.reset()
          game.render(0)
          const total = [i.render.calls, Math.round(i.render.triangles / 1000)]
          i.autoReset = true
          for (const f of quita) f()
          return { total, suma }
        })
      // el tráfico cambia de un momento a otro: en media se toman siete muestras y decide la mediana
      const m = [await mide()]
      for (let i = 1; q === 1 && i < 7; i++) {
        await p.waitForTimeout(1500)
        await coloca(p, s)
        await p.waitForTimeout(250)
        m.push(await mide())
      }
      m.sort((a, b) => a.total[1] - b.total[1])
      const r = m[m.length >> 1],
        peor = [0, 1].map(k => Math.max(...m.map(x => x.total[k])))
      const t = r.total[1],
        c = m.map(x => x.total[0]).sort((a, b) => a - b)[m.length >> 1]
      console.log(`${s[0]} q${q}: ${c} llamadas, ${t} mil triángulos${q === 1 ? `; peor muestra, ${peor[0]} y ${peor[1]} mil` : ''}`)
      if (q === 1) {
        for (const [k, [a, b, n]] of Object.entries(r.suma).sort((a, b) => b[1][0] + b[1][1] - a[1][0] - a[1][1]))
          if (a + b > 3)
            console.log(`   ${k.padEnd(20)} imagen ${a.toFixed(0).padStart(4)}  sombra ${b.toFixed(0).padStart(4)}  llamadas ${n}`)
        if (c > PRESUPUESTO[0] || t > PRESUPUESTO[1]) mal.push(`${s[0]}: ${c} llamadas y ${t} mil`)
        await foto(s[0])
      } else if (q === 2 && (c > ALTA[0] || t > ALTA[1])) mal.push(`${s[0]} en alta: ${c} llamadas y ${t} mil`)
    }
  }
  await p.evaluate(() => game.setQuality(0))
  if (mal.length) throw new Error('Fuera de presupuesto. ' + mal.join('; '))
}
