// @ts-expect-error los tipos de Node no se instalan: solo se usan en esta prueba
import { readFileSync } from 'node:fs'
// @ts-expect-error ídem
import { gunzipSync } from 'node:zlib'
import { plazas } from '../src/places/aparcamiento'
import { BAUMA } from '../src/places/ajustes'
import { FIJOS } from '../src/places/suelo'
import { describe, expect, it } from 'vitest'
import { ABAJO, ARRIBA, corriente, enMuro, TARIMA, ZONA } from '../src/places/azud'
import { cauce, RAPIDEZ } from '../src/world/rio'
import { WorldMap } from '../src/world/map'

const read = (n: string): ArrayBuffer => {
  const b = gunzipSync(readFileSync(`public/map/${n}.dat`))
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
const m = new WorldMap()
m.alturas = JSON.parse(new TextDecoder().decode(read('alturas')))
m.build(
  JSON.parse(new TextDecoder().decode(read('map'))),
  new Uint16Array(read('height')),
  new Uint8Array(read('class')),
  new Uint16Array(read('far')),
)
const door = (p: { x: number; z: number; nx: number; nz: number }) => ({ x: p.x + p.nx * 1.4, z: p.z + p.nz * 1.4 })
/** Distancia a la vía transitable más cercana, midiendo sobre el tramo. */
const street = (x: number, z: number) => {
  let b = 1e9
  for (const r of m.roads)
    if (r.k !== 'rail')
      for (let i = 0; i + 5 < r.p.length; i += 3) {
        const dx = r.p[i + 3] - r.p[i],
          dz = r.p[i + 5] - r.p[i + 2],
          t = Math.min(1, Math.max(0, ((x - r.p[i]) * dx + (z - r.p[i + 2]) * dz) / (dx * dx + dz * dz || 1)))
        b = Math.min(b, Math.hypot(x - r.p[i] - dx * t, z - r.p[i + 2] - dz * t))
      }
  return b
}

describe('mapa', () => {
  it('todos los lugares están dentro del área', () => expect(m.places.filter(p => !m.inside(p.x, p.z, 20)).map(p => p.id)).toEqual([]))
  it('las vallas siguen el término y dejan dentro todos los lugares', () => {
    m.terme = JSON.parse(new TextDecoder().decode(read('terme')))
    expect(m.places.filter(p => !m.inside(p.x, p.z, 40)).map(p => p.id)).toEqual([])
    // Monistrol, al suroeste, queda fuera; la estación de la Bauma, dentro
    expect(m.inside(-1000, 1300)).toBe(false)
    expect(m.enMapa(-1000, 1300)).toBe(true)
    // el margen crece un metro por metro al alejarse de la valla
    const [x, z] = m.dentro(-600, 900, 24)
    expect(m.margen(x, z)).toBeGreaterThanOrEqual(8)
    m.terme = []
  })
  // En la realidad la piscina queda dentro de su recinto y el castillo en lo alto del cerro, lejos de las vías cartografiadas.
  // El Caliu abre al fondo de su explanada de aparcamiento, a unos 22 m de la BP-1121.
  const FAR: Record<string, number> = { bauma: 25, padel: 40, futbol: 40, casa: 25, helipuerto: 65, piscina: 60, castell: 30, caliu: 25 }
  it('todos los lugares están a menos de 15 m de una calle, salvo los que no lo están en la realidad', () =>
    expect(m.places.filter(p => street(door(p).x, door(p).z) >= (FAR[p.id] ?? 15)).map(p => p.id)).toEqual([]))
  it('se llega andando desde La Cova hasta la puerta de cada lugar', () => {
    const S = 1.5,
      W = Math.ceil((m.nx * m.s) / S),
      H = Math.ceil((m.nz * m.s) / S),
      seen = new Uint8Array(W * H),
      c0 = door(m.place('lacova'))
    const ij = (x: number, z: number) => [Math.round((x - m.x0) / S), Math.round((z - m.z0) / S)]
    const q: [number, number, number][] = [[...ij(c0.x, c0.z), m.ground(c0.x, c0.z, 1e4)] as [number, number, number]]
    seen[q[0][1] * W + q[0][0]] = 1
    for (let k = 0; k < q.length; k++) {
      const [i, j, y] = q[k]
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = i + a,
          v = j + b,
          o = v * W + u
        if (u < 1 || v < 1 || u >= W - 1 || v >= H - 1 || seen[o]) continue
        const x = m.x0 + u * S,
          z = m.z0 + v * S,
          g = m.ground(x, z, y)
        if (Math.abs(g - y) > 2.4 || m.blocked(x, z, 0.35, g)) continue
        seen[o] = 1
        q.push([u, v, g])
      }
    }
    const near = (x: number, z: number) => {
      const [i, j] = ij(x, z)
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (seen[(j + b) * W + i + a]) return true
      return false
    }
    expect(m.places.filter(p => !near(door(p).x, door(p).z)).map(p => p.id)).toEqual([])
  }, 20000)
  it('ningún edificio flota', () =>
    expect(
      m.buildings.filter(b => {
        let lo = 1e9
        for (let i = 0; i < b.r.length; i += 2) lo = Math.min(lo, m.terrain(b.r[i], b.r[i + 1]))
        return b.lo > lo + 0.3
      }).length,
    ).toBe(0))
  it('las alturas medidas son creíbles', () => {
    expect(m.alturas.length).toBe(m.buildings.length)
    const q = m.alturas.filter(a => a !== 0)
    expect(q.length).toBeGreaterThan(1800)
    expect(q.filter(([a, c, , , k]) => a < 22 || c < a || c > 400 || (k === 0 ? c !== a : k < 12 || k > 80)).length).toBe(0)
    // el Ajuntament, de tres plantas, y una casa de dos
    expect((m.alturas[88] as number[])[0] / 10).toBeCloseTo(11.8, 0)
    expect((m.alturas[78] as number[])[0] / 10).toBeCloseTo(5.7, 0)
  })
  it('los bloques del Borràs siguen la cuesta aunque compartan el portal superior', () => {
    const bloques = m.buildings.filter(b => b.g === 334 && b.f === 4)
    expect(bloques).toHaveLength(5)
    expect(m.buildings[712].y - m.buildings[713].y).toBeGreaterThan(2)
    for (const b of bloques) {
      const cotas = Array.from({ length: b.r.length / 2 }, (_, k) => m.terrain(b.r[2 * k], b.r[2 * k + 1]))
      expect(b.y).toBeGreaterThanOrEqual(Math.min(...cotas))
      expect(b.y).toBeLessThanOrEqual(Math.max(...cotas))
    }
  })
  it('el patio de acceso queda abierto y los bloques siguen siendo sólidos', () => {
    expect(m.buildings[711].patio).toBe(true)
    for (const [x, z] of [
      [-458, -165],
      [-458, -167],
      [-458, -169],
    ])
      expect(m.blocked(x, z, 0.35, m.terrain(x, z))).toBe(false)
    expect(m.blocked(-445, -163, 0.35, m.terrain(-445, -163))).toBe(true)
  })
  it('la hilera de poniente conserva los cuerpos del Catastro en su parcela', () => {
    for (const [j, i] of [677, 682, 687, 692, 697].entries()) {
      const cuerpos = [i + 3, i, i + 1].map(k => m.buildings[k])
      expect(cuerpos.map(b => b.f)).toEqual([1, 3, 4])
      for (const b of cuerpos) {
        expect(b.g).toBe(322 + j)
        expect(b.r[0]).toBeGreaterThan(-460)
        expect(b.r[0]).toBeLessThan(-420)
      }
    }
  })
  it('El Refugi abre al porche de su esquina y la hilera ocre conserva sus porches abiertos', () => {
    const p = m.place('refugi')
    expect(Math.hypot(p.x + 538.9, p.z + 204.8)).toBeLessThan(1.5)
    expect(m.blocked(p.x + p.nx * 0.8, p.z + p.nz * 0.8, 0.35, m.terrain(p.x, p.z))).toBe(false)
    for (const i of [625, 634, 644, 1087]) expect(m.buildings[i].patio).toBe(true)
  })
  it('Riera, Peixos 92 y la tienda del final tienen la puerta libre', () => {
    const r = m.place('estanc'),
      p = m.place('peixos')
    expect(r.name).toBe('Riera')
    expect(Math.hypot(r.x - p.x, r.z - p.z)).toBeLessThan(26)
    for (const q of [r, p, m.place('queviures')])
      for (const d of [0.7, 1.2]) {
        const x = q.x + q.nx * d,
          z = q.z + q.nz * d
        expect(m.blocked(x, z, 0.35, m.terrain(x, z))).toBe(false)
      }
    // la furgoneta fija queda en la acera sur, a menos de diez metros de su tienda, y no invade el carril
    const [f] = FIJOS
    expect(Math.hypot(f.x - p.x, f.z - p.z)).toBeLessThan(10)
    expect(m.calzada(f.x, f.z, false)).toBeGreaterThan(-0.9)
  })
  it('la plaza de la Bauma es llana, con coches solo en su calle', () => {
    const p = m.place('bauma'),
      P = (u: number, v: number) => [p.x + p.nz * u + p.nx * v, p.z - p.nx * u + p.nz * v] as const
    for (const [u, v] of [
      [0, 2],
      [-3, 11],
      [5.5, 6],
      [-11, 3],
    ])
      expect(Math.abs(m.terrain(...P(u, v)) - BAUMA.y)).toBeLessThan(0.15)
    // el muro queda por encima de la ribera
    expect(m.terrain(...P(16, 6))).toBeLessThan(BAUMA.y - 2)
    const c = plazas(m, []).filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 40)
    expect(c.length).toBeGreaterThan(3)
    for (const q of c) expect((q.x - p.x) * p.nz - (q.z - p.z) * p.nx).toBeLessThan(-11.5)
  })
  it('el estanco de la Bauma abre a su calle, con la acera libre', () => {
    const p = m.place('calmisto')
    expect(p.kind).toBe('estanc')
    expect(m.nearestRoad(p.x + p.nx * 4, p.z + p.nz * 4).n).toBe('Carrer de la Bauma')
    for (const d of [0.7, 1.2, 1.8]) {
      const x = p.x + p.nx * d,
        z = p.z + p.nz * d
      expect(m.blocked(x, z, 0.35, m.terrain(x, z))).toBe(false)
    }
  })
  it('la terraza de El Refugi y la pista cubierta están fuera de la calzada', () => {
    for (const x of [-520, -516, -512]) for (const z of [-210.6, -207.4]) expect(m.calzada(x, z, false)).toBeGreaterThan(0)
  })
  it('las pistas de pádel están en la terraza del tenis y se llega a pie', () => {
    const p = m.places.find(q => q.id === 'padel')!
    expect(Math.hypot(p.x + 51, p.z + 313.7)).toBeLessThan(9)
    expect(m.terrain(-51, -313.7)).toBeCloseTo(m.terrain(-67.5, -319.7), 1)
    expect(m.blocked(p.x + p.nx, p.z + p.nz, 0.35, m.terrain(p.x + p.nx, p.z + p.nz))).toBe(false)
  })
  it('hay coches aparcados en sus calles, sin tapar puertas ni invadir el carril', () => {
    const P = plazas(m, []),
      n: Record<string, number> = {}
    for (const q of P) {
      const r = m.nearestRoad(q.x, q.z)
      n[r.n!] = (n[r.n!] ?? 0) + 1
      // el flanco del coche deja libres los 1,7 m por donde circula el tráfico, más medio coche
      expect(r.d).toBeGreaterThan(1.7 + 0.9)
      for (const p of m.places) if (!p.open) expect(Math.hypot(q.x - p.x - p.nx * 1.5, q.z - p.z - p.nz * 1.5)).toBeGreaterThan(2)
    }
    expect(n['Carrer de Joaquim Borràs']).toBeGreaterThan(80)
    expect(n['Avinguda de Catalunya']).toBeGreaterThan(20)
  })
  it('Super Castellbell hace esquina con Joan Valls', () => {
    const p = m.place('queviures'),
      v = m.roads.find(r => r.n === 'Carrer de Joan Valls')!
    expect(Math.min(...Array.from({ length: v.p.length / 3 }, (_, i) => Math.hypot(v.p[i * 3] - p.x, v.p[i * 3 + 2] - p.z)))).toBeLessThan(
      14,
    )
  })
  it('la fachada de la iglesia de la Bauma mira a la plaza y se llega a pie', () => {
    const p = m.place('bauma'),
      d = door(p)
    expect(p.nx * 0.693 + p.nz * -0.721).toBeGreaterThan(0.95)
    expect(m.blocked(d.x, d.z, 0.35, m.terrain(d.x, d.z))).toBe(false)
  })
  it('el río siempre desciende', () => {
    const l = m.raw.water.lev
    for (let i = 1; i < l.length; i++) expect(l[i]).toBeLessThanOrEqual(l[i - 1])
  })
  it('la piscina tiene profundidad', () => {
    const p = m.raw.pools.find(p => p.n)!,
      x = (p.r[0] + p.r[4]) / 2,
      z = (p.r[1] + p.r[5]) / 2
    expect(m.water(x, z)! - m.ground(x, z, 1e4)).toBeGreaterThan(1.5)
  })
})

