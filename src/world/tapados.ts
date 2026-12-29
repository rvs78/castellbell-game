/** No dibuja a personas y vehículos que quedan del todo detrás de un edificio o de una loma. Solo cambia la imagen: el juego los sigue moviendo. */
import type * as THREE from 'three'
import type { WorldMap } from './map'
import { vista } from './refuerzos'

export interface Bulto {
  root: THREE.Object3D
  x: number
  y: number
  z: number
  /** Semianchura y altura que deben quedar tapadas. */ r: number
  h: number
}
/** Se ve si llega la vista a su centro o a alguno de sus lados, con margen para quien está a punto de asomar. */
export function asoma(m: WorldMap, c: { x: number; y: number; z: number }, b: Bulto) {
  const dx = b.x - c.x,
    dz = b.z - c.z,
    l = Math.hypot(dx, dz)
  if (l < 25) return true
  for (const s of [0, 1, -1]) if (vista(m, c.x, c.y, c.z, b.x - (dz / l) * s * b.r, b.y + b.h, b.z + (dx / l) * s * b.r)) return true
  return false
}
export class Tapados {
  private no = new WeakSet<THREE.Object3D>()
  private i = 0
  private fuera: THREE.Object3D[] = []
  constructor(private map: WorldMap) {}
  /** Antes de dibujar. Revisa unos pocos en cada imagen, por turnos. */
  oculta(c: THREE.Vector3, L: Bulto[]) {
    for (let k = 0; k < Math.min(5, L.length); k++) {
      const b = L[this.i++ % L.length]
      asoma(this.map, c, b) ? this.no.delete(b.root) : this.no.add(b.root)
    }
    for (const b of L)
      if (b.root.visible && this.no.has(b.root) && Math.hypot(b.x - c.x, b.z - c.z) > 25) {
        b.root.visible = false
        this.fuera.push(b.root)
      }
  }
  /** Después de dibujar: todo vuelve a estar como lo dejó el juego. */
  devuelve() {
    for (const o of this.fuera) o.visible = true
    this.fuera.length = 0
  }
}
