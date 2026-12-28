/** Avatar low-poly con esqueleto rígido: una sola malla por personaje. */
import * as THREE from 'three'
import { Geo, flat } from '../world/geo'
import type { Apoyo } from '../vehicles/bikes'

export interface Look { name: string; body: number; height: number; skin: string; hair: number; hairColor: string; beard: number; glasses: number; top: number; topColor: string; bottom: number; bottomColor: string; shoes: string; hat: number; hatColor: string; bag: number; real?: string
  /** Personaje realista: `real` presta la cabeza y `ropa`, el cuerpo vestido; sin tinte se conserva el color original. */
  ropa?: string; tinte?: { skin?: string; hair?: string; top?: string; bottom?: string; shoes?: string }; tall?: number; wide?: number; gafas?: number; gorro?: number; gorroColor?: string; bolso?: number; bolsoColor?: string; extra?: number
  /** Tejido de cada prenda y complemento (índice de TEJIDOS), nombre escrito en el pecho y suela blanca. */
  tejido?: { top?: number; bottom?: number }; gorroTejido?: number; bolsoTejido?: number; marca?: { t: string; c: string }; suela?: boolean }
export const OPT = {
  skin: ['#f3d0b1', '#e8b893', '#d49a6e', '#b57a4f', '#8a5a3a', '#5e3b28'],
  hairColor: ['#1d1a1a', '#4a2f20', '#7a4b2a', '#c0853f', '#e4c578', '#9a9a9a', '#e9e6df', '#b0392e', '#3f6fae'],
  color: ['#f2efe6', '#23272e', '#b3262e', '#1d3f8f', '#f2b632', '#2f7d5b', '#d9772f', '#7b4fa0', '#e58fa8', '#7ab8cf', '#6d5a45', '#a7b08a'],
  hair: ['Rapado', 'Corto', 'Tupé', 'Rizado', 'Melena', 'Cola', 'Moño', 'Cresta', 'Calvo'],
  beard: ['Sin barba', 'Bigote', 'Perilla', 'Barba'], glasses: ['Sin gafas', 'Gafas', 'De sol'],
  top: ['Camiseta', 'Camisa', 'Sudadera', 'Chaleco', 'Tirantes'], bottom: ['Largo', 'Corto', 'Falda'],
  hat: ['Nada', 'Barretina', 'Gorra', 'De paja', 'Casco'], bag: ['Nada', 'Mochila', 'Bandolera'],
}
const L = (name: string, o: Partial<Look>): Look => ({ name, body: .4, height: .5, skin: OPT.skin[1], hair: 1, hairColor: OPT.hairColor[1], beard: 0, glasses: 0, top: 0, topColor: '#b3262e', bottom: 0, bottomColor: '#23272e', shoes: '#f2efe6', hat: 0, hatColor: '#b3262e', bag: 0, ...o })
export const PRESETS: Look[] = [
  L('Jordi', { hat: 1, beard: 3, top: 3, topColor: '#23272e', bottomColor: '#6d5a45', shoes: '#6d5a45', body: .7 }),
  L('Montse', { hair: 5, hairColor: '#7a4b2a', top: 1, topColor: '#f2b632', bottomColor: '#1d3f8f', bag: 2, height: .4 }),
  L('Paco', { hair: 8, beard: 1, hairColor: '#9a9a9a', top: 4, topColor: '#f2efe6', bottom: 1, bottomColor: '#7ab8cf', shoes: '#6d5a45', body: .95, height: .35, glasses: 2 }),
  L('Aina', { hair: 6, hairColor: '#b0392e', top: 2, topColor: '#2f7d5b', bottomColor: '#23272e', glasses: 1, bag: 1, height: .55, body: .25 }),
  L('Youssef', { skin: OPT.skin[3], hair: 3, hairColor: '#1d1a1a', beard: 2, top: 2, topColor: '#d9772f', bottom: 1, bottomColor: '#23272e', height: .75, body: .3 }),
  L('Mercè', { hair: 4, hairColor: '#e9e6df', glasses: 1, top: 1, topColor: '#7b4fa0', bottom: 2, bottomColor: '#23272e', shoes: '#23272e', height: .2, body: .6 }),
  L('Fatou', { skin: OPT.skin[5], hair: 6, hairColor: '#1d1a1a', top: 0, topColor: '#7ab8cf', bottom: 2, bottomColor: '#f2b632', height: .65, body: .4 }),
  L('Nil', { hair: 7, hairColor: '#3f6fae', top: 4, topColor: '#23272e', bottom: 1, bottomColor: '#b3262e', hat: 0, bag: 1, height: .6, body: .15 }),
]
export function randomLook(r: () => number): Look {
  const p = <T>(a: T[]) => a[Math.floor(r() * a.length)]
  return L('', { body: r(), height: r(), skin: p(OPT.skin), hair: Math.floor(r() * 9), hairColor: p(OPT.hairColor.slice(0, 7)), beard: r() < .3 ? 1 + Math.floor(r() * 3) : 0, glasses: r() < .3 ? 1 : 0, top: Math.floor(r() * 5), topColor: p(OPT.color), bottom: Math.floor(r() * 3), bottomColor: p(['#23272e', '#1d3f8f', '#6d5a45', '#a7b08a', '#f2efe6']), hat: r() < .15 ? 3 : r() < .1 ? 2 : 0, hatColor: p(OPT.color), bag: r() < .2 ? 1 : 0 })
}
const J = [[0, .92, 0], [0, 1, 0], [0, 1.42, 0], [.235, 1.36, 0], [.265, 1.1, 0], [-.235, 1.36, 0], [-.265, 1.1, 0], [.1, .88, 0], [.1, .48, 0], [-.1, .88, 0], [-.1, .48, 0]]
const PARENT = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9]
const taper = (w: number, h: number, d: number, tw: number, td: number) => { const g = new THREE.BoxGeometry(w, h, d), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tw / w); p.setZ(i, p.getZ(i) * td / d) } g.computeVertexNormals(); return g }
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z)

