import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { complementos } from '../src/player/complementos'
import { PIEZAS } from '../src/player/wardrobe'
import type { Look } from '../src/player/avatar'

/** Triángulos de un aspecto sobre un esqueleto mínimo. */
function cuenta(l: Partial<Look>) {
  const bones = new Map<string, THREE.Object3D>()
  for (const b of ['Head', 'Neck', 'Spine1', 'Spine2', 'Pelvis', 'L_Hand', 'L_Forearm']) bones.set(b, new THREE.Bone())
  bones.get('L_Hand')!.position.set(0, -0.25, 0)
  const C = { dim: { top: 0.19, wide: 0.08, back: -0.1, front: 0.1, eye: [0, 0.07, 0.08], ipd: 0.062 } }
  complementos(
    l as Look,
    C as unknown as Parameters<typeof complementos>[1],
    bones,
    () => new THREE.Quaternion(),
    [],
    0,
    false,
    () => 0.12,
  )
  let n = 0
  for (const b of bones.values())
    for (const m of b.children as THREE.Mesh[]) {
      const g = m.geometry
      g.computeBoundingSphere()
      expect(Number.isFinite(g.boundingSphere!.radius)).toBe(true)
      n += (g.index?.count ?? g.getAttribute('position').count) / 3
    }
  return n
}
describe('complementos', () => {
  for (const k of ['gafas', 'gorro', 'bolso', 'extra'] as const)
    PIEZAS[k].forEach((nombre: string, i: number) => {
      if (i)
        it(`${nombre}: se dibuja y no pasa de 2.500 triángulos`, () => {
          const n = cuenta({ [k]: i })
          expect(n).toBeGreaterThan(60)
          expect(n).toBeLessThan(2500)
        })
    })
})
