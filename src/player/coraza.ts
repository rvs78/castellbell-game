/** Piezas de la armadura: diseño propio, con hombreras en sierra como el perfil de Montserrat. Cada pieza cuelga de su hueso. */
import * as THREE from 'three'
import { Geo } from '../world/geo'

const TINTA = '#16364a',
  PIEDRA = '#c9c1ad',
  JUNTA = '#1b1f23',
  LUZ = '#ffc247',
  PI = 2,
  PA = 1
/** Hueso, altura en reposo del maniquí y separación lateral. */
export const HUESOS: Record<string, [number, number]> = {
  Pelvis: [0.98, 0],
  Spine2: [1.3, 0],
  Head: [1.6, 0],
  L_UpperArm: [1.45, 0.22],
  R_UpperArm: [1.45, -0.22],
  L_Forearm: [1.17, 0.24],
  R_Forearm: [1.17, -0.24],
  L_Thigh: [0.93, 0.1],
  R_Thigh: [0.93, -0.1],
  L_Calf: [0.5, 0.11],
  R_Calf: [0.5, -0.11],
}
const oval = (G: Geo, l: number, c: string, rx: number, ry: number, rz: number, x: number, y: number, z: number) => {
  G.layer = l
  G.add(new THREE.SphereGeometry(1, 18, 12).scale(rx, ry, rz), c, new THREE.Matrix4().setPosition(x, y, z))
}
const tubo = (G: Geo, l: number, c: string, r0: number, r1: number, h: number, y: number, z = 0) => {
  G.layer = l
  G.add(new THREE.CylinderGeometry(r0, r1, h, 16, 2), c, new THREE.Matrix4().setPosition(0, y, z))
}
/** Chapa y partes que brillan de una pieza. */
export function pieza(h: string): [THREE.BufferGeometry, THREE.BufferGeometry | null] {
  const G = new Geo(),
    B = new Geo(),
    s = h[0] === 'R' ? -1 : 1
  if (h === 'Head') {
    oval(G, PA, TINTA, 0.15, 0.19, 0.175, 0, 0.085, 0.012)
    oval(G, PA, PIEDRA, 0.118, 0.1, 0.12, 0, -0.015, 0.07)
    G.layer = PI
    G.box(0.045, 0.13, 0.3, 0, 0.245, -0.01, PIEDRA, 0, 0, -0.1)
    for (const e of [-1, 1]) {
      G.add(
        new THREE.CylinderGeometry(0.052, 0.06, 0.05, 14).rotateZ(Math.PI / 2),
        JUNTA,
        new THREE.Matrix4().setPosition(e * 0.148, 0.07, 0),
      )
    }
    B.add(
      new THREE.CylinderGeometry(0.166, 0.166, 0.036, 20, 1, true, -1.02, 2.04).scale(0.93, 1, 1.12),
      LUZ,
      new THREE.Matrix4().setPosition(0, 0.1, 0.012),
    )
  } else if (h === 'Spine2') {
    oval(G, PA, TINTA, 0.255, 0.25, 0.205, 0, -0.03, 0.015)
    oval(G, PA, PIEDRA, 0.165, 0.14, 0.07, 0, 0.035, 0.175)
    G.layer = PI
    G.add(new THREE.CylinderGeometry(0.225, 0.22, 0.3, 20).scale(1, 1, 1), JUNTA, new THREE.Matrix4().setPosition(0, -0.27, 0.005))
    G.layer = PI
    G.layer = PA
    for (const y of [-0.21, -0.28, -0.35])
      G.add(new THREE.CylinderGeometry(0.24, 0.234, 0.045, 20).scale(1, 1, 1), TINTA, new THREE.Matrix4().setPosition(0, y, 0.005))
    // mochila con dos toberas y rombo de luz al pecho
    G.box(0.27, 0.32, 0.12, 0, 0.01, -0.19, JUNTA)
    for (const e of [-1, 1]) {
      G.layer = PA
      G.add(new THREE.CylinderGeometry(0.055, 0.075, 0.34, 14), PIEDRA, new THREE.Matrix4().setPosition(e * 0.13, -0.02, -0.23))
      B.add(new THREE.CylinderGeometry(0.05, 0.058, 0.02, 14), LUZ, new THREE.Matrix4().setPosition(e * 0.13, -0.2, -0.23))
    }
    B.add(new THREE.OctahedronGeometry(0.036).scale(1.5, 0.8, 0.5), LUZ, new THREE.Matrix4().setPosition(0, 0.045, 0.25))
  } else if (h === 'Pelvis') {
    oval(G, PI, JUNTA, 0.215, 0.16, 0.185, 0, -0.01, 0)
    G.layer = PA
    G.add(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20), PIEDRA, new THREE.Matrix4().setPosition(0, 0.08, 0))
    G.box(0.13, 0.17, 0.03, 0, -0.05, 0.19, TINTA, 0, 0, 0.15)
    for (const e of [-1, 1]) G.box(0.03, 0.16, 0.17, e * 0.225, -0.04, 0, TINTA, 0, 0, 0, e * 0.16)
  } else if (h.endsWith('UpperArm')) {
    tubo(G, PI, JUNTA, 0.08, 0.074, 0.26, -0.14)
    oval(G, PA, TINTA, 0.105, 0.095, 0.115, s * 0.02, -0.005, 0)
    G.layer = PA
    for (let i = 0; i < 4; i++)
      G.add(
        new THREE.ConeGeometry(0.03, 0.09 + (i % 2) * 0.035, 7),
        PIEDRA,
        new THREE.Matrix4().setPosition(s * 0.035, 0.1 + (i % 2) * 0.014, -0.066 + i * 0.044),
      )
    tubo(G, PA, PIEDRA, 0.087, 0.083, 0.1, -0.17)
  } else if (h.endsWith('Forearm')) {
    tubo(G, PA, TINTA, 0.076, 0.07, 0.22, -0.125)
    tubo(G, PA, PIEDRA, 0.08, 0.08, 0.035, -0.03)
    G.layer = PI
    G.box(0.045, 0.16, 0.05, s * 0.068, -0.13, 0, JUNTA)
    B.box(0.012, 0.12, 0.018, s * 0.096, -0.13, 0, LUZ)
    oval(G, PI, JUNTA, 0.046, 0.062, 0.05, 0, -0.28, 0.01)
  } else if (h.endsWith('Thigh')) {
    tubo(G, PI, JUNTA, 0.125, 0.1, 0.38, -0.2)
    G.layer = PA
    G.add(new THREE.CylinderGeometry(0.137, 0.113, 0.27, 18), TINTA, new THREE.Matrix4().setPosition(0, -0.18, 0.006))
    oval(G, PA, PIEDRA, 0.08, 0.085, 0.07, 0, -0.42, 0.06)
  } else {
    tubo(G, PA, TINTA, 0.098, 0.085, 0.31, -0.2)
    G.layer = PA
    G.box(0.05, 0.25, 0.03, 0, -0.19, 0.098, PIEDRA, 0, 0, 0.05)
    G.box(0.125, 0.1, 0.29, 0, -0.43, 0.055, PIEDRA)
    G.layer = PI
    G.box(0.13, 0.035, 0.3, 0, -0.482, 0.055, JUNTA)
    B.box(0.026, 0.1, 0.012, s * 0.094, -0.2, 0, LUZ)
  }
  return [G.build(), B.n ? B.build() : null]
}
export const brillo = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
