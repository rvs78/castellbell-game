/** Lo que vuela: rayo contra el mundo, trayectoria prevista y proyectiles con gravedad y rebote. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Vehicle } from '../vehicles/vehicle'
import { Proyectil, rebota, Vuelo, vuela } from './balistica'
import { personas, Persona } from './golpes'
import { presas, Presa } from './caza'
import { flat } from '../world/geo'
import { CLASE, objetos, type Objeto } from './objetos'
import { estalla } from './explosion'

export interface Toque {
  /** Distancia recorrida. */ t: number
  x: number
  y: number
  z: number
  p?: Persona
  presa?: Presa
  coche?: Vehicle
  objeto?: Objeto
  /** Normal de la superficie. */ n: [number, number, number]
}
export interface Dianas {
  gente: Persona[]
  caza: Presa[]
  coches: Vehicle[]
  cosas: Objeto[]
}
export const dianas = (g: Game): Dianas => ({
  gente: personas(g).filter(p => !p.nino),
  caza: presas(),
  coches: [...g.life.all(), ...g.extras],
  cosas: objetos().filter(o => !o.fuera && Math.hypot(o.x - g.x, o.z - g.z) < 70),
})
/** Primer choque de un segmento con personas, animales, coches, paredes o suelo. `margen` ensancha a las personas. */
export function rayo(g: Game, o: THREE.Vector3, d: THREE.Vector3, max: number, D: Dianas, margen = 0): Toque | null {
  let b: Toque | null = null
  const l2 = d.x * d.x + d.z * d.z,
    bulto = (x: number, y: number, z: number, r: number, alto: number, extra: Partial<Toque>) => {
      const dx = o.x - x,
        dz = o.z - z,
        c = dx * dx + dz * dz - r * r
      let t = 0
      if (c > 0) {
        const m = dx * d.x + dz * d.z,
          q = m * m - l2 * c
        if (m >= 0 || q < 0 || l2 < 1e-6) return
        t = (-m - Math.sqrt(q)) / l2
      }
      const Y = o.y + d.y * t
      if (t > max || (b && t > b.t) || Y < y - 0.05 || Y > y + alto) return
      b = { t, x: o.x + d.x * t, y: Y, z: o.z + d.z * t, n: [-d.x, 0.2, -d.z], ...extra }
    }
  for (const p of D.gente) bulto(p.x, p.y, p.z, 0.32 + margen, 1.85, { p })
  for (const q of D.caza) bulto(q.x, q.y, q.z, 0.5 + margen, 1.1, { presa: q })
  for (const o of D.cosas) {
    const { r, h } = CLASE[o.tipo]
    bulto(o.x, o.y - h / 2, o.z, r + margen * 0.5, h, { objeto: o })
  }
  for (const v of D.coches) {
    if (Math.hypot(v.x - o.x, v.z - o.z) > max + v.m.len) continue
    const [s, c] = v.dir,
      X = o.x - v.x,
      Z = o.z - v.z,
      P = [X * s + Z * c, o.y - v.y - v.m.h / 2, X * c - Z * s],
      U = [d.x * s + d.z * c, d.y, d.x * c - d.z * s],
      H = [v.m.len / 2, v.m.h / 2, v.m.wid / 2]
    let a = 0,
      z = max,
      eje = 0
    for (let i = 0; i < 3 && a <= z; i++) {
      if (Math.abs(U[i]) < 1e-6) {
        if (Math.abs(P[i]) > H[i]) a = z + 1
        continue
      }
      const e = (-Math.sign(U[i]) * H[i] - P[i]) / U[i],
        f = (Math.sign(U[i]) * H[i] - P[i]) / U[i]
      if (e > a) {
        a = e
        eje = i
      }
      z = Math.min(z, f)
    }
    if (a > z || (b && a > (b as Toque).t)) continue
    const k = -Math.sign(U[eje])
    b = {
      t: a,
      x: o.x + d.x * a,
      y: o.y + d.y * a,
      z: o.z + d.z * a,
      coche: v,
      n: eje === 1 ? [0, k, 0] : eje ? [c * k, 0, -s * k] : [s * k, 0, c * k],
    }
  }
  const fin = b ? (b as Toque).t : max,
    n = Math.max(1, Math.ceil(fin / 0.25))
  for (let i = 1; i <= n; i++) {
    const t = (fin * i) / n,
      x = o.x + d.x * t,
      y = o.y + d.y * t,
      z = o.z + d.z * t,
      q = g.map.collide(x, z, 0.04, y)
    if (q.hit) {
      const nx = q.x - x,
        nz = q.z - z,
        l = Math.hypot(nx, nz) || 1
      return { t, x: q.x, y, z: q.z, n: [nx / l, 0, nz / l] }
    }
    const h = g.map.ground(x, z, y + 0.3)
    if (y < h) return { t, x, y: h, z, n: [0, 1, 0] }
  }
  return b
}

const PUNTOS = 26,
  O = new THREE.Vector3(),
  U = new THREE.Vector3()
