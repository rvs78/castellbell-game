/** Lo que acompaña a las patrullas: línea de visión, uniformes, drones con foco y control de carretera. Rótulos de texto, sin emblemas. */
import * as THREE from 'three'
import type { WorldMap } from './map'
import type { Cuerpo } from '../systems/busqueda'
import { Geo, flat } from './geo'
import { Figure, human, uniformado } from '../player/people'
import { modelo, Vehicle } from '../vehicles/vehicle'

/** ¿Hay línea de visión? Tapan los edificios, los muros y el relieve; los tableros de los puentes, solo desde arriba. */
export function vista(m: WorldMap, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  const l = Math.hypot(bx - ax, bz - az),
    n = Math.max(1, Math.ceil(l / 1.1))
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = ax + (bx - ax) * t,
      y = ay + (by - ay) * t,
      z = az + (bz - az) * t
    if (m.terrain(x, z) > y || m.blocked(x, z, 0.05, y)) return false
  }
  return true
}
/** Bajo un puente o una pasarela. */
export const cubierto = (m: WorldMap, x: number, y: number, z: number) => m.deckAt(x, z) > y + 1.9

export const agente = (c: Cuerpo): Figure => (c === 'police' ? null : uniformado(c)) ?? human('police', Math.random)
export const PINTA: Record<Cuerpo, string> = { police: '#f2efe6', mossos: '#f4f4f1', ejercito: '#4d5538' }

let gDron: THREE.BufferGeometry, gFoco: THREE.BufferGeometry
const mFoco = new THREE.MeshBasicMaterial({
  color: '#fff3c4',
  transparent: true,
  opacity: 0.16,
  vertexColors: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})
const ALTO = 17,
  RADIO = 1.7
export class Dron {
  root = new THREE.Group()
  x: number
  y: number
  z: number
  ve = false
  private foco: THREE.Mesh
  private t = Math.random() * 6
  private ojo = 0
  constructor(
    private map: WorldMap,
    x: number,
    z: number,
    private i: number,
  ) {
    this.x = x
    this.z = z
    this.y = map.ground(x, z, 1e4) + 40
    if (!gDron) {
      const g = new Geo()
      g.box(0.5, 0.16, 0.62, 0, 0, 0, '#454d35')
      g.box(0.26, 0.12, 0.3, 0, 0.13, -0.04, '#2f3526')
      g.ball(0.1, 0, -0.14, 0.2, '#15181a')
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          g.box(0.06, 0.05, 0.75, a * 0.42, 0.03, b * 0.42, '#2a2f22', (a * b * Math.PI) / 4)
          g.cyl(0.33, 0.33, 0.012, a * 0.68, 0.12, b * 0.68, '#8d9392', 14)
          g.cyl(0.05, 0.05, 0.12, a * 0.68, 0.06, b * 0.68, '#1b1d1e', 8)
        }
      g.box(0.05, 0.05, 0.02, 0, 0.04, 0.32, '#ff3b2a')
      gDron = g.build()
      // cono con el vértice en el dron y el eje hacia +z
      gFoco = new THREE.CylinderGeometry(1, 0.012, 1, 24, 4, true).translate(0, 0.5, 0).rotateX(Math.PI / 2)
      // el haz se apaga hacia el suelo: sin corte al llegar
      const p = gFoco.getAttribute('position'),
        t = new Float32Array(p.count * 3)
      for (let i = 0; i < p.count; i++) t.fill((1 - p.getZ(i)) ** 1.5, i * 3, i * 3 + 3)
      gFoco.setAttribute('color', new THREE.BufferAttribute(t, 3))
    }
    const m = new THREE.Mesh(gDron, flat)
    m.scale.setScalar(1.5)
    this.foco = new THREE.Mesh(gFoco, mFoco)
    this.root.add(m, this.foco)
  }
  /** Sobrevuela el punto que busca; `x, y, z` es quien huye. Un techo o una pared lo ocultan. */
  update(dt: number, bx: number, bz: number, x: number, y: number, z: number, noche: boolean) {
    this.t += dt
    const a = this.t * 0.5 + this.i * Math.PI,
      r = this.ve ? 7 : 13,
      tx = bx + Math.sin(a) * r,
      tz = bz + Math.cos(a) * r,
      dx = tx - this.x,
      dz = tz - this.z,
      l = Math.hypot(dx, dz) || 1,
      p = Math.min(l, 15 * dt)
    this.x += (dx / l) * p
    this.z += (dz / l) * p
    this.y += (this.map.ground(this.x, this.z, 1e4) + ALTO + Math.sin(this.t * 1.3) * 0.4 - this.y) * Math.min(1, dt * 1.4)
    // el foco barre la zona hasta encontrarte
    const fx = this.ve ? x : this.x + Math.sin(this.t * 0.9 + this.i) * 8,
      fz = this.ve ? z : this.z + Math.cos(this.t * 0.7) * 8,
      fy = this.ve ? y : this.map.ground(fx, fz, this.y)
    this.ojo -= dt
    if (this.ojo <= 0) {
      this.ojo = 0.25
      this.ve =
        Math.hypot(x - this.x, z - this.z) < (this.ve ? 26 : 15) &&
        !cubierto(this.map, x, y, z) &&
        vista(this.map, this.x, this.y, this.z, x, y + 1.3, z)
    }
    this.root.position.set(this.x, this.y, this.z)
    this.root.children[0].rotation.set(Math.min(0.3, p / dt / 50 || 0), Math.atan2(dx, dz), 0)
    this.foco.lookAt(fx, fy, fz)
    this.foco.scale.set(RADIO, RADIO, Math.hypot(fx - this.x, fy - this.y, fz - this.z))
    mFoco.opacity = noche ? 0.45 : 0.2
  }
}

