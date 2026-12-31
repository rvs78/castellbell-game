/** Canal Burés y rasante del Pont Vell: lo que cambia del mapa. Planta de la ortofoto del ICGC y cotas de su LiDAR (CC BY 4.0).
 * El LiDAR no mide la lámina de agua: su cota es aproximada, algo más de un metro bajo los muelles, como en las fotos. */
import type { Road, WorldMap } from '../world/map'

/** Cotas del agua y del lecho. */
export const AGUA = 145.55,
  FONDO = 143.7
type P2 = [number, number]
/** Tramo descubierto: avance `u` y orillas norte y sur, `v`, en un sistema propio. */
export interface Tramo {
  x: number
  z: number
  /** Dirección de avance. */ c: number
  s: number
  n: P2[]
  o: P2[]
}
const parejas = (a: number[]) => a.reduce<P2[]>((l, _, i) => (i % 2 ? l : [...l, [a[i], a[i + 1]]]), []).sort((p, q) => p[0] - q[0])
export const TRAMOS: Tramo[] = [
  // de la resclosa al paso de la plaça de Lluís Companys
  {
    x: 0,
    z: 0,
    c: 1,
    s: 0,
    n: parejas([
      71, -1090, 60, -1091.7, 18.3, -1104, 5, -1110, -25, -1130.8, -53.3, -1146.7, -76.7, -1160, -109, -1174, -150, -1190, -184.3, -1202.6,
      -220, -1214.3, -257, -1221.4, -280, -1223.6, -320, -1222.2, -341.8, -1220.9, -371, -1217.7, -400, -1215.3, -419.5, -1212.2,
    ]),
    o: parejas([
      71, -1079.8, 56.7, -1083.3, 26.7, -1093.3, 5, -1101.7, -33, -1125.8, -60, -1141.7, -80, -1153, -100, -1164, -123, -1171, -150, -1181,
      -170, -1187.9, -200, -1199.3, -220, -1205, -248.6, -1210.7, -280, -1215.4, -320, -1214.2, -341, -1212.3, -371.8, -1211, -419.5, -1206,
    ]),
  },
  // entre la fábrica y las viviendas, hasta donde queda cubierto
  { x: -455.3, z: -1196, c: 0.8664, s: -0.4995, n: [[0.3, 0.14], [26.4, 0.14]], o: [[0.3, 6.55], [26.4, 6.6]] }, // prettier-ignore
]
export const orilla = (L: P2[], u: number) => {
  let i = 1
  while (i < L.length - 1 && L[i][0] < u) i++
  const [a, b] = [L[i - 1], L[i]]
  return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0])
}
const inclina = (L: P2[], u: number) => 1 / Math.hypot(1, (orilla(L, u + 0.5) - orilla(L, u - 0.5)) / 1)
export const local = (t: Tramo, x: number, z: number): P2 => [(x - t.x) * t.c + (z - t.z) * t.s, (z - t.z) * t.c - (x - t.x) * t.s]
export const mundo = (t: Tramo, u: number, v: number): P2 => [t.x + u * t.c - v * t.s, t.z + u * t.s + v * t.c]
export const extremos = (t: Tramo): P2 => [t.n[0][0], t.n[t.n.length - 1][0]]

/** Escaleras pegadas al muro, por dentro. `u` es el rellano de arriba y bajan `largo` metros hacia `sentido`. */
export const ANCHO = 1.35
export const ESCALERAS = [
  { t: 0, norte: true, u: -393, sentido: 1 },
  { t: 0, norte: false, u: -236, sentido: 1 },
  { t: 0, norte: false, u: 34, sentido: -1 },
  // aquí la orilla es la pared de una casa: se sale de frente, a la calle
  { t: 1, norte: false, u: 26.4, sentido: -1, frontal: true },
] satisfies { t: number; norte: boolean; u: number; sentido: 1 | -1; frontal?: boolean }[]
export const RELLANO = 1.3,
  BAJADA = 5.6,
  PIE = AGUA - 1.05

/** Si en ese testero desemboca una escalera. */
export const sale = (t: Tramo, u: number) => ESCALERAS.some(e => 'frontal' in e && TRAMOS[e.t] === t && Math.abs(e.u - u) < 0.1)

