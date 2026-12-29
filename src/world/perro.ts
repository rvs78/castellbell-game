/** Perro con correa: una sola malla. Patas, cabeza y cola se mueven desplazando sus vértices, así que cuesta una llamada de dibujo. */
import * as THREE from 'three'
import { Geo, smooth } from './geo'

type V3 = [number, number, number]
interface Raza {
  /** Alzada respecto a un labrador. */ k: number
  /** Grosor del cuerpo. */ g: number
  pelo: string
  pecho: string
  hocico: string
  oreja: 'caida' | 'punta'
  /** Largo de las patas. */ pata: number
}
export const RAZAS: Raza[] = [
  { k: 1, g: 1, pelo: '#b8935f', pecho: '#cfb489', hocico: '#a47f4e', oreja: 'caida', pata: 1 },
  { k: 0.98, g: 0.98, pelo: '#26231f', pecho: '#322e29', hocico: '#2c2824', oreja: 'caida', pata: 1 },
  { k: 0.62, g: 1.05, pelo: '#e6ded0', pecho: '#f3eee4', hocico: '#a4703f', oreja: 'punta', pata: 0.8 },
  { k: 0.86, g: 0.78, pelo: '#8a5a3a', pecho: '#d9cdb9', hocico: '#744a30', oreja: 'punta', pata: 1.12 },
]
type Pieza = 'cuerpo' | 'cabeza' | 'cola' | 'pata0' | 'pata1' | 'pata2' | 'pata3' | 'correa'
const PIEZAS: Pieza[] = ['cuerpo', 'cabeza', 'cola', 'pata0', 'pata1', 'pata2', 'pata3', 'correa'],
  TRAMOS = 8,
  LADOS = 4
/** Tubo suave por anillos: centro (y, z), radio a lo ancho y a lo alto. */
function tubo(R: [number, number, number, number][], n = 12) {
  const pos: number[] = [],
    idx: number[] = []
  R.forEach(([z, y, a, b]) => {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2
      pos.push(Math.sin(t) * a, y + Math.cos(t) * b, z)
    }
  })
  for (let r = 0; r < R.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n)
      idx.push(a, a + n, b, b, a + n, b + n)
    }
  for (const [r, s] of [
    [0, 1],
    [R.length - 1, -1],
  ]) {
    const c = pos.length / 3
    pos.push(0, R[r][1], R[r][0])
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n)
      s > 0 ? idx.push(c, a, b) : idx.push(c, b, a)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const CADERA: V3[] = [
    [0.085, 0.36, 0.2],
    [-0.085, 0.36, 0.2],
    [0.08, 0.38, -0.24],
    [-0.08, 0.38, -0.24],
  ],
  CUELLO: V3 = [0, 0.5, 0.25],
  RABO: V3 = [0, 0.51, -0.36]
