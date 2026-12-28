import { describe, expect, it } from 'vitest'
import { State, newSave, repairCost, fuelCost, isFesta, poolOpen, jobPay, slot } from '../src/systems/state'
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
  it('la tragaperras favorece a la casa', () => {
    let w = 0,
      x = 7
    const r = () => (x = (x * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 20000; i++) w += slot(r).win
    expect(w / 20000).toBeLessThan(1)
    expect(w / 20000).toBeGreaterThan(0.4)
  })
  it('un día pasa en 24 minutos', () => {
    const { s } = mk()
    s.d.hour = 23.5
    s.tick(60)
    expect(s.d.day).toBe(2)
    expect(s.d.hour).toBeCloseTo(0.5)
  })
})
