import { describe, expect, it } from 'vitest'
import { choca, frena, masa, type Cuerpo } from '../src/vehicles/choque'
import { modelo } from '../src/vehicles/vehicle'
import { State, newSave } from '../src/systems/state'
import { vigentes } from '../src/systems/ley'
import { PRESETS } from '../src/player/avatar'

const coche = (id: string, x: number, z: number, yaw: number, v = 0): Cuerpo => ({
  m: modelo(id),
  x,
  z,
  yaw,
  v,
  ex: 0,
  ez: 0,
  giro: 0,
  aturdido: 0,
})
const partida = () => new State(newSave(PRESETS[0]))
describe('choques', () => {
  it('conserva la cantidad de movimiento en un golpe centrado', () => {
    const a = coche('golf', 0, 0, 0, 14),
      b = coche('golf', 0, 4, 0),
      p = masa(a.m) * 14
    expect(choca(a, b, 0, -1, 0, 2)).toBeCloseTo(14)
    expect(masa(a.m) * a.v + masa(b.m) * b.ez).toBeCloseTo(p, 3)
    expect(b.ez).toBeGreaterThan(a.v)
    expect(b.giro).toBeCloseTo(0)
  })
  it('una bici sale más despedida que una furgoneta', () => {
    const f = (id: string) => {
      const b = coche(id, 0, 4, 0)
      choca(coche('golf', 0, 0, 0, 12), b, 0, -1, 0, 2)
      return b.ez
    }
    expect(f('mtb')).toBeGreaterThan(f('proace') * 1.5)
  })
  it('un golpe en la esquina hace girar al otro', () => {
    const b = coche('ibiza', 0.7, 4, 0)
    choca(coche('golf', 0, 0, 0, 12), b, 0, -1, 0, 2)
    expect(Math.abs(b.giro)).toBeGreaterThan(0.3)
    const g = Math.abs(b.giro)
    for (let i = 0; i < 180; i++) frena(b, 1 / 60)
    expect(Math.abs(b.giro)).toBeLessThan(g * 0.02)
    expect(b.ez).toBe(0)
  })
  it('si ya se separan no hay golpe', () => {
    expect(choca(coche('golf', 0, 0, 0, -3), coche('golf', 0, 4, 0), 0, -1, 0, 2)).toBe(0)
  })
})
describe('cuándo actúa la policía', () => {
  it('al cuarto robo seguido, no antes', () => {
    const s = partida()
    for (let i = 1; i < 4; i++) expect(s.falta('robos')).toEqual({ n: i, salta: false })
    expect(s.d.wanted).toBe(0)
    s.falta('robos')
    expect(s.d.wanted).toBe(1)
  })
  it('los robos separados no cuentan', () => {
    const s = partida()
    for (let i = 0; i < 6; i++) {
      s.falta('robos')
      s.tick(101)
    }
    expect(s.d.wanted).toBe(0)
  })
  it('al décimo choque', () => {
    const s = partida()
    for (let i = 0; i < 9; i++) s.falta('choques')
    expect(s.d.wanted).toBe(0)
    expect(vigentes(s.d, 'choques')).toBe(9)
    expect(s.falta('choques')).toEqual({ n: 10, salta: true })
    expect(s.d.wanted).toBe(1)
    expect(vigentes(s.d, 'choques')).toBe(0)
  })
  it('cada tres atropellos, una estrella más', () => {
    const s = partida(),
      v = []
    for (let i = 0; i < 9; i++) {
      s.falta('atropellos')
      v.push(s.d.wanted)
    }
    expect(v).toEqual([0, 0, 1, 1, 1, 2, 2, 2, 3])
  })
  it('una partida de antes, sin cuenta de atropellos, sigue valiendo', () => {
    const s = partida()
    s.d.faltas = { robos: [], choques: [] }
    expect(s.falta('atropellos').n).toBe(1)
  })
  it('una multa no trae estrellas y la detención borra las faltas', () => {
    const s = partida()
    s.multa(30)
    expect([s.d.fines, s.d.wanted]).toEqual([30, 0])
    s.falta('robos')
    s.addWanted(1.6)
    expect(s.d.wanted).toBe(2)
    s.bust()
    expect(vigentes(s.d, 'robos')).toBe(0)
  })
})
