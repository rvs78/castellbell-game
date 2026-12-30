/** Escenas cotidianas: cada vecino repite una rutina (comprar, tirar la basura, charlar, jugar) en su horario. */
import { nombra } from '../audio/voces'
import * as THREE from 'three'
import { WorldMap, rnd, boxRing } from './map'
import { Geo, flat } from './geo'
import { solid, METAL } from './surface'
import type { Pose } from '../player/avatar'
import { human, persona, Figure, quien } from '../player/people'
import { terraza, type Fijo } from '../places/personal'
import { SQUARES, PISTAS, enPista, petancaY, Seat } from '../places/exterior'
import type { Place } from './map'

type Prop = 'bolsa' | 'basura' | 'bandeja' | 'escoba' | 'regadera' | 'riego'
interface Step {
  x: number
  z: number
  t?: number
  pose?: Pose
  face?: [number, number]
  hide?: boolean
  prop?: Prop | null
  v?: number
  y?: number
}
interface Scene {
  id: string
  x: number
  z: number
  from: number
  to: number
  steps: Step[]
  kid?: boolean
  /** Quién hace la escena, si siempre es la misma persona. */ fijo?: Fijo
  /** Bar de cuya puerta forma parte. */ bar?: string
  swing?: number
  thrower?: boolean
  seed: number
  until?: number
}
export interface Actor {
  a: Figure
  s: Scene
  name: string
  i: number
  wait: number
  stop: number
  x: number
  y: number
  z: number
  yaw: number
  prop: THREE.Mesh | null
  /** Está en el suelo: lo mueve golpes.ts. */ caido?: boolean
}
export const open = (h: number, a: number, b: number) => (a <= b ? h >= a && h < b : h >= a || h < b)
const props = new Map<Prop, THREE.BufferGeometry>()
function prop(k: Prop) {
  let q = props.get(k)
  if (!q) {
    const g = new Geo()
    if (k === 'escoba') {
      const m = new THREE.Matrix4().makeRotationX(-0.42)
      g.add(new THREE.CylinderGeometry(0.012, 0.012, 1.35, 7).translate(0, -0.42, 0), '#c79a5c', m)
      g.add(new THREE.BoxGeometry(0.3, 0.05, 0.05).translate(0, -1.1, 0), '#2f7d4b', m)
      g.add(new THREE.CylinderGeometry(0.14, 0.19, 0.14, 12).scale(1, 1, 0.24).translate(0, -1.18, 0), '#3f9a5e', m)
    } else if (k !== 'bandeja' && k !== 'bolsa' && k !== 'basura') {
      g.cyl(0.1, 0.11, 0.2, 0, -0.44, 0.05, '#3d7f6a', 14)
      g.add(new THREE.TorusGeometry(0.075, 0.011, 6, 14, Math.PI).translate(0, -0.35, 0.05), '#2f6353')
      g.cyl(0.013, 0.02, 0.3, 0, -0.41, 0.27, '#3d7f6a', 8, 0, 0.95)
      g.cyl(0.045, 0.02, 0.04, 0, -0.32, 0.41, '#2f6353', 10, 0, 0.95)
      if (k === 'riego')
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * 6.28
          for (let j = 0; j < 4; j++)
            g.ball(
              0.013,
              Math.sin(a) * (0.025 + j * 0.018),
              -0.37 - j * j * 0.055 - (i % 3) * 0.03,
              0.46 + j * 0.055 + Math.cos(a) * 0.02,
              '#cfe6f2',
              0.7,
              2.6,
              0.7,
            )
        }
    } else if (k === 'bandeja') {
      // dos cafés y un bocadillo
      g.cyl(0.19, 0.18, 0.016, 0, -0.32, 0.1, '#c9ced2', 20)
      for (const [x, z] of [
        [0.09, 0.17],
        [-0.02, 0.2],
      ]) {
        g.cyl(0.05, 0.04, 0.01, x, -0.305, z, '#f4f1ea', 14)
        g.cyl(0.032, 0.022, 0.05, x, -0.275, z, '#f4f1ea', 12)
        g.cyl(0.028, 0.028, 0.004, x, -0.249, z, '#5a3520', 12)
      }
      g.cyl(0.085, 0.07, 0.012, -0.03, -0.305, 0.05, '#f4f1ea', 18)
      g.ball(0.034, -0.03, -0.272, 0.05, '#d59a4c', 2.3, 0.75, 1)
      g.box(0.13, 0.01, 0.075, -0.03, -0.276, 0.05, '#b8433f')
    } else {
      const c = k === 'bolsa' ? '#f1ede2' : '#22262a'
      g.box(0.3, 0.32, 0.16, 0, -0.52, 0, c)
      if (k === 'bolsa') {
        g.box(0.31, 0.07, 0.165, 0, -0.5, 0, '#c0392b')
        g.cyl(0.035, 0.035, 0.3, 0.07, -0.33, 0, '#d9a55e', 6)
      } else g.ball(0.19, 0, -0.55, 0, c, 1, 1, 0.8)
      g.box(0.02, 0.1, 0.02, 0, -0.33, 0, c)
    }
    props.set(k, (q = g.build()))
  }
  return new THREE.Mesh(q, flat)
}
export class Scenes {
  group = new THREE.Group()
  actors: Actor[] = []
  /** Bar con la puerta llena: su pareja de siempre no sale, y hay menos escenas alrededor. */ lleno = ''
  list: Scene[] = []
  private swings: THREE.Group[] = []
  private ball: THREE.Mesh
  private still: THREE.InstancedMesh
  private tiestos: number[][] = []
  /** Solo se dibujan las cercanas. */ private maceta: THREE.InstancedMesh
  private t = 0
  private tick = 0
  private park: { x: number; z: number; y: number }
  constructor(
    private map: WorldMap,
    bins: { x: number; z: number; nx: number; nz: number }[],
    seats: Seat[],
  ) {
    this.park = this.playground()
    let n = 0
    const add = (s: Omit<Scene, 'seed'>) => this.list.push({ ...s, seed: ++n * 17.3 })
    for (const id of ['bonarea', 'bonarea', 'bonarea', 'farmacia']) {
      const p = map.place(id),
        o = { x: p.x + p.nx * 1.3, z: p.z + p.nz * 1.3 },
        h = this.home(o.x, o.z, n, 12, 60)
      if (!h) continue
      for (const [a, b] of [
        [9, 14],
        [17, 20.5],
      ])
        add({
          id: 'compra',
          x: p.x,
          z: p.z,
          from: a,
          to: b,
          steps: [
            { ...h, hide: true, t: 9 + (n % 5), prop: null },
            { ...o },
            { x: p.x + p.nx * 0.2, z: p.z + p.nz * 0.2, hide: true, t: 12 + (n % 7), prop: 'bolsa' },
            { ...o },
          ],
        })
    }
    for (const b of bins) {
      const h = this.home(b.x, b.z, n, 4, 45)
      if (h)
        for (const [f, t] of [
          [8, 11],
          [19, 23.5],
        ])
          add({
            id: 'basura',
            x: b.x,
            z: b.z,
            from: f,
            to: t,
            steps: [
              { ...h, hide: true, t: 14 + (n % 9), prop: 'basura' },
              { x: b.x, z: b.z, face: [-b.nx, -b.nz], t: 1.6, pose: 'throw' },
              { x: b.x, z: b.z, face: [-b.nx, -b.nz], t: 0.8, prop: null },
            ],
          })
    }
    for (const p of map.places)
      if (p.kind === 'bar') {
        const c = this.porch(p)
        if (!c) continue
        const k = 0.5
        for (const e of [-1, 1])
          add({
            id: 'puerta',
            bar: p.id,
            x: c.x,
            z: c.z,
            from: 10,
            to: 23.9,
            steps: [
              { x: c.x + p.nz * k * e, z: c.z - p.nx * k * e, face: [-p.nz * e, p.nx * e], t: 9, pose: 'talk' },
              { x: c.x + p.nz * k * e, z: c.z - p.nx * k * e, face: [-p.nz * e, p.nx * e], t: 6 + e, pose: e > 0 ? 'drink' : 'idle' },
            ],
          })
      }
    for (const bar of ['lacova', 'refugi']) {
      const lc = map.place(bar),
        T = seats.filter(s => s.place === bar)
      if (!T.length) continue
      const L = [T[0], T[Math.floor(T.length / 2)], T[T.length - 1]],
        o = { x: lc.x + lc.nx * 1.2, z: lc.z + lc.nz * 1.2 },
        steps: Step[] = []
      // en La Cova sirve desde la acera; en El Refugi, por el lado de la mesa que da a la calle
      for (const s of L) {
        const [a, b] = bar === 'refugi' ? [1, 0] : [lc.nx, lc.nz],
          q = { x: s.x - a * 0.9, z: s.z - b * 0.9, face: [a, b] as [number, number] }
        steps.push(
          { x: lc.x + lc.nx * 0.2, z: lc.z + lc.nz * 0.2, hide: true, t: 5, prop: 'bandeja' },
          { ...o },
          { ...q, t: 4, pose: 'talk' },
          { ...q, t: 0.5, prop: null },
          { ...o },
        )
      }
      for (const f of terraza(bar)) add({ id: 'camarero', x: lc.x, z: lc.z, ...f, steps })
    }
    // vecinos que barren su portal o riegan las macetas por la mañana, repartidos por todo el pueblo
    const hechos: { x: number; z: number }[] = []
    map.doors.forEach((d, i) => {
      if (
        rnd(i * 3.3) > 0.3 ||
        hechos.some(q => Math.hypot(q.x - d.x, q.z - d.z) < 32) ||
        map.places.some(p => Math.hypot(p.x - d.x, p.z - d.z) < 6)
      )
        return
      const en = (u: number, v: number) => ({ x: d.x + d.nx * v + d.nz * u, z: d.z + d.nz * v - d.nx * u }),
        // quien riega se aparta de la pared lo que mide el brazo con la regadera
        fila = hechos.length % 2 ? 1.35 : 0.95,
        L = [en(0, 0.75), en(-1.1, fila), en(1.1, fila)],
        r = map.nearestRoad(L[0].x, L[0].z)
      if (r.d < r.w / 2 - 0.4 || !this.clear(L[0].x, L[0].z, L[1].x, L[1].z) || !this.clear(L[1].x, L[1].z, L[2].x, L[2].z)) return
      hechos.push(d)
      if (hechos.length % 2 === 0)
        for (const u of [-1.1, 1.1]) {
          const q = en(u, 0.28)
          this.tiestos.push([q.x, map.ground(q.x, q.z, 1e4), q.z])
        }
      const riega = hechos.length % 2 === 0,
        pose: Pose = riega ? 'riega' : 'barre',
        // se barre hacia la calle; se riega mirando a la fachada
        face: [number, number] = riega ? [-d.nx, -d.nz] : [d.nx, d.nz],
        va: Prop = riega ? 'riego' : 'escoba',
        lleva: Prop = riega ? 'regadera' : 'escoba'
      add({
        id: riega ? 'riega' : 'barre',
        x: d.x,
        z: d.z,
        from: riega ? 8 : 7.5,
        to: riega ? 11.5 : 12.5,
        steps: [
          { ...L[0], hide: true, t: 6 + (i % 7), prop: lleva },
          { ...L[1], face, t: 7, pose, prop: va, v: 0.9 },
          { ...L[1], t: 0.2, prop: lleva },
          { ...L[2], face, t: 7, pose, prop: va, v: 0.9 },
          { ...L[2], t: 0.2, prop: lleva },
        ],
      })
    })
    const t = new Geo()
    t.cyl(0.17, 0.12, 0.26, 0, 0.13, 0, '#b5623f', 12)
    t.cyl(0.185, 0.185, 0.04, 0, 0.25, 0, '#a65637', 12)
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        e = 0.05 + (k % 3) * 0.05
      t.ball(0.085, Math.sin(a) * e, 0.34 + (k % 4) * 0.045, Math.cos(a) * e, k % 2 ? '#4f7a3a' : '#3f6830', 1, 0.8, 1)
      if (k % 2) t.ball(0.032, Math.sin(a) * (e + 0.05), 0.42 + (k % 4) * 0.045, Math.cos(a) * (e + 0.05), '#c4567a', 1, 1, 1, 0, 0)
    }
    this.maceta = new THREE.InstancedMesh(t.build(), flat, 16)
    this.maceta.count = 0
    this.maceta.castShadow = this.maceta.receiveShadow = true
    this.maceta.frustumCulled = false
    this.group.add(this.maceta)
    const { x, z, y } = this.park,
      at = (a: number, b: number) => ({ x: x + a, z: z + b })
    for (const [a, b] of [
      [9.5, 13.5],
      [16.5, 20.5],
    ]) {
      add({ id: 'parque', x, z, from: a, to: b, kid: true, swing: 0, steps: [{ ...at(-2.6, 0), t: 99, pose: 'sit' }] })
      add({
        id: 'parque',
        x,
        z,
        from: a,
        to: b,
        kid: true,
        steps: [
          { ...at(3.4, 2.6), v: 2.6 },
          { ...at(-1, 3.4), v: 2.6 },
          { ...at(0.4, 2.2), v: 2.4, t: 1.5, pose: 'wave' },
        ],
      })
      add({
        id: 'parque',
        x,
        z,
        from: a,
        to: b,
        kid: true,
        steps: [
          { ...at(-1.4, 2.9), v: 2.3 },
          { ...at(3.8, 1.8), v: 2.3 },
          { ...at(1.6, 3.8), v: 2.2, t: 2, pose: 'dance' },
        ],
      })
      add({ id: 'parque', x, z, from: a, to: b, steps: [{ ...at(-2.6, -1.7), face: [0, 1], t: 9, pose: 'talk' }] })
      add({
        id: 'parque',
        x,
        z,
        from: a,
        to: b,
        steps: [
          { ...at(4.4, -1), face: [-1, 0.6], t: 7 },
          { ...at(4.4, -1), face: [-1, 0.6], t: 5, pose: 'wave' },
        ],
      })
    }
    for (const [k, P] of PISTAS.entries()) {
      const py = petancaY(map, P) + 0.08,
        c = Math.cos(P.a),
        d = Math.sin(P.a),
        sitio = (u: number, v: number, fu: number, fv: number) => {
          const [X, Z] = enPista(P, u, v)
          return { x: X, z: Z, y: py, face: [fu * c + fv * d, -fu * d + fv * c] as [number, number], t: 60 }
        },
        base = { id: 'petanca', x: P.x, z: P.z, from: k ? 17 : 10.5, to: 21 }
      add({ ...base, thrower: true, steps: [{ ...sitio(0, -6, 0, 1), pose: 'throw' }] })
      for (const [a, b, q] of [
        [-1.7, 1.5, 'talk'],
        [-1.7, 2.8, 'idle'],
        [1.8, 4.6, 'idle'],
      ] as [number, number, Pose][])
        add({ ...base, steps: [{ ...sitio(a, b, -Math.sign(a), 0.15), pose: q }] })
    }
    const g = new Geo()
    g.ball(0.075, 0, 0, 0, '#a7adb3')
    this.ball = new THREE.Mesh(g.build(), flat)
    this.still = new THREE.InstancedMesh(this.ball.geometry, flat, 5 * PISTAS.length)
    PISTAS.forEach((P, k) => {
      const py = petancaY(map, P) + 0.08
      for (let i = 0; i < 5; i++) {
        const [X, Z] = enPista(P, (rnd(i) - 0.5) * 1.8, 2.4 + rnd(i + 9) * 2)
        this.still.setMatrixAt(k * 5 + i, new THREE.Matrix4().makeTranslation(X, py + 0.07, Z))
      }
    })
    this.still.computeBoundingSphere()
    this.ball.visible = this.still.visible = false
    this.group.add(this.ball, this.still)
    void y
  }
  private clear(ax: number, az: number, bx: number, bz: number) {
    const l = Math.hypot(bx - ax, bz - az)
    for (let s = 0; s <= l; s += 0.6) {
      const x = ax + ((bx - ax) * s) / l,
        z = az + ((bz - az) * s) / l
      if (this.map.blocked(x, z, 0.38, this.map.terrain(x, z) + 0.5)) return false
    }
    return true
  }
  /** Portal cercano al que se llega andando en línea recta. */
  private home(x: number, z: number, seed: number, a: number, b: number) {
    const L = this.map.doors
      .map(d => ({ x: d.x + d.nx * 0.5, z: d.z + d.nz * 0.5, d: Math.hypot(d.x - x, d.z - z) }))
      .filter(d => d.d > a && d.d < b && this.clear(x, z, d.x, d.z))
      .sort((p, q) => p.d - q.d)
    const d = L[Math.floor(rnd(seed + 3) * Math.min(5, L.length))]
    return d && { x: d.x, z: d.z }
  }
  private porch(p: Place) {
    for (const u of [2.4, -2.4, 3.2, -3.2, 4, -4])
      for (const v of [1, 1.3]) {
        const x = p.x + p.nz * u + p.nx * v,
          z = p.z - p.nx * u + p.nz * v,
          r = this.map.nearestRoad(x, z)
        if (!this.map.blocked(x, z, 0.5, this.map.terrain(x, z) + 0.5) && r.d > r.w / 2 - 0.1) return { x, z }
      }
    return null
  }
  private playground() {
    const m = this.map
    let b = { x: -450, z: -249 },
      bs = 1e9
    for (let i = -24; i <= 24; i += 2)
      for (let j = -24; j <= 24; j += 2) {
        const x = -450 + i,
          z = -249 + j
        if (Math.hypot(x - SQUARES.petanca.x, z - SQUARES.petanca.z) < 14) continue
        let lo = 1e9,
          hi = -1e9,
          ok = true
        for (let u = -6; u <= 6 && ok; u += 2)
          for (let v = -5; v <= 5; v += 2) {
            const h = m.terrain(x + u, z + v),
              r = m.nearestRoad(x + u, z + v)
            lo = Math.min(lo, h)
            hi = Math.max(hi, h)
            if (r.d < r.w / 2 + 1 || m.blocked(x + u, z + v, 0.8, h + 0.5)) {
              ok = false
              break
            }
          }
        const s = (hi - lo) * 12 + Math.hypot(i, j) * 0.3
        if (ok && s < bs) {
          bs = s
          b = { x, z }
        }
      }
    const { x, z } = b
    let y = -1e9,
      lo = 1e9
    for (let u = -6; u <= 6; u += 2)
      for (let v = -5; v <= 5; v += 2) {
        const h = m.terrain(x + u, z + v)
        y = Math.max(y, h)
        lo = Math.min(lo, h)
      }
    y += 0.05
    const g = new Geo()
    g.layer = 0
    g.box(12.4, y - lo + 0.6, 10.4, x, (y + lo - 0.6) / 2, z, '#b8b2a6')
    g.box(5.4, 0.03, 3.4, x - 2.6, y + 0.015, z, '#8e3f33')
    g.box(5.4, 0.03, 3.6, x + 2.8, y + 0.015, z - 0.6, '#3d6f58')
    g.layer = METAL
    const S = x - 2.6
    for (const e of [-1.9, 1.9]) for (const f of [-1, 1]) g.cyl(0.045, 0.045, 2.5, S + e, y + 1.15, z + f * 0.5, '#d9a21b', 8, 0, f * -0.42)
    g.cyl(0.05, 0.05, 3.9, S, y + 2.27, z, '#d9a21b', 8, 0, 0, Math.PI / 2)
    const X = x + 2.8
    for (const a of [-0.45, 0.45]) for (const c of [-1.5, -0.7]) g.cyl(0.045, 0.045, 2.6, X + a, y + 1.3, z + c, '#2462a8', 8)
    g.layer = 0
    g.box(1, 0.07, 0.9, X, y + 1.45, z - 1.1, '#6b4526')
    g.box(1.2, 0.06, 1.2, X, y + 2.65, z - 1.1, '#c5301f')
    for (let k = 0; k < 9; k++) {
      const t = k / 8
      g.box(0.52, 0.05, 0.36, X, y + 1.42 - t * 1.25, z - 0.5 + t * 2.1, '#e0b21c', 0)
    }
    for (let k = 0; k < 5; k++) g.box(0.8, 0.05, 0.05, X, y + 0.28 + k * 0.28, z - 1.62, '#2462a8')
    for (const [bx, bz] of [
      [-2.6, -3.6],
      [3.6, -4],
    ]) {
      g.box(1.8, 0.06, 0.42, x + bx, y + 0.45, z + bz, '#8a5a2f')
      g.box(1.8, 0.32, 0.05, x + bx, y + 0.76, z + bz - 0.22, '#8a5a2f')
      for (const e of [-0.75, 0.75]) g.box(0.06, 0.45, 0.4, x + bx + e, y + 0.22, z + bz, '#3b3f43')
    }
    for (let k = 0; k < 40; k++) {
      const t = (k / 40) * 44.8,
        [px, pz] = t < 12 ? [-6 + t, -5] : t < 22 ? [6, -5 + t - 12] : t < 34 ? [6 - (t - 22), 5] : [-6, 5 - (t - 34)]
      if (Math.abs(px) < 1.4 && pz > 4) continue
      g.box(0.09, 0.75, 0.09, x + px, y + 0.37, z + pz, k % 2 ? '#2f7d4b' : '#e0b21c')
    }
    const M = new THREE.Mesh(g.build(), solid)
    M.castShadow = M.receiveShadow = true
    this.group.add(M)
    for (const e of [0, 1.1]) {
      const s = new THREE.Group(),
        q = new Geo()
      q.box(0.42, 0.04, 0.2, 0, -1.75, 0, '#23262b')
      for (const f of [-0.2, 0.2]) q.box(0.015, 1.75, 0.015, f, -0.88, 0, '#8f969c')
      s.add(new THREE.Mesh(q.build(), flat))
      s.position.set(S - 0.55 + e, y + 2.25, z)
      this.swings.push(s)
      this.group.add(s)
    }
    m.addSolid({ r: boxRing(X, z - 0.3, 0.6, 1.4, 0), bottom: -1e4, top: y + 2 })
    m.platform(x, z, 6.2, 5.2, y)
    return { x, z, y }
  }
  private spawn(s: Scene) {
    let n = s.seed
    const a = s.fijo ? persona(s.fijo.look) : human(s.kid ? 'kid' : 'adult', () => rnd((n += 1.7)))
    if (!a) return false
    const i = Math.floor(Math.random() * s.steps.length),
      p = s.steps[(i + s.steps.length - 1) % s.steps.length]
    const o: Actor = {
      a,
      s,
      name: s.fijo?.nombre ?? nombra(quien(a), rnd(s.seed + 5)),
      i,
      wait: 0,
      stop: 0,
      x: p.x,
      y: p.y ?? this.map.terrain(p.x, p.z),
      z: p.z,
      yaw: 0,
      prop: null,
    }
    for (let k = i - 1; k > i - 1 - s.steps.length; k--) {
      const q = s.steps[(k + s.steps.length) % s.steps.length].prop
      if (q !== undefined) {
        this.hold(o, q)
        break
      }
    }
    if (s.swing !== undefined) {
      this.swings[s.swing].add(a.root)
      a.root.position.set(0, -2.02, 0)
    } else this.group.add(a.root)
    this.actors.push(o)
    return true
  }
  private hold(o: Actor, k: Prop | null) {
    o.prop = k ? prop(k) : null
    o.a.hold(o.prop)
  }
  quita(o: Actor) {
    this.drop(o)
  }
  private drop(o: Actor) {
    o.a.dispose()
    this.actors = this.actors.filter(q => q !== o)
  }
  update(dt: number, x: number, z: number, quality: number, hour: number, busy: boolean) {
    this.t += dt
    this.tick -= dt
    const max = ([5, 9, 14][quality] ?? 9) - (this.lleno && quality < 2 ? (quality ? 6 : 3) : 0),
      sale = (s: Scene) => open(hour, s.from, s.to) && !(s.bar && s.bar === this.lleno)
    if (this.tick <= 0) {
      this.tick = 0.6
      for (const o of [...this.actors]) if (!o.caido && (Math.hypot(o.s.x - x, o.s.z - z) > 85 || !sale(o.s))) this.drop(o)
      const on = new Set(this.actors.map(o => o.s)),
        L = this.list
          .filter(s => !on.has(s) && sale(s) && Math.hypot(s.x - x, s.z - z) < 65)
          .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
      // si su figura aún se está descargando, pasa a la siguiente
      if (this.actors.length < max) L.some(s => this.spawn(s))
      const m = new THREE.Matrix4()
      this.maceta.count = 0
      for (const [a, b, c] of this.tiestos)
        if (this.maceta.count < 16 && Math.hypot(a - x, c - z) < 60)
          this.maceta.setMatrixAt(this.maceta.count++, m.makeTranslation(a, b, c))
      this.maceta.instanceMatrix.needsUpdate = true
      this.still.visible = this.actors.some(o => o.s.id === 'petanca') && !busy
    }
    this.swings.forEach((s, i) => {
      const on = this.actors.some(o => o.s.swing === i)
      s.rotation.x = on ? Math.sin(this.t * 2.2) * 0.62 : Math.sin(this.t * 1.1 + i) * 0.03
    })
    this.ball.visible = false
    for (const o of this.actors) {
      if (o.caido) continue
      const p = o.s.steps[o.i]
      let sp = 0
      o.a.pose = 'idle'
      if (o.s.swing !== undefined) {
        o.a.pose = 'sit'
        o.a.update(dt)
        o.x = p.x
        o.z = p.z
        continue
      }
      if (o.stop > 0) {
        o.stop -= dt
        o.a.root.visible = true
        o.a.pose = 'talk'
        o.yaw = Math.atan2(x - o.x, z - o.z)
      } else {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          l = Math.hypot(dx, dz)
        if (l > 0.22) {
          o.a.root.visible = true
          if (Math.hypot(x - o.x, z - o.z) > 0.75 || (x - o.x) * dx + (z - o.z) * dz < 0) {
            sp = p.v ?? 1.35
            const k = Math.min(l, sp * dt)
            o.x += (dx / l) * k
            o.z += (dz / l) * k
          }
          this.turn(o, Math.atan2(dx, dz), dt)
          o.a.pose = sp ? 'walk' : 'idle'
          o.wait = 0
        } else {
          if (!o.wait) {
            o.wait = (p.t ?? 0.01) * (0.8 + Math.random() * 0.4)
            if (p.prop !== undefined && !p.hide) this.hold(o, p.prop)
          }
          o.wait -= dt
          if (p.face) this.turn(o, Math.atan2(p.face[0], p.face[1]), dt)
          o.a.pose = p.pose ?? 'idle'
          if (p.hide) o.a.root.visible = false
          if (o.wait <= 0) {
            o.wait = 0
            if (p.hide && p.prop !== undefined) this.hold(o, p.prop)
            o.i = (o.i + 1) % o.s.steps.length
          }
        }
      }
      if (o.s.id === 'petanca' && busy) o.a.root.visible = false
      else if (o.s.id === 'petanca') o.a.root.visible = true
      if (o.s.thrower && !busy) {
        const c = this.t % 7
        if (c < 1.3) {
          const f = c / 1.3
          this.ball.visible = true
          const s = Math.sin(o.yaw),
            q = Math.cos(o.yaw),
            v = 0.4 + f * 8.6
          this.ball.position.set(o.x + 0.25 * q + v * s, o.y + 1 + f * (1 - f) * 7 - f * 0.93, o.z - 0.25 * s + v * q)
        }
      }
      const s = o.s.steps[o.i]
      o.y = s.y ?? (o.s.id === 'parque' ? this.park.y : this.map.ground(o.x, o.z, o.y))
      o.a.root.position.set(o.x, o.y, o.z)
      o.a.root.rotation.y = o.yaw
      if (o.a.root.visible) o.a.update(dt, sp)
    }
  }
  private turn(o: Actor, a: number, dt: number) {
    const e = a - o.yaw
    o.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 7)
  }
}
