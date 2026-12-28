import { describe, expect, it } from 'vitest'
import { ENCARGOS, META, acepta, anota, cierra, encargo, libreta, listo, type Libreta } from '../src/systems/encargos'
import { ITEM_NAME, enCatalan } from '../src/places/content'
import info from '../src/places/places.json'

const nuevo = () => ({ bag: {} as Record<string, number> }) as Libreta & { bag: Record<string, number> }
describe('encargos', () => {
  it('hay catorce, en las dos lenguas y en lugares que existen', () => {
    expect(ENCARGOS.length).toBe(14)
    expect(new Set(ENCARGOS.map(e => e.id)).size).toBe(14)
    const ca = ENCARGOS.filter(e => e.idioma === 'ca').length
    expect(ca).toBeGreaterThan(4)
    expect(ca).toBeLessThan(10)
    const L = JSON.stringify(info)
    for (const e of ENCARGOS) {
      expect(L).toContain(`"${e.sitio.p}"`)
      if (e.tarea.tipo === 'busca') expect(L).toContain(`"${e.tarea.en.p}"`)
      if (e.tarea.tipo === 'compra') expect(ITEM_NAME[e.tarea.item]).toBeTruthy()
    }
  })
  it('todos los diálogos llevan a nodos que existen y permiten aceptar y rechazar', () => {
    for (const e of ENCARGOS) {
      const v = new Set<string>(),
        fin = new Set<string>(),
        anda = (n: string) => {
          if (n === 'si' || n === 'no') {
            fin.add(n)
            return
          }
          if (v.has(n)) return
          v.add(n)
          expect(e.dialogo[n], `${e.id}:${n}`).toBeTruthy()
          expect(e.dialogo[n].r.length).toBeGreaterThan(0)
          for (const r of e.dialogo[n].r) anda(r[1])
        }
      anda('inicio')
      expect([...fin].sort()).toEqual(['no', 'si'])
      expect([...v].sort()).toEqual(Object.keys(e.dialogo).sort())
      expect(e.vuelta.r.length).toBeGreaterThan(1)
    }
  })
  it('solo cuenta el suceso pedido', () => {
    const d = nuevo()
    acepta(d, 'carta')
    expect(anota(d, { type: 'bus', id: 'cap' })).toBe(false)
    expect(listo(d)).toBe(false)
    expect(anota(d, { type: 'bus', id: 'vilar' })).toBe(true)
    expect(listo(d)).toBe(true)
  })
  it('la compra mira la mochila y no hay dos a la vez', () => {
    const d = nuevo()
    acepta(d, 'barra', 4)
    expect(acepta(d, 'claus')).toBe(false)
    d.bag.pa = 1
    expect(listo(d)).toBe(false)
    d.bag.pa = 2
    expect(listo(d)).toBe(true)
    expect(cierra(d, 6)!.euros).toBe(42)
    expect(encargo(d)).toBe(null)
    expect(acepta(d, 'barra')).toBe(false)
  })
  it('el décimo abre el final una sola vez', () => {
    const d = nuevo(),
      F: boolean[] = []
    for (const e of ENCARGOS) {
      acepta(d, e.id)
      F.push(cierra(d, 0)!.final)
    }
    expect(F.indexOf(true)).toBe(META - 1)
    expect(F.filter(Boolean).length).toBe(1)
    expect(libreta(d).hechos.length).toBe(14)
  })
  it('cada nombre tiene siempre la misma lengua', () => {
    const N = ['Josep', 'Maria', 'Jordi', 'Antonio', 'Núria', 'Fatima', 'Marc', 'Carme', 'Mohamed', 'Laia', 'Paquita', 'Xavi']
    const ca = N.filter(enCatalan).length
    expect(ca).toBeGreaterThan(2)
    expect(ca).toBeLessThan(10)
    expect(N.map(enCatalan)).toEqual(N.map(enCatalan))
  })
})
