/** Azud (resclosa) del Borràs: relieve fino, remanso, salto de agua y corriente. Traza del muro, de OpenStreetMap; contornos, a ojo sobre la ortofoto del ICGC.
 * Es la zona de prueba de los efectos de agua, roca y vegetación (`src/world/azud.ts`). */
import type { WorldMap } from '../world/map'

/** Rectángulo con relieve propio: x0, z0, x1, z1. Los bordes coinciden con la malla de 4 m del terreno. */
export const ZONA = [184, 160, 320, 292] as const
/** Eje del muro, de norte a sur. */
export const MURO = [222, 162, 223, 170, 226, 189, 227, 206, 232, 229, 237, 248, 245, 268, 250, 273]
/** Cota del agua arriba y abajo. La caída se ha estimado; la real no está medida. */
export const ARRIBA = 130.3,
  ABAJO = 127.7
/** Tramo del muro por el que salta el agua, en metros desde su extremo norte. */
export const SALTO = [38, 88] as const
/** Tarima de madera desde la que se ve todo: centro y semiejes. */
export const TARIMA = { x: 257.5, z: 267.5, hx: 5.5, hz: 3, y: 130.62 }

const REMANSO = [
    176, 168, 190, 171, 205, 173, 214, 172, 221, 170, 234, 172, 238, 206, 243, 229, 248, 248, 254, 262, 247, 271, 238, 268, 228, 261, 221,
    250, 216, 238, 212, 227, 203, 219, 190, 213, 176, 207,
  ],
  CAUCE = [
    220, 189, 233, 188, 241, 191, 248, 196, 250, 204, 249, 212, 252, 220, 259, 226, 269, 229, 283, 231, 300, 232, 330, 236, 330, 254, 300,
    249, 284, 249, 272, 253, 264, 260, 256, 265, 240, 266, 229, 249, 221, 229, 218, 206,
  ],
  ROCA = [
    226, 163, 245, 165, 270, 169, 300, 179, 317, 190, 313, 206, 301, 216, 285, 215, 268, 213, 254, 209, 249, 201, 241, 193, 233, 191, 225,
    187,
  ]
/** Peñas que asoman en el cauce: centro, radio y altura sobre el agua. */
export const PENAS = [
  [241, 214, 3.2, 1.1],
  [245.5, 222, 2.6, 0.7],
  [239.5, 224, 2.1, 0.5],
  [246, 233, 2.4, 0.6],
  [251, 242, 2.8, 0.8],
  [262, 236, 2.2, 0.5],
  [268, 246, 2.6, 0.6],
  [243, 199, 1.9, 0.4],
  [281, 238, 2, 0.35],
]
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Metros hasta el contorno, positivos por dentro. */
export function dentro(P: number[], x: number, z: number) {
  let b = 1e9,
    c = false
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const ax = P[j],
      az = P[j + 1],
      dx = P[i] - ax,
      dz = P[i + 1] - az,
      t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    b = Math.min(b, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2)
    if (P[i + 1] > z !== az > z && x < ((ax - P[i]) * (z - P[i + 1])) / (az - P[i + 1]) + P[i]) c = !c
  }
  return Math.sqrt(b) * (c ? 1 : -1)
}
/** Respecto al muro: distancia al eje (negativa aguas arriba), metros recorridos desde el norte y dirección aguas abajo. */
export function muro(x: number, z: number) {
  let b = 1e9,
    o = { d: 0, s: 0, nx: 1, nz: 0 },
    S = 0
  for (let i = 0; i + 3 < MURO.length; i += 2) {
    const ax = MURO[i],
      az = MURO[i + 1],
      dx = MURO[i + 2] - ax,
      dz = MURO[i + 3] - az,
      l = Math.hypot(dx, dz)
    let t = ((x - ax) * dx + (z - az) * dz) / (l * l)
    // los extremos se prolongan: más allá del muro también hay un lado de arriba y otro de abajo
    if (i > 0) t = Math.max(0, t)
    if (i + 5 < MURO.length) t = Math.min(1, t)
    const px = x - ax - dx * t,
      pz = z - az - dz * t,
      d = Math.hypot(px, pz)
    if (d < b) {
      b = d
      const nx = dz / l,
        nz = -dx / l
      o = { d: px * nx + pz * nz < 0 ? -d : d, s: S + t * l, nx, nz }
    }
    S += l
  }
  return o
}
/** Punto del eje a `s` metros del extremo norte, con la dirección aguas abajo. */
export function enMuro(s: number) {
  for (let i = 0, S = 0; ; i += 2) {
    const dx = MURO[i + 2] - MURO[i],
      dz = MURO[i + 3] - MURO[i + 1],
      l = Math.hypot(dx, dz)
    if (s <= S + l || i + 5 >= MURO.length) {
      const t = (s - S) / l
      return { x: MURO[i] + dx * t, z: MURO[i + 1] + dz * t, nx: dz / l, nz: -dx / l }
    }
    S += l
  }
}
/** Coronación del muro: más baja donde salta el agua. */
export const corona = (s: number) => 130.52 - 0.3 * suave(SALTO[0] - 2.5, SALTO[0], s) * suave(SALTO[1] + 2.5, SALTO[1], s)

