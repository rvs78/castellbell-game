/** Piezas de la armadura: diseño propio, con hombreras en sierra como el perfil de Montserrat. Cada pieza cuelga de su hueso. */
import * as THREE from 'three'
import { Geo } from '../world/geo'

const TINTA = '#16364a', PIEDRA = '#c9c1ad', JUNTA = '#1b1f23', LUZ = '#ffc247', PI = 2, PA = 1
/** Hueso, altura en reposo del maniquí y separación lateral. */
export const HUESOS: Record<string, [number, number]> = { Pelvis: [.98, 0], Spine2: [1.3, 0], Head: [1.6, 0], L_UpperArm: [1.45, .22], R_UpperArm: [1.45, -.22], L_Forearm: [1.17, .24], R_Forearm: [1.17, -.24], L_Thigh: [.93, .1], R_Thigh: [.93, -.1], L_Calf: [.5, .11], R_Calf: [.5, -.11] }
const oval = (G: Geo, l: number, c: string, rx: number, ry: number, rz: number, x: number, y: number, z: number) => { G.layer = l; G.add(new THREE.SphereGeometry(1, 18, 12).scale(rx, ry, rz), c, new THREE.Matrix4().setPosition(x, y, z)) }
const tubo = (G: Geo, l: number, c: string, r0: number, r1: number, h: number, y: number, z = 0) => { G.layer = l; G.add(new THREE.CylinderGeometry(r0, r1, h, 16, 2), c, new THREE.Matrix4().setPosition(0, y, z)) }
/** Chapa y partes que brillan de una pieza. */
export function pieza(h: string): [THREE.BufferGeometry, THREE.BufferGeometry | null] {
  const G = new Geo(), B = new Geo(), s = h[0] === 'R' ? -1 : 1
  if (h === 'Head') {
    oval(G, PA, TINTA, .15, .19, .175, 0, .085, .012); oval(G, PA, PIEDRA, .118, .1, .12, 0, -.015, .07); G.layer = PI; G.box(.045, .13, .3, 0, .245, -.01, PIEDRA, 0, 0, -.1)
    for (const e of [-1, 1]) { G.add(new THREE.CylinderGeometry(.052, .06, .05, 14).rotateZ(Math.PI / 2), JUNTA, new THREE.Matrix4().setPosition(e * .148, .07, 0)) } B.add(new THREE.CylinderGeometry(.166, .166, .036, 20, 1, true, -1.02, 2.04).scale(.93, 1, 1.12), LUZ, new THREE.Matrix4().setPosition(0, .1, .012))
  } else if (h === 'Spine2') {
    oval(G, PA, TINTA, .255, .25, .205, 0, -.03, .015); oval(G, PA, PIEDRA, .165, .14, .07, 0, .035, .175); G.layer = PI; G.add(new THREE.CylinderGeometry(.225, .22, .3, 20).scale(1, 1, 1), JUNTA, new THREE.Matrix4().setPosition(0, -.27, .005)); G.layer = PI; G.layer = PA; for (const y of [-.21, -.28, -.35]) G.add(new THREE.CylinderGeometry(.24, .234, .045, 20).scale(1, 1, 1), TINTA, new THREE.Matrix4().setPosition(0, y, .005))
    // mochila con dos toberas y rombo de luz al pecho
    G.box(.27, .32, .12, 0, .01, -.19, JUNTA); for (const e of [-1, 1]) { G.layer = PA; G.add(new THREE.CylinderGeometry(.055, .075, .34, 14), PIEDRA, new THREE.Matrix4().setPosition(e * .13, -.02, -.23)); B.add(new THREE.CylinderGeometry(.05, .058, .02, 14), LUZ, new THREE.Matrix4().setPosition(e * .13, -.2, -.23)) } B.add(new THREE.OctahedronGeometry(.036).scale(1.5, .8, .5), LUZ, new THREE.Matrix4().setPosition(0, .045, .25))
  } else if (h === 'Pelvis') { oval(G, PI, JUNTA, .215, .16, .185, 0, -.01, 0); G.layer = PA; G.add(new THREE.CylinderGeometry(.24, .24, .06, 20), PIEDRA, new THREE.Matrix4().setPosition(0, .08, 0)); G.box(.13, .17, .03, 0, -.05, .19, TINTA, 0, 0, .15); for (const e of [-1, 1]) G.box(.03, .16, .17, e * .225, -.04, 0, TINTA, 0, 0, 0, e * .16) }
  else if (h.endsWith('UpperArm')) { tubo(G, PI, JUNTA, .08, .074, .26, -.14); oval(G, PA, TINTA, .105, .095, .115, s * .02, -.005, 0); G.layer = PA; for (let i = 0; i < 4; i++) G.add(new THREE.ConeGeometry(.03, .09 + (i % 2) * .035, 7), PIEDRA, new THREE.Matrix4().setPosition(s * .035, .1 + (i % 2) * .014, -.066 + i * .044)); tubo(G, PA, PIEDRA, .087, .083, .1, -.17) }
  else if (h.endsWith('Forearm')) { tubo(G, PA, TINTA, .076, .07, .22, -.125); tubo(G, PA, PIEDRA, .08, .08, .035, -.03); G.layer = PI; G.box(.045, .16, .05, s * .068, -.13, 0, JUNTA); B.box(.012, .12, .018, s * .096, -.13, 0, LUZ); oval(G, PI, JUNTA, .046, .062, .05, 0, -.28, .01) }
  else if (h.endsWith('Thigh')) { tubo(G, PI, JUNTA, .125, .1, .38, -.2); G.layer = PA; G.add(new THREE.CylinderGeometry(.137, .113, .27, 18), TINTA, new THREE.Matrix4().setPosition(0, -.18, .006)); oval(G, PA, PIEDRA, .08, .085, .07, 0, -.42, .06) }
  else { tubo(G, PA, TINTA, .098, .085, .31, -.2); G.layer = PA; G.box(.05, .25, .03, 0, -.19, .098, PIEDRA, 0, 0, .05); G.box(.125, .1, .29, 0, -.43, .055, PIEDRA); G.layer = PI; G.box(.13, .035, .3, 0, -.482, .055, JUNTA); B.box(.026, .1, .012, s * .094, -.2, 0, LUZ) }
  return [G.build(), B.n ? B.build() : null]
}
export const brillo = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
