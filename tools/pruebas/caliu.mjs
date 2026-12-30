// El Caliu: base y puerta en la fachada de la explanada, llegada a pie, coches, terraza, presupuesto de dibujo e interior del bar.
import { comprueba, start } from './lib.mjs'
export default async (p, foto) => {
  const { ok, fin } = comprueba(),
    D = (f, a) => p.evaluate(f, a)
  await start(p)
  await D(() => {
    game.state.d.hour = 11
    // u, a la derecha de quien mira la puerta; v, hacia la explanada
    window.P = (u, v) => {
      const q = game.map.place('caliu')
      return [q.x + q.nz * u + q.nx * v, q.z - q.nx * u + q.nz * v]
    }
    window.mira = (u, v, pitch = 0.2) => {
      const q = game.map.place('caliu'),
        [x, z] = P(u, v)
      tp(x, z, Math.atan2(q.x - x, q.z - z), pitch)
    }
    mira(8, 36)
  })
  await p.waitForTimeout(2500)
  await foto('caliu-carretera')

  const b = await D(() => {
    const m = game.map,
      q = m.place('caliu'),
      casas = [1574, 1575, 1576].map(i => m.buildings[i])
    return {
      y: casas.map(c => c.y),
      cota: m.ground(...P(0, 0.4), 1e4) - q.y,
      norte: q.nz < -0.7 && q.nx < -0.4,
      puerta: m.doors.filter(d => d.g === q.g).every(d => Math.hypot(d.x - q.x, d.z - q.z) < 0.1),
    }
  })
  ok(
    'los tres cuerpos se apoyan en la cota de la explanada',
    b.y.every(y => y === 135.3),
    b.y.join(),
  )
  ok('la puerta da a la explanada y está a ras de suelo', b.norte && b.puerta && Math.abs(b.cota) < 0.25, b.cota)

  // ninguna pieza suelta: todo queda sobre la planta con sus aleros o, por debajo de 3,4 m, sobre la explanada
  const fuera = await D(() => {
    const m = game.map,
      casas = [1574, 1575, 1576].map(i => m.buildings[i].r),
      Y = m.buildings[1576].y,
      F = [
        222, 878, 223.3, 877.2, 228.9, 873.6, 243, 869.2, 253, 865.8, 256.5, 867.5, 261, 874, 268.5, 878.5, 278, 883.5, 276, 887, 270.8,
        891.8, 264.9, 895.7, 256.4, 900.2, 252, 897.5, 249, 896.5, 243, 895, 238, 891.5, 233, 889.5, 228, 886.5, 222, 882,
      ],
      // metros hasta el polígono; 0 si está dentro
      lejos = (r, x, z) => {
        let dentro = false,
          b = 1e9
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
          const [a, c, d, e] = [r[j], r[j + 1], r[i], r[i + 1]],
            k = Math.min(1, Math.max(0, ((x - a) * (d - a) + (z - c) * (e - c)) / ((d - a) ** 2 + (e - c) ** 2)))
          b = Math.min(b, Math.hypot(x - a - (d - a) * k, z - c - (e - c) * k))
          if (c > z !== e > z && x < ((a - d) * (z - e)) / (c - e) + d) dentro = !dentro
        }
        return dentro ? 0 : b
      },
      ALERO = 0.4
    let n = 0,
      peor = 0
    game.ext.borras.group.updateMatrixWorld(true)
    game.ext.borras.group.traverse(o => {
      if (o.name !== 'borras') return
      const p = o.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          y = p.getY(i)
        if (Math.hypot(x - 268, z - 898) > 45) continue
        n++
        const casa = Math.min(...casas.map(r => lejos(r, x, z))) - ALERO
        peor = Math.max(peor, y > Y + 3.4 ? casa : Math.min(casa, lejos(F, x, z)))
      }
    })
    return { n, peor }
  })
  ok('ninguna pieza sale más de 1 m de la planta', fuera.n > 5000 && fuera.peor < 1, JSON.stringify(fuera))

  // de la carretera a la puerta por el suelo real: se busca paso libre con el cuerpo de una persona
  const r = await D(() => {
    const m = game.map,
      S = 0.4,
      q = m.place('caliu'),
      clave = (i, j) => i * 1000 + j,
      [X, Z] = [226, 879],
      L = [[0, 0, m.ground(X, Z, 1e4), 0]],
      seen = new Set([clave(0, 0)])
    for (let k = 0; k < L.length && k < 40000; k++) {
      const [i, j, y, n] = L[k],
        x = X + i * S,
        z = Z + j * S
      if (Math.hypot(x - q.x, z - q.z) < 1) return { llega: true, metros: n * S, directo: Math.abs(q.x - X) + Math.abs(q.z - Z) }
      for (const [a, c] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = X + (i + a) * S,
          v = Z + (j + c) * S,
          o = clave(i + a, j + c)
        if (seen.has(o) || Math.hypot(u - X, v - Z) > 60) continue
        const g = m.ground(u, v, y)
        if (Math.abs(g - y) > 0.35 || m.blocked(u, v, 0.35, g)) continue
        seen.add(o)
        L.push([i + a, j + c, g, n + 1])
      }
    }
    return { llega: false }
  })
  ok('se llega a pie desde la carretera sin rodeos', r.llega && r.metros < r.directo * 1.25, JSON.stringify(r))

  // y con el propio personaje, andando recto hacia la puerta
  await D(() => {
    mira(0, 14)
    game.input.keys.add('KeyW')
  })
  let d = 99
  for (let i = 0; i < 40 && d > 1.6; i++) {
    await p.waitForTimeout(400)
    d = await D(() => Math.hypot(game.x - game.map.place('caliu').x, game.z - game.map.place('caliu').z))
  }
  await D(() => game.input.keys.delete('KeyW'))
  await p.waitForTimeout(500)
  ok('andando recto se alcanza la puerta', d <= 1.6, d)
  const l = await D(() => label())
  ok('la puerta invita a entrar', l === 'Entrar en el Caliu', l)
  await foto('caliu-puerta')

  const c = await D(() => {
    const m = game.map,
      F = m.filas.filter(f => f.suelta),
      q = m.place('caliu'),
      local = (x, z) => [(x - q.x) * q.nz - (z - q.z) * q.nx, (x - q.x) * q.nx + (z - q.z) * q.nz],
      esquinas = F.flatMap(f =>
        [-2.4, 0, 2.4].flatMap(a =>
          [-1, 1].map(b => [f.x + Math.sin(f.yaw) * a + Math.cos(f.yaw) * b, f.z + Math.cos(f.yaw) * a - Math.sin(f.yaw) * b]),
        ),
      ),
      S = game.ext.seats.filter(s => s.place === 'caliu')
    let paso = 0
    for (let v = 0.5; v < 16; v += 0.25) for (const u of [-0.7, 0, 0.7]) if (m.blocked(...P(u, v), 0.3, m.ground(...P(u, v), 1e4))) paso++
    return {
      n: F.length,
      calzada: Math.min(...esquinas.map(e => m.calzada(...e, false))),
      dentro: esquinas.filter(e => m.blocked(...e, 0.1, m.ground(...e, 1e4))).length,
      cerca: Math.min(...esquinas.map(e => Math.hypot(...local(...e)))),
      paso,
      sillas: S.length,
      // la silla más próxima al eje de la puerta, y a la calzada
      eje: Math.min(...S.map(s => Math.abs(local(s.x, s.z)[0]))),
      via: Math.min(...S.map(s => m.calzada(s.x, s.z, false))),
    }
  })
  ok('cuatro coches, fuera de la calzada y lejos de la puerta', c.n === 4 && c.calzada > 1 && !c.dentro && c.cerca > 10, JSON.stringify(c))
  ok('el paso hasta la puerta queda libre', c.paso === 0, c.paso)
  ok('siete mesas, sin invadir el paso ni la calzada', c.sillas === 28 && c.eje > 1.2 && c.via > 3, [c.sillas, c.eje, c.via].join())

  await D(() => mira(9, 20))
  await p.waitForTimeout(2500)
  const v = await D(() => {
    const V = game.life.parked.filter(v => v.x > 238 && v.x < 254 && v.z > 883 && v.z < 894),
      i = game.r.info
    i.autoReset = false
    i.reset()
    game.render(0)
    const t = [i.render.calls, Math.round(i.render.triangles / 1000)]
    i.autoReset = true
    return { n: V.length, t }
  })
  ok('los cuatro coches están aparcados', v.n === 4, v.n)
  ok('menos de 220 llamadas y 500 mil triángulos', v.t[0] <= 220 && v.t[1] <= 500, v.t.join())
  await foto('caliu-explanada')

  // por detrás, donde se ve entera la cubierta del nordeste
  await D(() => tp(297, 902, Math.atan2(283 - 297, 900 - 902)))
  await p.waitForTimeout(2200)
  await foto('caliu-detras')
  await D(() => {
    game.state.d.hour = 22
    mira(3, 15)
  })
  await p.waitForTimeout(2200)
  await foto('caliu-noche')
  await D(async () => {
    game.state.d.hour = 13
    const q = game.map.place('caliu')
    await game.act.enter(q, q.kind)
  })
  await p.waitForTimeout(900)
  const s = await D(() => game.room?.spots.map(k => k.id) ?? [])
  ok('el interior del bar sigue con su barra', s.includes('order'), s.join())
  await D(() => game.act.leave())
  await p.waitForTimeout(900)
  const f = await D(() => Math.hypot(game.x - game.map.place('caliu').x, game.z - game.map.place('caliu').z))
  ok('al salir se vuelve a la puerta', f < 4 && !(await D(() => !!game.room)), f)
  fin()
}
