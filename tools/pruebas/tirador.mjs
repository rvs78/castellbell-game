// Vista de tirador: entrar, andar, apuntar con aumento, disparar a la mira, guardar y salir en coche o en un local.
import { comprueba, ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto),
    { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a)
  await D(() => {
    const d = game.state.d
    d.hour = 12
    d.armas = { tirachinas: 30, bate: 0, pistola: 24, escopeta: 10, rifle: 10 }
    d.bag.pedra = 6
    const r = game.map.nearestRoad(0, -19)
    tp(r.x, r.z, r.dir, 0.3)
    window.ve = s => {
      const e = document.querySelector(s)
      return !!e && !e.hidden && getComputedStyle(e).opacity !== '0'
    }
    window.texto = s => document.querySelector(s).textContent
    // paso fijo; `q` se queda delante, a `k` metros y justo en la mira
    window.pasos = n => {
      for (let i = 0; i < n; i++) {
        for (const c of game.life.cars) c.v.v = 0
        if (window.q && game.life.peds.includes(q)) {
          const y = game.camYaw
          q.x = game.x + Math.sin(y) * k
          q.z = game.z + Math.cos(y) * k
          q.y = game.map.ground(q.x, q.z, 1e4)
          q.stop = 60
          q.huye = 0
        }
        game.step(1 / 60, false)
        game.carrera(1 / 60)
        game.camera(1 / 60)
        game.cam.updateMatrixWorld()
      }
    }
    pasos(5)
  })
  for (let i = 0; i < 20 && !(await D(() => game.life.peds.length)); i++) await p.waitForTimeout(300)
  const ojos = () => Math.hypot(game.cam.position.x - game.x, game.cam.position.z - game.z) < 0.05 && game.cam.position.y - game.y > 1.4
  ok('sin nada, cámara a la espalda', !(await D(ojos)) && (await D(() => game.me.root.visible && !ve('#muni'))))
  await D(() => {
    game.state.d.mano = 'bate'
    pasos(30)
  })
  ok('el bate no cambia la vista', !(await D(ojos)) && (await D(() => !game.tirador)))
  // cada cosa, su mira
  for (const [id, t, n] of [
    ['pistola', 'cruz', '24 / 90'],
    ['escopeta', 'perdigon', '10 / 40'],
    ['tirachinas', 'caida', '30 / 60'],
    ['pedra', 'caida', '6'],
    ['rifle', 'tele', '10 / 40'],
  ]) {
    await D(id => {
      game.state.d.mano = id
      pasos(30)
    }, id)
    const r = await D(() => [document.querySelector('#mira').dataset.t, texto('#muni b'), game.me.root.visible, ve('#bGuarda')])
    ok(`${id}: vista, mira y munición`, (await D(ojos)) && r[0] === t && r[1] === n && !r[2] && r[3], r.join(' '))
  }
  // nada tapa a nada: marcador, botones y mira
  const pisa = await D(() => {
    const L = ['#muni', '#bGuarda', '#bUse', '#bJump', '#bRun', '#bBag', '#vital', '#menu', '#mini', '#mira']
        .map(s => [s, document.querySelector(s).getBoundingClientRect()])
        .filter(q => q[1].width),
      M = []
    for (const [a, r] of L)
      for (const [b, s] of L)
        if (a < b && r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) M.push(a + b)
    return M
  })
  ok('nada se pisa', !pisa.length, pisa.join(' '))
  // rifle: lente con cuatro aumentos y giro más lento
  const giro = await D(() => {
    const gira = () => {
      const a = game.camYaw
      game.input.lookX = 100
      game.step(1 / 60)
      return Math.abs(game.camYaw - a)
    }
    const y = game.camYaw,
      a = gira()
    game.input.pulsa = true
    pasos(70)
    const b = gira()
    game.camYaw = y
    return [a, b, game.zoom]
  })
  ok('cuatro aumentos', giro[2] > 3.9 && (await D(() => document.querySelector('#hud').classList.contains('lente'))))
  ok('con aumento gira más despacio', giro[1] < giro[0] / 3, giro.map(n => n.toFixed(3)).join(' '))
  await D(() => {
    window.q = game.life.peds.find(q => q.a && !q.a.nino) ?? game.life.peds[0]
    window.k = 30
    pasos(2)
    game.camPitch = Math.atan2(game.y + 1.59 - q.y - 1.1, k)
    pasos(20)
  })
  await shot('lente')
  ok('la mira se pone roja', await D(() => document.querySelector('#mira').classList.contains('on')))
  await D(() => {
    game.input.suelta = true
    pasos(6)
  })
  ok('a 30 m, donde señala la mira', await D(() => q.a.pose === 'caido' && texto('#muni b') === '9 / 40'))
  await D(() => {
    window.q = null
    game.state.d.wanted = game.state.d.heat = 0
    pasos(40)
  })
  // andar en primera persona: la cámara acompaña y el cuerpo mira adonde se mira
  const anda = await D(() => {
    const x = game.x,
      z = game.z
    game.input.my = 1
    pasos(60)
    game.input.my = 0
    return [Math.hypot(game.x - x, game.z - z), Math.abs(Math.sin(game.yaw - game.camYaw))]
  })
  ok('se puede andar', anda[0] > 1 && anda[1] < 0.01 && (await D(ojos)), anda[0].toFixed(1))
  // toque corto con el tirachinas y sin munición
  await D(() => {
    game.state.d.mano = 'tirachinas'
    pasos(20)
    game.input.use = true
    pasos(5)
  })
  ok('un toque gasta una canica', await D(() => game.state.d.armas.tirachinas === 29 && game.expuesto.vuelan.length > 0))
  await D(() => {
    game.state.d.armas.pistola = 0
    game.state.d.mano = 'pistola'
    pasos(50)
    game.input.pulsa = true
    pasos(3)
  })
  ok(
    'a cero, avisa de la caja más cercana',
    await D(() => texto('#muni') === 'Sin municiónCaja a ' + texto('#muni').split('Caja a ')[1] && game.punteria < 0),
  )
  await shot('sin-municion')
  // guardar: botón y tecla
  await p.click('#bGuarda')
  await D(() => pasos(30))
  ok(
    'guardar devuelve la vista',
    !(await D(ojos)) && (await D(() => game.state.d.mano === null && game.me.root.visible && !ve('#muni') && game.zoom === 1)),
  )
  await p.keyboard.press('KeyQ')
  await D(() => pasos(30))
  ok('la tecla Q la vuelve a sacar', (await D(ojos)) && (await D(() => game.state.d.mano === 'pistola')))
  // coche y vuelta
  await D(() => {
    const c = game.mine ?? game.life.parked[0]
    game.enterCar(c)
    pasos(20)
  })
  ok('en el coche no hay mira', await D(() => !game.tirador && !ve('#mira') && !ve('#muni') && !game.visor?.o.visible))
  await D(() => {
    game.exitCar(true)
    pasos(40)
  })
  ok('al bajar, vuelve', await D(ojos))
  await D(() => {
    game.derriba(2, 0, 1)
    pasos(20)
  })
  ok('al caer se ve al personaje', !(await D(ojos)) && (await D(() => game.me.root.visible)))
  fin()
}
