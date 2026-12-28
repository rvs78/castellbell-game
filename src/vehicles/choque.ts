/** Física de los golpes entre vehículos: impulso con masa y punto de contacto, inercia y abolladuras. */
import * as THREE from 'three'
import type { Model } from './vehicle'

/** Lo que necesita un cuerpo para chocar. `ex`, `ez` y `giro` son la inercia que le deja el golpe. */
export interface Cuerpo {
  m: Model
  x: number
  z: number
  yaw: number
  v: number
  ex: number
  ez: number
  giro: number
  aturdido: number
}
/** Punto hundido de la chapa, en coordenadas del vehículo. */
export interface Bollo {
  x: number
  y: number
  z: number
  f: number
}

/** Masa aproximada en kilos, a partir del tamaño. */
export const masa = (m: Model) => (m.two ? (m.tipo === 'moto' ? 230 : 90) : m.len * m.wid * m.h * 105)
const inercia = (m: Model) => (masa(m) * (m.len ** 2 + m.wid ** 2)) / 12
const REBOTE = 0.22
/** Velocidad del punto (rx, rz), relativo al centro. */
const punto = (c: Cuerpo, rx: number, rz: number) => [
  Math.sin(c.yaw) * c.v + c.ex + c.giro * rz,
  Math.cos(c.yaw) * c.v + c.ez - c.giro * rx,
]

/**
 * Choque de `a` contra `b` en (px, pz). La normal (nx, nz) va de `b` hacia `a`.
 * Reparte el impulso y devuelve la velocidad de cierre en m/s (0 si ya se separaban).
 */
export function choca(a: Cuerpo, b: Cuerpo, nx: number, nz: number, px: number, pz: number) {
  const ax = px - a.x,
    az = pz - a.z,
    bx = px - b.x,
    bz = pz - b.z,
    [ux, uz] = punto(a, ax, az),
    [wx, wz] = punto(b, bx, bz),
    vn = (ux - wx) * nx + (uz - wz) * nz
  if (vn >= -0.05) return 0
  const ma = masa(a.m),
    mb = masa(b.m),
    Ia = inercia(a.m),
    Ib = inercia(b.m),
    ta = az * nx - ax * nz,
    tb = bz * nx - bx * nz,
    j = (-(1 + REBOTE) * vn) / (1 / ma + 1 / mb + (ta * ta) / Ia + (tb * tb) / Ib)
  // quien conduce conserva el agarre a lo largo; el resto del empujón es deslizamiento
  const s = Math.sin(a.yaw),
    c = Math.cos(a.yaw),
    dx = (nx * j) / ma,
    dz = (nz * j) / ma,
    f = dx * s + dz * c
  a.v += f
  a.ex += (dx - s * f) * 0.8
  a.ez += (dz - c * f) * 0.8
  a.giro = tope(a.giro + ((ta * j) / Ia) * 0.7)
  // el golpeado pierde el control: su marcha pasa a ser inercia
  b.ex += Math.sin(b.yaw) * b.v - (nx * j) / mb
  b.ez += Math.cos(b.yaw) * b.v - (nz * j) / mb
  b.v = 0
  b.giro = tope(b.giro - (tb * j) / Ib)
  if (vn < -2) b.aturdido = Math.max(b.aturdido, Math.min(6, 1.2 - vn * 0.25))
  return -vn
}
const tope = (g: number) => Math.max(-5, Math.min(5, g))
/** Rozamiento de los neumáticos arrastrados. */
export function frena(c: Cuerpo, dt: number) {
  const l = Math.hypot(c.ex, c.ez),
    k = l > 0.01 ? Math.max(0, l - 6.5 * dt) / l : 0
  c.ex *= k
  c.ez *= k
  c.giro *= Math.exp(-dt * 2.2)
  if (Math.abs(c.giro) < 0.02) c.giro = 0
}
/** Copia de la carrocería con la chapa hundida. */
export function abolla(g: THREE.BufferGeometry, L: Bollo[]) {
  const o = g.clone(),
    p = o.getAttribute('position'),
    n = o.getAttribute('normal')
  for (let i = 0; i < p.count; i++)
    for (const b of L) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        r = 0.45 + b.f * 0.035,
        d = Math.hypot(x - b.x, (y - b.y) * 0.8, z - b.z)
      if (d > r) continue
      const k = (1 - d / r) ** 1.5 * Math.min(0.3, b.f * 0.018),
        l = Math.hypot(b.x, b.z) || 1,
        q = Math.sin(x * 41 + y * 57 + z * 33) * 0.5
      p.setXYZ(i, x - (b.x / l) * k + q * k * 0.3, y - Math.abs(q) * k * 0.4, z - (b.z / l) * k + q * k * 0.3)
      n.setXYZ(i, n.getX(i) + q * k * 4, n.getY(i) - q * k * 3, n.getZ(i) + q * k * 4)
    }
  return o
}
