import { describe, expect, it } from 'vitest'
import { MODELS, Vehicle, modelo } from '../src/vehicles/vehicle'
import { FICHAS, construir, puesto } from '../src/vehicles/cars'
import type { WorldMap } from '../src/world/map'

const llano = { classAt: () => 7, deckAt: () => 0, ground: () => 0, collide: (x: number, z: number) => ({ x, z, hit: false }), inside: () => true, water: () => null } as unknown as WorldMap
const corre = (id: string, gas: number, s: number, cada: (v: Vehicle, t: number) => boolean | void = () => {}) => { const v = new Vehicle(modelo(id), '#fff'); for (let t = 0; t < s; t += 1 / 60) { v.fuel = 60; v.step(1 / 60, { gas, steer: 0, brake: false }, llano, []); if (cada(v, t)) break } return v }
const cien = (id: string) => { let q = 0; corre(id, 1, 40, (v, t) => { q = t; return v.v * 3.6 >= 100 }); return q }

describe('vehículos', () => {
  it('cada modelo se acerca a su velocidad máxima y no la supera', () => { for (const m of MODELS) { const k = corre(m.id, 1, 90).v * 3.6; expect(k, m.name).toBeLessThanOrEqual(m.kmh! + 1); expect(k, m.name).toBeGreaterThan(m.kmh! * .97) } })
  it('la aceleración ordena los coches como en la realidad', () => { const l = [...MODELS].sort((a, b) => a.cien! - b.cien!).map(m => cien(m.id)); expect([...l].sort((a, b) => a - b)).toEqual(l); expect(l[0]).toBeLessThan(3.5); expect(l.at(-1)).toBeGreaterThan(7) })
  it('todos van marcha atrás, más despacio que hacia delante', () => { for (const m of MODELS) { const v = corre(m.id, -1, 20); expect(v.v, m.name).toBeLessThan(-6); expect(-v.v, m.name).toBeLessThan(12); expect(v.marchaAtras).toBe(true) } })
  it('al frenar se para del todo', () => { const v = corre('cupra', 1, 8); for (let i = 0; i < 400; i++) v.step(1 / 60, { gas: 0, steer: 0, brake: true }, llano, []); expect(v.v).toBe(0) })
  it('las partidas antiguas conservan un coche equivalente', () => { expect(modelo('classic').id).toBe('kadett'); expect(modelo('llarga').id).toBe('proace'); expect(modelo('petit').id).toBe('ibiza') })
  it('solo hay un modelo escondido', () => expect(MODELS.filter(m => m.raro).map(m => m.id)).toEqual(['testarossa']))
  it('carrocerías sin vértices rotos, dentro de sus medidas y con el puesto de conducción a cubierto', () => {
    for (const [id, f] of Object.entries(FICHAS)) for (const det of [true, false]) {
      const g = construir(f, '#aabbcc', { det, wheels: true, livery: '' }), p = g.body.getAttribute('position'); for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) throw new Error(`${id}: vértice roto`)
      g.body.computeBoundingBox(); const b = g.body.boundingBox!; expect(b.max.z, id).toBeLessThan(f.L / 2 + .12); expect(b.min.z, id).toBeGreaterThan(-f.L / 2 - .15); expect(b.max.x, id).toBeLessThan(f.W / 2 + .25); expect(b.min.y, id).toBeGreaterThan(-.02); expect(g.body.index!.count / 3, id).toBeLessThan(det ? 17000 : 4000); expect(puesto(f).ojo[1], id).toBeLessThan(f.H - .1)
    }
  })
})
