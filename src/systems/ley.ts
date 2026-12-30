/** Cuándo actúa la policía: reglas puras. Una falta suelta no trae estrellas; repetirla en poco rato, sí. */
export type Falta = 'robos' | 'choques' | 'atropellos'
export type Faltas = Partial<Record<Falta, number[]>>
/** Faltas seguidas que activan la búsqueda. */
export const TOPE: Record<Falta, number> = { robos: 4, choques: 10, atropellos: 3 }
/** Golpes a personas con los que acude un agente a pie. */
export const AGRESION = 2
/** Margen para que cuenten como seguidas, en segundos. */
export const MARGEN = 300
const reloj = (d: { day: number; hour: number }) => (d.day * 24 + d.hour) * 60
type Reo = { day: number; hour: number; faltas?: Faltas }
/** Faltas aún recientes. */
export const vigentes = (d: Reo, k: Falta) => (d.faltas?.[k] ?? []).filter(t => reloj(d) - t < MARGEN).length
/** Anota una falta y dice cuántas van y si ya toca perseguir. Los choques y los atropellos vuelven a contar desde cero; los robos siguen sumando. */
export function anota(d: Reo, k: Falta) {
  const f = (d.faltas ??= {}),
    L = [...(f[k] ?? []).filter(t => reloj(d) - t < MARGEN), reloj(d)],
    n = L.length,
    salta = n >= TOPE[k]
  f[k] = salta && k !== 'robos' ? [] : L
  return { n, salta }
}
export const perdona = (d: Reo) => {
  d.faltas = {}
}