describe('azud del Borràs', () => {
  const f = m.fino!
  it('separa el remanso del cauce y deja los dos con agua', () => {
    expect(m.water(205, 195)).toBe(ARRIBA)
    expect(m.water(240, 210)).toBe(ABAJO)
    // aguas abajo, el río sigue al mismo nivel y sin escalón
    expect(Math.abs(m.water(318, 241)! - m.water(323, 242)!)).toBeLessThan(0.05)
  })
  it('se cruza el río andando por el muro, sin escalones', () => {
    let antes = NaN
    for (let s = 3; s < 120; s += 0.5) {
      const q = enMuro(s),
        y = m.ground(q.x, q.z, 131.5)
      expect(y).toBeGreaterThan(130.1)
      expect(m.blocked(q.x, q.z, 0.3, y)).toBeFalsy()
      if (antes === antes) expect(Math.abs(y - antes)).toBeLessThan(0.35)
      antes = y
    }
  })
  it('enlaza con el terreno de 4 m sin grietas y respeta la pista', () => {
    for (let k = 0; k <= 132; k += 3)
      for (const [x, z, a, b] of [
        [184, 160 + k, -1, 0],
        [320, 160 + k, 1, 0],
        [184 + k, 160, 0, -1],
        [184 + k, 292, 0, 1],
      ])
        expect(Math.abs(m.terrain(x + a * 0.05, z + b * 0.05) - m.terrain(x - a * 0.05, z - b * 0.05))).toBeLessThan(0.25)
    for (let x = ZONA[0]; x < ZONA[2]; x += 4)
      for (let z = ZONA[1]; z < ZONA[3]; z += 4)
        if (m.classAt(x, z) === 8) expect(Math.abs(m.terrain(x, z) - f.base(x, z))).toBeLessThan(0.3)
  })
  it('la tarima se pisa, la barandilla no se atraviesa y el suelo no asoma', () => {
    const t = TARIMA
    for (let x = t.x - t.hx + 0.2; x < t.x + t.hx; x += 0.5)
      for (let z = t.z - t.hz + 0.3; z < t.z + t.hz; z += 0.5) {
        expect(m.ground(x, z, t.y + 0.5)).toBeCloseTo(t.y, 2)
        expect(f.y(x, z)).toBeLessThan(t.y - 0.05)
      }
    expect(m.blocked(t.x, t.z - t.hz, 0.3, t.y)).toBeTruthy()
    expect(m.blocked(t.x, t.z, 0.3, t.y)).toBeFalsy()
  })
  it('la corriente va hacia el salto y se aleja de él', () => {
    const [ux, uz] = corriente(f, 222, 225),
      q = enMuro(63),
      [vx, vz, e] = corriente(f, q.x + q.nx * 3, q.z + q.nz * 3)
    expect(ux * q.nx + uz * q.nz).toBeGreaterThan(0)
    expect(vx * q.nx + vz * q.nz).toBeGreaterThan(0.5)
    expect(e).toBeGreaterThan(0.5)
  })
})

