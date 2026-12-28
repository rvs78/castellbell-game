/** Fachadas del Carrer de Joaquim Borràs: La Cova, el forn, el Casino, el Ajuntament y la acera de enfrente. */
import * as THREE from 'three'
import { boxRing, rnd } from '../../world/map'
import { L, GLASS, METAL, SMOOTH } from '../../world/surface'
import { FONT, IRON, arco } from '../fachada'
import { type Obra } from './comun'

export function borrasCasas(o: Obra) {
  const { map, P, cara, zona } = o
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
}
