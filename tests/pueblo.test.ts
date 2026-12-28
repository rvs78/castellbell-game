import { describe, expect, it } from 'vitest'
import { PREMIO, REPETIR, RETO, suma, type Racha } from '../src/systems/pintadas'
import { PRESETS } from '../src/player/avatar'
import { State, newSave } from '../src/systems/state'
import { suaviza } from '../src/systems/autobus'

describe('pintadas', () => {
  it('cinco paredes distintas dan el premio una vez', () => {
    const d: Racha = {}
    for (let i = 1; i < RETO; i++) expect(suma(d, 'p' + i)).toEqual({ n: i, nueva: true, premio: 0 })
    expect(suma(d, 'p1').nueva).toBe(false)
    expect(suma(d, 'p9').premio).toBe(PREMIO)
    expect(d.racha).toEqual([])
    for (let i = 1; i < RETO; i++) suma(d, 'p' + i)
    expect(suma(d, 'p9').premio).toBe(REPETIR)
  })
  it('una detención vacía la racha', () => {
    const s = new State(newSave(PRESETS[0]))
    s.d.racha = ['p1', 'p2']
    s.addWanted(1)
    s.bust()
    expect(s.d.racha).toEqual([])
  })
})
describe('autobús', () => {
  it('suavizar conserva los extremos', () => {
    const p = suaviza([
      [0, 0],
      [10, 0],
      [10, 10],
    ])
    expect(p[0]).toEqual([0, 0])
    expect(p[p.length - 1]).toEqual([10, 10])
    expect(p.length).toBeGreaterThan(6)
  })
})