export class Canal {
  /** Cota del rellano de cada escalera. */ rellanos: number[] = []
  /** Celdas de 4 m que el canal corta: el terreno las dibuja recortadas. */ celdas = new Set<number>()
  /** Metros hasta la orilla más cercana, negativos dentro. */
  borde(x: number, z: number) {
    if (x > 90 || x < -475 || z > -1060 || z < -1245) return 99
    let d = 99
    for (const t of TRAMOS) {
      const [u, v] = local(t, x, z),
        [a, b] = extremos(t)
      if (u < a - 12 || u > b + 12) continue
      const w = Math.min(b, Math.max(a, u))
      d = Math.min(d, Math.max((orilla(t.n, w) - v) * inclina(t.n, w), (v - orilla(t.o, w)) * inclina(t.o, w), a - u, u - b))
    }
    return d
  }
  dentro(x: number, z: number) {
    return this.borde(x, z) < 0
  }
  /** Escalera en ese punto: índice y cota del peldaño. */
  escalon(x: number, z: number): [number, number] | null {
    for (let i = 0; i < ESCALERAS.length; i++) {
      const e = ESCALERAS[i],
        t = TRAMOS[e.t],
        [u, v] = local(t, x, z),
        w = (u - e.u) * e.sentido
      if (w < 0 || w > RELLANO + BAJADA) continue
      const L = e.norte ? t.n : t.o,
        d = (e.norte ? v - orilla(L, u) : orilla(L, u) - v) * inclina(L, u)
      if (d >= 0 && d < ANCHO) return [i, this.rellanos[i] + ((PIE - this.rellanos[i]) * Math.max(0, w - RELLANO)) / BAJADA]
    }
    return null
  }
  /** Suelo dentro del canal: escalera o lecho. */
  suelo(x: number, z: number) {
    if (!this.dentro(x, z)) return null
    return this.escalon(x, z)?.[1] ?? FONDO
  }
}

/** Tramo de muelle entre dos puntos de la orilla, con su coronación y lo que lleva encima. */
export interface Muelle {
  a: P2
  b: P2
  /** Hacia tierra. */ n: P2
  /** Cota de la coronación. */ y: number
  /** Suelo por fuera. */ suelo: number
  /** Metros de barrera sobre la coronación; −1 en la salida de una escalera. */ barrera: number
  norte: boolean
  t: number
  u: number
}
/** Barrera de cada orilla según el lugar: antepecho o reja en la plaza y bordillo con pasamanos en las huertas. */
const barrera = (t: number, norte: boolean, u: number) => (t ? 0 : u > -341 ? 0.85 : norte && u < -400 ? 1.05 : 1)
export function muelles(m: WorldMap): Muelle[] {
  const S: Muelle[] = [],
    puentes = m.roads.filter(r => r.b && r.p.some((_, i) => i % 3 === 0 && m.canal!.borde(r.p[i], r.p[i + 2]) < 8)),
    // cota del tablero que pasa por encima de ese punto
    bajo = (x: number, z: number) => {
      for (const r of puentes)
        for (let i = 0; i + 5 < r.p.length; i += 3) {
          const dx = r.p[i + 3] - r.p[i],
            dz = r.p[i + 5] - r.p[i + 2],
            k = Math.min(1, Math.max(0, ((x - r.p[i]) * dx + (z - r.p[i + 2]) * dz) / (dx * dx + dz * dz || 1)))
          if (Math.hypot(r.p[i] + dx * k - x, r.p[i + 2] + dz * k - z) < r.w / 2 + 0.75) return r.p[i + 1]
        }
      return null
    }
  TRAMOS.forEach((t, k) => {
    const [a, b] = extremos(t)
    for (const norte of [true, false]) {
      const L = norte ? t.n : t.o,
        cortes = new Set([a, b])
      for (let u = Math.ceil(a / 3) * 3; u < b; u += 3) if (u - a > 0.8 && b - u > 0.8) cortes.add(u)
      // el hueco de cada escalera empieza y acaba justo en su rellano
      for (const e of ESCALERAS)
        if (e.t === k && e.norte === norte) {
          const f = e.u + RELLANO * e.sentido
          for (const u of cortes) if (u !== a && u !== b && Math.min(Math.abs(u - e.u), Math.abs(u - f)) < 0.8) cortes.delete(u)
          cortes.add(e.u).add(f)
        }
      const U = [...cortes].sort((p, q) => p - q)
      for (let i = 0; i + 1 < U.length; i++) {
        const p = mundo(t, U[i], orilla(L, U[i])),
          q = mundo(t, U[i + 1], orilla(L, U[i + 1])),
          l = Math.hypot(q[0] - p[0], q[1] - p[1]),
          e = norte ? 1 : -1,
          n: P2 = [((q[1] - p[1]) / l) * e, (-(q[0] - p[0]) / l) * e],
          mx = (p[0] + q[0]) / 2,
          mz = (p[1] + q[1]) / 2,
          u = (U[i] + U[i + 1]) / 2,
          suelo = m.terrain(mx + n[0] * 0.9, mz + n[1] * 0.9),
          hueco = ESCALERAS.some(
            s => !('frontal' in s) && s.t === k && s.norte === norte && Math.abs(u - s.u - (RELLANO / 2) * s.sentido) < 0.1,
          )
        const tablero = bajo(mx, mz)
        const y = Math.max(
          AGUA + 0.75,
          Math.max(suelo, m.terrain(p[0] + n[0] * 0.9, p[1] + n[1] * 0.9), m.terrain(q[0] + n[0] * 0.9, q[1] + n[1] * 0.9)) + 0.06,
        )
        S.push({
          a: p,
          b: q,
          n,
          y,
          suelo,
          barrera: hueco ? -1 : tablero !== null ? Math.min(0.8, Math.max(0.05, tablero + 0.35 - y)) : barrera(k, norte, u),
          norte,
          t: k,
          u,
        })
      }
    }
  })
  return S
}

