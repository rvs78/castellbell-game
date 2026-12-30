import { describe, expect, it } from 'vitest'
import { State, newSave, repairCost, fuelCost, isFesta, poolOpen, jobPay } from '../src/systems/state'
import { cuando, resumen } from '../src/systems/partida'
import { PRESETS } from '../src/player/avatar'
const mk = () => {
  const m = new Map<string, string>()
  const store = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
  return { s: new State(newSave(PRESETS[0]), store), store }
}
describe('dinero y multas', () => {
  it('no permite gastar más de lo que hay', () => {
    const { s } = mk()
    expect(s.pay(101)).toBe(false)
    expect(s.d.money).toBe(100)
    expect(s.pay(1.2)).toBe(true)
    expect(s.d.money).toBe(98.8)
  })
  it('deja pendiente la multa que no se puede pagar', () => {
    const { s } = mk()
    s.pay(60)
    s.addWanted(3)
    expect(s.bust()).toEqual({ fine: 100, paid: false })
    expect(s.d.fines).toBe(100)
    expect(s.d.wanted).toBe(0)
    expect(s.payFines()).toBe(false)
    s.earn(100)
    expect(s.payFines()).toBe(true)
    expect(s.d.fines).toBe(0)
  })
  it('la búsqueda baja solo si no te ven', () => {
    const { s } = mk()
    s.addWanted(1)
    s.cool(60, true)
    expect(s.d.wanted).toBe(1)
    s.cool(30, false)
    expect(s.d.wanted).toBe(0)
  })
})
describe('misiones', () => {
  it('avanza, cuenta y recompensa', () => {
    const { s } = mk()
    s.missions.set('a', {
      id: 'a',
      title: '',
      reward: 10,
      steps: [
        { text: '', on: 'visit', id: 'lacova' },
        { text: '', on: 'buy', count: 2 },
      ],
    })
    s.start('a')
    s.emit({ type: 'visit', id: 'otro' })
    expect(s.d.mission?.step).toBe(0)
    s.emit({ type: 'visit', id: 'lacova' })
    expect(s.d.mission?.step).toBe(1)
    s.emit({ type: 'buy' })
    expect(s.d.mission).not.toBeNull()
    s.emit({ type: 'buy' })
    expect(s.d.mission).toBeNull()
    expect(s.d.money).toBe(110)
    expect(s.d.done).toEqual(['a'])
  })
})
describe('guardado', () => {
  it('recupera la partida y descarta datos corruptos', () => {
    const { s, store } = mk()
    s.earn(5)
    s.save()
    expect(State.load(store)?.money).toBe(105)
    store.setItem('castellbell.v1', '{mal')
    expect(State.load(store)).toBeNull()
  })
})
describe('reglas', () => {
  it('taller y gasolina', () => {
    expect(repairCost(100)).toBe(0)
    expect(repairCost(0)).toBe(60)
    expect(fuelCost(60)).toBe(0)
  })
  it('fiesta mayor y piscina', () => {
    expect(isFesta(1, 21)).toBe(true)
    expect(isFesta(2, 1)).toBe(true)
    expect(isFesta(4, 22)).toBe(false)
    expect(isFesta(1, 1)).toBe(false)
    expect(poolOpen(12)).toBe(true)
    expect(poolOpen(23)).toBe(false)
  })
  it('los encargos pagan más con distancia y rapidez', () => {
    expect(jobPay(1000, 60, 0)).toBeGreaterThan(jobPay(200, 0, 40))
    expect(jobPay(0, 0, 999)).toBe(5)
  })
  it('un día pasa en 24 minutos', () => {
    const { s } = mk()
    s.d.hour = 23.5
    s.tick(60)
    expect(s.d.day).toBe(2)
    expect(s.d.hour).toBeCloseTo(0.5)
  })
})

describe('partida guardada', () => {
  it('se recupera con la hora de guardado y no revive al finalizarla', () => {
    const { s, store } = mk()
    s.d.day = 4
    expect(s.save()).toBe(true)
    const d = State.load(store)!
    expect(d.day).toBe(4)
    expect(d.guardada).toBeGreaterThan(0)
    s.reset()
    expect(s.save()).toBe(false)
    expect(State.load(store)).toBeNull()
  })
  it('avisa si el navegador no deja guardar', () => {
    expect(new State(newSave(PRESETS[0])).save()).toBe(false)
    const lleno = {
      getItem: () => null,
      setItem: () => {
        throw new Error('lleno')
      },
      removeItem: () => {},
    }
    expect(new State(newSave(PRESETS[0]), lleno).save()).toBe(false)
    expect(State.load(undefined)).toBeNull()
  })
  it('dice qué partida se continúa y cuándo se guardó', () => {
    const t = new Date(2026, 11, 30, 18, 5)
    expect(cuando(new Date(2026, 11, 30, 9, 7).getTime(), t)).toBe('hoy a las 09:07')
    expect(cuando(new Date(2026, 11, 29, 23, 59).getTime(), t)).toBe('ayer a las 23:59')
    expect(cuando(new Date(2026, 11, 4, 10, 0).getTime(), t)).toBe('el 4 de diciembre a las 10:00')
    expect(cuando(undefined, t)).toBe('')
    expect(resumen(newSave(PRESETS[0]))).toMatch(/día 1, 100/)
  })
})
