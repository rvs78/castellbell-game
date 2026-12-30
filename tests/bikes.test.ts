import { describe, expect, it } from 'vitest'
import { BIKES, Vehicle, modelo } from '../src/vehicles/vehicle'
import { DOS, apoyos, montar } from '../src/vehicles/bikes'
import type { WorldMap } from '../src/world/map'

const mapa = (cuesta = 0, clase = 7) =>
  ({
    classAt: () => clase,
    deckAt: () => -99,
    ground: (_: number, z: number) => z * cuesta,
    collide: (x: number, z: number) => ({ x, z, hit: false }),
    inside: () => true,
    water: () => null,
    enMata: () => false,
  }) as unknown as WorldMap
const corre = (id: string, gas: number, s: number, m = mapa(), steer = 0, fuel = 60) => {
  const v = new Vehicle(modelo(id), '#fff')
  v.activate(true)
  v.fuel = fuel
  for (let t = 0; t < s; t += 1 / 60) v.step(1 / 60, { gas, steer, brake: false }, m, [])
  return v
}

describe('motos, bicicletas y patinetes', () => {
  it('cada uno alcanza su velocidad y no la pasa en llano', () => {
    for (const m of BIKES) {
      const k = corre(m.id, 1, 60).v * 3.6
      expect(k, m.name).toBeLessThanOrEqual(m.kmh! + 0.5)
      expect(k, m.name).toBeGreaterThan(m.kmh! * 0.96)
    }
  })
  it('reculan andando, sin marcha atrás de verdad', () => {
    for (const m of BIKES) {
      const v = corre(m.id, -1, 6).v
      expect(v, m.name).toBeLessThan(-0.6)
      expect(v, m.name).toBeGreaterThan(-1.6)
    }
  })
  it('se inclinan hacia el lado de la curva y se enderezan al salir', () => {
    const d = corre('sh', 1, 4, mapa(), 1),
      i = corre('sh', 1, 4, mapa(), -1)
    expect(d.roll).toBeGreaterThan(0.2)
    expect(i.roll).toBeLessThan(-0.2)
    for (let t = 0; t < 120; t++) d.step(1 / 60, { gas: 1, steer: 0, brake: false }, mapa(), [])
    expect(Math.abs(d.roll)).toBeLessThan(0.02)
  })
  it('en una cuesta del 10 % la eléctrica sube más deprisa que las demás bicis, y todas suben', () => {
    const l = ['electrica', 'mtb', 'carretera'].map(i => corre(i, 1, 30, mapa(0.1)).v)
    expect(l[0]).toBeGreaterThan(l[1])
    for (const v of l) expect(v).toBeGreaterThan(2)
  })
  it('por el campo rinden más la de montaña y la Senda', () => {
    const k = (i: string) => corre(i, 1, 40, mapa(0, 0)).v / modelo(i).max
    expect(k('mtb')).toBeGreaterThan(k('carretera') * 1.8)
    expect(k('senda')).toBeGreaterThan(k('vespa') * 1.5)
  })
  it('sin gasolina o batería no andan; las bicis no gastan', () => {
    expect(corre('patin', 1, 5, mapa(), 0, 0).v).toBe(0)
    expect(corre('mtb', 1, 5, mapa(), 0, 0).v).toBeGreaterThan(3)
    expect(corre('mtb', 1, 30).fuel).toBe(60)
    expect(corre('patin', 1, 30).fuel).toBeLessThan(59)
  })
  it('piezas sin vértices rotos, dentro de sus medidas y ligeras', () => {
    for (const [id, f] of Object.entries(DOS))
      for (const det of [true, false]) {
        const g = montar(f, '#aabbcc', det).todo,
          p = g.getAttribute('position')
        for (let i = 0; i < p.count * 3; i++) if (!Number.isFinite(p.array[i])) throw new Error(`${id}: vértice roto`)
        g.computeBoundingBox()
        const b = g.boundingBox!
        expect(b.min.y, id).toBeGreaterThan(-0.03)
        expect(b.max.z - b.min.z, id).toBeLessThan(f.L * 1.2)
        expect(b.max.x - b.min.x, id).toBeLessThan(f.W + 0.2)
        expect(g.index!.count / 3, id).toBeLessThan(det ? 11000 : 3400)
      }
  })
  it('manos y pies quedan al alcance de quien conduce', () => {
    for (const [id, f] of Object.entries(DOS))
      for (let a = 0; a < 6.3; a += 0.5) {
        const q = apoyos(f, 0.2, a)
        for (const p of q.pies) expect(p.distanceTo(q.cadera), id).toBeLessThan(1.02)
        for (const m of q.manos)
          expect(
            Math.hypot(
              m.x - 0.2 * Math.sign(m.x),
              m.y - q.cadera.y - 0.46 * Math.cos(f.torso),
              m.z - q.cadera.z - 0.46 * Math.sin(f.torso),
            ),
            id,
          ).toBeLessThan(0.72)
      }
  })
})
