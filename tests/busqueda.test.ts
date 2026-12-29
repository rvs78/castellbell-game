import { describe, expect, it } from 'vitest'
import { AVISO, cuerpo, drones, FUERZAS, fuerza, olvida } from '../src/systems/busqueda'
import { modelo } from '../src/vehicles/vehicle'

const pasa = (estrellas: number, s: number, visto: boolean, sin = 0) => {
  const d = { wanted: estrellas, heat: estrellas }
  for (let t = 0; t < s; t += 0.1) sin = olvida(d, 0.1, visto, sin)
  return d.wanted
}
describe('búsqueda', () => {
  it('escondido se pierde una estrella cada 20-30 s', () => {
    expect(pasa(3, 20, false)).toBe(3)
    expect(pasa(3, 31, false)).toBe(2)
    expect(pasa(3, 80, false)).toBe(0)
  })
  it('a la vista también bajan, pero mucho más despacio', () => {
    expect(pasa(3, 60, true)).toBe(3)
    expect(pasa(3, 160, true)).toBe(2)
  })
  it('tras el delito hay un plazo antes de darte por perdido', () => {
    expect(pasa(1, 30, false, -AVISO)).toBe(1)
    expect(pasa(1, AVISO + 32, false, -AVISO)).toBe(0)
  })
  it('local hasta tres estrellas, Mossos con cuatro y ejército con cinco', () => {
    expect([1, 2, 3, 4, 5].map(cuerpo)).toEqual(['police', 'police', 'police', 'mossos', 'ejercito'])
    expect(FUERZAS[4].every(u => u.cuerpo === 'mossos')).toBe(true)
    expect(fuerza(4, 0).map(u => u.modelo)).toEqual(['golf', 'proace'])
    expect(fuerza(5, 0).map(u => u.modelo)).toEqual(['blindado', 'camion'])
    expect([drones(4, 2), drones(5, 0), drones(5, 1)]).toEqual([0, 1, 2])
  })
})
it('todos los vehículos de las patrullas aceleran', () => {
  for (const u of FUERZAS.flat()) {
    const m = modelo(u.modelo)
    expect(m.id).toBe(u.modelo)
    expect(m.acc).toBeGreaterThan(1)
  }
})
