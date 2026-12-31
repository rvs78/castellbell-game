/** Filas de coches aparcados: en qué calles y en qué lado, según fotos libres de 2019. */
import type { Seat } from './exterior'
import { FIJOS, utiles } from './suelo'
import type { WorldMap } from '../world/map'
import type { Geo } from '../world/geo'

export interface Plaza {
  x: number
  z: number
  yaw: number
  /** Fuera de una calle: sin asfalto ni rayas pintadas. */ suelta?: boolean
  /** Siempre con un coche; las demás quedan vacías a veces. */ llena?: boolean
}
/** Calle, tramo en x, tramo en z y lado: hacia dónde queda la acera. */
const FILAS: { n: string; x: [number, number]; z: [number, number]; lado: [number, number] }[] = [
  { n: 'Carrer de Joaquim Borràs', x: [-575, 110], z: [-240, 60], lado: [-0.3, 1] },
  { n: 'Avinguda de Catalunya', x: [-88, 112], z: [-90, -10], lado: [-0.3, 1] },
  { n: 'Avinguda de Catalunya', x: [36, 84], z: [-60, -20], lado: [0.3, -1] },
  { n: 'Carrer de la Bauma', x: [374, 440], z: [672, 752], lado: [-0.7, -0.7] },
  { n: 'Carrer del Camí del Puig', x: [8, 17], z: [-32, 12], lado: [-1, 0] },
]
/** Explanada de El Caliu: siete coches con el morro al talud, donde se aparca en todas las ortofotos del ICGC, y tres en el borde del nordeste. */
export const CALIU_COCHES: Plaza[] = [
  [236.4, 883.7, -0.45],
  [239.2, 885.1, -0.45],
  [242, 886.5, -0.45],
  [244.8, 887.9, -0.45],
  [247.6, 889.2, -0.45],
  [250.4, 890.4, -0.45],
  [253.2, 891.7, -0.45],
  [255.7, 870.9, 2.18],
  [257.2, 873.1, 2.18],
  [258.8, 875.3, 2.18],
].map(([x, z, yaw]) => ({ x, z, yaw, suelta: true, llena: true }))
/** De un coche al siguiente. */
const PASO = 5.7,
  LARGO = 2.35

export function plazas(m: WorldMap, seats: Seat[]) {
  const sale: Plaza[] = []
  for (const f of FILAS)
    for (const r of m.roads) {
      if (r.n !== f.n || r.b || !['residential', 'tertiary', 'living_street', 'unclassified'].includes(r.k)) continue
      let falta = 4
      for (let i = 0; i + 5 < r.p.length; i += 3) {
        const [ax, az] = [r.p[i], r.p[i + 2]],
          l = Math.hypot(r.p[i + 3] - ax, r.p[i + 5] - az)
        if (l < 0.01) continue
        const dx = (r.p[i + 3] - ax) / l,
          dz = (r.p[i + 5] - az) / l,
          s = -dz * f.lado[0] + dx * f.lado[1] > 0 ? 1 : -1,
          nx = -dz * s,
          nz = dx * s,
          v = r.w / 2 + 0.2
        for (; falta < l; falta += 0.6) {
          const ex = ax + dx * falta,
            ez = az + dz * falta,
            x = ex + nx * v,
            z = ez + nz * v
          if (x < f.x[0] || x > f.x[1] || z < f.z[0] || z > f.z[1] || !cabe(m, seats, sale, x, z, dx, dz, nx, nz)) continue
          // en el lado derecho se aparca en el sentido de la marcha
          sale.push({ x, z, yaw: Math.atan2(dx, dz) + (s > 0 ? 0 : Math.PI) })
          falta += PASO - 0.6
        }
        falta -= l
      }
    }
  return [...sale, ...CALIU_COCHES]
}
function cabe(m: WorldMap, seats: Seat[], ya: Plaza[], x: number, z: number, dx: number, dz: number, nx: number, nz: number) {
  const y = m.terrain(x, z) + 0.5
  for (const t of [-LARGO, -1.2, 0, 1.2, LARGO]) {
    const X = x + dx * t,
      Z = z + dz * t
    if (m.blocked(X + nx * 0.5, Z + nz * 0.5, 0.75, y)) return false
    // por fuera del coche no puede salir otra calle
    if (m.calzada(X + nx * 1.6, Z + nz * 1.6, false) < 1.1) return false
  }
  if (m.slope(x, z) > 0.3 || m.classAt(x, z) === 4 || m.water(x, z) !== null) return false
  const lejos = (q: { x: number; z: number }, d: number) => Math.hypot(q.x - x, q.z - z) > d
  return (
    ya.every(q => lejos(q, PASO - 0.3)) &&
    FIJOS.every(q => lejos(q, PASO)) &&
    m.pasos.every(q => lejos(q, 5.5)) &&
    seats.every(q => lejos(q, 2.6)) &&
    // la puerta de un comercio no queda detrás de un coche
    m.places.every(q => lejos({ x: q.x + q.nx * 1.5, z: q.z + q.nz * 1.5 }, 3.4))
  )
}
/** Asfalto y rayas de cada plaza, sobre el borde de la acera. */
export function pintaPlazas(m: WorldMap, paint: Geo, g: () => Geo, t: Parameters<typeof utiles>[2], ps: Plaza[]) {
  const { franja, pinta } = utiles(m, g, t, paint)
  for (const { x, z, yaw } of [...ps.filter(q => !q.suelta), ...FIJOS]) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw),
      // la acera queda a la derecha del coche
      nx = -dz,
      nz = dx,
      a = PASO / 2 + 0.02,
      P = (u: number, v: number) => [x + dx * u + nx * v, z + dz * u + nz * v] as const
    franja(paint, ...P(-a, 0.35), ...P(a, 0.35), 1.5, 0.121, '#737375')
    pinta(...P(a, -0.95), ...P(a, 1.05), 0.1)
    pinta(...P(-a, -0.95), ...P(-a, 1.05), 0.1)
  }
}
