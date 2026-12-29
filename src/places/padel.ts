/** Las dos pistas de pádel de la zona deportiva, situadas con la ortofoto. Se juega en la que da al sur. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from '../systems/registro'
import { Geo } from '../world/geo'
import { GLASS, L, METAL, SMOOTH, solid } from '../world/surface'
import { boxRing } from '../world/map'
import { PADEL, PADEL2 } from './ajustes'

let pista: THREE.Group | null = null
/** Pista centrada en el origen, con la red en x = 0. `choque` recibe los obstáculos. Con `abierta`, sin el fondo cercano, que taparía el partido. */
export function obra(choque: (x: number, z: number, hx: number, hz: number, alto?: number) => void = () => {}, abierta = false) {
  const G = new Geo(),
    V = new Geo(),
    hierro = '#23303a'
  G.layer = L.concrete + 1
  G.box(23, 0.5, 13, 0, -0.23, 0, '#b9b5ab')
  G.layer = SMOOTH
  G.box(20, 0.06, 10, 0, 0.02, 0, '#2c6fa8')
  G.layer = 0
  const linea = (w: number, d: number, x: number, z: number) => G.box(w, 0.012, d, x, 0.056, z, '#f4f6f6')
  for (const s of [-1, 1]) linea(0.06, 10, s * 6.95, 0)
  linea(13.9, 0.06, 0, 0)
  G.layer = METAL
  for (const s of [-1, 1]) {
    // fondos de cristal con malla encima, y laterales escalonados
    const fondo = !abierta || s > 0
    if (fondo) for (let i = 0; i <= 5; i++) G.box(0.08, 4, 0.08, s * 10.05, 2, -5 + i * 2, hierro)
    if (fondo) for (const y of [3, 4]) G.box(0.06, 0.06, 10, s * 10.05, y, 0, hierro)
    choque(s * 10.1, 0, 0.08, 5.1)
    for (const t of [-1, 1]) {
      for (const x of [10, 8, 6]) G.box(0.08, x > 7 ? 4 : 3, 0.08, s * x, x > 7 ? 2 : 1.5, t * 5.05, hierro)
      G.box(4, 0.06, 0.06, s * 8, 3, t * 5.05, hierro)
      for (const x of [4, 2, 1.1]) G.box(0.06, 3, 0.06, s * x, 1.5, t * 5.05, hierro)
      G.box(5, 0.06, 0.06, s * 3.55, 3, t * 5.05, hierro)
      choque(s * 5.55, t * 5.1, 4.45, 0.08)
    }
    if (fondo) for (let y = 3.2; y < 4; y += 0.2) G.box(0.02, 0.012, 10, s * 10.05, y, 0, '#6b757d')
    if (fondo) for (let z = -5; z < 5; z += 0.25) G.box(0.012, 1, 0.012, s * 10.05, 3.5, z, '#6b757d')
    for (const t of [-1, 1]) {
      for (let y = 0.15; y < 3; y += 0.2) G.box(4.9, 0.012, 0.02, s * 3.55, y, t * 5.05, '#6b757d')
      for (let x = 1.1; x < 6; x += 0.25) G.box(0.012, 3, 0.012, s * x, 1.5, t * 5.05, '#6b757d')
    }
    // focos
    for (const t of [-1, 1]) {
      G.box(0.12, 6.2, 0.12, s * 5, 3.1, t * 5.6, '#c9ced1')
      G.box(0.7, 0.12, 0.35, s * 5, 6.2, t * 5.4, '#f2f4f4')
    }
  }
  G.cyl(0.05, 0.05, 1.02, 0, 0.5, -5, hierro, 8)
  G.cyl(0.05, 0.05, 1.02, 0, 0.5, 5, hierro, 8)
  G.layer = 0
  G.box(0.03, 0.07, 10, 0, 0.93, 0, '#f4f6f6')
  for (let y = 0.1; y < 0.9; y += 0.1) G.box(0.012, 0.012, 10, 0, y, 0, '#1b2226')
  for (let z = -5; z < 5; z += 0.12) G.box(0.012, 0.85, 0.012, 0, 0.46, z, '#1b2226')
  // banco para mirar
  for (const s of [-1, 1]) {
    G.layer = L.wood + 1
    G.box(1.8, 0.06, 0.4, s * 3, 0.5, 6, '#a8713f')
    G.layer = 0
    for (const q of [-0.7, 0.7]) G.box(0.06, 0.5, 0.36, s * 3 + q, 0.25, 6, hierro)
    choque(s * 3, 6, 0.9, 0.2, 0.55)
  }
  const m = new THREE.Mesh(G.build(), solid)
  m.castShadow = m.receiveShadow = true
  V.layer = GLASS
  for (const s of [-1, 1]) {
    V.box(0.02, 2.95, 10, s * 10.05, 1.5, 0, '#cfe6ea')
    for (const t of [-1, 1]) V.box(4, 2.95, 0.02, s * 8, 1.5, t * 5.05, '#cfe6ea')
  }
  const v = new THREE.Mesh(
    V.build(),
    new THREE.MeshStandardMaterial({
      color: '#bfe0e6',
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
    }),
  )
  v.renderOrder = 5
  const o = new THREE.Group()
  o.add(m, v)
  return o
}
/** Se construye al acercarse por primera vez y se oculta desde lejos. */
function monta(g: Game) {
  const sitio =
      (P: typeof PADEL) =>
      (x: number, z: number, hx: number, hz: number, alto = 3) => {
        const c = Math.cos(P.a),
          s = Math.sin(P.a)
        g.map.addSolid({ r: boxRing(P.x + x * c + z * s, P.z - x * s + z * c, hx, hz, P.a), bottom: P.y - 1, top: P.y + alto })
      },
    pon = (o: THREE.Object3D, P: typeof PADEL) => {
      o.position.set(P.x, P.y, P.z)
      o.rotation.y = P.a
    },
    una = obra(sitio(PADEL)),
    otra = una.clone(),
    choque = sitio(PADEL2)
  for (const s of [-1, 1]) {
    choque(s * 10.1, 0, 0.08, 5.1)
    for (const t of [-1, 1]) choque(s * 5.55, t * 5.1, 4.45, 0.08)
    choque(s * 3, 6, 0.9, 0.2, 0.55)
  }
  pon(una, PADEL)
  pon(otra, PADEL2)
  pista = new THREE.Group().add(una, otra)
  g.scene.add(pista)
}
export const padel: Modulo = {
  calle(g, pon) {
    const x = g.x - PADEL.x,
      z = g.z - PADEL.z,
      c = Math.cos(PADEL.a),
      s = Math.sin(PADEL.a)
    if (Math.abs(x * c - z * s) < 11.5 && Math.abs(x * s + z * c) < 8.6)
      pon('Jugar a pádel', 5, () => import('../juegos/padel').then(m => m.partido(g)))
  },
  update(g) {
    if (g.room) return
    const d = Math.hypot(g.x - PADEL.x, g.z - PADEL.z)
    if (!pista && d < 240) monta(g)
    if (pista) pista.visible = d < 260
  },
}