/** Pont Vell, desde la plaza hacia la otra orilla: metros de avance y cota del tablero según el LiDAR. */
const RASANTE: P2[] = [
  [0, 146.85], [5, 147.65], [11, 148.7], [17, 149.7], [29, 151.15], [36, 151.95], [48, 153.5], [60, 155], [66, 155.75],
  [71.5, 156.1], [78, 155.7], [84, 155.3], [97, 155.12], [122, 155.1],
] // prettier-ignore
export const rasante = (s: number) => orilla(RASANTE, Math.min(122, Math.max(0, s)))
/** Medio ancho total, con pretiles. */ export const MEDIO = 2.42
/** Arcos de medio punto: centro, radio y grueso de rosca bajo el tablero. */
export const ARCOS = [
  { c: 21.5, r: 4.4, clave: 1.9, dovela: 0.45 },
  { c: 41.8, r: 9, clave: 1.65, dovela: 0.58 },
  { c: 71.9, r: 14.2, clave: 1.7, dovela: 0.68 },
  { c: 104.9, r: 12, clave: 1.7, dovela: 0.66 },
].map(a => ({ ...a, y: rasante(a.c) - a.clave - a.r }))
/** Tajamares, aguas arriba, y estribos bajos, aguas abajo: centro y ancho de la pila, vuelo y cota donde empieza el remate. */
export const PILAS = [
  { c: 29.35, w: 6.9, vuelo: 2.2, y: 144.3 },
  { c: 54.25, w: 6.9, vuelo: 5.4, y: 144.9 },
  { c: 89.5, w: 6.8, vuelo: 4.7, y: 144.9 },
]
export const esPontVell = (r: Road) => r.n === 'el Pont Vell'
/** Origen y dirección del puente. El lado positivo de `w` mira aguas arriba. */
export function ejePuente(p: ArrayLike<number>) {
  const n = p.length - 3,
    l = Math.hypot(p[n] - p[0], p[n + 2] - p[2]),
    dx = (p[n] - p[0]) / l,
    dz = (p[n + 2] - p[2]) / l
  return { x: p[0], z: p[2], dx, dz, l, en: (s: number, w: number): P2 => [p[0] + dx * s - dz * w, p[2] + dz * s + dx * w] }
}
/** Sube el tablero a su rasante real, antes de que se creen los pasos y las barandas. */
export function alzaPuente(roads: Road[]) {
  const v = roads.find(r => esPontVell(r) && r.b)
  if (!v) return
  const p = v.p,
    fin = p.length - 3,
    X = p[fin],
    Z = p[fin + 2]
  v.w = 4
  v.propio = true
  for (let i = 0; i < p.length; i += 3) p[i + 1] = rasante(Math.hypot(p[i] - p[0], p[i + 2] - p[2]))
  // el camino que sigue en la otra orilla sale a la misma altura
  for (const r of roads) {
    const q = r.p,
      n = q.length - 3
    if (r === v || r.b || Math.hypot(q[0] - X, q[2] - Z) > 1) continue
    for (let i = 0; i <= n; i += 3) q[i + 1] = p[fin + 1] + ((q[n + 1] - p[fin + 1]) * i) / n
  }
  // la pasarela del canal tiene su propia celosía
  for (const r of roads) if (r.b && r.w < 3 && Math.hypot(r.p[0] + 357.3, r.p[2] + 1222.6) < 2) r.propio = true
}

