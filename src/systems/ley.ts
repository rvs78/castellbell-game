/** Cuándo actúa la policía: reglas puras. Una falta suelta no trae estrellas; repetirla en poco rato, sí. */
export type Falta = 'robos' | 'choques'
export type Faltas = Record<Falta, number[]>
/** Faltas seguidas que activan la búsqueda. */
export const TOPE: Record<Falta, number> = { robos: 2, choques: 4 }
/** Margen para que cuenten como seguidas, en segundos. */
export const MARGEN = 300
const reloj = (d: { day: number; hour: number }) => (d.day * 24 + d.hour) * 60
type Reo = { day: number; hour: number; faltas?: Faltas }
/** Faltas aún recientes. */
export const vigentes = (d: Reo, k: Falta) => (d.faltas?.[k] ?? []).filter(t => reloj(d) - t < MARGEN).length
/** Anota una falta y dice cuántas van y si ya toca perseguir. Tras cuatro choques se vuelve a contar; los robos siguen sumando. */
export function anota(d: Reo, k: Falta) {
  const f = (d.faltas ??= { robos: [], choques: [] })
  f[k] = [...f[k].filter(t => reloj(d) - t < MARGEN), reloj(d)]
  const n = f[k].length,
    salta = n >= TOPE[k]
  if (salta && k === 'choques') f.choques = []
  return { n, salta }
}
export const perdona = (d: Reo) => {
  d.faltas = { robos: [], choques: [] }
}
