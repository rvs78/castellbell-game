import { describe, expect, it } from 'vitest'
import {
  AGUA,
  ARCOS,
  ESCALERAS,
  FONDO,
  MEDIO,
  PILAS,
  TRAMOS,
  ejePuente,
  extremos,
  muelles,
  mundo,
  orilla,
  rasante,
} from '../src/places/bures'
import { mapa as m } from './mapa'

const canal = m.canal!,
  eje: [number, number][] = []
for (const t of TRAMOS) {
  const [a, b] = extremos(t)
  for (let u = a + 1; u < b; u += 2) eje.push(mundo(t, u, (orilla(t.n, u) + orilla(t.o, u)) / 2))
}

describe('canal del Burés', () => {
  it('lleva agua en todo el tramo descubierto, con su propio nivel', () => {
    for (const [x, z] of eje) {
      expect(m.water(x, z)).toBe(AGUA)
      expect(m.terrain(x, z)).toBe(FONDO)
    }
    // el río de al lado conserva el suyo
    expect(m.waterLevelAt(-450, -1285)!).toBeLessThan(139)
  })
  it('no pisa edificios ni vías', () => {
    const mal: string[] = []
    m.buildings.forEach((b, i) => {
      if (b.patio) return
      for (let k = 0; k < b.r.length; k += 2) if (canal.borde(b.r[k], b.r[k + 1]) < 0) mal.push('edificio ' + i)
    })
    for (const r of m.roads)
      if (!r.b && r.k !== 'rail')
        for (let i = 0; i < r.p.length; i += 3)
          if (canal.borde(r.p[i], r.p[i + 2]) < r.w / 2 + 0.6) mal.push(`${r.k} ${r.p[i] | 0},${r.p[i + 2] | 0}`)
    expect(mal).toEqual([])
  })
  it('nadie cae por descuido: a pie de orilla siempre hay muro, salvo en las escaleras', () => {
    const abierto = muelles(m).filter(
      q =>
        q.barrera >= 0 &&
        !m.blocked((q.a[0] + q.b[0]) / 2 + q.n[0] * 0.2, (q.a[1] + q.b[1]) / 2 + q.n[1] * 0.2, 0.3, Math.min(q.suelo, q.y - 0.2) + 0.1),
    )
    expect(abierto.map(q => [q.t, q.u | 0, q.barrera])).toEqual([])
  })
  it('cada escalera baja del muelle al agua sin saltos', () => {
    expect(canal.rellanos).toHaveLength(ESCALERAS.length)
    for (const y of canal.rellanos) expect(y).toBeGreaterThan(AGUA + 0.3)
  })
  it('no hay árboles en el agua', () => {
    const T = m.orto.trees
    for (let i = 0; i < T.length; i += 3) expect(canal.dentro(T[i], T[i + 1])).toBe(false)
  })
})
describe('Pont Vell', () => {
  const v = m.roads.find(r => r.n === 'el Pont Vell' && r.b)!,
    E = ejePuente(v.p)
  it('tiene cuatro arcos distintos y el mayor queda bajo el punto más alto, descentrado', () => {
    expect(new Set(ARCOS.map(a => a.r)).size).toBe(4)
    const mayor = ARCOS.reduce((a, b) => (b.r > a.r ? b : a))
    let alto = 0
    for (let s = 0; s < E.l; s++) if (rasante(s) > rasante(alto)) alto = s
    expect(Math.abs(alto - mayor.c)).toBeLessThan(2)
    expect(Math.abs(alto - E.l / 2)).toBeGreaterThan(8)
    // entre arco y arco cabe su pila
    PILAS.forEach((p, i) => {
      expect(ARCOS[i].c + ARCOS[i].r).toBeCloseTo(p.c - p.w / 2, 0)
      expect(ARCOS[i + 1].c - ARCOS[i + 1].r).toBeCloseTo(p.c + p.w / 2, 0)
    })
  })
  it('se pasa por encima de punta a punta y enlaza con los caminos', () => {
    let y = v.p[1]
    for (let s = 0; s < E.l; s += 0.25) {
      const [x, z] = E.en(s, 0),
        g = m.ground(x, z, y)
      expect(Math.abs(g - y)).toBeLessThan(0.35)
      expect(Math.abs(g - rasante(s))).toBeLessThan(0.35)
      y = g
    }
    const sigue = m.roads.find(r => !r.b && Math.hypot(r.p[0] - v.p[v.p.length - 3], r.p[2] - v.p[v.p.length - 1]) < 1)!
    for (let i = 0; i + 5 < sigue.p.length; i += 3)
      for (let k = 0; k < 1; k += 0.05) {
        const g = m.ground(sigue.p[i] + (sigue.p[i + 3] - sigue.p[i]) * k, sigue.p[i + 2] + (sigue.p[i + 5] - sigue.p[i + 2]) * k, y)
        expect(Math.abs(g - y)).toBeLessThan(0.35)
        y = g
      }
  })
  it('bajo cada arco hay paso y las pilas no se atraviesan', () => {
    for (const a of ARCOS) {
      const [x, z] = E.en(a.c, 0),
        y = m.terrain(x, z)
      expect(m.blocked(x, z, 0.4, y + 0.4)).toBe(false)
      expect(a.y + a.r - y).toBeGreaterThan(2.6)
    }
    for (const p of PILAS) {
      const [x, z] = E.en(p.c, MEDIO + p.vuelo * 0.3)
      expect(m.blocked(...E.en(p.c, 0), 0.4, m.terrain(...E.en(p.c, 0)) + 0.4)).toBe(true)
      expect(m.blocked(x, z, 0.4, m.terrain(x, z) + 0.4)).toBe(true)
    }
  })
})
