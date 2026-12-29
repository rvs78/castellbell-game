import { describe, expect, it } from 'vitest'
import { asoma, Tapados } from '../src/world/tapados'

// una pared de x −10 a 10, a 30 m, de 8 m de alto
const m = {
    terrain: () => 0,
    blocked: (x: number, z: number, _r: number, y: number) => Math.abs(z - 30) < 1 && Math.abs(x) < 10 && y < 8,
  } as never,
  b = (x: number, z: number, h = 2) => ({ root: { visible: true } as never, x, y: 0, z, r: 1, h })
describe('personas y vehículos tapados', () => {
  it('tapa a quien está detrás y no a quien asoma', () => {
    const c = { x: 0, y: 2, z: 0 }
    expect(asoma(m, c, b(0, 60))).toBe(false)
    expect(asoma(m, c, b(40, 60))).toBe(true)
    // con el centro tapado, basta un lado
    expect(asoma(m, c, b(20.6, 60))).toBe(true)
  })
  it('desde lo alto se ve por encima', () => expect(asoma(m, { x: 0, y: 30, z: 0 }, b(0, 60))).toBe(true))
  it('a menos de 25 m siempre se dibuja', () => expect(asoma(m, { x: 0, y: 2, z: 26 }, b(0, 40))).toBe(true))
  it('después de dibujar deja la visibilidad como estaba', () => {
    const t = new Tapados(m),
      L = [b(0, 60), b(0, 61)],
      [p, q] = L.map(q => q.root as { visible: boolean })
    q.visible = false
    t.oculta({ x: 0, y: 2, z: 0 } as never, L)
    expect([p.visible, q.visible]).toEqual([false, false])
    t.devuelve()
    expect([p.visible, q.visible]).toEqual([true, false])
  })
})
