import * as THREE from 'three'
import { Geo } from '../world/geo'
import { solid, L, GLASS, METAL, SMOOTH } from '../world/surface'
import { Level, Place, Solid, boxRing, pushOut, rnd } from '../world/map'
import type { Pose } from '../player/avatar'
import { human, Figure, Kind } from '../player/people'
import { SALAS, cartel } from './salas'

export interface RoomSpot { x: number; z: number; r: number; label: string; id: string }
export interface Guest { a: Figure; name: string }
/** Interior pequeño con su propia escena y colisiones. */
const ROLE: Record<string, Kind> = { bar: 'waiter', pharmacy: 'pharm', garage: 'worker', police: 'police', bakery: 'waiter', cap: 'pharm' }
export class Room implements Level {
  scene = new THREE.Scene(); solids: Solid[] = []; spots: RoomSpot[] = []; guests: Guest[] = []; w = 11; d = 9; start = { x: 0, z: 3.4, yaw: Math.PI }; items: Record<string, THREE.Object3D> = {}
  constructor(public place: Place, public kind: string) {
    this.scene.background = new THREE.Color('#1a1512'); this.scene.add(new THREE.HemisphereLight('#fff3dd', '#6b5540', .8)); const l = new THREE.DirectionalLight('#ffe2b5', 1.6); l.position.set(3, 8, 5); this.scene.add(l)
    const g = new Geo(); if (kind === 'shop') { this.w = 14; this.d = 13; this.start.z = 5.4 } if (kind === 'bakery') { this.w = 8; this.d = 7; this.start.z = 2.4 } if (kind === 'townhall') { this.w = 13; this.d = 10; this.start.z = 4 }
    const sala = SALAS[kind]; if (sala) { this.w = sala.w; this.d = sala.d; this.start.z = sala.d / 2 - 1 }
    const cova = place.id === 'lacova', bar = kind === 'bar', wall = bar ? new THREE.Color(place.color).lerp(new THREE.Color('#f2e6d0'), .72) : kind === 'shop' ? '#c3cbc8' : kind === 'bakery' ? '#efe4cf' : '#d8cdb6', { w, d } = this
    g.layer = kind === 'bakery' || bar ? L.losa + 1 : L.concrete + 1; g.box(w, .1, d, 0, -.05, 0, cova ? '#9a7f6c' : bar ? '#b08d6b' : kind === 'bakery' ? '#c9b8a0' : '#aaa69c'); g.layer = 0
    if (cova) { g.layer = L.rubble + 1; g.box(w, 3.2, .2, 0, 1.6, -d / 2 - .1, '#a08d74'); g.layer = L.losa + 1; g.box(.6, 3.2, .6, -w / 2 + 1, 1.6, .2, '#8a7a6a'); g.layer = 0; for (const [q, y, c] of [[-.12, 1.95, '#6d7f86'], [.14, 1.6, '#a8895f'], [-.1, 1.3, '#7f8f6a']] as const) { g.box(.24, .3, .03, -w / 2 + 1 + q, y, .51, '#2a1c14'); g.box(.18, .24, .03, -w / 2 + 1 + q, y, .52, c) } this.solid(-w / 2 + 1, .2, .32, .32, 3) }
    g.layer = L.canvas + 1; if (!cova) g.box(w, 3.2, .2, 0, 1.6, -d / 2 - .1, wall); for (const s of [-1, 1]) g.box(.2, 3.2, d, s * (w / 2 + .1), 1.6, 0, wall); for (const s of [-1, 1]) g.box(w / 2 - .8, 1, .2, s * (w / 4 + .4), .5, d / 2 + .1, wall); g.layer = 0
    if (!cova) g.box(w, .9, .04, 0, .45, -d / 2 + .02, bar ? place.color : '#c9bba4'); this.spots.push({ x: 0, z: d / 2 - .7, r: 1.2, label: 'Salir a la calle', id: 'exit' })
    if (bar) this.bar(g); else if (kind === 'bakery') this.bakery(g); else if (kind === 'shop') this.shop(g); else if (sala) sala.monta(this, g); else this.hall(g)
    const m = new THREE.Mesh(g.build(), solid); this.scene.add(m)
  }
  solid(x: number, z: number, hx: number, hz: number, top = 1.2) { this.solids.push({ r: boxRing(x, z, hx, hz), bottom: -1, top }) }
  npc(name: string, x: number, z: number, yaw: number, pose: Pose, seed: number) { let n = seed; const a = human(this.guests.length ? 'adult' : ROLE[this.place.kind] ?? 'adult', () => rnd(n += 1.7)); a.root.position.set(x, 0, z); a.root.rotation.y = yaw; a.pose = pose; this.scene.add(a.root); this.guests.push({ a, name }); return a }
  private bar(g: Geo) {
    const p = this.place, w = this.w, d = this.d, big = !!p.star
    const cova = p.id === 'lacova'; g.layer = L.wood + 1; g.box(6.6, 1.05, .8, -1.6, .52, -2.6, cova ? '#4a2a1a' : '#6b4630'); g.box(6.8, .08, 1, -1.6, 1.08, -2.6, cova ? '#7a4a2a' : '#3a2a20'); g.layer = 0; if (cova) for (let i = 0; i < 8; i++) g.box(.62, .7, .04, -4.5 + i * .83, .55, -2.19, '#3a2014'); this.solid(-1.6, -2.6, 3.4, .5); this.solid(-1.6, -d / 2 + .3, 3.4, .3, 3)
    for (const y of [1.35, 1.85, 2.35]) { g.box(6, .06, .32, -1.6, y, -d / 2 + .2, '#4b3322'); for (let i = 0; i < 22; i++) { g.layer = GLASS; g.cyl(.045, .055, .24 + rnd(i + y) * .1, -4.4 + i * .26, y + .16, -d / 2 + .2, ['#2f6b46', '#8c2f39', '#d9a441', '#cfd8d8', '#5a3a24'][Math.floor(rnd(i * y + 3) * 5)], 6); g.layer = 0 } }
    g.layer = METAL; g.box(.55, .5, .45, -3.6, 1.36, -2.65, '#b8bcc0'); g.layer = 0; g.box(.18, .5, .18, -1.2, 1.36, -2.5, '#d9a441'); if (cova) { g.layer = GLASS; g.box(2.1, .34, .5, .4, 1.32, -2.6, '#7fa3ab'); g.layer = METAL; g.box(2.14, .04, .54, .4, 1.51, -2.6, '#c9ccce'); g.box(2.14, .05, .54, .4, 1.14, -2.6, '#c9ccce'); g.layer = 0 } else g.box(1, .32, .4, .4, 1.28, -2.6, '#a9cfd6')
    for (let i = 0; i < 4; i++) { g.cyl(.2, .2, .06, -3.9 + i * 1.5, .76, -1.75, '#8c2f39', 8); g.cyl(.03, .16, .74, -3.9 + i * 1.5, .37, -1.75, '#7f868c', 6) }
    this.spots.push({ x: -1.6, z: -1.6, r: 2.3, label: 'Pedir en la barra', id: 'order' }); this.npc(['Tomàs', 'Rosa', 'Lourdes', 'Hassan', 'Pere'][p.g % 5], -1.6, -3.4, 0, 'talk', p.g * 3.3 + 5)
    const seat = cova ? '#6a2320' : p.id === 'hostalnou' ? '#2f211a' : '#6b4630', T = big ? [[-3.6, 1.2], [-.9, 1.4], [3.6, .4]] : [[-3.4, 1.3], [3.2, 1]]
    T.forEach(([x, z], i) => { if (p.id === 'hostalnou') { g.box(.98, .08, .98, x, .77, z, '#17171a'); g.box(1, .3, 1, x, .64, z, '#1c1c20'); for (const q of [-1, 1]) { g.cyl(.03, .02, .17, x + q * .22, .9, z - .3, '#dfe9ec', 6); g.box(.14, .03, .2, x + q * .28, .83, z + .1, '#a81f28') } } else { g.layer = SMOOTH; g.box(cova ? .8 : .9, .05, cova ? 1.15 : .9, x, .75, z, cova ? '#e3ddd2' : '#8a5a2f'); if (cova) for (let q = 0; q < 5; q++) g.box(.5 - q * .06, .004, .012, x - .1 + q * .05, .777, z - .45 + q * .21, '#a49c90', q * .5); g.layer = 0 } g.layer = METAL; g.box(.08, .72, .08, x, .37, z, '#33302d'); g.box(.5, .03, .5, x, .02, z, '#33302d'); g.layer = 0; this.solid(x, z, .45, .45); for (const s of [-1, 1]) for (const o of cova ? [-.3, .3] : [0]) this.chair(g, x + s * .85, z + o, s, seat, cova ? '#6b3320' : '#4b3322'); g.cyl(.05, .04, .16, x + .15, .87, z, '#d9a441', 6); this.npc(['Josep', 'Carme', 'Manel', 'Dolors', 'Kike', 'Núria'][(i + p.g) % 6], x - .85, z, Math.PI / 2, 'sit', i * 11 + p.g); if (i === 0) this.spots.push({ x: x + .85, z, r: .9, label: 'Sentarse', id: 'sit:' + (x + .85) + ':' + z + ':' + -Math.PI / 2 }) })
    const lado = p.id === 'lacova' || p.id === 'hostalnou'; if (lado) { this.tragaperras(g, w / 2 - .36, 3.1, -Math.PI / 2, '#b3262e'); this.spots.push({ x: w / 2 - 1.4, z: 3.1, r: 1, label: 'Jugar a la tragaperras', id: 'slot' }) } else { for (const [i, x] of (p.id === 'jackpot' ? [2.7, 3.6, 4.5] : [3.9]).entries()) this.tragaperras(g, x, -d / 2 + .38, 0, ['#b3262e', '#1d3f8f', '#2f7054'][i]); this.spots.push({ x: p.id === 'jackpot' ? 3.6 : 3.9, z: -d / 2 + 1.5, r: 1.3, label: 'Jugar a la tragaperras', id: 'slot' }) }
    if (p.id === 'jackpot') for (const [z, c, id, n] of [[2, '#2a3f9c', 'naves', "Pluja d'estels"], [3.3, '#c9742c', 'saltos', 'Pujada al castell']] as const) { this.recreativa(g, w / 2 - .42, z, c, id); this.spots.push({ x: w / 2 - 1.5, z, r: .85, label: `Jugar a ${n}`, id }) }
    if (p.id === 'hostalnou') { g.box(2.2, 1.6, 1, 4, .8, -d / 2 + .6, '#a9573a'); g.box(.9, .5, .1, 4, 1.05, -d / 2 + 1.1, '#ffb04a'); g.box(.8, 1.7, .6, 4, 2.4, -d / 2 + .5, '#a9573a'); this.solid(4, -d / 2 + .6, 1.2, .6, 3); this.spots.push({ x: 4, z: -d / 2 + 1.9, r: 1.2, label: 'Repartir pizzas', id: 'job:hostalnou' }) }
    if (p.id === 'lacova') { for (let i = 0; i < 3; i++) g.add(new THREE.CylinderGeometry(.48, .48, .9, 12), '#8a5a2f', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(2.9 + i * 1.05, .55, -d / 2 + .6)); g.box(3.4, .1, .9, 3.9, .08, -d / 2 + .6, '#4b3322'); this.solid(3.9, -d / 2 + .6, 1.7, .55); this.spots.push({ x: 3.9, z: -d / 2 + 1.8, r: 1.3, label: 'Pedir un encargo', id: 'job:lacova' }); g.box(1.6, .9, .05, 3.9, 2.1, -d / 2 + .05, '#23272e'); g.box(1.4, .06, .06, 3.9, 2.3, -d / 2 + .08, '#f2efe6'); g.box(1, .05, .06, 3.8, 2.1, -d / 2 + .08, '#f2efe6') }
    void w
  }
  /** Pieza girada alrededor del mueble. */
  private pieza(g: Geo, x: number, z: number, a: number) { const s = Math.sin(a), c = Math.cos(a); return (w: number, h: number, d: number, u: number, y: number, v: number, q: string, rx = 0) => g.box(w, h, d, x + u * c + v * s, y, z - u * s + v * c, q, a, 0, rx) }
  /** Tragaperras: mueble, pantalla con tres sietes, bandeja, botones y luces. */
  private tragaperras(g: Geo, x: number, z: number, a: number, c: string) {
    const b = this.pieza(g, x, z, a); g.layer = SMOOTH; b(.7, .82, .56, 0, .41, 0, '#22262c'); b(.72, .78, .5, 0, 1.2, -.03, c); b(.76, .3, .54, 0, 1.74, -.01, '#f2b632'); b(.6, .06, .3, 0, .85, .3, '#c9ced1'); g.layer = 0
    b(.6, .46, .02, 0, 1.27, .23, '#101318'); for (const u of [-1, 0, 1]) { b(.17, .34, .02, u * .19, 1.27, .245, '#fbf7ea'); b(.1, .035, .01, u * .19, 1.35, .26, '#c22f2b'); b(.035, .17, .01, u * .19 + .02, 1.26, .26, '#c22f2b') }
    for (const u of [-1, 0, 1]) { b(.1, .035, .01, u * .16, 1.8, .27, '#b3262e'); b(.035, .14, .01, u * .16 + .02, 1.73, .27, '#b3262e') } for (let i = 0; i < 5; i++) b(.07, .03, .05, -.2 + i * .1, .895, .33, ['#c22f2b', '#f4f6f6', '#f2b632', '#f4f6f6', '#2f7054'][i]); b(.4, .1, .06, 0, .3, .29, '#8d9296'); this.solid(x, z, a ? .3 : .38, a ? .38 : .3, 2)
  }
  /** Mueble de recreativa con pantalla inclinada, palanca y botones. */
  private recreativa(g: Geo, x: number, z: number, c: string, id: string) {
    const b = this.pieza(g, x, z, -Math.PI / 2); g.layer = SMOOTH; b(.68, .95, .7, 0, .475, 0, '#1b1e26'); for (const s of [-1, 1]) { b(.04, 1.85, .74, s * .36, .925, 0, c) } b(.68, .1, .42, 0, .98, .2, '#2a2f3a'); b(.68, .9, .3, 0, 1.42, -.2, '#14171d'); b(.7, .26, .5, 0, 1.78, -.05, c); g.layer = 0
    b(.56, .6, .02, 0, 1.34, -.02, id === 'naves' ? '#0d1440' : '#f2b46a', -.22); for (let i = 0; i < 14; i++) { const u = -.22 + (i % 5) * .11, y = 1.5 - Math.floor(i / 5) * .12; if (id === 'naves') b(.05, .035, .01, u, y, .02 - (y - 1.34) * .2, ['#ff6b8a', '#4aa3ff', '#45b88a'][Math.floor(i / 5)], -.22); else b(.1, .025, .01, u, y - (i % 2) * .06, .02 - (y - 1.34) * .2, '#6b4327', -.22) }
    b(.5, .13, .01, 0, 1.78, .205, '#fbf7ea'); b(.4, .05, .01, 0, 1.78, .215, c); b(.03, .13, .03, -.18, 1.08, .26, '#c9ced1'); b(.06, .06, .06, -.18, 1.16, .26, '#c22f2b'); for (const [u, q] of [[.08, '#f2b632'], [.2, '#4aa3ff']] as const) b(.06, .03, .06, u, 1.045, .27, q); b(.16, .22, .02, 0, .5, .36, '#3a4048'); this.solid(x, z, .36, .38, 2)
  }
  /** Silla de madera con respaldo de travesaños; s = lado de la mesa. */
  private chair(g: Geo, x: number, z: number, s: number, seat: string, wood: string) { const w = L.wood + 1; g.layer = SMOOTH; g.box(.42, .05, .42, x, .46, z, seat); g.layer = w; for (const a of [-1, 1]) { g.box(.04, .46, .04, x - s * .18, .23, z + a * .18, wood); g.box(.04, .95, .04, x + s * .2, .475, z + a * .18, wood) } for (const y of [.62, .76, .9]) g.box(.025, .07, .34, x + s * .2, y, z, wood); g.box(.36, .03, .03, x, .2, z + .18, wood); g.box(.36, .03, .03, x, .2, z - .18, wood); g.layer = 0 }
  private bakery(g: Geo) {
    const w = this.w, d = this.d, pan = ['#c98a45', '#b8752f', '#d9a45c', '#a9652a']; g.layer = L.wood + 1; g.box(5.4, .62, .8, -.6, .31, -1.2, '#8a5a36'); g.box(w, 1, .06, 0, .5, -d / 2 + .04, '#6b4630'); g.layer = GLASS; g.box(5.3, .6, .75, -.6, .95, -1.2, '#9fc0c6'); g.layer = SMOOTH; g.box(5.5, .05, .85, -.6, 1.27, -1.2, '#e9e4d8'); g.layer = 0; this.solid(-.6, -1.2, 2.8, .5)
    for (let i = 0; i < 18; i++) { const x = -3 + i * .285; g.ball(.1, x, 1.36, -1.05 - (i % 2) * .25, pan[i % 4], 1.2, .6, 1, 1) }
    for (const y of [1.15, 1.6, 2.05]) { g.layer = L.wood + 1; g.box(6, .05, .42, -.4, y, -d / 2 + .25, '#7a5236'); g.layer = 0; for (let i = 0; i < 15; i++) { const x = -3.2 + i * .4; y > 2 ? g.add(new THREE.CapsuleGeometry(.05, .5, 3, 7), pan[(i + 1) % 4], new THREE.Matrix4().makeRotationX(1.1).setPosition(x, y + .28, -d / 2 + .3)) : g.ball(.17, x, y + .1, -d / 2 + .26, pan[(i * 3 + (y > 1.5 ? 1 : 0)) % 4], 1.05, .6, .9, 1) } }
    g.box(1.7, .8, .04, 2.6, 2, -d / 2 + .06, '#2b2422'); for (let i = 0; i < 4; i++) g.box(1.2 - i % 2 * .3, .04, .01, 2.6, 2.25 - i * .16, -d / 2 + .09, '#e9e6df'); g.layer = METAL; g.box(.35, .3, .35, 1.6, 1.45, -1.25, '#b8bcc0'); g.layer = 0
    this.npc('Montse', -.6, -2.2, 0, 'talk', 23); this.npc('Antònia', 1.4, .6, Math.PI, 'idle', 51); this.spots.push({ x: -.6, z: -.2, r: 2, label: 'Comprar pan', id: 'order' })
  }
  /** Carne, quesos y pescado sobre hielo, cada uno con su cartel. */
  private mostrador(g: Geo) {
    const y = 1.14, z = -5.85; g.layer = SMOOTH; for (const x of [-4.1, 0, 4.1]) g.box(3.6, .05, .75, x, 1.11, z, x > 1 ? '#e6f1f4' : '#f7f8f7')
    for (let i = 0; i < 6; i++) { const x = -5.7 + i * .28; g.add(new THREE.TorusGeometry(.13, .035, 6, 12), '#b9614e', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y + .04, z + (i % 2) * .22 - .1)) }
    for (let i = 0; i < 4; i++) { const x = -3.8 + i * .34; g.ball(.15, x, y + .1, z - .12, '#e3b48c', 1.1, .8, 1.2, 1); g.ball(.055, x - .06, y + .08, z + .08, '#d9a47a', 1, 1, 2, 0) } for (let i = 0; i < 10; i++) g.cyl(.09, .09, .035, -3.8 + (i % 5) * .22, y + .02, z + .18 + (i > 4 ? .15 : 0), '#8b2f28', 12)
    for (let i = 0; i < 4; i++) { g.cyl(.18, .18, .13, -1.5 + i * .42, y + .07, z - .1, ['#e9c96a', '#f0dfae', '#d9a441', '#f4ead0'][i], 18); g.box(.12, .01, .12, -1.5 + i * .42, y + .14, z - .1, '#fff') } for (let i = 0; i < 8; i++) g.add(new THREE.CapsuleGeometry(.028, .34, 3, 7), i % 3 ? '#7f3a33' : '#c9b3a4', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(.35 + i * .09, y + .03, z)); for (let i = 0; i < 5; i++) g.box(.2, .02, .28, 1.15 + (i % 3) * .24, y + .02 + (i > 2 ? .02 : 0), z + (i % 2) * .06, '#b8433f', i * .2)
    for (let i = 0; i < 60; i++) g.box(.07, .05, .07, 2.4 + rnd(i) * 3.4, y + .01, z - .33 + rnd(i + 70) * .66, '#f2fafc', rnd(i) * 3)
    const pez = (x: number, k: number, l: number, c: string) => { g.ball(.5, x, y + .06, k, c, .16, .1, l, 1); g.box(.16, .02, .1, x, y + .06, k - l * .52, c); g.ball(.016, x - .05, y + .1, k + l * .38, '#16203a', 1, 1, 1, 0) }
    for (let i = 0; i < 4; i++) pez(2.6 + i * .24, z, .56, i % 2 ? '#a9b8bf' : '#8fa1aa'); for (let i = 0; i < 10; i++) pez(3.7 + (i % 5) * .13, z + (i > 4 ? .19 : -.17), .26, '#5f86a5'); for (let i = 0; i < 12; i++) g.add(new THREE.TorusGeometry(.055, .018, 5, 9, 4.4), '#e58a66', new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(4.55 + (i % 4) * .13, y + .05, z - .2 + Math.floor(i / 4) * .17)); for (let i = 0; i < 16; i++) g.ball(.05, 5.2 + (i % 4) * .12, y + .05, z - .22 + Math.floor(i / 4) * .14, '#2b3550', 1, .5, 1.5, 0, 0); g.layer = 0
    for (const [t, x, c] of [['Carnisseria', -4.1, '#8c2f28'], ['Formatges', 0, '#b07d1f'], ['Peixateria', 4.1, '#1f6f8f']] as const) cartel(this, t, x, 2.55, -this.d / 2 + .03, 2.6, .46, c)
    // cesto junto a la caja: se va llenando
    const b = new Geo(); b.layer = METAL; for (const s of [-1, 1]) { b.box(.52, .22, .02, 0, .11, s * .18, '#c1443a'); b.box(.02, .22, .36, s * .26, .11, 0, '#c1443a') } b.box(.52, .02, .36, 0, .01, 0, '#8c2f28'); b.box(.02, .2, .02, -.2, .3, 0, '#23272e'); b.box(.02, .2, .02, .2, .3, 0, '#23272e'); b.box(.42, .025, .03, 0, .4, 0, '#23272e'); const c = this.items.cesto = new THREE.Group(); c.add(new THREE.Mesh(b.build(), solid)); c.position.set(4.9, .95, 4.05); this.scene.add(c)
  }
  /** Añade un producto al cesto que se ve en la caja. */
  echa(id: string) {
    const c = this.items.cesto, n = c ? c.children.length - 1 : 9; if (!c || n > 8) return; const [col, w, h] = ({ botifarra: ['#b9614e', .1, .1], pollastre: ['#e3b48c', .15, .16], hamburguesa: ['#8b2f28', .14, .06], fuet: ['#7f3a33', .05, .3], formatge: ['#e9c96a', .13, .1], pernil: ['#b8433f', .14, .05], pa: ['#c07f3a', .15, .2], oli: ['#5f7a35', .07, .28], galetes: ['#cf9a55', .11, .2], tomaquet: ['#c93a2c', .1, .1], pomes: ['#7fae42', .1, .1], aigua6: ['#9fcbe0', .13, .26], lluc: ['#9fb0b8', .08, .3], sardines: ['#5f86a5', .07, .22], gambes: ['#e58a66', .1, .08], musclos: ['#2b3550', .12, .08] } as Record<string, [string, number, number]>)[id] ?? ['#c9a66b', .12, .12]
    const g = new Geo(); g.layer = SMOOTH; g.box(w, h, w, 0, h / 2, 0, col, n); const m = new THREE.Mesh(g.build(), solid); m.position.set(-.17 + (n % 3) * .17, .04 + Math.floor(n / 6) * .1, -.08 + (Math.floor(n / 3) % 2) * .16); c.add(m)
  }
  vacia() { const c = this.items.cesto; while (c && c.children.length > 1) { const m = c.children[c.children.length - 1] as THREE.Mesh; m.geometry.dispose(); m.removeFromParent() } }
  private hall(g: Geo) {
    const d = this.d; g.box(7, 1.05, .8, 0, .52, -2.2, '#7a5a3a'); g.box(7.2, .07, 1, 0, 1.07, -2.2, '#e9e6df'); this.solid(0, -2.2, 3.6, .5); this.npc('Berta', -1.6, -3.1, 0, 'talk', 41); this.npc('Ferran', 1.6, -3.1, 0, 'idle', 77); g.box(1.3, 1.6, .05, 0, 2, -d / 2 + .05, '#f4c430'); for (let i = 0; i < 4; i++) g.box(1.3, .18, .06, 0, 1.4 + i * .4, -d / 2 + .06, '#c1272d')
    for (const s of [-1, 1]) { g.box(2, .08, .5, s * 4.5, .46, 1.5, '#8a5a2f'); g.box(1.7, .44, .3, s * 4.5, .22, 1.5, '#4a4f55'); this.solid(s * 4.5, 1.5, 1, .25, .5); g.cyl(.25, .2, .5, s * 5.8, .25, 3.9, '#b5623f', 8); g.ball(.5, s * 5.8, .95, 3.9, '#4d7a3f', 1, 1.2, 1, 0, 0) }
    this.npc('Encarna', 4.2, 1.5, Math.PI, 'sit', 13); this.spots.push({ x: -1.6, z: -1.2, r: 1.5, label: 'Hablar en ventanilla', id: 'desk' }, { x: 1.6, z: -1.2, r: 1.5, label: 'Pedir un encargo', id: 'job:ajuntament' })
    // mesa de candidaturas con urna
    g.layer = L.wood + 1; g.box(1.6, .8, .8, 5.2, .4, -2.4, '#7a5a3a'); g.layer = 0; g.box(.46, .36, .36, 5.2, .98, -2.4, '#dfe8ea'); g.box(.18, .012, .03, 5.2, 1.166, -2.4, '#2a2f33'); for (const s of [-1, 1]) g.box(.22, .02, .3, 5.2 + s * .55, .81, -2.35, s < 0 ? '#f4f1e6' : '#f4c430'); this.solid(5.2, -2.4, .85, .45); this.spots.push({ x: 5.2, z: -1.4, r: 1.3, label: 'Mesa de candidaturas', id: 'alcaldia' })
  }
  private shop(g: Geo) {
    const C = ['#c1443a', '#f2efe6', '#e0a24a', '#6f9a4c', '#7ab8cf', '#d9772f']
    for (const [i, x] of [-4, 0, 4].entries()) { g.box(1.1, 1.5, 5.5, x, .75, -.6, '#a9b0ae'); this.solid(x, -.6, .6, 2.8, 1.7); for (const y of [.35, .8, 1.25]) for (const s of [-1, 1]) for (let k = 0; k < 13; k++) g.box(.24, .3, .3, x + s * .5, y, -3.1 + k * .41, C[Math.floor(rnd(k + y * 9 + i * 31 + s) * 6)]) }
    g.box(12, 1.1, .9, 0, .55, -5.9, '#eef3f1'); g.layer = METAL; g.box(12, .03, .03, 0, 1.2, -5.46, '#c9ccce'); g.layer = 0; this.mostrador(g); this.solid(0, -5.9, 6.2, .5, 2); this.npc('Marisa', -2, -6.05, 0, 'idle', 21)
    g.box(1.9, .95, .8, 4.4, .47, 4, '#2c7a4b'); this.solid(4.4, 4, 1, .45); this.npc('Toni', 4.4, 3.1, 0, 'idle', 55); this.npc('Clienta', -2, .4, .5, 'talk', 91)
    this.spots.push({ x: -4.2, z: -4.7, r: 1.6, label: 'Mostrador de carne', id: 'shop:carn' }, { x: 0, z: -4.7, r: 1.6, label: 'Quesos y fiambre', id: 'shop:formatge' }, { x: 4.2, z: -4.7, r: 1.6, label: 'Mostrador de pescado', id: 'shop:peix' }, { x: -2, z: -1, r: 1.2, label: 'Pan y despensa', id: 'shop:rebost' }, { x: 2, z: -1, r: 1.2, label: 'Fruta y bebidas', id: 'shop:fruita' }, { x: 4.4, z: 5, r: 1.3, label: 'Pasar por caja', id: 'checkout' }, { x: -5.8, z: 4.4, r: 1.3, label: 'Repartir pedidos', id: 'job:bonarea' }); g.box(1.2, .9, .8, -6, .45, 4.4, '#c9a66b'); this.solid(-6, 4.4, .6, .4)
  }
  ground() { return 0 }
  water() { return null }
  collide(x: number, z: number, r: number, y: number) { let hit = false; for (const s of this.solids) { if (y > s.top - .2) continue; const q = pushOut(s.r, x, z, r); if (q) { [x, z] = q; hit = true } } const a = this.w / 2 - r, b = this.d / 2 - r, X = Math.max(-a, Math.min(a, x)), Z = Math.max(-b, Math.min(b, z)); return { x: X, z: Z, hit: hit || X !== x || Z !== z } }
  update(dt: number) { for (const g of this.guests) g.a.update(dt) }
  dispose() { for (const g of this.guests) g.a.dispose(); this.scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() }) }
}
