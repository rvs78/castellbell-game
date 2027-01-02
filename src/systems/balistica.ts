/** Física de lo que se lanza: tensión de la goma, vuelo, rebote y daño. Reglas puras, en metros y segundos. */
export interface Proyectil {
  /** Velocidad con la fuerza mínima y con la máxima. */ v: [number, number]
  /** Daño a la velocidad máxima; cae con el cuadrado de la velocidad. */ dano: number
  /** Parte de la velocidad que conserva al rebotar; 0 se queda donde cae. */ rebote: number
  radio: number
  color: string
  /** Segundos hasta la fuerza máxima. */ carga: number
  /** Explosivos: segundos de mecha y fuerza del estallido. */ mecha?: number
  f?: number
}
export const G = 9.8
export const TIROS: Record<string, Proyectil> = {
  tirachinas: { v: [9, 40], dano: 36, rebote: 0.42, radio: 0.035, color: '#cfdde6', carga: 1.1 },
  pedra: { v: [6, 21], dano: 26, rebote: 0.28, radio: 0.05, color: '#8d8a82', carga: 0.9 },
  llauna: { v: [5, 16], dano: 9, rebote: 0.45, radio: 0.045, color: '#c23b32', carga: 0.8 },
  pomes: { v: [5, 19], dano: 12, rebote: 0.25, radio: 0.05, color: '#7fae42', carga: 0.8 },
  tomaquet: { v: [5, 18], dano: 4, rebote: 0, radio: 0.05, color: '#c93a2c', carga: 0.8 },
  petard: { v: [5, 17], dano: 0, rebote: 0.3, radio: 0.05, color: '#c62f2b', carga: 0.8, mecha: 1.9, f: 0.34 },
  dinamita: { v: [5, 16], dano: 0, rebote: 0.2, radio: 0.06, color: '#b8372c', carga: 0.9, mecha: 3, f: 1.15 },
}
export const EXPLOSIVOS = Object.keys(TIROS).filter(k => TIROS[k].f)
export const LANZABLES = Object.keys(TIROS).filter(k => k !== 'tirachinas')
/** Fuerza de 0 a 1 según lo que se mantiene: la goma cede deprisa al principio y cuesta más al final. */
export const fuerza = (t: number, carga: number) => {
  const k = Math.min(1, Math.max(0, t / carga))
  return 1 - (1 - k) * (1 - k)
}
export const salida = (p: Proyectil, f: number) => p.v[0] + (p.v[1] - p.v[0]) * f
/** Daño según la velocidad con la que llega. */
export const impacto = (p: Proyectil, v: number) => Math.round(p.dano * Math.min(1, (v / p.v[1]) ** 2))
export interface Vuelo {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
}
/** Avanza un instante con gravedad y un poco de aire. */
export function vuela(p: Vuelo, dt: number) {
  const k = Math.exp(-0.06 * dt)
  p.vx *= k
  p.vz *= k
  p.x += p.vx * dt
  p.y += p.vy * dt - (G * dt * dt) / 2
  p.z += p.vz * dt
  p.vy = (p.vy - G * dt) * k
}
/** Refleja la velocidad en una superficie de normal unitaria y le resta fuerza. */
export function rebota(p: Vuelo, nx: number, ny: number, nz: number, e: number) {
  const n = p.vx * nx + p.vy * ny + p.vz * nz
  if (n >= 0) return
  // la componente que entra se devuelve amortiguada; la que roza pierde algo menos
  p.vx = (p.vx - n * nx) * 0.75 - n * nx * e
  p.vy = (p.vy - n * ny) * 0.75 - n * ny * e
  p.vz = (p.vz - n * nz) * 0.75 - n * nz * e
}
/** Elevación, en radianes, para alcanzar un punto a `d` metros y `h` de desnivel; nulo si no llega. */
export function elevacion(d: number, h: number, v: number) {
  const s = v ** 4 - G * (G * d * d + 2 * h * v * v)
  return s < 0 || d < 0.01 ? null : Math.atan((v * v - Math.sqrt(s)) / (G * d))
}
/** Bate: un toque empuja y la carga completa tumba. */
export const batazo = (f: number) => 0.55 + f * 0.95
/** Apertura del disparo, en radianes: menor cuanto más se apunta y mayor al moverse. */
export const dispersion = (largo: boolean, t: number, vel: number) =>
  (largo ? 0.02 : 0.03) * (1 - 0.85 * Math.min(1, t / 0.7)) * (1 + Math.min(3, vel)) + 0.001
/** Aumento de la vista al apuntar con cada cosa; lo que no está aquí se lanza con la mano. */
export const ZOOM: Record<string, number> = { rifle: 4, pistola: 1.6, revolver: 1.6, escopeta: 1.6 }
export const aumento = (id: string) => ZOOM[id] ?? 1.3
/** Ángulo de visión vertical, en grados, con `k` aumentos sobre `fov`. */
export const conZoom = (fov: number, k: number) => (Math.atan(Math.tan((fov * Math.PI) / 360) / k) * 360) / Math.PI
/** Un arrojadizo se tira algo por encima de donde se mira, como con el brazo. */
export const ARCO = 0.12
/** Distancias, en metros, con marca en la mira: la goma llega el doble que el brazo. */
export const marcas = (id: string) => (id === 'tirachinas' ? [10, 20, 30, 40] : [5, 10, 15, 20])
/** Ángulo respecto a la mira, en radianes y positivo hacia abajo, al pasar por cada marca; nulo si ya cae demasiado para verse en la mira. */
export function caidas(id: string, f: number): (number | null)[] {
  const v = salida(TIROS[id], f),
    // la mano va 12 cm por debajo de los ojos y apunta a 45 m
    e = Math.atan2(0.12, 45) + (id === 'tirachinas' ? 0 : ARCO),
    p: Vuelo = { x: 0, y: -0.12, z: 0, vx: 0, vy: Math.sin(e) * v, vz: Math.cos(e) * v }
  return marcas(id).map(d => {
    while (p.z < d && p.y > -d) vuela(p, 1 / 120)
    const a = -Math.atan2(p.y, d)
    return a < 0.4 ? a : null
  })
}
