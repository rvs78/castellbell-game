/** Petanca: física de las bolas, turnos y tanteo. Metros y segundos; se lanza desde el círculo (0, 0) hacia -z. Sin dibujo. */
export const ANCHO = 4,
  FONDO = -13.2,
  META = 7,
  BOLAS = 3
const G = 9.81,
  PASO = 1 / 240,
  SUELTA = 0.95
export interface Bola {
  /** 0, tú; 1, rival; -1, boliche. */ de: 0 | 1 | -1
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  r: number
  m: number
  /** Dentro del terreno. */ viva: boolean
}
export interface Tiro {
  /** Desvío a derecha (+) o izquierda, en radianes. */ dir: number
  /** Ángulo de salida. */ alto: number
  /** Velocidad de salida, m/s. */ v: number
}
export const ALTURAS = [
  { t: 'Rodada', a: 0.2 },
  { t: 'Media', a: 0.72 },
  { t: 'Alta', a: 1.08 },
]
/** Fuerza de 0 a 1 en velocidad. */
export const rapidez = (f: number) => 3.2 + f * 7.6
/** Relieve de la tierra: apenas unos milímetros, los justos para torcer una bola lenta. */
export const relieve = (x: number, z: number) => 0.006 * Math.sin(x * 1.9 + z * 0.7) + 0.005 * Math.sin(z * 1.6 - x * 0.8 + 2)
export const bola = (de: Bola['de']): Bola =>
  de < 0
    ? { de, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.021, m: 0.02, viva: true }
    : { de, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.04, m: 0.7, viva: true }
