import { describe, expect, it } from 'vitest'
import acciones from '../src/systems/actions.ts?raw'
import encargos from '../src/systems/encargos.ts?raw'
import interfaz from '../src/ui/ui.ts?raw'
import { corro, gentio } from '../src/places/ambiente'
import RECADOS from '../src/places/datos/recados.json'
import ENCARGOS from '../src/places/datos/encargos.json'
import { ROPA, SECCIONES, leCabe, lleva, pone, viste } from '../src/systems/escala'
import { heroLook } from '../src/player/people'
import { GENTE, PIEZAS, TEJIDOS } from '../src/player/wardrobe'

describe('ambiente de fin de semana', () => {
  it('el Jackpot se llena el viernes por la tarde y el fin de semana desde las 12', () => {
    // el día 1 es viernes
    for (const [dia, h, si] of [
      [1, 16.9, false],
      [1, 17, true],
      [1, 23.9, true],
      [2, 11.9, false],
      [2, 12, true],
      [3, 12, true],
      [3, 11, false],
      [4, 18, false],
      [7, 20, false],
      [8, 18, true],
    ] as [number, number, boolean][])
      expect(gentio('jackpot', dia, h), `día ${dia} a las ${h}`).toBe(si)
  })
  it('La Cova se llena sábado y domingo por la mañana', () => {
    for (const d of [2, 3, 9, 10]) for (const h of [9, 11, 12.9]) expect(gentio('lacova', d, h)).toBe(true)
    expect(gentio('lacova', 1, 10)).toBe(false)
    expect(gentio('lacova', 2, 13)).toBe(false)
    expect(gentio('farmacia', 2, 10)).toBe(false)
  })
  it('hay ocho personas de media en la puerta, cuatro en calidad baja', () => {
    const L: number[] = []
    for (let d = 1; d < 40; d++) for (let h = 0; h < 24; h++) if (gentio('jackpot', d, h)) L.push(corro(d, h, 1))
    const media = L.reduce((a, b) => a + b, 0) / L.length
    expect(media).toBeGreaterThan(7.6)
    expect(media).toBeLessThan(8.4)
    expect(corro(2, 13, 0)).toBe(4)
    expect(corro(4, 13, 2)).toBe(0)
  })
  it('los recados tienen persona y frases, y no son encargos del final', () => {
    const ids = (ENCARGOS as { id: string }[]).map(e => e.id)
    for (const r of RECADOS) {
      expect([...GENTE.f, ...GENTE.m]).toContain(r.cara)
      expect(r.pide && r.puerta && r.titulo).toBeTruthy()
      expect(ids).not.toContain(`recado-${r.id}`)
    }
    expect(acciones).toContain("from: 'recado'")
    expect(encargos).toMatch(/META = 10\b/)
  })
})
describe('tienda de ropa', () => {
  const mujer = heroLook(1),
    hombre = heroLook(0)
  it('hay unas cuarenta prendas o más, con todo tipo de ropa y para cada figura', () => {
    expect(ROPA.length).toBeGreaterThanOrEqual(40)
    expect(new Set(ROPA.map(p => p.id)).size).toBe(ROPA.length)
    for (const [k, [, zonas]] of Object.entries(SECCIONES))
      for (const l of [mujer, hombre])
        expect(ROPA.filter(p => (zonas as readonly string[]).includes(p.zona) && leCabe(l, p)).length, k).toBeGreaterThan(1)
    for (const p of ROPA) {
      for (const c of Object.values(p.cuerpo ?? {})) expect([...GENTE.f, ...GENTE.m], p.id).toContain(c)
      if (p.tejido) expect(TEJIDOS[p.tejido], p.id).toBeDefined()
      if (p.pieza) expect(PIEZAS[p.zona as keyof typeof PIEZAS][p.pieza], p.id).toBeDefined()
    }
  })
  it('toda prenda puesta se reconoce como puesta, y los complementos se quitan', () => {
    for (const p of ROPA)
      for (const l of [mujer, hombre]) {
        if (!leCabe(l, p)) continue
        const k = viste(l, p)
        expect(lleva(k, p), p.id).toBe(true)
        if (p.pieza) expect(lleva(pone(k, p), p), p.id).toBe(false)
      }
  })
  it('un pantalón largo no se queda en falda', () => {
    const v = viste(
        mujer,
        ROPA.find(p => p.id === 'vestido-negro')!,
      ),
      k = viste(
        v,
        ROPA.find(p => p.id === 'chinos')!,
      )
    expect(k.ropa).not.toBe(v.ropa)
  })
})
it('solo se piden las ilustraciones que existen', () => {
  const L = /CON_FOTO = new Set\(\[([^\]]*)\]/.exec(interfaz)![1].match(/[\w-]+\.webp/g)!
  expect([...L].sort()).toEqual(
    Object.keys(import.meta.glob('../public/img/*'))
      .map(f => f.split('/').pop())
      .sort(),
  )
})