/** A más de seis metros del agua manda la ladera real. */
const lejos = (d: number) => 0.35 * Math.max(0, -d - 6) ** 2

const h2 = (i: number, j: number, s = 0) => {
  let n = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s, 982451653)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const ruido = (x: number, z: number, s = 0) => {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = suave(0, 1, x - i),
    b = suave(0, 1, z - j)
  return (h2(i, j, s) * (1 - a) + h2(i + 1, j, s) * a) * (1 - b) + (h2(i, j + 1, s) * (1 - a) + h2(i + 1, j + 1, s) * a) * b
}
/** Relieve de la losa: escalones de estrato, bloques a distinta altura y grietas abiertas entre ellos. */
export function losa(x: number, z: number, y: number) {
  const c = 0.86,
    s = 0.51,
    u = (x * c + z * s) / 4.2 + (ruido(x / 5, z / 5, 1) - 0.5) * 0.9,
    v = (-x * s + z * c) / 2.3 + (ruido(x / 5, z / 5, 2) - 0.5) * 0.9,
    i = Math.floor(u),
    j = Math.floor(v)
  let a = 9,
    b = 9,
    alto = 0
  for (let q = -1; q < 2; q++)
    for (let r = -1; r < 2; r++) {
      const d = Math.hypot(i + q + 0.15 + 0.7 * h2(i + q, j + r, 3) - u, j + r + 0.15 + 0.7 * h2(i + q, j + r, 4) - v)
      if (d < a) {
        b = a
        a = d
        alto = h2(i + q, j + r, 5)
      } else if (d < b) b = d
    }
  const k = (y + ruido(x / 9, z / 9, 6) * 1.2 + x * 0.02) / 0.62,
    f = k - Math.floor(k),
    grieta = 1 - suave(0.03, 0.2, b - a)
  return (Math.floor(k) + suave(0.5, 0.98, f) - k) * 0.62 + 0.31 + (alto - 0.5) * 0.34 - grieta * 0.62 + (ruido(x, z, 7) - 0.5) * 0.16
}

