import { afterEach, describe, expect, it } from 'vitest'
import { guion } from '../src/audio/guion'
import { clave, grabada } from '../src/audio/voces'
import { cantado } from '../src/juegos/bingoReglas'
import { CHARLA } from '../src/places/banistas'
import { DOOR, FAVORES, OFFICE } from '../src/places/content'
import encargos from '../src/places/datos/encargos.json'
import T from '../src/places/datos/traducciones.json'
import { busca, eligeIdioma, idioma, traduce } from '../src/places/traduccion'

const NUMEROS = new Set(Array.from({ length: 90 }, (_, i) => cantado(i + 1)))
afterEach(() => eligeIdioma('es'))
describe('traducción de los diálogos', () => {
  it('todo lo que se dice tiene traducción, y en su lengua', () => {
    const faltan = guion().filter(l => !(NUMEROS.has(l.texto) && !busca(l.texto)) && busca(l.texto)?.[0] !== l.lengua)
    expect(faltan.map(l => l.texto)).toEqual([])
    expect([...CHARLA, ...OFFICE.map(o => o.q)].filter(t => busca(t)?.[0] !== 'es')).toEqual([])
  })
  it('las respuestas del jugador también', () => {
    for (const e of encargos) {
      const R = [...Object.values(e.dialogo).flatMap(d => d.r), ...e.vuelta.r].map(r => r[0] as string)
      expect(R.filter(t => busca(t)?.[0] !== e.idioma)).toEqual([])
    }
  })
  it('se enseña solo si se dice en el otro idioma', () => {
    eligeIdioma('es')
    expect(traduce('Has mirat davant del forn?')).toBe('¿Has mirado delante del horno?')
    expect(traduce('¿Qué te pongo?')).toBeNull()
    eligeIdioma('ca')
    expect(idioma()).toBe('ca')
    expect(traduce('Has mirat davant del forn?')).toBeNull()
    expect(traduce('¿Qué te pongo?')).toBe('Què et poso?')
    expect(traduce('¡Bingo!')).toBeNull()
    expect(traduce('Calidad de imagen')).toBeNull()
  })
  it('conserva cifras y productos', () => {
    eligeIdioma('ca')
    expect(traduce('Buenos días. Aquí consta una multa pendiente de 1.250,50 €.')).toBe(
      'Bon dia. Aquí consta una multa pendent de 1.250,50 €.',
    )
    expect(traduce('El próximo pasa en 3 min. ¿Adónde vas?')).toContain('3 min')
    for (const q of FAVORES) {
      const n = q.name.toLowerCase()
      expect(T.productos).toHaveProperty([n])
      for (const f of DOOR.favor) expect(traduce(f.replace('{i}', n))).toContain((T.productos as Record<string, string>)[n])
    }
  })
  it('no toca lo grabado ni deja huecos', () => {
    for (const l of guion()) expect(grabada(clave(l.rol, l.texto))).toBe(true)
    const [a, b] = [Object.keys(T.es), Object.keys(T.ca)]
    expect(a.filter(t => b.includes(t))).toEqual([])
    for (const [t, v] of [...Object.entries(T.es), ...Object.entries(T.ca)]) {
      expect(v.trim(), t).not.toBe('')
      expect(v.match(/\{[ni]\}/g), t).toEqual(t.match(/\{[ni]\}/g))
      expect(v.match(/\(/g), t).toEqual(t.match(/\(/g))
    }
  })
})
