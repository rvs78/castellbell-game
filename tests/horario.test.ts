import { describe, expect, it } from 'vitest'
import { abierto, falta, queda, reloj, rotulo } from '../src/systems/horario'

const L = (id: string, kind: string) => ({ id, kind }),
  bar = L('lacova', 'bar'),
  super_ = L('bonarea', 'shop'),
  estanc = L('estanc', 'estanc')
describe('horarios', () => {
  it('los comercios cierran a las 20 h y los bares a medianoche', () => {
    expect(abierto(super_, 1, 19.99)).toBe(true)
    expect(abierto(super_, 1, 20)).toBe(false)
    expect(abierto(estanc, 1, 8.9)).toBe(false)
    expect(abierto(bar, 1, 23.99)).toBe(true)
    expect(abierto(bar, 2, 0)).toBe(false)
  })
  it('el domingo solo abren el bonÀrea hasta las 15 h, el forn por la mañana y los bares', () => {
    for (const d of [3, 10]) {
      expect(abierto(super_, d, 9)).toBe(true)
      expect(abierto(super_, d, 15)).toBe(false)
      expect(abierto(estanc, d, 12)).toBe(false)
      expect(abierto(L('forn', 'bakery'), d, 13)).toBe(true)
      expect(abierto(L('forn', 'bakery'), d, 14)).toBe(false)
      expect(abierto(bar, d, 21)).toBe(true)
    }
  })
  it('sin horario está siempre abierto', () => {
    expect(queda(L('policia', 'police'), 3, 4)).toBe(Infinity)
    expect(queda(L('cap', 'cap'), 3, 4)).toBe(Infinity)
  })
  it('calcula lo que falta para abrir, también saltando el domingo', () => {
    expect(falta(super_, 1, 22)).toBe(11)
    expect(falta(super_, 1, 12)).toBe(0)
    expect(falta(estanc, 2, 21)).toBe(36)
    expect(falta(estanc, 3, 10)).toBe(23)
    expect(falta(bar, 5, 0.5)).toBe(6.5)
  })
  it('lo explica en la puerta', () => {
    expect(rotulo(super_)).toBe('De lunes a sábado, de 9:00 a 20:00. Domingo, de 9:00 a 15:00.')
    expect(rotulo(bar)).toBe('Todos los días, de 7:00 a 00:00.')
    expect(reloj(19.5)).toBe('19:30')
  })
})
