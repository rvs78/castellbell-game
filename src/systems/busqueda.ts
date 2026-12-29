/** Búsqueda policial: qué acude con cada estrella y cómo se olvidan de ti. Reglas puras. */
export type Cuerpo = 'police' | 'mossos' | 'ejercito'
export interface Unidad {
  modelo: string
  cuerpo: Cuerpo
  /** Agentes que bajan. */ gente: number
}
const local: Unidad = { modelo: 'golf', cuerpo: 'police', gente: 1 },
  coche: Unidad = { modelo: 'golf', cuerpo: 'mossos', gente: 1 },
  furgoneta: Unidad = { modelo: 'proace', cuerpo: 'mossos', gente: 3 },
  blindado: Unidad = { modelo: 'blindado', cuerpo: 'ejercito', gente: 1 },
  camion: Unidad = { modelo: 'camion', cuerpo: 'ejercito', gente: 3 }
/** Por número de estrellas, de lo que llega antes a lo que solo llega si el móvil puede con ello. */
export const FUERZAS: Unidad[][] = [
  [],
  [local],
  [local, local],
  [local, local, local],
  [coche, furgoneta, coche],
  [blindado, camion, coche],
]
export const fuerza = (estrellas: number, calidad: number) => FUERZAS[Math.min(5, estrellas)].slice(0, calidad ? 3 : 2)
export const drones = (estrellas: number, calidad: number) => (estrellas < 5 ? 0 : calidad ? 2 : 1)
export const cuerpo = (estrellas: number): Cuerpo => (estrellas > 4 ? 'ejercito' : estrellas > 3 ? 'mossos' : 'police')
/** Segundos en perder una estrella sin que te vean y a la vista. */
export const OCULTO = 25,
  VISTO = 150
/** Sin verte este tiempo, te dan por perdido. Al cometer el delito hay un plazo mayor: aún están de camino. */
export const MARGEN = 3,
  AVISO = 25

interface Buscado {
  wanted: number
  heat: number
}
/** Avanza la búsqueda y devuelve los segundos que llevas sin que te vean. */
export function olvida(d: Buscado, dt: number, visto: boolean, sin: number) {
  sin = visto ? 0 : sin + dt
  const libre = Math.min(dt, Math.max(0, sin - MARGEN))
  d.heat = Math.max(0, d.heat - libre / OCULTO - (dt - libre) / VISTO)
  d.wanted = Math.max(0, Math.ceil(d.heat - 1e-6)) + 0
  return sin
}
