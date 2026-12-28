/** Armas genéricas: datos y reglas puras de daño. Ningún negocio las vende; se encuentran por el mapa. */
import datos from '../places/datos/armas.json'

export interface Arma {
  nombre: string
  calibre: string
  alcance: number
  cadencia: number
  /** Por impacto, a bocajarro. */ dano: number
  /** Perdigones por disparo. */ impactos: number
  municion: number
  cargador: number
  largo: boolean
}
export const ARMAS = datos as Record<string, Arma>
export const deFuego = (id: string) => !!ARMAS[id] && id !== 'bate' && id !== 'tirachinas'
/** Lo que aguanta una persona antes de caer y antes de necesitar ambulancia. */
export const CAE = 30,
  GRAVE = 60
/** Daño a `d` metros: se pierde fuerza con la distancia y la escopeta, además, dispersa los perdigones. */
export function dano(a: Arma, d: number) {
  if (d > a.alcance) return 0
  const k = d / a.alcance
  return Math.round(a.dano * Math.max(1, a.impactos * (1 - k * 0.85)) * (1 - k * (a.largo ? 0.2 : 0.45)))
}
/** Munición al encontrar un arma, sin pasar del máximo que se puede llevar. */
export const recarga = (a: Arma, tiene = 0) => Math.min(a.cargador, tiene + a.municion)