let guia: THREE.Points | null = null
/** Dibuja por dónde irá. Devuelve si acaba en una persona o un animal. */
export function arco(g: Game, v: Vuelo | null, D?: Dianas) {
  if (!v || !D) {
    if (guia) guia.visible = false
    return false
  }
  if (!guia) {
    const q = new THREE.BufferGeometry()
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUNTOS * 3), 3))
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const k = c.getContext('2d')!
    k.fillStyle = '#fff'
    k.arc(16, 16, 15, 0, 7)
    k.fill()
    guia = new THREE.Points(
      q,
      new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(c),
        color: '#fff',
        size: 7 * Math.min(2, devicePixelRatio),
        sizeAttenuation: false,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
      }),
    )
    guia.frustumCulled = false
    guia.renderOrder = 9
  }
  if (guia.parent !== g.scene) g.scene.add(guia)
  const P = guia.geometry.attributes.position,
    q = { ...v }
  let n = 0,
    da = false
  for (; n < PUNTOS; n++) {
    O.set(q.x, q.y, q.z)
    vuela(q, 0.05)
    U.set(q.x, q.y, q.z).sub(O)
    const l = U.length(),
      c = rayo(g, O, U.divideScalar(l || 1), l, D)
    P.setXYZ(n, c?.x ?? q.x, c?.y ?? q.y, c?.z ?? q.z)
    if (c) {
      da = !!(c.p || c.presa)
      n++
      break
    }
  }
  P.needsUpdate = true
  guia.geometry.setDrawRange(0, n)
  guia.visible = true
  ;(guia.material as THREE.PointsMaterial).color.set(da ? '#ff5a43' : '#ffffff')
  return da
}

interface Pieza extends Vuelo {
  tipo: Proyectil
  m: THREE.Mesh
  t: number
  quieto: boolean
}
let vuelan: Pieza[] = []
const bola = new THREE.SphereGeometry(1, 10, 7),
  tintes = new Map<string, THREE.Material>()
export const enVuelo = () => vuelan
export function lanza(g: Game, tipo: Proyectil, v: Vuelo, propia?: THREE.Mesh) {
  let q = tintes.get(tipo.color)
  if (!q) {
    const m = flat.clone() as THREE.MeshStandardMaterial
    m.vertexColors = false
    m.color.set(tipo.color)
    tintes.set(tipo.color, (q = m))
  }
  const m = propia ?? new THREE.Mesh(bola, q)
  if (!propia) m.scale.setScalar(tipo.radio)
  m.position.set(v.x, v.y, v.z)
  g.scene.add(m)
  vuelan.push({ ...v, tipo, m, t: 0, quieto: false })
  if (vuelan.length > 8) vuelan.shift()!.m.removeFromParent()
}
/** Mueve lo lanzado. `alcanza` recibe cada golpe con su velocidad. */
export function vuelos(g: Game, dt: number, alcanza: (p: Proyectil, c: Toque, v: number, dx: number, dz: number) => void) {
  if (!vuelan.length) return
  const D = vuelan.some(p => !p.quieto) ? dianas(g) : null
  vuelan = vuelan.filter(p => {
    p.t += dt
    if (p.tipo.mecha) {
      if (p.t >= p.tipo.mecha) {
        p.m.removeFromParent()
        estalla(g, p.x, p.y, p.z, p.tipo.f)
        return false
      }
      // la mecha: chispas y un hilo de humo
      for (let i = 0; i < 2; i++)
        g.particulas.pon('chispa', {
          x: p.x,
          y: p.y + 0.12,
          z: p.z,
          vx: (Math.random() - 0.5) * 2,
          vy: 1 + Math.random() * 1.5,
          vz: (Math.random() - 0.5) * 2,
          vida: 0.22,
          r: [0.014, 0.006],
          color: '#ffc864',
          g: -6,
        })
      if (Math.random() < dt * 14)
        g.particulas.pon('humo', { x: p.x, y: p.y + 0.15, z: p.z, vy: 0.5, vida: 0.9, r: [0.04, 0.22], color: '#a8a39b', alfa: 0.4 })
      if (!p.quieto) p.m.rotation.x += dt * 9
    }
    if (p.quieto || !D) return p.t < 14 || (p.m.removeFromParent(), false)
    O.set(p.x, p.y, p.z)
    vuela(p, dt)
    U.set(p.x, p.y, p.z).sub(O)
    const l = U.length(),
      w = Math.hypot(p.vx, p.vy, p.vz),
      c = l > 1e-5 ? rayo(g, O, U.divideScalar(l), l, D) : null,
      agua = g.map.water(p.x, p.z)
    if (agua !== null && p.y < agua) {
      g.audio.play('splash', 0.25)
      p.m.removeFromParent()
      return false
    }
    if (c) {
      p.x = c.x + c.n[0] * 0.05
      p.y = c.y + c.n[1] * p.tipo.radio
      p.z = c.z + c.n[2] * 0.05
      alcanza(p.tipo, c, w, p.vx, p.vz)
      if (!p.tipo.rebote) {
        g.chispa.burst(p.x, p.y, p.z, 9, 1.6, '#e0813a')
        p.m.removeFromParent()
        return false
      }
      rebota(p, ...c.n, c.p || c.presa ? 0.15 : p.tipo.rebote)
      if (c.n[1] > 0.7 && Math.hypot(p.vx, p.vy, p.vz) < 0.9) p.quieto = true
    }
    p.m.position.set(p.x, p.y, p.z)
    if (p.t > 9) p.quieto = true
    return true
  })
}
