// Vecinos con perro, barriendo y regando: aparecen, no atraviesan muros y se ven bien.
import { ligero, start } from './lib.mjs'
export default async (p, foto) => {
  await start(p)
  const mal = [],
    ok = (n, v) => {
      console.log(n, v)
      if (!v) mal.push(n)
    },
    D = (f, a) => p.evaluate(f, a)
  const shot = await ligero(p, foto)
  const r = await D(() => {
    const L = game.life,
      P = game.map.nearestRoad(-90, 60)
    game.step = () => {}
    let primero = 0,
      muro = 0,
      n = 0,
      suelto = 0,
      huele = 0
    for (let t = 0; t < 180 * 20; t++) {
      L.update(1 / 20, P.x, P.z, 170, [], 1, 12)
      for (const [d, q] of L.perros) {
        primero ||= t / 20 + 0.01
        n++
        if (game.map.blocked(q.p.x, q.p.z, 0.08, q.p.y + 0.4)) muro++
        if (Math.hypot(q.p.x - d.x, q.p.z - d.z) > 2.2) suelto++
        if (q.p.huele > 0) huele++
      }
    }
    return { primero, muro: +((muro / n) * 100).toFixed(1), suelto, huele: +((huele / n) * 100).toFixed(1), dentro: L.perros.size }
  })
  console.log(JSON.stringify(r))
  ok('perro en tres minutos', r.primero > 0)
  ok('no atraviesa muros', r.muro < 3)
  ok('no se suelta', r.suelto === 0)
  await D(async () => {
    const { Perro } = await import('/src/world/perro.ts'),
      V = game.cam.position.constructor,
      L = game.life,
      S = L.scenes,
      Q = game.map.place('piscina')
    window.V3 = V
    window.enfoca = (x, y, z, a, d, h) => {
      game.camera = () => {
        game.cam.position.set(x + Math.sin(a) * d, y + h, z + Math.cos(a) * d)
        game.cam.lookAt(new V(x, y + 0.55, z))
      }
    }
    game.state.d.hour = 10
    game.step = () => game.camera(0.016)
    window.X = Q.x + Q.nx * 4
    window.Z = Q.z + Q.nz * 4
    window.Y = game.map.ground(X, Z, 1e4)
    game.x = X
    game.z = Z
    game.y = Y
    game.me.root.visible = false
    window.D4 = [0, 1, 2, 3].map(i => {
      const q = new Perro(i),
        d = { x: X + (i - 1.5) * 1.2, z: Z, yaw: 0 }
      q.pon(d.x, d.z, 0)
      L.group.add(q.root)
      for (let t = 0; t < 40; t++) {
        q.huele = i === 2 ? 1 : 0
        d.z += i === 1 ? 0 : 0.05
        q.update(0.04, d, new V(d.x - 0.3, Y + 0.85, d.z), game.map, i === 1)
      }
      return q
    })
    enfoca(X + 1, Y, Z + 1.6, 0.9, 2.3, 0.8)
  })
  await shot('perros')
  await D(() => D4.forEach(q => q.dispose()))
  for (const [id, h] of [
    ['barre', 9],
    ['riega', 9],
  ]) {
    await D(
      ([id, h]) => {
        const S = game.life.scenes,
          s = S.list.find(s => s.id === id && Math.hypot(s.x + 40, s.z) < 260)
        S.actors.slice().forEach(a => S.quita(a))
        game.x = s.x
        game.z = s.z
        for (let t = 0; t < 60 * 20; t++) {
          S.update(1 / 20, s.x + 6, s.z + 6, 1, h, false)
          const a = S.actors.find(a => a.s === s)
          if (a?.a.pose === id && a.wait < 4) break
        }
        const a = S.actors.find(a => a.s === s)
        window.A = a
        enfoca(a.x, a.y + 0.2, a.z, a.yaw + (id === 'riega' ? 1.4 : 0.7), 3, 1.3)
      },
      [id, h],
    )
    ok(`${id} con su objeto`, await D(id => A.a.pose === id && !!A.prop, id))
    await shot(id)
  }
  if (mal.length) throw new Error(mal.join(' | '))
}
