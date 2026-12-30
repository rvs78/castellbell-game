/** Monta las calles modeladas a mano (`calles/`) en un solo grupo. Añadir una calle no obliga a tocar este archivo. */
import * as THREE from 'three'
import { pintaPlazas, plazas } from './aparcamiento'
import { WorldMap, alero } from '../world/map'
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
  const medida = (i: number, dir: [number, number], muro: string, s = 0.1, alto?: number, agua?: number) => {
    const f = cara(i, dir, muro, s),
      b = map.buildings[i]
    MUROS[i].medida = true
    let techo = alero(b)
    if (b.m?.[4]) {
      // la cubierta puede llegar a la calle por encima del alero: vale el extremo más bajo del frente
      const [, cum, g, e, k] = b.m,
        c = Math.cos((g * Math.PI) / 180),
        n = Math.sin((g * Math.PI) / 180)
      techo = Math.max(
        techo,
        Math.min(
          ...[-1, 1].map(l => {
            const [x, z] = f.at((l * f.w) / 2, 0)
            return cum / 10 - (k / 100) * Math.abs((x - b.r[0]) * c + (z - b.r[1]) * n - e / 10)
          }),
        ),
      )
    }
    f.h = alto ?? b.y + techo - f.y
    if (alto || !b.m) {
      const e = Math.round((f.y + f.h - b.y) * 10)
      let fondo = 0
      for (let k = 0; k < b.r.length; k += 2) fondo = Math.max(fondo, (f.x - b.r[k]) * f.nx + (f.z - b.r[k + 1]) * f.nz)
      const eje = (f.x - (f.nx * fondo) / 2 - b.r[0]) * f.nx + (f.z - (f.nz * fondo) / 2 - b.r[1]) * f.nz
      b.m = agua
        ? [e, e + Math.round(fondo * 5 * agua), Math.round((Math.atan2(f.nz, f.nx) * 180) / Math.PI), Math.round(eje * 10), agua * 100]
        : [e, e, 0, 0, 0]
    }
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
    medida,
  }
  for (const calle of CALLES) {
    obra.zona()
    calle(obra)
  }

  // con todas las calles hechas ya se sabe dónde hay sitio para aparcar
  map.filas = plazas(map, seats)
  pintaPlazas(map, paint, () => obra.g, t, map.filas)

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
