/** Interiores añadidos con el plan de juego. Cada función completa una `Room` ya cerrada y con salida. */
import { interior } from './casa'
import * as THREE from 'three'
import type { Geo } from '../world/geo'
import { GLASS, L, METAL, SMOOTH } from '../world/surface'
import { rnd } from '../world/map'
import type { Room } from './interior'
import { tiendaRopa } from './tiendaRopa'

/** Cartel de pared con texto. */
export function cartel(
  r: Room,
  texto: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  fondo: string,
  tinta = '#f5f8f9',
  giro = 0,
) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = Math.round((512 * h) / w)
  const g = c.getContext('2d')!
  g.fillStyle = fondo
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = tinta
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  let s = c.height * 0.62
  do g.font = `400 ${s--}px "Bowlby One",sans-serif`
  while (g.measureText(texto).width > 470)
  g.fillText(texto, 256, c.height * 0.54)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }))
  m.position.set(x, y, z)
  m.rotation.y = giro
  m.userData.propio = true
  r.scene.add(m)
}
/** Texto, x, y, z, ancho, alto, fondo, tinta y giro. */
export type Cartel = [string, number, number, number, number, number, string, string, number]
/** Todos los carteles de una sala en una lámina y una malla. */
export function carteles(r: Room, L: Cartel[]) {
  if (!L.length) return
  const c = document.createElement('canvas'),
    F = Math.ceil(L.length / 2),
    pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  c.width = 1024
  c.height = 100 * F
  const g = c.getContext('2d')!
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  L.forEach(([t, x, y, z, w, h, fondo, tinta, a], i) => {
    const k = Math.min(504 / w, 92 / h),
      W = w * k,
      A = h * k,
      X = (i % 2) * 512 + 4,
      Y = Math.floor(i / 2) * 100 + 4
    g.fillStyle = fondo
    g.fillRect(X - 3, Y - 3, W + 6, A + 6)
    g.fillStyle = tinta
    let s = A * 0.66
    do g.font = `400 ${s--}px "Bowlby One",sans-serif`
    while (g.measureText(t).width > W * 0.9 && s > 8)
    g.fillText(t, X + W / 2, Y + A * 0.54)
    const C = Math.cos(a) * w * 0.5,
      S = Math.sin(a) * w * 0.5,
      n = pos.length / 3
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      pos.push(x + u * C, y + (v * h) / 2, z - u * S)
      nor.push(Math.sin(a), 0, Math.cos(a))
      uv.push((X + (u > 0 ? W : 0)) / 1024, 1 - (Y + (v > 0 ? 0 : A)) / c.height)
    }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3)
  })
  const q = new THREE.BufferGeometry()
  q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  q.setIndex(idx)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }))
  m.userData.propio = true
  r.scene.add(m)
}
export const SALAS: Record<string, { w: number; d: number; monta: (r: Room, g: Geo) => void }> = {
  casa: { w: 12.4, d: 9.4, monta: interior },
  ropa: { w: 9, d: 7, monta: tiendaRopa },
  estanc: {
    w: 11,
    d: 6,
    monta(r, g) {
      const z = -r.d / 2
      g.layer = L.wood + 1
      g.box(4.6, 1.02, 0.7, -0.4, 0.51, -1, '#6b4630')
      g.layer = SMOOTH
      g.box(4.8, 0.06, 0.85, -0.4, 1.05, -1, '#e4dfd2')
      g.layer = 0
      r.solid(-0.4, -1, 2.4, 0.45)
      // vitrina de cajetillas lisas, sin marcas
      g.box(6.4, 1.9, 0.1, 0, 1.75, z + 0.06, '#3a2a20')
      for (let f = 0; f < 5; f++) {
        g.box(6.3, 0.03, 0.22, 0, 0.95 + f * 0.36, z + 0.2, '#8a6a4a')
        for (let i = 0; i < 40; i++)
          g.box(
            0.1,
            0.24,
            0.1,
            -3 + i * 0.154,
            1.09 + f * 0.36,
            z + 0.2,
            ['#8d9296', '#6d7276', '#a9713f', '#5a6f7f', '#b9b3a4'][Math.floor(rnd(i * 3 + f * 17) * 5)],
          )
      }
      g.layer = METAL
      g.box(0.35, 0.28, 0.35, 1.3, 1.22, -1.05, '#b8bcc0')
      g.layer = GLASS
      g.box(0.7, 0.3, 0.4, -2, 1.23, -0.95, '#9fc0c6')
      g.layer = 0
      for (let i = 0; i < 9; i++) g.cyl(0.03, 0.03, 0.16, -2.25 + i * 0.06, 1.2, -0.95, ['#c22f2b', '#2f7054', '#f4b730'][i % 3], 6)
      // expositor de prensa y postales
      g.box(1.8, 1.6, 0.5, 3.4, 0.8, 2.7, '#4a4f55')
      for (let i = 0; i < 12; i++)
        g.box(
          0.36,
          0.3,
          0.04,
          2.75 + (i % 4) * 0.43,
          0.4 + Math.floor(i / 4) * 0.42,
          2.43,
          ['#e9e6df', '#7ab8cf', '#e0a24a', '#6f9a4c'][i % 4],
        )
      r.solid(3.4, 2.7, 0.95, 0.35, 2)
      cartel(r, 'Tabac', 0, 2.88, z + 0.02, 1.9, 0.42, '#5a2f1f', '#f4d58a')
      r.npc('Remei', -0.4, -1.8, 0, 'talk', 63)
      r.spots.push({ x: -0.4, z: -0.1, r: 1.7, label: 'Comprar tabaco', id: 'estanc' })
      // despensa en la pared izquierda
      g.layer = L.wood + 1
      g.box(0.4, 2, 4.2, -5.25, 1, 0, '#8a6a4a')
      g.layer = SMOOTH
      for (let f = 0; f < 4; f++)
        for (let i = 0; i < 16; i++)
          g.box(
            0.16,
            0.22 + (i % 3) * 0.05,
            0.17,
            -5,
            0.3 + f * 0.47,
            -1.9 + i * 0.25,
            ['#c93a2c', '#e9c96a', '#5f7a35', '#cf9a55', '#7ab8cf'][Math.floor(rnd(i + f * 23) * 5)],
          )
      g.layer = 0
      r.solid(-5.2, 0, 0.35, 2.1, 2)
      r.spots.push({ x: -4.2, z: 0, r: 1.5, label: 'Pan y despensa', id: 'mostrador:rebost' })
      // vitrina de carne y embutidos en la derecha
      g.layer = SMOOTH
      g.box(0.8, 1.05, 3.4, 4.75, 0.52, -0.6, '#eef0ee')
      g.box(0.7, 0.03, 3.3, 4.75, 1.08, -0.6, '#f7f8f7')
      for (let i = 0; i < 12; i++) g.box(0.36, 0.09, 0.09, 4.7, 1.14, -2.1 + i * 0.27, i % 3 ? '#8b2f28' : '#d9b8a4')
      g.layer = L.wood + 1
      g.box(0.05, 0.06, 3.4, 5.4, 2.3, -0.6, '#6b4630')
      g.layer = 0
      for (let i = 0; i < 11; i++) g.cyl(0.03, 0.03, 0.5, 5.36, 2, -2.1 + i * 0.3, i % 2 ? '#7f3a33' : '#a9584a', 7)
      r.solid(4.8, -0.6, 0.5, 1.75)
      r.spots.push({ x: 3.7, z: -0.9, r: 1.5, label: 'Carne y embutidos', id: 'mostrador:carn' })
    },
  },
  queviures: {
    w: 7,
    d: 7,
    monta(r, g) {
      const z = -r.d / 2
      // estanterías en los dos lados, mostrador al fondo y cajas de fruta a la entrada
      for (const s of [-1, 1]) {
        g.layer = METAL
        g.box(0.4, 2, 4.6, s * 3.25, 1, -0.3, '#d9dcdc')
        g.layer = SMOOTH
        for (let f = 0; f < 4; f++)
          for (let i = 0; i < 18; i++)
            g.box(
              0.16,
              0.2 + (i % 3) * 0.06,
              0.17,
              s * 3,
              0.3 + f * 0.47,
              -2.4 + i * 0.245,
              ['#c93a2c', '#e9c96a', '#5f7a35', '#cf9a55', '#7ab8cf', '#8a4a78'][Math.floor(rnd(i * 5 + f * 29 + s) * 6)],
            )
        g.layer = 0
        r.solid(s * 3.2, -0.3, 0.35, 2.3, 2)
      }
      g.layer = L.wood + 1
      g.box(2.6, 1, 0.65, 0, 0.5, -1.9, '#8a6a4a')
      for (const s of [-1, 1]) {
        g.box(1, 0.5, 0.7, s * 1.7, 0.25, 2.3, '#a98452')
        for (let i = 0; i < 15; i++)
          g.ball(0.09, s * 1.7 - 0.36 + (i % 5) * 0.18, 0.55, 2.08 + Math.floor(i / 5) * 0.2, s < 0 ? '#c93a2c' : '#7fae42', 1, 1, 1, 1)
        r.solid(s * 1.7, 2.3, 0.5, 0.35, 0.7)
      }
      g.layer = METAL
      g.box(0.35, 0.28, 0.35, 0.8, 1.14, -1.9, '#b8bcc0')
      g.layer = GLASS
      g.box(1.9, 2, 0.5, 0, 1, z + 0.3, '#33505c')
      g.layer = 0
      r.solid(0, -1.9, 1.3, 0.4)
      cartel(r, 'Queviures', 0, 2.62, z + 0.04, 2.2, 0.42, '#2f5a3c')
      r.npc('Nadal', -0.3, -2.6, 0, 'talk', 87)
      r.spots.push({ x: 0, z: -0.9, r: 1.2, label: 'Pan y despensa', id: 'mostrador:rebost' })
      r.spots.push({ x: 0, z: 1.6, r: 1.5, label: 'Fruta y bebidas', id: 'mostrador:fruita' })
    },
  },
  peix: {
    w: 7,
    d: 6,
    monta(r, g) {
      const z = -1.1
      g.layer = L.losa + 1
      g.box(7, 2.2, 0.06, 0, 1.1, -r.d / 2 + 0.04, '#dfeaec')
      g.layer = SMOOTH
      g.box(5.6, 0.95, 0.95, 0, 0.47, z, '#e9eef0')
      g.box(5.7, 0.06, 1.05, 0, 0.97, z, '#b9c4c8', 0)
      g.layer = 0
      for (let i = 0; i < 110; i++) g.box(0.08, 0.05, 0.08, -2.7 + rnd(i) * 5.4, 1.02, z - 0.42 + rnd(i + 70) * 0.84, '#f2fafc', rnd(i) * 3)
      const pez = (x: number, k: number, l: number, c: string) => {
        g.ball(0.5, x, 1.07, k, c, 0.17, 0.1, l, 1)
        g.box(0.16, 0.02, 0.1, x, 1.07, k - l * 0.52, c)
      }
      for (let i = 0; i < 7; i++) pez(-2.4 + i * 0.27, z, 0.6, i % 2 ? '#a9b8bf' : '#8fa1aa')
      for (let i = 0; i < 14; i++) pez(-0.35 + (i % 7) * 0.14, z + (i > 6 ? 0.2 : -0.2), 0.28, '#5f86a5')
      for (let i = 0; i < 24; i++)
        g.add(
          new THREE.TorusGeometry(0.055, 0.018, 5, 9, 4.4),
          '#e58a66',
          new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0.85 + (i % 6) * 0.14, 1.06, z - 0.27 + Math.floor(i / 6) * 0.18),
        )
      for (let i = 0; i < 24; i++)
        g.ball(0.05, 1.9 + (i % 6) * 0.13, 1.06, z - 0.25 + Math.floor(i / 6) * 0.17, '#2b3550', 1, 0.5, 1.5, 0, 0)
      r.solid(0, z, 2.85, 0.55)
      cartel(r, 'Peixos 92', 0, 2.62, -r.d / 2 + 0.09, 2.4, 0.46, '#1f6f8f')
      r.npc('Montserrat', 0, -2.1, 0, 'talk', 41)
      r.spots.push({ x: 0, z: 0, r: 2, label: 'Comprar pescado', id: 'mostrador:peix' })
    },
  },
  cap: {
    w: 10,
    d: 8,
    monta(r, g) {
      const z = -r.d / 2
      g.layer = SMOOTH
      g.box(3.4, 1.05, 0.7, -2.6, 0.52, -1.6, '#e9eef0')
      g.box(3.5, 0.05, 0.85, -2.6, 1.07, -1.6, '#3f7f8f')
      g.layer = 0
      r.solid(-2.6, -1.6, 1.8, 0.45)
      g.box(0.5, 0.34, 0.05, -3.2, 1.35, -1.7, '#1d2126')
      g.box(0.08, 0.2, 0.08, -3.2, 1.18, -1.7, '#1d2126')
      // camilla, biombo y tensiómetro
      g.layer = METAL
      for (const [x, q] of [
        [2.2, -2.9],
        [4.1, -2.9],
        [2.2, -2.2],
        [4.1, -2.2],
      ])
        g.box(0.05, 0.6, 0.05, x, 0.3, q, '#b8bcc0')
      g.layer = SMOOTH
      g.box(2.1, 0.16, 0.8, 3.15, 0.68, -2.55, '#dfe8ec')
      g.box(0.5, 0.14, 0.7, 4, 0.8, -2.55, '#fff')
      r.solid(3.15, -2.55, 1.05, 0.42)
      for (let i = 0; i < 3; i++) g.box(0.7, 1.7, 0.04, 1.25, 0.95, -3.4 + i * 0.72, i % 2 ? '#cfe3e6' : '#dcebed', i % 2 ? 1.25 : 1.9)
      r.solid(1.25, -2.7, 0.12, 1)
      g.layer = METAL
      g.box(0.05, 1.5, 0.05, 4.6, 0.75, -1.6, '#b8bcc0')
      g.layer = 0
      g.box(0.24, 0.3, 0.1, 4.6, 1.5, -1.6, '#23303a')
      for (let i = 0; i < 4; i++) {
        g.layer = SMOOTH
        g.box(0.5, 0.06, 0.5, -4.4, 0.45, 0.1 + i * 0.62, '#3f7f8f')
        g.box(0.06, 0.5, 0.5, -4.66, 0.75, 0.1 + i * 0.62, '#3f7f8f')
        g.layer = 0
      }
      r.solid(-4.45, 1, 0.35, 1.25, 0.6)
      for (let i = 0; i < 3; i++) g.box(0.5, 0.7, 0.02, -3.6 + i * 0.8, 2, z + 0.03, ['#cfe3e6', '#f2e6c8', '#dbe7cf'][i])
      cartel(r, 'Centre mèdic', -2.6, 2.75, z + 0.03, 2.6, 0.42, '#3f7f8f')
      r.npc('Doctora Vives', -2.6, -2.5, 0, 'talk', 34)
      r.npc('Benet', -4.35, 0.72, Math.PI / 2, 'sit', 19)
      r.spots.push({ x: -2.6, z: -0.7, r: 1.8, label: 'Hablar con la doctora', id: 'cap' })
    },
  },
}
