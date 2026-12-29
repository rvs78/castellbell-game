/** Mobiliario de las calles sin modelar a mano: bolardos, bancos, papeleras, jardineras y cables entre fachadas. Genérico, no copiado de un sitio concreto. */
import * as THREE from 'three'
import { Geo } from './geo'
import { alero, boxRing, type Building, inPoly, rnd, type WorldMap } from './map'
import { L, METAL, solid } from './surface'

/** Lado de cada sector: todo lo que cae en él es una sola malla. */
const SECTOR = 150,
  CALLES = ['residential', 'living_street', 'pedestrian', 'tertiary', 'unclassified']
export interface Pieza {
  t: 'bolardo' | 'banco' | 'papelera' | 'jardinera' | 'cable'
  x: number
  z: number
}
export class Mobiliario {
  group = new THREE.Group()
  piezas: Pieza[] = []
  private sectores = new Map<string, { g: Geo; x: number; z: number; m?: THREE.Mesh }>()
  constructor(private map: WorldMap) {
    this.esquinas()
    this.aceras()
    this.cables()
    for (const s of this.sectores.values()) {
      s.m = new THREE.Mesh(s.g.build(), solid)
      s.m.castShadow = s.m.receiveShadow = true
      s.m.matrixAutoUpdate = false
      this.group.add(s.m)
    }
  }
  update(x: number, z: number, q: number) {
    const D = [80, 110, 190][q]
    for (const s of this.sectores.values()) {
      const d = Math.max(Math.abs(s.x - x), Math.abs(s.z - z)) - SECTOR / 2
      s.m!.visible = d < D
      // la sombra repite la llamada de dibujo: solo donde se está
      s.m!.castShadow = d < 12
    }
  }
  private en(x: number, z: number) {
    const i = Math.floor(x / SECTOR),
      j = Math.floor(z / SECTOR),
      k = i + ',' + j
    let s = this.sectores.get(k)
    if (!s) this.sectores.set(k, (s = { g: new Geo(), x: (i + 0.5) * SECTOR, z: (j + 0.5) * SECTOR }))
    return s.g
  }
  /** Sitio firme, seco, llano y fuera de lo modelado a mano, de puertas, locales y de cualquier calzada. */
  private libre(x: number, z: number, r: number, margen: number) {
    const m = this.map,
      y = m.terrain(x, z)
    if (![2, 7].includes(m.classAt(x, z)) || m.slope(x, z) > 0.14 || m.enAcera(x, z) || m.blocked(x, z, r, y + 0.4)) return false
    if (m.doors.some(d => Math.abs(d.x - x) < 3 && Math.abs(d.z - z) < 3 && Math.hypot(d.x + d.nx - x, d.z + d.nz - z) < r + 1.2))
      return false
    if (m.places.some(p => Math.hypot(p.x - x, p.z - z) < 14) || m.pasos.some(p => Math.hypot(p.x - x, p.z - z) < p.l + 4)) return false
    if (this.piezas.some(p => p.t !== 'cable' && Math.hypot(p.x - x, p.z - z) < r + 0.7)) return false
    return this.map.calzada(x, z) > margen
  }
  /** Si hay fachada a menos de 7 m en esa dirección: el mobiliario es de calle, no de prado. */
  private fachada(x: number, z: number, dx: number, dz: number) {
    const y = this.map.terrain(x, z) + 1.5
    for (let d = 0.5; d < 7; d += 0.5) if (this.map.blocked(x + dx * d, z + dz * d, 0.1, y)) return true
    return false
  }
  private choque(x: number, z: number, hx: number, hz: number, a: number, h: number) {
    const y = this.map.terrain(x, z)
    this.map.addSolid({ r: boxRing(x, z, hx, hz, a), bottom: y - 2, top: y + h })
  }
  private bolardo(x: number, z: number) {
    const g = this.en(x, z),
      y = this.map.terrain(x, z)
    g.layer = METAL
    g.cyl(0.055, 0.06, 0.85, x, y + 0.42, z, '#4a4f52', 9)
    g.cyl(0.062, 0.062, 0.05, x, y + 0.72, z, '#c9cdcb', 9)
    g.ball(0.058, x, y + 0.86, z, '#4a4f52', 1, 0.6, 1)
    this.choque(x, z, 0.09, 0.09, 0, 0.9)
    this.piezas.push({ t: 'bolardo', x, z })
  }
  /** Banco con el respaldo hacia la pared; `a`, hacia dónde mira. */
  private banco(x: number, z: number, a: number) {
    const g = this.en(x, z),
      y = this.map.terrain(x, z),
      s = Math.sin(a),
      c = Math.cos(a),
      en = (u: number, v: number): [number, number] => [x + c * u + s * v, z - s * u + c * v]
    g.layer = L.deck + 1
    for (let i = 0; i < 4; i++) {
      const [X, Z] = en(0, -0.17 + i * 0.115)
      g.box(1.7, 0.035, 0.095, X, y + 0.45, Z, '#8d6844', a)
    }
    for (let i = 0; i < 3; i++) {
      const [X, Z] = en(0, -0.25 - i * 0.025)
      g.box(1.7, 0.09, 0.03, X, y + 0.6 + i * 0.12, Z, '#8d6844', a)
    }
    g.layer = METAL
    for (const u of [-0.68, 0.68]) {
      const [X, Z] = en(u, 0),
        [P, Q] = en(u, -0.27)
      g.box(0.05, 0.45, 0.4, X, y + 0.21, Z, '#3a3f42', a)
      g.box(0.045, 0.5, 0.045, P, y + 0.68, Q, '#3a3f42', a)
    }
    this.choque(x, z, 0.87, 0.26, a, 0.8)
    this.piezas.push({ t: 'banco', x, z })
  }
  private papelera(x: number, z: number) {
    const g = this.en(x, z),
      y = this.map.terrain(x, z)
    g.layer = METAL
    g.cyl(0.19, 0.16, 0.5, x, y + 0.56, z, '#3b5a4a', 12)
    g.cyl(0.2, 0.2, 0.04, x, y + 0.82, z, '#2c4538', 12)
    g.cyl(0.03, 0.03, 0.9, x, y + 0.42, z, '#3a3f42', 8)
    this.choque(x, z, 0.19, 0.19, 0, 0.85)
    this.piezas.push({ t: 'papelera', x, z })
  }
  private jardinera(x: number, z: number, a: number, n: number) {
    const g = this.en(x, z),
      y = this.map.terrain(x, z)
    g.layer = L.concrete + 1
    g.box(1.15, 0.5, 0.5, x, y + 0.24, z, '#b9b1a3', a)
    g.layer = L.forest + 1
    for (let i = 0; i < 5; i++) {
      const u = -0.42 + i * 0.21,
        r = 0.2 + rnd(n + i) * 0.08
      g.ball(
        r,
        x + Math.cos(a) * u,
        y + 0.58 + rnd(n + i * 3) * 0.08,
        z - Math.sin(a) * u,
        ['#4a6a34', '#587a3e', '#3f5c30'][i % 3],
        1,
        0.9,
        1,
      )
    }
    this.choque(x, z, 0.6, 0.28, a, 0.8)
    this.piezas.push({ t: 'jardinera', x, z })
  }
  /** Hilera de bolardos cerca de los cruces, para que no se aparque en la esquina. */
  private esquinas() {
    const m = this.map,
      grado = new Map<number, number>()
    for (const [a, b] of m.raw.edges) for (const q of [a, b]) grado.set(q, (grado.get(q) ?? 0) + 1)
    m.raw.edges.forEach(([a, b, , w], e) => {
      for (const [i, j] of [
        [a, b],
        [b, a],
      ]) {
        if ((grado.get(i) ?? 0) < 3 || w > 8 || rnd(e * 3.7 + i) > 0.4) continue
        const A = m.raw.nodes[i],
          B = m.raw.nodes[j],
          l = Math.hypot(B[0] - A[0], B[1] - A[1])
        if (l < 20) continue
        const dx = (B[0] - A[0]) / l,
          dz = (B[1] - A[1]) / l,
          s = rnd(e + i * 1.3) > 0.5 ? 1 : -1,
          o = w / 2 + 0.45,
          P = [0, 1, 2, 3].map(k => [A[0] + dx * (9.5 + k * 1.5) - dz * s * o, A[1] + dz * (9.5 + k * 1.5) + dx * s * o])
        // detrás debe quedar acera para pasar
        if (
          this.fachada(P[1][0], P[1][1], -dz * s, dx * s) &&
          P.every(([x, z]) => this.libre(x, z, 0.25, 0.15) && !m.blocked(x - dz * s * 0.85, z + dx * s * 0.85, 0.35, m.terrain(x, z) + 0.4))
        )
          for (const [x, z] of P) this.bolardo(x, z)
      }
    })
  }
  /** Bancos, papeleras y jardineras donde la acera es ancha. */
  private aceras() {
    const m = this.map
    m.roads.forEach((r, n) => {
      if (r.b || !CALLES.includes(r.k)) return
      let s = 22
      for (let i = 3; i + 3 < r.p.length; i += 3) {
        s += Math.hypot(r.p[i] - r.p[i - 3], r.p[i + 2] - r.p[i - 1])
        if (s < 34) continue
        const x = r.p[i],
          z = r.p[i + 2],
          l = Math.hypot(r.p[i + 3] - x, r.p[i + 5] - z) || 1,
          dx = (r.p[i + 3] - x) / l,
          dz = (r.p[i + 5] - z) / l
        for (const e of [1, -1]) {
          const o = r.w / 2 + 2,
            bx = x - dz * e * o,
            bz = z + dx * e * o,
            en = (u: number): [number, number] => [bx + dx * u, bz + dz * u]
          if (!this.fachada(bx, bz, -dz * e, dx * e) || ![-1.6, -0.8, 0, 0.8, 1.6].every(u => this.libre(...en(u), 0.4, 1.35))) continue
          // mira a la calle y deja paso entre el banco y la calzada
          const a = Math.atan2(dz * e, -dx * e)
          if (rnd(n * 2.3 + i) < 0.62) {
            this.banco(bx, bz, a)
            this.papelera(...en(1.5))
          } else this.jardinera(bx, bz, a, n + i)
          s = 0
          break
        }
      }
    })
  }
  /** Cables de luz y teléfono que cruzan las calles estrechas de fachada a fachada. */
  private cables() {
    const m = this.map,
      choca = (x: number, z: number, dx: number, dz: number): [number, Building] | null => {
        for (let d = 1.5; d < 7; d += 0.25) {
          const X = x + dx * d,
            Z = z + dz * d
          if (!m.blocked(X, Z, 0.05, m.terrain(X, Z) + 4)) continue
          const b = m.buildings.find(b => Math.hypot(b.r[0] - X, b.r[1] - Z) < 60 && inPoly(b.r, X, Z))
          return b ? [d, b] : null
        }
        return null
      }
    m.roads.forEach((r, n) => {
      if (r.b || !CALLES.includes(r.k) || r.w > 7.5) return
      let s = 12
      for (let i = 3; i + 3 < r.p.length; i += 3) {
        s += Math.hypot(r.p[i] - r.p[i - 3], r.p[i + 2] - r.p[i - 1])
        if (s < 26) continue
        const x = r.p[i],
          z = r.p[i + 2],
          l = Math.hypot(r.p[i + 3] - x, r.p[i + 5] - z) || 1,
          dx = (r.p[i + 3] - x) / l,
          dz = (r.p[i + 5] - z) / l
        if (m.enAcera(x - dz * (r.w / 2 + 1), z + dx * (r.w / 2 + 1)) || m.enAcera(x + dz * (r.w / 2 + 1), z - dx * (r.w / 2 + 1))) continue
        const A = choca(x, z, -dz, dx),
          B = choca(x, z, dz, -dx)
        if (!A || !B) continue
        const y = m.terrain(x, z) + 5.6 + rnd(n + i) * 0.8
        if (y > Math.min(A[1].y + alero(A[1]), B[1].y + alero(B[1])) - 0.3) continue
        s = 0
        const g = this.en(x, z)
        g.layer = 0
        for (let c = 0; c < 2; c++) {
          const P = [0, 1, 2, 3, 4, 5, 6].map(k => {
            const t = k / 6,
              d = -A[0] + (A[0] + B[0]) * t
            return new THREE.Vector3(
              x + dz * d + dx * c * 0.35,
              y + c * 0.18 - Math.sin(t * Math.PI) * (0.3 + c * 0.12),
              z - dx * d + dz * c * 0.35,
            )
          })
          for (let k = 0; k < 6; k++) {
            const D = P[k + 1].clone().sub(P[k])
            g.add(
              new THREE.CylinderGeometry(0.014, 0.014, D.length(), 4, 1, true),
              '#1d1f21',
              new THREE.Matrix4().compose(
                P[k].clone().addScaledVector(D, 0.5),
                new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()),
                new THREE.Vector3(1, 1, 1),
              ),
            )
          }
        }
        this.piezas.push({ t: 'cable', x, z })
      }
    })
  }
}
