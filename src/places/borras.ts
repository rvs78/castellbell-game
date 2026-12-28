/** El Borràs según las fotografías del autor: Joaquim Borràs (La Cova, Forn de Cabrianes, Casino, Ajuntament), Bar Jackpot y Hostal Nou. */
import * as THREE from 'three'
import { WorldMap, boxRing, rnd } from '../world/map'
import { Geo } from '../world/geo'
import { solid, L, GLASS, METAL, SMOOTH } from '../world/surface'
import { night } from '../world/town'
import { calle, frente, VIA, RECINTO } from './ajustes'
import type { Seat } from './exterior'
import { FONT, IRON, STONE, Rotulos, arco, Fachada, silla, mesa } from './fachada'
import { buildAvinguda } from './avinguda'
import { buildPlaza, pergola } from './barcelona'

/** Paredes de la calle que se sustituyen por una fachada modelada: color del muro y textura (0 estuco, .9 mampostería). */
/** Con `todo`, el muro se sustituye en los cuatro costados. En `s`, .75 es ladrillo. */
export const MUROS: Record<number, { c: string; s: number; n: [number, number]; todo?: boolean }> = {}
export function buildBorras(map: WorldMap, seats: Seat[]) {
  let g = new Geo()
  const zonas = [g],
    zona = () => zonas.push((g = new Geo()))
  const group = new THREE.Group(),
    t = new Rotulos(),
    C = calle(map),
    P = C.p,
    letrero = new Geo()
  const cara = (i: number, dir: [number, number], muro: string, s = 0.1, y?: number) => {
    const q = frente(map, i, dir),
      b = map.buildings[i],
      y0 = y ?? map.terrain(q.x + q.nx * 0.8, q.z + q.nz * 0.8) + 0.1
    MUROS[i] = { c: muro, s, n: [q.nx, q.nz] }
    const f = new Fachada(g, t, q.x, y0, q.z, q.nx, q.nz, q.w, b.y + b.f * 3 + (b.f > 1 ? 0.2 : -0.2) - y0)
    return f
  }
  const N: [number, number] = [P.nx, P.nz],
    S: [number, number] = [-P.nx, -P.nz]
  const T = (f: string, c: string, s: string) => (k: CanvasRenderingContext2D, W: number, H: number) => {
    k.fillStyle = c
    k.font = f
    k.fillText(s, W / 2, H / 2 + 2)
  }

  // ---- La Cova, 32 ----
  {
    const f = cara(127, N, '#e4d3ac')
    f.panel(0, 3.25, '#d8b877')
    f.plinth(1.05, '#8e8d8b')
    f.door(0, 1.7, 2.35, '#c9ccce', { glass: true, step: '#8a8987' })
    for (const s of [-1, 1]) f.win(s * 2.15, 1.05, 1.1, 1.5, { c: '#4b3524', trim: '#cdae72', bars: true, blind: 0.3, bc: '#6e4a30' })
    const a = f.awning(6.5, 3.2, 1.45, '#cbb08a')
    f.text('cova', 900, 4.4, 0.27, 0, a.y, a.v, T('italic 700 50px Georgia,"Times New Roman",serif', '#33261c', 'BAR LA COVA'))
    f.plaque(1.12, 1.8)
    f.balcony(-1.75, 3.62, 1.35, 0.7, '#b9644a')
    f.balcony(1.35, 3.62, 2.5, 0.85, '#b9644a')
    f.win(-1.75, 3.62, 0.95, 2.05, { c: '#4b3524', blind: 0.85, bc: '#5b4638' })
    f.win(0.85, 3.62, 1, 2.1, { c: '#e9e7e0', blind: 0.35 })
    f.win(2.2, 4.3, 0.8, 1.25, { c: '#e9e7e0', blind: 0.6 })
    f.eave(f.h - 0.1, '#8c3c2b')
    f.pipe(-3.2, f.h)
    f.cyl(0.2, 0.19, 0.62, -1.35, 0, 0.35, '#8f9497', METAL, 14)
    f.box(0.34, 0.7, 0.34, 1.45, 0, 0.5, '#d9d23a')
    f.box(0.3, 0.32, 0.3, 1.45, 0.7, 0.5, '#d64b8c')
    f.cyl(0.19, 0.19, 0.5, 1.45, 1.02, 0.5, '#d9564a', 0, 12)
    for (let i = 0; i < 26; i++)
      f.add(
        new THREE.IcosahedronGeometry(0.06, 0),
        1.45 + Math.cos(i * 2.4) * 0.17,
        1.08 + (i % 7) * 0.065,
        0.5 + Math.sin(i * 2.4) * 0.17,
        ['#f2c12e', '#e5484d', '#3f9bd8', '#58b368', '#f4f1e8'][i % 5],
      )
    f.cyl(0.21, 0.21, 0.09, 1.45, 1.52, 0.5, '#c1272d', 0, 12)
    map.addSolid({ r: boxRing(...f.at(1.45, 0.5), 0.2, 0.2), bottom: P.y - 1, top: P.y + 1.5 })
  }
  // ---- 34: persiana de tijera y portal ----
  {
    const f = cara(128, N, '#e6d6b2')
    f.panel(0, 3.1, '#dcc48c')
    f.plinth(1, '#8e8d8b')
    f.box(2.1, 2.5, 0.05, -1, 0, 0.02, '#14181a', GLASS)
    for (let i = 0; i <= 16; i++) f.box(0.035, 2.45, 0.03, -2 + i * 0.125, 0, 0.1, '#e8e7e2')
    for (let i = 0; i < 16; i++)
      for (let k = 0; k < 4; k++) f.box(0.02, 0.33, 0.015, -1.94 + i * 0.125, 0.2 + k * 0.58, 0.115, '#e8e7e2', 0, 0, i % 2 ? 0.38 : -0.38)
    f.box(2.3, 0.55, 0.08, -1, 2.55, 0.06, '#f1efe8')
    f.box(2.3, 0.12, 0.09, -1, 2.98, 0.06, '#b3262e')
    f.box(2.3, 0.1, 0.09, -1, 2.52, 0.06, '#b3262e')
    f.door(1.45, 0.95, 2.4, '#5a3520', { trim: '#c9b184' })
    f.balcony(-1.2, 3.55, 1.5, 0.65, '#b9644a')
    f.win(-1.2, 3.55, 0.95, 2.05, { c: '#4b3524', blind: 0.8, bc: '#54443a' })
    f.win(1.2, 3.95, 0.85, 1.6, { c: '#4b3524', blind: 1, bc: '#54443a' })
    f.cyl(0.16, 0.12, 0.26, -0.8, 3.55, 0.4, '#e9e6df')
    for (let i = 0; i < 9; i++) f.box(0.03, 0.55, 0.05, -0.8, 3.8, 0.4, '#4d7a3f', 0, Math.sin(i * 2.1) * 0.6, Math.cos(i * 2.1) * 0.6, i)
    f.eave(f.h - 0.1, '#8c3c2b')
  }
  // ---- Forn de Cabrianes, 30 ----
  {
    const f = cara(78, N, '#e6d0a3')
    f.plinth(1.05, '#8d7261', L.plaster + 1)
    f.box(f.w - 0.1, 0.62, 0.16, 0, 2.62, 0.08, '#4d3f40')
    f.text('forn', 1000, 4.6, 0.5, 0.3, 2.93, 0.175, T(`600 84px ${FONT}`, '#e9f0ee', 'forn de Cabrianes'))
    f.box(3.1, 2.25, 0.06, -1.75, 0.32, 0.06, '#5f4233')
    f.box(2.9, 2.1, 0.06, -1.75, 0.4, 0.075, '#161c1d', GLASS)
    f.add(
      new THREE.CylinderGeometry(1.35, 1.35, 0.02, 24, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0),
      -1.75,
      0.4,
      0.105,
      '#aeb8b2',
    )
    f.box(2.9, 0.5, 0.02, -1.75, 1.98, 0.11, '#dfe5df')
    f.add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 18).rotateX(Math.PI / 2), -1.75, 1.75, 0.125, '#c9d3cd')
    for (const u of [0.15, 0.62, 2.55]) {
      f.box(0.32, 2.62, 0.14, u, 0, 0.05, '#e9d6ad', L.plaster + 1)
      f.box(0.34, 1.05, 0.16, u, 0, 0.055, '#8d7261', L.plaster + 1)
    }
    f.box(1.5, 2.5, 0.06, 1.6, 0, 0.05, '#1d2321', GLASS)
    f.box(0.06, 2.45, 0.06, 1.55, 0, 0.09, '#6d7270', METAL)
    f.box(0.42, 1.5, 0.03, 2.08, 0.5, 0.1, '#a45a2c')
    f.box(0.36, 0.5, 0.03, 1.2, 0.75, 0.1, '#8c2f27')
    f.box(3.2, 0.72, 0.5, -1.75, -0.6, 0.2, '#8a8987', L.granite + 1)
    f.box(1.6, 0.7, 0.5, 1.6, -0.6, 0.2, '#8a8987', L.granite + 1)
    f.balcony(-1.6, 3.75, 3.2, 0.9, '#c99a72')
    f.cornice(3.62, '#c99a72', 0.8, -1.6, 3)
    f.win(-1.6, 3.75, 1.2, 2.2, { c: '#e9e7e0', blind: 0.3 })
    f.win(1.9, 4.1, 1, 1.55, { c: '#3d4a58', trim: '#e3cda1', sill: '#ddd6c6' })
    f.eave(f.h - 0.1, '#a9573a')
    f.pipe(3.5, f.h)
  }
  // ---- casas blancas del 28 y el 26 ----
  {
    const f = cara(77, N, '#ece8dc')
    f.plinth(0.95, '#a4553f', L.plaster + 1)
    f.win(-3, 1.1, 1, 1.6, { trim: '#dcd4c0', bars: true })
    f.door(-1.1, 1, 2.45, '#5a3a24', { trim: '#d8cfba', step: '#8a8987' })
    f.win(1, 1.1, 1, 1.6, { trim: '#dcd4c0', bars: true })
    f.door(3, 1.1, 2.5, '#6a4329', { trim: '#d8cfba', step: '#8a8987' })
    for (const u of [-3, 0, 3]) {
      f.balcony(u, 3.6, 1.7, 0.7, '#d8cfba')
      f.win(u, 3.6, 1, 2.15, { trim: '#dcd4c0', blind: u ? 0.5 : 0, bc: '#7a5a3f' })
    }
    f.cornice(f.h - 0.1, '#e2dac6', 0.4)
    for (let i = -14; i <= 14; i++) f.box(0.14, 0.14, 0.16, i * 0.3, f.h - 0.42, 0.1, '#c7674a')
  }
  {
    const f = cara(76, N, '#e3cd9a')
    f.plinth(0.95, '#8d7261', L.plaster + 1)
    f.door(-3, 1.05, 2.45, '#3f5a48', { trim: '#cdb98d', step: '#8a8987' })
    f.win(-0.8, 1.05, 1, 1.6, { bars: true, trim: '#cdb98d' })
    f.shutter(2.7, 2.6, 2.5, '#9ba0a2')
    for (const u of [-2.6, 2.6]) {
      f.balcony(u, 3.6, 2.2, 0.8, '#c9b184')
      f.win(u, 3.6, 1.1, 2.15, { blind: 0.7, bc: '#3f6a58' })
    }
    f.win(0, 4, 0.95, 1.5, { trim: '#cdb98d', blind: 0.4 })
    f.eave(f.h - 0.1, '#a9573a')
  }
  zona()
  // ---- Casino Borràs ----
  const casino = (i: number, n: number, gran: boolean) => {
    const f = cara(i, N, '#e6d6b4'),
      w = f.w,
      top = f.h,
      c = '#ecdfc2',
      k = '#dea077',
      bay = w / n
    f.panel(0, 3.9, k)
    f.plinth(0.8, '#b9aa92')
    for (let j = 0; j <= n; j++) {
      const u = Math.max(-w / 2 + 0.22, Math.min(w / 2 - 0.22, -w / 2 + j * bay))
      f.box(0.44, 3.9, 0.16, u, 0, 0.08, c, L.plaster + 1)
      f.box(0.54, 0.5, 0.22, u, 0, 0.1, '#b9aa92', L.granite + 1)
      f.box(0.36, top - 4.7, 0.14, u, 4.3, 0.07, c)
      f.box(0.5, 0.2, 0.24, u, top - 0.6, 0.1, c)
    }
    for (let j = 0; j < n; j++) {
      const u = -w / 2 + (j + 0.5) * bay
      j === n >> 1 && gran
        ? f.door(u, 1.7, 2.9, '#5a3a24', { trim: c })
        : f.win(u, 0.25, Math.min(1.9, bay - 1), 3, { arch: 0.55, trim: c, c: '#3a2c22' })
      f.win(u, 4.62, 1.15, Math.min(2.9, top - 5.6), { arch: 1, trim: c, c: '#5b4030' })
      f.add(arco(1.9, 0.55, 0.22, 0.5), u, Math.min(7.75, top - 0.85), 0.02, c)
    }
    // Casino: vierteaguas, sombra bajo la moldura y remate de piedra sobre el zócalo.
    f.box(w, 0.075, 0.14, 0, 0.8, 0.065, '#c8b9a2', L.granite + 1)
    f.box(w, 0.09, 0.24, 0, 3.88, 0.11, '#ab8165', L.plaster + 1)
    for (let j = 0; j < n; j++) {
      const u = -w / 2 + (j + 0.5) * bay
      f.box(1.46, 0.09, 0.29, u, 4.52, 0.13, '#d6c6ab', L.granite + 1)
    }
    f.cornice(3.98, c, 0.45)
    f.cornice(top - 0.12, c, 0.55)
    f.box(w, 1, 0.22, 0, top, 0.05, c, L.plaster + 1)
    f.box(w, 0.12, 0.34, 0, top + 1, 0.08, c)
    for (let j = 0; j <= n; j++) {
      const u = Math.max(-w / 2 + 0.3, Math.min(w / 2 - 0.3, -w / 2 + j * bay))
      f.box(0.5, 1.35, 0.42, u, top, 0.08, c)
      f.add(new THREE.SphereGeometry(0.24, 12, 9), u, top + 1.62, 0.08, c, SMOOTH)
    }
    if (gran) {
      f.balcony(0, 4.35, 5.4, 1, c, { style: 'piedra', rail: '#e4d6b6' })
      f.add(arco(4.6, 1.9, 0.26, 0.72), 0, top + 0.9, -0.04, c, L.plaster + 1)
      f.add(new THREE.TorusGeometry(0.42, 0.09, 8, 18), 0, top + 1.75, 0.26, '#d9c79f', SMOOTH)
      f.add(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 18).rotateX(Math.PI / 2), 0, top + 1.75, 0.23, k)
    }
    return f
  }
  casino(83, 3, true)
  casino(80, 1, false)
  casino(82, 3, false)
  // ---- Ajuntament ----
  {
    const f = cara(88, N, '#a08f79', 0.97),
      st = '#d3c9b6'
    f.panel(0, f.h, '#a89579', L.rubble + 1)
    f.panel(0, 3.7, '#b9775c', L.brick + 1, -0.1, 2.9, 0.09)
    f.box(2.5, 0.95, 0.1, 0.3, 0, 0.05, '#b3a894', L.concrete + 1)
    const portal = (u: number, w: number, h: number) => {
      for (const s of [-1, 1]) {
        f.box(0.34, h + 0.3, 0.36, u + s * (w / 2 + 0.17), 0, 0.12, st, L.concrete + 1)
        f.box(0.1, h + 0.22, 0.42, u + s * (w / 2 + 0.3), 0, 0.13, '#dfd6c4')
      }
      f.box(w + 0.7, 0.34, 0.38, u, h, 0.12, st, L.concrete + 1)
      f.box(w, h, 0.05, u, 0, 0.1, '#22282a', GLASS)
      for (let a = -w / 2 + 0.1; a < w / 2; a += 0.3) f.box(0.03, h, 0.03, u + a, 0, 0.14, '#8d9290', METAL)
      for (let b = 0.2; b < h; b += 0.36) f.box(w, 0.03, 0.03, u, b, 0.14, '#8d9290', METAL)
      f.box(w + 0.7, 0.76, 0.8, u, -0.6, 0.4, st, L.granite + 1)
    }
    portal(1.55, 1.5, 2.85)
    portal(-1.75, 0.95, 2.35)
    f.text('vila', 620, 2.5, 0.95, -0.1, 3.32, 0.12, (k, W, H) => {
      k.fillStyle = '#efe8d8'
      k.font = `800 78px ${FONT}`
      const s = 'CASA DE LA VILA',
        R = 330
      ;[...s].forEach((ch, i) => {
        const a = (i - (s.length - 1) / 2) * 0.118
        k.save()
        k.translate(W / 2 + Math.sin(a) * R, H * 0.28 + R - Math.cos(a) * R)
        k.rotate(a)
        k.fillText(ch, 0, 10)
        k.restore()
      })
    })
    f.box(0.5, 0.62, 0.12, -0.1, 2.02, 0.12, '#8f8674', L.concrete + 1)
    f.add(new THREE.ConeGeometry(0.33, 0.4, 4).rotateX(Math.PI).rotateY(Math.PI / 4), -0.1, 1.85, 0.1, '#8f8674', L.concrete + 1)
    f.box(0.32, 0.36, 0.06, -0.1, 2.14, 0.2, '#a69d8b')
    f.box(0.6, 0.14, 0.16, -0.1, 2.62, 0.14, '#a69d8b')
    f.balcony(0, 4.05, f.w - 0.2, 1.15, '#bdb29e', { style: 'piedra', rail: '#d3c9b6' })
    f.win(0, 4.08, 1.3, 2.4, { trim: st, c: '#4b3524' })
    for (const u of [-2.3, 2.3]) f.win(u, 4.5, 0.95, 1.7, { trim: st, c: '#4b3524' })
    for (const u of [-2.3, 0, 2.3]) f.win(u, 7.4, 0.62, 0.9, { trim: st, c: '#4b3524' })
    f.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20).rotateX(Math.PI / 2), 1.15, 7.3, 0.1, '#23272e')
    f.add(new THREE.CylinderGeometry(0.36, 0.36, 0.11, 20).rotateX(Math.PI / 2), 1.15, 7.3, 0.11, '#f2efe6')
    f.box(0.03, 0.26, 0.02, 1.15, 7.3, 0.18, IRON)
    f.box(0.18, 0.03, 0.02, 1.23, 7.29, 0.18, IRON)
    f.eave(f.h - 0.1, '#a9573a')
    const FL = [
      ['#1d3f9f', '#1d3f9f', '#1d3f9f'],
      ['#f4c430', '#c1272d', '#f4c430', '#c1272d', '#f4c430', '#c1272d', '#f4c430', '#c1272d', '#f4c430'],
      ['#b3262e', '#f4c430', '#f4c430', '#b3262e'],
      ['#b3262e', '#c9ced2', '#b3262e'],
    ]
    FL.forEach((cs, i) => {
      const u = -1.95 + i * 1.3,
        l = 2.6,
        a = 0.75
      f.add(
        new THREE.CylinderGeometry(0.03, 0.035, l, 7),
        u,
        5.1 + (l / 2) * Math.cos(a),
        1.05 + (l / 2) * Math.sin(a),
        '#d9dcdd',
        METAL,
        a,
      )
      for (let q = 0; q < 6; q++)
        cs.forEach((cl, j) => {
          const h = 0.85 / cs.length,
            r = q / 5
          f.box(
            0.2,
            h + 0.005,
            0.015,
            u + 0.1 + q * 0.19,
            6.05 - j * h - r * 0.28 + Math.sin(q * 1.3 + i) * 0.04,
            2.35 + Math.sin(q * 1.5 + i * 2) * 0.09,
            cl,
            0,
            0,
            -0.22,
          )
        })
      if (!i)
        for (let e = 0; e < 12; e++)
          f.box(0.05, 0.05, 0.02, u + 0.6 + Math.cos((e / 12) * 6.28) * 0.24, 5.62 + Math.sin((e / 12) * 6.28) * 0.22, 2.47, '#f4c430')
    })
  }
  {
    const f = cara(87, N, '#b59f82', 0.97),
      st = '#e2dccd'
    f.panel(0, f.h, '#ad9a7e', L.rubble + 1)
    f.box(4.2, 3, 0.06, 0.6, 0, 0.06, '#12181a', GLASS)
    for (let i = 0; i < 4; i++) f.box(0.42, 3, 0.3, -1.5 + i * 1.4, 0, 0.16, st, L.concrete + 1)
    f.box(4.7, 0.4, 0.34, 0.6, 3, 0.16, st, L.concrete + 1)
    for (const u of [-1.6, 0.6, 2.4]) f.win(u, 4.1, 0.9, 1.5, { trim: st, blind: 0.4 })
    f.eave(f.h - 0.1, '#a9573a')
  }
  {
    const f = cara(85, N, '#d9c69c')
    f.plinth(0.9, '#8d7a5e', L.plaster + 1)
    f.door(-1.2, 1.1, 2.4, '#5a3a24', { trim: '#cbb990', step: '#8a8987' })
    f.win(1, 0.95, 1.1, 1.5, { bars: true, trim: '#cbb990' })
    for (let y = 3.6; y < f.h - 1.8; y += 3)
      for (const u of [-1.2, 1.1]) {
        f.balcony(u, y, 1.5, 0.6, '#cbb990')
        f.win(u, y, 0.95, 2, { trim: '#cbb990', blind: 0.5 })
      }
    f.eave(f.h - 0.1, '#a9573a')
  }
  zona()
  // ---- acera de enfrente: la casa vieja de piedra ----
  for (const [i, n] of [
    [38, 5],
    [39, 1],
  ] as const) {
    const f = cara(i, S, '#cdbb98', 0.1)
    f.panel(0, f.h, '#d3c3a4', L.flaked + 1)
    f.panel(0, 0.75, '#b98a68', L.plaster + 1, 0, f.w, 0.08)
    const b = f.w / n,
      tr = '#c6925f'
    for (let j = 0; j < n; j++) {
      const u = -f.w / 2 + (j + 0.5) * b
      j === 2 ? f.door(u, 1.3, 2.4, '#5a4231', { trim: tr }) : f.win(u, 0.95, 1, 1.75, { arch: 0.45, trim: tr, c: '#3a2c22', bars: true })
      if (f.h > 4.6) {
        if (j % 2 === 0) f.balcony(u, 3.35, 1.8, 0.7, '#a99a80', { style: 'fina' })
        f.win(u, j % 2 === 0 ? 3.35 : 3.6, 0.95, Math.min(1.9, f.h - 3.6), { arch: 0.4, trim: tr, c: '#6a4a33' })
      }
    }
    f.cornice(f.h - 0.06, '#a9573a', 0.35)
  }
  // ---- 37: bloque ocre con franjas rojizas ----
  for (const i of [33, 32, 31, 30]) {
    const f = cara(i, S, '#dfc692'),
      band = '#a4503f'
    f.plinth(0.55, '#8d7a5e', L.plaster + 1)
    for (let y = 2.95; y < f.h - 0.5; y += 3) f.box(f.w, 0.28, 0.05, 0, y, 0.02, band, L.plaster + 1)
    f.cornice(f.h - 0.1, band, 0.4)
    for (let j = 0; j < 4; j++) {
      const u = -f.w / 2 + ((j + 0.5) * f.w) / 4
      j === 1 ? f.door(u, 1.1, 2.35, '#6a4329', { trim: '#cbb283' }) : f.win(u, 0.95, 1, 1.45, { bars: true, blind: rnd(i + j) * 0.6 })
      for (let y = 3.9; y < f.h - 1.6; y += 3) {
        const w = j % 2 ? 1 : 1.3
        f.win(u, y, w, 1.35, {
          c: '#e6e3da',
          trim: '#ece6d6',
          blind: 0.25 + rnd(i * 3 + j + y) * 0.75,
          bc: j % 3 ? '#dfdacb' : '#c59a68',
          sill: '#d9d2c0',
        })
        f.box(w, 0.04, 0.04, u, y + 0.36, 0.2, j % 2 ? IRON : '#ece8dc')
        for (let k = -w / 2 + 0.05; k <= w / 2; k += 0.12) f.box(0.02, 0.38, 0.02, u + k, y, 0.2, j % 2 ? IRON : '#ece8dc')
      }
    }
    for (const s of [-0.5, 0]) f.pipe(f.w * s + 0.2, f.h, '#dcd9d0')
  }

  zona()
  // ---- Bar Jackpot, en el chaflán ----
  {
    const o = map.place('jackpot'),
      BL = '#e6e3da',
      W = '#e8e6de',
      Z = '#7d7f82',
      br = '#a38d78'
    cara(214, [o.nx, o.nz], br, 0.1, o.y + 0.05)
    const y = o.y + 0.05
    const f = new Fachada(g, t, o.x, y, o.z, o.nx, o.nz, o.len, 9),
      h = map.buildings[214].y + 9.2 - y
    f.panel(-1.5, 4.55, W, L.plaster + 1, 0, f.w, 0.06)
    f.box(f.w, 1.2 + 1.5, 0.09, 0, -1.5, 0.03, Z, L.plaster + 1)
    f.shutter(0, 1.65, 2.75, '#a3a8ab', 0.22)
    f.box(0.9, 2.1, 0.06, 0, 0.5, 0.05, '#b9bec1', METAL)
    f.box(0.74, 1.7, 0.06, 0, 0.72, 0.065, '#10161a', GLASS)
    for (let i = 0; i < 3; i++)
      f.box(2 + i * 0.02, 0.17, 0.95 - i * 0.3, 0, 0.34 - i * 0.17, 0.47 - i * 0.15 + ((0.3 * i) / 2) * 0 + 0.02, '#9a5540', L.concrete + 1)
    f.box(1.7, 0.3, 0.12, 0, 3.08, 0.16, '#17100f')
    letrero.layer = 0
    f.text('jackpot', 512, 1.6, 0.26, 0, 3.23, 0.23, (k, a, b) => {
      k.fillStyle = '#ff4b2e'
      k.font = `800 74px "Courier New",monospace`
      k.fillText('JACKPOT', a / 2, b / 2 + 3)
    })
    f.plaque(0.98, 1.75)
    const dirs: [number, number, number][] = [
      [0.46, -0.88, 0],
      [-0.05, 0.99, 1],
    ]
    for (const [, , lado] of dirs) {
      const r = map.buildings[214].r,
        q: number[][] = []
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length,
          l = Math.hypot(r[j] - r[i], r[j + 1] - r[i + 1]),
          mx = (r[i] + r[j]) / 2,
          mz = (r[i + 1] + r[j + 1]) / 2,
          d = Math.hypot(mx - o.x, mz - o.z)
        if (l > 4 && d < 9) q.push([mx, mz, l, d, r[j] - r[i], r[j + 1] - r[i + 1]])
      }
      q.sort((a, b) => b[2] - a[2])
      const e = q[lado]
      if (!e) continue
      let nx = e[5] / e[2],
        nz = -e[4] / e[2]
      if (map.blocked(e[0] + nx * 0.8, e[1] + nz * 0.8, 0.1, y + 1)) {
        nx = -nx
        nz = -nz
      }
      const s = new Fachada(g, t, e[0], y, e[1], nx, nz, e[2], h)
      MUROS[1000 + lado] = { c: br, s: 0.1, n: [nx, nz] }
      const lk = Math.sign((o.x - e[0]) * nz - (o.z - e[1]) * nx) || 1,
        bw = lado ? s.w : s.w * 0.74,
        bu = lado ? 0 : (lk * (s.w - bw)) / 2
      s.panel(-2, 5.05, W, L.plaster + 1, bu, bw)
      s.box(bw, 3.2, 0.09, bu, -2, 0.03, Z, L.plaster + 1)
      s.box(s.w + 0.05, 0.22, 0.3, 0, 3.05, 0.12, '#7d573f', L.plaster + 1)
      if (lado === 0) {
        const k = Math.sign((o.x - e[0]) * nz - (o.z - e[1]) * nx) || 1
        s.box(0.55, 0.22, 0.02, k * (s.w / 2 - 1.1), 2.6, 0.07, '#eceae4')
        s.text('avcat', 220, 0.52, 0.2, k * (s.w / 2 - 1.1), 2.71, 0.085, (c, a, b) => {
          c.fillStyle = '#23272e'
          c.font = `700 32px ${FONT}`
          c.fillText('AVINGUDA DE', a / 2, b * 0.3)
          c.fillText('CATALUNYA', a / 2, b * 0.74)
        })
        const F = (q: number) => k * (s.w / 2 - q * s.w)
        s.box(1.05, 1.55, 0.42, F(0.37), 1.7, 0.3, '#d9dad6', SMOOTH)
        for (const q of [0.42, 1.12])
          s.add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 18).rotateX(Math.PI / 2), F(0.37) - k * 0.12, 1.7 + q, 0.52, '#2a2e31')
        for (const e of [-0.4, 0.4]) s.box(0.05, 0.05, 0.5, F(0.37) + e, 1.62, 0.28, '#8f9396', METAL)
        s.shutter(F(0.59), 3.3, 2.75, '#70757a')
        s.win(F(0.79), 1.15, 0.7, 1.2, { bars: true, c: '#3a3d40' })
        s.door(F(0.91), 0.95, 2.3, '#3a2a20')
        for (const q of [3.95, 6.95]) {
          s.win(F(0.2), q, 2.2, 1.55, { c: BL, blind: q > 5 ? 1 : 0.18, bc: BL, sill: '#9a7d68' })
          s.win(F(0.56), q, 1.45, 1.35, { c: BL, blind: 0.85, bc: BL, sill: '#9a7d68' })
          s.win(F(0.83), q, 1.2, 1.3, { c: BL, blind: q > 5 ? 0.6 : 0.75, bc: BL, sill: '#9a7d68' })
        }
        s.pipe(F(0.985), h, '#aeb4b6')
        pergola(map, s, -k, s.w * 0.3, 6.8, 1.45, 3.95, seats)
        for (let i = 0; i < 3; i++) s.box(s.w, 0.025, 0.025, 0, 2.86 + i * 0.09, 0.1 + i * 0.015, '#1d1d1f')
      } else {
        s.win(-0.9, 1.05, 0.9, 1.45, { bars: true, blind: 0.2 })
        s.door(1.1, 0.95, 2.2, '#4c6640', { step: '#9a5540' })
        for (const u of [-1.5, 1.5])
          for (const q of [3.95, 6.95]) s.win(u, q, 1.2, 1.3, { c: '#e6e3da', blind: 0.9, bc: '#e6e3da', sill: '#b9a58d' })
      }
    }
    // cuerpo alto que vuela sobre el chaflán y banderola
    const w = f.w / 2,
      sh = new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0.2, 0.75)])
    const vol = new THREE.ExtrudeGeometry(sh, { depth: h - 3.35, bevelEnabled: false })
    vol.rotateX(-Math.PI / 2)
    vol.scale(1, 1, -1)
    vol.index ?? 0
    const vp = vol.getAttribute('position')
    for (let i = 0; i < vp.count; i += 3) {
      const a = [vp.getX(i + 1), vp.getY(i + 1), vp.getZ(i + 1)]
      vp.setXYZ(i + 1, vp.getX(i + 2), vp.getY(i + 2), vp.getZ(i + 2))
      vp.setXYZ(i + 2, a[0], a[1], a[2])
    }
    vol.computeVertexNormals()
    f.add(vol, 0, 3.35, 0, br, L.plaster + 1)
    f.box(0.07, 0.07, 0.9, -w + 0.1, 3.15, 0.5, '#4a4f55', METAL)
    f.box(0.16, 0.42, 0.95, -w + 0.1, 3.05, 0.95, '#eceae4', 0)
    f.box(0.16, 0.95, 0.95, -w + 0.1, 2.08, 0.95, '#c9202b', 0)
    for (const s of [-1, 1]) {
      const q = t.cell('avinguda', 200, 90, k => {
          k.fillStyle = '#1d1f22'
          k.font = `700 36px ${FONT}`
          k.fillText('BAR', 100, 24)
          k.fillText("L'AVINGUDA", 100, 64)
        }),
        p = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([a, b]) => {
          const [x, z] = f.at(-w + 0.1 + s * 0.085, 0.95 - s * a * 0.44)
          return [x, y + 3.26 + b * 0.2, z]
        })
      t.quad(q, p)
    }
  }
  zona()
  // ---- Hostal Nou ----
  {
    const f = cara(611, [map.place('hostalnou').nx, map.place('hostalnou').nz], '#dcd9cf', 0.1, map.place('hostalnou').y + 0.05),
      w = f.w
    f.panel(0, 3.1, '#85888b')
    f.plinth(0.35, '#6c6f72', L.concrete + 1)
    f.box(w, 0.16, 0.3, 0, 3.12, 0.12, '#6d6f70')
    const a = f.awning(7, 3.05, 1.3, '#ece8df', -0.9, '#8d3a3f')
    f.text('hostal', 1024, 6.6, 0.26, -0.9, a.y, a.v, (k, W, H) => {
      k.fillStyle = '#8f1f2b'
      k.font = `800 40px ${FONT}`
      k.fillText('HOSTAL NOU', W / 2, H / 2 + 1)
      k.font = `600 26px ${FONT}`
      k.fillText('PIZZERIA', W * 0.17, H / 2 + 1)
      k.fillText('RESTAURANT', W * 0.83, H / 2 + 1)
    })
    f.door(1.2, 1.25, 2.3, '#4a2f20', { glass: true, step: '#8a8987' })
    for (const u of [-3.35, -1.1]) {
      f.win(u, 1, 1.45, 1.5, { c: '#4a3a30', bars: true, blind: 0.15 })
      f.box(1.3, 0.2, 0.24, u, 0.74, 0.2, '#a5563a')
      for (let i = 0; i < 9; i++)
        f.add(new THREE.IcosahedronGeometry(0.11, 0), u - 0.55 + i * 0.14, 1 + rnd(i + u) * 0.1, 0.22, i % 3 ? '#4d7a3f' : '#c5283d')
    }
    ;[
      ['menu1', -4.75, ['PIZZES', 'TORRADES', 'BRASA', 'TAPES']],
      ['menu2', -2.22, ['MENÚ', 'DEL DIA', 'CARTA']],
      ['menu3', 0.02, ['ENTREPANS', 'PLATS', 'COMBINATS']],
    ].forEach(([k, u, l]) => {
      f.box(0.52, 0.8, 0.03, u as number, 1.35, 0.07, '#1f5a41')
      f.text(k as string, 150, 0.5, 0.78, u as number, 1.75, 0.092, (c, W, H) => {
        c.fillStyle = '#eef3ea'
        c.font = `700 27px ${FONT}`
        ;(l as string[]).forEach((s, i) => c.fillText(s, W / 2, (H * (i + 0.7)) / ((l as string[]).length + 0.4)))
      })
    })
    f.box(0.7, 1.1, 0.05, 2.35, 0.85, 0.07, '#1b1d1c')
    f.box(0.76, 1.16, 0.03, 2.35, 0.82, 0.055, '#5a3a24')
    for (let i = 0; i < 4; i++) f.box(0.4 - (i % 2) * 0.1, 0.035, 0.01, 2.35, 1.7 - i * 0.2, 0.1, '#e9e6df')
    f.door(3.6, 0.85, 2.15, '#c9ccc8', { trim: '#75787a' })
    f.shutter(5.1, 1.5, 2.2, '#dcdcd6')
    for (const u of [-4.05, 0.02]) {
      f.box(0.05, 0.2, 0.18, u, 2.35, 0.1, IRON)
      f.box(0.16, 0.28, 0.16, u, 2.2, 0.22, '#2b2f2c')
      f.box(0.1, 0.16, 0.1, u, 2.26, 0.22, '#ffe2a8')
    }
    for (const u of [-4, -1.9, 0.9]) f.win(u, 3.95, 1.45, 1.25, { c: '#33383c', blind: 0 })
    f.balcony(4.4, 3.6, 2.4, 0.7, '#b9b6ad', { style: 'fina' })
    f.win(4.4, 3.6, 1.5, 2.05, { c: '#8a6a50', blind: 0.8, bc: '#b98f73' })
    f.box(0.95, 1.2, 0.4, 3, 3.3, 0.25, '#dcdedb')
    for (const q of [0.32, 0.88]) f.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 16).rotateX(Math.PI / 2), 3, 3.3 + q, 0.47, '#2a2e31')
    for (let i = 0; i < Math.round(w / 0.24); i++)
      f.add(
        new THREE.CylinderGeometry(0.11, 0.11, 0.4, 6, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2),
        -w / 2 + 0.12 + i * 0.24,
        f.h + 0.02,
        0.06,
        '#a9573a',
      )
    f.box(0.1, 0.9, 0.5, -w / 2 + 0.15, 3.9, 0.35, '#c9202b')
    f.box(0.11, 0.3, 0.5, -w / 2 + 0.15, 4.8, 0.35, '#eceae4')
    // acera, parterre y terraza
    const Y = (u: number, v: number) => {
      const [x, z] = f.at(u, v)
      return Math.max(map.terrain(x, z), map.terrain(x + 0.5, z + 0.5)) + 0.1 - f.y
    }
    for (const [i, u] of [-5, -2.9, -0.8, 3.3, 5.2].entries()) {
      const v = 2.05 + (i % 2) * 0.5,
        y = Y(u, v),
        [x, z] = f.at(u, v)
      mesa(f, u, y, v, '#e6e6e2')
      map.addSolid({ r: boxRing(x, z, 0.34, 0.34, f.ry), bottom: f.y - 2, top: f.y + 1 })
      for (const a of [0, 1, 2]) {
        const e = a * 2.09 + i,
          U = u + Math.sin(e) * 0.74,
          V = v + Math.cos(e) * 0.74
        silla(f, U, y, V, e + Math.PI, 'blanca')
        const [sx, sz] = f.at(U, V)
        seats.push({ place: 'hostalnou', x: sx, y: f.y + y, z: sz, yaw: f.ry + e + Math.PI })
      }
    }
    for (let i = 0; i < 26; i++) {
      const u = -13 + i * 0.55,
        v = 4.7 + rnd(i) * 1.6,
        y = Y(u, v) - 0.1,
        r = 0.2 + rnd(i + 5) * 0.22
      for (let k = 0; k < 6; k++)
        f.add(
          new THREE.IcosahedronGeometry(r * (0.6 + rnd(i * 4 + k) * 0.5), 1),
          u + (rnd(i + k) - 0.5) * 0.9,
          y + r * (0.4 + k * 0.22),
          v + (rnd(i * 2 + k) - 0.5) * 0.5,
          (i * 7 + k) % 15 ? ['#5a7a3c', '#6f8f4a', '#7c8a63', '#4f6d38'][(i + k) % 4] : '#a4587e',
          L.forest + 1,
        )
    }
    const k = cara(610, [f.nx, f.nz], '#c89a6c', 0.1)
    k.panel(0, 3, '#c7ab7c', L.rubble + 1)
    for (const y of [3.4, 6.4])
      if (y < k.h - 2) {
        k.balcony(-0.5, y, k.w - 2, 1, '#c89a6c', { style: 'fina', rail: '#3a2a20' })
        for (const u of [-3, 0.5, 3]) k.win(u, y, 1.5, 2.1, { c: '#e6e3da', blind: 0.7, bc: '#e9e4d6' })
        k.awning(k.w - 3, y + 2.75, 1, '#c9a77a', -0.5, '#f0ead8')
      }
    k.door(1, 1.2, 2.3, '#5a3a24', { trim: '#c4b08a' })
    k.win(-3, 1, 1.2, 1.2, { bars: true })
    k.eave(k.h - 0.1, '#a9573a')
    const b = cara(605, [f.nx, f.nz], '#d9d5c9', 0.1)
    b.panel(0, b.h, '#dcd8cc', L.flaked + 1)
    for (const u of [-2.3, 1.9]) b.win(u, 0.5, 0.62, 1.7, { c: '#57483b' })
    b.door(-0.2, 0.85, 2.1, '#5b7391')
    b.eave(b.h - 0.08, '#a9573a')
  }

  // ---- vestuarios y bar de la piscina ----
  zona()
  for (const i of [2272, 2271]) {
    const q = map.buildings[i],
      P = map.place('piscina'),
      o = RECINTO,
      cx = (q.r[0] + q.r[4]) / 2,
      cz = (q.r[1] + q.r[5]) / 2,
      l = Math.hypot(o.x - cx, o.z - cz)
    void P
    const f = cara(i, [(o.x - cx) / l, (o.z - cz) / l], '#eceae2', 0.1, o.y + 0.04)
    f.panel(0, f.h, '#eceae2')
    f.panel(0, 0.5, '#c9a083', L.losa + 1, 0, f.w, 0.07)
    f.box(f.w + 0.3, 0.16, 1.5, 0, f.h - 0.12, 0.6, '#c98b6c', L.roof + 1)
    for (let k = -1; k <= 1; k++) f.box(0.16, f.h, 0.16, k * (f.w / 2 - 0.2), 0, 1.2, '#eceae2')
    if (i === 2272) {
      for (const [k, c] of [
        [-0.3, '#2f7fae'],
        [0.3, '#d5562f'],
      ] as const) {
        f.door(f.w * k, 1.1, 2.05, '#e8e6df', { trim: '#cfc8ba' })
        f.box(0.4, 0.4, 0.03, f.w * k + 1, 1.5, 0.08, c)
      }
      for (const k of [-0.43, -0.12, 0.12, 0.43]) f.win(f.w * k, 1.55, 1, 0.5, { c: '#cfd3d2' })
    } else {
      f.box(4.2, 1.15, 0.05, -1.5, 1.05, 0.07, '#10161a', GLASS)
      f.box(4.6, 0.08, 0.6, -1.5, 1, 0.3, '#e8e6df', SMOOTH)
      f.door(3.6, 1, 2.05, '#2f5f73', { trim: '#cfc8ba' })
      for (const u of [-3.5, 0, 3.5]) {
        mesa(f, u, 0, 3, '#e6e6e2')
        for (const e of [-1, 1]) silla(f, u + e * 0.75, 0, 3, (-e * Math.PI) / 2, 'blanca')
      }
    }
  }
  zona()
  // ---- calle Joaquim Borràs: aceras, aparcamiento, terraza, contenedores, parada y quiosco ----
  const suelo = (u: number, v: number) => {
      const [x, z] = C.at(u, v)
      return map.terrain(x, z)
    },
    A0 = VIA.u0,
    A1 = VIA.u1 + 8
  const franja = (u0: number, u1: number, a: number, b: number, up: number, c: string, lay: number, step = 1) => {
    const o: number[] = [],
      n = Math.max(1, Math.round((u1 - u0) / step)),
      k = Math.max(1, Math.round((b - a) / 0.9))
    g.layer = lay
    const col = new THREE.Color(c)
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= k; j++) {
        const u = u0 + ((u1 - u0) * i) / n,
          v = a + ((b - a) * j) / k,
          [x, z] = C.at(u, v)
        o.push(g.n)
        g.pos.push(x, map.terrain(x, z) + up, z)
        g.nor.push(0, 1, 0)
        g.col.push(col.r, col.g, col.b)
        g.lay.push(lay)
        g.skin.push(0)
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const p = o[i * (k + 1) + j],
          q = p + k + 1
        g.idx.push(p, p + 1, q, q, p + 1, q + 1)
      }
    g.layer = 0
  }
  const linea = (u0: number, u1: number, v: number) => {
    const p: number[] = []
    for (let u = u0; u <= u1; u += 2) {
      const [x, z] = C.at(u, v)
      p.push(x, map.terrain(x, z) + 0.13, z)
    }
    return p
  }
  const F = new Fachada(g, t, P.x, 0, P.z, P.nx, P.nz),
    bordillo = (u0: number, u1: number, v: number) => {
      for (let u = u0; u < u1; u++) {
        const y = (suelo(u, v) + suelo(u + 1, v)) / 2
        F.box(
          0.985,
          0.5,
          0.2,
          u + 0.5,
          y - 0.36,
          v + C.skew(u + 0.5),
          '#a8a49b',
          L.granite + 1,
          0,
          Math.atan2(suelo(u + 1, v) - suelo(u, v), 1),
        )
      }
    }
  franja(A0, A1, -0.3, VIA.norte, 0.13, '#b7ae9f', L.panot + 1)
  bordillo(A0, A1, VIA.norte)
  franja(A0, 10, VIA.bordillo, VIA.fachada + 0.6, 0.13, '#b7ae9f', L.panot + 1)
  bordillo(A0, 24, VIA.bordillo)
  franja(10, 24, VIA.bordillo, 12.4, 0.13, '#b7ae9f', L.panot + 1)
  franja(A0, 24, VIA.sur - 0.35, VIA.bordillo - 0.05, 0.075, '#6f6e70', L.asphalt + 1)
  map.strip(linea(A0, A1, 1.2), 1.5)
  map.strip(linea(A0, 24, 11.2), 1.05)
  // pintura: línea de aparcamiento, paso de peatones y parada
  const paint = new Geo(),
    pinta = (u: number, v: number, du: number, dv: number, c = '#dcdad2') => {
      const y = suelo(u, v),
        [x, z] = C.at(u, v)
      paint.add(
        new THREE.BoxGeometry(du, 0.012, dv),
        c,
        new THREE.Matrix4()
          .makeRotationFromEuler(new THREE.Euler(0, F.ry, Math.atan2(suelo(u + 0.5, v) - suelo(u - 0.5, v), 1), 'YXZ'))
          .setPosition(x, y + 0.105, z),
      )
    }
  for (let u = A0; u < 22; u++) if (u < -34 || u > -19) pinta(u + 0.5, VIA.sur + 0.02, 1, 0.1)
  for (let u = A0 + 7; u < 20; u++) if (u < -34 || u > -28) pinta(u + 0.5, 5.45, 1, 0.11)
  for (const c of [-30.5, 23.5, -62]) for (let k = 0; k < 6; k++) pinta(c, 3.15 + k * 0.95, 3.4, 0.5)
  for (let u = -28; u < -19; u++) pinta(u + 0.5, VIA.bordillo - 0.22, 1, 0.1, '#d9a92c')
  {
    const [x, z] = C.at(-23.5, 9.1),
      y = map.terrain(x, z) + 0.1,
      r = t.cell('bus', 300, 110, k => {
        k.fillStyle = '#dcdad2'
        k.font = `700 118px ${FONT}`
        k.fillText('BUS', 150, 60)
      })
    t.quad(
      r,
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => {
        const [X, Z] = C.at(-23.5 - a * 2.4, 9.1 + b * 0.75)
        return [X, Math.max(y, map.terrain(X, Z) + 0.1), Z]
      }),
    )
  }
  // terraza de La Cova: tarima, barandilla, pérgola y toldos
  {
    const u0 = -2,
      u1 = 6.6,
      a = VIA.sur + 0.1,
      b = VIA.bordillo - 0.02,
      uc = (u0 + u1) / 2,
      vc = (a + b) / 2,
      k = (u: number) => C.skew(u)
    let y = -1e9
    for (let u = u0; u <= u1; u++) y = Math.max(y, suelo(u, a), suelo(u, b))
    y += 0.13
    const wd = '#54382a',
      V = (u: number, v: number) => v + k(u)
    F.box(u1 - u0, 0.5, b - a, uc, y - 0.5, V(uc, vc), '#7a5a44', L.deck + 1)
    const [x0, z0] = C.at(u0, vc),
      [x1, z1] = C.at(u1, vc)
    map.strip([x0, y, z0, x1, y, z1], (b - a) / 2)
    const n = 4
    for (let i = 0; i <= n; i++) {
      const u = u0 + 0.07 + (i * (u1 - u0 - 0.14)) / n
      F.box(0.12, i % 2 ? 1.05 : 2.55, 0.12, u, y, V(u, a + 0.07), wd, L.wood + 1)
      if (i % 2 === 0) {
        F.box(0.12, 2.5, 0.12, u, y, V(u, b - 0.07), wd, L.wood + 1)
        F.box(0.1, 0.16, b - a + 0.5, u, y + 2.5, V(u, vc), wd, L.wood + 1)
      }
    }
    for (const v of [a + 0.07, b - 0.07]) F.box(u1 - u0 + 0.3, 0.15, 0.09, uc, y + 2.42, V(uc, v), wd, L.wood + 1)
    for (const h of [0.12, 0.55, 0.98]) F.box(u1 - u0, 0.07, 0.06, uc, y + h, V(uc, a + 0.07), wd, L.wood + 1)
    for (let u = u0 + 0.2; u < u1; u += 0.15) F.box(0.045, 0.85, 0.035, u, y + 0.14, V(u, a + 0.07), wd)
    for (const s of [u0 + 0.05, u1 - 0.05]) {
      for (const h of [0.12, 0.55, 0.98]) F.box(0.06, 0.07, b - a, s, y + h, V(s, vc), wd, L.wood + 1)
      for (let v = a + 0.2; v < b; v += 0.15) F.box(0.035, 0.85, 0.045, s, y + 0.14, V(s, v), wd)
    }
    for (const u of [0.15, 4.45]) {
      F.box(1.5, 0.5, 0.05, u, y + 0.32, V(u, a - 0.01), '#3a2a21')
      F.box(0.95, 0.3, 0.03, u, y + 0.42, V(u, a - 0.04), '#e0762b')
      const r = t.cell('covab', 260, 78, c => {
        c.fillStyle = '#2b1a10'
        c.font = `800 62px ${FONT}`
        c.fillText('LA COVA', 130, 42)
      })
      t.quad(
        r,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => {
          const [X, Z] = C.at(u - p * 0.42, a - 0.065)
          return [X, y + 0.57 + q * 0.125, Z]
        }),
      )
    }
    // lona ondulada
    g.layer = L.canvas + 1
    const cl = new THREE.Color('#e8dfcb'),
      m = 44
    for (let i = 0; i < m; i++) {
      const p = (q: number) => {
          const u = u0 - 0.1 + (q * (u1 - u0 + 0.2)) / m
          return [u, y + 2.66 + Math.abs(Math.sin((q / m) * Math.PI * 11)) * -0.16]
        },
        [ua, ya] = p(i),
        [ub, yb] = p(i + 1)
      for (const s of [1, -1]) {
        const o = g.n
        for (const [u, h, v] of [
          [ua, ya, a - 0.1],
          [ub, yb, a - 0.1],
          [ub, yb, b + 0.1],
          [ua, ya, b + 0.1],
        ]) {
          const [x, z] = C.at(u, v)
          g.pos.push(x, h, z)
          g.nor.push(0, s, 0)
          g.col.push(cl.r, cl.g, cl.b)
          g.lay.push(g.layer)
          g.skin.push(0)
        }
        s > 0 ? g.idx.push(o, o + 2, o + 1, o, o + 3, o + 2) : g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
      }
    }
    g.layer = 0
    const { nx, nz } = P
    for (const [u, d] of [
      [-1, 0],
      [1.25, 0],
      [4.35, 1],
    ]) {
      for (const e of d ? [-0.4, 0.4] : [0]) mesa(F, u + e, y, V(u, vc + 0.02), '#dd6f2a')
      for (const e of d ? [-0.72, 0, 0.72] : [-0.33, 0.33].slice(0, 2))
        for (const s of [-1, 1]) {
          const U = u + (d ? e : e * 1.35),
            W = vc + s * 0.62
          silla(F, U, y, V(U, W), s < 0 ? 0 : Math.PI, 'negra')
          const [x, z] = C.at(U, W)
          seats.push({ place: 'lacova', x, y, z, yaw: Math.atan2(nx, nz) + (s < 0 ? 0 : Math.PI) })
        }
    }
    const [rx, rz] = C.at(uc, a + 0.07)
    map.addSolid({ r: boxRing(rx, rz, (u1 - u0) / 2, 0.06, F.ry + 0.0165), bottom: y - 3, top: y + 1.1 })
    for (const s of [u0 + 0.05, u1 - 0.05]) {
      const [x, z] = C.at(s, vc)
      map.addSolid({ r: boxRing(x, z, 0.05, (b - a) / 2, F.ry), bottom: y - 3, top: y + 1.1 })
    }
  }
  // contenedores: iglú de vidrio, papel, envases y resto
  const bins: { x: number; z: number; nx: number; nz: number }[] = []
  {
    let u = 12.4
    const v = 9.25,
      B = (w: number, c: string, d: string, kind: number) => {
        const y = suelo(u, v) + 0.07,
          U = u,
          V = v + C.skew(u)
        if (kind === 0) {
          F.add(new THREE.SphereGeometry(0.86, 18, 12, 0, 6.29, 0, 1.75).scale(1, 1.05, 0.92), U, y + 0.68, V, c, SMOOTH)
          F.cyl(0.86, 0.8, 0.62, U, y, V, c, SMOOTH, 18)
          F.add(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14).rotateX(Math.PI / 2 - 0.35), U, y + 1.22, V - 0.74, '#14181a')
        } else {
          F.box(w, 1.12, 1.05, U, y + 0.16, V, c, SMOOTH)
          F.box(w + 0.06, 0.1, 1.12, U, y + 1.26, V, d, SMOOTH)
          if (kind === 1) {
            F.box(w, 0.28, 1, U, y + 1.34, V, c, SMOOTH)
            F.box(w * 0.72, 0.13, 0.03, U, y + 1.42, V - 0.52, '#14181a')
          } else
            F.add(
              new THREE.CylinderGeometry(0.54, 0.54, w, 14, 1, false, 0, Math.PI)
                .rotateZ(Math.PI / 2)
                .rotateX(-Math.PI / 2)
                .scale(1, 0.5, 1),
              U,
              y + 1.34,
              V,
              d,
              SMOOTH,
            )
          for (let q = -2; q <= 2; q++) F.box(0.05, 0.95, 0.03, U + (q * w) / 5, y + 0.22, V - 0.54, d)
          for (const s of [-1, 1]) for (const e of [-0.4, 0.4]) F.cyl(0.09, 0.09, 0.12, U + s * (w / 2 - 0.15), y, V + e, '#17181a', 0, 8)
          F.box(0.42, 0.3, 0.02, U, y + 0.65, V - 0.56, '#e9e6df')
        }
        u += w + 0.12
      }
    const s0 = u - 0.9
    u = 13.2
    B(1.7, '#4f9a45', '#3d7a36', 0)
    B(1.25, '#24559a', '#1a4076', 1)
    B(1.3, '#e0b32a', '#c79a1d', 2)
    B(1.3, '#e0b32a', '#c79a1d', 2)
    B(1.15, '#565b52', '#3d423b', 2)
    B(1.15, '#6b4a30', '#4d3421', 2)
    const um = (s0 + u) / 2,
      [x, z] = C.at(um, v)
    map.addSolid({ r: boxRing(x, z, (u - s0) / 2 - 0.3, 0.6, F.ry), bottom: P.y - 6, top: suelo(um, v) + 1.7 })
    const q = C.at(um, 7.9)
    bins.push({ x: q[0], z: q[1], nx: -P.nx, nz: -P.nz })
    const w = C.at(um, 11)
    void w
  }
  // marquesina, señal de direcciones, papelera
  {
    const u = -23.6,
      v = 11.05,
      y = suelo(u, v) + 0.13,
      V = v + C.skew(u),
      st = '#8c9094'
    for (const a of [-2, 0, 2])
      for (const e of [-0.6, 0.6]) {
        if (a === 0 && e < 0) continue
        F.cyl(0.065, 0.065, 2.35, u + a, y, V + e, st, METAL, 10)
        F.cyl(0.1, 0.1, 0.06, u + a, y, V + e, '#3a3e41', METAL, 10)
      }
    F.box(4.5, 0.1, 1.6, u, y + 2.35, V, '#a7aaab', L.concrete + 1)
    F.box(4.3, 0.22, 0.04, u, y + 2.12, V - 0.66, '#e7e5df')
    F.box(1.5, 0.22, 0.05, u + 1.35, y + 2.12, V - 0.665, '#d8432f')
    const r = t.cell('parada', 420, 62, c => {
      c.fillStyle = '#fff'
      c.font = `700 40px ${FONT}`
      c.fillText('Transport públic', 210, 34)
    })
    t.quad(
      r,
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([p, q]) => {
        const [X, Z] = C.at(u + 1.35 - p * 0.65, v - 0.7)
        return [X, y + 2.23 + q * 0.095, Z]
      }),
    )
    for (const a of [-1, 1]) F.box(1.9, 1.75, 0.02, u + a, y + 0.3, V + 0.6, '#25302f', GLASS)
    F.box(2.6, 0.06, 0.36, u - 0.5, y + 0.45, V + 0.3, '#c9ccce', METAL)
    for (const a of [-1.6, 0.6]) F.box(0.05, 0.45, 0.3, u + a, y, V + 0.3, st, METAL)
    F.box(0.2, 1.85, 1.2, u + 2.05, y + 0.2, V, '#26292c', METAL)
    const q = t.cell('festa', 230, 340, c => {
      const h = c.createLinearGradient(0, 0, 0, 340)
      h.addColorStop(0, '#f2b632')
      h.addColorStop(1, '#c9452f')
      c.fillStyle = h
      c.fillRect(0, 0, 230, 340)
      c.fillStyle = '#1d2a52'
      c.font = '400 40px "Bowlby One",sans-serif'
      c.fillText('Festa', 115, 60)
      c.fillText('Major', 115, 108)
      c.fillStyle = '#fff'
      c.font = `600 26px ${FONT}`
      c.fillText('Castellbell i el Vilar', 115, 300)
      for (let i = 0; i < 16; i++) {
        c.strokeStyle = ['#fff', '#1d2a52', '#ffe9a8'][i % 3]
        c.lineWidth = 5
        c.beginPath()
        c.moveTo(115 + Math.cos(i * 0.39) * 26, 200 + Math.sin(i * 0.39) * 26)
        c.lineTo(115 + Math.cos(i * 0.39) * 66, 200 + Math.sin(i * 0.39) * 66)
        c.stroke()
      }
    })
    for (const s of [-1, 1])
      t.quad(
        q,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, e]) => {
          const [X, Z] = C.at(u + 2.05 + s * 0.11, v - s * p * 0.5)
          return [X, y + 1.13 + e * 0.8, Z]
        }),
      )
    const [mx, mz] = C.at(u, v + 0.55)
    map.addSolid({ r: boxRing(mx, mz, 2.1, 0.1, F.ry), bottom: P.y - 6, top: y + 2.4 })
    const [px, pz] = C.at(u + 2.05, v)
    map.addSolid({ r: boxRing(px, pz, 0.12, 0.6, F.ry), bottom: P.y - 6, top: y + 2 })
    F.cyl(0.2, 0.17, 0.5, u + 2.9, y + 0.4, V - 0.3, '#3b4a40', METAL, 12)
    F.cyl(0.21, 0.21, 0.12, u + 2.9, y + 0.88, V - 0.3, '#3f8f4a', 0, 12)
    F.box(0.05, 0.9, 0.05, u + 2.68, y, V - 0.3, '#2b2f2c', METAL)
    F.box(0.05, 0.9, 0.05, u + 3.12, y, V - 0.3, '#2b2f2c', METAL)
    const su = u + 4.2,
      sv = v - 0.45
    F.cyl(0.04, 0.04, 3.2, su, y, sv + C.skew(su), '#d5d8d9', METAL, 8)
    ;['Casino Borràs', 'Casal del Pensionista', 'Ajuntament', '↑ Deixalleria'].forEach((s, i) => {
      const h = 3.05 - i * 0.25
      F.box(1.45, 0.22, 0.03, su + 0.2, y + h - 0.11, sv + C.skew(su) - 0.06, '#eceeec')
      const r = t.cell('dir' + i, 420, 62, c => {
        c.fillStyle = '#23272e'
        c.textAlign = 'left'
        c.font = `600 44px ${FONT}`
        c.fillText(s, 14, 34)
      })
      t.quad(
        r,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => {
          const [X, Z] = C.at(su + 0.2 - p * 0.7, sv - 0.08)
          return [X, y + h + q * 0.1, Z]
        }),
      )
    })
  }
  // señales de paso de peatones
  for (const [u, v] of [
    [25.6, 2.35],
    [21.2, 10.7],
    [-28.4, 2.35],
    [-32.7, 10.7],
  ]) {
    const y = suelo(u, v) + 0.12,
      V = v + C.skew(u)
    F.cyl(0.035, 0.035, 2.8, u, y, V, '#c6cacc', METAL, 7)
    F.box(0.05, 0.6, 0.6, u, y + 2.2, V, '#2462a8')
    for (const s of [-1, 1]) F.add(new THREE.ConeGeometry(0.24, 0.4, 3).rotateX(0), u + s * 0.012, y + 2.48, V, '#f2efe6')
  }
  // quiosco, seto y muro del cruce
  {
    const [x, z] = [-0.4, 29.6],
      y = map.terrain(x, z) + 0.1,
      K = new Fachada(g, t, x, y, z, -P.nx, -P.nz),
      bl = '#1f4f8f'
    K.box(1.25, 0.85, 1.15, 0, 0, 0, '#e2a22c', SMOOTH)
    K.box(1.2, 1.1, 1.1, 0, 0.85, 0, '#1a2326', GLASS)
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(0.1, 2, 0.1, a * 0.58, 0, b * 0.53, bl)
    K.box(1.35, 0.22, 1.25, 0, 1.95, 0, bl)
    K.add(
      new THREE.CylinderGeometry(0.66, 0.66, 1.35, 16, 1, false, 0, Math.PI)
        .rotateZ(Math.PI / 2)
        .rotateX(-Math.PI / 2)
        .scale(1, 0.55, 1),
      0,
      2.17,
      0,
      '#e3dcc4',
      SMOOTH,
    )
    K.box(1.3, 0.18, 0.1, 0, 0.86, 0.6, '#c9202b')
    for (let i = 0; i < 9; i++)
      K.box(0.24, 0.16, 0.01, -0.42 + (i % 3) * 0.42, 1.12 + Math.floor(i / 3) * 0.25, 0.565, ['#f2efe6', '#f4d35e', '#a9d6e5'][i % 3])
    map.addSolid({ r: boxRing(x, z, 0.68, 0.62, K.ry), bottom: y - 3, top: y + 2.4 })
  }
  // plátanos de la acera norte
  for (const u of [13.5, 20, 27.5, 34, 41]) {
    const [x, z] = C.at(u, 2)
    map.orto.trees.push(x, z, 21)
    F.box(0.8, 0.03, 0.8, u, suelo(u, 2) + 0.12, 2 + C.skew(u), '#5a4636')
  }
  for (const [px, pz, k] of [
    [700, 470, 34],
    [740, 512, 34],
    [722, 405, 38],
    [830, 480, 30],
    [815, 415, 30],
    [1010, 740, 34],
    [1090, 655, 38],
    [1085, 700, 30],
    [1190, 760, 34],
    [1075, 915, 30],
    [490, 245, 36],
    [395, 290, 32],
    [650, 160, 38],
    [740, 130, 38],
  ])
    map.orto.trees.push((px - 760) / 12 - 406.62, (pz - 606) / 12 - 319.49, k)
  // ---- rotonda, plaça de Barcelona y edificios que la rodean ----
  zona()
  group.add(buildPlaza(map, () => g, zona, t, paint, cara, seats))
  // ---- avinguda, parroquia, paseo y pisos: con su propia lámina de rótulos ----
  zona()
  const t2 = buildAvinguda(map, () => g, zona, paint)
  // farola delante del 34, como en la calle
  const lamps: [number, number][] = [
    [-3.5, 2.2],
    [-21, 2.2],
    [-39, 2.2],
    [-56, 2.2],
    [16.5, 2.2],
  ]
  for (const [u, v] of lamps) {
    const y = suelo(u, v) + 0.12,
      V = v + C.skew(u)
    F.cyl(0.055, 0.085, 6.4, u, y, V, '#8e979b', METAL, 9)
    F.box(0.06, 0.06, 1.5, u, y + 6.35, V + 0.6, '#8e979b', METAL, -0.12)
    F.box(0.26, 0.12, 0.62, u, y + 6.45, V + 1.5, '#c9cdcb', METAL)
  }

  for (const q of zonas) {
    const m = new THREE.Mesh(q.build(), solid)
    m.name = 'borras'
    m.castShadow = m.receiveShadow = true
    m.matrixAutoUpdate = false
    m.geometry.computeBoundingSphere()
    group.add(m)
  }
  const s = t.build()
  s.receiveShadow = true
  s.renderOrder = 2
  const pm = new THREE.Mesh(
    paint.build(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -7,
      polygonOffsetUnits: -14,
    }),
  )
  pm.renderOrder = 2
  pm.receiveShadow = true
  const s2 = t2.build()
  s2.receiveShadow = true
  s2.renderOrder = 2
  group.add(s, s2, pm)
  return {
    group,
    bins,
    tris: zonas.map(q => q.idx.length / 3),
    noche: () => {
      for (const q of [s, s2]) (q.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.05 + night.value * 0.35
    },
  }
}
