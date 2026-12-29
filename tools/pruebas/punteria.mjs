// Apuntar, estirar la goma, trayectoria, daño según la fuerza, arrojadizos y cancelar.
import { start, ligero } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto),
    mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    const d = game.state.d
    d.hour = 12
    d.armas = { tirachinas: 30, bate: 0, pistola: 24 }
    d.mano = 'tirachinas'
    d.bag.pedra = 6
    d.bag.tomaquet = 3
    const r = game.map.nearestRoad(0, -19)
    tp(r.x, r.z, r.dir, 0.1)
    window.pon = (k = 9, q = game.life.peds[0]) => {
      const y = game.camYaw
      // la cámara mira por encima del hombro derecho: la mira pasa 62 cm a ese lado
      q.x = game.x + Math.sin(y) * k - Math.cos(y) * 0.62
      q.z = game.z + Math.cos(y) * k + Math.sin(y) * 0.62
      q.stop = 60
      q.huye = 0
      q.y = game.map.ground(q.x, q.z, 1e4)
      return (window.q = q)
    }
    // un paso fijo, para no depender de la velocidad de esta máquina
    window.pasos = n => {
      for (let i = 0; i < n; i++) {
        for (const c of game.life.cars) c.v.v = 0
        if (window.q && game.life.peds.includes(q)) pon(window.k, q)
        game.step(1 / 60, false)
        game.camera(1 / 60)
        game.cam.updateMatrixWorld()
      }
    }
    // tira con el botón mantenido `s` segundos y espera a que llegue
    window.tira = (s, pitch) => {
      game.input.pulsa = true
      pasos(4)
      game.camPitch = pitch
      pasos(Math.round(s * 60))
      game.input.suelta = true
      pasos(1)
      const v = game.expuesto.vuelan.at(-1),
        w = v ? Math.hypot(v.vx, v.vy, v.vz) : 0
      pasos(110)
      return w
    }
  })
  for (let i = 0; i < 20 && !(await D(() => game.life.peds.length)); i++) await w(300)
  // la goma: media fuerza y fuerza completa
  await D(() => {
    window.k = 60
    pon(60)
  })
  const [a, b] = await D(() => [tira(0.25, 0), tira(1.3, 0)])
  ok(`más tensión, más velocidad (${a.toFixed(0)} y ${b.toFixed(0)} m/s)`, b > a * 1.4)
  ok('gasta dos canicas', await D(() => game.state.d.armas.tirachinas === 28))
  // apuntando a alguien, con captura
  await D(() => {
    window.k = 9
    pon(9)
    game.input.pulsa = true
    pasos(4)
    game.camPitch = 0.02
    pasos(80)
  })
  await shot('tensa')
  ok('la guía marca a la persona', await D(() => document.querySelector('#mira').className === 'on'))
  ok('se puede cancelar', await p.isVisible('#bNo'))
  await D(() => {
    game.input.cancela = true
    pasos(3)
  })
  ok('cancelar no gasta', await D(() => game.state.d.armas.tirachinas === 28 && game.punteria < 0))
  await D(() => {
    window.k = 9
    pon(9)
    tira(1.3, 0.02)
  })
  ok('a tope lo tumba', await D(() => q.a.pose === 'caido'))
  await D(() => {
    window.q = null
    pasos(30)
    game.state.d.wanted = game.state.d.heat = 0
  })
  for (let i = 0; i < 20 && !(await D(() => game.life.peds.length)); i++) await w(300)
  await D(() => {
    window.k = 8
    pon(8)
    tira(0.3, -0.03)
  })
  ok('floja, molesta sin tumbar', await D(() => q.a.pose !== 'caido'))
  // coche: abolla y resta estado
  const salud = await D(() => {
    const v = game.life.parked.find(v => !v.m.two) ?? game.mine
    window.q = null
    const s = Math.sin(game.camYaw),
      c = Math.cos(game.camYaw)
    v.x = game.x + s * 7
    v.z = game.z + c * 7
    v.y = game.map.ground(v.x, v.z, 1e4)
    window.coche = v
    const h = v.health
    tira(1.3, 0.12)
    return [h, v.health]
  })
  ok(`el coche se resiente (${salud.map(n => n.toFixed(1))})`, salud[1] < salud[0])
  // piedra y tomate
  await D(() => {
    game.state.d.mano = 'pedra'
    pasos(5)
    game.input.pulsa = true
    pasos(50)
  })
  await shot('piedra')
  await D(() => {
    game.input.suelta = true
    pasos(200)
  })
  ok('la piedra rebota y se para', await D(() => game.state.d.bag.pedra === 5 && game.expuesto.vuelan.some(v => v.quieto)))
  // arma de fuego: apuntar cierra la mira y el disparo da retroceso
  const retro = await D(() => {
    // las fechorías anteriores ya habrían traído a la policía
    game.state.d.wanted = game.state.d.heat = 0
    game.state.d.mano = 'pistola'
    pasos(5)
    game.input.pulsa = true
    pasos(60)
    const p = game.camPitch
    window.fin = () => {
      game.input.suelta = true
      pasos(1)
      return p - game.camPitch
    }
  })
  void retro
  await shot('pistola')
  ok('retroceso', (await D(() => fin())) > 0.01)
  ok('gasta una bala', await D(() => game.state.d.armas.pistola === 23))
  // de verdad, con el botón: mantener, arrastrar y soltar
  await D(() => {
    game.state.d.mano = 'tirachinas'
    pasos(5)
  })
  const c = await p.locator('#bUse').boundingBox(),
    yaw = await D(() => game.camYaw)
  await p.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
  await p.mouse.down()
  await w(700)
  await p.mouse.move(c.x - 60, c.y + 10, { steps: 6 })
  await w(500)
  ok('arrastrar desde el botón gira la vista', Math.abs((await D(() => game.camYaw)) - yaw) > 0.05)
  const n = await D(() => game.state.d.armas.tirachinas)
  await p.mouse.up()
  await w(500)
  ok('soltar dispara', (await D(() => game.state.d.armas.tirachinas)) === n - 1)
  if (mal.length) throw new Error(mal.join(' | '))
}
