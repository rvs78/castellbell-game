import * as THREE from 'three'
import { Geo, flat } from '../world/geo'
import { Level, WorldMap } from '../world/map'

export interface Model { id: string; name: string; len: number; wid: number; h: number; max: number; acc: number; wheel: number; van?: boolean; fem?: boolean; seat: [number, number]; build: (g: Geo, c: string) => void }
const taper = (w: number, h: number, d: number, tw: number, td: number, oz = 0) => { const g = new THREE.BoxGeometry(w, h, d), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tw / w); p.setZ(i, p.getZ(i) * td / d + oz) } g.computeVertexNormals(); return g }
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z)
const GL = '#263440', DK = '#23262b'
function car(g: Geo, c: string, o: { w: number; l: number; y: number; bh: number; cab: [number, number, number, number, number]; van?: boolean }) {
  const { w, l, y, bh } = o, [cz, cl, ch, tw, tl] = o.cab
  g.add(taper(w, bh, l, w * .97, l * .97), c, T(0, y + bh / 2, 0)); g.box(w * 1.01, .13, l * 1.005, 0, y + .06, 0, DK)
  g.add(taper(w * .95, ch, cl, tw, tl, -.05), GL, T(0, y + bh + ch / 2, cz)); g.box(tw * 1.01, .05, tl * 1.02, 0, y + bh + ch + .01, cz - .05, c)
  for (const s of [-1, 1]) {
    g.add(taper(.05, ch, .1, .05, .09), c, T(s * (w * .95 + tw) / 4, y + bh + ch / 2, cz - .02))
    g.box(.3, .13, .04, s * w * .34, y + bh * .68, l / 2 - .01, '#fff3cf'); g.box(.24, .13, .04, s * w * .37, y + bh * .7, -l / 2 + .01, '#c1272d')
    g.box(.14, .1, .08, s * (w / 2 + .06), y + bh + .08, cz + cl * .36, c)
  }
  g.box(w * .5, .1, .04, 0, y + bh * .35, l / 2, DK); g.box(.42, .1, .03, 0, y + bh * .4, -l / 2, '#f4f4ee'); g.box(.42, .1, .03, 0, y + bh * .2, l / 2 + .02, '#f4f4ee')
}
export const MODELS: Model[] = [
  { id: 'petit', name: 'Utilitario', len: 3.7, wid: 1.66, h: 1.45, max: 30, acc: 6.5, wheel: .3, seat: [.36, -.05], build: (g, c) => car(g, c, { w: 1.66, l: 3.7, y: .28, bh: .55, cab: [-.2, 2.3, .6, 1.3, 1.6] }) },
  { id: 'berlina', name: 'Berlina', fem: true, len: 4.5, wid: 1.8, h: 1.42, max: 38, acc: 7.5, wheel: .32, seat: [.4, .05], build: (g, c) => { car(g, c, { w: 1.8, l: 4.5, y: .28, bh: .54, cab: [-.15, 2.4, .56, 1.4, 1.35] }) } },
  { id: 'tot', name: 'Todoterreno', len: 4.3, wid: 1.88, h: 1.8, max: 32, acc: 7, wheel: .4, seat: [.42, .1], build: (g, c) => { car(g, c, { w: 1.88, l: 4.3, y: .45, bh: .65, cab: [-.35, 2.8, .65, 1.6, 2.4] }); g.cyl(.36, .36, .2, 0, 1, -2.2, DK, 10, 0, Math.PI / 2) } },
  { id: 'classic', name: 'Clásico del abuelo', len: 3.3, wid: 1.45, h: 1.35, max: 23, acc: 4.6, wheel: .27, seat: [.32, 0], build: (g, c) => { car(g, c, { w: 1.45, l: 3.3, y: .25, bh: .52, cab: [-.1, 2, .55, 1.12, 1.25] }); g.ball(.5, 0, .72, 1.2, c, 1.2, .35, .8) } },
  { id: 'furgo', name: 'Furgoneta', len: 4.6, wid: 1.85, h: 1.95, max: 28, acc: 5.4, wheel: .33, van: true, fem: true, seat: [.42, .95], build: (g, c) => { car(g, c, { w: 1.85, l: 4.6, y: .3, bh: .75, cab: [.75, 1.9, .75, 1.55, 1.05] }); g.add(taper(1.83, .85, 2.7, 1.66, 2.68), c, T(0, 1.46, -.92)) } },
  { id: 'llarga', name: 'Furgoneta grande', len: 5.8, wid: 2.05, h: 2.5, max: 25, acc: 4.6, wheel: .36, van: true, fem: true, seat: [.5, 1.7], build: (g, c) => { car(g, c, { w: 2.05, l: 5.8, y: .33, bh: .85, cab: [1.5, 1.9, .85, 1.75, 1] }); g.add(taper(2.04, 1.35, 3.9, 1.9, 3.88), c, T(0, 1.83, -.92)); g.box(.03, 1.2, .03, 0, 1.7, -2.88, DK) } },
]
export const CAR_COLORS = ['#b3262e', '#1d3f8f', '#e9e6df', '#2b2f36', '#8f969c', '#f2b632', '#2f7d5b', '#7ab8cf', '#d9772f']
const cache = new Map<string, THREE.BufferGeometry>()
function wheelGeo(g: Geo, r: number, x: number, z: number) { g.cyl(r, r, .2, x, r, z, '#191a1c', 10, 0, 0, Math.PI / 2); g.cyl(r * .55, r * .55, .215, x, r, z, '#a9adb1', 7, 0, 0, Math.PI / 2) }
const wpos = (m: Model) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a * (m.wid / 2 - .1), b * m.len * .31])
export function carGeo(m: Model, color: string, wheels: boolean, livery = '') {
  const k = m.id + color + wheels + livery; let q = cache.get(k)
  if (!q) {
    const g = new Geo(); m.build(g, color); if (wheels) for (const [x, z] of wpos(m)) wheelGeo(g, m.wheel, x, z)
    if (livery === 'police') { g.box(m.wid * 1.015, .2, m.len * .8, 0, .62, 0, '#1d3f8f'); g.box(1.1, .12, .26, 0, m.h + .1, -.15, '#2b62ff'); g.box(.3, .13, .27, 0, m.h + .1, -.15, '#f4f4ee') }
    cache.set(k, q = g.build())
  }
  return q
}
let wheelCache = new Map<number, THREE.BufferGeometry>()
const wg = (r: number) => { let q = wheelCache.get(r); if (!q) { const g = new Geo(); g.cyl(r, r, .2, 0, 0, 0, '#191a1c', 12, 0, 0, Math.PI / 2); g.cyl(r * .55, r * .55, .215, 0, 0, 0, '#a9adb1', 6, 0, 0, Math.PI / 2); wheelCache.set(r, q = g.build()) } return q }

