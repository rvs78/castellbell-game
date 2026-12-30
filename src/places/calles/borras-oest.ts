/** Carrer de Joaquim Borràs, acera norte del 42 al 78 y acera sur de enfrente. Los locales llevan el oficio, no el nombre: la referencia es de 2019. */
import * as THREE from 'three'
import { boxRing, rnd } from '../../world/map'
import { GLASS, L, METAL } from '../../world/surface'
import { FONT, type Fachada, IRON, arco } from '../fachada'
import { TIENDAS } from '../tienda'
import { MUROS, type Obra } from './comun'

type P2 = [number, number]

export function borrasOest(o: Obra) {
  const { map, P, cara, zona } = o,
    N: P2 = [P.nx, P.nz],
    TEJA = '#a9573a',
    BLANCO = '#eceae4',
    /** Muro encalado: más claro que en la foto porque el revoco le suma vetas y sombras, y el cielo lo enfría. */
    CAL = '#fffaee',
    t = o.rotulos()
  const casa = (i: number, muro: string, s = 0.1, dir = N) => {
    const f = cara(i, dir, muro, s)
    f.t = t
    return f
  }
  const placa = (f: Fachada, u: number, n: string, y = 2.9) =>
    f.text(`num${n}`, 56, 0.24, 0.2, u, y, 0.08, (k, W, H) => {
      k.fillStyle = '#f4f2ea'
      k.fillRect(0, 0, W, H)
      k.fillStyle = '#33414f'
      k.font = `600 36px ${FONT}`
      k.fillText(n, W / 2, H / 2 + 2)
    })
  const rotulo = (f: Fachada, k: string, s: string, w: number, h: number, u: number, y: number, v: number, c: string, fondo?: string) =>
    f.text(k, 420, w, h, u, y, v, (g, W, H) => {
      if (fondo) {
        g.fillStyle = fondo
        g.fillRect(0, 0, W, H)
      }
      g.fillStyle = c
      g.font = `600 ${Math.round(H * 0.62)}px ${FONT}`
      g.fillText(s, W / 2, H / 2 + 2, W * 0.92)
    })
  /** Balcón con su puerta. */
  const balcon = (f: Fachada, u: number, y: number, w: number, slab: string, c: string, blind = 0.5, bc = '#dfdacb', trim?: string) => {
    f.balcony(u, y, w, 0.75, slab, { paso: 0.16 })
    f.win(u, y, 1, 2.05, { c, blind, bc, trim })
  }
  const tijera = (f: Fachada, u: number, w: number, h: number, y = 0) => {
    f.box(w, h, 0.05, u, y, 0.03, '#14181a', GLASS)
    const n = Math.round(w / 0.17)
    for (let i = 0; i <= n; i++) f.box(0.03, h, 0.03, u - w / 2 + (i * w) / n, y, 0.1, '#b9bcbc')
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 4; k++)
        f.box(0.018, h / 4, 0.015, u - w / 2 + ((i + 0.5) * w) / n, y + (k * h) / 4, 0.11, '#b9bcbc', 0, 0, i % 2 ? 0.28 : -0.28)
  }
  // ---- 42 y 44: bajos con arcos y viviendas encima ----
  for (const [i, n] of [
    [90, '42'],
    [91, '44'],
  ] as const) {
    map.buildings[i].f = 5
    const f = casa(i, i === 90 ? '#d9c396' : '#d2bd92'),
      st = '#d9cba8',
      b = f.w / 4
    f.panel(0, 1.05, '#c3b08a', L.stone + 1)
    for (const s of [-1, 1]) {
      const u = s * f.w * 0.3
      f.add(arco(2.35, 3.35, 0.08, 1), u, 0.5, 0.02, '#c9b684', L.plaster + 1)
      f.win(u, 1.15, 1.35, 2.15, { arch: 1, trim: st, c: s < 0 ? '#e9e7e0' : '#54402f' })
      f.box(2.1, 0.14, 0.34, u, 1.02, 0.14, st, L.concrete + 1)
    }
    f.door(0, 1.15, 2.75, i === 90 ? '#9a6b3a' : '#3a2f28', { trim: st, step: '#b5a88c' })
    placa(f, f.w / 2 - 0.35, n, 3.3)
    f.cornice(4.05, '#c9b684', 0.4)
    for (let p = 0; p < 4; p++)
      for (let j = 0; j < 4; j++) {
        const u = -f.w / 2 + (j + 0.5) * b,
          y = 4.55 + p * 2.65
        f.win(u, y, 0.95, 1.5, { c: BLANCO, blind: rnd(i * 5 + p * 7 + j) * 0.8, bc: j % 2 ? '#dfdacb' : '#f1efe9' })
        f.box(1.25, 0.09, 0.3, u, y - 0.1, 0.13, '#c9b684', L.concrete + 1)
        if ((p + j) % 2 === 0) {
          for (const a of [0.02, 0.32]) f.box(1.15, 0.025, 0.02, u, y + a, 0.27, '#5b3a2a')
          for (let k = -0.55; k < 0.6; k += 0.16) f.box(0.02, 0.32, 0.02, u + k, y, 0.27, '#5b3a2a')
        }
      }
    f.eave(f.h - 0.1, TEJA)
    f.pipe(f.w / 2 - 0.1, f.h, '#cfcabd')
  }
  zona()
  // ---- 46 ----
  {
    const f = casa(93, '#cbb48a')
    f.plinth(0.55, '#b7a382', L.plaster + 1)
    f.win(1.1, 1, 1.1, 1.5, { c: BLANCO, blind: 1, bc: '#f4f2ea' })
    f.door(-1.2, 0.9, 2.35, BLANCO, { trim: '#c3b08a', step: '#8a8987' })
    balcon(f, 0, 3.5, 2.2, '#b9a582', '#5b4030')
    placa(f, -0.3, '46')
    f.eave(f.h - 0.1, TEJA)
  }
  // ---- 48 ----
  {
    const f = casa(95, '#f7efdf')
    f.plinth(0.7, '#c9c4b8', L.concrete + 1)
    f.win(1, 1, 0.95, 1.5, { c: '#4a3a2c', bars: true })
    f.box(1.35, 2.5, 0.05, -1, 0, 0.03, '#14181a', GLASS)
    for (const s of [-1, 1]) f.box(0.5, 2.45, 0.06, -1 + s * 0.42, 0, 0.12, '#7d8385', L.persiana + 1)
    balcon(f, 0, 3.45, 2.1, '#d3cdbd', '#7a5a3f')
    f.eave(f.h - 0.1, TEJA)
    f.pipe(f.w / 2 - 0.1, f.h)
  }
  // ---- 50: rostisseria ----
  {
    const f = casa(96, '#e6dab0')
    f.panel(0, 3.1, '#e0cf94')
    f.plinth(0.35, '#b7a382', L.concrete + 1)
    f.box(0.95, 2.5, 0.05, f.w / 2 - 0.75, 0, 0.03, '#2b2520')
    f.door(-0.5, 0.95, 2.35, BLANCO)
    for (const k of [-0.27, -0.09, 0.09, 0.27]) f.box(0.05, 1.3, 0.03, -0.5 + k, 0.85, 0.12, '#5a6165', GLASS)
    f.box(0.62, 0.4, 0.05, -1.5, 1.6, 0.05, '#23272a')
    f.box(0.62, 0.4, 0.05, -1.5, 1.05, 0.05, '#23272a')
    f.box(2.6, 0.55, 0.1, -0.7, 2.62, 0.08, '#1f1c18')
    rotulo(f, 'ast', 'ROSTISSERIA', 2.4, 0.42, -0.7, 2.9, 0.135, '#d9b03a')
    balcon(f, -0.4, 3.55, 1.9, '#c99a52', '#5b3a28')
    placa(f, f.w / 2 - 0.2, '50', 2.7)
    f.eave(f.h - 0.1, TEJA)
    // pizarra de la acera
    for (const s of [-1, 1]) f.box(0.62, 1.15, 0.04, -1.55, 0, 0.72 + s * 0.14, s > 0 ? '#26302b' : '#b98a4c', 0, s * -0.12)
    map.addSolid({ r: boxRing(...f.at(-1.55, 0.72), 0.32, 0.2, f.ry), bottom: f.y - 1, top: f.y + 1.1 })
  }
  // ---- 52 ----
  {
    const f = casa(97, '#e0d2ab')
    f.shutter(-0.4, Math.min(2.9, f.w - 1.4), 2.45, '#9ba0a2')
    f.plinth(0.4, '#b7a98a', L.concrete + 1, f.w / 2 - 0.3, 0.6)
    balcon(f, 0, 3.5, 2, '#c9b184', '#5b4030', 0.7, '#7a5a3f')
    f.eave(f.h - 0.1, TEJA)
  }
  zona()
  // ---- 54: bar ----
  {
    const f = casa(121, '#e6d2a0'),
      w = f.w
    f.plinth(0.75, '#c9a55e', L.stone + 1)
    tijera(f, w * 0.24, w * 0.4, 1.75, 0.95)
    f.box(w * 0.46, 0.09, 0.3, w * 0.24, 0.87, 0.12, '#cfc3a4', L.granite + 1)
    f.box(w * 0.3, 2.45, 0.05, -w * 0.26, 0, 0.05, '#171b1d', GLASS)
    f.box(0.05, 2.45, 0.05, -w * 0.26, 0, 0.09, '#4b3a2c')
    f.awning(w * 0.94, 3.05, 1, '#f2efe6', 0, '#2f7a56')
    f.balcony(-w * 0.1, 3.6, w * 0.62, 0.75, '#c99a52', { paso: 0.16 })
    f.win(-w * 0.1, 3.6, 1, 2.05, { c: '#5b4030' })
    placa(f, 0.05, '54', 2.3)
    f.eave(f.h - 0.1, TEJA)
    // bota de vino en la puerta
    const u = -w * 0.02,
      v = 0.5
    f.cyl(0.3, 0.25, 0.42, u, 0, v, '#b9a27c', L.wood + 1, 14)
    f.cyl(0.25, 0.3, 0.42, u, 0.42, v, '#b9a27c', L.wood + 1, 14)
    for (const y of [0.08, 0.32, 0.5, 0.74]) f.cyl(0.29, 0.29, 0.045, u, y, v, '#4a4f55', METAL, 14)
    map.addSolid({ r: boxRing(...f.at(u, v), 0.3, 0.3), bottom: f.y - 1, top: f.y + 0.9 })
  }
  // ---- 56 ----
  {
    map.buildings[123].f = 2
    const f = casa(123, CAL)
    f.plinth(0.95, '#6f7a80', L.rubble + 1)
    f.win(-f.w * 0.2, 1.1, 0.95, 1.4, { c: '#4a4f55', bars: true })
    f.door(f.w * 0.27, 0.85, 2.3, '#5a4a3a', { step: '#8a8987' })
    balcon(f, 0, 3.4, Math.min(2.6, f.w - 0.3), '#cf8f72', '#4a4f55', 0.3)
    f.box(0.75, 0.55, 0.3, f.w * 0.3, 3.5, 0.95, '#e4e3dd', METAL)
    placa(f, 0.25, '56', 2.65)
    f.eave(f.h - 0.1, TEJA)
  }
  // ---- 58 ----
  {
    const f = casa(99, '#e8d2a0'),
      w = f.w
    f.plinth(0.9, '#cdab72', L.plaster + 1)
    f.box(w - 1.2, 2.5, 0.05, -0.25, 0, 0.03, '#6d7f72', GLASS)
    f.box(w - 1.2, 1.2, 0.05, -0.25, 1.3, 0.08, '#a8783c', L.persiana + 1)
    f.box(0.32, 0.24, 0.12, w / 2 - 0.35, 1.5, 0.08, '#54301f')
    f.awning(w * 0.95, 3, 0.7, '#e8c08a')
    f.win(0, 3.85, 1.5, 1.45, { c: '#b98a4c', trim: '#f0d9a0', blind: 0.6, bc: '#e6d3a4' })
    f.box(0.75, 0.55, 0.3, -w * 0.28, 3.25, 0.18, '#e4e3dd', METAL)
    f.eave(f.h - 0.1, '#e6d9b8')
    f.pipe(-w / 2 + 0.1, f.h, '#e6d3a4')
  }
  // ---- 60 ----
  {
    const f = casa(101, CAL)
    f.plinth(0.95, '#b9b6ad', L.concrete + 1)
    f.shutter(0.1, 2.2, 2.4, '#e9e7e1', 0.12)
    f.door(0.1, 1.9, 2.1, '#e9e7e1', { glass: true })
    rotulo(f, 'angles', "ACADÈMIA D'ANGLÈS", 2.3, 0.26, 0.1, 2.86, 0.22, '#f4f2ea', '#2f4f7a')
    balcon(f, 0, 3.5, 2, '#d8d4c8', '#6f9184', 0.8, '#8fb0a2')
    f.eave(f.h - 0.1, TEJA)
  }
  zona()
  // ---- 62: puerta verde y local con pilastras de piedra ----
  {
    const f = casa(104, CAL),
      e = f.w / 2
    f.plinth(0.6, '#cfcdc6', L.concrete + 1)
    f.win(e - 0.95, 1, 0.75, 1.3, { c: BLANCO, bars: true })
    f.door(e - 2.3, 1, 2.4, '#3f9a86', { trim: '#dcdad2', step: '#8a8987' })
    f.box(1.1, 0.42, 0.1, e - 2.3, 2.62, 0.08, '#dfe3df')
    for (const u of [-e + 0.35, -e + 3.9]) f.box(0.6, 3.1, 0.2, u, 0, 0.08, '#efede6', L.granite + 1)
    f.box(2.7, 2.35, 0.05, -e + 2.1, 0.15, 0.04, '#171b1d', GLASS)
    f.box(0.06, 2.35, 0.06, -e + 2.6, 0.15, 0.08, '#e4e2da', METAL)
    const a = f.awning(3.6, 3.2, 1, '#d98a72', -e + 2.15)
    rotulo(f, 'fet', 'ROSTISSERIA', 2.8, 0.24, -e + 2.15, a.y, a.v, '#5b1f1a')
    for (const u of [-2.6, 1.9]) balcon(f, u, 3.55, 2, '#d3d0c5', '#8fae9c', 0.85, '#9dbdac')
    f.win(-0.35, 4, 0.7, 1.1, { arch: 1, c: BLANCO })
    f.eave(f.h - 0.1, TEJA)
    f.pipe(-e + 0.05, f.h)
  }
  // ---- 64 ----
  {
    const f = casa(106, CAL)
    f.plinth(0.55, '#cfcdc6', L.concrete + 1)
    // botiga de roba, situada por el autor; escaparate aproximado
    f.box(f.w * 0.5, 2.3, 0.05, f.w * 0.14, 0.35, 0.03, '#14181a', GLASS)
    f.box(f.w * 0.5 + 0.12, 0.1, 0.12, f.w * 0.14, 0.28, 0.05, '#e4e2da', METAL)
    f.box(0.05, 2.3, 0.08, f.w * 0.14, 0.35, 0.05, '#e4e2da', METAL)
    for (const [k, c] of [
      [-0.55, '#b8283a'],
      [0.5, '#2f4d7d'],
    ] as const) {
      f.box(0.36, 0.62, 0.03, f.w * 0.14 + k, 1.15, 0.07, c)
      f.box(0.3, 0.6, 0.03, f.w * 0.14 + k, 0.55, 0.07, '#23272e')
    }
    rotulo(f, 'roba', 'ROBA', f.w * 0.5, 0.3, f.w * 0.14, 2.86, 0.1, '#ffffff', '#7a3f5c')
    {
      const [x, z] = f.at(f.w * 0.14, 1.2)
      const [a, b] = f.at(f.w * 0.14, 0.2)
      TIENDAS[1] = { x, z, nx: x - a, nz: z - b, y: f.y }
    }
    f.door(-f.w * 0.34, 0.8, 2.3, '#a9bccb', { step: '#8a8987' })
    placa(f, -f.w * 0.34, '64', 2.62)
    balcon(f, 0.1, 3.5, 2.2, '#bdb9ad', '#9dbdac', 0.9, '#a9c9b6')
    f.eave(f.h - 0.1, TEJA)
  }
  // ---- 66: casa ocre de tres plantas ----
  {
    const f = casa(108, '#dfc690'),
      e = f.w / 2
    f.plinth(0.75, '#8a4a3a', L.plaster + 1)
    for (const [u, k] of [
      [e - 1.7, 1],
      [-e + 3, 0],
    ]) {
      f.door(u, 1.05, 2.45, k ? '#7a4a2a' : '#5a3a24', { trim: '#d3a548', step: '#8a8987' })
      f.win(u - 1.75, 1.05, 0.85, 1.4, { c: '#4b3524', bars: true })
    }
    for (const y of [3.5, 6.45])
      for (const u of [-e * 0.5, e * 0.5]) {
        balcon(f, u, y, 2, '#d9a850', '#5b4030', 0.4, '#8a6a44', '#ecd08a')
        f.cyl(0.02, 0.02, 1.3, u + 1.1, y + 1, 0.45, IRON, 0, 5)
      }
    f.eave(f.h - 0.1, TEJA)
    f.pipe(e - 0.12, f.h, '#d9a850')
  }
  zona()
  // ---- 68: perruqueria en casa de piedra; el número lo confirma el autor ----
  {
    const f = casa(109, '#b39c72', 0.97),
      w = f.w
    f.panel(0, f.h, '#bda67a', L.rubble + 1)
    f.box(w * 0.62, 0.5, 0.14, -w * 0.16, 2.5, 0.08, '#c3c6c0', METAL)
    rotulo(f, 'perru', 'perruqueria', w * 0.5, 0.36, -w * 0.16, 2.75, 0.16, '#5a5f5c')
    f.box(w * 0.6, 2.45, 0.05, -w * 0.16, 0, 0.05, '#171b1d', GLASS)
    for (const k of [-0.42, 0.42]) f.box(0.34, 2.45, 0.12, -w * 0.16 + k * w * 0.62, 0, 0.07, '#cfc7b0', L.granite + 1)
    f.door(w * 0.34, 0.95, 2.45, '#2f2620', { trim: '#a08a62' })
    balcon(f, 0, 3.5, 2.1, '#a8957a', '#5b4030')
    f.win(0, 6.75, 0.95, 1.2, { c: '#5b4030', trim: '#a08a62' })
    f.eave(f.h - 0.1, TEJA)
  }
  // ---- 70: puerta de color turquesa ----
  {
    const f = casa(112, '#e8d6b4'),
      w = f.w
    f.panel(0, 3.1, '#b9a47c', L.rubble + 1)
    f.add(arco(1.3, 2.75, 0.07, 0.5), w * 0.2, 0, 0.02, '#8fc9b4', L.plaster + 1)
    f.add(arco(1.02, 2.6, 0.05, 0.5), w * 0.2, 0, 0.06, '#3f9a80', L.wood + 1)
    f.door(-w * 0.3, 0.85, 2.3, '#2f2a24', { trim: '#8d7a5e' })
    for (const y of [3.5, 6.45]) balcon(f, 0.1, y, 2.1, '#e0a987', '#5b4030', 0.3)
    f.eave(f.h - 0.1, TEJA)
    f.pipe(-w / 2 + 0.1, f.h)
  }
  // ---- 72 ----
  {
    const f = casa(114, '#edd9b6')
    f.panel(0, 3.1, '#e9ac72')
    f.plinth(0.6, '#a4553f', L.plaster + 1)
    f.shutter(1.2, 1.9, 2.35, '#e0934f')
    f.door(-1.3, 1, 2.35, '#d9904c', { trim: '#f0c79a' })
    for (const u of [-1.4, 1.4]) f.win(u, 3.85, 1, 1.45, { c: '#5b4030', trim: '#f0e2c6', blind: 0.5 })
    f.eave(f.h - 0.1, TEJA)
  }
  // ---- 74 y 76: piedra vista, con tienda y toldo amarillo ----
  {
    const f = casa(812, '#c3ab7e', 0.97),
      e = f.w / 2,
      lad = '#b98a5c'
    f.panel(0, f.h, '#cdb588', L.rubble + 1)
    f.plinth(1, '#cbcac2', L.concrete + 1)
    f.panel(0, 3.1, '#eceae2', L.plaster + 1, -e / 2 - 0.1, e - 0.2, 0.09)
    for (const u of [e - 0.2, e - 1.75]) f.box(0.4, 2.9, 0.14, u, 0.2, 0.05, lad, L.brick + 1)
    f.door(e - 0.98, 0.9, 2.45, '#f1efe9', { glass: true })
    f.box(1.55, 1.75, 0.06, e - 2.85, 0.98, 0.06, '#f1efe9')
    f.box(1.35, 1.55, 0.05, e - 2.85, 1.08, 0.08, '#1d2422', GLASS)
    f.box(1.7, 0.16, 0.2, e - 2.85, 0.8, 0.1, lad, L.brick + 1)
    f.door(e - 4.3, 0.85, 2.35, '#e9e7e1', { glass: true })
    f.awning(2.9, 3.05, 0.8, '#ecd06a', e - 3.5)
    f.win(-e + 1.1, 1, 0.95, 1.6, { c: '#4a4f55', bars: true })
    f.door(-e + 2.7, 0.9, 2.3, '#e9e7e1', { glass: true, trim: '#dcdad2' })
    f.box(0.75, 0.55, 0.3, -e + 3.9, 2.4, 0.25, '#e4e3dd', METAL)
    for (const y of [3.55, 6.45])
      for (const u of [-e * 0.52, e * 0.36]) {
        balcon(f, u, y, 1.9, '#d3cdbd', '#54402f', 0.5, '#8a6a44')
        if (y < 5)
          for (let k = 0; k < 4; k++)
            f.add(new THREE.IcosahedronGeometry(0.15, 0), u - 0.6 + k * 0.4, y + 0.25, 0.6, k % 2 ? '#5d7f46' : '#7a9a55')
      }
    f.win(e - 1, 4, 0.8, 1.25, { c: '#e9e7e1', trim: lad })
    f.eave(f.h - 0.1, TEJA)
  }
  // ---- 78 ----
  {
    const f = casa(815, CAL),
      e = f.w / 2
    f.plinth(1, '#cdd2d4', L.concrete + 1)
    f.door(e - 1.6, 0.9, 2.5, '#5a3427')
    placa(f, e - 1.6, '78', 2.85)
    f.box(1.55, 2.35, 0.05, -0.2, 0, 0.05, '#aebbc4', METAL)
    for (const s of [-1, 1]) f.box(0.5, 1.1, 0.03, -0.2 + s * 0.36, 1, 0.09, '#2b3338', GLASS)
    f.add(new THREE.CylinderGeometry(0.2, 0.2, 1.9, 12).rotateZ(Math.PI / 2), -0.2, 2.72, 0.16, '#e4e2dc', METAL)
    f.win(-e + 1.3, 1.05, 0.95, 1.45, { c: '#e4e2dc', bars: true })
    balcon(f, -0.3, 3.55, 2.1, '#cfccc2', '#8a8f92', 0.6)
    f.win(e - 1.6, 4, 0.9, 1.4, { c: '#e4e2dc', blind: 0.7 })
    f.win(-e + 1.3, 4, 0.9, 1.4, { c: '#e4e2dc', blind: 0.4 })
    balcon(f, e - 1.8, 6.45, 1.9, '#cfccc2', '#8a8f92', 0.8)
    for (const u of [-0.3, -e + 1.3]) f.win(u, 6.8, 0.9, 1.25, { c: '#e4e2dc', blind: 0.5 })
    f.eave(f.h - 0.1, TEJA)
  }
  zona()
  // ---- 80: oficina de Correus. Rótulo de texto sobre amarillo, sin emblema ----
  {
    const f = casa(817, CAL),
      e = f.w / 2
    f.plinth(1, '#cdd2d4', L.concrete + 1)
    f.box(1.7, 2.6, 0.06, e - 2.1, 0, 0.04, '#e9e7e0', METAL)
    for (const [y, h] of [
      [0.35, 0.85],
      [1.3, 0.8],
      [2.2, 0.35],
    ])
      f.box(0.95, h, 0.05, e - 2.1, y, 0.09, '#12181b', GLASS)
    f.box(1.9, 0.04, 0.9, e - 2.1, 0, 0.3, '#c07a4e', L.losa + 1)
    rotulo(f, 'correus', 'CORREUS', 1.5, 0.42, e - 2.1, 3, 0.12, '#1f3f7a', '#f2c230')
    f.box(0.05, 0.75, 0.6, e - 0.75, 2.05, 0.35, '#f2c230', METAL)
    f.door(e - 4.3, 0.9, 2.3, '#8a8d8e', { step: '#a8643c' })
    f.shutter(-e + 2.2, 1.9, 2.7, '#6d7276')
    for (const u of [e - 2.3, -e + 2.4]) balcon(f, u, 3.55, 1.9, '#cfccc2', '#8a8f92', 0.6)
    f.win(0, 4, 0.9, 1.3, { c: '#e4e2dc', blind: 0.5 })
    for (const u of [e - 2.3, 0, -e + 2.4]) f.win(u, 6.8, 0.9, 1.25, { c: '#e4e2dc', blind: 0.4 })
    f.eave(f.h - 0.1, TEJA)
    f.pipe(e - 0.1, f.h, '#8f9396')
  }
  // ---- 82: portal acristalado blanco bajo arco rebajado ----
  {
    const f = casa(821, '#cdb891', 0.4),
      e = f.w / 2
    f.plinth(0.5, '#a39a86', L.stone + 1)
    f.panel(0, 3.3, '#e9e6dc', L.plaster + 1, e - 1.9, 3.4)
    f.win(e - 1.9, 0.15, 2.2, 2.85, { arch: 0.3, c: '#f1efe9' })
    f.box(2.2, 0.08, 0.1, e - 1.9, 1.35, 0.1, '#f1efe9', METAL)
    f.door(-0.4, 0.95, 2.35, '#3a4146', { trim: '#a08a62' })
    f.win(-e + 1.6, 1.05, 0.95, 1.4, { c: '#4a4f55', bars: true })
    for (const u of [e - 1.9, -e + 2]) balcon(f, u, 3.5, 1.9, '#bdb09a', '#5b4030', 0.5)
    f.eave(f.h - 0.1, TEJA)
    f.pipe(-e + 0.1, f.h, '#8f9396')
  }
  // ---- casa de revoco viejo, esquina con el callejón ----
  {
    const f = casa(809, '#b7a17a', 0.6),
      e = f.w / 2
    f.plinth(0.8, '#9c8b6c', L.stone + 1)
    f.box(0.9, 2.5, 0.05, e - 1.4, 0.1, 0.04, '#2f4a56', GLASS)
    f.box(2.3, 2.7, 0.06, -e + 3, 0, 0.05, '#76858c', METAL)
    f.box(0.04, 2.7, 0.08, -e + 3, 0, 0.06, '#4f5b61', METAL)
    f.win(0.6, 1.1, 0.95, 1.3, { c: '#5b4030', bars: true })
    for (const u of [-e * 0.55, 0.1, e * 0.6]) f.win(u, 3.9, 0.95, 1.35, { c: '#5b4030', blind: 0.5, sill: '#cbbf9f' })
    f.eave(f.h - 0.1, TEJA)
  }
  zona()
  // ---- acera sur: sigue la hilera de tres plantas, con dos franjas de ladrillo ----
  const S: P2 = [-P.nx, -P.nz]
  for (const [i, muro, n] of [
    [29, '#c9c1ae', 2],
    [28, '#e2d3a8', 4],
    [27, '#dccfae', 4],
    [26, '#c7c0ae', 4],
    [25, '#cdc4ac', 4],
  ] as const) {
    if (i === 28 || i === 25) zona()
    const f = casa(i, muro, 0.1, S),
      b = f.w / n,
      band = '#a8634c'
    f.plinth(0.6, '#a39a86', L.plaster + 1)
    for (const y of [3.05, 6.1]) f.box(f.w, 0.24, 0.05, 0, y, 0.02, band, L.plaster + 1)
    for (let j = 0; j < n; j++) {
      const u = -f.w / 2 + (j + 0.5) * b
      const local = i === 29 || (i === 28 && j === 0) || (i === 27 && j > 1)
      if (local) {
        // el escaparate se añade después del bucle
      } else if (j === 1) f.door(u, 1, 2.3, '#5a4030', { trim: '#cbbf9f' })
      else f.win(u, 1.15, 0.95, 1.2, { c: '#4b4037', bars: true })
      for (const y of [4.05, 7]) {
        f.win(u, y, 0.95, 1.45, { c: BLANCO, trim: '#d8cdb2', blind: rnd(i * 3 + j + y) * 0.8, bc: j % 2 ? '#e9e5d8' : '#cfc6b0' })
        for (const a of [0.03, 0.36]) f.box(0.95, 0.025, 0.02, u, y + a, 0.16, IRON)
        for (let k = -0.42; k < 0.45; k += 0.14) f.box(0.018, 0.34, 0.018, u + k, y + 0.03, 0.16, IRON)
      }
    }
    // Riera ocupa el 45-47 y Peixos 92 el 49. Escaparates aproximados: las fotos de 2019 no los enseñan
    if (i === 29) {
      f.door(-2.3, 0.85, 2.3, '#5a4030', { trim: '#cbbf9f' })
      f.door(0.55, 1, 2.25, '#6b4a34', { glass: true })
      f.win(-0.85, 0.85, 1.15, 1.4, { c: '#6b4a34' })
      f.win(2, 0.85, 1.25, 1.4, { c: '#6b4a34' })
      rotulo(f, 'riera', 'RIERA', 3.4, 0.42, 0.55, 2.7, 0.1, '#fbeee6', '#8c2f28')
      rotulo(f, 'riera2', 'Queviures · Tabac', 1.1, 0.16, 2, 2.36, 0.12, '#4a3224', '#f2ead8')
    }
    if (i === 28) {
      const u = -f.w / 2 + 0.5 * b
      f.win(u, 0.85, 2.1, 1.4, { c: '#6b4a34' })
      f.awning(2.5, 2.75, 0.9, '#8c2f28', u, '#f2efe6')
    }
    if (i === 27) {
      f.panel(0, 2.85, '#e9eff0', L.losa + 1, b, 2 * b - 0.3)
      f.door(1.58, 1, 2.25, '#e9ecec', { glass: true })
      f.win(4.1, 0.85, 2.7, 1.4, { c: '#e9ecec' })
      rotulo(f, 'peixos', 'Peixos 92', 4.2, 0.46, b, 2.62, 0.12, '#ffffff', '#1f6f8f')
    }
    f.cornice(f.h - 0.1, '#b9a583', 0.4)
    f.pipe(f.w / 2 - 0.15, f.h, '#dcd9d0')
  }
  // ---- bloque de cinco plantas: pilastras de ladrillo y testeros ocres ----
  {
    const f = casa(24, '#d6c391', 0.1, S),
      LAD = '#a65f47',
      n = 6,
      b = f.w / n
    MUROS[24] = { c: '#d6c391', s: 0.1, n: [f.nx, f.nz], todo: true }
    f.panel(0, 3, '#b9ad92', L.concrete + 1)
    for (let j = 0; j <= n; j++) {
      const u = Math.max(-f.w / 2 + 0.5, Math.min(f.w / 2 - 0.5, -f.w / 2 + j * b))
      f.box(1, f.h - 3, 0.32, u, 3, 0.12, LAD, L.brick + 1)
    }
    for (let j = 0; j < n; j++) {
      const u = -f.w / 2 + (j + 0.5) * b
      if (j === 2 || j === 4) f.door(u, 1.4, 2.4, '#6b6f70', { glass: true, trim: '#cfcabd' })
      else f.win(u, 1.2, 1.4, 1.1, { c: '#4a4f55', bars: true })
      for (let y = 3.9; y < f.h - 1.7; y += 2.85) {
        f.win(u, y, 1.5, 1.45, { c: BLANCO, blind: 0.2 + rnd(j * 5 + y) * 0.7, bc: '#eceae4' })
        f.box(2.2, 0.16, 0.2, u, y + 1.55, 0.1, BLANCO, L.concrete + 1)
        f.box(2.2, 0.75, 0.06, u, y - 0.85, 0.03, '#cdb98a', L.plaster + 1)
      }
    }
    f.eave(f.h - 0.1, TEJA)
  }
}
