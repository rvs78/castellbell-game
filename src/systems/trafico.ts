/** Reglas de circulación, puras: a quién se cede el paso y cómo se frena ante una línea. */
export interface Paso {
  /** Centro del paso de peatones. */ x: number
  z: number
  /** Dirección en que se cruza, unitaria. */ nx: number
  nz: number
  /** Media longitud, de la calzada a cada acera. */ l: number
}
export interface Coche {
  x: number
  z: number
  yaw: number
  v: number
  /** Ancho de la calle por la que llega. */ hw: number
}
/** Velocidad máxima para detenerse con suavidad a `d` metros. */
export const frenada = (d: number) => Math.sqrt(2 * 3.2 * Math.max(0, d))
/** ¿`yo` debe ceder a `o`, que llega al mismo cruce? Manda la calle más ancha y, entre iguales, quien viene por la derecha. */
export function cede(yo: Coche, o: Coche) {
  // de frente o detrás no se cortan
  if (Math.abs(Math.cos(o.yaw - yo.yaw)) > 0.75) return false
  if (Math.abs(o.hw - yo.hw) > 0.8) return o.hw > yo.hw
  return (o.x - yo.x) * -Math.cos(yo.yaw) + (o.z - yo.z) * Math.sin(yo.yaw) > 0
}
/** Posición respecto al paso: `a`, a lo largo de quien cruza; `b`, a lo ancho de las rayas. */
export const enPaso = (p: Paso, x: number, z: number) => ({
  a: (x - p.x) * p.nx + (z - p.z) * p.nz,
  b: (x - p.x) * -p.nz + (z - p.z) * p.nx,
})
/** Alguien está en el paso o esperando al borde. */
export function ocupa(p: Paso, x: number, z: number) {
  const q = enPaso(p, x, z)
  return Math.abs(q.b) < 1.8 && Math.abs(q.a) < p.l + 1.1
}

interface Rumbo {
  x: number
  z: number
  yaw: number
}
/** Cada uno tiene al otro delante: ninguno puede arrancar. En una cola solo lo tiene el de atrás. */
export const mutuo = (a: Rumbo, b: Rumbo) =>
  (b.x - a.x) * Math.sin(a.yaw) + (b.z - a.z) * Math.cos(a.yaw) > 0 && (a.x - b.x) * Math.sin(b.yaw) + (a.z - b.z) * Math.cos(b.yaw) > 0

/** Velocidad máxima a `d` metros de una esquina que gira `giro` radianes, para llegar a ella pudiendo tomarla. */
export const enCurva = (d: number, giro: number) => (giro < 0.35 ? 99 : Math.sqrt(Math.max(5, 15 - giro * 7) ** 2 + 2 * 7 * Math.max(0, d)))
