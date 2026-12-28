/** Interiores añadidos con el plan de juego. Cada función completa una `Room` ya cerrada y con salida. */
import { interior } from './casa'
import * as THREE from 'three'
import type { Geo } from '../world/geo'
import { GLASS, L, METAL, SMOOTH } from '../world/surface'
import { rnd } from '../world/map'
import type { Room } from './interior'

/** Cartel de pared con texto. */
export function cartel(r: Room, texto: string, x: number, y: number, z: number, w: number, h: number, fondo: string, tinta = '#f5f8f9') {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w)
  const g = c.getContext('2d')!; g.fillStyle = fondo; g.fillRect(0, 0, c.width, c.height); g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'
  let s = c.height * .62; do g.font = `400 ${s--}px "Bowlby One",sans-serif`; while (g.measureText(texto).width > 470); g.fillText(texto, 256, c.height * .54)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: .6 })); m.position.set(x, y, z); r.scene.add(m)
}
export const SALAS: Record<string, { w: number; d: number; monta: (r: Room, g: Geo) => void }> = {
  casa: { w: 12.4, d: 9.4, monta: interior },
  estanc: { w: 7, d: 6, monta(r, g) {
    const z = -r.d / 2
    g.layer = L.wood + 1; g.box(4.6, 1.02, .7, -.4, .51, -1, '#6b4630'); g.layer = SMOOTH; g.box(4.8, .06, .85, -.4, 1.05, -1, '#e4dfd2'); g.layer = 0; r.solid(-.4, -1, 2.4, .45)
    // vitrina de cajetillas lisas, sin marcas
    g.box(6.4, 1.9, .1, 0, 1.75, z + .06, '#3a2a20')
    for (let f = 0; f < 5; f++) { g.box(6.3, .03, .22, 0, .95 + f * .36, z + .2, '#8a6a4a'); for (let i = 0; i < 40; i++) g.box(.1, .24, .1, -3 + i * .154, 1.09 + f * .36, z + .2, ['#8d9296', '#6d7276', '#a9713f', '#5a6f7f', '#b9b3a4'][Math.floor(rnd(i * 3 + f * 17) * 5)]) }
    g.layer = METAL; g.box(.35, .28, .35, 1.3, 1.22, -1.05, '#b8bcc0'); g.layer = GLASS; g.box(.7, .3, .4, -2, 1.23, -.95, '#9fc0c6'); g.layer = 0; for (let i = 0; i < 9; i++) g.cyl(.03, .03, .16, -2.25 + i * .06, 1.2, -.95, ['#c22f2b', '#2f7054', '#f4b730'][i % 3], 6)
    // expositor de prensa y postales
    g.box(.5, 1.6, 1.8, 3, .8, .9, '#4a4f55'); for (let i = 0; i < 12; i++) g.box(.04, .3, .36, 2.73, .4 + Math.floor(i / 4) * .42, .25 + i % 4 * .43, ['#e9e6df', '#7ab8cf', '#e0a24a', '#6f9a4c'][i % 4]); r.solid(3, .9, .35, .95, 2)
    cartel(r, 'Estanc', 0, 2.88, z + .02, 1.9, .42, '#5a2f1f', '#f4d58a'); r.npc('Remei', -.4, -1.8, 0, 'talk', 63)
    r.spots.push({ x: -.4, z: -.1, r: 1.7, label: 'Comprar en el estanco', id: 'estanc' })
  } },
  cap: { w: 10, d: 8, monta(r, g) {
    const z = -r.d / 2
    g.layer = SMOOTH; g.box(3.4, 1.05, .7, -2.6, .52, -1.6, '#e9eef0'); g.box(3.5, .05, .85, -2.6, 1.07, -1.6, '#3f7f8f'); g.layer = 0; r.solid(-2.6, -1.6, 1.8, .45); g.box(.5, .34, .05, -3.2, 1.35, -1.7, '#1d2126'); g.box(.08, .2, .08, -3.2, 1.18, -1.7, '#1d2126')
    // camilla, biombo y tensiómetro
    g.layer = METAL; for (const [x, q] of [[2.2, -2.9], [4.1, -2.9], [2.2, -2.2], [4.1, -2.2]]) g.box(.05, .6, .05, x, .3, q, '#b8bcc0'); g.layer = SMOOTH; g.box(2.1, .16, .8, 3.15, .68, -2.55, '#dfe8ec'); g.box(.5, .14, .7, 4, .8, -2.55, '#fff'); r.solid(3.15, -2.55, 1.05, .42)
    for (let i = 0; i < 3; i++) g.box(.7, 1.7, .04, 1.25, .95, -3.4 + i * .72, i % 2 ? '#cfe3e6' : '#dcebed', i % 2 ? 1.25 : 1.9); r.solid(1.25, -2.7, .12, 1)
    g.layer = METAL; g.box(.05, 1.5, .05, 4.6, .75, -1.6, '#b8bcc0'); g.layer = 0; g.box(.24, .3, .1, 4.6, 1.5, -1.6, '#23303a')
    for (let i = 0; i < 4; i++) { g.layer = SMOOTH; g.box(.5, .06, .5, -4.4, .45, .1 + i * .62, '#3f7f8f'); g.box(.06, .5, .5, -4.66, .75, .1 + i * .62, '#3f7f8f'); g.layer = 0 } r.solid(-4.45, 1, .35, 1.25, .6)
    for (let i = 0; i < 3; i++) g.box(.5, .7, .02, -3.6 + i * .8, 2, z + .03, ['#cfe3e6', '#f2e6c8', '#dbe7cf'][i])
    cartel(r, 'Centre mèdic', -2.6, 2.75, z + .03, 2.6, .42, '#3f7f8f'); r.npc('Doctora Vives', -2.6, -2.5, 0, 'talk', 34); r.npc('Benet', -4.35, .72, Math.PI / 2, 'sit', 19)
    r.spots.push({ x: -2.6, z: -.7, r: 1.8, label: 'Hablar con la doctora', id: 'cap' })
  } }
}
