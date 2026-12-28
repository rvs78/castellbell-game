import { describe, expect, it } from 'vitest'
import { CUOTAS, LARGO, Partido, resultado } from '../src/juegos/partido'

const azar = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
const juega = (s: number) => {
  const p = new Partido(azar(s))
  let n = 0
  while (!p.fin && n++ < 40000) p.paso(1 / 30)
  return p
}
describe('partido automático', () => {
  const L = Array.from({ length: 160 }, (_, i) => juega(i * 7717 + 5)),
    n = L.length
  it('siempre termina y con marcador creíble', () => {
    expect(L.every(p => p.fin)).toBe(true)
    const m = L.reduce((a, p) => a + p.goles[0] + p.goles[1], 0) / n
    expect(m).toBeGreaterThan(1.4)
    expect(m).toBeLessThan(4.2)
  })
  it('nadie se sale del campo', () => {
    for (const p of L)
      for (const j of p.jug) {
        expect(Number.isFinite(j.u + j.v)).toBe(true)
        expect(Math.abs(j.u)).toBeLessThan(LARGO + 4)
      }
  })
  it('la porra no da ventaja a quien apuesta', () => {
    for (const k of ['local', 'empate', 'visitante'] as const) {
      const f = L.filter(p => resultado(p.goles) === k).length / n
      expect(f).toBeGreaterThan(0.1)
      expect(f * CUOTAS[k]).toBeLessThan(1.12)
    }
  })
})
