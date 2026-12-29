import { describe, expect, it } from 'vitest'
import { bebe, DURA, fuerza, pasa, vacias } from '../src/systems/copas'
import { slot } from '../src/systems/state'
import { Naves } from '../src/juegos/naves'
import { mueve, NIVELES, Saltos, type Cuerpo } from '../src/juegos/saltos'
import { premio } from '../src/juegos/recreativa'
import { cita, golpe, Marcador, vuela, type Bola } from '../src/juegos/padelReglas'
import { hueco, NIVELES as PADEL, Partido } from '../src/juegos/padelPartido'

const semilla = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
describe('cerveza', () => {
  it('la segunda avisa, la tercera emborracha dos minutos y luego se pasa', () => {
    const c = vacias()
    expect([bebe(c), bebe(c), bebe(c)]).toEqual(['nada', 'aviso', 'ebrio'])
    pasa(c, 5)
    expect(fuerza(c)).toBe(1)
    let t = 5
    while (!pasa(c, 1)) t++
    expect(t + 1).toBe(DURA)
    expect(fuerza(c)).toBe(0)
    expect(bebe(c)).toBe('nada')
  })
})
describe('tragaperras', () => {
  it('a la larga gana la máquina, pero no lo arrasa todo', () => {
    const r = semilla(7)
    let g = 0
    for (let i = 0; i < 60000; i++) g += slot(r).win
    expect(g / 60000).toBeGreaterThan(0.75)
    expect(g / 60000).toBeLessThan(1)
  })
})
describe('recreativas', () => {
  it('las naves se pueden vencer moviéndose y disparando', () => {
    const p = new Naves(semilla(5))
    let t = 0
    while (p.nivel < 2 && !p.fin && t < 120) {
      const v = p.bichos.filter(b => b.vivo).map(b => p.donde(b)[0]),
        o = v.reduce((a, x) => (Math.abs(x - p.x) < Math.abs(a - p.x) ? x : a), 999),
        peligro = p.fuego.find(f => f.y > 200 && Math.abs(f.x - p.x) < 14)
      p.paso(1 / 60, { x: peligro ? (peligro.x > p.x ? -1 : 1) : Math.sign(o - p.x), y: 0, a: true, pulsa: false, b: false, pulsaB: false })
      t += 1 / 60
    }
    expect(p.nivel).toBe(2)
    expect(p.puntos).toBeGreaterThan(300)
  })
  it('quieto y sin disparar se pierde', () => {
    const p = new Naves(semilla(5))
    for (let i = 0; i < 60 * 400 && !p.fin; i++) p.paso(1 / 60, { x: 0, y: 0, a: false, pulsa: false, b: false, pulsaB: false })
    expect(p.fin).toBe(true)
  })
  it.each(NIVELES.map((n, i) => [i + 1, n] as const))('el nivel %i de saltos se puede terminar', (_, n) => {
    // recorre todas las posturas alcanzables con la física real
    n.forEach(f => expect(f).toHaveLength(15))
    const metas = new Map<string, [number, number]>()
    let ini: Cuerpo | null = null
    n.forEach((f, j) =>
      [...f].forEach((q, i) => {
        if ('oP'.includes(q)) metas.set(`${q}${i},${j}`, [i * 16 + 8, (j + 1) * 16])
        if (q === 'J') ini = { x: i * 16 + 8, y: (j + 1) * 16, vx: 0, vy: 0, suelo: true }
      }),
    )
    const cola = [ini!] as Cuerpo[],
      visto = new Set<string>()
    while (cola.length) {
      const b = cola.pop()!
      for (const [k, [x, y]] of metas)
        if (Math.abs(x - b.x) < 8 && (k[0] === 'P' ? Math.abs(y - b.y) < 8 : Math.abs(y - 1 - b.y) < 11)) metas.delete(k)
      for (const d of [-1, 0, 1])
        for (const s of b.suelo ? [false, true] : [false]) {
          const q = { ...b }
          for (let i = 0; i < 4; i++) mueve(n, q, d, s && !i, 1 / 60)
          const c = `${Math.round(q.x / 3)},${Math.round(q.y / 3)},${Math.round(q.vy / 30)}`
          if (!visto.has(c)) {
            visto.add(c)
            cola.push(q)
          }
        }
    }
    expect([...metas.keys()]).toEqual([])
  })
  it('acabarse el tiempo quita vidas y los premios crecen', () => {
    const p = new Saltos()
    for (let i = 0; i < 60 * 200 && !p.fin; i++) p.paso(1 / 60, { x: 0, y: 0, a: false, pulsa: false, b: false, pulsaB: false })
    expect(p.vidas).toBe(0)
    expect([0, 400, 900, 5000].map(n => premio('naves', n))).toEqual([0, 2, 5, 12])
  })
})
describe('pádel', () => {
  const nueva = (): Bola => ({ x: -7, y: 1, z: 1, vx: 0, vy: 0, vz: 0, de: -1, botes: 0 }),
    hasta = (b: Bola) => {
      for (let i = 0; i < 2400; i++) {
        const r = vuela(b, 1 / 120)
        if (r) return r
      }
      return 0
    }
  it('un golpe normal pasa la red, bota dentro y, sin respuesta, gana quien pega', () => {
    for (const T of [0.62, 0.98, 1.95])
      for (const tz of [-4, 0, 4]) {
        const b = nueva()
        golpe(b, -1, 7, tz, T)
        let bote = false
        for (let i = 0; i < 400 && !bote; i++) {
          expect(vuela(b, 1 / 120)).toBe(0)
          bote = b.botes > 0
        }
        expect(b.x).toBeCloseTo(7, 0)
        expect(hasta(b)).toBe(-1)
      }
  })
  it('a la red o directa al cristal es punto del otro', () => {
    const b = nueva()
    Object.assign(b, { vx: 14, vy: 0 })
    expect(hasta(b)).toBe(1)
    const c = nueva()
    Object.assign(c, { vx: 24, vy: 5 })
    expect(hasta(c)).toBe(1)
  })
  it('siempre hay un punto de encuentro alcanzable tras el bote', () => {
    const b = nueva()
    golpe(b, -1, 7.5, -3, 0.98)
    const q = cita(b, 1, 6.5, 0, 4.3)!
    expect(q).not.toBeNull()
    expect(q.x).toBeGreaterThan(0)
    expect(q.t).toBeGreaterThan(0.5)
  })
  it('el saque debe botar en el cuadro cruzado', () => {
    for (const [tx, tz, falta] of [
      [5, -2, false],
      [8.5, -2, true],
      [5, 2, true],
    ] as const) {
      const b = nueva()
      golpe(b, -1, tx, tz, 1)
      b.cruz = -1
      let r = 0
      for (let i = 0; i < 400 && !r && !b.botes; i++) r = vuela(b, 1 / 120)
      expect(!!b.falta).toBe(falta)
      expect(r).toBe(falta ? 1 : 0)
    }
  })
  it('busca el hueco entre los rivales', () => {
    expect(hueco(-2.4, 2.4)).toBe(0)
    expect(hueco(0, 2.4)).toBe(-3.9)
  })
  it('jugar bien gana al nivel domingo y sufre en el campeonato', () => {
    const juega = (n: number, atento: number) => {
      let ganados = 0,
        largo = 0
      for (let k = 0; k < 14; k++) {
        const r = semilla(k * 77 + 5),
          p = new Partido(PADEL[n], false, r)
        let t = 0,
          listo = false
        for (; t < 1500 && p.fase !== 'fin'; t += 1 / 30) {
          const m = { x: 0, y: 0, a: false, pulsa: false, b: false, pulsaB: false },
            b = p.b,
            y = p.J[0]
          if (p.fase === 'saque') m.a = m.pulsa = p.f < 0.5
          else if (b.de > 0 && b.x < 0 && p.turno === 0 && Math.hypot(b.x - y.x, b.z - y.z) < 1.4) {
            if (!listo) {
              listo = true
              m.pulsa = r() < atento
            }
          } else listo = false
          p.paso(1 / 30, m)
        }
        expect(p.fase).toBe('fin')
        if (p.K.gana < 0) ganados++
        largo += t / 14
      }
      return [ganados / 14, largo]
    }
    const R = [juega(0, 0.95), juega(1, 0.95), juega(2, 0.95), juega(0, 0)]
    console.log(JSON.stringify(R))
    expect(R[0][0]).toBeGreaterThan(0.75)
    expect(R[2][0]).toBeLessThan(0.7)
    expect(R[2][0]).toBeGreaterThan(0.1)
    expect(R[3][0]).toBeLessThan(0.3)
  })
  it('punto de oro y tres juegos', () => {
    const k = new Marcador()
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 3; i++) {
        k.punto(-1)
        k.punto(1)
      }
      expect(k.texto).toBe('40 – 40')
      expect(k.punto(-1)).toBe(true)
    }
    expect(k.gana).toBe(-1)
    expect(k.juegos).toEqual([3, 0])
  })
})
