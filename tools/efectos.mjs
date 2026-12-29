/** Capturas de los efectos gráficos en puntos fijos, para comparar antes y después.
 * Uso, con Vite en marcha: SITIOS=lacova,riu HORAS=12,21 CALIDAD=2 node tools/play.mjs <carpeta> tools/efectos.mjs landscape
 * El juego queda quieto y sin interfaz: dos pasadas del mismo código dan la misma imagen, salvo las nubes y el agua. */
import { start } from './pruebas/lib.mjs'
/** [x, z, altura sobre el suelo, hacia x, hacia z, desnivel de la mirada] */
const SITIOS = {
    lacova: [-20, 16, 1.7, -70, 0, 1],
    avinguda: [104, -30, 1.7, 60, -46, 1],
    placa: [148.5, 2.5, 1.7, 141, -16, 1],
    aire: [30, -20, 30, -60, -100, 0],
    riu: null, // sobre el agua, se calcula con el cauce
  },
  lista = (process.env.SITIOS ?? Object.keys(SITIOS).join()).split(','),
  horas = (process.env.HORAS ?? '12,20,22').split(',').map(Number),
  q = Number(process.env.CALIDAD ?? 2)
export default async (p, foto) => {
  await start(p)
  await p.evaluate(q => {
    document.querySelector('#hud').style.opacity = 0
    game.step = () => {}
    window.V = null
    const c = game.camera
    game.camera = (...a) => {
      if (!V) return c.apply(game, a)
      game.cam.position.set(...V.slice(0, 3))
      game.cam.lookAt(...V.slice(3))
    }
    game.setQuality(q)
  }, q)
  // las láminas y la luz rebotada llegan por la red
  await p.waitForTimeout(5000)
  for (const s of lista)
    for (const h of horas) {
      const ms = await p.evaluate(
        async ([s, h]) => {
          const m = game.map
          if (!s) {
            // sobre el cauce, en el punto más cercano al centro y mirando a lo largo del río
            const l = m.raw.water.line
            let k = 0
            for (let i = 0; i < l.length - 24; i += 2) if (Math.hypot(l[i], l[i + 1]) < Math.hypot(l[k], l[k + 1])) k = i
            const y = m.raw.water.lev[k / 2]
            tp(l[k], l[k + 1])
            V = [l[k], y + 5, l[k + 1], l[k + 16], y + 1, l[k + 17]]
          } else {
            tp(s[0], s[1])
            const y = m.terrain(s[0], s[1])
            V = [s[0], y + s[2], s[1], s[3], y + s[2] + s[5], s[4]]
          }
          game.state.d.hour = h
          await new Promise(r => setTimeout(r, 2500))
          // coste medio de un fotograma, con la tarjeta simulada: solo sirve para comparar
          const g = game.r.getContext(),
            t = performance.now()
          for (let i = 0; i < 6; i++) {
            game.post.render(game.scene, game.cam, game.quality, 0, 0.3)
            g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4))
          }
          return (performance.now() - t) / 6
        },
        [SITIOS[s], h],
      )
      await foto(`${s}-${h}`)
      console.log(`  ${Math.round(ms)} ms por fotograma`)
    }
}
