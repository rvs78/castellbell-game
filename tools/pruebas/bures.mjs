// Pont Vell y canal del Burés: se cruza el puente, se pasa por debajo, se nada en el canal y se sale por las escaleras.
import { comprueba, start } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a)
  await start(p)
  await D(() => {
    game.state.d.hour = 11
    game.post.render0 = game.post.render
    game.post.render = () => {}
    window.pon = (x, z, y = game.map.ground(x, z, 1e4)) => Object.assign(game, { x, z, y, vy: 0, air: false, speed: 0 })
    /** Camina hacia cada punto; devuelve el último alcanzado y lo más alto y lo más bajo que ha pisado. */
    window.anda = (P, run = true) => {
      const lee = game.input.read
      let n = 0,
        alto = -1e9,
        bajo = 1e9
      game.input.read = () => ({ x: 0, y: 1, run })
      for (const [x, z] of P) {
        let i = 0
        while (Math.hypot(x - game.x, z - game.z) > 0.7 && i++ < 900) {
          game.camYaw = Math.atan2(x - game.x, z - game.z)
          game.walk(1 / 30, game.map)
          alto = Math.max(alto, game.y)
          bajo = Math.min(bajo, game.y)
        }
        if (Math.hypot(x - game.x, z - game.z) > 0.7) break
        n++
      }
      game.input.read = lee
      return { n, alto, bajo, y: game.y, x: game.x, z: game.z }
    }
    window.cam = (a, b) => {
      const V = game.cam.position.constructor
      game.fija = a && [new V(...a), new V(...b)]
      game.me.root.visible = !a
    }
  })
  const ver = async (n, a, b) => {
    await D(
      ([a, b]) => {
        tp(a[0] + (b[0] - a[0]) * 0.04, a[2] + (b[2] - a[2]) * 0.04)
        cam(a, b)
      },
      [a, b],
    )
    await p.waitForTimeout(1500)
    await D(() => (game.post.render = game.post.render0))
    await p.waitForTimeout(500)
    await foto(n)
    const r = await D(() => {
      const { calls, triangles } = game.r.info.render
      game.post.render = () => {}
      cam(null)
      return [calls, triangles]
    })
    return r
  }
  const puente = [-429.23, -1214.25, -463.97, -1330.36]
  const ida = await D(([a, b, c, d]) => {
    pon(a + 1, b + 4)
    return anda([[a, b], [a + (c - a) * 0.6, b + (d - b) * 0.6], [c, d], [-467, -1341]]) // prettier-ignore
  }, puente)
  ok('se cruza el Pont Vell a pie hasta la otra orilla', ida.n === 4 && ida.alto > 155.8, ida.alto.toFixed(1))
  const vuelta = await D(([a, b]) => anda([[-463.97, -1330.36], [a, b]]), puente) // prettier-ignore
  ok('y se vuelve', vuelta.n === 2 && vuelta.y < 147.6)
  // de un lado a otro por debajo del segundo arco, en la orilla de la fábrica
  const debajo = await D(([a, b, c, d]) => {
    const l = Math.hypot(c - a, d - b),
      dx = (c - a) / l,
      dz = (d - b) / l,
      en = (s, w) => [a + dx * s - dz * w, b + dz * s + dx * w]
    pon(...en(42, 9))
    return anda([en(42, 0), en(42, -9)])
  }, puente)
  ok('se pasa por debajo', debajo.n === 2 && debajo.alto < 145, debajo.alto.toFixed(1))

  // las cuatro escaleras: del agua a la calle
  const salidas = await D(() => {
    const B = [
      { agua: [-383, -1214], pie: [-385.6, -1216], arriba: [-392.3, -1215.4], fuera: [-392.3, -1218.4] },
      { agua: [-226, -1211], pie: [-228.8, -1207.6], arriba: [-235.4, -1208.9], fuera: [-235.4, -1205.6] },
      { agua: [24, -1099], pie: [26.8, -1094], arriba: [33.4, -1091.6], fuera: [33.4, -1088.6] },
      { agua: [-440, -1201], pie: [-437.4, -1199.3], arriba: [-430.7, -1203.2], fuera: [-428, -1204.6] },
    ]
    return B.map(({ agua, pie, arriba, fuera }) => {
      pon(...agua, 144.6)
      const lee = game.input.read
      game.input.read = () => ({ x: 0, y: 0, run: false })
      for (let i = 0; i < 60; i++) game.walk(1 / 30, game.map)
      game.input.read = lee
      const nada = game.swim && Math.abs(game.y - 144.53) < 0.12,
        r = anda([pie, arriba, fuera])
      return {
        nada,
        n: r.n,
        seco: !game.swim && game.map.water(game.x, game.z) === null,
        y: +r.y.toFixed(2),
        x: +r.x.toFixed(1),
        z: +r.z.toFixed(1),
      }
    })
  })
  ok(
    'se nada en el canal, a su nivel',
    salidas.every(s => s.nada),
  )
  ok(
    'se sale por las cuatro escaleras',
    salidas.every(s => s.n === 3 && s.seco),
    JSON.stringify(salidas),
  )
  const muros = await D(() => {
    // desde el centro, contra los dos muros, cada 25 m: solo se sale por las escaleras
    let fuera = 0
    for (let x = -350; x < 60; x += 25) {
      let z = -1230
      while (!game.map.canal.dentro(x, z) && z < -1070) z += 0.5
      for (const s of [-1, 1]) {
        pon(x, z + 4, 144.6)
        for (const [a, b] of [[x, z + 4 + s * 14]]) {
          const lee = game.input.read
          game.input.read = () => ({ x: 0, y: 1, run: true })
          game.camYaw = Math.atan2(a - game.x, b - game.z)
          for (let i = 0; i < 160; i++) game.walk(1 / 30, game.map)
          game.input.read = lee
        }
        if (!game.map.canal.dentro(game.x, game.z)) fuera++
      }
    }
    return fuera
  })
  ok('no se trepa por los muros', muros === 0, muros)
  const pasarela = await D(() => {
    pon(-354.4, -1199.8)
    return anda([[-354.7, -1202], [-357.1, -1221.5], [-358, -1227]]) // prettier-ignore
  })
  ok('se cruza la pasarela', pasarela.n === 3 && pasarela.bajo > 146.5, pasarela.bajo.toFixed(1))

  // un coche a fondo contra el pretil no llega al agua
  const coche = await D(() => {
    game.enterCar(game.mine)
    const lee = game.input.read,
      o = []
    for (const [x, z, yaw] of [
      [-300, -1204, Math.PI],
      [-362, -1204, Math.PI],
      [-431, -1213, 1.2],
      [-150, -1171, Math.PI],
    ]) {
      // prettier-ignore
      const v = game.car
      v.set(x, z, yaw, game.map)
      v.v = 14
      for (let i = 0; i < 90; i++) v.step(1 / 30, { gas: 1, brake: false, steer: 0 }, game.map, [])
      o.push(+game.map.canal.borde(v.x, v.z).toFixed(1))
    }
    game.input.read = lee
    game.exitCar(true)
    return o
  })
  ok(
    'ningún coche entra en el agua',
    coche.every(d => d > 0.3),
    coche.join(' '),
  )

  const coste = []
  coste.push(await ver('bures-puente', [-418, 146.5, -1318], [-447, 147, -1262]))
  coste.push(await ver('bures-tajamares', [-405, 163, -1285], [-452, 147, -1282]))
  coste.push(await ver('bures-canal', [-421.5, 149.6, -1209], [-360, 147, -1214]))
  coste.push(await ver('bures-orilla', [-366, 149.4, -1207.8], [-430, 149, -1262]))
  await D(() => (game.state.d.hour = 22))
  coste.push(await ver('bures-noche', [-374, 149.4, -1208], [-420, 148.5, -1236]))
  ok(
    'menos de 220 llamadas y medio millón de triángulos',
    coste.every(([c, t]) => c < 220 && t < 5e5),
    JSON.stringify(coste),
  )
  fin()
}
