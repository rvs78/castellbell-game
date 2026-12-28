/** Contrato de los módulos de juego: cada uno aporta sus acciones sin engordar actions.ts ni game.ts. */
import type { Game } from '../game'
import type { Place } from '../world/map'

/** Ofrece una acción: texto del botón, prioridad y qué hace. */
export type Poner = (texto: string, prioridad: number, hace: () => unknown) => void
export interface Modulo {
  /** Acciones a pie en la calle. */
  calle?(g: Game, pon: Poner): void
  /** Acciones junto a la puerta de un lugar; `p` es la prioridad según la distancia. */
  lugar?(g: Game, sitio: Place, p: number, pon: Poner): void
  /** Punto de un interior. Devuelve `undefined` si no es suyo. */
  sala?(g: Game, id: string): unknown
  /** Botón «Usar» con este objeto en la mano. Devuelve si es suyo. */
  usa?(g: Game, id: string): boolean
  /** Cada paso de simulación, salvo en pausa. */
  update?(g: Game, dt: number): void
}
