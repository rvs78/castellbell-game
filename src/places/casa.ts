/** Casa que se puede comprar y helipuerto. Son construcciones ficticias en un prado sin edificar. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from '../systems/registro'
import { alcanza, armario, ESCALA, logra, tiene } from '../systems/escala'
import { COMIDA } from '../systems/vital'
import { eur } from '../ui/ui'
import { boxRing } from '../world/map'
import { Geo } from '../world/geo'
import { GLASS, L, METAL, SMOOTH, solid } from '../world/surface'
import { CASA, HELI } from './ajustes'
import type { Room } from './interior'

let casa: THREE.Group | null = null,
  pista: THREE.Group | null = null
const pon = (g: Game, G: Geo, x: number, y: number, z: number) => {
  const m = new THREE.Mesh(G.build(), solid),
    r = new THREE.Group()
  m.castShadow = m.receiveShadow = true
  r.add(m)
  r.position.set(x, y, z)
  g.scene.add(r)
  return r
}
function construye(g: Game) {
  const { x: X, y: Y, z: Z } = CASA,
    G = new Geo(),
    B = '#efe9dc',
    M = '#6b4a30',
    T = '#b5653f',
    caja = (l: number, w: number, h: number, d: number, x: number, y: number, z: number, c: string, ry = 0, rx = 0, rz = 0) => {
      G.layer = l
      G.box(w, h, d, x, y + h / 2, z, c, ry, 0, rx, rz)
      G.layer = 0
    },
    choque = (x: number, z: number, hx: number, hz: number, alto: number) =>
      g.map.addSolid({ r: boxRing(X + x, Z + z, hx, hz), bottom: Y - 1, top: Y + alto })
  // cuerpo principal de dos plantas, zócalo de piedra y ala baja con terraza
  caja(L.plaster + 1, 9, 6, 7, -1.5, 0, -2, B)
  caja(L.rubble + 1, 9.12, 1, 7.12, -1.5, -0.1, -2, '#a58f74')
  caja(L.plaster + 1, 4.6, 3, 6, 5.2, 0, -2.4, B)
  caja(L.rubble + 1, 4.7, 1, 6.1, 5.2, -0.1, -2.4, '#a58f74')
  caja(L.losa + 1, 4.7, 0.12, 6.1, 5.2, 3, -2.4, '#c9a27e')
  for (let i = 0; i <= 14; i++) caja(METAL, 0.04, 0.95, 0.04, 3.05 + i * 0.32, 3.1, 0.55, '#26292d')
  caja(METAL, 4.6, 0.05, 0.06, 5.3, 4.05, 0.55, '#26292d')
  for (let i = 0; i <= 18; i++) caja(METAL, 0.04, 0.95, 0.04, 7.45, 3.1, -5.35 + i * 0.33, '#26292d')
  caja(METAL, 0.06, 0.05, 6, 7.45, 4.05, -2.4, '#26292d')
  for (const s of [-1, 1]) caja(L.roof + 1, 9.9, 0.16, 4.35, -1.5, 6.72, -2 + s * 1.93, T, 0, s * 0.38)
  for (const s of [-1, 1]) {
    const f = new THREE.Shape(
      [
        [-3.5, 0],
        [3.5, 0],
        [0, 1.42],
      ].map(q => new THREE.Vector2(q[0], q[1])),
    )
    G.layer = L.plaster + 1
    G.add(
      new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false }).rotateY(Math.PI / 2),
      B,
      new THREE.Matrix4().makeTranslation(-1.5 + s * 4.4 - 0.1, 6, -2),
    )
    G.layer = 0
  }
  caja(L.brick + 1, 0.8, 1.5, 0.7, -4, 6.6, -3.3, '#a65d45')
  const ventana = (x: number, y: number, z: number, w: number, h: number, ry = 0) => {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      q = (l: number, a: number, b: number, d: number, u: number, v: number, o: number, k: string) =>
        caja(l, a, b, d, x + u * c + o * s, y + v, z - u * s + o * c, k, ry)
    q(L.granite + 1, w + 0.3, 0.14, 0.3, 0, -0.14, 0.1, '#b9ad98')
    q(GLASS, w, h, 0.06, 0, 0, 0.02, '#17232b')
    for (const u of [-w / 2, 0, w / 2]) q(L.wood + 1, 0.07, h, 0.1, u, 0, 0.04, M)
    for (const v of [0, h - 0.07]) q(L.wood + 1, w, 0.07, 0.1, 0, v, 0.04, M)
    for (const u of [-1, 1]) q(L.wood + 1, w * 0.5, h, 0.05, u * w * 0.77, 0, 0.06, '#4f6a4a')
  }
  for (const [x, y] of [
    [-4, 0.95],
    [-4, 3.95],
    [-1.5, 3.95],
    [1.1, 3.95],
  ])
    ventana(x, y, 1.5, 1.1, 1.35)
  ventana(5.3, 0.3, 0.6, 2.2, 2.1)
  ventana(-6, 1, -2.4, 1.1, 1.3, -Math.PI / 2)
  ventana(-6, 4, -2.4, 1.1, 1.3, -Math.PI / 2)
  caja(L.granite + 1, 1.5, 2.45, 0.16, 0, 0, 1.5, '#b9ad98')
  caja(L.wood + 1, 1.12, 2.2, 0.2, 0, 0, 1.53, M)
  G.ball(0.045, 0.4, 1.05, 1.68, '#d9b34a')
  caja(L.roof + 1, 2.3, 0.1, 1.1, 0, 2.7, 1.95, T, 0, 0.25)
  for (const s of [-1, 1]) caja(L.wood + 1, 0.1, 2.6, 0.1, s * 1, 0, 2.4, M)
  // jardín: camino, césped, seto, buzón, tumbonas y piscina pequeña no, que hay jacuzzi
  for (let i = 0; i < 6; i++) caja(L.losa + 1, 1.3, 0.1, 0.7, 0, -0.03, 2.3 + i * 0.9, '#b9a58c')
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) G.ball(0.55, s * 8.4, 0.4, -6 + i * 1.6, i % 2 ? '#4d7a3f' : '#44703a', 1, 1, 1, 0, 1)
  for (let i = 0; i < 14; i++)
    if (Math.abs(-8.4 + i * 1.3) > 1.2) G.ball(0.5, -8.4 + i * 1.3, 0.38, 7.4, i % 2 ? '#4d7a3f' : '#44703a', 1, 1, 1, 0, 1)
  for (const s of [-1, 1]) {
    G.cyl(0.32, 0.24, 0.5, s * 1.3, 0.25, 2, '#b5623f', 12)
    for (let i = 0; i < 7; i++)
      G.ball(
        0.12,
        s * 1.3 + Math.cos(i) * 0.18,
        0.62 + (i % 3) * 0.06,
        2 + Math.sin(i) * 0.18,
        i % 2 ? '#c22f4b' : '#4d7a3f',
        1,
        1,
        1,
        0,
        1,
      )
  }
  caja(METAL, 0.08, 1, 0.08, 1.9, 0, 7.4, '#33373c')
  caja(METAL, 0.4, 0.28, 0.24, 1.9, 1, 7.4, '#1b3c8c')
  choque(-1.5, -2, 4.55, 3.55, 9)
  choque(5.2, -2.4, 2.35, 3.05, 4)
  for (const s of [-1, 1]) choque(s * 8.4, 0.4, 0.5, 7, 1)
  for (const s of [-1, 1]) choque(s * 4.9, 7.4, 3.6, 0.45, 1)
  return pon(g, G, X, Y, Z)
}
function helipuerto(g: Game) {
  const G = new Geo()
  G.layer = L.concrete + 1
  G.cyl(8, 8, 0.5, 0, -0.18, 0, '#a7a49c', 40)
  G.layer = 0
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2
    G.box(0.8, 0.02, 0.3, Math.sin(a) * 6.6, 0.08, Math.cos(a) * 6.6, '#f4b730', a)
  }
  for (const s of [-1, 1]) G.box(0.6, 0.02, 4.4, s * 1.35, 0.085, 0, '#f4f6f6')
  G.box(2.7, 0.02, 0.6, 0, 0.085, 0, '#f4f6f6')
  G.layer = METAL
  G.cyl(0.05, 0.05, 4, 8.8, 2, 0, '#c9ced1', 8)
  G.layer = 0
  for (let i = 0; i < 5; i++)
    G.cyl(0.26 - i * 0.035, 0.22 - i * 0.035, 0.4, 9.1 + i * 0.38, 3.8, 0, i % 2 ? '#f4f6f6' : '#d9552b', 10, 0, 0, Math.PI / 2)
  return pon(g, G, HELI.x, HELI.y, HELI.z)
}
/** Interior: salón con tele, sofá y jacuzzi, cocina con nevera, cama y armario. */
export function interior(r: Room, g: Geo) {
  const { w, d } = r,
    z0 = -d / 2,
    caja = (l: number, a: number, b: number, c: number, x: number, y: number, z: number, k: string, ry = 0) => {
      g.layer = l
      g.box(a, b, c, x, y + b / 2, z, k, ry)
      g.layer = 0
    }
  caja(L.wood + 1, w, 0.02, d, 0, 0.001, 0, '#b98a5c')
  caja(L.canvas + 1, 4, 0.02, 3, -3.2, 0.025, 0.3, '#8a3b34')
  caja(L.canvas + 1, 3.6, 0.02, 2.6, -3.2, 0.032, 0.3, '#d9c7a4')
  // tele grande y mueble
  caja(L.wood + 1, 3.4, 0.45, 0.45, -3.2, 0, z0 + 0.3, '#4a2f1f')
  caja(SMOOTH, 2.9, 1.65, 0.08, -3.2, 0.75, z0 + 0.2, '#111418')
  caja(SMOOTH, 0.9, 0.08, 0.3, -4.3, 0.45, z0 + 0.32, '#23282e')
  r.solid(-3.2, z0 + 0.3, 1.75, 0.3, 0.5)
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 216
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  const tele = new THREE.Mesh(new THREE.PlaneGeometry(2.76, 1.55), new THREE.MeshBasicMaterial({ map: t }))
  tele.position.set(-3.2, 1.575, z0 + 0.25)
  r.scene.add(tele)
  r.items.tele = tele
  // sofá en ele con cojines
  caja(L.canvas + 1, 3.2, 0.42, 0.95, -3.2, 0.05, 1.9, '#54707f')
  caja(L.canvas + 1, 3.2, 0.5, 0.28, -3.2, 0.42, 2.32, '#4b6573')
  for (const s of [-1, 1]) caja(L.canvas + 1, 0.28, 0.62, 0.95, -3.2 + s * 1.6, 0.05, 1.9, '#4b6573')
  for (const [x, k] of [
    [-4.2, '#d9a52b'],
    [-2.2, '#b5562a'],
  ] as const)
    caja(L.canvas + 1, 0.45, 0.4, 0.16, x, 0.48, 2.1, k, 0.2)
  r.solid(-3.2, 2.15, 1.75, 0.35, 0.9)
  caja(L.wood + 1, 1.3, 0.06, 0.7, -3.2, 0.4, 0.5, '#6b4630')
  for (const s of [-1, 1]) caja(METAL, 0.05, 0.4, 0.5, -3.2 + s * 0.5, 0, 0.5, '#26292d')
  r.solid(-3.2, 0.5, 0.65, 0.35, 0.5)
  // jacuzzi con agua y burbujas
  caja(L.wood + 1, 2.7, 0.62, 2.4, 4.4, 0, 2.6, '#7a5236')
  caja(SMOOTH, 2.5, 0.08, 2.2, 4.4, 0.6, 2.6, '#eef2f2')
  r.solid(4.4, 2.6, 1.3, 1.15, 0.7)
  const agua = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.02, 1.8),
    new THREE.MeshStandardMaterial({
      color: '#57b9cf',
      emissive: '#1d6f86',
      emissiveIntensity: 0.6,
      roughness: 0.1,
      transparent: true,
      opacity: 0.9,
    }),
  )
  agua.position.set(4.4, 0.7, 2.6)
  r.scene.add(agua)
  const bur = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.05, 7, 5),
    new THREE.MeshStandardMaterial({ color: '#f4fbfd', roughness: 0.3 }),
    70,
  )
  bur.frustumCulled = false
  r.scene.add(bur)
  r.items.burbujas = bur
  // cocina y nevera abierta, llena
  caja(SMOOTH, 3, 0.9, 0.65, 1.6, 0, z0 + 0.36, '#e9e6df')
  caja(L.granite + 1, 3.05, 0.05, 0.7, 1.6, 0.9, z0 + 0.37, '#4a4d50')
  caja(METAL, 0.6, 0.02, 0.45, 1, 0.955, z0 + 0.36, '#1b1e22')
  for (const [x, q] of [
    [0.85, 0.2],
    [1.15, 0.2],
    [0.85, 0.5],
    [1.15, 0.5],
  ])
    g.cyl(0.08, 0.08, 0.01, x, 0.97, z0 + q, '#6d7378', 14)
  caja(METAL, 0.55, 0.02, 0.4, 2.3, 0.955, z0 + 0.36, '#b8bcc0')
  caja(SMOOTH, 3, 0.7, 0.35, 1.6, 1.7, z0 + 0.2, '#e9e6df')
  r.solid(1.6, z0 + 0.36, 1.55, 0.4)
  const N = 3.9
  caja(SMOOTH, 0.95, 2, 0.06, N, 0, z0 + 0.08, '#dfe5e8')
  for (const s of [-1, 1]) caja(SMOOTH, 0.05, 2, 0.7, N + s * 0.46, 0, z0 + 0.4, '#dfe5e8')
  caja(SMOOTH, 0.95, 0.06, 0.7, N, 1.96, z0 + 0.4, '#dfe5e8')
  caja(SMOOTH, 0.06, 1.95, 0.8, N + 0.52, 0.02, z0 + 1.1, '#cfd6da', 0.25)
  const V = ['#c1443a', '#f2efe6', '#e0a24a', '#6f9a4c', '#d9772f', '#f7e08a', '#8a4a78']
  for (let e = 0; e < 5; e++) {
    caja(GLASS, 0.86, 0.02, 0.6, N, 0.15 + e * 0.37, z0 + 0.4, '#cfe6ea')
    for (let i = 0; i < 6; i++)
      caja(0, 0.11, 0.14 + ((i * 7 + e * 3) % 4) * 0.035, 0.3, N - 0.34 + i * 0.135, 0.17 + e * 0.37, z0 + 0.42, V[(i * 3 + e * 2) % 7])
  }
  r.solid(N, z0 + 0.4, 0.5, 0.4, 2)
  // cama y armario
  caja(L.wood + 1, 1.9, 0.3, 2.2, -0.2, 0, 3.2, '#6b4630')
  caja(L.canvas + 1, 1.8, 0.24, 2.1, -0.2, 0.3, 3.2, '#f2efe6')
  caja(L.canvas + 1, 1.84, 0.1, 1.4, -0.2, 0.48, 2.85, '#23407f')
  for (const s of [-1, 1]) caja(L.canvas + 1, 0.7, 0.14, 0.4, -0.2 + s * 0.45, 0.54, 4, '#fff')
  caja(L.wood + 1, 2, 1, 0.08, -0.2, 0, 4.35, '#6b4630')
  r.solid(-0.2, 3.2, 1, 1.15, 0.7)
  caja(L.wood + 1, 0.65, 2.2, 2, w / 2 - 0.4, 0, -1.4, '#8a5f3f')
  caja(METAL, 0.02, 0.3, 0.03, w / 2 - 0.74, 1, -1.35, '#d9dde0')
  caja(METAL, 0.02, 0.3, 0.03, w / 2 - 0.74, 1, -1.48, '#d9dde0')
  r.solid(w / 2 - 0.4, -1.4, 0.35, 1, 2.2)
  for (const [x, y, k] of [
    [-5.2, 1.7, '#7a9a6b'],
    [-0.4, 1.9, '#b87a4a'],
  ] as const) {
    caja(L.wood + 1, 0.9, 0.7, 0.04, x, y, z0 + 0.06, '#2a1c14')
    caja(0, 0.78, 0.58, 0.02, x, y + 0.06, z0 + 0.09, k)
  }
  g.cyl(0.25, 0.2, 0.45, -5.5, 0.22, 3.9, '#b5623f', 12)
  for (let i = 0; i < 9; i++)
    g.ball(
      0.22,
      -5.5 + Math.cos(i * 2.4) * 0.22,
      0.9 + (i % 4) * 0.16,
      3.9 + Math.sin(i * 2.4) * 0.22,
      i % 2 ? '#4d7a3f' : '#5f8f4c',
      0.6,
      1.3,
      0.6,
      0,
      1,
    )
  r.spots.push(
    { x: -3.2, z: -1.7, r: 1.2, label: 'Cambiar de canal', id: 'casa:tele' },
    { x: -3.2, z: 1.75, r: 1.1, label: 'Tumbarse en el sofá', id: 'sit:-3.2:1.75:3.1416' },
    { x: 4.4, z: 1, r: 1.1, label: 'Meterse en el jacuzzi', id: 'casa:jacuzzi' },
    { x: 3.6, z: -3, r: 1.2, label: 'Abrir la nevera', id: 'casa:nevera' },
    { x: 1.4, z: 2.9, r: 1, label: 'Dormir hasta mañana', id: 'casa:cama' },
    { x: 4.4, z: -1.4, r: 1.2, label: 'Abrir el armario', id: 'casa:armario' },
  )
}
let canal = 0,
  reloj = 0
