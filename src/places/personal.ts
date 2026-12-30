/** Quién atiende en cada local: nombre, aspecto, voz y turno. Son personajes inventados. */
import type { Look } from '../player/avatar'
import DATOS from './datos/personal.json'

export interface Fijo {
  id: string
  nombre: string
  sexo: 'f' | 'm'
  /** Menor de edad: no se le puede golpear ni atropellar. */ menor?: boolean
  saluda: string
  sirve: string
  look: Look
}
type Franja<T> = [number, number, T]
const en = (h: number, a: number, b: number) => (a <= b ? h >= a && h < b : h >= a || h < b)
export const PERSONAL = Object.fromEntries(
  Object.entries(DATOS.personas).map(([id, p]) => [id, { ...p, id, look: { ...p.look, name: p.nombre } }]),
) as unknown as Record<string, Fijo>
const DENTRO = DATOS.dentro as unknown as Record<string, Franja<string[]>[]>,
  FUERA = DATOS.terraza as unknown as Record<string, Franja<string>[]>
/** Detrás del mostrador a esa hora. */
export const turno = (local: string, h: number): Fijo[] => (DENTRO[local]?.find(f => en(h, f[0], f[1]))?.[2] ?? []).map(k => PERSONAL[k])
/** Quien sirve la terraza, por franjas. */
export const terraza = (local: string) => (FUERA[local] ?? []).map(([from, to, k]) => ({ from, to, fijo: PERSONAL[k] }))
