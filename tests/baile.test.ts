import { describe, expect, it } from 'vitest'
import { Baile, COMPASES, coreografia, desfase, encaja, ENTRADA, NIVELES } from '../src/juegos/baileReglas'

const semilla = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
describe('baile', () => {
  it('cada nivel tiene más pasos que el anterior y deja tiempo para prepararse', () => {
    const n = NIVELES.map(q => [1, 2, 3, 4].reduce((s, k) => s + coreografia(q, semilla(k * 99)).length, 0) / 4)
    expect(n[0]).toBeGreaterThan(35)
    expect(n[1]).toBeGreaterThan(n[0])
    expect(n[2]).toBeGreaterThan(n[1])
    for (const q of coreografia(NIVELES[2], semilla(3))) {
      expect(q.t).toBeGreaterThanOrEqual(ENTRADA)
      expect(q.t).toBeLessThan(ENTRADA + COMPASES * 8)
    }
  })
  it('nunca pide el mismo pie dos veces a la vez', () => {
    const L = coreografia(NIVELES[2], semilla(8))
    expect(new Set(L.map(q => `${q.t}:${q.d}`)).size).toBe(L.length)
  })
  it('a tiempo puntúa todo; tarde, menos; y quieto, nada', () => {
    const juega = (retraso: number) => {
      const b = new Baile(NIVELES[1], 0.234, semilla(5))
      for (const q of b.notas) b.pisa(q.d, q.t * 0.234 + retraso)
      b.pasa(999)
      return b
    }
    const p = juega(0.02)
    expect([p.nota, p.estrellas, p.mejor]).toEqual([1, 3, p.notas.length])
    expect(juega(0.09).estrellas).toBe(2)
    const q = new Baile(NIVELES[1], 0.234, semilla(5))
    q.pasa(999)
    expect([q.nota, q.cuenta.falla]).toEqual([0, q.notas.length])
  })
  it('vuelve a encajar con la música tras una pausa, sin saltarse pasos', () => {
    for (const [s, m] of [
      [0, 73.31],
      [12.7, 100.02],
      [5, 6.99],
    ]) {
      const r = encaja(s, m, 2)
      expect(Math.abs(desfase(r, m, 2))).toBeLessThan(1e-9)
      expect(r).toBeLessThanOrEqual(s + 1e-9)
      expect(r).toBeGreaterThan(s - 2)
    }
  })
  it('un paso a destiempo corta la racha', () => {
    const b = new Baile(NIVELES[0], 0.25, semilla(5)),
      n = b.notas[0]
    expect(b.pisa(n.d, n.t * 0.25)).toBe('perfecto')
    expect(b.combo).toBe(1)
    expect(b.pisa(n.d, 0)).toBeNull()
    expect(b.combo).toBe(0)
  })
})
