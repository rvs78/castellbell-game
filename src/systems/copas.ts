/** Reglas de la bebida: dos cervezas avisan y desde la tercera hay dos minutos de vista borrosa. */
export interface Copas {
  n: number
  /** Segundos desde la última. */ t: number
  /** Segundos de efecto que quedan. */ ebrio: number
}
export const DURA = 120,
  AVISA = 2,
  OLVIDA = 300
export const vacias = (): Copas => ({ n: 0, t: 0, ebrio: 0 })
/** Suma una bebida con alcohol. Cada una a partir de la tercera reinicia los dos minutos. */
export function bebe(c: Copas): 'nada' | 'aviso' | 'ebrio' {
  c.n++
  c.t = 0
  if (c.n > AVISA) {
    c.ebrio = DURA
    return 'ebrio'
  }
  return c.n === AVISA ? 'aviso' : 'nada'
}
/** Avanza el tiempo. Devuelve verdadero cuando se acaba el efecto. */
export function pasa(c: Copas, dt: number) {
  c.t += dt
  if (c.t > OLVIDA) c.n = 0
  if (c.ebrio <= 0) return false
  c.ebrio = Math.max(0, c.ebrio - dt)
  if (c.ebrio) return false
  c.n = 0
  return true
}
/** Fuerza del efecto: entra en tres segundos y se va en los últimos veinte. */
export const fuerza = (c: Copas) => (c.ebrio <= 0 ? 0 : Math.min(1, (DURA - c.ebrio) / 3 + 0.15, c.ebrio / 20))
