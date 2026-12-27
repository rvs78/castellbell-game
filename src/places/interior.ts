import * as THREE from 'three'
import { Geo } from '../world/geo'
import { solid, L, GLASS, METAL } from '../world/surface'
import { Level, Place, Solid, boxRing, pushOut, rnd } from '../world/map'
import type { Pose } from '../player/avatar'
import { human, Figure, Kind } from '../player/people'

export interface RoomSpot { x: number; z: number; r: number; label: string; id: string }
export interface Guest { a: Figure; name: string }
/** Interior pequeño con su propia escena y colisiones. */
const ROLE: Record<string, Kind> = { bar: 'waiter', pharmacy: 'pharm', garage: 'worker', police: 'police' }
export class Room implements Level {
  scene = new THREE.Scene(); solids: Solid[] = []; spots: RoomSpot[] = []; guests: Guest[] = []; w = 11; d = 9; start = { x: 0, z: 3.4, yaw: Math.PI }; items: Record<string, THREE.Object3D> = {}
  constructor(public place: Place, public kind: string) {
    this.scene.background = new THREE.Color('#1a1512'); this.scene.add(new THREE.HemisphereLight('#fff3dd', '#6b5540', .8)); const l = new THREE.DirectionalLight('#ffe2b5', 1.6); l.position.set(3, 8, 5); this.scene.add(l)
    const g = new Geo(); if (kind === 'shop') { this.w = 14; this.d = 13; this.start.z = 5.4 } if (kind === 'townhall') { this.w = 13; this.d = 10; this.start.z = 4 }
    const cova = place.id === 'lacova', bar = kind === 'bar', wall = bar ? new THREE.Color(place.color).lerp(new THREE.Color('#f2e6d0'), .72) : kind === 'shop' ? '#c3cbc8' : '#d8cdb6', { w, d } = this
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) g.box(1, .1, 1, i - w / 2 + .5, -.05, j - d / 2 + .5, (i + j) % 2 ? (cova ? '#5a3d30' : bar ? '#b98a62' : '#aaa69c') : (cova ? '#523729' : bar ? '#a87a55' : '#a09b90'))
    if (cova) { g.layer = L.stone + 1; g.box(w, 3.2, .2, 0, 1.6, -d / 2 - .1, '#5f5040'); g.box(.6, 3.2, .6, -w / 2 + 1, 1.6, .2, '#6e5e4c'); g.layer = 0; g.box(.4, .5, .03, -w / 2 + 1, 1.7, .52, '#f2efe6'); g.box(.3, .4, .04, -w / 2 + 1, 1.7, .53, '#6d7f86'); this.solid(-w / 2 + 1, .2, .32, .32, 3) }
    g.layer = L.plaster + 1; if (!cova) g.box(w, 3.2, .2, 0, 1.6, -d / 2 - .1, wall); for (const s of [-1, 1]) g.box(.2, 3.2, d, s * (w / 2 + .1), 1.6, 0, wall); for (const s of [-1, 1]) g.box(w / 2 - .8, 1, .2, s * (w / 4 + .4), .5, d / 2 + .1, wall); g.layer = 0
    if (!cova) g.box(w, .9, .04, 0, .45, -d / 2 + .02, bar ? place.color : '#c9bba4'); this.spots.push({ x: 0, z: d / 2 - .7, r: 1.2, label: 'Salir a la calle', id: 'exit' })
    if (bar) this.bar(g); else if (kind === 'shop') this.shop(g); else this.hall(g)
    const m = new THREE.Mesh(g.build(), solid); this.scene.add(m)
  }
  private solid(x: number, z: number, hx: number, hz: number, top = 1.2) { this.solids.push({ r: boxRing(x, z, hx, hz), bottom: -1, top }) }
  private npc(name: string, x: number, z: number, yaw: number, pose: Pose, seed: number) { let n = seed; const a = human(this.guests.length ? 'adult' : ROLE[this.place.kind] ?? 'adult', () => rnd(n += 1.7)); a.root.position.set(x, 0, z); a.root.rotation.y = yaw; a.pose = pose; this.scene.add(a.root); this.guests.push({ a, name }); return a }
  private bar(g: Geo) {
    const p = this.place, w = this.w, d = this.d, big = !!p.star
    const cova = p.id === 'lacova'; g.layer = L.wood + 1; g.box(6.6, 1.05, .8, -1.6, .52, -2.6, cova ? '#4a2a1a' : '#6b4630'); g.box(6.8, .08, 1, -1.6, 1.08, -2.6, cova ? '#7a4a2a' : '#3a2a20'); g.layer = 0; if (cova) for (let i = 0; i < 8; i++) g.box(.62, .7, .04, -4.5 + i * .83, .55, -2.19, '#3a2014'); this.solid(-1.6, -2.6, 3.4, .5); this.solid(-1.6, -d / 2 + .3, 3.4, .3, 3)
    for (const y of [1.35, 1.85, 2.35]) { g.box(6, .06, .32, -1.6, y, -d / 2 + .2, '#4b3322'); for (let i = 0; i < 22; i++) { g.layer = GLASS; g.cyl(.045, .055, .24 + rnd(i + y) * .1, -4.4 + i * .26, y + .16, -d / 2 + .2, ['#2f6b46', '#8c2f39', '#d9a441', '#cfd8d8', '#5a3a24'][Math.floor(rnd(i * y + 3) * 5)], 6); g.layer = 0 } }
    g.layer = METAL; g.box(.55, .5, .45, -3.6, 1.36, -2.65, '#b8bcc0'); g.layer = 0; g.box(.18, .5, .18, -1.2, 1.36, -2.5, '#d9a441'); if (cova) { g.layer = GLASS; g.box(2.1, .34, .5, .4, 1.32, -2.6, '#7fa3ab'); g.layer = METAL; g.box(2.14, .04, .54, .4, 1.51, -2.6, '#c9ccce'); g.box(2.14, .05, .54, .4, 1.14, -2.6, '#c9ccce'); g.layer = 0 } else g.box(1, .32, .4, .4, 1.28, -2.6, '#a9cfd6')
    for (let i = 0; i < 4; i++) { g.cyl(.2, .2, .06, -3.9 + i * 1.5, .76, -1.75, '#8c2f39', 8); g.cyl(.03, .16, .74, -3.9 + i * 1.5, .37, -1.75, '#7f868c', 6) }
    this.spots.push({ x: -1.6, z: -1.6, r: 2.3, label: 'Pedir en la barra', id: 'order' }); this.npc(['Quim', 'Rosa', 'Lourdes', 'Hassan', 'Pere'][p.g % 5], -1.6, -3.4, 0, 'talk', p.g * 3.3 + 5)
    const seat = cova ? '#6a2320' : p.id === 'hostalnou' ? '#2f211a' : '#6b4630', T = big ? [[-3.6, 1.2], [-.9, 1.4], [3.6, .4]] : [[-3.4, 1.3], [3.2, 1]]
    T.forEach(([x, z], i) => { if (p.id === 'hostalnou') { g.box(.98, .08, .98, x, .77, z, '#17171a'); g.box(1, .3, 1, x, .64, z, '#1c1c20'); for (const q of [-1, 1]) { g.cyl(.03, .02, .17, x + q * .22, .9, z - .3, '#dfe9ec', 6); g.box(.14, .03, .2, x + q * .28, .83, z + .1, '#a81f28') } } else g.box(.9, .06, .9, x, .76, z, cova ? '#d8d0c2' : '#8a5a2f'); g.box(.1, .75, .1, x, .37, z, '#3a2a20'); this.solid(x, z, .45, .45); for (const s of [-1, 1]) { g.box(.42, .06, .42, x + s * .85, .46, z, seat); g.box(.36, .45, .36, x + s * .85, .22, z, cova ? '#3f1613' : '#4b3322'); g.box(.05, .5, .42, x + s * 1.05, .75, z, seat) } g.cyl(.05, .04, .16, x + .15, .87, z, '#d9a441', 6); this.npc(['Josep', 'Carme', 'Manel', 'Dolors', 'Kike', 'Núria'][(i + p.g) % 6], x - .85, z, Math.PI / 2, 'sit', i * 11 + p.g); if (i === 0) this.spots.push({ x: x + .85, z, r: .9, label: 'Sentarse', id: 'sit:' + (x + .85) + ':' + z + ':' + -Math.PI / 2 }) })
    if (p.id === 'jackpot') { for (const [i, x] of [2.9, 3.9, 4.9].entries()) { g.box(.75, 1.75, .6, x, .88, -d / 2 + .4, ['#b3262e', '#1d3f8f', '#f2b632'][i]); g.box(.55, .4, .05, x, 1.3, -d / 2 + .72, '#fff6cf'); g.box(.6, .2, .1, x, 1.68, -d / 2 + .72, '#f2efe6') } this.solid(3.9, -d / 2 + .4, 1.5, .35, 2); this.spots.push({ x: 3.9, z: -d / 2 + 1.5, r: 1.3, label: 'Jugar a la tragaperras', id: 'slot' }) }
    if (p.id === 'hostalnou') { g.box(2.2, 1.6, 1, 4, .8, -d / 2 + .6, '#a9573a'); g.box(.9, .5, .1, 4, 1.05, -d / 2 + 1.1, '#ffb04a'); g.box(.8, 1.7, .6, 4, 2.4, -d / 2 + .5, '#a9573a'); this.solid(4, -d / 2 + .6, 1.2, .6, 3); this.spots.push({ x: 4, z: -d / 2 + 1.9, r: 1.2, label: 'Repartir pizzas', id: 'job:hostalnou' }) }
    if (p.id === 'lacova') { for (let i = 0; i < 3; i++) g.add(new THREE.CylinderGeometry(.48, .48, .9, 12), '#8a5a2f', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(2.9 + i * 1.05, .55, -d / 2 + .6)); g.box(3.4, .1, .9, 3.9, .08, -d / 2 + .6, '#4b3322'); this.solid(3.9, -d / 2 + .6, 1.7, .55); this.spots.push({ x: 3.9, z: -d / 2 + 1.8, r: 1.3, label: 'Pedir un encargo', id: 'job:lacova' }); g.box(1.6, .9, .05, 3.9, 2.1, -d / 2 + .05, '#23272e'); g.box(1.4, .06, .06, 3.9, 2.3, -d / 2 + .08, '#f2efe6'); g.box(1, .05, .06, 3.8, 2.1, -d / 2 + .08, '#f2efe6') }
    void w
  }
  private hall(g: Geo) {
    const d = this.d; g.box(7, 1.05, .8, 0, .52, -2.2, '#7a5a3a'); g.box(7.2, .07, 1, 0, 1.07, -2.2, '#e9e6df'); this.solid(0, -2.2, 3.6, .5); this.npc('Berta', -1.6, -3.1, 0, 'talk', 41); this.npc('Ferran', 1.6, -3.1, 0, 'idle', 77); g.box(1.3, 1.6, .05, 0, 2, -d / 2 + .05, '#f4c430'); for (let i = 0; i < 4; i++) g.box(1.3, .18, .06, 0, 1.4 + i * .4, -d / 2 + .06, '#c1272d')
    for (const s of [-1, 1]) { g.box(2, .08, .5, s * 4.5, .46, 1.5, '#8a5a2f'); g.box(1.7, .44, .3, s * 4.5, .22, 1.5, '#4a4f55'); this.solid(s * 4.5, 1.5, 1, .25, .5); g.cyl(.25, .2, .5, s * 5.8, .25, 3.9, '#b5623f', 8); g.ball(.5, s * 5.8, .95, 3.9, '#4d7a3f', 1, 1.2, 1, 0, 0) }
    this.npc('Encarna', 4.2, 1.5, Math.PI, 'sit', 13); this.spots.push({ x: -1.6, z: -1.2, r: 1.5, label: 'Hablar en ventanilla', id: 'desk' }, { x: 1.6, z: -1.2, r: 1.5, label: 'Pedir un encargo', id: 'job:ajuntament' })
  }
  private shop(g: Geo) {
    const C = ['#c1443a', '#f2efe6', '#e0a24a', '#6f9a4c', '#7ab8cf', '#d9772f']
    for (const [i, x] of [-4, 0, 4].entries()) { g.box(1.1, 1.5, 5.5, x, .75, -.6, '#a9b0ae'); this.solid(x, -.6, .6, 2.8, 1.7); for (const y of [.35, .8, 1.25]) for (const s of [-1, 1]) for (let k = 0; k < 13; k++) g.box(.24, .3, .3, x + s * .5, y, -3.1 + k * .41, C[Math.floor(rnd(k + y * 9 + i * 31 + s) * 6)]) }
    g.box(12, 1.1, .9, 0, .55, -5.9, '#eef3f1'); g.box(12, .5, .06, 0, 1.35, -5.5, '#a9cfd6'); for (let i = 0; i < 16; i++) g.ball(.16, -5.5 + i * .73, 1.2, -5.9, i % 3 ? '#a8443a' : '#d98a7a', 1.3, .7, 1, 0, 0); this.solid(0, -5.9, 6.2, .5, 2); this.npc('Marisa', -2, -6.05, 0, 'idle', 21)
    g.box(1.9, .95, .8, 4.4, .47, 4, '#2c7a4b'); this.solid(4.4, 4, 1, .45); this.npc('Toni', 4.4, 3.1, 0, 'idle', 55); this.npc('Clienta', -2, .4, .5, 'talk', 91)
    this.spots.push({ x: -2, z: -4.7, r: 1.5, label: 'Mostrador de carne', id: 'shop:carn' }, { x: 2, z: -4.7, r: 1.5, label: 'Quesos y fiambre', id: 'shop:formatge' }, { x: -2, z: -1, r: 1.2, label: 'Pan y despensa', id: 'shop:rebost' }, { x: 2, z: -1, r: 1.2, label: 'Fruta y bebidas', id: 'shop:fruita' }, { x: 4.4, z: 5, r: 1.3, label: 'Pasar por caja', id: 'checkout' }, { x: -5.8, z: 4.4, r: 1.3, label: 'Repartir pedidos', id: 'job:bonarea' }); g.box(1.2, .9, .8, -6, .45, 4.4, '#c9a66b'); this.solid(-6, 4.4, .6, .4)
  }
  ground() { return 0 }
  water() { return null }
  collide(x: number, z: number, r: number, y: number) { let hit = false; for (const s of this.solids) { if (y > s.top - .2) continue; const q = pushOut(s.r, x, z, r); if (q) { [x, z] = q; hit = true } } const a = this.w / 2 - r, b = this.d / 2 - r, X = Math.max(-a, Math.min(a, x)), Z = Math.max(-b, Math.min(b, z)); return { x: X, z: Z, hit: hit || X !== x || Z !== z } }
  update(dt: number) { for (const g of this.guests) g.a.update(dt) }
  dispose() { for (const g of this.guests) g.a.dispose(); this.scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() }) }
}
