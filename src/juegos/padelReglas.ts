/** Reglas puras del pádel: vuelo, botes, paredes y marcador. Pista de 20 × 10 m con la red en x = 0. */
export type Lado = -1 | 1
export interface Bola {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  /** Quién la golpeó. */ de: Lado
  /** Botes desde el último golpe. */ botes: number
}
export const LARGO = 10,
  ANCHO = 5,
  RED = 0.9,
  G = 9.8,
  RADIO = 0.05,
  ALCANCE = 1.9
/** Avanza la bola. Devuelve quién gana el punto, o 0 si sigue. */
export function vuela(b: Bola, dt: number): Lado | 0 {
  const x0 = b.x,
    otro = -b.de as Lado
  b.vy -= G * dt
  b.x += b.vx * dt
  b.y += b.vy * dt
  b.z += b.vz * dt
  if (Math.sign(x0) !== Math.sign(b.x) && x0 !== 0) {
    if (b.y < RED) {
      b.x = x0
      b.vx *= -0.1
      return otro
    }
    if (b.botes) return b.de
  }
  if (b.y <= RADIO && b.vy < 0) {
    if (b.botes) return b.de
    if (Math.sign(b.x) === b.de) return otro
    b.botes = 1
    b.y = RADIO
    b.vy *= -0.74
    b.vx *= 0.8
    b.vz *= 0.85
  }
  if (Math.abs(b.x) > LARGO - RADIO) {
    if (!b.botes) return otro
    b.x = Math.sign(b.x) * (LARGO - RADIO)
    b.vx *= -0.62
  }
  if (Math.abs(b.z) > ANCHO - RADIO) {
    if (!b.botes) return otro
    b.z = Math.sign(b.z) * (ANCHO - RADIO)
    b.vz *= -0.65
  }
  return 0
}
/** Golpe hacia un punto del suelo: alarga el vuelo lo necesario para pasar la red. */
export function golpe(b: Bola, de: Lado, tx: number, tz: number, T: number) {
  b.y = Math.max(0.35, b.y)
  for (let i = 0; i < 12; i++, T *= 1.07) {
    b.vx = (tx - b.x) / T
    b.vz = (tz - b.z) / T
    b.vy = (RADIO - b.y + (G * T * T) / 2) / T
    const t = -b.x / b.vx
    if (b.y + b.vy * t - (G * t * t) / 2 > RED + 0.28) break
  }
  b.de = de
  b.botes = 0
}
/** Dónde conviene esperar la bola: primer punto tras el bote al que se llega a tiempo. */
export function cita(b: Bola, lado: Lado, x: number, z: number, vel: number): { x: number; z: number; t: number } | null {
  if (b.de === lado) return null
  const q = { ...b }
  let ultimo: { x: number; z: number; t: number } | null = null
  for (let t = 0; t < 4; t += 1 / 60) {
    if (vuela(q, 1 / 60)) break
    if (Math.sign(q.x) !== lado || !q.botes || q.y < 0.3 || q.y > 1.7) continue
    ultimo = { x: q.x, z: q.z, t }
    if (Math.hypot(q.x - x, q.z - z) - ALCANCE * 0.6 < vel * t) return ultimo
  }
  return ultimo
}
/** Marcador con punto de oro: gana quien llega antes a tres juegos. */
export class Marcador {
  p: [number, number] = [0, 0]
  juegos: [number, number] = [0, 0]
  saca: Lado = -1
  gana: Lado | 0 = 0
  punto(l: Lado) {
    const i = l < 0 ? 0 : 1
    if (this.gana) return false
    this.p[i]++
    if (this.p[i] < 4) return false
    this.juegos[i]++
    this.p = [0, 0]
    this.saca = -this.saca as Lado
    if (this.juegos[i] >= 3) this.gana = l
    return true
  }
  get texto() {
    const n = [0, 15, 30, 40]
    return `${n[this.p[0]]} – ${n[this.p[1]]}`
  }
}
