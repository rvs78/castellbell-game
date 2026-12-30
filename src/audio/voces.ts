/** Voces de los vecinos: grabaciones hechas de antemano (tools/voces.mjs). Aquí se decide quién suena con cuál. */
import { NOMBRE } from '../places/content'
import indice from './voces.json'

/** Duración de cada grabación, en décimas de segundo. */
const HAY = indice as Record<string, number>
/** Huella corta del texto (FNV-1a): si una frase cambia, deja de sonar hasta que se vuelve a grabar. */
export function huella(t: string) {
  let h = 0x811c9dc5
  for (const c of new TextEncoder().encode(t)) h = Math.imul(h ^ c, 0x01000193) >>> 0
  return h.toString(36)
}
/** Lo que se pronuncia: sin las acotaciones entre paréntesis. */
export const dicho = (t: string) => t.replace(/\s*\([^)]*\)/g, '').trim()
export const clave = (rol: string, texto: string) => `${rol}-${huella(dicho(texto))}`
export const duracion = (rol: string, texto: string) => (HAY[clave(rol, texto)] ?? 0) / 10
export const grabada = (k: string) => k in HAY

/** De pelo cano en el reparto: les va la voz grave. */
const MAYORES = /^Male_Adult_(03|05|11|13|14|16)$/,
  /** Mujeres de ropa más formal: la voz madura. */ MADURAS = /^Female_Adult_(02|06|07|09|14|15)$/,
  OFICIO: [RegExp, string][] = [
    [/^Business/, 'barra'],
    [/^Medical/, 'farmacia'],
    [/^Construction/, 'taller'],
    [/^(Police|Security)/, 'agente'],
  ]
export const CALLE = ['vecina1', 'vecina2', 'vecino1', 'vecino2']
/** Sexo de una persona del reparto; null en la gente dibujada, que no lo tiene. */
export const sexo = (id?: string): 'f' | 'm' | null => (!id ? null : /Female/.test(id) ? 'f' : 'm')
/** Nombre que concuerda con la figura. `r` entre 0 y 1. */
export function nombra(id: string | undefined, r: number) {
  const s = sexo(id),
    L = s ? NOMBRE[s] : [...NOMBRE.f, ...NOMBRE.m]
  return L[Math.floor(r * L.length) % L.length]
}
/** Voz de una persona: por su figura o, si es dibujada o no se ve, por su nombre. Los niños no tienen. */
export function rolDe(id: string | undefined, nombre: string): string | null {
  if (id) {
    if (/Child/.test(id)) return null
    const o = OFICIO.find(([q]) => q.test(id))
    if (o) return o[1]
    if (/Female/.test(id)) return MADURAS.test(id) ? 'vecina2' : 'vecina1'
    return MAYORES.test(id) ? 'vecino2' : 'vecino1'
  }
  return `${NOMBRE.f.includes(nombre) ? 'vecina' : 'vecino'}${1 + (parseInt(huella(nombre), 36) % 2)}`
}
/** El encargo del dueño del Jackpot se llama «barra», como el papel de camarero. */
export const rolEncargo = (id: string) => (id === 'barra' ? 'barra2' : id)