export function lanza(b: Bola, t: Tiro) {
  const h = Math.cos(t.alto) * t.v
  b.x = 0.12
  b.z = -0.1
  b.y = SUELTA
  b.vx = Math.sin(t.dir) * h
  b.vz = -Math.cos(t.dir) * h
  b.vy = Math.sin(t.alto) * t.v
  return b
}
export const quieta = (b: Bola) => !b.viva || (b.vx === 0 && b.vz === 0 && b.vy === 0)
export const lejos = (a: Bola, b: Bola) => Math.hypot(a.x - b.x, a.z - b.z)
export type Ruido = 'bote' | 'choque' | 'fuera'
function avanza(b: Bola, dt: number, oye?: (r: Ruido, f: number) => void) {
  const s = relieve(b.x, b.z) + b.r
  if (b.y > s + 1e-4 || b.vy > 0) {
    b.vy -= G * dt
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.z += b.vz * dt
    const q = relieve(b.x, b.z) + b.r
    if (b.y <= q) {
      const f = -b.vy,
        // la tierra frena más cuanto más de punta cae
        k = 1 - Math.min(0.62, 0.075 * f),
        d = 0.02 * Math.min(1, f / 5) * Math.sin(b.x * 91 + b.z * 57),
        vx = b.vx * k
      b.y = q
      b.vx = vx + b.vz * k * d
      b.vz = b.vz * k - vx * d
      b.vy = f > 0.7 ? f * 0.2 : 0
      oye?.('bote', Math.min(1, f / 5))
    }
  } else {
    const e = 0.02,
      v = Math.hypot(b.vx, b.vz),
      roce = (b.de < 0 ? 0.2 : 0.125) * G,
      ax = (-(relieve(b.x + e, b.z) - relieve(b.x - e, b.z)) / (2 * e)) * G,
      az = (-(relieve(b.x, b.z + e) - relieve(b.x, b.z - e)) / (2 * e)) * G
    if (v <= roce * dt) b.vx = b.vz = 0
    else {
      const k = 1 - (roce * dt) / v
      b.vx = b.vx * k + ax * dt
      b.vz = b.vz * k + az * dt
    }
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.y = relieve(b.x, b.z) + b.r
    b.vy = 0
  }
  if (Math.abs(b.x) > ANCHO / 2 || b.z < FONDO || b.z > 1.5) {
    b.viva = false
    b.vx = b.vy = b.vz = 0
    oye?.('fuera', 1)
  }
}
function choca(a: Bola, b: Bola) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    l = Math.hypot(dx, dy, dz),
    d = a.r + b.r - l
  if (d <= 0 || l < 1e-6) return 0
  const nx = dx / l,
    ny = dy / l,
    nz = dz / l,
    M = a.m + b.m
  a.x -= (nx * d * b.m) / M
  a.z -= (nz * d * b.m) / M
  b.x += (nx * d * a.m) / M
  b.z += (nz * d * a.m) / M
  const w = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + (a.vz - b.vz) * nz
  if (w <= 0) return 0
  const j = (1.72 * w) / (1 / a.m + 1 / b.m)
  a.vx -= (j / a.m) * nx
  a.vy -= (j / a.m) * ny
  a.vz -= (j / a.m) * nz
  b.vx += (j / b.m) * nx
  b.vy += (j / b.m) * ny
  b.vz += (j / b.m) * nz
  // el suelo no cede: lo que empuja hacia abajo se queda en nada
  for (const q of [a, b]) if (q.vy < 0 && q.y <= relieve(q.x, q.z) + q.r + 0.002) q.vy = 0
  return w
}
/** Recorrido de una bola sola: puntos, dónde bota y dónde se para. */
export function traza(t: Tiro, de: Bola['de'] = 0) {
  const b = lanza(bola(de), t),
    puntos: [number, number, number][] = [[b.x, b.y, b.z]]
  let bote: [number, number] | null = null
  for (let i = 0; i < 240 * 9 && !quieta(b); i++) {
    avanza(b, PASO, r => {
      if (r === 'bote') bote ??= [b.x, b.z]
    })
    if (!bote && i % 10 === 9) puntos.push([b.x, b.y, b.z])
  }
  return { puntos, bote: bote ?? ([b.x, b.z] as [number, number]), fin: [b.x, b.z] as [number, number], viva: b.viva }
}
/** Velocidad para que la bola se pare (o caiga, si `cae`) a esa distancia. */
export function calcula(dist: number, alto: number, cae = false, de: Bola['de'] = 0) {
  let a = 1.5,
    b = 12
  for (let i = 0; i < 13; i++) {
    const v = (a + b) / 2,
      t = traza({ dir: 0, alto, v }, de),
      l = -(cae ? t.bote : t.fin)[1]
    if (l < dist) a = v
    else b = v
  }
  return (a + b) / 2
}
/** Una mano: hasta que las seis bolas están en el suelo. */
export class Mano {
  boliche = bola(-1)
  bolas: Bola[] = []
  quedan: [number, number] = [BOLAS, BOLAS]
  private resto = 0
  constructor(
    /** Quien empieza. */ public sale: 0 | 1,
    x: number,
    z: number,
  ) {
    Object.assign(this.boliche, { x, z, y: relieve(x, z) + this.boliche.r })
  }
  get todas() {
    return [this.boliche, ...this.bolas]
  }
  get quieto() {
    return this.todas.every(quieta)
  }
  tira(de: 0 | 1, t: Tiro) {
    this.quedan[de]--
    const b = lanza(bola(de), t)
    this.bolas.push(b)
    return b
  }
  paso(dt: number, oye?: (r: Ruido, f: number) => void) {
    this.resto += dt
    for (; this.resto >= PASO; this.resto -= PASO) {
      const L = this.todas.filter(b => b.viva)
      for (const b of L) if (!quieta(b)) avanza(b, PASO, oye)
      for (let i = 0; i < L.length; i++)
        for (let j = i + 1; j < L.length; j++)
          if (L[i].viva && L[j].viva && !(quieta(L[i]) && quieta(L[j]))) {
            const f = choca(L[i], L[j])
            if (f > 0.05) oye?.('choque', Math.min(1, f / 4))
          }
    }
  }
  /** Distancias de sus bolas vivas, de menor a mayor. */
  distancias(de: 0 | 1) {
    return this.bolas
      .filter(b => b.viva && b.de === de)
      .map(b => lejos(b, this.boliche))
      .sort((a, b) => a - b)
  }
  /** Quién tiene la bola más cerca; null si no hay ninguna. */
  get gana(): 0 | 1 | null {
    const [a, b] = [this.distancias(0)[0], this.distancias(1)[0]]
    if (a === undefined) return b === undefined ? null : 1
    return b === undefined || a <= b ? 0 : 1
  }
  /** Tira quien está más lejos, mientras le queden bolas. null: mano acabada o nula por sacar el boliche. */
  get turno(): 0 | 1 | null {
    if (!this.boliche.viva || !(this.quedan[0] + this.quedan[1])) return null
    const g = this.gana,
      q: 0 | 1 = g === null ? (this.bolas.length ? ((1 - this.bolas[this.bolas.length - 1].de) as 0 | 1) : this.sale) : g ? 0 : 1
    return this.quedan[q] ? q : ((1 - q) as 0 | 1)
  }
  /** Un punto por cada bola mejor que la mejor del contrario. */
  get tanteo(): [number, number] {
    const r: [number, number] = [0, 0],
      g = this.gana
    if (g === null || !this.boliche.viva) return r
    const tope = this.distancias((1 - g) as 0 | 1)[0] ?? Infinity
    r[g] = this.distancias(g).filter(d => d < tope).length
    return r
  }
}
/** Pulso de cada rival: error de dirección (rad) y de fuerza. */
export const NIVELES = [
  { t: 'Domingo', sub: 'Tranquilo: se le va la mano', dir: 0.055, v: 0.085, tira: 0.1, premio: 8 },
  { t: 'Peña', sub: 'Juega cada tarde', dir: 0.028, v: 0.045, tira: 0.45, premio: 15 },
  { t: 'Campeonato', sub: 'Apunta fino y tira a la bola', dir: 0.01, v: 0.016, tira: 0.8, premio: 30 },
]
/** Cómo juega el rival: arrima o, si le ganan de cerca, tira a quitar la bola. */
export function piensa(m: Mano, nivel: number, r: () => number = Math.random): Tiro & { quita: boolean } {
  const N = NIVELES[nivel],
    B = m.boliche,
    mias = m.bolas.filter(b => b.viva && b.de === 0).sort((a, b) => lejos(a, B) - lejos(b, B)),
    quita = !!mias[0] && lejos(mias[0], B) < 0.45 && r() < N.tira,
    o = quita ? mias[0] : B,
    d = Math.hypot(o.x - 0.12, o.z + 0.1),
    alto = quita ? 0.5 : d > 7.5 ? ALTURAS[1].a : 0.55 + r() * 0.3,
    n = () => (r() + r() + r() - 1.5) * 1.15,
    recto = Math.atan2(o.x - 0.12, -o.z - 0.1)
  // tantea varias salidas en la cabeza y se queda con la que mejor acaba
  let v = quita ? calcula(d - 0.05, alto, true) : calcula(d - 0.12, alto),
    dir = recto,
    mejor = { v, dir, e: 9 }
  for (let i = 0; i < 12; i++) {
    const t = traza({ dir, alto, v }),
      [x, z] = quita ? t.bote : t.fin,
      e = Math.hypot(x - o.x, z - o.z)
    if (e < mejor.e) mejor = { v, dir, e }
    dir += Math.atan2(o.x - 0.12, -o.z - 0.1) - Math.atan2(x - 0.12, -z - 0.1)
    v *= 1 + (Math.hypot(o.x - 0.12, o.z + 0.1) - Math.hypot(x - 0.12, z + 0.1) - (quita ? 0.05 : 0.08)) * 0.05
  }
  return { dir: mejor.dir + n() * N.dir, alto, v: mejor.v * (1 + n() * N.v), quita }
}
