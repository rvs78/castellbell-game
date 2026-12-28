import { expect, it } from 'vitest'
import { State, newSave } from '../src/systems/state'
import { avanzar, completar, etapas, iniciar, recoger, ruta, usar } from '../src/systems/ruta'
import { PRESETS } from '../src/player/avatar'

const partida = () => new State(newSave(PRESETS[0]))
it('limita la alerta a cinco y cobra la deuda sin duplicarla', () => {
  const s = partida()
  s.addWanted(8)
  expect(s.d.wanted).toBe(5)
  s.cool(35, true)
  expect(s.bust()).toEqual({ fine: 240, paid: false })
  s.earn(140)
  expect(s.payFines()).toBe(true)
  expect(s.payFines()).toBe(false)
  expect(s.d.money).toBe(0)
})
it('admite una partida antigua y no penaliza el paseo libre', () => {
  const s = partida()
  avanzar(s, 500)
  expect(ruta(s).salud).toBe(100)
  expect(completar(s, 'casino')).toBeUndefined()
  iniciar(s)
  completar(s, 'jackpot')
  expect(s.d.money).toBe(100)
  for (const e of etapas) {
    completar(s, e.id)
    completar(s, e.id)
  }
  iniciar(s)
  expect(ruta(s).activa).toBe(false)
  expect(s.d.money).toBe(140)
})
it('cada escondite es único, los objetos se consumen y la partida se recupera', () => {
  const s = partida(),
    r = ruta(s)
  iniciar(s)
  recoger(s, 'farmacia')
  recoger(s, 'farmacia')
  expect(usar(s, 'Botiquín')).toBe(false)
  avanzar(s, 101)
  expect(r.salud).toBe(50)
  expect(usar(s, 'Botiquín')).toBe(true)
  expect(s.d.bag['Botiquín']).toBeUndefined()
  recoger(s, 'calmau')
  usar(s, 'Vida extra')
  expect(r.vidas).toBe(4)
  completar(s, 'casino')
  for (let i = 0; i < 8; i++) avanzar(s, 100)
  expect(r.vidas).toBe(0)
  expect(r.activa).toBe(false)
  iniciar(s)
  expect([r.vidas, r.salud, r.etapa, s.d.money]).toEqual([3, 100, 1, 108])
})