const moldes = new Map<number, { g: THREE.BufferGeometry; de: Uint8Array }>()
function molde(i: number) {
  let q = moldes.get(i)
  if (q) return q
  const r = RAZAS[i],
    g = new Geo(),
    add = (p: Pieza, geo: THREE.BufferGeometry, c: string, m?: THREE.Matrix4) => g.add(geo, c, m, PIEZAS.indexOf(p)),
    at = (x: number, y: number, z: number, e?: THREE.Euler) => {
      const m = new THREE.Matrix4()
      if (e) m.makeRotationFromEuler(e)
      return m.setPosition(x, y, z)
    },
    G = r.g
  add(
    'cuerpo',
    tubo(
      [
        [-0.4, 0.46, 0.04, 0.05],
        [-0.37, 0.46, 0.09 * G, 0.1],
        [-0.27, 0.455, 0.115 * G, 0.13 * G],
        [-0.12, 0.45, 0.108 * G, 0.115 * G],
        [0.04, 0.435, 0.118 * G, 0.14 * G],
        [0.18, 0.43, 0.125 * G, 0.16 * G],
        [0.28, 0.45, 0.1 * G, 0.135 * G],
        [0.33, 0.47, 0.05, 0.07],
      ],
      14,
    ),
    r.pelo,
  )
  add('cuerpo', new THREE.SphereGeometry(1, 12, 8).scale(0.085 * G, 0.12, 0.07), r.pecho, at(0, 0.43, 0.275))
  // cuello, cabeza y hocico
  add(
    'cabeza',
    tubo([
      [0.17, 0.46, 0.085 * G, 0.1],
      [0.27, 0.55, 0.075 * G, 0.085],
      [0.34, 0.64, 0.068, 0.075],
      [0.39, 0.685, 0.075, 0.078],
      [0.45, 0.69, 0.07, 0.07],
      [0.49, 0.675, 0.045, 0.05],
    ]),
    r.pelo,
  )
  add(
    'cabeza',
    tubo(
      [
        [0.45, 0.665, 0.05, 0.045],
        [0.52, 0.655, 0.038, 0.036],
        [0.58, 0.65, 0.031, 0.03],
        [0.605, 0.65, 0.016, 0.017],
      ],
      10,
    ),
    r.hocico,
  )
  add('cabeza', new THREE.SphereGeometry(0.017, 8, 6), '#17130f', at(0, 0.665, 0.602))
  for (const s of [1, -1]) {
    add('cabeza', new THREE.SphereGeometry(0.0125, 8, 6), '#120d09', at(s * 0.043, 0.712, 0.474))
    r.oreja === 'caida'
      ? add(
          'cabeza',
          new THREE.SphereGeometry(1, 8, 6).scale(0.014, 0.062, 0.036),
          r.hocico,
          at(s * 0.078, 0.68, 0.395, new THREE.Euler(0.15, 0, s * 0.18)),
        )
      : add(
          'cabeza',
          new THREE.ConeGeometry(0.032, 0.09, 6).scale(1, 1, 0.45),
          r.hocico,
          at(s * 0.045, 0.775, 0.39, new THREE.Euler(-0.1, 0, -s * 0.18)),
        )
  }
  // collar
  add('cabeza', new THREE.TorusGeometry(0.083 * G, 0.011, 6, 16), '#b3262e', at(0, 0.565, 0.285, new THREE.Euler(0.85, 0, 0)))
  // patas: hombro o muslo, caña y pie
  CADERA.forEach(([x, y, z], k) => {
    const p = `pata${k}` as Pieza,
      atras = k > 1,
      s = Math.sign(x)
    add(p, new THREE.SphereGeometry(1, 10, 8).scale(0.046 * G, atras ? 0.11 : 0.09, atras ? 0.075 : 0.055), r.pelo, at(x, y - 0.03, z))
    add(
      p,
      new THREE.CylinderGeometry(0.036, 0.021, 0.2, 9),
      r.pelo,
      at(x + s * 0.004, y - 0.15, z + (atras ? -0.035 : 0), new THREE.Euler(atras ? 0.42 : 0, 0, 0)),
    )
    add(
      p,
      new THREE.CylinderGeometry(0.021, 0.018, 0.17, 8),
      r.pecho,
      at(x + s * 0.004, y - 0.275, z + (atras ? -0.058 : 0), new THREE.Euler(atras ? -0.15 : 0, 0, 0)),
    )
    add(p, new THREE.SphereGeometry(1, 8, 6).scale(0.027, 0.02, 0.04), r.pecho, at(x + s * 0.004, 0.02, z + (atras ? -0.028 : 0.016)))
  })
  add(
    'cola',
    tubo(
      [
        [-0.36, 0.51, 0.026, 0.026],
        [-0.45, 0.55, 0.024, 0.026],
        [-0.54, 0.62, 0.018, 0.02],
        [-0.6, 0.7, 0.007, 0.008],
      ],
      8,
    ),
    r.pelo,
  )
  add('correa', new THREE.CylinderGeometry(0.007, 0.007, 1, LADOS, TRAMOS, true), '#b3262e')
  const b = g.build()
  q = { g: b, de: Uint8Array.from(g.skin) }
  moldes.set(i, q)
  return q
}
const v = new THREE.Vector3()
export class Perro {
  root: THREE.Mesh
  x = 0
  y = 0
  z = 0
  yaw = 0
  /** Segundos que le quedan olisqueando. */ huele = 0
  raza: Raza
  private de: Uint8Array
  private base: Float32Array
  private baseN: Float32Array
  private fase = 0
  private t = Math.random() * 9
  private sienta = 0
  private baja = 0
  private luego = 8 + Math.random() * 14
  constructor(i: number) {
    const m = molde(i % RAZAS.length)
    this.raza = RAZAS[i % RAZAS.length]
    this.de = m.de
    this.base = m.g.getAttribute('position').array as Float32Array
    this.baseN = m.g.getAttribute('normal').array as Float32Array
    const g = m.g.clone()
    g.userData = m.g.userData
    this.root = new THREE.Mesh(g, smooth)
    this.root.castShadow = true
    this.root.receiveShadow = true
    this.root.frustumCulled = false
  }
  pon(x: number, z: number, yaw: number) {
    this.x = x
    this.z = z
    this.yaw = yaw
  }
  /** Sigue a quien lo pasea. `mano` es el extremo de la correa en el mundo. */
  update(
    dt: number,
    d: { x: number; z: number; yaw: number },
    mano: THREE.Vector3,
    mapa: {
      ground(x: number, z: number, y: number): number
      collide(x: number, z: number, r: number, y: number): { x: number; z: number }
    },
    quieto: boolean,
  ) {
    this.t += dt
    const s = Math.sin(d.yaw),
      c = Math.cos(d.yaw)
    let v0 = 0
    if (this.huele > 0) this.huele -= dt
    else {
      const tx = d.x + s * 0.95 - c * 0.45 - this.x,
        tz = d.z + c * 0.95 + s * 0.45 - this.z,
        l = Math.hypot(tx, tz)
      if (l > (quieto ? 0.5 : 0.12)) {
        v0 = Math.min(3.4, l * 2.6)
        const a = Math.atan2(tx, tz) - this.yaw
        this.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 7)
        const q = Math.min(l, v0 * dt)
        this.x += (tx / l) * q
        this.z += (tz / l) * q
      }
      if (!quieto && (this.luego -= dt) < 0) {
        this.luego = 14 + Math.random() * 16
        this.huele = 2.2 + Math.random() * 2
      }
    }
    // correa tensa: no puede quedarse más atrás de lo que da
    const L = Math.hypot(this.x - d.x, this.z - d.z)
    if (L > 2.1) {
      this.x = d.x + ((this.x - d.x) / L) * 2.1
      this.z = d.z + ((this.z - d.z) / L) * 2.1
    }
    const q = mapa.collide(this.x, this.z, 0.22, (this.y || mapa.ground(this.x, this.z, 1e4)) + 0.4)
    this.x = q.x
    this.z = q.z
    // una esquina los separa: el perro vuelve junto a quien lo lleva
    if (Math.hypot(this.x - d.x, this.z - d.z) > 2.2) this.pon(d.x, d.z, d.yaw)
    const y = mapa.ground(this.x, this.z, this.y || 1e4)
    this.y = Math.abs(y - this.y) > 2 ? y : this.y + (y - this.y) * Math.min(1, dt * 12)
    const m = (k: number, a: number, r: number) => k + (a - k) * Math.min(1, dt * r)
    this.sienta = m(this.sienta, quieto && !v0 && this.huele <= 0 ? 1 : 0, 4)
    this.baja = m(this.baja, this.huele > 0 ? 1 : 0, 5)
    this.fase += v0 * dt * (6.2 / this.raza.k)
    this.root.position.set(this.x, this.y, this.z)
    this.root.rotation.set(0, this.yaw, 0)
    this.root.scale.setScalar(this.raza.k)
    this.root.updateMatrixWorld()
    this.pose(Math.min(1, v0 / 1.1), this.root.worldToLocal(v.copy(mano)))
  }
  private pose(anda: number, mano: THREE.Vector3) {
    const P = this.root.geometry.getAttribute('position') as THREE.BufferAttribute,
      N = this.root.geometry.getAttribute('normal') as THREE.BufferAttribute,
      p = P.array as Float32Array,
      n = N.array as Float32Array,
      { base, baseN, de } = this,
      S = this.sienta,
      t = this.t,
      bote = Math.abs(Math.sin(this.fase)) * 0.012 * anda,
      // sentado, el tronco gira sobre los hombros y la grupa baja
      inc = -S * 0.62,
      ci = Math.cos(inc),
      si = Math.sin(inc),
      cab = this.baja * 1.25 + S * 0.35 + Math.sin(t * 1.7) * 0.04 + Math.sin(this.fase * 2) * 0.03 * anda,
      cc = Math.cos(cab),
      sc = Math.sin(cab),
      col = Math.sin(t * (this.huele > 0 || S > 0.5 ? 13 : 9)) * 0.5,
      ct = Math.cos(col),
      st = Math.sin(col),
      ang = [0, 1, 2, 3].map(k => {
        // trote: las patas van en diagonal
        const f = Math.sin(this.fase + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.55 * anda
        return k > 1 ? f - S * 1.15 : f
      }),
      ca = ang.map(Math.cos),
      sa = ang.map(Math.sin)
    // enganche del collar, para la correa
    let kx = 0,
      ky = 0,
      kz = 0
    const gira = (x: number, y: number, z: number, d: number, normal: boolean): V3 => {
      const o = normal ? 0 : 1
      if (d === 1) {
        const Y = y - CUELLO[1] * o,
          Z = z - CUELLO[2] * o
        y = Y * cc - Z * sc + CUELLO[1] * o
        z = Y * sc + Z * cc + CUELLO[2] * o
      } else if (d === 2) {
        const Z = z - RABO[2] * o
        ;[x, z] = [x * ct + Z * st, -x * st + Z * ct + RABO[2] * o]
      } else if (d > 2 && d < 7) {
        const [, hy, hz] = CADERA[d - 3],
          Y = y - hy * o,
          Z = z - hz * o,
          a = ca[d - 3],
          b = sa[d - 3]
        y = Y * a - Z * b + hy * o
        z = Y * b + Z * a + hz * o
      }
      // las delanteras siguen verticales al sentarse
      if (d === 3 || d === 4) return [x, y, z]
      const Y = y - 0.42 * o,
        Z = z - 0.2 * o
      return [x, Y * ci - Z * si + 0.42 * o, Y * si + Z * ci + 0.2 * o]
    }
    ;[kx, ky, kz] = gira(0, 0.5, 0.33, 1, false)
    ky += bote
    for (let i = 0; i < de.length; i++) {
      const j = i * 3,
        d = de[i]
      if (d === 7) {
        // tubo vertical de altura 1: se tiende del collar a la mano, con algo de comba
        const f = base[j + 1] + 0.5,
          cae = Math.sin(f * Math.PI) * 0.12
        p[j] = kx + (mano.x - kx) * f + base[j]
        p[j + 1] = ky + (mano.y - ky) * f - cae + base[j + 2]
        p[j + 2] = kz + (mano.z - kz) * f + base[j]
        continue
      }
      const q = gira(base[j], base[j + 1], base[j + 2], d, false),
        w = gira(baseN[j], baseN[j + 1], baseN[j + 2], d, true)
      p[j] = q[0]
      p[j + 1] = Math.max(0.004, q[1] + (d > 2 ? 0 : bote))
      p[j + 2] = q[2]
      n[j] = w[0]
      n[j + 1] = w[1]
      n[j + 2] = w[2]
    }
    P.needsUpdate = N.needsUpdate = true
  }
  dispose() {
    this.root.removeFromParent()
    this.root.geometry.dispose()
  }
}
