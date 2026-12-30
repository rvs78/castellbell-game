import { describe, expect, it } from 'vitest'
import { SECTOR, siembra, TRONCO } from '../src/world/siembra'
import { DRIVE } from '../src/world/map'
import { mapa as m } from './mapa'

const S = SECTOR,
  L = [] as ReturnType<typeof siembra>
for (let i = Math.floor(m.x0 / S); i * S < m.x0 + m.nx * m.s; i++)
  for (let j = Math.floor(m.z0 / S); j * S < m.z0 + m.nz * m.s; j++) L.push(...siembra(m, i, j))

describe('árboles con tronco', () => {
  it('hay bosque y es siempre el mismo', () => {
    expect(L.length).toBeGreaterThan(5000)
    expect(siembra(m, 2, -3)).toEqual(siembra(m, 2, -3))
  })
  it('ninguno corta una calzada ni un sendero', () =>
    expect(L.filter(a => m.calzada(a.x, a.z) < TRONCO * a.s).map(a => [a.x | 0, a.z | 0])).toEqual([]))
  it('ninguno tapa la puerta de un lugar', () =>
    expect(m.places.filter(p => L.some(a => Math.hypot(a.x - p.x - p.nx * 1.2, a.z - p.z - p.nz * 1.2) < 1.1)).map(p => p.id)).toEqual([]))
  it('un tronco detiene lo que choca con él y deja pasar por encima y al lado', () => {
    const a = L.find(a => a.s > 1 && !m.blocked(a.x, a.z, 1.5, a.y + 0.6))!
    m.tronco(a.x, a.z, TRONCO * a.s, a.y + 2.4 * a.alto)
    const q = m.collide(a.x + 0.1, a.z, 0.8, a.y + 0.6)
    expect(q.hit).toBe(true)
    expect(Math.hypot(q.x - a.x, q.z - a.z)).toBeCloseTo(0.8 + TRONCO * a.s, 3)
    expect(m.blocked(a.x, a.z, 0.8, a.y + 6)).toBe(false)
    expect(m.blocked(a.x + 1.4, a.z, 0.8, a.y + 0.6)).toBe(false)
    expect(m.tapia(a.x, a.z, 0.8, a.y + 0.6)).toBe(false)
  })
})
describe('puentes con baranda', () => {
  it('las vías quedan libres y no se sale por los lados del Pont Vell', () => {
    const mal: string[] = []
    for (const r of m.roads)
      if (DRIVE.has(r.k))
        for (let i = 0; i + 5 < r.p.length; i += 3) {
          const y = r.p[i + 1] + 0.4
          if (r.b && m.blocked(r.p[i], r.p[i + 2], 1, y)) mal.push(`${r.n || r.k} ${r.p[i] | 0},${r.p[i + 2] | 0}`)
        }
    expect(mal).toEqual([])
    const v = m.roads.find(r => r.n === 'el Pont Vell' && r.b)!,
      k = Math.floor(v.p.length / 6) * 3,
      dx = v.p[k + 3] - v.p[k],
      dz = v.p[k + 5] - v.p[k + 2],
      l = Math.hypot(dx, dz)
    for (const e of [-1, 1])
      expect(m.blocked(v.p[k] + ((dz / l) * e * v.w) / 2, v.p[k + 2] - ((dx / l) * e * v.w) / 2, 0.6, v.p[k + 1] + 0.4)).toBe(true)
  })
})
