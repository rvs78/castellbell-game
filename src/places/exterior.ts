/** Edificios emblemáticos, rótulos, terrazas, farolas y mobiliario del pueblo. */
import { Mobiliario } from '../world/mobiliario'
import { MUROS } from './calles/comun'
import * as THREE from 'three'
import { WorldMap, Place, boxRing, rnd } from '../world/map'
import { Geo, basta, flat, glow, nivel } from '../world/geo'
import { solid, L, GLASS, METAL, CLOTH } from '../world/surface'
import { night } from '../world/town'
import { buildBorras } from './borras'
import { buildPiscina } from './piscina'

/** Locales con fachada propia, modelada según las fotografías. */
const PROPIOS = new Set([
  'lacova',
  'jackpot',
  'refugi',
  'hostalnou',
  'calmau',
  'ajuntament',
  'casino',
  'forn',
  'bonarea',
  'taller',
  'farmacia',
  'cap',
  'padel',
  'casa',
  'helipuerto',
  'futbol',
])

export interface Seat {
  place: string
  x: number
  y: number
  z: number
  yaw: number
  taken?: boolean
}
/** Pistas de petanca y recinto de la fiesta. `a` gira la pista; se lanza hacia su -z local. */
export const SQUARES = { petanca: { x: -459, z: -281, a: 0 }, barcelona: { x: 179.7, z: -8.4, a: 1.22 }, festa: { x: 160, z: -62 } }
export type Pista = { x: number; z: number; a: number }
export const PISTAS: Pista[] = [SQUARES.barcelona, SQUARES.petanca]
/** De coordenadas de la pista a coordenadas del mapa. */
export const enPista = (p: Pista, u: number, v: number): [number, number] => {
  const s = Math.sin(p.a),
    c = Math.cos(p.a)
  return [p.x + u * c + v * s, p.z - u * s + v * c]
}
export const pistaCerca = (x: number, z: number) =>
  PISTAS.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a))
/** La pista es plana: se apoya en el punto más alto del solar. */
export const petancaY = (m: WorldMap, p: Pista = SQUARES.petanca) => {
  let y = 0
  for (const a of [-2.5, 0, 2.5]) for (let b = -7; b <= 7; b += 3.5) y = Math.max(y, m.terrain(...enPista(p, a, b)))
  return y
}
/** Marco local de un lugar: +z mira a la calle, +x a lo largo de la fachada. */
class Frame {
  ry: number
  constructor(public p: Place) {
    this.ry = Math.atan2(p.nx, p.nz)
  }
  at(u: number, v: number) {
    const p = this.p
    return [p.x + p.nz * u + p.nx * v, p.z - p.nx * u + p.nz * v] as const
  }
  box(g: Geo, w: number, h: number, d: number, u: number, y: number, v: number, c: string, rx = 0, rz = 0) {
    const [x, z] = this.at(u, v)
    g.add(
      new THREE.BoxGeometry(w, h, d),
      c,
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, this.ry, rz, 'YXZ')).setPosition(x, this.p.y + y, z),
    )
  }
  geo(g: Geo, q: THREE.BufferGeometry, u: number, y: number, v: number, c: string, r = 0) {
    const [x, z] = this.at(u, v)
    g.add(q, c, new THREE.Matrix4().makeRotationY(this.ry + r).setPosition(x, this.p.y + y, z))
  }
}
const prism = (w: number, h: number, d: number) => {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]),
    g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false })
  g.translate(0, 0, -d / 2)
  return g
}