/** Malla fina de cotas, a medio metro, que se calcula punto a punto según hace falta. */
export class Relieve {
  static PASO = 0.5
  private W = (ZONA[2] - ZONA[0]) / Relieve.PASO + 1
  private H = new Float32Array(this.W * ((ZONA[3] - ZONA[1]) / Relieve.PASO + 1)).fill(NaN)
  constructor(readonly base: (x: number, z: number) => number) {}
  en(x: number, z: number) {
    return x >= ZONA[0] && z >= ZONA[1] && x < ZONA[2] && z < ZONA[3]
  }
  /** Roca desnuda, de 0 a 1. */
  roca(x: number, z: number) {
    let r = suave(-1, 2.5, dentro(ROCA, x, z))
    for (const [a, b, c] of PENAS) r = Math.max(r, suave(c * 1.5, c, Math.hypot(x - a, z - b)))
    return r
  }
  /** Cota del agua que correspondería a ese lado del muro, la haya o no. */
  nivel(x: number, z: number) {
    return muro(x, z).d < 0 ? ARRIBA : ABAJO
  }
  private punto(i: number, j: number) {
    const o = j * this.W + i
    let h = this.H[o]
    if (h !== h) h = this.H[o] = this.calcula(ZONA[0] + i * Relieve.PASO, ZONA[1] + j * Relieve.PASO)
    return h
  }
  y(x: number, z: number) {
    const u = (x - ZONA[0]) / Relieve.PASO,
      v = (z - ZONA[1]) / Relieve.PASO,
      i = Math.min(this.W - 2, Math.max(0, Math.floor(u))),
      j = Math.min((ZONA[3] - ZONA[1]) / Relieve.PASO - 1, Math.max(0, Math.floor(v))),
      a = u - i,
      b = v - j
    return (
      (this.punto(i, j) * (1 - a) + this.punto(i + 1, j) * a) * (1 - b) +
      (this.punto(i, j + 1) * (1 - a) + this.punto(i + 1, j + 1) * a) * b
    )
  }
  private calcula(x: number, z: number) {
    const B = this.base(x, z),
      borde = Math.min(x - ZONA[0], z - ZONA[1], ZONA[2] - x, ZONA[3] - z)
    if (borde <= 0) return B
    const m = muro(x, z),
      R = suave(-1, 2.5, dentro(ROCA, x, z))
    let y = B
    if (m.d < 0) {
      const u = dentro(REMANSO, x, z)
      if (u > 0) y = ARRIBA - Math.min(2.4, 0.08 + u * 0.42)
      else y = Math.max(Math.min(B, ARRIBA + 0.22 - u * 0.55 + lejos(u)), ARRIBA + 0.22 + Math.min(0.7, -u * 0.09))
    } else {
      const l = dentro(CAUCE, x, z)
      if (l > 0) y = ABAJO - Math.min(1.9, 0.12 + l * 0.42) + (ruido(x / 1.7, z / 1.7, 8) - 0.5) * 0.35
      else {
        // en la losa la orilla cae casi a plomo; en el resto, en talud
        y = Math.max(Math.min(B, ABAJO + 0.2 - l * (0.6 + 3.2 * R) + lejos(l)), ABAJO + 0.25 + Math.min(1.6, -l * 0.2))
      }
      for (const [a, b, r, h] of PENAS) {
        const d = Math.hypot(x - a, z - b) / r
        // la malla de cada peña es propia; aquí queda, un poco por debajo, lo que se pisa
        if (d < 1.3) y = Math.max(y, ABAJO + h - 0.15 - d ** 4 * (h + 0.9))
      }
    }
    if (R > 0) y += losa(x, z, y) * R * Math.min(1, Math.max(0, (y - (m.d < 0 ? ARRIBA : ABAJO) + 0.8) * 1.2))
    // el muro se apoya en un cimiento más bajo que él
    if (Math.abs(m.d) < 1.2) y = Math.min(y, 130.1)
    // explanada de acceso a la tarima, y senda que baja a ella
    const e = Math.max(Math.abs(x - 255) - 8, Math.abs(z - 274.5) - 4)
    if (e < 5) y += (TARIMA.y - 0.12 - y) * suave(5, 0, e) * suave(0.2, 1.2, m.d + (z > 270.5 ? 9 : 0))
    // bajo la tarima, el suelo no asoma
    const t = Math.max(Math.abs(x - TARIMA.x) - TARIMA.hx, Math.abs(z - TARIMA.z) - TARIMA.hz)
    y = Math.min(y, TARIMA.y - 0.14 + 0.6 * Math.max(0, t - 2) + lejos(-t))
    return B + (y - B) * suave(0, 5, borde) + 0.03 * suave(0, 1, borde)
  }
}