export interface Controls { gas: number; steer: number; brake: boolean }
export class Vehicle {
  root = new THREE.Group(); body: THREE.Mesh; wheels: THREE.Mesh[] = []; x = 0; y = 0; z = 0; yaw = 0; v = 0; vy = 0; steer = 0; slip = 0
  health = 100; fuel = 60; lastHit = 0; driven = false; sunk = false; owned = false; private up = new THREE.Vector3(0, 1, 0)
  constructor(public m: Model, public color: string, public livery = '') { this.body = new THREE.Mesh(carGeo(m, color, true, livery), flat); this.body.castShadow = true; this.root.add(this.body) }
  /** Separa las ruedas para animarlas solo cuando alguien conduce. */
  activate(on: boolean) {
    this.driven = on; this.body.geometry = carGeo(this.m, this.color, !on, this.livery)
    if (on && !this.wheels.length) for (const [x, z] of wpos(this.m)) { const w = new THREE.Mesh(wg(this.m.wheel), flat); w.rotation.order = 'YXZ'; w.position.set(x, this.m.wheel, z); this.wheels.push(w); this.root.add(w) }
    for (const w of this.wheels) w.visible = on
  }
  set(x: number, z: number, yaw: number, map: Level, y = 1e4) { this.x = x; this.z = z; this.yaw = yaw; this.y = map.ground(x, z, y); this.v = 0; this.place(map, 1) }
  get dir() { return [Math.sin(this.yaw), Math.cos(this.yaw)] }
  /** Física arcade. Devuelve la fuerza del impacto, si lo hay. */
  step(dt: number, c: Controls, map: WorldMap, others: Vehicle[]) {
    const m = this.m, off = ![7, 2, 6].includes(map.classAt(this.x, this.z)) && map.deckAt(this.x, this.z) < this.y - 1, pw = this.fuel > 0 && this.health > 0 ? 1 : 0
    const max = m.max * (off ? .5 : 1) * (this.health < 35 ? .6 : 1)
    if (c.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 16 * dt)
    else if (c.gas * this.v < -.5) this.v += c.gas * 14 * dt
    else this.v += c.gas * m.acc * pw * dt * Math.max(0, 1 - Math.abs(this.v) / (c.gas < 0 ? 8 : max)) * 1.6
    this.v -= this.v * (off ? .9 : .22) * dt; if (Math.abs(this.v) < .12 && !c.gas) this.v = 0
    const d = this.dir, gr = (map.ground(this.x + d[0] * 1.5, this.z + d[1] * 1.5, this.y) - map.ground(this.x - d[0] * 1.5, this.z - d[1] * 1.5, this.y)) / 3
    if (this.v || Math.abs(gr) > .25) this.v -= gr * 5 * dt
    this.steer += (c.steer - this.steer) * Math.min(1, dt * 8); const sp = Math.abs(this.v)
    this.yaw -= this.steer * Math.sign(this.v) * Math.min(1, sp / 5) * (2.1 / (1 + sp * .055)) * dt; this.slip = sp > 9 ? Math.abs(this.steer) * (c.brake ? 1 : .35) : 0
    if (c.gas) this.fuel = Math.max(0, this.fuel - dt * .06 * Math.abs(c.gas))
    let nx = this.x + Math.sin(this.yaw) * this.v * dt, nz = this.z + Math.cos(this.yaw) * this.v * dt, hit = 0
    const r = m.wid * .5
    for (const o of [m.len * .33, 0, -m.len * .33]) {
      const px = nx + Math.sin(this.yaw) * o, pz = nz + Math.cos(this.yaw) * o, q = map.collide(px, pz, r, this.y + .4)
      if (q.hit) { const ax = q.x - px, az = q.z - pz, l = Math.hypot(ax, az) || 1, im = Math.abs((Math.sin(this.yaw) * ax + Math.cos(this.yaw) * az) / l) * sp; nx += ax; nz += az; hit = Math.max(hit, im); this.v *= 1 - Math.min(.9, im / (sp + 1)) }
      for (const v of others) {
        if (v === this || Math.abs(v.x - px) > 6 || Math.abs(v.z - pz) > 6 || Math.abs(v.y - this.y) > 2) continue
        for (const oo of [v.m.len * .3, -v.m.len * .3]) { const ax = px - v.x - Math.sin(v.yaw) * oo, az = pz - v.z - Math.cos(v.yaw) * oo, l = Math.hypot(ax, az) || .01, R = r + v.m.wid * .5; if (l < R) { nx += (ax / l) * (R - l); nz += (az / l) * (R - l); hit = Math.max(hit, Math.abs(this.v - v.v * Math.cos(v.yaw - this.yaw)) * .7); this.v *= .55 } }
      }
    }
    if (!map.inside(nx, nz, 19)) { nx = this.x; nz = this.z; this.v = 0 }
    // pendientes imposibles: el coche no trepa por los taludes
    const ny = map.ground(nx, nz, this.y); if (ny - this.y > .55 + sp * dt) { hit = Math.max(hit, sp * .6); this.v *= -.2; nx = this.x; nz = this.z }
    this.x = nx; this.z = nz; const g = map.ground(nx, nz, this.y)
    if (this.y > g + .12) { this.vy -= 22 * dt; this.y = Math.max(g, this.y + this.vy * dt) } else { this.y += (g - this.y) * Math.min(1, dt * 18); this.vy = 0 }
    const w = map.water(nx, nz); this.sunk = w !== null && w > this.y + .9
    if (hit > 3.5 && performance.now() - this.lastHit > 350) { this.lastHit = performance.now(); this.health = Math.max(0, this.health - (hit - 2.5) * 1.5) } else if (hit > 3.5) hit = 0
    this.place(map, Math.min(1, dt * 10)); return hit
  }
  place(map: Level, k: number) {
    const a = this.m.len * .35, b = this.m.wid * .5, [dx, dz] = this.dir, h = (u: number, v: number) => map.ground(this.x + dx * u + dz * v, this.z + dz * u - dx * v, this.y)
    const f = h(a, 0), r = h(-a, 0), l = h(0, b), q = h(0, -b), F = new THREE.Vector3(dx * 2 * a, THREE.MathUtils.clamp(f - r, -2.5, 2.5), dz * 2 * a), S = new THREE.Vector3(dz * 2 * b, THREE.MathUtils.clamp(l - q, -.9, .9), -dx * 2 * b)
    this.up.lerp(F.clone().cross(S).normalize(), k).normalize()
    F.normalize(); const X = new THREE.Vector3().crossVectors(this.up, F).normalize(), Z = new THREE.Vector3().crossVectors(X, this.up)
    this.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, this.up, Z)); this.root.position.set(this.x, this.y, this.z)
    if (this.driven) this.wheels.forEach((w, i) => { w.rotation.x += this.v * .016 / this.m.wheel; w.rotation.y = i < 2 ? -this.steer * .5 : 0 })
  }
}
