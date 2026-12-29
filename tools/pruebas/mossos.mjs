// Cuatro estrellas, Mossos d'Esquadra; cinco, ejército. Vehículos, agentes, drones, control y coste en la plaza.
import { start, ligero } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const shot = await ligero(p, foto)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a),
    w = ms => p.waitForTimeout(ms)
  await D(() => {
    game.state.d.hour = 11
    game.act.busted = async () => {}
    tp(148.5, 2.5, Math.atan2(-7.5, -18.5), 0.1)
    window.pasos = (s, cada) => {
      for (let i = 0; i < s * 30; i++) {
        if (cada?.()) return i / 30
        game.state.d.hour = 11
        game.step(1 / 30, false)
      }
      return s
    }
    window.sube = n => {
      game.state.d.wanted = game.state.d.heat = n
      game.state.sin = -12
    }
  })
  // vestuario de los agentes
  await D(() => sube(4))
  await w(2500)
  for (const [n, cuerpo] of [
    [4, 'mossos'],
    [5, 'ejercito'],
  ]) {
    await D(n => {
      game.setQuality(1)
      sube(n)
    }, n)
    const r = await D(n => {
      const L = game.life
      let agentes = 0
      const t = pasos(60, () => {
        if (game.state.d.heat < n - 0.5) sube(n)
        agentes = Math.max(agentes, L.officers.filter(o => o.home.u.cuerpo === (n > 4 ? 'ejercito' : 'mossos')).length)
        return agentes >= (n > 4 ? 2 : 3) && L.cops.length === 3 && L.cops.every(c => !c.marcha) && L.drones.length === (n > 4 ? 2 : 0)
      })
      return {
        t: Math.round(t),
        agentes,
        cops: L.cops.map(c => c.v.livery + ' ' + c.v.m.id),
        drones: L.drones.length,
        control: !!L.control,
        civiles: L.cars.filter(c => Math.hypot(c.v.x - game.x, c.v.z - game.z) > 60).length,
      }
    }, n)
    console.log(JSON.stringify(r))
    ok(`${n} estrellas: acude ${cuerpo}`, r.cops.length === 3 && r.cops.filter(q => q.startsWith(cuerpo)).length >= 2 && r.agentes >= 2)
    ok('sin tráfico civil lejos', r.civiles === 0)
    ok('drones solo con cinco', r.drones === (n > 4 ? 2 : 0))
    ok('hay un control', r.control)
    // formación ante la cámara
    await D(() => {
      const L = game.life,
        y = Math.atan2(-7.5, -18.5),
        s = Math.sin(y),
        c = Math.cos(y)
      window.forma = () => {
        L.cops.forEach((q, i) => {
          const u = (i - 1) * 4.6,
            k = 11
          q.v.set(game.x + s * k - c * u, game.z + c * k + s * u, y + 2.2, game.map)
          q.v.aleja(false)
          q.v.detalle(true)
        })
        L.officers.forEach((o, i) => {
          const u = (i - (L.officers.length - 1) / 2) * 1.3,
            k = 6
          o.x = game.x + s * k - c * u
          o.z = game.z + c * k + s * u
          o.y = game.map.ground(o.x, o.z, 1e4)
          o.a.pose = 'idle'
          o.a.root.position.set(o.x, o.y, o.z)
          o.a.root.rotation.y = y + Math.PI
          for (let j = 0; j < 12; j++) o.a.update(0.05, 0)
        })
      }
      game.sim = game.step
      forma()
      game.step = () => {}
      L.group.updateMatrixWorld(true)
      game.camYaw = y
    })
    await w(900)
    await shot(cuerpo)
    if (n === 5) {
      await D(() => {
        const d = game.life.drones[0]
        d.x = game.x + Math.sin(game.camYaw) * 11
        d.z = game.z + Math.cos(game.camYaw) * 11
        d.y = game.y + 9
        d.ve = true
        d.ojo = 9
        d.update(0.001, game.x, game.z, game.x + 2, game.y, game.z + 2, true)
        game.camPitch = -0.3
      })
      await w(700)
      await shot('dron')
      await D(() => (game.camPitch = 0.1))
    }
    // coste con todo el despliegue a la vista
    const m = await D(() => {
      const nada = game.post.render
      delete game.post.render
      const i = game.r.info
      i.autoReset = false
      i.reset()
      game.render(0)
      const t = [i.render.calls, Math.round(i.render.triangles / 1000)]
      i.autoReset = true
      game.post.render = nada
      return t
    })
    console.log(`${n} estrellas en la plaza, todo delante: ${m[0]} llamadas, ${m[1]} mil triángulos`)
    ok('dentro del presupuesto', m[0] < 220 && m[1] < 500)
    await D(() => {
      game.step = game.sim
    })
  }
  // control: se mira de cerca y se pisan los pinchos con el coche
  const k = await D(() => {
    sube(5)
    const L = game.life,
      c = L.control
    const y = Math.atan2(c.s, c.c)
    tp(c.x - c.s * 9 - c.c * 1, c.z - c.c * 9 + c.s * 1, y, 0.12)
    pasos(0.2)
    return { y, x: c.x, z: c.z }
  })
  await w(900)
  await shot('control')
  const pin = await D(() => {
    const c = game.life.control
    return [c.pincha(c.x - c.c * 1, c.z + c.s * 1), c.pincha(c.x - c.c * 1, c.z + c.s * 1)]
  })
  void k
  ok('los pinchos actúan una vez', pin[0] && !pin[1])
  // al bajar las estrellas se marcha el refuerzo
  await D(() => {
    game.state.d.wanted = game.state.d.heat = 0
    pasos(0.5)
  })
  ok(
    'sin estrellas no queda nadie',
    await D(() => !game.life.cops.length && !game.life.drones.length && !game.life.control && !game.life.officers.length),
  )
  if (mal.length) throw new Error(mal.join(' | '))
}
