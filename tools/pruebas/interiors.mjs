// Interiores según los croquis del autor: puntos accesibles, cámara fuera de los tabiques, coste y memoria.
import { comprueba, start } from './lib.mjs'
const SALAS = {
  lacova: { puntos: ['order', 'slot', 'job:lacova', 'tabac'], vistas: [null, [0.3, -3.8, Math.PI], [-1.1, 2, 2.3]] },
  jackpot: { puntos: ['order', 'slot', 'naves', 'saltos', 'tabac'], vistas: [null, [-2.9, 2.7, 0], [3.4, -1.1, 1.6]] },
}
export default async (p, foto) => {
  const { ok, fin } = comprueba()
  await start(p)
  await revisa(p, foto, ok, SALAS)
  fin()
}
/** Recorre cada sala: puntos, cámara, coste y vistas. */
export async function revisa(p, foto, ok, salas) {
  const D = (f, a) => p.evaluate(f, a)
  for (const [id, { puntos, vistas }] of Object.entries(salas)) {
    await D(async id => {
      const q = game.map.place(id)
      await game.act.enter(q, q.kind)
    }, id)
    await p.waitForTimeout(700)
    const r = await D(puntos => {
      const R = game.room,
        s = R.start,
        falta = puntos.filter(k => !R.spots.some(q => q.id === k)),
        lejos = R.spots
          .filter(k => ![0, -0.8, 0.8].some(e => R.camino(s.x, s.z, k.x + e, k.z).length) && Math.hypot(k.x - s.x, k.z - s.z) > 0.6)
          .map(k => k.id),
        dentro = R.spots.filter(k => !k.id.startsWith('sit') && R.collide(k.x, k.z, 0.28, 0.4).hit).map(k => k.id)
      return { falta, lejos, dentro, entrada: R.collide(s.x, s.z, 0.28, 0.4).hit }
    }, puntos)
    ok(`${id}: se llega a todo`, !r.falta.length && !r.lejos.length && !r.dentro.length && !r.entrada, JSON.stringify(r))
    // una vuelta de cámara en cada punto: nunca dentro de un tabique
    const tapada = await D(async () => {
      const R = game.room,
        mal = []
      for (const k of R.spots) {
        game.x = k.x
        game.z = k.z
        for (let i = 0; i < 4; i++) {
          game.camYaw = 0.4 + (i * Math.PI) / 2
          game.camPitch = 0.15
          game.eye.set(0, 0, 0)
          await new Promise(q => requestAnimationFrame(q))
          const c = game.cam.position,
            t = R.solids.find(s => s.top > 2.5 && c.y < s.top && dentroDe(s.r, c.x, c.z))
          if (t) mal.push(`${k.id} ${i}`)
        }
      }
      return mal
      function dentroDe(r, x, z) {
        let s = false
        for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
          if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) s = !s
        return s
      }
    })
    ok(`${id}: la cámara no entra en los tabiques`, !tapada.length, tapada.join(', '))
    for (const [i, v] of vistas.entries()) {
      await D(v => {
        const s = game.room.start,
          [x, z, a] = v ?? [s.x, s.z, Math.PI]
        game.x = x
        game.z = z
        game.yaw = game.camYaw = a
        game.camPitch = 0.32
      }, v)
      await p.waitForTimeout(450)
      await foto(`${id}-${i + 1}`)
    }
    const c = await D(() => ({ ...game.r.info.render }))
    ok(`${id}: coste`, c.calls < 60 && c.triangles < 110000, `${c.calls} llamadas, ${c.triangles} triángulos`)
    await D(() => game.act.leave())
    await p.waitForFunction(() => !game.room && game.mode === 'walk')
  }
}
