/** Hambre y energía: reglas puras. Las dos van de 0 (mal) a 100 (bien). */
import comida from '../places/datos/comida.json'

export interface Vital {
  hambre: number
  energia: number
}
/** Lo que aporta cada alimento: [saciedad, energía]. */
export const COMIDA = comida as unknown as Record<string, [number, number]>
const tope = (n: number) => Math.min(100, Math.max(0, n))
/** Desgaste por segundo de juego. Con el estómago vacío la energía cae mucho más deprisa. */
export function desgasta(d: Vital, dt: number, corre = false) {
  d.hambre = tope(d.hambre - dt / 15)
  d.energia = tope(d.energia - dt * (0.03 + (corre ? 0.05 : 0) + (d.hambre <= 0 ? 0.25 : 0)))
}
/** Una hora de descanso: abre el apetito y repone algo de energía. */
export function descansa(d: Vital, horas: number) {
  d.hambre = tope(d.hambre - 3 * horas)
  if (d.hambre > 0) d.energia = tope(d.energia + 4 * horas)
}
/** `cargado`: quien ya ha bebido demasiado pierde más energía con cada copa. */
export function consume(d: Vital, id: string, cargado = false) {
  const c = COMIDA[id]
  if (!c) return false
  d.hambre = tope(d.hambre + c[0])
  d.energia = tope(d.energia + c[1] - (cargado && c[1] < 0 ? 8 : 0))
  return true
}
/** Marcha a pie: normal hasta el 30 % y hasta un 45 % más lenta con el depósito vacío. */
export const ritmo = (d: Vital) => 0.55 + 0.45 * Math.min(1, Math.min(d.hambre, d.energia) / 30)
/** 0 bien, 1 aviso, 2 urgente. */
export const nivel = (n: number) => (n <= 10 ? 2 : n <= 30 ? 1 : 0)
/** Lo que se lleva en el bolsillo quien muere y vuelve a empezar, en euros. */
export const SALDO_MINIMO = 20
/** Gravedad a pie del juego: la del salto. */
export const PESO = 19
/** Consecuencias de llegar al suelo a `v` m/s: hasta 4 m no pasa nada; desde unos 18 m se pierde toda la energía. */
export function caida(v: number) {
  const metros = (v * v) / (2 * PESO)
  return metros < 4 ? null : { metros, energia: Math.min(100, (metros - 3) * 6.7), suelo: 2.4 + Math.min(4, metros * 0.25) }
}
/** Energía que quita una explosión de fuerza `f` a `d` metros. */
export const sopla = (d: number, f: number) => 90 * Math.min(1.15, f) * Math.max(0, 1 - d / (9 * f)) ** 1.3
