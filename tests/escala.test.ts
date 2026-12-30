import { describe, expect, it } from 'vitest'
import { alcanza, avisa, ESCALA, ROPA, siguiente, viste } from '../src/systems/escala'
import { newSave, State } from '../src/systems/state'
import { heroLook } from '../src/player/people'

const bolsa = (money: number, hitos: string[] = []) => ({ money, hitos, avisos: [] as string[] })
const p = (id: string) => ESCALA.find(q => q.id === id)!
describe('escala de dinero', () => {
  it('sube de precio en el orden pedido', () => {
    expect(ESCALA.map(q => q.id)).toEqual(['ropa', 'tzr', 'casa', 'alcaldia', 'helicoptero'])
    expect(ESCALA.every((q, i) => !i || q.precio > ESCALA[i - 1].precio)).toBe(true)
  })
  it('la alcaldía exige casa y el helicóptero, la alcaldía', () => {
    expect(alcanza(bolsa(99999), p('alcaldia'))).toBe(false)
    expect(alcanza(bolsa(9000, ['casa']), p('alcaldia'))).toBe(true)
    expect(alcanza(bolsa(99999, ['casa']), p('helicoptero'))).toBe(false)
  })
  it('avisa una sola vez y del peldaño más alto', () => {
    const d = bolsa(950)
    expect(avisa(d)?.id).toBe('tzr')
    expect(avisa(d)?.id).toBe('ropa')
    expect(avisa(d)).toBeUndefined()
  })
  it('señala la siguiente meta', () => {
    expect(siguiente(bolsa(0, ['ropa', 'tzr']))?.id).toBe('casa')
    expect(
      siguiente(
        bolsa(
          0,
          ESCALA.map(q => q.id),
        ),
      ),
    ).toBeUndefined()
  })
  it('la ropa de marca cuesta entre 60 y 180 € e incluye las marcas pedidas', () => {
    expect(ROPA.filter(r => r.marca).every(r => r.precio >= 60 && r.precio <= 180)).toBe(true)
    for (const m of ['Nike', 'Adidas', 'New Balance']) expect(ROPA.some(r => r.marca === m)).toBe(true)
  })
  it('vestir una prenda no toca las demás', () => {
    const l = viste(
      viste(
        heroLook(0),
        ROPA.find(r => r.id === 'nike-sudadera')!,
      ),
      ROPA.find(r => r.id === 'levis-vaqueros')!,
    )
    expect(l.marca?.t).toBe('NIKE')
    expect(l.tejido).toEqual({ top: 4, bottom: 3 })
  })
  it('con la alcaldía no hay estrellas', () => {
    const s = new State(newSave(heroLook(0)), { getItem: () => null, setItem: () => {}, removeItem: () => {} } as unknown as Storage)
    s.addWanted(2)
    expect(s.d.wanted).toBe(2)
    s.d.wanted = s.d.heat = 0
    s.d.hitos = ['alcaldia']
    s.addWanted(2)
    expect(s.d.wanted).toBe(0)
  })
})
