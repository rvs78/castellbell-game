import { describe, expect, it } from 'vitest'
import { Bingo, carton, lineas, lleno, numeros, type Carton } from '../src/juegos/bingoReglas'
import { rnd } from '../src/world/map'

const azar = (s: number) => () => rnd((s += 1.37))
const FILA = (...n: number[]) => Array.from({ length: 9 }, (_, i) => n[i] ?? 0)
/** Cartón de prueba con cinco números por fila. */
const C = (d: number): Carton => [
  FILA(1 + d, 11 + d, 21 + d, 31 + d, 41 + d),
  FILA(2 + d, 12 + d, 22 + d, 32 + d, 42 + d),
  FILA(3 + d, 13 + d, 23 + d, 33 + d, 43 + d),
]

describe('bingo', () => {
  it('los cartones son de 90 bolas: 15 números, cinco por fila, en su columna y ordenados', () => {
    for (let s = 0; s < 400; s++) {
      const c = carton(azar(s * 11.3))
      expect(new Set(numeros(c)).size).toBe(15)
      for (const f of c) expect(f.filter(Boolean).length).toBe(5)
      for (let k = 0; k < 9; k++) {
        const L = c.map(f => f[k]).filter(Boolean)
        expect(L.length).toBeGreaterThan(0)
        expect([...L].sort((a, b) => a - b)).toEqual(L)
        for (const n of L) expect(Math.min(8, Math.floor(n / 10))).toBe(k)
      }
    }
  })
  it('salen las 90 bolas sin repetir', () => {
    const b = new Bingo(2, azar(3))
    expect(new Set(b.bolas).size).toBe(90)
    expect(Math.min(...b.bolas) + Math.max(...b.bolas)).toBe(91)
  })
  it('solo se tacha lo que ha salido', () => {
    const b = new Bingo(2, azar(1), [C(0), C(5)], [1, 60, 11])
    expect(b.tacha(1)).toBe(false)
    b.saca()
    expect(b.tacha(1)).toBe(true)
    b.saca()
    expect(b.tacha(60)).toBe(false)
  })
  it('línea y bingo: cantar en falso no vale y el premio es de quien canta', () => {
    const b = new Bingo(5, azar(1), [C(0), C(5)], [1, 11, 21, 31, 41, 2, 12, 22, 32, 42, 3, 13, 23, 33, 43])
    expect(b.recaudado).toBe(10)
    expect(b.cantar('linea')).toBe(false)
    for (let i = 0; i < 5; i++) b.saca()
    expect(lineas(C(0), b.fuera)).toEqual([0])
    // sin cantar no se cobra
    expect(b.reparte()).toBeNull()
    expect(b.cantar('bingo')).toBe(false)
    expect(b.cantar('linea')).toBe(true)
    expect(b.reparte()).toEqual({ premio: 'linea', ganan: [0], cada: 2 })
    expect(b.cantar('linea')).toBe(false)
    for (let i = 0; i < 10; i++) b.saca()
    expect(lleno(C(0), b.fuera)).toBe(true)
    expect(b.cantar('bingo')).toBe(true)
    expect(b.reparte()).toEqual({ premio: 'bingo', ganan: [0], cada: 6 })
    expect(b.busca).toBeNull()
    expect(b.saca()).toBe(0)
  })
  it('si un rival lo tiene, se lo lleva; con la misma bola se reparte', () => {
    const b = new Bingo(5, azar(1), [C(0), C(5)], [6, 16, 26, 36, 46])
    for (let i = 0; i < 5; i++) b.saca()
    expect(b.reparte()).toEqual({ premio: 'linea', ganan: [1], cada: 2 })
    const e = new Bingo(5, azar(1), [C(0), C(0), C(0)], [1, 11, 21, 31, 41])
    for (let i = 0; i < 5; i++) e.saca()
    e.cantar('linea')
    expect(e.reparte()).toEqual({ premio: 'linea', ganan: [0, 1, 2], cada: 1 })
  })
  it('siempre hay ganador y nadie cobra más de lo recaudado', () => {
    for (let s = 0; s < 60; s++) {
      const b = new Bingo(2, azar(s * 7.7 + 1))
      let pagado = 0
      while (b.busca) {
        expect(b.saca()).toBeGreaterThan(0)
        b.cantar(b.busca)
        const r = b.reparte()
        if (r) pagado += r.cada * r.ganan.length
      }
      expect(pagado).toBeLessThanOrEqual(b.recaudado * 0.8 + 0.001)
    }
  })
})