/** Control de carretera de los Mossos: un coche cruzado, conos, una valla y una banda de pinchos en el carril libre. */
export class Control {
  root = new THREE.Group()
  v: Vehicle
  a: Figure
  usado = false
  private s: number
  private c: number
  constructor(
    private map: WorldMap,
    public x: number,
    public z: number,
    yaw: number,
    private w: number,
  ) {
    this.s = Math.sin(yaw)
    this.c = Math.cos(yaw)
    const y = map.ground(x, z, 1e4),
      g = new Geo(),
      /** De (derecha, adelante) a la malla, con la altura del terreno. */
      pon = (u: number, k: number): [number, number, number] => {
        const X = x - this.c * u + this.s * k,
          Z = z + this.s * u + this.c * k
        return [X, map.ground(X, Z, y + 1), Z]
      },
      h = w / 2
    this.v = new Vehicle(modelo('golf'), PINTA.mossos, 'mossos')
    this.v.rotativo = true
    const [vx, , vz] = pon(-h * 0.55, 0)
    this.v.set(vx, vz, yaw + Math.PI / 2 - 0.35, map)
    for (const k of [-6, -4.5, 6, 4.5]) {
      const [a, b, c] = pon(k > 0 ? -0.2 : 0.2, k)
      g.cyl(0.02, 0.13, 0.5, a, b + 0.27, c, '#e8622a', 10)
      g.cyl(0.06, 0.085, 0.1, a, b + 0.32, c, '#f4f4f1', 10)
      g.box(0.32, 0.03, 0.32, a, b + 0.015, c, '#26292b')
    }
    {
      const [a, b, c] = pon(-h * 0.6, 3)
      g.box(1.7, 0.22, 0.04, a, b + 0.95, c, '#f4f4f1', yaw)
      for (const u of [-0.55, 0, 0.55]) g.box(0.28, 0.225, 0.05, a - this.c * u, b + 0.95, c + this.s * u, '#c3202d', yaw)
      for (const u of [-0.7, 0.7]) g.box(0.05, 0.95, 0.4, a - this.c * u, b + 0.47, c + this.s * u, '#5d6366', yaw)
    }
    for (let i = 0; i < 12; i++) {
      const [a, b, c] = pon(0.1 + (i * h) / 12, 0)
      g.box(h / 12, 0.03, 0.3, a, b + 0.02, c, '#1b1d1e', yaw)
      g.cyl(0.005, 0.03, 0.09, a, b + 0.075, c, '#aab0b3', 5)
    }
    const m = new THREE.Mesh(g.build(), flat)
    m.castShadow = true
    this.a = agente('mossos')
    const [ax, ay, az] = pon(-h - 0.4, 4)
    this.a.root.position.set(ax, ay, az)
    this.a.root.rotation.y = yaw
    this.root.add(m, this.v.root, this.a.root)
  }
  /** ¿Ha pisado los pinchos? Solo la primera vez. */
  pincha(x: number, z: number) {
    if (this.usado) return false
    const dx = x - this.x,
      dz = z - this.z,
      k = dx * this.s + dz * this.c,
      u = -dx * this.c + dz * this.s
    return (this.usado = Math.abs(k) < 1.3 && u > -0.7 && u < this.w / 2 + 0.6)
  }
  dispose() {
    this.a.dispose()
    this.root.removeFromParent()
  }
}
