/** Interior de la tienda de ropa: percheros, estanterías, probador con espejo y mostrador. Distribución inventada. */
import * as THREE from 'three'
import { mat, type Geo } from '../world/geo'
import { GLASS, L, METAL, SMOOTH } from '../world/surface'
import type { Room } from './interior'

const PI = Math.PI
/** Dónde se prueba la ropa y desde dónde se mira. */
export const PROBADOR = { x: 2.7, z: -1.5, yaw: 0 }
type Corte = 'camisa' | 'vestido' | 'pantalon'
/** Silueta de media prenda, de arriba abajo; la otra mitad es simétrica. */
const CORTES: Record<Corte, [number, number][]> = {
  camisa: [
    [0.05, 0],
    [0.2, -0.05],
    [0.29, -0.42],
    [0.22, -0.45],
    [0.17, -0.22],
    [0.17, -0.66],
  ],
  vestido: [
    [0.06, 0],
    [0.17, -0.04],
    [0.15, -0.2],
    [0.12, -0.36],
    [0.23, -0.98],
  ],
  pantalon: [
    [0.17, 0],
    [0.18, -0.3],
    [0.15, -0.95],
    [0.03, -0.95],
    [0.015, -0.34],
  ],
}
const telas = new Map<Corte, THREE.BufferGeometry>()
function tela(c: Corte) {
  let g = telas.get(c)
  if (!g) {
    const P = CORTES[c],
      s = new THREE.Shape([...P.map(([x, y]) => new THREE.Vector2(x, y)), ...[...P].reverse().map(([x, y]) => new THREE.Vector2(-x, y))])
    g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.011, bevelSegments: 1 })
    g.translate(0, 0, -0.006)
    telas.set(c, g)
  }
  return g
}
/** Prenda en su percha, colgada en `y`. */
function cuelga(g: Geo, c: Corte, x: number, y: number, z: number, giro: number, color: string) {
  g.layer = L.canvas + 1
  g.add(tela(c), color, mat(x, y - 0.1, z, 0, giro, 0))
  g.layer = METAL
  g.box(c === 'pantalon' ? 0.34 : 0.3, 0.012, 0.014, x, y - 0.09, z, '#8d9398', giro)
  g.cyl(0.004, 0.004, 0.09, x, y - 0.045, z, '#c9ccce', 5)
  g.layer = 0
}
/** Barra con prendas, a lo largo de x o de z. */
function perchero(r: Room, g: Geo, x: number, z: number, largo: number, enZ: boolean, L2: [Corte, string][], alto = 1.62) {
  g.layer = METAL
  const e = largo / 2,
    p = (u: number): [number, number] => (enZ ? [x, z + u] : [x + u, z])
  for (const s of [-1, 1]) {
    const [a, b] = p(s * e)
    g.cyl(0.016, 0.016, alto, a, alto / 2, b, '#2a2d31', 10)
    g.box(enZ ? 0.46 : 0.05, 0.035, enZ ? 0.05 : 0.46, a, 0.035, b, '#2a2d31')
  }
  g.cyl(0.014, 0.014, largo, x, alto, z, '#2a2d31', 10, 0, enZ ? PI / 2 : 0, enZ ? 0 : PI / 2)
  g.layer = 0
  L2.forEach(([c, color], i) => {
    const [a, b] = p(((i + 0.5) / L2.length - 0.5) * (largo - 0.16))
    cuelga(g, c, a, alto, b, (enZ ? 0 : PI / 2) + Math.sin(i * 2.3) * 0.12, color)
  })
  r.solid(x, z, enZ ? 0.28 : e, enZ ? e : 0.28, 1.7)
}
/** Busto de sastre con un vestido. */
function busto(r: Room, g: Geo, x: number, z: number, color: string) {
  const perfil = (L3: [number, number][]) =>
    new THREE.LatheGeometry(
      L3.map(([a, y]) => new THREE.Vector2(a, y)),
      20,
    ).scale(1, 1, 0.68)
  g.layer = L.canvas + 1
  g.add(
    perfil([
      [0.34, 0.52],
      [0.27, 0.78],
      [0.15, 1.06],
      [0.135, 1.12],
      [0.18, 1.32],
      [0.17, 1.42],
      [0.06, 1.49],
    ]),
    color,
    mat(x, 0, z),
  )
  g.layer = SMOOTH
  g.cyl(0.05, 0.06, 0.09, x, 1.52, z, '#e9dfcc', 14)
  g.layer = METAL
  g.cyl(0.018, 0.018, 0.6, x, 0.3, z, '#2a2d31', 10)
  g.cyl(0.17, 0.19, 0.03, x, 0.015, z, '#2a2d31', 20)
  g.layer = 0
  r.solid(x, z, 0.24, 0.24, 1.6)
}
export function tiendaRopa(r: Room, g: Geo) {
  const W = r.w / 2,
    D = r.d / 2
  g.layer = L.deck + 1
  g.box(r.w, 0.02, r.d, 0, 0.006, 0, '#c9a77c')
  g.layer = 0
  g.box(r.w, 3.2, 0.06, 0, 1.6, -D + 0.02, '#e6dccb')
  // paredes y techo de una sola cara: la cámara puede salir sin que tapen nada
  for (const s of [-1, 1]) g.add(new THREE.PlaneGeometry(r.d, 3.2), '#efe9dd', mat(s * (W - 0.02), 1.6, 0, 0, (-s * PI) / 2))
  g.add(new THREE.PlaneGeometry(r.w, r.d), '#f4f1ea', mat(0, 3.18, 0, PI / 2))
  // zócalo
  g.box(r.w, 0.09, 0.02, 0, 0.06, -D + 0.06, '#b98f63')
  for (const s of [-1, 1]) g.box(0.02, 0.09, r.d, s * (W - 0.03), 0.06, 0, '#b98f63')
  g.layer = 0
  // pared izquierda: camisas, chaquetas y pantalones
  const T = ['#efece4', '#6fa6bf', '#a32b30', '#2f6b4c', '#c4652a', '#23407f', '#8c9196', '#5b7596', '#2a2421', '#d9a52b'],
    P = ['#43546f', '#1f2226', '#c9b48c', '#8fa6bd', '#6d7a4a', '#43546f', '#1f2226', '#c9b48c'],
    V = ['#7a1f33', '#1b1c20', '#2f6b4c', '#23407f', '#c9b48c', '#c4652a', '#d1849a', '#7a1f33']
  perchero(
    r,
    g,
    -W + 0.42,
    0.9,
    2.3,
    true,
    [...T, ...T.slice(0, 6)].map(c => ['camisa', c]),
  )
  perchero(
    r,
    g,
    -W + 0.42,
    -1.6,
    1.9,
    true,
    P.flatMap((c): [Corte, string][] => [['pantalon', c]]),
  )
  // en el centro, los vestidos y conjuntos
  perchero(
    r,
    g,
    -0.7,
    0.5,
    1.9,
    false,
    V.map(c => ['vestido', c]),
    1.7,
  )
  // calzado: baldas a la derecha de la entrada
  g.layer = L.wood + 1
  for (let f = 0; f < 4; f++) g.box(0.32, 0.03, 2, W - 0.2, 0.4 + f * 0.42, 1.6, '#b98f63')
  for (const s of [-1, 1]) g.box(0.32, 1.9, 0.03, W - 0.2, 0.95, 1.6 + s, '#b98f63')
  g.layer = SMOOTH
  const Z = ['#efece4', '#1f2226', '#8c9196', '#5a3a24', '#a32b30']
  for (let f = 0; f < 4; f++)
    for (let i = 0; i < 5; i++)
      for (const q of [-0.055, 0.055]) {
        const y = 0.415 + f * 0.42,
          z = 0.85 + i * 0.375 + q,
          c = Z[(i + f * 2) % 5]
        g.box(0.25, 0.028, 0.082, W - 0.2, y + 0.014, z, f % 2 ? '#1b1c20' : '#f4f1ea')
        g.ball(0.05, W - 0.27, y + 0.055, z, c, 1.45, 0.72, 0.78, 0, 2)
        g.cyl(0.036, 0.042, 0.075, W - 0.12, y + 0.065, z, c, 12)
      }
  g.layer = 0
  r.solid(W - 0.2, 1.6, 0.22, 1.05, 2)
  // mostrador con la caja, al fondo a la izquierda, y complementos detrás
  g.layer = L.wood + 1
  g.box(2, 0.98, 0.6, -1.5, 0.49, -2.15, '#b98f63')
  g.layer = SMOOTH
  g.box(2.1, 0.05, 0.7, -1.5, 1.005, -2.15, '#f4f1ea')
  g.box(0.32, 0.03, 0.26, -0.95, 1.045, -2.15, '#2a2d31')
  g.box(0.3, 0.2, 0.02, -0.95, 1.17, -2.2, '#14171b', 0, 0, -0.25)
  g.layer = L.canvas + 1
  for (let i = 0; i < 3; i++) g.box(0.3, 0.035, 0.24, -2.1, 1.05 + i * 0.036, -2.1, ['#d1849a', '#efece4', '#6fa6bf'][i], 0.05 * i)
  g.layer = L.wood + 1
  for (const y of [1.45, 1.95, 2.4]) g.box(2.6, 0.03, 0.28, -1.5, y, -D + 0.18, '#b98f63')
  g.layer = L.canvas + 1
  // gorras, sombreros y bolsos
  ;['#23407f', '#a32b30', '#d9b77a', '#2f6b4c', '#3a2f2a'].forEach((c, i) => {
    const x = -2.5 + i * 0.5
    g.ball(0.1, x, 1.99, -D + 0.19, c, 1, 0.85, 1.1, 0, 2)
    g.cyl(i < 2 ? 0.09 : 0.17, i < 2 ? 0.09 : 0.17, 0.012, x, 1.975, -D + (i < 2 ? 0.27 : 0.19), c, 20)
  })
  ;['#7a4a2a', '#1f2226', '#2f6b4c', '#a32b30'].forEach((c, i) => {
    const x = -2.35 + i * 0.55
    g.box(0.3, 0.2, 0.11, x, 1.57, -D + 0.19, c)
    g.add(new THREE.TorusGeometry(0.075, 0.009, 6, 14, PI), c, mat(x, 1.67, -D + 0.19))
  })
  g.layer = 0
  r.solid(-1.5, -2.15, 1.05, 0.36)
  r.solid(-1.5, -D + 0.18, 1.3, 0.16, 3)
  // probador: cortina recogida, tarima y espejo
  g.layer = METAL
  g.cyl(0.014, 0.014, 2.6, 2.75, 2.35, -2.35, '#c9a24a', 10, 0, 0, PI / 2)
  g.layer = L.canvas + 1
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) g.cyl(0.055, 0.075, 2.25, 2.75 + s * (1.24 - i * 0.075), 1.2, -2.35 + (i % 2) * 0.05, '#7a2f45', 10)
  g.layer = L.wood + 1
  g.box(1.5, 0.014, 1.2, PROBADOR.x, 0.02, PROBADOR.z, '#8a6242')
  g.box(0.95, 2.05, 0.05, 2.75, 1.13, -D + 0.08, '#b98f63')
  g.layer = GLASS
  g.box(0.83, 1.92, 0.02, 2.75, 1.13, -D + 0.115, '#b9cdd3')
  g.layer = 0
  // escaparate a los lados de la puerta
  busto(r, g, -2.6, D - 0.75, '#7a1f33')
  busto(r, g, 1.9, D - 0.75, '#23407f')
  // focos
  g.layer = METAL
  for (const x of [-2.6, 0, 2.6]) {
    g.cyl(0.05, 0.075, 0.13, x, 3.11, 0.3, '#2a2d31', 14)
    g.cyl(0.07, 0.07, 0.01, x, 3.042, 0.3, '#fff3d6', 14)
  }
  g.layer = 0
  if (!r.fijo(0, -1.5, -2.75, 0, 'talk')) r.npc('Conxita', -1.5, -2.75, 0, 'talk', 37)
  r.npc('Clienta', -2.75, 0.55, -PI / 2, 'idle', 63)
  r.spots.push(
    { x: -1.5, z: -1.35, r: 1, label: 'Hablar en el mostrador', id: 'ropa:' },
    { x: -W + 1.1, z: 0.9, r: 1.05, label: 'Ver camisas y chaquetas', id: 'ropa:top' },
    { x: -W + 1.1, z: -1.4, r: 0.85, label: 'Ver pantalones', id: 'ropa:bottom' },
    { x: -0.7, z: 0.5, r: 1.35, label: 'Ver conjuntos', id: 'ropa:conjunto' },
    { x: W - 0.9, z: 1.6, r: 1.1, label: 'Ver calzado', id: 'ropa:shoes' },
    { x: PROBADOR.x, z: PROBADOR.z, r: 1.1, label: 'Entrar en el probador', id: 'ropa:mias' },
  )
}
