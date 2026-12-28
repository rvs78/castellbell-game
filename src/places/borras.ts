/** Monta las calles modeladas a mano (`calles/`) en un solo grupo. Añadir una calle no obliga a tocar este archivo. */
import * as THREE from 'three'
import { WorldMap } from '../world/map'
import { Geo } from '../world/geo'
import { solid } from '../world/surface'
import { night } from '../world/town'
import { calle, frente } from './ajustes'
import type { Seat } from './exterior'
import { Rotulos, Fachada } from './fachada'
import { CALLES } from './calles'
import { MUROS, type Obra } from './calles/comun'

export function buildBorras(map: WorldMap, seats: Seat[]) {
  const zonas: Geo[] = [],
    laminas: Rotulos[] = [],
    group = new THREE.Group(),
    C = calle(map),
    paint = new Geo(),
    rotulos = (alto?: number) => {
      const r = new Rotulos(alto)
      laminas.push(r)
      return r
    },
    t = rotulos()
  const cara = (i: number, dir: [number, number], muro: string, s = 0.1, y?: number) => {
    const q = frente(map, i, dir),
      b = map.buildings[i],
      y0 = y ?? map.terrain(q.x + q.nx * 0.8, q.z + q.nz * 0.8) + 0.1
    MUROS[i] = { c: muro, s, n: [q.nx, q.nz] }
    const f = new Fachada(obra.g, t, q.x, y0, q.z, q.nx, q.nz, q.w, b.y + b.f * 3 + (b.f > 1 ? 0.2 : -0.2) - y0)
    return f
  }
  const obra: Obra = {
    map,
    seats,
    bins: [],
    group,
    get g() {
      return zonas[zonas.length - 1]
    },
    zona: () => void zonas.push(new Geo()),
    t,
    rotulos,
    paint,
    C,
    P: C.p,
    cara,
  }
  for (const calle of CALLES) {
    obra.zona()
    calle(obra)
  }

  for (const q of zonas) {
    const m = new THREE.Mesh(q.build(), solid)
    m.name = 'borras'
    m.castShadow = m.receiveShadow = true
    m.matrixAutoUpdate = false
    m.geometry.computeBoundingSphere()
    group.add(m)
  }
  const carteles = laminas.map(r => {
    const m = r.build()
    m.receiveShadow = true
    m.renderOrder = 2
    return m
  })
  const pm = new THREE.Mesh(
    paint.build(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -7,
      polygonOffsetUnits: -14,
    }),
  )
  pm.renderOrder = 2
  pm.receiveShadow = true
  group.add(...carteles, pm)
  return {
    group,
    bins: obra.bins,
    tris: zonas.map(q => q.idx.length / 3),
    noche: () => {
      for (const q of carteles) (q.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.05 + night.value * 0.35
    },
  }
}