/** Rebaja el cauce aguas abajo, ensancha el remanso y prepara el relieve fino. */
export function azud(m: WorldMap) {
  const W = m.nx + 1,
    { line, lev } = m.raw.water,
    natural = lev.slice()
  for (let i = 478; i < lev.length; i++) {
    if (i < 492) lev[i] = Math.min(lev[i], ARRIBA + Math.max(0, 484 - i) * 0.075)
    else lev[i] = Math.min(lev[i], ABAJO)
  }
  // aguas abajo de la zona, el lecho baja lo mismo que el agua, y las orillas lo acompañan
  const rio = (i: number, j: number) => i >= 0 && j >= 0 && i <= m.nx && j <= m.nz && m.cls[j * W + i] === 4,
    antes = m.h.slice()
  for (let j = Math.ceil((200 - m.z0) / 4); j < (350 - m.z0) / 4; j++)
    for (let i = Math.ceil((ZONA[0] - m.x0) / 4); i < (510 - m.x0) / 4; i++) {
      const x = m.x0 + i * 4,
        z = m.z0 + j * 4
      let c = 1e9,
        q = 0
      for (let k = 480; k < 530; k++) {
        const d = (line[k * 2] - x) ** 2 + (line[k * 2 + 1] - z) ** 2
        if (d < c) {
          c = d
          q = k
        }
      }
      const baja = natural[q] - lev[q]
      if (q < 492 || baja <= 0 || c > 60 * 60) continue
      let d = 9
      for (let a = -4; a < 5; a++) for (let b = -4; b < 5; b++) if (rio(i + a, j + b)) d = Math.min(d, Math.hypot(a, b))
      m.h[j * W + i] = antes[j * W + i] - baja * Math.max(0, 1 - d / 4)
    }
  const base = m.h.slice(),
    i0 = (ZONA[0] - m.x0) / 4,
    j0 = (ZONA[1] - m.z0) / 4,
    i1 = (ZONA[2] - m.x0) / 4,
    j1 = (ZONA[3] - m.z0) / 4,
    fino = new Relieve((x, z) => {
      const u = Math.min((x - m.x0) / 4, m.nx - 1e-3),
        v = Math.min((z - m.z0) / 4, m.nz - 1e-3),
        i = u | 0,
        j = v | 0,
        a = u - i,
        b = v - j,
        o = j * W + i
      return a + b <= 1
        ? base[o] + (base[o + 1] - base[o]) * a + (base[o + W] - base[o]) * b
        : base[o + W + 1] + (base[o + W] - base[o + W + 1]) * (1 - a) + (base[o + 1] - base[o + W + 1]) * (1 - b)
    })
  for (let j = j0 + 1; j < j1; j++)
    for (let i = i0 + 1; i < i1; i++) {
      const x = m.x0 + i * 4,
        z = m.z0 + j * 4,
        o = j * W + i,
        y = fino.y(x, z)
      // el terreno de 4 m queda siempre por debajo del fino
      let b = y
      for (let a = -4; a <= 4; a += 2) for (let c = -4; c <= 4; c += 2) b = Math.min(b, fino.y(x + a, z + c))
      m.h[o] = b - 0.25
      if (y < fino.nivel(x, z) - 0.1) m.cls[o] = 4
      else if (fino.roca(x, z) > 0.5) m.cls[o] = 3
      else if (m.cls[o] === 4) m.cls[o] = 1
    }
  m.fino = fino
  // el agua de la zona son dos planos; el muro y las orillas los tapan donde no toca
  m.raw.water.cells = m.raw.water.cells.flatMap(([j, a, b]) =>
    j < j0 || j >= j1 || b <= i0 || a >= i1
      ? [[j, a, b]]
      : [
          [j, a, Math.min(b, i0)],
          [j, Math.max(a, i1), b],
        ].filter(q => q[2] > q[1]),
  )
  const eje = [MURO[0], ZONA[1], ...MURO, MURO[MURO.length - 2], ZONA[3]],
    vuelta = eje.reduce<number[]>((l, _, i) => (i % 2 ? l : [eje[i], eje[i + 1], ...l]), [])
  m.planos = [
    { r: [ZONA[0], ZONA[3], ZONA[0], ZONA[1], ...eje], h: ARRIBA },
    { r: [ZONA[2], ZONA[1], ZONA[2], ZONA[3], ...vuelta], h: ABAJO },
  ]
  // muro: se camina por encima y no se atraviesa
  const L = 121
  let S = 0
  const p: number[] = []
  for (let s = 0; s < L; s += 4) {
    const q = enMuro(s)
    p.push(q.x, corona(s), q.z)
    S = s
  }
  m.strip(p, 1.5)
  for (let s = 0; s < S; s += 4) {
    const a = enMuro(s),
      b = enMuro(s + 4)
    m.addSolid({
      r: [
        a.x - a.nx * 1.5,
        a.z - a.nz * 1.5,
        b.x - b.nx * 1.5,
        b.z - b.nz * 1.5,
        b.x + b.nx * 1.5,
        b.z + b.nz * 1.5,
        a.x + a.nx * 1.5,
        a.z + a.nz * 1.5,
      ],
      bottom: 120,
      top: Math.min(corona(s), corona(s + 4)),
    })
  }
  const T = TARIMA
  m.platform(T.x, T.z, T.hx, T.hz, T.y)
  // barandilla en los tres lados que dan al agua
  const muroFino = (x0: number, z0: number, x1: number, z1: number) =>
    m.addSolid({ r: [x0, z0, x1, z0, x1, z1, x0, z1], bottom: T.y - 1, top: T.y + 1.3 })
  muroFino(T.x - T.hx, T.z - T.hz - 0.08, T.x + T.hx, T.z - T.hz + 0.08)
  muroFino(T.x - T.hx - 0.08, T.z - T.hz, T.x - T.hx + 0.08, T.z + T.hz - 1.5)
  muroFino(T.x + T.hx - 0.08, T.z - T.hz, T.x + T.hx + 0.08, T.z + T.hz - 1.5)
}

