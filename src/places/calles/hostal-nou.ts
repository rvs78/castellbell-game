/** Hostal Nou y las casas contiguas. */
import * as THREE from 'three'
import { boxRing, rnd } from '../../world/map'
import { L } from '../../world/surface'
import { FONT, IRON, silla, mesa } from '../fachada'
import { type Obra } from './comun'

export function hostalNou(o: Obra) {
  const { map, cara, seats } = o
  {
    const f = cara(611, [map.place('hostalnou').nx, map.place('hostalnou').nz], '#dcd9cf', 0.1, map.place('hostalnou').y + 0.05),
      w = f.w
    f.panel(0, 3.1, '#85888b')
    f.plinth(0.35, '#6c6f72', L.concrete + 1)
    f.box(w, 0.16, 0.3, 0, 3.12, 0.12, '#6d6f70')
    const a = f.awning(7, 3.05, 1.3, '#ece8df', -0.9, '#8d3a3f')
    f.text('hostal', 1024, 6.6, 0.26, -0.9, a.y, a.v, (k, W, H) => {
      k.fillStyle = '#8f1f2b'
      k.font = `800 40px ${FONT}`
      k.fillText('HOSTAL NOU', W / 2, H / 2 + 1)
      k.font = `600 26px ${FONT}`
      k.fillText('PIZZERIA', W * 0.17, H / 2 + 1)
      k.fillText('RESTAURANT', W * 0.83, H / 2 + 1)
    })
    f.door(1.2, 1.25, 2.3, '#4a2f20', { glass: true, step: '#8a8987' })
    for (const u of [-3.35, -1.1]) {
      f.win(u, 1, 1.45, 1.5, { c: '#4a3a30', bars: true, blind: 0.15 })
      f.box(1.3, 0.2, 0.24, u, 0.74, 0.2, '#a5563a')
      for (let i = 0; i < 9; i++)
        f.add(new THREE.IcosahedronGeometry(0.11, 0), u - 0.55 + i * 0.14, 1 + rnd(i + u) * 0.1, 0.22, i % 3 ? '#4d7a3f' : '#c5283d')
    }
    ;[
      ['menu1', -4.75, ['PIZZES', 'TORRADES', 'BRASA', 'TAPES']],
      ['menu2', -2.22, ['MENÚ', 'DEL DIA', 'CARTA']],
      ['menu3', 0.02, ['ENTREPANS', 'PLATS', 'COMBINATS']],
    ].forEach(([k, u, l]) => {
      f.box(0.52, 0.8, 0.03, u as number, 1.35, 0.07, '#1f5a41')
      f.text(k as string, 150, 0.5, 0.78, u as number, 1.75, 0.092, (c, W, H) => {
        c.fillStyle = '#eef3ea'
        c.font = `700 27px ${FONT}`
        ;(l as string[]).forEach((s, i) => c.fillText(s, W / 2, (H * (i + 0.7)) / ((l as string[]).length + 0.4)))
      })
    })
    f.box(0.7, 1.1, 0.05, 2.35, 0.85, 0.07, '#1b1d1c')
    f.box(0.76, 1.16, 0.03, 2.35, 0.82, 0.055, '#5a3a24')
    for (let i = 0; i < 4; i++) f.box(0.4 - (i % 2) * 0.1, 0.035, 0.01, 2.35, 1.7 - i * 0.2, 0.1, '#e9e6df')
    f.door(3.6, 0.85, 2.15, '#c9ccc8', { trim: '#75787a' })
    f.shutter(5.1, 1.5, 2.2, '#dcdcd6')
    for (const u of [-4.05, 0.02]) {
      f.box(0.05, 0.2, 0.18, u, 2.35, 0.1, IRON)
      f.box(0.16, 0.28, 0.16, u, 2.2, 0.22, '#2b2f2c')
      f.box(0.1, 0.16, 0.1, u, 2.26, 0.22, '#ffe2a8')
    }
    for (const u of [-4, -1.9, 0.9]) f.win(u, 3.95, 1.45, 1.25, { c: '#33383c', blind: 0 })
    f.balcony(4.4, 3.6, 2.4, 0.7, '#b9b6ad', { style: 'fina' })
    f.win(4.4, 3.6, 1.5, 2.05, { c: '#8a6a50', blind: 0.8, bc: '#b98f73' })
    f.box(0.95, 1.2, 0.4, 3, 3.3, 0.25, '#dcdedb')
    for (const q of [0.32, 0.88]) f.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16).rotateX(Math.PI / 2), 3, 3.3 + q, 0.47, '#2a2e31')
    for (let i = 0; i < Math.round(w / 0.24); i++)
      f.add(
        new THREE.CylinderGeometry(0.11, 0.11, 0.4, 6, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2),
        -w / 2 + 0.12 + i * 0.24,
        f.h + 0.02,
        0.06,
        '#a9573a',
      )
    f.box(0.1, 0.9, 0.5, -w / 2 + 0.15, 3.9, 0.35, '#c9202b')
    f.box(0.11, 0.3, 0.5, -w / 2 + 0.15, 4.8, 0.35, '#eceae4')
    // acera, parterre y terraza
    const Y = (u: number, v: number) => {
      const [x, z] = f.at(u, v)
      return Math.max(map.terrain(x, z), map.terrain(x + 0.5, z + 0.5)) + 0.1 - f.y
    }
    for (const [i, u] of [-5, -2.9, -0.8, 3.3, 5.2].entries()) {
      const v = 2.05 + (i % 2) * 0.5,
        y = Y(u, v),
        [x, z] = f.at(u, v)
      mesa(f, u, y, v, '#e6e6e2')
      map.addSolid({ r: boxRing(x, z, 0.34, 0.34, f.ry), bottom: f.y - 2, top: f.y + 1 })
      for (const a of [0, 1, 2]) {
        const e = a * 2.09 + i,
          U = u + Math.sin(e) * 0.74,
          V = v + Math.cos(e) * 0.74
        silla(f, U, y, V, e + Math.PI, 'blanca')
        const [sx, sz] = f.at(U, V)
        seats.push({ place: 'hostalnou', x: sx, y: f.y + y, z: sz, yaw: f.ry + e + Math.PI })
      }
    }
    for (let i = 0; i < 26; i++) {
      const u = -13 + i * 0.55,
        v = 4.7 + rnd(i) * 1.6,
        y = Y(u, v) - 0.1,
        r = 0.2 + rnd(i + 5) * 0.22
      for (let k = 0; k < 6; k++)
        f.add(
          new THREE.IcosahedronGeometry(r * (0.6 + rnd(i * 4 + k) * 0.5), 1),
          u + (rnd(i + k) - 0.5) * 0.9,
          y + r * (0.4 + k * 0.22),
          v + (rnd(i * 2 + k) - 0.5) * 0.5,
          (i * 7 + k) % 15 ? ['#5a7a3c', '#6f8f4a', '#7c8a63', '#4f6d38'][(i + k) % 4] : '#a4587e',
          L.forest + 1,
        )
    }
    const k = cara(610, [f.nx, f.nz], '#c89a6c', 0.1)
    k.panel(0, 3, '#c7ab7c', L.rubble + 1)
    for (const y of [3.4, 6.4])
      if (y < k.h - 2) {
        k.balcony(-0.5, y, k.w - 2, 1, '#c89a6c', { style: 'fina', rail: '#3a2a20' })
        for (const u of [-3, 0.5, 3]) k.win(u, y, 1.5, 2.1, { c: '#e6e3da', blind: 0.7, bc: '#e9e4d6' })
        k.awning(k.w - 3, y + 2.75, 1, '#c9a77a', -0.5, '#f0ead8')
      }
    k.door(1, 1.2, 2.3, '#5a3a24', { trim: '#c4b08a' })
    k.win(-3, 1, 1.2, 1.2, { bars: true })
    k.eave(k.h - 0.1, '#a9573a')
    const b = cara(605, [f.nx, f.nz], '#d9d5c9', 0.1)
    b.panel(0, b.h, '#dcd8cc', L.flaked + 1)
    for (const u of [-2.3, 1.9]) b.win(u, 0.5, 0.62, 1.7, { c: '#57483b' })
    b.door(-0.2, 0.85, 2.1, '#5b7391')
    b.eave(b.h - 0.08, '#a9573a')
  }
}