const eje = new THREE.Matrix4()
/** Programas inventados que se pintan en la tele. */
function emite(c: CanvasRenderingContext2D, t: number) {
  const W = 384,
    H = 216,
    r = (x: number, y: number, w: number, h: number, k: string) => {
      c.fillStyle = k
      c.fillRect(x, y, w, h)
    }
  if (canal === 0) {
    r(0, 0, W, H, '#8fc3e0')
    c.fillStyle = '#b88a7f'
    for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.ellipse(i * 48 + 10, 170, 26, 60 + ((i * 37) % 50), 0, 0, 7)
      c.fill()
    }
    r(0, 160, W, 56, '#5f8f4c')
    c.fillStyle = '#ffe07a'
    c.beginPath()
    c.arc(300, 50 + Math.sin(t) * 4, 24, 0, 7)
    c.fill()
    r(0, 176, W, 40, '#1b3c8c')
    c.fillStyle = '#fff'
    c.font = '700 20px sans-serif'
    c.fillText('El temps: sol i 24° al Bages', 14, 202)
  } else if (canal === 1) {
    r(0, 0, W, H, '#3f8f47')
    for (let i = 0; i < 6; i++) r(i * 64, 0, 32, H, '#469a4e')
    c.strokeStyle = '#fff'
    c.lineWidth = 3
    c.strokeRect(12, 12, W - 24, H - 24)
    c.beginPath()
    c.moveTo(W / 2, 12)
    c.lineTo(W / 2, H - 12)
    c.arc(W / 2, H / 2, 34, 0, 7)
    c.stroke()
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#f4f6f6' : '#c22f2b'
      c.beginPath()
      c.arc(40 + i * 28 + Math.sin(t * 1.3 + i) * 12, 40 + ((i * 53) % 140) + Math.cos(t + i * 2) * 14, 6, 0, 7)
      c.fill()
    }
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(W / 2 + Math.sin(t * 1.1) * 130, H / 2 + Math.sin(t * 1.9) * 60, 4, 0, 7)
    c.fill()
  } else {
    r(0, 0, W, H, '#241a3a')
    for (let i = 0; i < 40; i++) r((i * 97 + t * 30) % W, (i * 53) % H, 2, 2, '#fff')
    c.fillStyle = '#f4b730'
    c.font = '700 34px sans-serif'
    c.fillText('Nit de cinema', 70, 100)
    c.font = '600 18px sans-serif'
    c.fillStyle = '#fff'
    c.fillText('Avui: «La riera dels estels»', 80, 136)
  }
}
export const hogar: Modulo = {
  lugar(g, q, k, pon) {
    const d = g.state.d
    if (q.id === 'casa') {
      const p = ESCALA.find(e => e.id === 'casa')!
      if (tiene(d, 'casa')) pon('Entrar en tu casa', k, () => g.act.enter(q, 'casa'))
      else
        pon('Casa en venta', k, async () => {
          const i = await g.ui.card(
            'Casa en venta',
            `Dos plantas con jardín. Tele grande, sofá, jacuzzi y nevera llena.${alcanza(d, p) ? '' : `\nTe faltan ${eur(p.precio - d.money)}.`}`,
            [{ t: 'Comprar la casa', price: eur(p.precio), main: true, off: !alcanza(d, p) }],
            { close: 'Seguir mirando' },
          )
          if (i < 0 || !g.state.pay(p.precio)) return
          q.name = 'Casa teva'
          logra(g, 'casa')
          await g.ui.card(
            '¡Ya tienes casa!',
            'Aparece en el mapa como «Casa teva». Dentro puedes dormir, comer, cambiarte y guardar la partida.',
            [],
            { close: 'Entrar a verla' },
          )
          return g.act.enter(q, 'casa')
        })
    }
    if (q.id === 'helipuerto' && !tiene(d, 'helicoptero')) {
      const p = ESCALA.find(e => e.id === 'helicoptero')!
      if (alcanza(d, p))
        pon('Mirar el helicóptero', k + 1, async () => {
          const i = await g.ui.card(
            'Helicóptero',
            'Biplaza, con el depósito lleno. Vuela por todo el término municipal.',
            [{ t: 'Comprarlo', price: eur(p.precio), main: true }],
            { close: 'Es mucho dinero' },
          )
          if (i < 0 || !g.state.pay(p.precio)) return
          logra(g, 'helicoptero')
          g.ui.toast('El helicóptero es tuyo. Súbete cuando quieras', 'good', 4000)
        })
    }
  },
  sala(g, id) {
    if (!id.startsWith('casa:')) return
    const s = g.state,
      q = id.slice(5)
    if (q === 'tele') {
      canal = (canal + 1) % 3
      g.audio.play('click')
      return null
    }
    if (q === 'armario') return armario(g, false)
    if (q === 'cama')
      return g.ui
        .fade(() => {
          g.act.pass(s.d.hour < 8 ? 8 - s.d.hour : 32 - s.d.hour)
          s.d.energia = 100
          s.d.copas = undefined
          g.save()
        })
        .then(() => g.ui.toast('Buenos días. Partida guardada', 'good'))
    if (q === 'jacuzzi') {
      g.x = 4.4
      g.z = 2.9
      g.y = -0.08
      g.yaw = Math.PI
      g.mode = 'sit'
      g.me.pose = 'sit'
      g.audio.play('splash', 0.5)
      s.d.energia = Math.min(100, s.d.energia + 40)
      g.ui.toast('Burbujas: recuperas energía', 'good')
      return null
    }
    if (q === 'nevera')
      return (async () => {
        const L = ['botifarra', 'formatge', 'pa', 'tomaquet', 'fuet', 'pomes'].filter(i => COMIDA[i]),
          N: Record<string, string> = {
            botifarra: 'Butifarra con alubias',
            formatge: 'Tabla de quesos',
            pa: 'Pan con tomate',
            tomaquet: 'Ensalada del huerto',
            fuet: 'Bocadillo de fuet',
            pomes: 'Fruta fresca',
          }
        const i = await g.ui.card(
          'Tu nevera',
          'Siempre llena. ¿Qué te apetece?',
          L.map(k => ({ t: N[k] })),
          { close: 'Cerrar la nevera' },
        )
        if (i >= 0) {
          s.consume(L[i])
          s.d.hambre = Math.min(100, s.d.hambre + 45)
          g.audio.play('coin')
          g.ui.toast(`${N[L[i]]}: hambre al ${Math.round(s.d.hambre)} %`, 'good')
        }
      })()
  },
  update(g, dt) {
    if (g.room) {
      if (g.room.kind !== 'casa') return
      reloj += dt
      const b = g.room.items.burbujas as THREE.InstancedMesh
      for (let i = 0; i < b.count; i++) {
        const f = (reloj * 0.7 + i * 0.37) % 1
        eje
          .makeScale(0.4 + f, 0.4 + f, 0.4 + f)
          .setPosition(3.45 + (((i * 53) % 100) / 100) * 1.9, 0.66 + f * 0.09, 1.8 + (((i * 31) % 100) / 100) * 1.6)
        b.setMatrixAt(i, eje)
      }
      b.instanceMatrix.needsUpdate = true
      if (Math.floor(reloj * 8) !== Math.floor((reloj - dt) * 8)) {
        const t = ((g.room.items.tele as THREE.Mesh).material as THREE.MeshBasicMaterial).map as THREE.CanvasTexture
        emite((t.image as HTMLCanvasElement).getContext('2d')!, reloj)
        t.needsUpdate = true
      }
      return
    }
    const a = Math.hypot(g.x - CASA.x, g.z - CASA.z)
    if (!casa && a < 330) casa = construye(g)
    if (casa) casa.visible = a < 380
    if (!pista && a < 330) pista = helipuerto(g)
    if (pista) pista.visible = a < 380
    if (tiene(g.state.d, 'casa')) {
      const q = g.map.places.find(p => p.id === 'casa')!
      q.name = 'Casa teva'
    }
  },
}
