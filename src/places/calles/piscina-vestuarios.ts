/** Vestuarios y bar de la piscina. */
import { L, GLASS, SMOOTH } from '../../world/surface'
import { RECINTO } from '../ajustes'
import { silla, mesa } from '../fachada'
import { type Obra } from './comun'

export function piscinaVestuarios(o: Obra) {
  const { map, cara } = o
  for (const i of [2272, 2271]) {
    const q = map.buildings[i],
      o = RECINTO,
      cx = (q.r[0] + q.r[4]) / 2,
      cz = (q.r[1] + q.r[5]) / 2,
      l = Math.hypot(o.x - cx, o.z - cz)
    const f = cara(i, [(o.x - cx) / l, (o.z - cz) / l], '#eceae2', 0.1, o.y + 0.04)
    f.panel(0, f.h, '#eceae2')
    f.panel(0, 0.5, '#c9a083', L.losa + 1, 0, f.w, 0.07)
    f.box(f.w + 0.3, 0.16, 1.5, 0, f.h - 0.12, 0.6, '#c98b6c', L.roof + 1)
    for (let k = -1; k <= 1; k++) f.box(0.16, f.h, 0.16, k * (f.w / 2 - 0.2), 0, 1.2, '#eceae2')
    if (i === 2272) {
      for (const [k, c] of [
        [-0.3, '#2f7fae'],
        [0.3, '#d5562f'],
      ] as const) {
        f.door(f.w * k, 1.1, 2.05, '#e8e6df', { trim: '#cfc8ba' })
        f.box(0.4, 0.4, 0.03, f.w * k + 1, 1.5, 0.08, c)
      }
      for (const k of [-0.43, -0.12, 0.12, 0.43]) f.win(f.w * k, 1.55, 1, 0.5, { c: '#cfd3d2' })
    } else {
      f.box(4.2, 1.15, 0.05, -1.5, 1.05, 0.07, '#10161a', GLASS)
      f.box(4.6, 0.08, 0.6, -1.5, 1, 0.3, '#e8e6df', SMOOTH)
      f.door(3.6, 1, 2.05, '#2f5f73', { trim: '#cfc8ba' })
      for (const u of [-3.5, 0, 3.5]) {
        mesa(f, u, 0, 3, '#e6e6e2')
        for (const e of [-1, 1]) silla(f, u + e * 0.75, 0, 3, (-e * Math.PI) / 2, 'blanca')
      }
    }
  }
}
