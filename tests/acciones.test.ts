import { describe, expect, it } from 'vitest'
import { ARMAS, CAE, dano, deFuego, GRAVE, recarga } from '../src/systems/armas'
import { CEBOS, contra, guarda, nueva, pelea, reparto, sortea, sorteaEn, talla, TOPE, valor, ZONAS } from '../src/systems/pescar'
import { aumento, caidas, conZoom, EXPLOSIVOS, LANZABLES, marcas } from '../src/systems/balistica'
import { ESCOLA, PARC } from '../src/places/ajustes'
import { cajaCerca, cajas, cercano, delDia, lote, quedan, apunta, POR_DIA, TOPE_PIEDRAS } from '../src/systems/botin'

describe('armas', () => {
  it('el daño depende del calibre y de la distancia', () => {
    const d = (i: string, m: number) => dano(ARMAS[i], m)
    expect(d('rifle', 5)).toBeGreaterThan(d('revolver', 5))
    expect(d('revolver', 5)).toBeGreaterThan(d('pistola', 5))
    expect(d('pistola', 5)).toBeGreaterThan(d('tirachinas', 5))
    expect(d('escopeta', 2)).toBeGreaterThan(d('rifle', 2))
    expect(d('escopeta', 22)).toBeLessThan(d('rifle', 22))
    expect(d('pistola', 100)).toBe(0)
  })
  it('una canica no tumba y un disparo sí', () => {
    expect(dano(ARMAS.tirachinas, 5)).toBeLessThan(CAE)
    expect(dano(ARMAS.pistola, 5)).toBeGreaterThanOrEqual(CAE)
    expect(dano(ARMAS.rifle, 60)).toBeGreaterThanOrEqual(GRAVE)
  })
  it('la munición tiene tope', () => {
    expect(recarga(ARMAS.pistola)).toBe(24)
    expect(recarga(ARMAS.pistola, 80)).toBe(90)
    expect(deFuego('bate')).toBe(false)
    expect(deFuego('rifle')).toBe(true)
  })
})
describe('escondites', () => {
  it('cambian cada día y no repiten sitio', () => {
    const a = delDia(1),
      b = delDia(2)
    expect(a).toHaveLength(POR_DIA)
    expect(new Set(a.map(p => p.id)).size).toBe(POR_DIA)
    expect(a.map(p => p.x)).not.toEqual(b.map(p => p.x))
    expect(delDia(1)).toEqual(a)
  })
  it('los fijos se agotan y las armas dan munición a los dos días', () => {
    const d = { day: 1 } as { day: number; botin?: Record<string, number> },
      n = quedan(d).length,
      f = quedan(d).find(p => p.id === 'f0')!,
      w = quedan(d).find(p => p.tipo === 'arma')!
    expect(n).toBe(40 + 30 + 10 + POR_DIA)
    apunta(d, f)
    apunta(d, w)
    expect(quedan(d)).toHaveLength(n - 2)
    d.day = 3
    const q = quedan(d).map(p => p.id)
    expect(q).not.toContain('f0')
    expect(q).toContain(w.id)
    // un hallazgo de dinamita no se confunde con los del día, que se olvidan
    apunta(
      d,
      quedan(d).find(p => p.id === 'dinamita0')!,
    )
    apunta(
      d,
      quedan(d).find(p => p.id.startsWith('d3_'))!,
    )
    d.day = 4
    apunta(
      d,
      quedan(d).find(p => p.id === 'f1')!,
    )
    expect(d.botin!.dinamita0).toBe(3)
  })
  it('cada arma tiene un escondite a menos de 200 m del inicio', () => {
    for (const id of [...Object.keys(ARMAS), ...EXPLOSIVOS]) {
      const p = cercano({ day: 1 }, id, -42, 9)!
      expect(Math.hypot(p.x + 42, p.z - 9), id).toBeLessThan(200)
    }
  })
})
describe('cajas de munición', () => {
  it('son dieciséis, separadas, y una queda cerca del inicio', () => {
    const C = cajas({ day: 1 })
    expect(C).toHaveLength(16)
    for (const a of C) for (const b of C) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(60)
    expect(cajaCerca({ day: 1 }, -42, 9)!.d).toBeLessThan(100)
  })
  it('lejos del colegio y del parque infantil', () => {
    for (const P of [ESCOLA, PARC])
      for (let i = 0; i < P.length; i += 2)
        for (const c of cajas({ day: 1 })) expect(Math.hypot(c.x - P[i], c.z - P[i + 1])).toBeGreaterThan(59)
  })
  it('se vacían al cogerlas y se rellenan al día siguiente', () => {
    const d = { day: 4, botin: { m0: 4 } }
    expect(cajas(d)[0].llena).toBe(false)
    expect(cajaCerca(d, -42, 9)!.id).not.toBe('m0')
    d.day = 5
    expect(cajas(d).every(c => c.llena)).toBe(true)
    // lo apuntado de una caja no molesta a los escondites
    expect(quedan(d)).toHaveLength(quedan({ day: 5 }).length)
  })
  it('dan un lote por arma sin pasar del máximo', () => {
    expect(lote({ bag: {} })).toEqual([['pedra', 3]])
    expect(lote({ armas: { bate: 0, pistola: 80, rifle: 0 }, bag: { pedra: TOPE_PIEDRAS - 1 } })).toEqual([
      ['pistola', 10],
      ['rifle', 10],
      ['pedra', 1],
    ])
    expect(lote({ armas: { bate: 0, rifle: 40 }, bag: { pedra: 20 } })).toEqual([])
  })
})
describe('vista de tirador', () => {
  it('el rifle aumenta más que nada', () => {
    for (const id of [...Object.keys(ARMAS), ...LANZABLES]) if (id !== 'rifle') expect(aumento(id)).toBeLessThan(aumento('rifle'))
    expect(conZoom(60, 1)).toBeCloseTo(60)
    expect(Math.tan((conZoom(60, 4) * Math.PI) / 360) * 4).toBeCloseTo(Math.tan(Math.PI / 6))
  })
  it('las marcas bajan con la distancia y con menos fuerza', () => {
    const a = caidas('tirachinas', 1),
      b = caidas('tirachinas', 0.6)
    expect(a).toHaveLength(marcas('tirachinas').length)
    for (let i = 2; i < a.length; i++) expect(a[i] ?? 9).toBeGreaterThan(a[i - 1]!)
    expect(b[1]!).toBeGreaterThan(a[1]!)
    // floja, la piedra no llega a veinte metros
    expect(caidas('pedra', 0)[3]).toBeNull()
  })
})
describe('pesca', () => {
  it('la quinta captura da la caña y a las cincuenta se acaba', () => {
    const p = nueva()
    for (let i = 0; i < 4; i++) expect(guarda(p, { e: 1, kg: 1 }).cana).toBe(false)
    expect(guarda(p, { e: 1, kg: 1 }).cana).toBe(true)
    for (let i = 5; i < TOPE; i++) guarda(p, { e: 0, kg: 0.1 })
    expect(p.total).toBe(50)
    guarda(p, { e: 0, kg: 0.1 })
    expect([p.total, p.cesta.length]).toEqual([50, 50])
  })
  it('tirar sin parar rompe el sedal, no recoger lo pierde y dosificar lo saca', () => {
    const lucha = (f: (t: number) => boolean) => {
      const s = { tension: 35, metros: 7, floja: 0 }
      for (let t = 0; t < 60; t += 1 / 30) {
        const r = pelea(s, 1 / 30, f(s.tension), Math.max(0, Math.sin(t * 1.7) * 0.7 + Math.sin(t * 4.3) * 0.4), 1, false)
        if (r !== 'sigue') return r
      }
      return 'sigue'
    }
    expect(lucha(() => true)).toBe('rompe')
    expect(lucha(() => false)).toBe('escapa')
    let on = true
    expect(lucha(t => (on = t > 75 ? false : t < 30 ? true : on))).toBe('fuera')
  })
  it('cebo y zona cambian lo que pica', () => {
    for (let c = 0; c < CEBOS.length; c++)
      for (let z = 0; z < ZONAS.length; z++) expect(reparto(false, c, z).reduce((a, b) => a + b)).toBeCloseTo(1)
    expect(reparto(false, 0, 2)[3]).toBeGreaterThan(0.25)
    expect(reparto(false, 2, 1)[2]).toBeGreaterThan(0.5)
    expect(reparto(false, 1, 0)[0]).toBeGreaterThan(0.5)
    let s = 5
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
      L = Array.from({ length: 400 }, () => sorteaEn(r, false, 2, 1))
    expect(L.filter(c => c.e === 2).length / 400).toBeCloseTo(reparto(false, 2, 1)[2], 1)
    expect(talla({ e: 2, kg: 5.5 })).toBeGreaterThan(talla({ e: 2, kg: 1 }))
  })
  it('la caña contraria al pez alivia el sedal', () => {
    expect(contra(1, 1, -1)).toBeLessThan(0.5)
    expect(contra(1, 1, 1)).toBeGreaterThan(1.5)
    expect(contra(1, 1, 0)).toBe(1)
  })
  it('pesos dentro de la especie y precio positivo', () => {
    let s = 3
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647
    const L = Array.from({ length: 200 }, () => sortea(r, true))
    expect(L.every(c => c.kg > 0 && c.kg <= 5.5)).toBe(true)
    expect(valor(L.slice(0, 5))).toBeGreaterThan(4)
  })
})