export class Exterior {
  group = new THREE.Group()
  skip = new Set<number>()
  seats: Seat[] = []
  lampGlow = new THREE.MeshBasicMaterial({ color: '#ffd58a' })
  festa = new THREE.Group()
  hoops: THREE.Mesh[] = []
  private bulbs = new THREE.MeshBasicMaterial({ vertexColors: true })
  borras: ReturnType<typeof buildBorras>
  muebles: Mobiliario
  constructor(private map: WorldMap) {
    this.borras = buildBorras(map, this.seats)
    this.group.add(this.borras.group)
    this.skip.add(map.place('bauma').g)
    this.skip.add(map.place('castell').g)
    this.skip.add(map.place('vilar').g)
    this.skip.add(map.buildings[170].g)
    this.skip.add(map.buildings[1251].g) /* bajo las gradas */
    {
      const b = map.buildings[60]
      b.g = -60
      this.skip.add(-60)
    } /* garaje de armadura.ts */
    this.signs()
    for (const p of map.places) this.place(p)
    this.lamps()
    // las fachadas modeladas con fotografías mandan sobre la altura medida
    for (const i in MUROS) if (map.buildings[i] && !MUROS[i].medida) map.buildings[i].m = undefined
    this.muebles = new Mobiliario(map)
    this.group.add(this.muebles.group)
    this.square()
    this.fair()
  }
  private mesh(g: Geo) {
    if (!g.n) return
    const m = new THREE.Mesh(g.build(), solid)
    m.castShadow = m.receiveShadow = true
    m.matrixAutoUpdate = false
    this.group.add(m)
    return m
  }
  /** Medidas del solar en el marco local. */
  private extent(p: Place) {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9
    for (const q of this.map.buildings)
      if (q.g === p.g)
        for (let i = 0; i < q.r.length; i += 2) {
          const dx = q.r[i] - p.x,
            dz = q.r[i + 1] - p.z,
            u = dx * p.nz - dz * p.nx,
            v = dx * p.nx + dz * p.nz
          if (Math.hypot(dx, dz) > 45) continue
          a = Math.min(a, u)
          b = Math.max(b, u)
          c = Math.min(c, v)
          d = Math.max(d, v)
        }
    return { u0: a, u1: b, v0: c, v1: d, uc: (a + b) / 2, vc: (c + d) / 2, w: b - a, d: d - c }
  }
  private signs() {
    const L = this.map.places.filter(p => !p.open && !PROPIOS.has(p.id)),
      c = document.createElement('canvas')
    c.width = 1024
    c.height = 64 * Math.ceil(L.length / 2)
    const g = c.getContext('2d')!,
      pos: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      H = Math.ceil(L.length / 2)
    L.forEach((p, i) => {
      const x = (i % 2) * 512,
        y = (i >> 1) * 64
      g.fillStyle = p.color
      g.fillRect(x, y, 512, 64)
      g.strokeStyle = '#f5f8f9'
      g.lineWidth = 3
      g.strokeRect(x + 6, y + 6, 500, 52)
      g.fillStyle = '#f5f8f9'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      let s = 34
      do g.font = `400 ${s--}px "Bowlby One",sans-serif`
      while (g.measureText(p.name).width > 470)
      g.fillText(p.name, x + 256, y + 34)
      const f = new Frame(p),
        w = p.kind === 'sight' ? 2.6 : Math.min(5.6, Math.max(3, p.len * 0.9)),
        h = w / 8,
        Y = p.kind === 'sight' ? 1.5 : 3.05,
        V = p.kind === 'sight' ? 1.6 : 0.22,
        U = p.kind === 'sight' ? 3.4 : 0,
        o = pos.length / 3,
        u0 = (i % 2) / 2,
        v1 = 1 - (i >> 1) / H
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const [X, Z] = f.at(U + (a * w) / 2, V)
        pos.push(X, p.y + Y + (b * h) / 2, Z)
        uv.push(u0 + (a + 1) / 4, v1 - (1 - b) / 2 / H)
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
    })
    const q = new THREE.BufferGeometry()
    q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    q.setIndex(idx)
    q.computeVertexNormals()
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0.15 })
    this.signMat = m
    this.group.add(new THREE.Mesh(q, m))
  }
  private signMat!: THREE.MeshStandardMaterial
  private place(p: Place) {
    if (PROPIOS.has(p.id) && p.id !== 'calmau') return
    const g = new Geo(),
      f = new Frame(p)
    if (p.id === 'calmau') {
      // la fachada está en borras-est.ts: aquí solo las mesas
      this.terrace(g, p)
      this.mesh(g)
      return
    }
    if (p.kind === 'bar') {
      const w = Math.min(5.2, Math.max(2.6, p.len * 0.85))
      f.box(g, w, 0.06, 1.25, 0, 2.62, 0.62, p.color, 0.28)
      for (let i = -2; i <= 2; i += 2) f.box(g, w / 7, 0.065, 1.26, (i * w) / 5.2, 2.63, 0.62, '#f2efe6', 0.28)
      // escaparate: carpintería, vidrio y puerta acristalada
      const pane = (u: number, y: number, W: number, h: number) => {
        g.layer = METAL
        f.box(g, W + 0.16, h + 0.16, 0.08, u, y, 0.05, '#4b3a2c')
        g.layer = GLASS
        f.box(g, W, h, 0.1, u, y, 0.06, '#0b0f12')
        g.layer = 0
      }
      pane(0, 1.12, 0.92, 2.05)
      g.layer = METAL
      f.box(g, 0.05, 0.5, 0.06, 0.34, 1.1, 0.15, '#c9ccce')
      f.box(g, 0.92, 0.07, 0.12, 0, 0.55, 0.06, '#4b3a2c')
      g.layer = 0
      if (w > 3.6)
        for (const s of [-1, 1]) {
          const W = Math.min(1.5, w / 2 - 0.95)
          pane(s * (0.75 + W / 2 + 0.1), 1.5, W, 1.35)
          g.layer = L.stone + 1
          f.box(g, W + 0.3, 0.1, 0.22, s * (0.85 + W / 2), 0.74, 0.08, '#a59a88')
          g.layer = 0
        }
      f.box(g, 0.6, 0.95, 0.05, 1.1, 0.48, 0.95, '#2b2f2c', -0.15)
      f.box(g, 0.46, 0.75, 0.06, 1.1, 0.5, 0.97, '#e9e6df', -0.15)
      this.terrace(g, p)
    } else if (p.kind === 'townhall') {
      f.box(g, 1.7, 2.6, 0.14, 0, 1.3, 0.06, '#5a3a24')
      f.box(g, 2.3, 3, 0.1, 0, 1.5, 0.02, '#d8cbb2')
      f.box(g, 4.6, 0.16, 1, 0, 3.62, 0.5, '#d8cbb2')
      for (let i = -5; i <= 5; i++) f.box(g, 0.05, 0.85, 0.05, i * 0.44, 4.1, 0.95, '#23272e')
      f.box(g, 4.6, 0.07, 0.07, 0, 4.55, 0.95, '#23272e')
      const cols = [
        ['#f4c430', '#c1272d'],
        ['#c1272d', '#f4c430'],
        ['#1d3f8f', '#f4c430'],
      ]
      cols.forEach(([a, b], i) => {
        const u = (i - 1) * 1.3
        f.box(g, 0.05, 2.4, 0.05, u, 5.4, 1.15, '#e9e6df', 0.45)
        f.box(g, 0.9, 0.62, 0.04, u + 0.1, 5.7, 1.5, a, 0.2)
        f.box(g, 0.92, 0.14, 0.05, u + 0.1, 5.82, 1.51, b, 0.2)
        f.box(g, 0.92, 0.14, 0.05, u + 0.1, 5.55, 1.51, b, 0.2)
      })
    } else if (p.kind === 'shop') {
      g.layer = GLASS
      f.box(g, 5, 2.3, 0.1, 0, 1.2, 0.05, '#10181b')
      g.layer = 0
      for (const u of [-2.5, -0.8, 0.8, 2.5]) f.box(g, 0.1, 2.4, 0.14, u, 1.2, 0.06, '#e9e6df')
      f.box(g, 5.6, 0.55, 0.3, 0, 2.62, 0.12, p.color)
      for (let i = 0; i < 4; i++) f.box(g, 0.55, 0.8, 0.8, 3.4, 0.5, 0.7 + i * 0.22, '#aab2b8')
    } else if (p.kind === 'pharmacy') {
      f.box(g, 1.4, 2.2, 0.1, 0, 1.1, 0.05, '#d5ecec')
      f.box(g, 0.12, 0.9, 0.3, 1.8, 3.6, 0.75, '#29c463')
      f.box(g, 0.12, 0.3, 0.9, 1.8, 3.6, 0.75, '#29c463')
    } else if (p.kind === 'estanc') {
      f.box(g, 3.4, 2.5, 0.08, 0, 1.25, 0.04, '#5a2f1f')
      g.layer = GLASS
      f.box(g, 1.7, 1.5, 0.1, -0.65, 1.45, 0.05, '#10181b')
      f.box(g, 0.85, 2.1, 0.1, 1.05, 1.08, 0.05, '#18242a')
      g.layer = 0
      f.box(g, 0.1, 0.5, 0.9, 1.95, 3.1, 0.6, '#5a2f1f')
      f.box(g, 0.11, 0.12, 0.7, 1.95, 3.1, 0.6, '#f4d58a')
    } else if (p.kind === 'garage') {
      f.box(g, 4.2, 2.8, 0.12, 0, 1.4, 0.06, '#1d2126')
      f.box(g, 4.4, 0.25, 0.3, 0, 2.85, 0.12, '#d9dde0')
      for (const [u, n] of [
        [3.2, 4],
        [3.95, 3],
        [-3.2, 5],
      ])
        for (let i = 0; i < n; i++)
          f.geo(g, new THREE.TorusGeometry(0.27, 0.12, 6, 10).rotateX(Math.PI / 2), u, 0.13 + i * 0.22, 0.6, '#1b1c1e')
    } else if (p.kind === 'fuel') {
      f.box(g, 11, 0.35, 7, 0, 4.7, 6, '#f2efe6')
      f.box(g, 11.1, 0.16, 7.1, 0, 4.62, 6, p.color)
      for (const u of [-4, 4]) {
        f.box(g, 0.35, 4.6, 0.35, u, 2.3, 6, '#c9ccce')
        f.box(g, 0.8, 1.6, 0.5, u / 2, 0.8, 6, p.color)
        f.box(g, 0.6, 0.5, 0.52, u / 2, 1.2, 6, '#22303a')
      }
    } else if (p.kind === 'police') {
      f.box(g, 1.3, 2.2, 0.1, 0, 1.1, 0.05, '#1d3f8f')
      f.box(g, 6, 0.3, 0.08, 0, 3.4, 0.06, '#1d3f8f')
      f.box(g, 0.3, 0.3, 0.3, 1.1, 2.6, 0.25, '#2b62ff')
    } else if (p.kind === 'station') {
      f.box(g, 14, 0.5, 3.2, 0, 0.02, 2, '#b9b3a6')
      f.box(g, 12, 0.15, 2.8, 0, 3.3, 1.5, '#5a4a7a')
      for (const u of [-5.5, -2, 2, 5.5]) f.box(g, 0.15, 3.2, 0.15, u, 1.6, 2.6, '#4a4f55')
      for (const u of [-3, 3]) f.box(g, 1.8, 0.12, 0.5, u, 0.75, 0.8, '#8a5a2f')
    } else if (p.id === 'bauma') this.church(g, p)
    else if (p.id === 'castell') this.castle(g, p)
    else if (p.id === 'vilar') this.hermitage(g, p)
    else if (p.id === 'casino') {
      f.box(g, 2, 2.8, 0.12, 0, 1.4, 0.06, '#5a3a24')
      f.box(g, 2.6, 0.2, 0.5, 0, 3.45, 0.2, '#e8d9b8')
      for (const u of [-1.2, 1.2]) f.box(g, 0.28, 3.4, 0.2, u, 1.7, 0.1, '#e8d9b8')
    }
    if (p.id === 'piscina') this.pool(g, p)
    // los hitos se ven desde lejos: no entran en el recorte por distancia
    const hito = ['castell', 'bauma', 'vilar', 'pontvell'].includes(p.id)
    if (p.kind === 'sight' && !p.open) {
      const [x, z] = f.at(3.4, 1.55)
      g.box(0.08, 1.6, 0.08, x, p.y + 0.7, z, '#4a4f55')
    }
    const malla = this.mesh(g)
    if (hito && malla) malla.name = 'fijo'
  }
  /** Busca sitio real junto a la puerta para mesas, fuera de la calzada. */
  private terrace(g: Geo, p: Place) {
    const n = p.id === 'lacova' ? 7 : p.star ? 5 : p.terrace ? 3 : 0,
      map = this.map,
      got: number[][] = [],
      tries: number[][] = []
    for (let u = -18; u <= 18; u += 0.8)
      for (let v = 1; v <= 16; v += 0.8) {
        const x = p.x + p.nz * u + p.nx * v,
          z = p.z - p.nx * u + p.nz * v
        if (Math.abs(u) < 1.2 && v < 4) continue
        tries.push([x, z, Math.hypot(u, v * 1.3)])
      }
    // La Cova tiene la terraza en la acera de enfrente
    if (p.id === 'lacova') {
      const r = map.nearestRoad(p.x, p.z),
        vr = (r.x - p.x) * p.nx + (r.z - p.z) * p.nz,
        k = vr + r.w / 2
      tries.length = 0
      for (let u = -20; u <= 20; u += 0.5)
        for (let v = k + 0.7; v <= k + 6; v += 0.35) {
          const x = p.x + p.nz * u + p.nx * v,
            z = p.z - p.nx * u + p.nz * v
          if (map.nearestRoad(x, z).d > r.w / 2 + 0.5) tries.push([x, z, Math.abs(u) + (v - k) * 0.5])
        }
    }
    tries.sort((a, b) => a[2] - b[2])
    const nearRoad = (x: number, z: number) => {
      for (const [a, b] of [
        [0, 0],
        [1.1, 0],
        [-1.1, 0],
        [0, 1.1],
        [0, -1.1],
      ]) {
        const c = map.classAt(x + a, z + b)
        if (c === 7 || c === 4) return true
      }
      return false
    }
    for (const hard of [true, false])
      for (const [x, z, d] of tries) {
        if (got.length >= n) break
        if (!hard && d > 9) break
        if (hard && nearRoad(x, z)) continue
        if (
          map.blocked(x, z, hard ? 1.05 : 0.8, map.terrain(x, z) + 0.5) ||
          map.slope(x, z) > 0.3 ||
          got.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.5)
        )
          continue
        if (!hard && map.nearestRoad(x, z).d < 2.1) continue
        got.push([x, z])
      }
    got.forEach(([x, z], i) => {
      g.layer = METAL
      const y = map.terrain(x, z) + 0.08,
        a0 = rnd(i + p.g) * 6
      g.cyl(0.4, 0.4, 0.05, x, y + 0.74, z, '#e9e6df', 10)
      g.cyl(0.04, 0.04, 0.74, x, y + 0.37, z, '#7f868c', 5)
      g.cyl(0.22, 0.25, 0.04, x, y + 0.02, z, '#7f868c', 8)
      if (i % 2 === 0 || n > 5) {
        g.cyl(0.035, 0.035, 2.5, x, y + 1.25, z, '#d7d9da', 5)
        g.layer = CLOTH
        g.cyl(0.05, 1.35, 0.42, x, y + 2.5, z, i % 4 ? p.color : '#f2efe6', 8)
      }
      g.layer = 0
      for (let k = 0; k < 3; k++) {
        const a = a0 + k * 2.094,
          cx = x + Math.sin(a) * 0.78,
          cz = z + Math.cos(a) * 0.78
        const sn = Math.sin(a),
          cs = Math.cos(a),
          K = '#5e2422'
        g.box(0.43, 0.05, 0.43, cx, y + 0.45, cz, K, a)
        for (const h of [0.62, 0.74, 0.86]) g.box(0.42, 0.07, 0.03, cx + sn * 0.21, y + h, cz + cs * 0.21, K, a)
        g.layer = METAL
        for (const [e, f, h] of [
          [0.18, 0.2, 0.9],
          [-0.18, 0.2, 0.9],
          [0.18, -0.18, 0.45],
          [-0.18, -0.18, 0.45],
        ])
          g.box(0.035, h, 0.035, cx + cs * e + sn * f, y + h / 2, cz - sn * e + cs * f, '#8b9094', a)
        g.layer = 0
        this.seats.push({ place: p.id, x: cx, y, z: cz, yaw: a + Math.PI })
      }
      g.layer = 0
      map.addSolid({ r: boxRing(x, z, 0.36, 0.36), bottom: y - 1, top: y + 0.95 })
    })
  }
  private church(g: Geo, p: Place) {
    // Sagrada Família de la Bauma: nave de ladrillo y campanario modernista
    const f = new Frame(p),
      e = this.extent(p),
      w = Math.min(e.w, 13),
      d = Math.min(e.d, 26),
      v = -d / 2,
      br = '#b4674a',
      st = '#e2cfae'
    g.layer = L.stone + 1
    f.box(g, w, 7.5, d, 0, 3.75, v, st)
    g.layer = L.roof + 1
    f.geo(g, prism(w + 0.8, 4.2, d + 0.8), 0, 7.4, v, '#a9573a')
    g.layer = L.stone + 1
    f.geo(g, prism(w + 0.3, 4.3, 0.5), 0, 7.5, -0.1, st)
    f.box(g, w + 0.3, 0.35, 0.5, 0, 7.4, 0, br)
    // Tres ventanales entre contrafuertes, con el central más alto.
    for (const s of [-1, 1]) {
      const paso = d / 4,
        x = s * (w / 2 + 0.07)
      for (let i = 0; i < 4; i++) {
        const z = -(i + 0.5) * paso
        f.box(g, 0.92, 8.35, 0.75, x, 4.17, z + paso / 2, '#a98b69')
        f.box(g, 1.05, 0.24, 0.93, x, 8.36, z + paso / 2, st)
        f.box(g, 0.4, 0.22, paso, x, 3.22, z, st)
        f.box(g, 0.14, 1.46, 0.36, x, 1.8, z, '#674b39')
        for (const j of [-1, 0, 1]) {
          const h = j ? 2.5 : 3.08,
            u = z + j * paso * 0.17
          f.box(g, 0.15, h + 0.22, 0.76, x, 3.76 + h / 2, u, '#c49368')
          f.box(g, 0.21, h, 0.48, x, 3.76 + h / 2, u, '#494144')
          f.geo(g, new THREE.CylinderGeometry(0.24, 0.24, 0.21, 10).rotateZ(Math.PI / 2), x, 3.76 + h, u, '#494144')
        }
      }
    }
    f.box(g, 2.4, 3.6, 0.3, 0, 1.8, 0.05, br)
    f.box(g, 1.7, 3, 0.36, 0, 1.5, 0.08, '#4b2f1d')
    f.geo(g, new THREE.CylinderGeometry(1.25, 1.25, 0.35, 14).rotateX(Math.PI / 2), 0, 6.5, 0.12, br)
    f.geo(g, new THREE.CylinderGeometry(0.9, 0.9, 0.4, 14).rotateX(Math.PI / 2), 0, 6.5, 0.14, '#35506b')
    const u = w / 2 - 1.6
    f.box(g, 3.4, 15, 3.4, u, 7.5, -1.8, st)
    for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(g, 0.5, 15.4, 0.5, u + s * 1.6, 7.7, -1.8 + t * 1.6, br)
    f.box(g, 3.9, 0.4, 3.9, u, 11, -1.8, br)
    f.box(g, 3.9, 0.4, 3.9, u, 15.1, -1.8, br)
    f.box(g, 1.1, 2.4, 3.5, u, 13, -1.8, '#2a2320')
    f.box(g, 3.5, 2.4, 1.1, u, 13, -1.8, '#2a2320')
    f.geo(g, new THREE.ConeGeometry(2.7, 5.5, 4).rotateY(Math.PI / 4), u, 18, -1.8, '#3f7f6d')
    f.box(g, 0.12, 1.6, 0.12, u, 21.3, -1.8, '#23272e')
    f.box(g, 0.8, 0.12, 0.12, u, 21.5, -1.8, '#23272e')
    f.box(g, w * 0.7, 0.06, 0.05, 0, 2.35, 0.03, '#35608a') // marca de la riada de 1971
  }
  private castle(g: Geo, p: Place) {
    const e = this.extent(p),
      f = new Frame(p),
      st = '#c4a27e',
      dk = '#a98663',
      cu = e.uc,
      cv = e.vc,
      base = -3,
      Y = 2
    g.layer = L.stone + 1
    f.box(g, 17, 10 - base, 13, cu, (10 + base) / 2 + Y, cv, st)
    for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) f.box(g, 1, 1, 0.6, cu + i * 2, 10.4 + Y, cv + s * 6.2, st)
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) f.box(g, 0.6, 1, 1, cu + s * 8.2, 10.4 + Y, cv + i * 2.4, st)
    f.box(g, 6, 17 - base, 6, cu - 7, (17 + base) / 2 + Y, cv - 4, dk)
    for (const a of [-1, 0, 1])
      for (const s of [-1, 1]) {
        f.box(g, 1.1, 1.1, 0.6, cu - 7 + a * 2.4, 17.5 + Y, cv - 4 + s * 2.7, dk)
        f.box(g, 0.6, 1.1, 1.1, cu - 7 + s * 2.7, 17.5 + Y, cv - 4 + a * 2.4, dk)
      }
    for (const s of [-1, 1]) f.geo(g, new THREE.CylinderGeometry(2.1, 2.4, 11 - base, 9), cu + s * 9, (11 + base) / 2 + Y, cv + 6.5, dk)
    for (let i = -2; i <= 2; i++) f.box(g, 0.8, 1.7, 0.2, cu + i * 3, 6.5 + Y, cv + 6.5, '#2d2723')
    f.box(g, 2.2, 3.4, 0.3, cu, 1.7 + Y - 0.6, cv + 6.5, '#4b2f1d')
    g.layer = 0
    f.box(g, 0.08, 4, 0.08, cu - 7, 20 + Y, cv - 4, '#e9e6df')
    for (let i = 0; i < 5; i++) f.box(g, 2, 0.16, 0.04, cu - 6, 21.7 - i * 0.16 + Y, cv - 4, i % 2 ? '#c1272d' : '#f4c430')
  }
  private hermitage(g: Geo, p: Place) {
    const e = this.extent(p),
      f = new Frame(p),
      w = Math.min(e.w, 10),
      d = Math.min(e.d, 18),
      st = '#cbb08c'
    g.layer = L.stone + 1
    f.box(g, w, 7, d, 0, 3, -d / 2, st)
    g.layer = L.roof + 1
    f.geo(g, prism(w + 0.7, 2.6, d + 0.6), 0, 6.4, -d / 2, '#a9573a')
    g.layer = L.stone + 1
    f.box(g, 1.6, 2.7, 0.3, 0, 1.35, 0.05, '#4b2f1d')
    f.geo(g, new THREE.CylinderGeometry(0.6, 0.6, 0.3, 10).rotateX(Math.PI / 2), 0, 5, 0.05, '#2d2723')
    f.box(g, 3.2, 12, 3.2, -w / 2 + 1, 5.5, -2.2, '#bd9f7a')
    f.box(g, 1, 1.7, 3.3, -w / 2 + 1, 9.6, -2.2, '#2d2723')
    f.box(g, 3.3, 1.7, 1, -w / 2 + 1, 9.6, -2.2, '#2d2723')
    f.geo(g, new THREE.ConeGeometry(2.5, 2, 4).rotateY(Math.PI / 4), -w / 2 + 1, 12.5, -2.2, '#a9573a')
  }
  poolBox = { x: 0, z: 0, hx: 19, hz: 15, a: 0, y: 0 }
  /** Vasos en coordenadas del recinto, el grande primero. */ vasos: { u0: number; u1: number; v0: number; v1: number }[] = []
  gate = { x: 0, z: 0, nx: 0, nz: 1 }
  private pool(g: Geo, p: Place) {
    const q = buildPiscina(this.map, g, p)
    this.gateSolid = q.gate
    Object.assign(this.poolBox, q.box)
    this.vasos = q.vasos
    Object.assign(this.gate, { x: p.x, z: p.z, nx: p.nx, nz: p.nz })
  }
  gateSolid: { r: number[]; bottom: number; top: number } | null = null
  openGate(o: boolean) {
    if (this.gateSolid) this.gateSolid.top = o ? -1e6 : this.poolBox.y + 2
  }
  inPool(x: number, z: number) {
    const b = this.poolBox,
      dx = x - b.x,
      dz = z - b.z,
      c = Math.cos(b.a),
      s = Math.sin(b.a)
    return Math.abs(dx * c - dz * s) < b.hx && Math.abs(dx * s + dz * c) < b.hz
  }
  private farolas: { q: THREE.Matrix4[]; i: THREE.InstancedMesh; d: number }[] = []
  /** Solo las farolas cercanas: el pie deja de verse antes que la luz. */
  private cercanas(x: number, z: number) {
    for (const { q, i, d: D } of this.farolas) {
      const d = nivel.q > 1 ? 1e5 : D
      let n = 0
      for (const m of q) if ((m.elements[12] - x) ** 2 + (m.elements[14] - z) ** 2 < d * d) i.setMatrixAt(n++, m)
      i.count = n
      i.instanceMatrix.needsUpdate = true
    }
  }
  private lamps() {
    const map = this.map,
      m: THREE.Matrix4[] = []
    for (const r of map.roads) {
      if (r.b || !['residential', 'living_street', 'pedestrian', 'tertiary', 'unclassified'].includes(r.k)) continue
      let s = 14
      for (let i = 3; i + 3 < r.p.length; i += 3) {
        s += Math.hypot(r.p[i] - r.p[i - 3], r.p[i + 2] - r.p[i - 1])
        if (s < 30) continue
        const x = r.p[i],
          z = r.p[i + 2],
          dx = r.p[i + 3] - x,
          dz = r.p[i + 5] - z,
          l = Math.hypot(dx, dz) || 1,
          sd = m.length % 2 ? 1 : -1,
          px = x - (dz / l) * sd * (r.w / 2 + 0.55),
          pz = z + (dx / l) * sd * (r.w / 2 + 0.55)
        if (![1, 2, 7].includes(map.classAt(px, pz)) || map.blocked(px, pz, 0.3, map.terrain(px, pz) + 0.5) || map.enAcera(px, pz)) continue
        s = 0
        m.push(new THREE.Matrix4().makeRotationY(Math.atan2(dz * sd, -dx * sd)).setPosition(px, map.terrain(px, pz), pz))
      }
    }
    const a = new Geo(),
      b = new Geo()
    a.cyl(0.05, 0.08, 4.6, 0, 2.3, 0, '#39424a', 5)
    a.box(0.9, 0.07, 0.07, 0.4, 4.55, 0, '#39424a')
    a.box(0.5, 0.1, 0.24, 0.8, 4.55, 0, '#39424a')
    b.box(0.42, 0.05, 0.2, 0.8, 4.48, 0, '#ffffff')
    for (const [g, mt, d] of [
      [a, flat, 260],
      [b, this.lampGlow, 700],
    ] as const) {
      const i = new THREE.InstancedMesh(g.build(), mt, m.length)
      i.frustumCulled = false
      this.farolas.push({ q: m, i, d })
      this.group.add(i)
    }
    this.lampPos = m.map(
      q => new THREE.Vector3(q.elements[12] + q.elements[0] * 0.8, q.elements[13] + 4.3, q.elements[14] + q.elements[2] * 0.8),
    )
  }
  lampPos: THREE.Vector3[] = []
  private square() {
    // pista de petanca de la plaza Esteve Biosca
    const g = new Geo(),
      { x, z } = SQUARES.petanca,
      y = petancaY(this.map)
    g.box(5, 1.5, 14, x, y - 0.68, z, '#d9c08e')
    g.box(5.3, 1.4, 14.3, x, y - 0.72, z, '#a98663')
    for (const s of [-1, 1]) {
      g.box(0.18, 0.22, 14, x + s * 2.5, y + 0.1, z, '#8a5a2f')
      g.box(5, 0.22, 0.18, x, y + 0.1, z + s * 7, '#8a5a2f')
      g.box(0.5, 0.07, 1.9, x + s * 4, y + 0.4, z, '#8a5a2f')
      g.box(0.4, 1.2, 0.12, x + s * 4, y - 0.2, z - 0.7, '#4a4f55')
      g.box(0.4, 1.2, 0.12, x + s * 4, y - 0.2, z + 0.7, '#4a4f55')
    }
    this.mesh(g)
  }
  private fair() {
    // escenario y guirnaldas de la fiesta mayor
    const { x, z } = SQUARES.festa,
      y = this.map.terrain(x, z),
      g = new Geo(),
      l = new Geo()
    g.box(6, 0.8, 3.6, x, y + 0.4, z - 6, '#5a4a3a')
    g.box(6.2, 0.2, 3.8, x, y + 4, z - 6, '#b3262e')
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(0.12, 3.4, 0.12, x + a * 2.9, y + 2.4, z - 6 + b * 1.7, '#4a4f55')
    for (const a of [-1, 1]) g.box(0.8, 1.7, 0.7, x + a * 3.7, y + 0.85, z - 5.4, '#1b1c1e')
    g.box(3, 1, 0.8, x + 6.5, y + 0.5, z + 1, '#f2b632', 1.57)
    g.box(3.2, 0.1, 1.6, x + 6.5, y + 2.5, z + 1, '#1d3f8f', 1.57)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 6.283,
        px = x + Math.cos(a) * 8,
        pz = z + Math.sin(a) * 8,
        py = this.map.terrain(px, pz)
      g.cyl(0.05, 0.07, 4.4, px, py + 2.2, pz, '#4a4f55', 5)
      for (let i = 1; i < 9; i++) {
        const t = i / 9
        l.ball(
          0.1,
          px + (x - px) * t,
          py + 4.4 + (y + 5.4 - py - 4.4) * t - Math.sin(t * 3.14) * 0.7,
          pz + (z - pz) * t,
          ['#f4b730', '#e5484d', '#4fa3e0', '#6cc070'][i % 4],
          1,
          1,
          1,
          0,
          0,
        )
      }
    }
    const a = new THREE.Mesh(g.build(), flat),
      b = new THREE.Mesh(l.build(), this.bulbs)
    a.castShadow = true
    this.festa.add(a, b)
    this.festa.visible = false
    this.group.add(this.festa)
  }
  /** Oculta lo que a esa distancia ya no se distingue: solo piezas de menos de 80 m de radio. */
  private recorta(x: number, z: number) {
    for (const o of [...this.group.children, ...this.borras.group.children])
      if (o instanceof THREE.Mesh && o.name !== 'fijo') {
        const s = o.geometry.boundingSphere as THREE.Sphere | null
        if (!s) continue
        const d = Math.hypot(s.center.x - x, s.center.z - z) - s.radius
        if (s.radius < 80) o.visible = d < 320
        if (!(o instanceof THREE.InstancedMesh)) basta(o.geometry, nivel.q < 2 && d > 90)
      }
  }
  /** Hunde bajo el suelo las piezas que caben enteras en el contorno de un mueble roto. */
  arrasa(s: { r: number[]; top: number }, y: number) {
    const X = s.r.filter((_, i) => !(i % 2)),
      Z = s.r.filter((_, i) => i % 2),
      a = Math.min(...X),
      b = Math.max(...X),
      c = Math.min(...Z),
      d = Math.max(...Z)
    for (const o of [...this.group.children, ...this.borras.group.children])
      if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.geometry.index) {
        const p = o.geometry.attributes.position as THREE.BufferAttribute,
          q = o.geometry.boundingSphere as THREE.Sphere | null,
          I = o.geometry.index.array
        if (q && Math.hypot(q.center.x - a, q.center.z - c) > q.radius + 4) continue
        const dentro = (i: number) => {
            const h = p.getY(i) - y,
              m = h > 2 ? 1.1 : 0.35,
              x = p.getX(i),
              z = p.getZ(i)
            return h > 0.03 && h < 8 && x > a - m && x < b + m && z > c - m && z < d + m
          },
          fuera = new Set<number>()
        for (let i = 0; i < I.length; i += 3)
          if (dentro(I[i]) && dentro(I[i + 1]) && dentro(I[i + 2])) {
            fuera.add(I[i])
            fuera.add(I[i + 1])
            fuera.add(I[i + 2])
          }
        if (fuera.size) {
          for (const i of fuera) p.setY(i, y - 60)
          p.needsUpdate = true
        }
      }
  }
  update(festa: boolean, x: number, z: number) {
    this.recorta(x, z)
    this.cercanas(x, z)
    this.muebles.update(x, z, nivel.q)
    const n = night.value
    this.lampGlow.color
      .set('#6d7278')
      .lerp(new THREE.Color('#ffe0a0'), n)
      .multiplyScalar(1 + n * 2)
    this.signMat.emissiveIntensity = 0.12 + n * 0.6
    this.festa.visible = festa
    this.borras.noche()
  }
}
void glow
