import * as THREE from 'three'
import { Geo, flat } from '../world/geo'
import { Level, WorldMap } from '../world/map'
import { chapa, conductor, construir, cristal, Ficha, FICHAS, formaDe, luz, pantallas, Piezas, puesto, rueda, volante } from './cars'

export interface Motor { base: number; tono: number; grano: number; marchas: number }
/** `max` y `rev` en m/s; `acc` en m/s²; `agarre` es la aceleración lateral que aguanta en curva. */
export interface Model { id: string; name: string; len: number; wid: number; h: number; max: number; rev: number; acc: number; agarre: number; wheel: number; van?: boolean; fem?: boolean; two?: boolean; raro?: boolean; seat: [number, number]; f?: Ficha; build?: (g: Geo, c: string) => void; kmh?: number; cien?: number; precio?: number; motor?: Motor }
const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z), DK = '#23262b'
const taper = (w: number, h: number, d: number, tw: number, td: number, oz = 0) => { const g = new THREE.BoxGeometry(w, h, d), p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tw / w); p.setZ(i, p.getZ(i) * td / d + oz) } g.computeVertexNormals(); return g }
const GASOLINA: Motor = { base: 42, tono: 62, grano: 1, marchas: 5 }, DIESEL: Motor = { base: 33, tono: 44, grano: 1.35, marchas: 5 }, DEPORTIVO: Motor = { base: 48, tono: 84, grano: 1.2, marchas: 6 }, V12: Motor = { base: 66, tono: 150, grano: .9, marchas: 5 }
/** Prestaciones aproximadas a las reales: velocidad máxima en km/h y segundos de 0 a 100. El juego acorta la aceleración para que se conduzca con gracia. */
const m = (id: string, name: string, kmh: number, cien: number, agarre: number, motor: Motor, precio: number, x: Partial<Model> = {}): Model => {
  const f = FICHAS[id], max = kmh / 3.6; return { id, name, kmh, cien, agarre, motor, precio, f, len: f.L, wid: f.W, h: f.H, wheel: f.r, max, rev: 9, acc: -max / (.55 * cien) * Math.log(1 - 27.8 / max), seat: [puesto(f).x, puesto(f).z], ...x }
}
export const MODELS: Model[] = [
  m('kadett', 'Opel Kadett', 165, 13.5, 12.5, GASOLINA, 350),
  m('ibiza', 'SEAT Ibiza', 178, 11.6, 14.5, GASOLINA, 500),
  m('almera', 'Nissan Almera', 175, 12.4, 13.5, GASOLINA, 450),
  m('clio', 'Renault Clio', 180, 11.8, 14.5, GASOLINA, 750),
  m('golf', 'Volkswagen Golf', 202, 9.6, 15.5, GASOLINA, 1200),
  m('cupra', 'Cupra León', 250, 5.7, 18.5, DEPORTIVO, 3400, { rev: 10 }),
  m('mercedes', 'Mercedes Clase C', 238, 7.8, 15.5, { ...GASOLINA, base: 38 }, 2900),
  m('audi', 'Audi A4 Avant', 232, 8.3, 16.5, { ...DIESEL, base: 37, tono: 52, marchas: 6 }, 2500),
  m('qashqai', 'Nissan Qashqai', 185, 10.6, 13.5, GASOLINA, 1700),
  m('berlingo', 'Citroën Berlingo', 164, 14.2, 12, DIESEL, 900, { fem: true, rev: 8 }),
  m('kangoo', 'Renault Kangoo', 155, 15.5, 11.5, DIESEL, 800, { fem: true, van: true, rev: 7.5 }),
  m('proace', 'Toyota Proace', 160, 14.6, 10.5, DIESEL, 1600, { fem: true, van: true, rev: 7 }),
  m('testarossa', 'Ferrari Testarossa', 290, 5.3, 20, V12, 0, { raro: true, rev: 11 })
]
/** Identificadores de partidas anteriores. */
const ANTES: Record<string, string> = { petit: 'ibiza', berlina: 'golf', tot: 'qashqai', classic: 'kadett', furgo: 'kangoo', llarga: 'proace' }
export const modelo = (id: string) => MODELS.find(q => q.id === (ANTES[id] ?? id)) ?? MODELS[0]
/** Coches que se ven por el pueblo: los corrientes salen más a menudo. */
const COMUNES = ['ibiza', 'ibiza', 'kadett', 'almera', 'clio', 'clio', 'golf', 'golf', 'berlingo', 'berlingo', 'qashqai', 'kangoo', 'proace', 'audi', 'mercedes', 'cupra'].map(modelo)
export const corriente = (r: number) => COMUNES[Math.floor(r * COMUNES.length) % COMUNES.length]
export const conArticulo = (q: Model) => `${q.fem ? 'la' : 'el'} ${q.name}`
const bar = (g: Geo, r: number, a: number[], b: number[], c: string) => { const dy = b[1] - a[1], dz = b[2] - a[2]; g.cyl(r, r, Math.hypot(dy, dz), a[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, c, 7, 0, Math.atan2(dz, dy)) }
const ring = (g: Geo, r: number, t: number, z: number) => { g.add(new THREE.TorusGeometry(r - t, t, 6, 18), '#191a1c', new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, r, z)); g.cyl(.045, .045, .09, 0, r, z, '#a9adb1', 8, 0, 0, Math.PI / 2); for (let k = 0; k < 4; k++) g.add(new THREE.BoxGeometry(.008, (r - t) * 2, .012), '#a9adb1', new THREE.Matrix4().makeRotationX(k * .785).setPosition(0, r, z)) }
/** Dos ruedas: circulan siempre con su conductor. */
export const BIKES: Model[] = [
  { id: 'moto', name: 'Moto', fem: true, two: true, rev: 2, agarre: 12, len: 2, wid: .7, h: 1.2, max: 12, acc: 9, wheel: .31, seat: [0, -.2], build: (g, c) => { for (const z of [.7, -.68]) ring(g, .31, .07, z); g.add(taper(.3, .26, .62, .22, .5), c, T(0, .82, .12)); g.box(.26, .1, .66, 0, .82, -.42, DK); g.add(taper(.2, .16, .34, .1, .2, -.06), c, T(0, .92, -.76)); g.box(.3, .34, .5, 0, .5, .05, '#4b5056'); bar(g, .035, [.1, .34, .7], [.1, 1.02, .42], '#a9adb1'); bar(g, .035, [-.1, .34, .7], [-.1, 1.02, .42], '#a9adb1'); g.cyl(.02, .02, .68, 0, 1.06, .38, DK, 6, 0, 0, Math.PI / 2); g.ball(.1, 0, .9, .58, '#fff3cf'); g.box(.12, .06, .04, 0, .9, -.93, '#c1272d'); bar(g, .05, [.2, .34, .1], [.2, .42, -.8], '#a9adb1'); g.add(taper(.14, .05, .5, .12, .4), c, T(0, .66, .72)) } },
  { id: 'bici', name: 'Bicicleta', fem: true, two: true, rev: 1, agarre: 9, len: 1.75, wid: .5, h: 1.1, max: 6.2, acc: 3, wheel: .34, seat: [0, -.2], build: (g, c) => { for (const z of [.52, -.5]) ring(g, .34, .022, z); const s = [0, .86, -.24], b = [0, .3, -.06], h = [0, .84, .36]; bar(g, .02, b, s, c); bar(g, .022, b, h, c); bar(g, .02, [0, .8, -.22], h, c); bar(g, .013, [0, .34, -.5], [0, .8, -.22], c); bar(g, .013, [0, .34, -.5], b, c); bar(g, .016, [0, .34, .52], [0, .98, .32], c); g.box(.13, .05, .25, 0, .9, -.25, DK); g.cyl(.014, .014, .42, 0, .99, .36, DK, 6, 0, 0, Math.PI / 2); g.cyl(.09, .09, .02, .05, .3, -.06, '#8f969c', 12, 0, 0, Math.PI / 2) } },
]
export const CAR_COLORS = ['#9c2027', '#1c3769', '#e6e6e2', '#25282d', '#8b9298', '#c9ccce', '#2d5a46', '#5f86a5', '#5b3a2a', '#d0a52c']
const cache = new Map<string, Piezas>(), simple = new Map<string, THREE.BufferGeometry>(), una = (k: string, f: () => THREE.BufferGeometry) => { let q = simple.get(k); if (!q) simple.set(k, q = f()); return q }
function piezas(q: Model, color: string, wheels: boolean, livery: string, det: boolean): Piezas {
  const k = [q.id, color, wheels, livery, det].join(); let g = cache.get(k)
  if (!g) {
    if (q.f) g = construir(q.f, color, { det, wheels, livery }); else { const b = new Geo(), n = new THREE.BufferGeometry(); q.build!(b, color); g = { body: b.build(), glass: null, luces: n, freno: n, atras: n } }
    // los modelos detallados ocupan memoria: se conservan los últimos
    if (det && q.f) { const l = [...cache.keys()].filter(c => c.endsWith('true')); if (l.length > 14) { const o = cache.get(l[0])!; o.body.dispose(); o.glass?.dispose(); cache.delete(l[0]) } }
  } else cache.delete(k)
  cache.set(k, g); return g
}
const ejes = (q: Model) => { const a = q.f ? formaDe(q.f).ax : [q.len * .31, -q.len * .31]; return [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([k, i]) => [k * (q.wid / 2 - .115), a[i], k]) }
const FRENO = new THREE.MeshBasicMaterial({ color: '#ff2a1a', toneMapped: false }), ATRAS = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })

