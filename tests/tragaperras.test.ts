import { describe, expect, it } from 'vitest'
import { FIGURAS, Maquina, N, paga, TAMBORES, type Figura } from '../src/juegos/tragaReglas'

const semilla = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
describe('tragaperras', () => {
  it('los tres tambores llevan las mismas figuras', () => {
    const cuenta = (t: Figura[]) => FIGURAS.map(f => t.filter(q => q === f.id).length)
    for (const t of TAMBORES) {
      expect(t).toHaveLength(N)
      expect(cuenta(t)).toEqual([1, 1, 2, 3, 4, 5])
    }
  })
  it('paga tríos y dos cerezas', () => {
    expect(paga(['siete', 'siete', 'siete'])).toBe(200)
    expect(paga(['cereza', 'limon', 'cereza'])).toBe(1)
    expect(paga(['bar', 'bar', 'siete'])).toBe(0)
  })
  it('sin ayudas devuelve algo más del 80 %', () => {
    let s = 0
    for (const a of TAMBORES[0]) for (const b of TAMBORES[1]) for (const c of TAMBORES[2]) s += paga([a, b, c])
    expect(s / N ** 3).toBeGreaterThan(0.78)
    expect(s / N ** 3).toBeLessThan(0.86)
  })
  it('ni jugando de forma perfecta se le gana a la larga', () => {
    const m = new Maquina(semilla(11)),
      T = 400000
    let gana = 0
    const mejor = (pos: number[], n: number): [number, number] => {
      let b: [number, number] = [0, 0]
      if (n)
        for (let i = 0; i < 3; i++) {
          const q = [...pos]
          q[i] = (q[i] + 1) % N
          const v = paga(q.map((p, k) => TAMBORES[k][p])) || mejor(q, n - 1)[0]
          if (v > b[0]) b = [v, i]
        }
      return b
    }
    for (let k = 0; k < T; k++) {
      gana += m.tira()
      while (m.avances) gana += m.avanza(mejor(m.pos, m.avances)[1])
      if (m.ofrece) {
        // retiene la pareja de más valor o, si no hay, la figura con más opciones
        const L = m.linea,
          par = [0, 1, 2].find(i => L.filter(f => f === L[i]).length === 2),
          f = par === undefined ? 'cereza' : L[par]
        m.retiene = L.map(q => q === f)
      }
    }
    expect(gana / T).toBeGreaterThan(0.82)
    expect(gana / T).toBeLessThan(0.95)
  })
})
