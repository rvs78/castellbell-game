/** Horarios comerciales: reglas puras. El día 1 es viernes, así que el 3 es domingo. */
import datos from '../places/datos/horarios.json'

type Franja = [number, number]
export interface Horario {
  diario: Franja | null
  domingo: Franja | null
}
const H = datos as unknown as Record<string, Horario>
type Local = { id: string; kind: string }
/** Horario de un lugar; sin horario está siempre abierto. */
export const horario = (p: Local): Horario | null => H[p.id] ?? H[p.kind] ?? null
export const domingo = (dia: number) => (dia - 1) % 7 === 2
const franja = (h: Horario, dia: number) => (domingo(dia) ? h.domingo : h.diario)
/** Horas que quedan hasta el cierre: 0 si está cerrado e infinito si no cierra nunca. */
export function queda(p: Local, dia: number, hora: number) {
  const h = horario(p)
  if (!h) return Infinity
  const f = franja(h, dia)
  return f && hora >= f[0] && hora < f[1] ? f[1] - hora : 0
}
export const abierto = (p: Local, dia: number, hora: number) => queda(p, dia, hora) > 0
/** Horas que faltan para que abra; 0 si ya está abierto. */
export function falta(p: Local, dia: number, hora: number) {
  const h = horario(p)
  if (!h || abierto(p, dia, hora)) return 0
  for (let k = 0; k < 8; k++) {
    const f = franja(h, dia + k)
    if (f && k * 24 + f[0] >= hora) return k * 24 + f[0] - hora
  }
  return 0
}
export const reloj = (h: number) => {
  const m = Math.round((h % 24) * 60)
  return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`
}
/** Texto para la puerta. */
export function rotulo(p: Local) {
  const h = horario(p)
  if (!h) return ''
  const t = (f: Franja | null) => (f ? `de ${reloj(f[0])} a ${f[1] === 24 ? '00:00' : reloj(f[1])}` : 'cerrado'),
    a = t(h.diario),
    b = t(h.domingo)
  return a === b ? `Todos los días, ${a}.` : `De lunes a sábado, ${a}. Domingo, ${b}.`
}
