/** Bar Jackpot, en el chaflán de la rotonda. */
import * as THREE from 'three'
import { L, GLASS, METAL, SMOOTH } from '../../world/surface'
import { FONT, Fachada } from '../fachada'
import { MUROS, type Obra } from './comun'
import { pergola } from './plaza-barcelona'

export function jackpot(o: Obra) {
  const { map, t, cara, seats } = o
  const g = o.g
  {
    const o = map.place('jackpot'),
      BL = '#e6e3da',
      W = '#e8e6de',
      Z = '#7d7f82',
      br = '#a38d78'
    cara(214, [o.nx, o.nz], br, 0.1, o.y + 0.05)
    const y = o.y + 0.05
    const f = new Fachada(g, t, o.x, y, o.z, o.nx, o.nz, o.len, 9),
      h = map.buildings[214].y + 9.2 - y
    f.panel(-1.5, 4.55, W, L.plaster + 1, 0, f.w, 0.06)
    f.box(f.w, 1.2 + 1.5, 0.09, 0, -1.5, 0.03, Z, L.plaster + 1)
    f.shutter(0, 1.65, 2.75, '#a3a8ab', 0.22)
    f.box(0.9, 2.1, 0.06, 0, 0.5, 0.05, '#b9bec1', METAL)
    f.box(0.74, 1.7, 0.06, 0, 0.72, 0.065, '#10161a', GLASS)
    for (let i = 0; i < 3; i++)
      f.box(2 + i * 0.02, 0.17, 0.95 - i * 0.3, 0, 0.34 - i * 0.17, 0.47 - i * 0.15 + ((0.3 * i) / 2) * 0 + 0.02, '#9a5540', L.concrete + 1)
    f.box(1.7, 0.3, 0.12, 0, 3.08, 0.16, '#17100f')
    f.text('jackpot', 512, 1.6, 0.26, 0, 3.23, 0.23, (k, a, b) => {
      k.fillStyle = '#ff4b2e'
      k.font = `800 74px "Courier New",monospace`
      k.fillText('JACKPOT', a / 2, b / 2 + 3)
    })
    f.plaque(0.98, 1.75)
    const dirs: [number, number, number][] = [
      [0.46, -0.88, 0],
      [-0.05, 0.99, 1],
    ]
    for (const [, , lado] of dirs) {
      const r = map.buildings[214].r,
        q: number[][] = []
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length,
          l = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]),
          mx = (r[i] + r[j]) / 2,
          mz = (r[i + 1] + r[j + 1]) / 2,
          d = Math.hypot(mx - o.x, mz - o.z)
        if (l > 4 && d < 9) q.push([mx, mz, l, d, r[j] - r[i], r[j + 1] - r[i + 1]])
      }
      q.sort((a, b) => b[2] - a[2])
      const e = q[lado]
      if (!e) continue
      let nx = e[5] / e[2],
        nz = -e[4] / e[2]
      if (map.blocked(e[0] + nx * 0.8, e[1] + nz * 0.8, 0.1, y + 1)) {
        nx = -nx
        nz = -nz
      }
      const s = new Fachada(g, t, e[0], y, e[1], nx, nz, e[2], h)
      MUROS[1000 + lado] = { c: br, s: 0.1, n: [nx, nz] }
      const lk = Math.sign((o.x - e[0]) * nz - (o.z - e[1]) * nx) || 1,
        bw = lado ? s.w : s.w * 0.74,
        bu = lado ? 0 : (lk * (s.w - bw)) / 2
      s.panel(-2, 5.05, W, L.plaster + 1, bu, bw)
      s.box(bw, 3.2, 0.09, bu, -2, 0.03, Z, L.plaster + 1)
      s.box(s.w + 0.05, 0.22, 0.3, 0, 3.05, 0.12, '#7d573f', L.plaster + 1)
      if (lado === 0) {
        const k = Math.sign((o.x - e[0]) * nz - (o.z - e[1]) * nx) || 1
        s.box(0.55, 0.22, 0.02, k * (s.w / 2 - 1.1), 2.6, 0.07, '#eceae4')
        s.text('avcat', 220, 0.52, 0.2, k * (s.w / 2 - 1.1), 2.71, 0.085, (c, a, b) => {
          c.fillStyle = '#23272e'
          c.font = `700 32px ${FONT}`
          c.fillText('AVINGUDA DE', a / 2, b * 0.3)
          c.fillText('CATALUNYA', a / 2, b * 0.74)
        })
        const F = (q: number) => k * (s.w / 2 - q * s.w)
        s.box(1.05, 1.55, 0.42, F(0.37), 1.7, 0.3, '#d9dad6', SMOOTH)
        for (const q of [0.42, 1.12])
          s.add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18).rotateX(Math.PI / 2), F(0.37) - k * 0.12, 1.7 + q, 0.52, '#2a2e31')
        for (const e of [-0.4, 0.4]) s.box(0.05, 0.05, 0.5, F(0.37) + e, 1.62, 0.28, '#8f9396', METAL)
        s.shutter(F(0.59), 3.3, 2.75, '#70757a')
        s.win(F(0.79), 1.15, 0.7, 1.2, { bars: true, c: '#3a3d40' })
        s.door(F(0.91), 0.95, 2.3, '#3a2a20')
        for (const q of [3.95, 6.95]) {
          s.win(F(0.2), q, 2.2, 1.55, { c: BL, blind: q > 5 ? 1 : 0.18, bc: BL, sill: '#9a7d68' })
          s.win(F(0.56), q, 1.45, 1.35, { c: BL, blind: 0.85, bc: BL, sill: '#9a7d68' })
          s.win(F(0.83), q, 1.2, 1.3, { c: BL, blind: q > 5 ? 0.6 : 0.75, bc: BL, sill: '#9a7d68' })
        }
        s.pipe(F(0.985), h, '#aeb4b6')
        pergola(map, s, -k, s.w * 0.3, 6.8, 1.45, 3.95, seats)
        for (let i = 0; i < 3; i++) s.box(s.w, 0.025, 0.025, 0, 2.86 + i * 0.09, 0.1 + i * 0.015, '#1d1d1f')
      } else {
        s.win(-0.9, 1.05, 0.9, 1.45, { bars: true, blind: 0.2 })
        s.door(1.1, 0.95, 2.2, '#4c6640', { step: '#9a5540' })
        for (const u of [-1.5, 1.5])
          for (const q of [3.95, 6.95]) s.win(u, q, 1.2, 1.3, { c: '#e6e3da', blind: 0.9, bc: '#e6e3da', sill: '#b9a58d' })
      }
    }
    // cuerpo alto que vuela sobre el chaflán y banderola
    const w = f.w / 2,
      sh = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0.2, 0.75)])
    const vol = new THREE.ExtrudeGeometry(sh, { depth: h - 3.35, bevelEnabled: false })
    vol.rotateX(-Math.PI / 2)
    vol.scale(1, 1, -1)
    vol.index ?? 0
    const vp = vol.getAttribute('position')
    for (let i = 0; i < vp.count; i += 3) {
      const a = [vp.getX(i + 1), vp.getY(i + 1), vp.getZ(i + 1)]
      vp.setXYZ(i + 1, vp.getX(i + 2), vp.getY(i + 2), vp.getZ(i + 2))
      vp.setXYZ(i + 2, a[0], a[1], a[2])
    }
    vol.computeVertexNormals()
    f.add(vol, 0, 3.35, 0, br, L.plaster + 1)
    f.box(0.07, 0.07, 0.9, -w + 0.1, 3.15, 0.5, '#4a4f55', METAL)
    f.box(0.16, 0.42, 0.95, -w + 0.1, 3.05, 0.95, '#eceae4', 0)
    f.box(0.16, 0.95, 0.95, -w + 0.1, 2.08, 0.95, '#c9202b', 0)
    for (const s of [-1, 1]) {
      const q = t.cell('avinguda', 200, 90, k => {
          k.fillStyle = '#1d1f22'
          k.font = `700 36px ${FONT}`
          k.fillText('BAR', 100, 24)
          k.fillText("L'AVINGUDA", 100, 64)
        }),
        p = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) => {
          const [x, z] = f.at(-w + 0.1 + s * 0.085, 0.95 - s * a * 0.44)
          return [x, y + 3.26 + b * 0.2, z]
        })
      t.quad(q, p)
    }
  }
}
