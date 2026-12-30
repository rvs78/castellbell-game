/** Suelo pintado, colisiones y mobiliario urbano que comparten las zonas modeladas a mano. */
import * as THREE from 'three'
import { WorldMap, boxRing } from '../world/map'
import { Geo } from '../world/geo'
import { L, METAL, SMOOTH } from '../world/surface'
import { Fachada, Rotulos } from './fachada'

/** Vehículos que siempre están en su sitio y no se pueden coger. */
export const FIJOS = [{ x: -119.4, z: -13.55, yaw: Math.atan2(0.944, 0.33), modelo: 'proace', color: '#f4f5f3', texto: 'peixos' }]
/** Puntos (x, z, radio) donde no debe quedar ningún coche aparcado. */
export const DESPEJES: [number, number, number][] = [
  [151.5, -3.7, 9],
  [193, 3, 3],
]

export function utiles(map: WorldMap, g: () => Geo, t: Rotulos, paint: Geo) {
  const Y = (x: number, z: number) => map.terrain(x, z)
  /** Marco suelto: +v en la dirección (nx, nz). */
  const M = (x: number, z: number, nx: number, nz: number, w = 0) => {
    const l = Math.hypot(nx, nz)
    return new Fachada(g(), t, x, Y(x, z), z, nx / l, nz / l, w)
  }
  const punto = (q: Geo, x: number, y: number, z: number, c: THREE.Color, lay: number) => {
    q.pos.push(x, y, z)
    q.nor.push(0, 1, 0)
    q.col.push(c.r, c.g, c.b)
    q.lay.push(lay)
    q.skin.push(0)
    return q.n - 1
  }
  const tri = (q: Geo, a: number, b: number, c: number) => {
    const P = q.pos,
      u = b * 3,
      v = c * 3,
      o = a * 3,
      up = (P[u + 2] - P[o + 2]) * (P[v] - P[o]) - (P[u] - P[o]) * (P[v + 2] - P[o + 2]) > 0
    q.idx.push(a, up ? b : c, up ? c : b)
  }
  /** Franja posada sobre el terreno entre dos puntos. */
  const franja = (q: Geo, ax: number, az: number, bx: number, bz: number, w: number, up: number, c: string, lay = 0) => {
    const l = Math.hypot(bx - ax, bz - az),
      n = Math.max(1, Math.round(l / 1.2)),
      k = new THREE.Color(c),
      px = ((-(bz - az) / l) * w) / 2,
      pz = (((bx - ax) / l) * w) / 2
    let p = -1
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n,
        z = az + ((bz - az) * i) / n,
        a = punto(q, x - px, Y(x - px, z - pz) + up, z - pz, k, lay),
        b = punto(q, x + px, Y(x + px, z + pz) + up, z + pz, k, lay)
      if (p >= 0) {
        tri(q, p, p + 1, a)
        tri(q, a, p + 1, b)
      }
      p = a
    }
  }
  const pinta = (ax: number, az: number, bx: number, bz: number, w = 0.12) => franja(paint, ax, az, bx, bz, w, 0.125, '#dedcd4')
  const choque = (x: number, z: number, hx: number, hz: number, a: number, h: number) =>
    map.addSolid({ r: boxRing(x, z, hx, hz, a), bottom: Y(x, z) - 2, top: Y(x, z) + h })
  const poste = (f: Fachada, u: number, h: number, v = 0) => f.cyl(0.04, 0.04, h, u, 0, v, '#c6cacc', METAL, 8)
  const disc = (f: Fachada, y: number, r: number, c: string, v = 0.05) =>
    f.add(new THREE.CylinderGeometry(r, r, 0.025, 20).rotateX(Math.PI / 2), 0, y, v, c, SMOOTH)
  const banco = (x: number, z: number, a: number) => {
    const f = M(x, z, Math.sin(a), Math.cos(a)),
      w = '#8b6a49'
    for (let i = 0; i < 4; i++) f.box(1.75, 0.04, 0.09, 0, 0.43, -0.18 + i * 0.115, w, L.wood + 1)
    for (let i = 0; i < 3; i++) f.box(1.75, 0.09, 0.035, 0, 0.56 + i * 0.13, -0.24 - i * 0.025, w, L.wood + 1)
    for (const s of [-1, 1]) {
      f.box(0.05, 0.45, 0.42, s * 0.72, 0, 0, '#77797a', METAL)
      f.box(0.05, 0.5, 0.05, s * 0.72, 0.42, -0.27, '#77797a', METAL)
    }
    choque(x, z, 0.9, 0.25, f.ry, 0.8)
  }
  const papelera = (x: number, z: number) => {
    const f = M(x, z, 0, 1)
    f.cyl(0.2, 0.17, 0.5, 0, 0.3, 0, '#2e6b46', METAL, 12)
    f.cyl(0.21, 0.21, 0.05, 0, 0.78, 0, '#24553a', METAL, 12)
    for (const s of [-1, 1]) f.box(0.04, 0.85, 0.04, s * 0.24, 0, 0, '#3b3f43', METAL)
  }
  const farola = (x: number, z: number, a: number) => {
    const f = M(x, z, Math.sin(a), Math.cos(a))
    f.cyl(0.05, 0.08, 5.6, 0, 0, 0, '#dfe0dc', METAL, 9)
    f.box(0.05, 0.05, 1.1, 0, 5.55, 0.45, '#dfe0dc', METAL, -0.2)
    f.box(0.24, 0.1, 0.55, 0, 5.72, 1.05, '#c9cdcb', METAL)
    choque(x, z, 0.1, 0.1, 0, 5)
  }
  const verde = (x: number, z: number) => {
    const f = M(x, z, 0, 1)
    f.cyl(0.1, 0.12, 0.95, 0, 0, 0, '#2f8a54', SMOOTH, 10)
    for (const y of [0.35, 0.62]) f.cyl(0.125, 0.125, 0.1, 0, y, 0, '#eef0ea', SMOOTH, 10)
    choque(x, z, 0.12, 0.12, 0, 0.9)
  }
  /** Contenedor de cuatro ruedas con tapa de color. */
  const contenedor = (x: number, z: number, nx: number, nz: number, tapa: string) => {
    const f = M(x, z, nx, nz)
    f.box(1.45, 1.05, 0.95, 0, 0.2, 0, '#5b6063', SMOOTH)
    f.box(1.52, 0.1, 1.05, 0, 1.25, 0, '#3f4447', SMOOTH)
    for (const e of [-1, 1]) f.box(1.5, 0.07, 0.56, 0, 1.4, e * 0.26, tapa, SMOOTH, e * 0.24)
    for (const s of [-1, 1]) {
      for (let q = 0; q < 3; q++) f.box(0.14, 0.1, 0.02, s * 0.55, 0.5 + q * 0.2, 0.48, q % 2 ? '#f2efe8' : '#c9302c')
      for (const e of [-0.36, 0.36]) f.cyl(0.09, 0.09, 0.16, s * 0.6, 0.02, e, '#17181a', 0, 8)
    }
    choque(x, z, 0.75, 0.52, f.ry, 1.6)
  }
  /** Valla amarilla de obra; a partir de 1,5 m lleva barrotes. */
  const valla = (x: number, z: number, nx: number, nz: number, w: number) => {
    const f = M(x, z, nx, nz),
      c = '#e3b423',
      h = w > 1.5 ? 1 : 0.75
    for (const s of [-1, 1]) f.box(0.07, h, 0.07, (s * w) / 2, 0, 0, c, SMOOTH)
    f.box(w + 0.07, 0.07, 0.07, 0, h - 0.03, 0, c, SMOOTH)
    f.box(w, 0.06, 0.06, 0, h * 0.32, 0, c, SMOOTH)
    if (w > 1.5) for (let u = -w / 2 + 0.18; u < w / 2; u += 0.18) f.box(0.035, h * 0.66, 0.035, u, h * 0.32, 0, c, SMOOTH)
    choque(x, z, w / 2, 0.08, f.ry, h + 0.1)
    return f
  }
  /** Arbusto bajo de follaje denso. */
  const arbusto = (x: number, z: number, r: number, i: number, c = ['#3f5a30', '#567038', '#48622f']) => {
    const f = M(x, z, 0, 1)
    map.matas.push([x, z, r])
    for (let k = 0; k < 2; k++)
      f.add(
        new THREE.IcosahedronGeometry(r * (0.78 + ((i * 7 + k * 5) % 4) * 0.1), 1),
        Math.sin(i * 3 + k * 3.1) * r * 0.55,
        r * (0.38 + k * 0.2),
        Math.cos(i * 3 + k * 3.1) * r * 0.55,
        c[(i + k) % 3],
        L.forest + 1,
      )
  }
  return { Y, M, punto, tri, franja, pinta, choque, poste, disc, banco, papelera, farola, verde, contenedor, valla, arbusto }
}