/** Corriente en un punto: dirección y rapidez en m/s, y espuma de 0 a 1. */
export function corriente(f: Relieve, x: number, z: number): [number, number, number] {
  const m = muro(x, z),
    cae = suave(SALTO[0] - 3, SALTO[0] + 2, m.s) * suave(SALTO[1] + 3, SALTO[1] - 2, m.s)
  if (m.d < 0) {
    // el remanso avanza despacio y se acelera al llegar al vertedero
    const c = enMuro(Math.min(SALTO[1] - 4, Math.max(SALTO[0] + 4, m.s))),
      dx = c.x - x + c.nx * 3,
      dz = c.z - z + c.nz * 3,
      l = Math.hypot(dx, dz) || 1,
      v = 0.22 + 0.9 * cae * suave(9, 1, -m.d)
    return [(dx / l) * v, (dz / l) * v, 0.18 * cae * suave(2.5, 1.2, -m.d)]
  }
  const EJE = [238, 196, 243, 214, 249, 230, 258, 241, 274, 241, 296, 240.5, 330, 245]
  let b = 1e9,
    tx = 1,
    tz = 0
  for (let i = 0; i + 3 < EJE.length; i += 2) {
    const dx = EJE[i + 2] - EJE[i],
      dz = EJE[i + 3] - EJE[i + 1],
      t = Math.min(1, Math.max(0, ((x - EJE[i]) * dx + (z - EJE[i + 1]) * dz) / (dx * dx + dz * dz))),
      d = Math.hypot(x - EJE[i] - dx * t, z - EJE[i + 1] - dz * t),
      w = Math.exp(-d / 5)
    b = Math.min(b, d)
    tx += (dx / Math.hypot(dx, dz)) * w * 6
    tz += (dz / Math.hypot(dx, dz)) * w * 6
  }
  const l = Math.hypot(tx, tz) || 1,
    pie = cae * suave(11, 1.5, m.d)
  let vx = (tx / l) * 0.8 * (1 - pie) + m.nx * 1.7 * pie,
    vz = (tz / l) * 0.8 * (1 - pie) + m.nz * 1.7 * pie,
    e = cae * suave(7.5, 1.6, m.d)
  // las peñas desvían el agua y levantan espuma
  for (const [a, c, r] of PENAS) {
    const dx = x - a,
      dz = z - c,
      d = Math.hypot(dx, dz) || 1,
      k = suave(r * 2.1, r * 0.9, d),
      n = (vx * dx + vz * dz) / d
    if (n < 0) {
      vx -= (dx / d) * n * k
      vz -= (dz / d) * n * k
    }
    e = Math.max(e, 0.55 * suave(r + 1.3, r + 0.1, d) * (n < 0 ? 1 : 0.55))
  }
  const fondo = ABAJO - f.y(x, z)
  e = Math.max(e, 0.28 * suave(0.35, 0.05, fondo))
  const s = Math.max(0.15, suave(0, 0.6, fondo))
  return [vx * s, vz * s, Math.min(1, e)]
}
