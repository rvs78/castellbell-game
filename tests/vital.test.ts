import { describe, expect, it } from 'vitest'
import { State, newSave } from '../src/systems/state'
import { COMIDA, consume, descansa, desgasta, nivel, ritmo } from '../src/systems/vital'
import { MENUS, SHOP } from '../src/places/content'
import { PRESETS } from '../src/player/avatar'

const v = (hambre = 100, energia = 100) => ({ hambre, energia })
describe('hambre y energía', () => {
  it('el hambre se vacía en 25 minutos y nunca baja de cero', () => {
    const d = v()
    desgasta(d, 750)
    expect(d.hambre).toBeCloseTo(50)
    desgasta(d, 9e3)
    expect(d.hambre).toBe(0)
  })
  it('correr y no comer cansan más', () => {
    const a = v(),
      b = v(),
      c = v(0)
    desgasta(a, 60)
    desgasta(b, 60, true)
    desgasta(c, 60)
    expect(b.energia).toBeLessThan(a.energia)
    expect(c.energia).toBeLessThan(b.energia)
  })
  it('se camina normal hasta el 30 % y al 55 % en vacío', () => {
    expect(ritmo(v(30, 100))).toBe(1)
    expect(ritmo(v(0, 100))).toBeCloseTo(0.55)
    expect(ritmo(v(100, 15))).toBeCloseTo(0.775)
  })
  it('avisa al 30 y al 10', () => {
    expect([31, 30, 10].map(nivel)).toEqual([0, 1, 2])
  })
  it('comer sacia; la cerveza y el tabaco restan energía', () => {
    const d = v(40, 50)
    expect(consume(d, 'botifarra')).toBe(true)
    expect(d).toEqual({ hambre: 75, energia: 62 })
    consume(d, 'canya')
    expect(d.energia).toBe(57)
    consume(d, 'canya', true)
    expect(d.energia).toBe(44)
    consume(d, 'cigarret')
    expect(d.energia).toBe(38)
    expect(consume(d, 'piedra')).toBe(false)
  })
  it('descansar repone energía y abre el apetito', () => {
    const d = v(50, 50)
    descansa(d, 2)
    expect(d).toEqual({ hambre: 44, energia: 58 })
  })
  it('toda la carta tiene su valor, salvo el aceite', () => {
    const f = [...Object.values(MENUS).flat(), ...Object.values(SHOP).flatMap(s => s.items)].map(i => i.id).filter(i => !COMIDA[i])
    expect([...new Set(f)]).toEqual(['oli'])
  })
  it('las partidas anteriores se conservan', () => {
    const { hambre, energia, ...viejo } = newSave(PRESETS[0])
    void hambre
    void energia
    viejo.money = 73
    const d = State.load({ getItem: () => JSON.stringify(viejo), setItem() {}, removeItem() {} })!
    expect([d.money, d.hambre, d.energia]).toEqual([73, 100, 100])
  })
})