function geometry(k: Look) {
  const g = new Geo(), b = k.body, w = .34 + b * .14, d = .2 + b * .16, skin = k.skin, top = k.topColor, bot = k.bottomColor
  // tronco
  g.add(taper(w * .96, .5, d, w + .06, d * .92), top, T(0, 1.17, b * .02), 1); g.box(.13, .1, .12, 0, 1.45, 0, skin, 0, 1)
  g.add(taper(w * .95, .16, d * .98, w * .96, d), bot, T(0, .9, 0), 0)
  if (b > .55) g.add(taper(w * .8, .3, .1 * b, w * .72, .03), k.top === 3 ? '#f2efe6' : top, T(0, 1.09, d / 2 + .03 * b), 1)
  if (k.top === 1) { g.box(.035, .44, .01, 0, 1.18, d / 2 + .012, '#ffffff', 0, 1); g.box(.2, .05, .16, 0, 1.42, .01, top, 0, 1) }
  if (k.top === 2) { g.box(.26, .1, .2, 0, 1.43, -.05, top, 0, 1); g.box(.2, .11, .02, 0, 1.03, d / 2 + .01, top, 0, 1) }
  if (k.top === 3) g.box(.1, .48, .012, 0, 1.18, d / 2 + .008, '#f2efe6', 0, 1)
  for (const s of [1, -1]) {
    const a = s > 0 ? 3 : 5, l = s > 0 ? 7 : 9, sl = k.top === 4 ? skin : k.top === 3 ? '#f2efe6' : top, fo = k.top === 1 || k.top === 2 || k.top === 3 ? sl : skin
    const ax = s * (.235 + b * .05), r = .055 + b * .018
    g.cyl(r, r * 1.05, .3, ax, 1.24, 0, sl, 6, a); g.cyl(r * .85, r * .75, .27, ax + s * .01, .97, 0, fo, 6, a + 1); g.ball(.055, ax + s * .01, .81, 0, skin, .9, 1.15, .9, a + 1, 0)
    const lx = s * (.095 + b * .03), lr = .085 + b * .03
    g.cyl(lr, lr * .85, .42, lx, .69, 0, k.bottom === 2 ? skin : bot, 7, l); g.cyl(lr * .8, lr * .62, .42, lx, .29, 0, k.bottom ? skin : bot, 7, l + 1); g.box(.11, .09, .25, lx, .045, .04, k.shoes, 0, l + 1)
  }
  if (k.bottom === 2) g.add(new THREE.CylinderGeometry(w * .5, w * .72, .42, 9), bot, T(0, .72, 0), 0)
  // cabeza
  g.add(taper(.23, .25, .23, .25, .25), skin, T(0, 1.61, .01), 2); g.box(.045, .06, .05, 0, 1.595, .14, skin, 0, 2)
  for (const s of [-1, 1]) { g.box(.032, .042, .012, s * .058, 1.635, .137, '#1c1a1a', 0, 2); g.box(.06, .014, .014, s * .058, 1.685, .138, k.hairColor, 0, 2); g.box(.03, .06, .05, s * .128, 1.61, 0, skin, 0, 2) }
  g.box(.075, .014, .012, 0, 1.535, .13, '#8c3f3a', 0, 2)
  if (k.beard === 1 || k.beard === 3) g.box(.12, .03, .03, 0, 1.558, .135, k.hairColor, 0, 2)
  if (k.beard === 2 || k.beard === 3) g.box(k.beard === 3 ? .22 : .08, .07, k.beard === 3 ? .2 : .04, 0, 1.495, k.beard === 3 ? .045 : .12, k.hairColor, 0, 2)
  if (k.glasses) { const c = k.glasses === 2 ? '#15171a' : '#d6e4ea'; for (const s of [-1, 1]) g.box(.082, .058, .014, s * .058, 1.633, .148, c, 0, 2); g.box(.2, .012, .016, 0, 1.655, .15, '#23272e', 0, 2) }
  const hc = k.hairColor, hat = k.hat, full = !hat || hat === 3
  if (k.hair !== 8) {
    g.box(.265, .15, .13, 0, 1.68, -.075, hc, 0, 2)
    if (full) g.add(taper(.27, .07, .27, .22, .22), hc, T(0, 1.755, -.005), 2)
    if (k.hair === 2 && full) g.add(taper(.24, .1, .16, .2, .12), hc, T(0, 1.81, .07), 2)
    if (k.hair === 3 && full) for (let i = 0; i < 9; i++) g.ball(.075, Math.cos(i * 2.4) * .1, 1.76 + (i % 3) * .035, Math.sin(i * 2.4) * .1 - .02, hc, 1, 1, 1, 2, 0)
    if (k.hair === 4) { g.box(.29, .32, .08, 0, 1.58, -.12, hc, 0, 2); for (const s of [-1, 1]) g.box(.04, .26, .16, s * .14, 1.6, -.05, hc, 0, 2) }
    if (k.hair === 5) g.add(taper(.05, .3, .05, .1, .09), hc, new THREE.Matrix4().makeRotationX(.35).setPosition(0, 1.58, -.2), 2)
    if (k.hair === 6 && full) g.ball(.085, 0, 1.83, -.06, hc, 1, 1, 1, 2, 0)
    if (k.hair === 7 && full) g.box(.05, .15, .26, 0, 1.82, -.01, hc, 0, 2)
  }
  if (hat === 1) { g.add(taper(.275, .07, .275, .275, .275), '#1c1a1a', T(0, 1.745, 0), 2); g.add(taper(.27, .14, .27, .2, .2), k.hatColor, T(0, 1.845, -.01), 2); g.box(.15, .13, .16, .12, 1.87, -.04, k.hatColor, 0, 2, 0, -.7); g.ball(.055, .22, 1.8, -.05, k.hatColor, 1, 1.2, 1, 2, 0) }
  if (hat === 2) { g.add(taper(.275, .11, .275, .22, .22), k.hatColor, T(0, 1.78, 0), 2); g.box(.2, .02, .14, 0, 1.735, .19, k.hatColor, 0, 2) }
  if (hat === 3) { g.cyl(.26, .26, .015, 0, 1.75, 0, '#e2c27a', 10, 2); g.cyl(.115, .14, .11, 0, 1.81, 0, '#e2c27a', 9, 2); g.cyl(.142, .142, .03, 0, 1.775, 0, '#b3262e', 9, 2) }
  if (hat === 4) g.ball(.185, 0, 1.71, -.01, k.hatColor, 1, .85, 1.08, 2, 1)
  if (k.bag === 1) { g.box(.3, .38, .15, 0, 1.2, -d / 2 - .07, '#1d3f8f', 0, 1); g.box(.22, .14, .05, 0, 1.12, -d / 2 - .16, '#f2b632', 0, 1) }
  if (k.bag === 2) { g.box(.26, .2, .09, -w / 2 - .06, .92, -.03, '#8a5a2f', 1.5, 0); g.box(.05, .62, .015, 0, 1.2, d / 2 + .02, '#8a5a2f', 0, 1, 0, .75) }
  const geo = g.build(), n = g.skin.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4)
  g.skin.forEach((v, i) => { si[i * 4] = v; sw[i * 4] = 1 })
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return geo
}
export type Pose = 'idle' | 'walk' | 'run' | 'swim' | 'sit' | 'drive' | 'jump' | 'wave' | 'talk' | 'throw' | 'fish' | 'dance' | 'drink' | 'knock' | 'cycle' | 'moto' | 'patin' | 'caido' | 'apunta' | 'fusil' | 'golpea' | 'coge'
/** Ángulos de cada articulación según la pose; sirven tanto al muñeco como a las personas realistas. */
export class Rig {
  phase = 0; t = Math.random() * 9; tilt = 0; torso = 0; hy = .92; snap = true; cur = new Float32Array(33); private goal = new Float32Array(33)
  step(dt: number, p: Pose, speed: number) {
    this.t += dt; const t = this.t, R = (i: number, x: number, y = 0, z = 0) => { this.goal[i * 3] = x; this.goal[i * 3 + 1] = y; this.goal[i * 3 + 2] = z }
    let hy = .92; if (p === 'walk' && speed > 4) p = 'run'
    this.phase += dt * (p === 'run' ? 9.5 : 4.2 + speed * 1.7); const s = Math.sin(this.phase), c = Math.cos(this.phase)
    R(0, 0); R(1, Math.sin(t * 1.6) * .015); R(2, 0, Math.sin(t * .5) * .15); R(3, s * 0, 0, .09); R(4, -.12); R(5, 0, 0, -.09); R(6, -.12); R(7, 0); R(8, 0); R(9, 0); R(10, 0)
    if (p === 'walk') { R(7, -s * .55); R(9, s * .55); R(8, Math.max(0, -c) * .8 + .05); R(10, Math.max(0, c) * .8 + .05); R(3, s * .45, 0, .1); R(5, -s * .45, 0, -.1); R(4, -.3); R(6, -.3); hy += Math.abs(c) * .02 - .01 }
    if (p === 'run') { R(1, .18); R(7, -s * 1.05 - .15); R(9, s * 1.05 - .15); R(8, Math.max(0, -c) * 1.5 + .2); R(10, Math.max(0, c) * 1.5 + .2); R(3, s * 1, 0, .15); R(5, -s * 1, 0, -.15); R(4, -1.5); R(6, -1.5); hy += Math.abs(c) * .07 - .03 }
    if (p === 'jump') { R(3, -2.4, 0, .3); R(5, -2.4, 0, -.3); R(7, -.6); R(8, .9); R(9, .1); R(10, .5) }
    if (p === 'swim') { R(0, 1.35); R(2, -.9); R(3, -2.6 + s * .9, 0, .5 + c * .5); R(5, -2.6 - s * .9, 0, -.5 + c * .5); R(7, s * .35); R(9, -s * .35); hy = .95 }
    if (p === 'sit' || p === 'drive') { R(7, -1.5, 0, .1); R(9, -1.5, 0, -.1); R(8, 1.4); R(10, 1.4); hy = .5; if (p === 'drive') { R(3, -.93, 0, 0); R(5, -.93, 0, 0); R(4, -.56, 0, -.1); R(6, -.56, 0, .1) } else { R(3, -.35); R(5, -.35); R(4, -.9); R(6, -.9) } }
    if (p === 'cycle') { const q = this.t * 7 * Math.min(1, speed / 3), u = Math.sin(q), v = Math.cos(q); R(1, .62); R(2, -.45); R(3, -1.35, 0, .02); R(5, -1.35, 0, -.02); R(4, -.12); R(6, -.12); R(7, -1.05 + u * .42); R(9, -1.05 - u * .42); R(8, 1.2 - v * .42 - u * .2); R(10, 1.2 + v * .42 + u * .2); hy = 1.02 }
    if (p === 'moto') { R(1, .2); R(2, -.1); R(3, -1, 0, .12); R(5, -1, 0, -.12); R(4, -.55); R(6, -.55); R(7, -1.3, 0, .16); R(9, -1.3, 0, -.16); R(8, 1.45); R(10, 1.45); hy = .84 }
    if (p === 'patin') { R(3, -.75, 0, .1); R(5, -.75, 0, -.1); R(4, -.5); R(6, -.5) } if (this.torso && (p === 'patin' || p === 'cycle' || p === 'moto')) { const l = this.torso; R(0, l * .35); R(1, l * .65); R(2, -l * .72) }
    if (p === 'caido') { R(0, -1.38); R(2, .35); R(3, -.4, 0, 1); R(5, -.7, 0, -.8); R(4, -.5); R(6, -.9); R(7, -.6, 0, .15); R(8, 1); R(9, -.15, 0, -.15); R(10, .35); hy = .17 }
    if (p === 'apunta') { R(1, .04); R(5, -1.5, 0, -.02); R(6, -.06); R(3, -1.42, 0, -.42); R(4, -.12); R(7, -.14, 0, .06); R(9, .12, 0, -.08) }
    if (p === 'fusil') { R(1, .06, -.35); R(2, .1, .3); R(5, -.95, 0, .3); R(6, -1.35); R(3, -1.35, 0, -.35); R(4, -.35); R(7, -.2, 0, .06); R(9, .16, 0, -.08) }
    if (p === 'golpea') { const q = Math.sin(t * 16); R(1, .1, -q * .5); R(5, -1.5 - q * .7, 0, .3 + q * .5); R(6, -.4); R(3, -1.4 - q * .7, 0, -.5 + q * .3); R(4, -.5); R(7, -.3); R(8, .3); R(9, .2) }
    if (p === 'coge') { R(1, .85); R(2, .2); R(5, -1.05); R(6, -.15); R(3, -.2, 0, .15); R(4, -.7); R(7, -1.55, 0, .1); R(8, 1.95); R(9, -.75, 0, -.1); R(10, 1.75); hy = .5 }
    if (p === 'drink') { R(5, -1.5 - Math.sin(t * 1.4) * .5, 0, -.1); R(6, -1.5) }
    if (p === 'wave') { R(5, -.2, 0, -2.5 + Math.sin(t * 9) * .3); R(6, 0, 0, -.4) }
    if (p === 'talk') { R(3, -.5 + Math.sin(t * 3.1) * .3, 0, .2); R(4, -1); R(5, -.4 + Math.sin(t * 2.3) * .3, 0, -.2); R(6, -1.1); R(2, Math.sin(t * 2.7) * .08, Math.sin(t * 1.3) * .12) }
    if (p === 'throw') { R(1, .35); R(5, -.9 + Math.sin(t * 3) * .5); R(6, -.1); R(7, -.35); R(8, .5); R(9, .1) }
    if (p === 'fish') { R(3, -1); R(4, -.7); R(5, -1.1); R(6, -.6) }
    if (p === 'knock') { R(5, -1.35); R(6, -.9 + Math.sin(t * 22) * .35) }
    if (p === 'dance') { const q = Math.sin(t * 7.5); R(1, 0, q * .3, q * .12); R(3, -1.6 + q * .8, 0, .5); R(5, -1.6 - q * .8, 0, -.5); R(4, -.7); R(6, -.7); R(7, -Math.max(0, q) * .5); R(8, Math.max(0, q) * .8); R(9, -Math.max(0, -q) * .5); R(10, Math.max(0, -q) * .8); hy += Math.abs(q) * .05 }
    const k = this.snap ? 1 : 1 - Math.exp(-dt * 18), G = this.goal, C = this.cur; for (let i = 0; i < 33; i++) C[i] += (G[i] - C[i]) * k
    if (this.tilt) { C[5] += Math.sin(t * 1.7) * this.tilt * .02; C[8] = Math.sin(t * 1.3) * this.tilt * .2 }
    this.hy += (hy - this.hy) * (this.snap ? 1 : Math.min(1, dt * 12)); this.snap = false
  }
}
export class Avatar {
  root = new THREE.Group(); mesh: THREE.SkinnedMesh; bones: THREE.Bone[] = []; pose: Pose = 'idle'; tilt = 0; apoyo: Apoyo | null = null; private rig = new Rig(); private item: THREE.Object3D | null = null
  constructor(public look: Look) {
    J.forEach((p, i) => { const b = new THREE.Bone(), q = PARENT[i] < 0 ? [0, 0, 0] : J[PARENT[i]]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.bones.push(b); if (i) this.bones[PARENT[i]].add(b) })
    this.mesh = new THREE.SkinnedMesh(geometry(look), flat); this.mesh.castShadow = true; this.mesh.frustumCulled = false
    this.mesh.add(this.bones[0]); this.mesh.bind(new THREE.Skeleton(this.bones)); this.root.add(this.mesh); this.fit()
  }
  private fit() { const s = .92 + this.look.height * .17; this.mesh.scale.setScalar(s) }
  setLook(l: Look) { this.look = l; this.mesh.geometry.dispose(); this.mesh.geometry = geometry(l); this.fit() }
  hold(o: THREE.Object3D | null) { this.item?.removeFromParent(); this.item = o; if (o) { if (o.userData.arma) { o.position.set(0, -.26, .02); o.rotation.x = Math.PI / 2 } this.bones[6].add(o) } }
  dispose() { this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); this.root.removeFromParent() }
  update(dt: number, speed = 0) {
    const r = this.rig; r.tilt = this.tilt; r.step(dt, this.pose, speed); this.bones.forEach((q, i) => q.rotation.set(r.cur[i * 3], r.cur[i * 3 + 1], r.cur[i * 3 + 2])); this.bones[0].position.y = r.hy; if (this.apoyo) { const s = this.mesh.scale.x; this.mesh.position.set(0, this.apoyo.cadera.y - r.hy * s, this.apoyo.cadera.z) } else this.mesh.position.set(0, 0, 0)
  }
}
