import { describe, expect, it } from 'vitest'
import { enCurva, mutuo, cede, frenada, ocupa } from '../src/systems/trafico'

// x hacia el este, z hacia el sur; yaw 0 mira al sur y su derecha es el oeste
const sur = { x: 0, z: -10, yaw: 0, v: 5, hw: 6 }
describe('circulación', () => {
  it('entre calles iguales pasa quien viene por la derecha', () => {
    const oeste = { x: -10, z: 0, yaw: Math.PI / 2, v: 5, hw: 6 },
      este = { x: 10, z: 0, yaw: -Math.PI / 2, v: 5, hw: 6 }
    expect(cede(sur, oeste)).toBe(true)
    expect(cede(oeste, sur)).toBe(false)
    expect(cede(sur, este)).toBe(false)
    expect(cede(este, sur)).toBe(true)
  })
  it('la calle más ancha tiene preferencia venga por donde venga', () => {
    const este = { x: 10, z: 0, yaw: -Math.PI / 2, v: 5, hw: 9 }
    expect(cede(sur, este)).toBe(true)
    expect(cede(este, sur)).toBe(false)
  })
  it('no cede a quien viene de frente ni a quien va detrás', () => {
    expect(cede(sur, { ...sur, z: 10, yaw: Math.PI, hw: 9 })).toBe(false)
    expect(cede(sur, { ...sur, z: -16, hw: 9 })).toBe(false)
  })
  it('un paso está ocupado con alguien dentro o al borde, no con quien pasa por la acera', () => {
    const p = { x: 0, z: 0, nx: 1, nz: 0, l: 3 }
    expect(ocupa(p, 0, 0)).toBe(true)
    expect(ocupa(p, 3.8, 0.5)).toBe(true)
    expect(ocupa(p, 5, 0)).toBe(false)
    expect(ocupa(p, 0, 3)).toBe(false)
    expect(frenada(-1)).toBe(0)
  })
})

describe('bloqueo mutuo', () => {
  const v = (x: number, z: number, yaw: number) => ({ x, z, yaw })
  it('dos que se encuentran de frente o en ángulo se bloquean', () => {
    expect(mutuo(v(0, 0, 0), v(0, 5, Math.PI))).toBe(true)
    expect(mutuo(v(0, 0, 0), v(3, 3, -Math.PI / 2))).toBe(true)
  })
  it('una cola no es un bloqueo', () => expect(mutuo(v(0, 0, 0), v(0, 5, 0))).toBe(false))
})

it('frena antes de una esquina cerrada y no en una recta', () => {
  expect(enCurva(30, 0.1)).toBe(99)
  expect(enCurva(0, 1.57)).toBe(5)
  expect(enCurva(20, 1.57)).toBeGreaterThan(15)
})
