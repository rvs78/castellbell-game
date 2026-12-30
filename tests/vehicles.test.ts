import { describe, expect, it } from 'vitest'
import { MODELS, Vehicle, modelo } from '../src/vehicles/vehicle'
import { FICHAS, construir, puesto } from '../src/vehicles/cars'
import type { WorldMap } from '../src/world/map'

const llano = {
  classAt: () => 7,
  deckAt: () => 0,
  ground: () => 0,
  collide: (x: number, z: number) => ({ x, z, hit: false }),
  inside: () => true,
  water: () => null,
  enMata: () => false,
} as unknown as WorldMap
const corre = (id: string, gas: number, s: number, cada: (v: Vehicle, t: number) => boolean | void = () => {}) => {
  const v = new Vehicle(modelo(id), '#fff')
  for (let t = 0; t < s; t += 1 / 60) {
    v.fuel = 60
    v.step(1 / 60, { gas, steer: 0, brake: false }, llano, [])
    if (cada(v, t)) break
  }
  return v
}
const cien = (id: string) => {
  let q = 0
  corre(id, 1, 40, (v, t) => {
    q = t
    return v.v * 3.6 >= 100
  })
  return q
}

describe('vehículos', () => {
  it('las ruedas recorren la distancia real aunque la física subdivida el fotograma', () => {
    const v = new Vehicle(modelo('cupra'), '#fff')
    v.activate(true)
    v.v = 50
    v.step(0.05, { gas: 0, steer: 0, brake: false }, llano, [])
    v.place(llano, 1)
    for (const rueda of v.wheels) expect(rueda.rotation.x * v.m.wheel).toBeCloseTo(v.z, 6)
  })
  it('solo desliza la zaga al frenar en curva y recupera el agarre al soltar', () => {
    const v = new Vehicle(modelo('ibiza'), '#fff')
    v.v = 24
    const curva = { gas: 0, steer: 1, brake: false }
    v.step(0.25, curva, llano, [])
    expect(v.deriva).toBe(0)
    v.step(0.25, { ...curva, brake: true }, llano, [])
    expect(v.deriva).toBeGreaterThan(0.06)
    expect(v.deriva).toBeLessThanOrEqual(0.15)
    v.step(0.8, curva, llano, [])
    expect(v.deriva).toBeCloseTo(0, 3)
    v.set(0, 0, 0, llano)
    expect(v.deriva).toBe(0)
  })
  it('no inicia un derrape en marcha atrás, en una moto ni con las ruedas en el aire', () => {
    for (const [id, velocidad, altura] of [
      ['ibiza', -12, 0],
      ['vespa', 18, 0],
      ['ibiza', 20, 2],
    ] as const) {
      const v = new Vehicle(modelo(id), '#fff')
      v.v = velocidad
      v.y = altura
      v.vy = -altura
      v.step(0.1, { gas: 0, steer: 1, brake: true }, llano, [])
      expect(v.deriva).toBe(0)
    }
  })
  it('mantiene la aceleración con fotogramas de 50 ms y sujeta el coche en pendiente', () => {
    const v = new Vehicle(modelo('kadett'), '#fff')
    for (let i = 0; i < 40; i++) v.step(0.05, { gas: 1, steer: 0, brake: false }, llano, [])
    expect(v.v).toBeCloseTo(corre('kadett', 1, 1.999).v, 4)
    v.v = 0
    v.z = 0
    v.y = 0
    const cuesta = { ...llano, ground: (_x: number, z: number) => z * 0.3 } as unknown as WorldMap
    v.step(0.05, { gas: 0, steer: 0, brake: true }, cuesta, [])
    expect(Math.abs(v.v)).toBe(0)
  })
  it('cada modelo se acerca a su velocidad máxima y no la supera', () => {
    for (const m of MODELS) {
      const k = corre(m.id, 1, 90).v * 3.6
      expect(k, m.name).toBeLessThanOrEqual(m.kmh! + 1)
      expect(k, m.name).toBeGreaterThan(m.kmh! * 0.97)
    }
  })
  it('la aceleración ordena los coches como en la realidad', () => {
    const l = [...MODELS].sort((a, b) => a.cien! - b.cien!).map(m => cien(m.id))
    expect([...l].sort((a, b) => a - b)).toEqual(l)
    expect(l[0]).toBeLessThan(3.5)
    expect(l.at(-1)).toBeGreaterThan(7)
  })
  it('todos van marcha atrás, más despacio que hacia delante', () => {
    for (const m of MODELS) {
      const v = corre(m.id, -1, 20)
      expect(v.v, m.name).toBeLessThan(-6)
      expect(-v.v, m.name).toBeLessThan(12)
      expect(v.marchaAtras).toBe(true)
    }
  })
  it('el freno mantenido en D permite maniobrar sin acelerar como en R', () => {
    for (const id of ['kadett', 'cupra']) {
      const v = new Vehicle(modelo(id), '#fff')
      for (let i = 0; i < 60; i++) v.step(0.02, { gas: -1, steer: 0, brake: false, maniobra: true }, llano, [])
      expect(v.v * 3.6).toBeGreaterThanOrEqual(-5)
      expect(v.v * 3.6).toBeLessThanOrEqual(-1)
      v.step(1, { gas: -1, steer: 0, brake: false }, llano, [])
      expect(v.v * 3.6).toBeLessThan(-10)
    }
  })
  it('al frenar se para del todo', () => {
    const v = corre('cupra', 1, 8)
    for (let i = 0; i < 400; i++) v.step(1 / 60, { gas: 0, steer: 0, brake: true }, llano, [])
    expect(v.v).toBe(0)
  })
  it('las partidas antiguas conservan un coche equivalente', () => {
    expect(modelo('classic').id).toBe('kadett')
    expect(modelo('llarga').id).toBe('proace')
    expect(modelo('petit').id).toBe('ibiza')
  })
  it('solo hay un modelo escondido', () => expect(MODELS.filter(m => m.raro).map(m => m.id)).toEqual(['testarossa']))
  it('carrocerías sin vértices rotos, dentro de sus medidas y con el puesto de conducción a cubierto', () => {
    for (const [id, f] of Object.entries(FICHAS))
      for (const det of [true, false]) {
        const g = construir(f, '#aabbcc', { det, wheels: true, livery: '' }),
          p = g.body.getAttribute('position')
        for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) throw new Error(`${id}: vértice roto`)
        g.body.computeBoundingBox()
        const b = g.body.boundingBox!
        expect(b.max.z, id).toBeLessThan(f.L / 2 + 0.12)
        expect(b.min.z, id).toBeGreaterThan(-f.L / 2 - 0.15)
        expect(b.max.x, id).toBeLessThan(f.W / 2 + 0.25)
        expect(b.min.y, id).toBeGreaterThan(-0.02)
        expect(g.body.index!.count / 3, id).toBeLessThan(det ? 17000 : 4000)
        expect(puesto(f).ojo[1], id).toBeLessThan(f.H - 0.1)
      }
  })
})
