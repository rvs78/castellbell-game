/** Capturas de los efectos gráficos en puntos fijos, para comparar antes y después.
 * Uso, con Vite en marcha: SITIOS=lacova,riu HORAS=12,21 CALIDAD=2 node tools/play.mjs <carpeta> tools/efectos.mjs landscape
 * El juego queda quieto y sin interfaz: dos pasadas del mismo código dan la misma imagen, salvo las nubes y el agua. */
import { start } from './pruebas/lib.mjs'
/** [x, z, altura sobre el suelo, hacia x, hacia z, desnivel de la mirada] */
const SITIOS = {
    azud: [255.5, 265.4, 4.6, 243, 232, -3],
    haces: [262, 238, 2.6, 300, 232, 2.4],
    losa: [241.5, 208, 3.4, 256, 195, 0.6],
    salto: [250, 226, 2.6, 231, 222, 0],
    remanso: [217, 246, 3.2, 226, 200, -1.5],
    tarima: [262, 274, 1.75, 252, 262, -1.6],
    rapid: [-822, -196, 3, -850, -215, -2],
    pont: [120, 150, 6, 150, 190, -4],
    arbres: [-40, -75, 1.7, -60, -95, 2],
    lacova: [-20, 16, 1.7, -70, 0, 1],
    avinguda: [104, -30, 1.7, 60, -46, 1],
    placa: [148.5, 2.5, 1.7, 141, -16, 1],
    aire: [30, -20, 30, -60, -100, 0],
    ponent: [-457, -150, 1.7, -441, -163, 5],
    blocs: [-460, -154, 1.7, -474, -178, 5],
    filera: [-443, -150, 1.7, -448, -135, 2.5],
    canto: [-526, -196, 1.7, -533, -215, 3],
    ocre: [-503, -181, 1.7, -527, -183, 1.3],
    refugi: [-543, -200, 1.7, -536, -211, 1.6],
    final: [-552, -207, 1.8, -574, -230, 2],
    moderna: [-381, -104, 1.7, -394, -124, 1.6],
    vil: [-341, -84, 1.7, -358, -86, 1.4],
    local: [-291, -60, 1.7, -308, -72, 1.4],
    cruilla: [-300, -70, 1.7, -325, -67, 2],
    renda: [-236, -52, 1.7, -262, -65, 2.4],
    masia: [-28, 114, 3, -15, 95, 1],
    naus: [-558, -238, 5, -545, -255, -2],
    sud: [-556, -217, 1.8, -575, -217, 1],
    lateral: [-458, -154, 2.45, -438, -145, 0],
    rampa: [-465, -158, 2.45, -442, -149, 0],
    portal: [-457, -151, 2.45, -443, -161, 4],
    muro: [-430, -139, 2.45, -450, -162, 2],
    acceso: [-454, -150, 2.5, -469, -167, 1.4],
    rec: [-537.6, -194.6, 2.5, -519, -215, 1.3],
    bauma: [409, 690, 1.8, 398, 701, 8.5],
    baumaCarrer: [420, 706, 1.8, 397, 706, 6.5],
    baumaRiu: [372, 690, 3, 390, 707, 8],
    paseo: [-128, -103, 2.5, -163, -114, 0],
    recorrido: [-482, -169, 2.45, -441, -144, 0],
    hilera: [-447, -148, 2.45, -421, -133, 0],
    tapia: [-334, -76, 2, -352, -92, 1.4],
    jardi: [-364, -96, 2, -388, -118, 1.4],
    plataners: [-300, -66, 2, -322, -74, 1.6],
    coberta: [-22, -270, 6, -26, -300, 3],
    tennis: [-78, -300, 9, -50, -324, 0],
    fila: [-70, 0, 1.8, -105, -8, 1.2],
    filaRefugi: [-300, -66, 1.8, -330, -74, 1.2],
    raco: [24, -48, 1.8, 9, -44, 1.8],
    racoEst: [30, -47, 1.8, 2, -62, 4],
    racoOest: [62, -38, 1.8, 34, -55, 4],
    racoNord: [44, -50, 1.8, 40, -32, 4],
    racoPonent: [-22, -60, 1.8, 6, -50, 2.5],
    correus: [-197, -33, 1.8, -206, -52, 1.6],
    queviures: [-300, -66.5, 1.7, -305, -74, 2.4],
    roba: [-149, -25, 1.8, -157, -37, 1.6],
    callejo: [-215, -38, 1.8, -228, -60, 1.8],
    institut: [-489, -266, 1.8, -498, -281, 1.2],
    terrassa: [-521, -217.5, 1.7, -515, -208.5, 1],
    riera: [-99, -13, 1.8, -105, -5, 1.7],
    peixos: [-120.5, -22, 1.8, -122, -12, 1.4],
    grada: [-20, -308, 1.8, -31, -316, 0.6],
    angles: [-135, -20, 1.8, -140.5, -31, 2],
    escola: [-520, -270, 5, -508, -300, 1],
    pati: [-470, -300, 8, -495, -330, 0],
    parc: [-452, -256, 3, -466, -277, 1],
    riu: null, // sobre el agua, se calcula con el cauce
  },
  lista = (process.env.SITIOS ?? Object.keys(SITIOS).join()).split(','),
  horas = (process.env.HORAS ?? '12,20,22').split(',').map(Number),
  q = Number(process.env.CALIDAD ?? 2)
if (lista.some(s => !Object.hasOwn(SITIOS, s))) throw new Error('SITIOS contiene un punto desconocido')
if (![0, 1, 2].includes(q)) throw new Error('CALIDAD debe ser 0, 1 o 2')
if (horas.some(h => !Number.isFinite(h) || h < 0 || h >= 24)) throw new Error('HORAS fuera del día')
export default async (p, foto) => {
  await start(p)
  await p.evaluate(q => {
    document.querySelector('#hud').style.opacity = 0
    document.querySelector('[aria-label="Exportar el mapa a GLB"]')?.remove()
    // quieto todo, menos el agua, la bruma y los haces de la zona del azud
    game.step = dt => {
      game.particulas.update(dt)
      game.azud.update(game, dt)
    }
    window.V = null
    const c = game.camera
    game.camera = (...a) => {
      if (!V) return c.apply(game, a)
      game.cam.position.set(...V.slice(0, 3))
      game.cam.lookAt(...V.slice(3))
    }
    game.state.d.quality = q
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
          if (Math.hypot(V[0] - 252, V[2] - 225) < 280) game.azud.monta(game)
          game.state.d.hour = h
          await new Promise(r => setTimeout(r, 2500))
          // Medir la pasada real para conservar hora, cielo, reflejos y descarte de objetos.
          const cuadro = () => new Promise(fin => requestAnimationFrame(fin))
          await cuadro()
          const t = performance.now()
          for (let i = 0; i < 6; i++) await cuadro()
          return (performance.now() - t) / 6
        },
        [SITIOS[s], h],
      )
      await foto(`${s}-${h}-q${q}`)
      console.log(`  ${Math.round(ms)} ms entre fotogramas`)
    }
}
