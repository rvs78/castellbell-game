import { describe, expect, it } from 'vitest'
import { batazo, dispersion, elevacion, fuerza, impacto, rebota, salida, TIROS, vuela } from '../src/systems/balistica'
import { CAE } from '../src/systems/armas'

const T = TIROS.tirachinas
describe('balística', () => {
  it('cuanto más se estira la goma, más rápido sale y más daño hace', () => {
    const d = [0, 0.3, 0.6, 1.1].map(t => impacto(T, salida(T, fuerza(t, T.carga))))
    expect(d).toEqual([...d].sort((a, b) => a - b))
    expect(d[0]).toBeLessThan(5)
    expect(d[3]).toBeGreaterThanOrEqual(CAE)
    expect(fuerza(9, T.carga)).toBe(1)
  })
  it('cae por la gravedad y pierde velocidad al rebotar', () => {
    const p = { x: 0, y: 1.4, z: 0, vx: 0, vy: 0, vz: 20 }
    let t = 0
    while (p.y > 0) {
      vuela(p, 1 / 120)
      t += 1 / 120
    }
    expect(t).toBeCloseTo(Math.sqrt((2 * 1.4) / 9.8), 1)
    const antes = Math.hypot(p.vy, p.vz)
    rebota(p, 0, 1, 0, T.rebote)
    expect(p.vy).toBeGreaterThan(0)
    expect(Math.hypot(p.vy, p.vz)).toBeLessThan(antes)
  })
  it('la elevación calculada da en el blanco', () => {
    const a = elevacion(18, -0.4, 25)!,
      p = { x: 0, y: 0, z: 0, vx: 0, vy: Math.sin(a) * 25, vz: Math.cos(a) * 25 }
    while (p.z < 18) vuela(p, 1 / 240)
    expect(p.y).toBeCloseTo(-0.4, 0)
    expect(elevacion(200, 0, 20)).toBeNull()
  })
  it('el tomate apenas molesta y se queda donde cae', () => {
    expect(impacto(TIROS.tomaquet, 18)).toBeLessThan(10)
    expect(TIROS.tomaquet.rebote).toBe(0)
  })
  it('apuntar quieto afina y el bate cargado pega más', () => {
    expect(dispersion(false, 1, 0)).toBeLessThan(dispersion(false, 0, 0) / 4)
    expect(dispersion(true, 0, 3)).toBeGreaterThan(dispersion(true, 0, 0))
    expect(batazo(1)).toBeGreaterThan(batazo(0) * 2)
  })
})