export function bures(m: WorldMap) {
  const v = m.roads.find(r => esPontVell(r) && r.b),
    W = m.nx + 1
  if (!v) return
  const E = ejePuente(v.p)
  // estribo de la otra orilla: el relieve de 4 m tapaba el último arco y dejaba el camino hundido
  const sigue = m.roads.find(r => !r.b && Math.hypot(r.p[0] - v.p[v.p.length - 3], r.p[2] - v.p[v.p.length - 1]) < 1)
  for (let j = Math.floor((-1372 - m.z0) / 4); j < (-1290 - m.z0) / 4; j++)
    for (let i = Math.floor((-510 - m.x0) / 4); i < (-420 - m.x0) / 4; i++) {
      const x = m.x0 + i * 4,
        z = m.z0 + j * 4,
        o = j * W + i,
        s = (x - E.x) * E.dx + (z - E.z) * E.dz,
        w = Math.abs(-(x - E.x) * E.dz + (z - E.z) * E.dx)
      if (s > 94 && s < 119 && w < 20) {
        const y = s < 104 ? 140.6 : s < 112 ? 141.4 : 143,
          k = Math.min(1, Math.max(0, (20 - w) / 8))
        if (m.h[o] > y) m.h[o] += (y - m.h[o]) * k
      } else if (s >= 119 && sigue) {
        let d = 99,
          y = 0
        for (let q = 0; q + 5 < sigue.p.length; q += 3) {
          const dx = sigue.p[q + 3] - sigue.p[q],
            dz = sigue.p[q + 5] - sigue.p[q + 2],
            k = Math.min(1, Math.max(0, ((x - sigue.p[q]) * dx + (z - sigue.p[q + 2]) * dz) / (dx * dx + dz * dz || 1))),
            e = Math.hypot(sigue.p[q] + dx * k - x, sigue.p[q + 2] + dz * k - z)
          if (e < d) {
            d = e
            y = sigue.p[q + 1] + (sigue.p[q + 4] - sigue.p[q + 1]) * k
          }
        }
        m.h[o] = Math.max(m.h[o], y - 0.08 - Math.max(0, d - 5.7) * 0.9)
      }
    }
  // pilas, tajamares y estribos no se atraviesan
  const caja = (s0: number, s1: number, w0: number, w1: number, top: number) => {
    m.addSolid({ r: [E.en(s0, w0), E.en(s1, w0), E.en(s1, w1), E.en(s0, w1)].flat(), bottom: 128, top })
  }
  for (const p of PILAS) {
    caja(p.c - p.w / 2, p.c + p.w / 2, -MEDIO, MEDIO, rasante(p.c) - 1.6)
    m.addSolid({ r: [E.en(p.c - p.w / 2, MEDIO), E.en(p.c, MEDIO + p.vuelo), E.en(p.c + p.w / 2, MEDIO)].flat(), bottom: 128, top: p.y })
  }
  for (let s = 4; s < 17; s += 3) caja(s, Math.min(17.1, s + 3), -MEDIO, MEDIO, rasante(s) - 1)
  caja(116.9, 121, -MEDIO, MEDIO, 153.6)

  // canal
  const c = (m.canal = new Canal())
  for (let j = Math.floor((-1245 - m.z0) / 4); j < (-1060 - m.z0) / 4; j++)
    for (let i = Math.floor((-475 - m.x0) / 4); i < (92 - m.x0) / 4; i++) {
      const x = m.x0 + i * 4,
        z = m.z0 + j * 4
      let corta = false
      for (let a = 0; a <= 4 && !corta; a += 0.5) for (let b = 0; b <= 4 && !corta; b += 0.5) corta = c.dentro(x + a, z + b)
      if (corta) c.celdas.add(j * m.nx + i)
      if (c.dentro(x, z)) m.cls[j * W + i] = 4
    }
  // caminos de las dos orillas: caben entre el muro y las huertas, sin pisar el agua
  for (const r of m.roads) {
    if (r.b || r.k === 'rail') continue
    const p = r.p
    let cerca = false
    for (let i = 0; i < p.length && !cerca; i += 3) cerca = c.borde(p[i], p[i + 2]) < r.w / 2 + 0.7
    if (!cerca) continue
    const pista = r.k === 'track' && p.length > 200
    if (pista) {
      r.k = 'path'
      r.w = 1.7
    }
    for (let i = 0; i < p.length; i += 3)
      for (let k = 0; k < 40; k++) {
        const d = c.borde(p[i], p[i + 2]),
          falta = r.w / 2 + 0.75 - d
        if (falta <= 0.01) break
        const e = 0.4,
          gx = c.borde(p[i] + e, p[i + 2]) - c.borde(p[i] - e, p[i + 2]),
          gz = c.borde(p[i], p[i + 2] + e) - c.borde(p[i], p[i + 2] - e),
          l = Math.hypot(gx, gz) || 1
        p[i] += (gx / l) * Math.min(falta, 0.5)
        p[i + 2] += (gz / l) * Math.min(falta, 0.5)
        p[i + 1] = m.terrain(p[i], p[i + 2]) + 0.05
      }
  }
  if (m.orto) m.orto.trees = m.orto.trees.filter((_, i, T) => c.borde(T[i - (i % 3)], T[i - (i % 3) + 1]) > 1.2)
  ESCALERAS.forEach((e, i) => {
    const t = TRAMOS[e.t],
      u = e.u + (RELLANO / 2) * e.sentido,
      L = e.norte ? t.n : t.o,
      [x, z] = 'frontal' in e ? mundo(t, e.u + 1.2, orilla(L, e.u) - ANCHO / 2) : mundo(t, u, orilla(L, u) + (e.norte ? -1.2 : 1.2))
    c.rellanos[i] = m.terrain(x, z) + 0.05
    // el costado de los peldaños altos: se sube por abajo, no de lado
    for (let k = 0; k < 6; k++) {
      const w0 = k ? RELLANO + (k - 1) * 1.05 : 0,
        w1 = k ? RELLANO + k * 1.05 : RELLANO,
        y = c.rellanos[i] + ((PIE - c.rellanos[i]) * Math.max(0, w1 - RELLANO)) / BAJADA,
        q = (w: number, d: number) => {
          const U = e.u + w * e.sentido
          return mundo(t, U, orilla(L, U) + (e.norte ? d : -d))
        }
      m.addSolid({ r: [q(w0, ANCHO), q(w1, ANCHO), q(w1, ANCHO + 0.14), q(w0, ANCHO + 0.14)].flat(), bottom: 140, top: y + 0.05 })
    }
  })
  for (const q of muelles(m)) {
    if (q.barrera < 0) continue
    const g = 0.36
    m.addSolid({
      r: [q.a[0], q.a[1], q.b[0], q.b[1], q.b[0] + q.n[0] * g, q.b[1] + q.n[1] * g, q.a[0] + q.n[0] * g, q.a[1] + q.n[1] * g],
      bottom: 140,
      top: q.y + q.barrera,
    })
  }
  for (const t of TRAMOS)
    extremos(t).forEach((u, k) => {
      const f = k ? 0.4 : -0.4,
        a = mundo(t, u, orilla(t.n, u)),
        fin = orilla(t.o, u) - (sale(t, u) ? ANCHO : 0),
        b = mundo(t, u, fin),
        d = mundo(t, u + f, fin),
        e = mundo(t, u + f, orilla(t.n, u))
      const y = Math.max(...[a, b, d, e].map(p => m.terrain(p[0] + f * t.c * 2, p[1] + f * t.s * 2)))
      m.addSolid({ r: [a, b, d, e].flat(), bottom: 140, top: y + 1.05 })
    })
}
