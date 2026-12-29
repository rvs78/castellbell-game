/** Lo que comparten las calles modeladas a mano. Cada calle es una función que recibe la `Obra` y añade lo suyo. */
import type * as THREE from 'three'
import type { WorldMap } from '../../world/map'
import type { Geo } from '../../world/geo'
import type { calle } from '../ajustes'
import type { Seat } from '../exterior'
import type { Fachada, Rotulos } from '../fachada'

/** Paredes de la calle que se sustituyen por una fachada modelada: color del muro y textura (0 estuco, .9 mampostería). */
/** Con `todo`, el muro se sustituye en los cuatro costados. En `s`, .75 es ladrillo. Con `medida`, conserva el alero y la cubierta del LiDAR. */
export const MUROS: Record<number, { c: string; s: number; n: [number, number]; todo?: boolean; medida?: boolean }> = {}

export interface Obra {
  map: WorldMap
  /** Asientos que se pueden usar. */
  seats: Seat[]
  /** Contenedores donde se recicla. */
  bins: { x: number; z: number; nx: number; nz: number }[]
  /** Para objetos sueltos; lo demás va a `g`. */
  group: THREE.Group
  /** Geometría de la zona abierta. Cambia con cada `zona()`: no la guardes si abres otra. */
  readonly g: Geo
  /** Abre otra zona. Cada una se descarta sola cuando queda fuera de la vista: que no abarque más de una manzana. */
  zona(): void
  /** Lámina de rótulos del Borràs, casi llena. Una calle nueva debe crear la suya con `rotulos`. */
  t: Rotulos
  rotulos(alto?: number): Rotulos
  /** Pintura del suelo. */
  paint: Geo
  /** Ejes del Carrer de Joaquim Borràs: `C.at(u, v)` da x, z. */
  C: ReturnType<typeof calle>
  P: ReturnType<typeof calle>['p']
  /** Fachada sobre el edificio `i`, mirando hacia `dir`; sustituye su muro liso. */
  cara(i: number, dir: [number, number], muro: string, s?: number, y?: number): Fachada
  /** Como `cara`, pero con la altura medida. `alto` fija el alero sobre la acera y `agua`, la pendiente de un tejado paralelo a la calle. */
  medida(i: number, dir: [number, number], muro: string, s?: number, alto?: number, agua?: number): Fachada
}

export type Calle = (o: Obra) => void
