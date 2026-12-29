import { describe, expect, it } from 'vitest'
import { ALTURAS, bola, calcula, lejos, Mano, NIVELES, piensa, rapidez, relieve, traza } from '../src/juegos/petancaReglas'

const pon = (m: Mano, de: 0 | 1, x: number, z: number) => {
  const b = bola(de)
  Object.assign(b, { x, z, y: relieve(x, z) + b.r })
  m.bolas.push(b)
  m.quedan[de]--
}
const corre = (m: Mano) => {
  for (let i = 0; i < 1200 && !m.quieto; i++) m.paso(1 / 60)
}
describe('petanca', () => {
  it('más alta, menos rueda', () => {
    const rueda = ALTURAS.map(q => {
      const t = traza({ dir: 0, alto: q.a, v: calcula(8, q.a) })
      expect(Math.abs(-t.fin[1] - 8)).toBeLessThan(0.6)
      return Math.abs(t.fin[1] - t.bote[1])
    })
    expect(rueda[0]).toBeGreaterThan(rueda[1])
    expect(rueda[1]).toBeGreaterThan(rueda[2])
    expect(rueda[2]).toBeLessThan(1.6)
  })
  it('la barra de fuerza cubre todo el terreno', () => {
    for (const q of ALTURAS) {
      expect(calcula(6, q.a)).toBeGreaterThan(rapidez(0.02))
      expect(calcula(10, q.a)).toBeLessThan(rapidez(0.98))
    }
  })
  it('una bola saca a otra de su sitio y se queda cerca', () => {
    const m = new Mano(0, 0.12, -9)
    pon(m, 1, 0.12, -7)
    const v = calcula(6.85, 0.5, true),
      b = m.tira(0, { dir: 0, alto: 0.5, v })
    let golpe = 0
    for (let i = 0; i < 900 && !m.quieto; i++) m.paso(1 / 60, r => (golpe += r === 'choque' ? 1 : 0))
    expect(golpe).toBeGreaterThan(0)
    expect(m.bolas[0].z).toBeLessThan(-7.6)
    expect(Math.abs(b.z + 7)).toBeLessThan(Math.abs(m.bolas[0].z + 7))
  })
  it('tira quien está más lejos y, sin bolas, sigue el otro', () => {
    const m = new Mano(1, 0, -8)
    expect(m.turno).toBe(1)
    pon(m, 1, 0.3, -8)
    expect(m.turno).toBe(0)
    pon(m, 0, 1, -8)
    expect(m.turno).toBe(0)
    pon(m, 0, 0.1, -8)
    expect(m.turno).toBe(1)
    pon(m, 1, 1.4, -8)
    pon(m, 1, 1.5, -8)
    expect(m.turno).toBe(0)
    pon(m, 0, 0.2, -8)
    expect(m.turno).toBeNull()
    expect(m.tanteo).toEqual([2, 0])
  })
  it('sin boliche no hay puntos', () => {
    const m = new Mano(0, 0, -8)
    pon(m, 0, 0, -8.2)
    m.boliche.viva = false
    expect(m.turno).toBeNull()
    expect(m.tanteo).toEqual([0, 0])
  })
  it('cada nivel de rival apunta mejor que el anterior', () => {
    let s = 7
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    const error = NIVELES.map((_, n) => {
      let e = 0
      for (let i = 0; i < 80; i++) {
        const m = new Mano(1, (r() - 0.5) * 2, -6.5 - r() * 3),
          b = m.tira(1, piensa(m, n, r))
        corre(m)
        e += b.viva ? Math.min(3, lejos(b, m.boliche)) : 3
      }
      return e / 80
    })
    expect(error[0]).toBeGreaterThan(error[1])
    expect(error[1]).toBeGreaterThan(error[2])
    expect(error[2]).toBeLessThan(0.6)
  })
})
