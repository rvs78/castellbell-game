// Esconderse tras un edificio o en un local hace perder estrellas; a la vista, apenas.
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
    game.state.d.hour = 11
    at('lacova', 4)
    window.pasos = (s, cada) => {
      for (let i = 0; i < s * 30; i++) {
        if (cada?.()) return i / 30
        game.state.d.hour = 11
        game.step(1 / 30, false)
      }
      return s
    }
    // la detención se anota y no abre su ficha
    window.presos = 0
    window.libre = true
    game.act.busted = async () => {
      if (libre) return
      presos++
      game.state.d.wanted = game.state.d.heat = 0
    }
  })
  // a la vista: un agente al lado que no puede llegar
  const v = await D(() => {
    game.state.addWanted(2)
    pasos(70, () => {
      game.state.d.heat = 2
      return game.life.ojos === 0
    })
    const visto = game.life.ojos === 0,
      h = game.state.d.heat
    pasos(12)
    return { visto, baja: h - game.state.d.heat, escondido: game.state.escondido, agentes: game.life.officers.length }
  })
  console.log(JSON.stringify(v))
  ok('la policía llega y te ve', v.visto)
  ok('a la vista casi no bajan', v.baja < 0.2 && !v.escondido)
  // un salto a la otra punta de la manzana, tapado por las casas
  const o = await D(() => {
    const L = game.life,
      libre = []
    for (let a = 0; a < 6.28; a += 0.2)
      for (const r of [30, 40, 50]) {
        const x = game.x + Math.sin(a) * r,
          z = game.z + Math.cos(a) * r
        if (!game.map.blocked(x, z, 0.6, game.map.terrain(x, z) + 0.4) && game.map.water(x, z) === null) libre.push([x, z])
      }
    // el punto donde nadie lo vea durante más tiempo
    const c = libre
      .map(q => [
        ...q,
        Math.min(...L.cops.map(c => Math.hypot(c.v.x - q[0], c.v.z - q[1])), ...L.officers.map(c => Math.hypot(c.x - q[0], c.z - q[1]))),
      ])
      .sort((a, b) => b[2] - a[2])
    let mejor = 0
    for (const q of c.slice(0, 12)) {
      tp(q[0], q[1], 0)
      game.state.d.wanted = game.state.d.heat = 2
      game.state.sin = 0
      for (const c of [...L.cops, ...L.officers]) c.ve = false
      const ultima = [...L.ultima]
      pasos(0.5)
      if (L.ojos < 0.3) continue
      const t = pasos(70, () => game.state.d.wanted < 2 || L.ojos === 0)
      mejor = Math.max(mejor, L.ojos === 0 ? 0 : t)
      if (mejor)
        return {
          t,
          wanted: game.state.d.wanted,
          escondido: game.state.escondido,
          quieta: Math.hypot(L.ultima[0] - ultima[0], L.ultima[1] - ultima[1]),
        }
    }
    return { t: 0 }
  })
  console.log(JSON.stringify(o))
  ok('escondido se pierde una estrella en 20-32 s', o.t > 20 && o.t < 32 && o.wanted === 1)
  ok('buscan en el último lugar donde te vieron', o.quieta < 1)
  await w(400)
  await shot('escondido')
  ok('el marcador lo dice', await D(() => document.querySelector('#wanted').dataset.t === 'Escondido'))
  // entrar en un bar sin que nadie mire
  await D(() => {
    game.state.d.wanted = game.state.d.heat = 0
    pasos(1)
    at('lacova', 1.5)
    game.state.addWanted(1)
  })
  const dentro = () => p.waitForFunction(() => game.room && game.mode === 'walk' && !game.act.busy, null, { timeout: 9000 }),
    entra = () => D(() => void game.act.enter(game.map.place('lacova'), 'bar'))
  await entra()
  await dentro()
  await w(300)
  ok('nadie te vio entrar', await D(() => game.expuesto.despiste.t < 0))
  ok('dentro se cansan', (await D(() => pasos(60, () => !game.state.d.wanted))) < 45)
  await D(() => void game.act.leave())
  await p.waitForFunction(() => !game.room && game.mode === 'walk', null, { timeout: 9000 })
  // entrar con un agente detrás
  await D(() => {
    at('lacova', 2.5)
    game.state.addWanted(1)
    pasos(60, () => game.life.ojos === 0)
    window.libre = false
  })
  await entra()
  await dentro()
  await w(200)
  const e = await D(() => {
    const t = game.expuesto.despiste.t,
      s = pasos(24, () => game.expuesto.despiste?.a)
    return { t, s }
  })
  console.log(JSON.stringify(e))
  ok('si te vieron, un agente entra a los 20 s', e.t > 15 && Math.abs(e.s - e.t) < 1)
  await D(() => {
    // en el comedor del fondo, de cara a la puerta: el agente tiene que rodear mesas, columna y tabiques
    game.z = -game.room.d / 2 + 1.95
    game.x = 0
    game.yaw = game.camYaw = 0
    pasos(0.7)
  })
  await shot('agente')
  await D(() => pasos(14, () => presos))
  ok('te detiene dentro', (await D(() => presos)) === 1)
  if (mal.length) throw new Error(mal.join(' | '))
}