export interface Controls { gas: number; steer: number; brake: boolean }
export class Vehicle {
  root = new THREE.Group(); body: THREE.Mesh; wheels: THREE.Mesh[] = []; x = 0; y = 0; z = 0; yaw = 0; v = 0; vy = 0; steer = 0; slip = 0
  health = 100; fuel = 60; lastHit = 0; driven = false; sunk = false; owned = false; det = false; frena = false; marchaAtras = false; aro: THREE.Mesh | null = null; pantalla: THREE.Mesh | null = null
  private up = new THREE.Vector3(0, 1, 0); private vidrio: THREE.Mesh | null = null; private luces: Partial<Record<'luces' | 'freno' | 'atras', THREE.Mesh>> = {}; private piloto: THREE.Mesh | null = null; private quien = -1
  constructor(public m: Model, public color: string, public livery = '') { this.body = new THREE.Mesh(piezas(m, color, true, livery, false).body, m.f ? chapa : flat); this.body.castShadow = true; this.body.receiveShadow = !!m.f; this.root.add(this.body) }
  /** Separa las ruedas para animarlas solo cuando alguien conduce. */
  activate(on: boolean) {
    this.driven = on; this.refresca(); if (this.m.two) return
    for (const w of this.wheels) w.removeFromParent(); this.wheels = []; if (!on) return
    for (const [x, z, s] of ejes(this.m)) { const w = new THREE.Mesh(this.llanta(s), chapa); w.rotation.order = 'YXZ'; w.position.set(x, this.m.wheel, z); w.castShadow = true; this.wheels.push(w); this.root.add(w) }
  }
  private llanta(s: number) { return una(`r${this.m.id}${s}${this.det}`, () => { const g = new Geo(); rueda(g, this.m.f!, new THREE.Matrix4(), s, this.det); return g.build() }) }
  /** Detalle completo (interior visible) de cerca y malla sencilla de lejos. */
  detalle(on: boolean) { if (on === this.det || !this.m.f) return; this.det = on; this.refresca(); this.wheels.forEach((w, i) => { w.geometry = this.llanta(i % 2 ? -1 : 1) }) }
  /** Persona al volante de los coches que circulan; -1 la quita. */
  conduce(n: number) { this.quien = n; this.piloto?.removeFromParent(); this.piloto = null; if (this.det) this.refresca() }
  refresca() {
    const g = piezas(this.m, this.color, !this.driven, this.livery, this.det); this.body.geometry = g.body; if (!this.m.f) return
    if (g.glass) { if (!this.vidrio) { this.vidrio = new THREE.Mesh(g.glass, cristal); this.vidrio.renderOrder = 2; this.root.add(this.vidrio) } this.vidrio.geometry = g.glass } if (this.vidrio) this.vidrio.visible = !!g.glass
    if (this.quien >= 0 && !this.piloto && this.det) { const pol = this.livery === 'police', n = this.quien % 12; this.piloto = new THREE.Mesh(una(`c${this.m.id}${n}${pol}`, () => conductor(this.m.f!, n, pol)), chapa); this.root.add(this.piloto) } if (this.piloto) this.piloto.visible = this.det
    for (const k of ['luces', 'freno', 'atras'] as const) if (this.luces[k]) this.luces[k]!.geometry = g[k]
  }
  /** Luces de posición, freno y marcha atrás. */
  alumbra(night: number) {
    if (!this.m.f) return; const on = { luces: (this.driven || this.quien >= 0) && night > .25, freno: this.frena, atras: this.marchaAtras }, g = piezas(this.m, this.color, !this.driven, this.livery, this.det)
    for (const k of ['luces', 'freno', 'atras'] as const) { let q = this.luces[k]; if (on[k] && !q) { q = this.luces[k] = new THREE.Mesh(g[k], k === 'luces' ? luz : k === 'freno' ? FRENO : ATRAS); this.root.add(q) } if (q) q.visible = on[k] }
  }
  /** Volante que gira y pantallas del cuadro y la radio: solo en el coche que conduce el jugador. */
  cabina(tex: THREE.Texture | null) {
    this.aro?.removeFromParent(); this.pantalla?.removeFromParent(); this.aro = this.pantalla = null; const f = this.m.f; if (!f || !tex) return; const p = puesto(f)
    this.aro = new THREE.Mesh(una('v' + this.m.id, () => volante(f)), chapa); this.aro.position.set(...p.volante); this.aro.rotation.x = p.incl; this.pantalla = new THREE.Mesh(una('p' + this.m.id, () => pantallas(f)), new THREE.MeshBasicMaterial({ map: tex })); this.root.add(this.aro, this.pantalla)
  }
  set(x: number, z: number, yaw: number, map: Level, y = 1e4) { this.x = x; this.z = z; this.yaw = yaw; this.y = map.ground(x, z, y); this.v = 0; this.place(map, 1) }
  get dir() { return [Math.sin(this.yaw), Math.cos(this.yaw)] }
  /** Física arcade. Devuelve la fuerza del impacto, si lo hay. A gran velocidad se subdivide para no atravesar paredes. */
  step(dt: number, c: Controls, map: WorldMap, others: Vehicle[]) { const n = Math.max(1, Math.ceil(Math.abs(this.v) * dt / .55)); let hit = 0; for (let i = 0; i < n; i++) hit = Math.max(hit, this.paso(dt / n, c, map, others)); return hit }
  private paso(dt: number, c: Controls, map: WorldMap, others: Vehicle[]) {
    const m = this.m, off = ![7, 2, 6].includes(map.classAt(this.x, this.z)) && map.deckAt(this.x, this.z) < this.y - 1, pw = this.fuel > 0 && this.health > 0 ? 1 : 0
    const max = m.max * (off ? .5 : 1) * (this.health < 35 ? .6 : 1)
    if (c.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 16 * dt)
    else if (c.gas * this.v < -.5) this.v += c.gas * 14 * dt
    else this.v += c.gas * m.acc * pw * dt * Math.max(-1, 1 - Math.abs(this.v) / (c.gas < 0 ? m.rev : max))
    this.frena = c.brake || c.gas * this.v < -.5; this.marchaAtras = !c.brake && c.gas < 0 && this.v < .5 || this.v < -.4
    this.v -= this.v * (off ? .5 : c.gas ? 0 : .22) * dt; if (Math.abs(this.v) < .12 && !c.gas) this.v = 0
    const d = this.dir, gr = (map.ground(this.x + d[0] * 1.5, this.z + d[1] * 1.5, this.y) - map.ground(this.x - d[0] * 1.5, this.z - d[1] * 1.5, this.y)) / 3
    if (this.v || Math.abs(gr) > .25) this.v -= gr * 5 * dt
    this.steer += (c.steer - this.steer) * Math.min(1, dt * 8); const sp = Math.abs(this.v)
    this.yaw -= this.steer * Math.sign(this.v) * Math.min(1, sp / 5) * Math.min(2.1 / (1 + sp * .045), m.agarre * 1.12 / Math.max(1, sp)) * dt; this.slip = sp > 9 ? Math.abs(this.steer) * (c.brake ? 1 : .35) : 0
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
    if (this.aro) this.aro.rotation.z = this.steer * 2.3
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