describe('corriente del río', () => {
  const c = cauce(m),
    en = (x: number, z: number) => {
      const o = (Math.round((z - c.z0) / 4) * c.W + Math.round((x - c.x0) / 4)) * 4
      return { vx: ((c.d[o] - 128) / 127) * RAPIDEZ, vz: ((c.d[o + 1] - 128) / 127) * RAPIDEZ, espuma: c.d[o + 2] / 255, hondo: c.d[o + 3] }
    }
  it('va siempre aguas abajo', () => {
    const { line, lev } = m.raw.water
    let mal = 0,
      n = 0
    for (let i = 5; i < lev.length - 5; i++) {
      const x = line[i * 2],
        z = line[i * 2 + 1],
        q = en(x, z)
      if (!m.enMapa(x, z, 20) || m.fino?.en(x, z) || m.classAt(x, z) !== 4) continue
      n++
      if (q.vx * (line[i * 2 + 6] - line[i * 2 - 6]) + q.vz * (line[i * 2 + 7] - line[i * 2 - 5]) <= 0) mal++
    }
    expect(n).toBeGreaterThan(400)
    expect(mal / n).toBeLessThan(0.02)
  })
  it('corre y hace espuma en los rápidos, y se remansa en lo llano', () => {
    const rapido = en(-862, -222),
      llano = en(-676, -1002)
    expect(Math.hypot(rapido.vx, rapido.vz)).toBeGreaterThan(1)
    expect(rapido.espuma).toBeGreaterThan(0.2)
    expect(Math.hypot(llano.vx, llano.vz)).toBeLessThan(0.45)
    expect(llano.espuma).toBe(0)
  })
  it('empalma con el azud sin saltos', () => {
    const a = en(180, 236),
      b = en(188, 236)
    expect(Math.hypot(a.vx - b.vx, a.vz - b.vz)).toBeLessThan(0.25)
  })
})
