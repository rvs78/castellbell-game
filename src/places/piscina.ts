/** Piscina municipal según la ortofoto del ICGC y las fotografías: playa de baldosa en L, césped, seto, vestuarios y bar. */
import * as THREE from 'three'
import { WorldMap, boxRing, rnd } from '../world/map'
import { Geo } from '../world/geo'
import { L, METAL, SMOOTH, GLASS } from '../world/surface'
import type { Place } from '../world/map'
import { RECINTO as R, enRecinto } from './ajustes'

const inP = (r: number[], x: number, z: number) => {
  let k = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) k = !k
  return k
}
export function buildPiscina(map: WorldMap, g: Geo, p: Place) {
  const c = Math.cos(R.a),
    s = Math.sin(R.a),
    at = (u: number, v: number) => [R.x + u * c + v * s, R.z - u * s + v * c] as const,
    Y = R.y
  const box = (w: number, h: number, d: number, u: number, y: number, v: number, col: string, lay = 0, r = 0, rx = 0) => {
    const [x, z] = at(u, v)
    g.layer = lay
    g.box(w, h, d, x, Y + y + h / 2, z, col, R.a + r, 0, rx)
    g.layer = 0
  }
  const cyl = (a: number, b: number, h: number, u: number, y: number, v: number, col: string, lay = 0, seg = 8) => {
    const [x, z] = at(u, v)
    g.layer = lay
    g.cyl(a, b, h, x, Y + y + h / 2, z, col, seg)
    g.layer = 0
  }
  // suelos: baldosa antideslizante y césped
  const suelo = (u0: number, u1: number, v0: number, v1: number, up: number, col: string, lay: number, fuera = false) => {
    const q = new THREE.Color(col),
      st = 1.5,
      n = Math.ceil((u1 - u0) / st),
      k = Math.ceil((v1 - v0) / st)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const a = u0 + ((u1 - u0) * i) / n,
          b = u0 + ((u1 - u0) * (i + 1)) / n,
          e = v0 + ((v1 - v0) * j) / k,
          f = v0 + ((v1 - v0) * (j + 1)) / k,
          P = [at(a, e), at(b, e), at(b, f), at(a, f)]
        if (fuera && P.some(w => map.blocked(w[0], w[1], 0.1, Y + 1))) continue
        const o = g.n
        for (const [x, z] of P) {
          g.pos.push(x, Y + up, z)
          g.nor.push(0, 1, 0)
          g.col.push(q.r, q.g, q.b)
          g.lay.push(lay)
          g.skin.push(0)
        }
        g.idx.push(o, o + 2, o + 1, o, o + 3, o + 2)
      }
  }
  const pools = map.raw.pools.filter(q => enRecinto(q.r[0], q.r[1])),
    loc = (x: number, z: number) => {
      const dx = x - R.x,
        dz = z - R.z
      return [dx * c - dz * s, dx * s + dz * c]
    }
  const B = pools
      .map(q => {
        const P: number[][] = []
        for (let i = 0; i < q.r.length; i += 2) P.push(loc(q.r[i], q.r[i + 1]))
        return {
          u0: Math.min(...P.map(w => w[0])),
          u1: Math.max(...P.map(w => w[0])),
          v0: Math.min(...P.map(w => w[1])),
          v1: Math.max(...P.map(w => w[1])),
        }
      })
      .sort((a, b) => (b.u1 - b.u0) * (b.v1 - b.v0) - (a.u1 - a.u0) * (a.v1 - a.v0)),
    [G, K] = B
  const T = '#e2d2b8',
    dk = L.losa + 1,
    D: [number, number, number, number][] = [
      [G.u0 - 3.2, 3.6, G.v0 - 3.4, G.v0],
      [G.u0 - 3.2, 3.6, G.v1, G.v1 + 3.6],
      [G.u0 - 3.2, G.u0, G.v0, G.v1],
      [G.u1, 3.6, G.v0, G.v1],
      [3.6, 9.2, K.v1, 18.4],
      [3.6, K.u1, G.v0 - 3.4, K.v0],
      [3.6, K.u0, K.v0, K.v1],
      [K.u1, 21.6, G.v0 - 3, K.v1 + 2.6],
      [9.2, K.u1, K.v1, K.v1 + 2.6],
      [-11, -4, -30, G.v0 - 3.4],
    ]
  for (const q of D) suelo(q[0], q[1], q[2], q[3], 0.045, T, dk)
  const W0 = G.u0 - 3.2
  suelo(-R.hx + 0.3, -11, -R.hz + 7.5, G.v0 - 3.4, 0.03, '#6f9a44', L.grass + 1, true)
  suelo(-R.hx + 0.3, W0, G.v0 - 3.4, R.hz - 0.3, 0.03, '#6f9a44', L.grass + 1, true)
  suelo(W0, R.hx - 0.3, G.v1 + 3.6, R.hz - 0.3, 0.03, '#6f9a44', L.grass + 1, true)
  suelo(9.2, R.hx - 0.3, K.v1 + 2.6, G.v1 + 3.6, 0.03, '#6f9a44', L.grass + 1, true)
  suelo(-4, 14, -26, G.v0 - 3.4, 0.03, '#a89470', L.gravel + 1, true)
  suelo(-R.hx + 0.3, -11, -R.hz + 0.3, -R.hz + 7.5, 0.04, '#d9b7a0', dk, true)
  // vaso: coronación blanca, paredes y líneas de calle
  for (const [i, q] of B.entries()) {
    const w = q.u1 - q.u0,
      l = q.v1 - q.v0,
      um = (q.u0 + q.u1) / 2,
      vm = (q.v0 + q.v1) / 2
    for (const e of [-1, 1]) {
      box(w + 0.9, 0.12, 0.45, um, 0, vm + e * (l / 2 + 0.22), '#f0ede4', SMOOTH)
      box(0.45, 0.12, l, um + e * (w / 2 + 0.22), 0, vm, '#f0ede4', SMOOTH)
      box(w, 0.5, 0.04, um, -0.45, vm + (e * l) / 2, '#8fd3e6')
      box(0.04, 0.5, l, um + (e * w) / 2, -0.45, vm, '#8fd3e6')
    }
    if (!i) for (let k = 1; k < 7; k++) box(0.2, 0.004, l - 2.4, q.u0 + (w * k) / 7, -0.112, vm, '#245a78', SMOOTH)
    const esc = (u: number, v: number, t: number) => {
      for (const e of [-0.26, 0.26]) {
        const [x, z] = at(u + (t ? 0 : e), v + (t ? e : 0))
        g.layer = METAL
        g.add(
          new THREE.TorusGeometry(0.33, 0.025, 6, 12, Math.PI),
          '#d3d8da',
          new THREE.Matrix4().makeRotationY(R.a + (t ? 0 : Math.PI / 2)).setPosition(x, Y + 0.55, z),
        )
        g.layer = 0
        for (const f of [-0.33, 0.33]) cyl(0.025, 0.025, 0.75, u + (t ? f : e), -0.2, v + (t ? e : f), '#d3d8da', METAL, 6)
      }
    }
    esc(q.u0, q.v0 + 2, 1)
    esc(q.u1, q.v1 - 2, 1)
    if (!i) {
      esc(q.u1, q.v0 + 2, 1)
      esc(q.u0, q.v1 - 2, 1)
    }
  }
  // barandilla de la rampa, duchas, socorrista y salvavidas
  for (const e of [0, 1.1]) {
    for (const h of [0.5, 0.92]) box(0.045, 0.045, 7, 5.2 + e, h, 4, '#c9ced0', METAL)
    for (let k = 0; k < 6; k++) cyl(0.025, 0.025, 0.95, 5.2 + e, 0, 0.7 + k * 1.3, '#c9ced0', METAL, 6)
  }
  for (const [u, v] of [
    [-14.2, 0],
    [4.4, 17.6],
  ]) {
    box(1.1, 0.1, 1.1, u, 0.04, v, '#cfc8ba', L.concrete + 1)
    cyl(0.045, 0.045, 2.3, u, 0.1, v, '#c9ced0', METAL)
    box(0.05, 0.05, 0.4, u, 2.35, v + 0.18, '#c9ced0', METAL)
    cyl(0.12, 0.1, 0.06, u, 2.3, v + 0.4, '#c9ced0', METAL, 10)
  }
  {
    const u = 4.6,
      v = 11
    for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) box(0.06, 1.8, 0.06, u + a, 0, v + b, '#f0ede4')
    box(1, 0.07, 0.9, u, 1.75, v, '#f0ede4')
    box(0.06, 0.7, 0.9, u + 0.45, 1.8, v, '#c9302c')
    for (const h of [0.5, 1, 1.4]) box(0.06, 0.05, 0.8, u - 0.4, h, v, '#f0ede4')
  }
  for (const [u, v] of [
    [-14.6, 9],
    [4.2, -7.5],
    [2.6, 18],
    [20.5, -4],
  ]) {
    cyl(0.035, 0.035, 1.6, u, 0, v, '#e8e6df', METAL, 6)
    const [x, z] = at(u, v)
    g.layer = SMOOTH
    for (let q = 0; q < 8; q++)
      g.add(
        new THREE.TorusGeometry(0.3, 0.065, 7, 4, Math.PI / 4),
        q % 2 ? '#f2efe6' : '#d5432f',
        new THREE.Matrix4()
          .makeRotationY(R.a)
          .multiply(new THREE.Matrix4().makeRotationZ((q * Math.PI) / 4))
          .setPosition(x, Y + 1.35, z),
      )
    g.layer = 0
  }
  // sombrillas y tumbonas sobre el césped
  const somb = [
    [-20.6, -14],
    [-20, -4.5],
    [-19.6, 1],
    [-18.6, 8],
    [-18, 15],
    [-14.5, 24.5],
    [12.5, 4.5],
    [14.6, 10],
    [11.2, 14.8],
    [8.6, 21.5],
    [20, 13],
  ]
  somb.forEach(([u, v], i) => {
    cyl(0.03, 0.03, 2.3, u, 0, v, '#e8e6df', METAL, 6)
    const col = ['#f0ead8', '#2f7fae', '#e0a63a', '#c9483a'][i % 4]
    for (let k = 0; k < 8; k++) {
      const [x, z] = at(u, v)
      g.layer = L.canvas + 1
      g.add(
        new THREE.ConeGeometry(1.35, 0.48, 1, 1, true, (k * Math.PI) / 4, Math.PI / 4),
        k % 2 && i % 4 ? '#f0ead8' : col,
        new THREE.Matrix4().makeTranslation(x, Y + 2.3, z),
      )
      g.layer = 0
    }
    for (const e of [-1, 1]) {
      const a = u + e * 1.05,
        w = ['#f0ede4', '#f0ede4', '#7fb6cc'][(i + e + 1) % 3]
      box(0.62, 0.07, 1.25, a, 0.3, v + 0.3, w, SMOOTH)
      box(0.62, 0.07, 0.75, a, 0.46, v - 0.62, w, SMOOTH, 0, 0.6)
      for (const b of [-0.28, 0.28]) for (const f of [-0.3, 0.8]) box(0.04, 0.3, 0.04, a + b, 0, v + f, '#d5d8d9', METAL)
      if (rnd(i * 3 + e) > 0.55) box(0.56, 0.02, 1.5, a, 0.375, v + 0.1, ['#d5562f', '#3c7f8f', '#e6bf4a'][(i + e + 1) % 3], L.canvas + 1)
    }
  })
  // cerramiento: seto y malla; portal de entrada junto al aparcamiento
  const seg = (u0: number, v0: number, u1: number, v1: number, hedge: boolean) => {
    const l = Math.hypot(u1 - u0, v1 - v0),
      t = Math.abs(v1 - v0) > 0.1,
      um = (u0 + u1) / 2,
      vm = (v0 + v1) / 2,
      n = Math.round(l / 2.2)
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n,
        u = u0 + (u1 - u0) * f,
        v = v0 + (v1 - v0) * f,
        [x, z] = at(u, v)
      if (map.blocked(x, z, 0.6, Y + 0.5)) continue
      const W = l / n
      for (const h of [0.05, 1.85]) box(t ? 0.05 : W, 0.05, t ? W : 0.05, u, h, v, '#e9ebe8', METAL)
      for (let k = 0; k < 8; k++) {
        const o = (k / 8 - 0.44) * W
        box(0.035, 1.8, 0.035, u + (t ? 0 : o), 0.05, v + (t ? o : 0), '#eef0ec')
      }
      if (hedge)
        for (let k = 0; k < 4; k++) {
          const o = (k / 4 - 0.37) * W,
            e = 0.75 + rnd(i * 9 + k + u0) * 0.2,
            iu = t ? -Math.sign(um) * 0.75 : o,
            iv = t ? o : -Math.sign(vm) * 0.75,
            [a, b] = at(u + iu, v + iv)
          g.layer = L.forest + 1
          g.add(
            new THREE.IcosahedronGeometry(e, 1),
            ['#4d7038', '#5a7d40', '#466632'][(i + k) % 3],
            new THREE.Matrix4().makeScale(1, 1.15, 1).setPosition(a, Y + 0.72 + rnd(k + i) * 0.15, b),
          )
          g.layer = 0
        }
    }
    const [x, z] = at(um, vm)
    map.addSolid({ r: boxRing(x, z, t ? 0.12 : l / 2, t ? l / 2 : 0.12, R.a), bottom: Y - 6, top: Y + 2 })
    if (hedge) {
      // el seto, por dentro de la malla
      const [a, b] = at(t ? um - Math.sign(um) * 0.75 : um, t ? vm : vm - Math.sign(vm) * 0.75)
      map.addSolid({ r: boxRing(a, b, t ? 0.6 : l / 2, t ? l / 2 : 0.6, R.a), bottom: Y - 3, top: Y + 1.7 })
    }
  }
  const { hx, hz } = R,
    gv = -hz + 3.4
  seg(-hx, -hz, hx, -hz, false)
  seg(hx, -hz, hx, hz, true)
  seg(-hx, hz, hx, hz, true)
  seg(-hx, gv + 1.6, -hx, hz, true)
  seg(-hx, -hz, -hx, gv - 1.6, false)
  for (const e of [-1.7, 1.7]) box(0.35, 2.6, 0.35, -hx, 0, gv + e, '#eceae2', L.plaster + 1)
  box(0.3, 0.5, 3.9, -hx, 2.6, gv, '#eceae2', L.plaster + 1)
  box(0.32, 0.3, 3, -hx, 2.7, gv, '#1f7fa8')
  const [x, z] = at(-hx, gv),
    gate = { r: boxRing(x, z, 0.12, 1.6, R.a), bottom: Y - 3, top: Y + 2 }
  map.addSolid(gate)
  box(1.5, 2.5, 2, -hx + 2.4, 0, gv + 3.4, '#eceae2', L.plaster + 1)
  box(0.06, 0.9, 1.4, -hx + 1.63, 1.1, gv + 3.4, '#10161a', GLASS)
  box(1.9, 0.12, 2.4, -hx + 2.4, 2.5, gv + 3.4, '#c98b6c', L.roof + 1)
  {
    const [a, b] = at(-hx + 2.4, gv + 3.4)
    map.addSolid({ r: boxRing(a, b, 0.75, 1, R.a), bottom: Y - 3, top: Y + 2.5 })
  }
  Object.assign(p, { x, z, nx: -c, nz: s })
  p.y = map.terrain(p.x + p.nx * 1.5, p.z + p.nz * 1.5)
  void inP
  return { gate, vasos: B, box: { x: R.x, z: R.z, hx, hz, a: R.a, y: Y } }
}
