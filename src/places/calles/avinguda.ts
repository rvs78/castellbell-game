/** Avinguda de Catalunya, parroquia, paseo y pisos del Borràs, según las fotografías del autor. */
import * as THREE from 'three'
import { rnd } from '../../world/map'
import { L, GLASS, METAL, SMOOTH } from '../../world/surface'
import { CALZADA, PARROQUIA } from '../ajustes'
import { MUROS, type Obra } from './comun'
import { FONT, Fachada } from '../fachada'
import { TIENDA } from '../tienda'
import { DESPEJES, utiles } from '../suelo'

const BL = '#e9e7e0',
  TEJA = '#a9573a',
  LADRILLO = '#a65d45',
  HORMIGON = '#a9a294',
  MARINO = '#1c2f4a'
type P2 = [number, number]

export function avinguda(o: Obra) {
  const { map, zona, paint } = o,
    zonaActual = () => o.g
  let g = zonaActual()
  const t = o.rotulos(1536),
    otra = () => {
      zona()
      g = zonaActual()
    }
  const { Y, M, punto, tri, franja, pinta, choque, poste, disc, farola, banco, papelera, verde, contenedor, valla, arbusto } = utiles(
    map,
    zonaActual,
    t,
    paint,
  )
  /** Fachada entre dos puntos del plano; `hacia` indica a qué lado queda la calle. */
  const tramo = (a: P2, b: P2, hacia: P2, h: number, y?: number) => {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1])
    let nx = (b[1] - a[1]) / w,
      nz = -(b[0] - a[0]) / w
    if (nx * hacia[0] + nz * hacia[1] < 0) {
      nx = -nx
      nz = -nz
    }
    const x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2
    return new Fachada(g, t, x, y ?? Y(x + nx, z + nz) + 0.1, z, nx, nz, w, h)
  }
  /** Los costados de un edificio, cada uno con su fachada; el muro liso los cubre todos. */
  const costados = (i: number, c: string, s: number, y?: number) => {
    const b = map.buildings[i],
      r = b.r,
      n = r.length / 2,
      top = b.y + b.f * 3 + (b.f > 1 ? 0.2 : -0.2)
    MUROS[i] = { c, s, n: [0, 1], todo: true }
    let cx = 0,
      cz = 0
    for (let k = 0; k < n; k++) {
      cx += r[k * 2] / n
      cz += r[k * 2 + 1] / n
    }
    return Array.from({ length: n }, (_, k): Fachada => {
      const a: P2 = [r[k * 2], r[k * 2 + 1]],
        q = (k + 1) % n,
        d: P2 = [r[q * 2], r[q * 2 + 1]],
        // En los patios en L el centro medio cae al otro lado de la pared corta.
        hacia: P2 = b.g === 334 ? [d[1] - a[1], a[0] - d[0]] : [(a[0] + d[0]) / 2 - cx, (a[1] + d[1]) / 2 - cz],
        f = tramo(a, d, hacia, 6, y)
      f.h = top - f.y
      return f
    })
  }
  const mira = (l: Fachada[], nx: number, nz: number) =>
    l.reduce((a, b) => {
      const v = (f: Fachada) => (f.nx * nx + f.nz * nz > 0.85 ? f.w : -1)
      return v(b) > v(a) ? b : a
    })

  // ================= Bloque del taller y la farmacia: ladrillo, granito y balcones de vidrio azul =================
  otra()
  /** Balcón corrido con antepecho de vidrio oscuro y pasamanos de aluminio. */
  const vidrio = (f: Fachada, u: number, y: number, w: number, d = 1.25, c = MARINO) => {
    f.box(w, 0.22, d, u, y - 0.22, d / 2, '#c9c3b6', L.concrete + 1)
    f.box(w, 0.95, 0.04, u, y, d - 0.04, c, GLASS)
    for (const s of [-1, 1]) f.box(0.04, 0.95, d, u + s * (w / 2 - 0.02), y, d / 2, c, GLASS)
    const n = Math.max(2, Math.round(w / 1.9))
    for (let i = 0; i <= n; i++) f.box(0.03, 0.96, 0.05, u - w / 2 + (i * w) / n, y, d - 0.02, '#33475f', METAL)
    f.cyl(0.03, 0.03, 0.1, u - w / 2 + 0.2, y + 0.95, d, '#c9ccce', METAL)
    f.box(w, 0.05, 0.06, u, y + 1.08, d, '#d3d6d7', METAL)
  }
  const persiana = (f: Fachada, u: number, y: number, w: number, h: number, k = 1) =>
    f.win(u, y, w, h, { c: '#d9d6cc', trim: '#cfc8b9', blind: k, bc: '#dedbd0', sill: '#cfc8b9' })
  const farolillo = (f: Fachada, u: number, y: number) => {
    f.box(0.05, 0.5, 0.12, u, y, 0.08, '#26282a', METAL)
    f.cyl(0.13, 0.08, 0.32, u, y + 0.35, 0.2, '#e8e2cf', SMOOTH, 6)
    f.cyl(0.02, 0.15, 0.12, u, y + 0.67, 0.2, '#26282a', METAL, 6)
  }
  const macetas = (f: Fachada, u: number, y: number, v: number) => {
    f.box(0.8, 0.2, 0.2, u, y, v, '#8a5a3c')
    for (let i = 0; i < 6; i++)
      f.add(new THREE.IcosahedronGeometry(0.11, 0), u - 0.35 + i * 0.14, y + 0.26, v, i % 3 ? '#4f7a3c' : '#c8325a', L.forest + 1)
  }
  {
    const f = tramo([123.7, -25.1], [106.8, -30.6], [-0.31, 0.95], 12.3)
    f.h = map.buildings[353].y + 12.2 - f.y
    MUROS[353] = { c: LADRILLO, s: 0.75, n: [f.nx, f.nz], todo: true }
    const w = f.w,
      granito = '#c2bfb6'
    f.panel(3.5, f.h - 3.5, '#bd9280', L.brick + 1)
    f.panel(-1.5, 5.1, granito, L.granite + 1, 0, w, 0.06)
    f.box(w, 0.3, 0.1, 0, 3.4, 0.05, '#cdc6b8', L.concrete + 1)
    // paso cubierto a la izquierda
    f.text('paso', 200, 2.7, 2.75, -7.35, 1.4, 0.1, (c, W, H) => {
      c.fillStyle = '#2b2622'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#a4583d'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(W * 0.62, H * 0.2)
      c.lineTo(W * 0.62, H * 0.62)
      c.lineTo(0, H * 0.68)
      c.fill()
      c.fillStyle = '#b29a6e'
      c.beginPath()
      c.moveTo(0, H * 0.68)
      c.lineTo(W * 0.62, H * 0.62)
      c.lineTo(W * 0.62, H * 0.8)
      c.lineTo(0, H)
      c.fill()
      c.strokeStyle = '#d6c3ae55'
      for (let i = 1; i < 13; i++) {
        c.beginPath()
        c.moveTo(0, i * H * 0.053)
        c.lineTo(W * 0.62, H * (0.2 + i * 0.033))
        c.stroke()
      }
      c.fillStyle = '#5d5a55'
      c.beginPath()
      c.moveTo(0, H)
      c.lineTo(W * 0.62, H * 0.8)
      c.lineTo(W, H * 0.8)
      c.lineTo(W, H)
      c.fill()
    })
    f.box(0.55, 3, 0.3, -5.85, 0, 0.12, '#c4a878', L.granite + 1)
    // Santos Tyres: portón abierto, interior en perspectiva, rótulo negro
    const T = -3.5
    f.text('interior-taller', 400, 3.7, 2.6, T, 1.32, 0.1, (c, W, H) => {
      const F = [W * 0.56, H * 0.22, W * 0.8, H * 0.66]
      c.fillStyle = '#191615'
      c.fillRect(0, 0, W, H)
      const q = (col: string, ...p: number[]) => {
        c.fillStyle = col
        c.beginPath()
        for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
        c.fill()
      }
      q('#6b5f56', 0, 0, W, 0, F[2], F[1], F[0], F[1])
      q('#cfc6b6', 0, 0, F[0], F[1], F[0], H * 0.42, 0, H * 0.45)
      q('#a3231f', 0, H * 0.45, F[0], H * 0.42, F[0], F[3], 0, H * 0.92)
      q('#9c4b34', 0, H * 0.92, F[0], F[3], F[2], F[3], W, H * 0.95, W, H, 0, H)
      q('#3a302c', W, 0, F[2], F[1], F[2], F[3], W, H * 0.95)
      c.strokeStyle = '#6e3324'
      for (let i = 0; i < 9; i++) {
        c.beginPath()
        c.moveTo((W * i) / 8, H)
        c.lineTo(F[0] + ((F[2] - F[0]) * i) / 8, F[3])
        c.stroke()
      }
      for (const k of [0.72, 0.8, 0.88]) {
        c.beginPath()
        c.moveTo(0, H * (k + 0.04))
        c.lineTo(W, H * (k + 0.04))
        c.stroke()
      }
      c.fillStyle = '#1d1f22'
      c.fillRect(F[0] + 14, H * 0.47, 70, 34)
      c.fillStyle = '#8d959b'
      c.fillRect(F[0] + 24, H * 0.49, 50, 12)
      c.fillStyle = '#26282b'
      for (let i = 0; i < 4; i++) {
        c.beginPath()
        c.ellipse(W * 0.13 + i * 26, H * 0.74 - i * 6, 15 - i * 2, 21 - i * 3, 0, 0, 7)
        c.fill()
      }
    })
    for (const s of [-1, 1]) f.box(0.16, 2.65, 0.22, T + s * 1.92, 0, 0.12, '#6b2f2b', METAL)
    f.box(4, 0.12, 1.1, T, 2.62, 0.6, '#7a3a33', METAL, -0.06)
    f.box(3.6, 0.62, 0.14, T, 2.86, 0.2, '#17181a', SMOOTH)
    f.text('santos', 512, 3.3, 0.52, T, 3.17, 0.285, (c, W, H) => {
      c.fillStyle = '#f1efe8'
      c.font = `700 50px ${FONT}`
      c.fillText('SANTOS TYRES', W / 2, H * 0.4)
      c.font = `600 19px ${FONT}`
      c.fillText('TALLER MECÀNIC', W * 0.76, H * 0.84)
    })
    f.text('serveis', 90, 0.42, 1, -1.22, 1.45, 0.1, (c, W, H) => {
      c.fillStyle = '#1b1c1e'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#c62b26'
      c.beginPath()
      c.moveTo(0, H * 0.78)
      c.lineTo(W, H * 0.6)
      c.lineTo(W, H)
      c.lineTo(0, H)
      c.fill()
      c.fillStyle = '#e9e6df'
      c.font = `700 15px ${FONT}`
      ;['Pneumàtics', 'Frens', 'Oli', 'Bateries', 'Diagnosi'].forEach((s, i) => c.fillText(s, W / 2, 22 + i * 22))
    })
    // tienda de ropa: toldo beis, rótulo de colores, escaparate blanco con maniquí
    const R = 0.95
    {
      const [x, z] = f.at(R, 1.2)
      const [a, b] = f.at(R, 0.2)
      Object.assign(TIENDA, { x, z, nx: x - a, nz: z - b, y: f.y })
    }
    f.box(3.3, 2.5, 0.06, R, 0.05, 0.08, '#1c2022', GLASS)
    f.box(3.3, 0.12, 0.9, R, -0.02, 0.3, '#b8674a', L.losa + 1)
    f.text('escaparate', 330, 3.1, 2.2, R, 1.25, 0.13, (c, W, H) => {
      c.fillStyle = '#20262a'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#c9c2b4'
      c.fillRect(W * 0.7, 0, W * 0.3, H)
      const pr = ['#b8283a', '#2f4d7d', '#d9b34a', '#3d6b4c', '#8a4a78']
      for (let i = 0; i < 5; i++) {
        c.fillStyle = pr[i]
        c.fillRect(W * 0.72 + (i % 2) * 40, 14 + i * 40, 34, 28)
      }
      c.fillStyle = '#e6d9c8'
      c.beginPath()
      c.arc(W * 0.14, 44, 10, 0, 7)
      c.fill()
      c.fillStyle = '#17181b'
      c.beginPath()
      c.moveTo(W * 0.08, 62)
      c.lineTo(W * 0.2, 62)
      c.lineTo(W * 0.24, 176)
      c.lineTo(W * 0.04, 176)
      c.fill()
      c.fillStyle = '#8d959b'
      c.fillRect(W * 0.135, 176, 4, 40)
    })
    for (const u of [-1.6, -0.75, 0.75, 1.6]) f.box(0.09, 2.45, 0.1, R + u, 0.05, 0.14, BL, METAL)
    for (const y of [0.05, 2.4]) f.box(3.3, 0.1, 0.1, R, y, 0.14, BL, METAL)
    f.box(0.03, 0.8, 0.08, R + 0.1, 0.9, 0.18, '#c9ccce', METAL)
    f.box(3.2, 0.55, 0.12, R, 2.55, 0.14, '#c9402f', SMOOTH)
    f.text('casual', 420, 3.1, 0.5, R, 2.82, 0.21, (c, W, H) => {
      const q = c.createLinearGradient(0, 0, W, 0)
      ;['#d8232f', '#ef7a22', '#f3c42c', '#5fae4a', '#a8327c', '#e0403a'].forEach((k, i) => q.addColorStop(i / 5, k))
      c.fillStyle = q
      c.fillRect(0, 0, W, H)
      c.globalAlpha = 0.35
      for (let r = 60; r > 8; r -= 13) {
        c.fillStyle = r % 2 ? '#fff' : '#f3c42c'
        c.beginPath()
        c.arc(W * 0.72, H / 2, r, 0, 7)
        c.fill()
      }
      c.globalAlpha = 1
      c.fillStyle = '#fff'
      c.font = `600 36px ${FONT}`
      c.fillText('Casual', W * 0.42, H * 0.4)
      c.font = `600 15px ${FONT}`
      c.fillText('MODA I COMPLEMENTS', W * 0.42, H * 0.82)
    })
    f.awning(3.7, 3.45, 1.1, '#cf9d6e', R)
    f.box(2.5, 2.55, 0.06, 5.1, 0, 0.08, '#16171a', GLASS)
    f.box(1, 2.4, 0.05, 4.6, 0, 0.12, '#2a211c', L.wood + 1)
    f.box(2.7, 0.12, 0.16, 5.1, 2.55, 0.1, '#8f8b82', L.granite + 1)
    f.text('num4', 40, 0.22, 0.22, 3.6, 1.95, 0.1, (c, W, H) => {
      c.fillStyle = '#6a6558'
      c.font = `700 34px ${FONT}`
      c.fillText('4', W / 2, H / 2)
    })
    f.box(1.4, 2.3, 0.05, 7.7, 0.2, 0.08, '#23292c', GLASS)
    f.box(1.5, 0.1, 0.1, 7.7, 2.5, 0.1, BL, METAL)
    for (const y of [3.8, 6.8, 9.8]) {
      if (y + 2.2 > f.h) break
      vidrio(f, 1.6, y, 14.2)
      vidrio(f, -7.5, y, 2.7, 1)
      for (const [u, k] of [
        [-3.6, 0.95],
        [-0.4, 0.5],
        [2.2, 1],
        [5, 0.55],
        [7.4, 0.9],
      ]) {
        f.box(1.75, 2.3, 0.06, u, y, 0.06, '#d8d2c4', L.plaster + 1)
        persiana(f, u, y + 0.05, 1.5, 2.1, k)
      }
      persiana(f, -7.5, y + 0.8, 1.3, 1.3, rnd(y))
      farolillo(f, -2, y + 0.95)
      macetas(f, 0.7, y + 1.1, 1.2)
    }
    f.box(w + 0.3, 0.3, 0.7, 0, f.h - 0.25, 0.2, '#cdc6b8', L.concrete + 1)
    f.pipe(-w / 2 + 0.1, f.h, '#8d5b48')
  }
  {
    // Farmacia: esquina de ladrillo en voladizo, aplacado ocre y letras verdes
    const f = tramo([80.5, -39.3], [106, -30.9], [-0.31, 0.95], 9.3, map.terrain(93, -33.6) + 0.1)
    f.h = map.buildings[359].y + 9.2 - f.y
    for (const i of [359, 363, 366]) MUROS[i] = { c: LADRILLO, s: 0.75, n: [f.nx, f.nz], todo: true }
    const w = f.w,
      a = -w / 2,
      ocre = '#cdb591'
    f.panel(3.5, f.h - 3.5, '#bd9280', L.brick + 1)
    f.panel(-1.5, 5.1, ocre, L.granite + 1, 0, w, 0.06)
    // cuerpo de esquina con dos ventanas por planta y panel claro entre ellas
    f.box(4.6, f.h - 3.5, 1.2, a + 2.3, 3.5, 0.6, '#bd9280', L.brick + 1)
    f.box(4.6, 0.16, 1.24, a + 2.3, 3.4, 0.6, '#cdc6b8', L.concrete + 1)
    const e = new Fachada(g, t, f.at(a + 2.3, 1.2)[0], f.y, f.at(a + 2.3, 1.2)[1], f.nx, f.nz, 4.6, f.h)
    for (const y of [4.6, 7.4])
      if (y + 1.6 < f.h) {
        for (const s of [-1, 1]) persiana(e, s * 1.25, y, 1.15, 1.45, s > 0 ? 1 : 0.9)
        e.box(1.15, 1.75, 0.08, 0, y - 0.15, 0.03, '#dcd8cd', L.plaster + 1)
      }
    // escaparate, dispensador y entrada
    f.box(3.7, 2.45, 0.06, a + 2.5, 0.2, 0.1, '#20292b', GLASS)
    f.text('cartell', 170, 1.7, 1.3, a + 2.7, 1.05, 0.15, (c, W, H) => {
      const q = c.createLinearGradient(0, 0, 0, H)
      q.addColorStop(0, '#dfeee9')
      q.addColorStop(1, '#8fc3b1')
      c.fillStyle = q
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#1f7a55'
      c.font = `700 27px ${FONT}`
      c.fillText('Cuida la pell', W / 2, H * 0.4)
      c.font = `600 19px ${FONT}`
      c.fillText('Protecció solar', W / 2, H * 0.68)
    })
    for (const u of [0.6, 4.4]) f.cyl(0.16, 0.16, 2.85, a + u, 0, 0.2, '#a8947a', METAL, 14)
    f.box(1, 2.8, 0.2, a + 5.05, 0, 0.1, '#b59d7c', METAL)
    f.box(0.5, 1.1, 0.06, a + 5.05, 0.8, 0.22, '#22282b', SMOOTH)
    f.box(0.4, 0.3, 0.03, a + 5.05, 1.5, 0.26, '#5f98b8', GLASS)
    f.cyl(0.24, 0.24, 2.85, a + 5.85, 0, 0.24, '#b7a58c', METAL, 16)
    const D = a + 8.6
    f.box(5, 2.5, 0.06, D, 0.05, 0.1, '#1a2022', GLASS)
    f.box(5, 0.28, 0.16, D, 2.45, 0.14, '#b4b0a5', L.persiana + 1)
    for (const u of [-1.7, 0, 1.7]) f.box(0.06, 2.3, 0.08, D + u, 0.05, 0.15, '#d3d6d7', METAL)
    f.box(5, 0.16, 0.1, D, 2.1, 0.15, '#d3d6d7', METAL)
    f.text('farma', 130, 0.8, 2.2, D + 2.05, 1.2, 0.17, (c, W, H) => {
      c.fillStyle = '#f3f1ea'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#c71f55'
      c.fillRect(0, H * 0.62, W, H * 0.38)
      c.fillStyle = '#2a2c2f'
      c.font = `700 40px ${FONT}`
      c.save()
      c.translate(W * 0.66, H * 0.34)
      c.rotate(-Math.PI / 2)
      c.fillText('salut', 0, 0)
      c.restore()
      c.fillStyle = '#c71f55'
      c.beginPath()
      c.arc(W * 0.3, 40, 20, 0, 7)
      c.fill()
      c.fillStyle = '#fff'
      c.fillRect(W * 0.3 - 4, 26, 8, 28)
      c.fillRect(W * 0.3 - 14, 36, 28, 8)
    })
    f.box(11.2, 0.75, 0.16, a + 5.6, 2.8, 0.12, '#cfb58c', L.granite + 1)
    f.text('farmacia', 560, 4.4, 0.72, D - 0.2, 3.18, 0.215, (c, W, H) => {
      c.lineWidth = 5
      c.strokeStyle = '#0f4a32'
      c.fillStyle = '#1d8a58'
      c.font = `700 84px ${FONT}`
      c.strokeText('FARMÀCIA', W / 2, H * 0.55)
      c.fillText('FARMÀCIA', W / 2, H * 0.55)
    })
    {
      const c = f.at(a + 0.3, 1.05),
        q = new Fachada(g, t, c[0], f.y, c[1], -f.nz, f.nx, 1)
      for (const v of [-0.07, 0.07]) {
        q.box(0.9, 0.3, 0.1, 0, 2.55, v, '#2fc56c', SMOOTH)
        q.box(0.3, 0.9, 0.1, 0, 2.25, v, '#2fc56c', SMOOTH)
      }
      q.box(0.7, 0.2, 0.16, 0, 1.95, 0, '#1a1413', SMOOTH)
    }
    f.box(0.9, 3, 0.24, D + 3, 0, 0.14, '#c4a880', L.granite + 1)
    f.text('num46', 60, 0.4, 0.26, D + 3, 1.75, 0.27, (c, W, H) => {
      c.fillStyle = '#6b5636'
      c.font = `700 34px ${FONT}`
      c.fillText('4-6', W / 2, H / 2)
    })
    for (const [u, z0] of [
      [a + 14.8, 3.2],
      [a + 19.4, 3.4],
      [a + 24, 3],
    ] as P2[]) {
      f.box(z0 + 0.2, 2.6, 0.06, u, 0, 0.09, '#8f877c')
      f.shutter(u, z0, 2.4, '#c8c5bb')
    }
    for (const y of [3.8, 6.8]) {
      if (y + 2.2 > f.h) break
      vidrio(f, 2.3, y, w - 4.6)
      for (let i = 0; i < 6; i++) {
        const u = a + 6.6 + i * 3.45
        f.box(1.75, 2.3, 0.06, u, y, 0.06, '#d8d2c4', L.plaster + 1)
        persiana(f, u, y + 0.05, 1.5, 2.1, [1, 0.6, 0.9, 0.35, 1, 0.7][i])
      }
      farolillo(f, a + 8.4, y + 0.95)
      farolillo(f, a + 15.2, y + 0.95)
      macetas(f, a + 12, y + 1.1, 1.2)
    }
    f.box(w + 0.3, 0.3, 0.7, 0, f.h - 0.25, 0.2, '#cdc6b8', L.concrete + 1)
    // costado del carrer Londres
    const s = tramo([80.5, -39.3], [83.8, -45.9], [-1, -0.4], f.h)
    s.h = f.h
    s.panel(-1.5, 5, ocre, L.granite + 1)
    for (const y of [4, 7]) for (const u of [-1.9, 1.7]) if (y + 1.6 < f.h) persiana(s, u, y, 1.1, 1.4, rnd(u + y))
    // plaza reservada y zonas pintadas delante
    const [px, pz] = f.at(a - 0.6, 3.4),
      p = M(px, pz, -0.95, -0.31)
    poste(p, 0, 2.6)
    p.box(0.5, 0.7, 0.04, 0, 1.95, 0.04, '#1c55a3', SMOOTH)
    p.text('reservat', 64, 0.4, 0.5, 0, 2.3, 0.07, (c, W, H) => {
      c.fillStyle = '#fff'
      c.font = `700 54px ${FONT}`
      c.fillText('P', W / 2, H / 2 + 2)
    })
    choque(px, pz, 0.06, 0.06, 0, 2.5)
  }

  // ================= Empresa Grau: nave de ladrillo con marquesina y patio de materiales =================
  otra()
  {
    for (const i of [187, 188]) costados(i, LADRILLO, 0.75)
    const f = tramo([64, -44.6], [73.2, -43], [-0.2, 0.98], 6)
    f.nx = -0.31
    f.nz = 0.951
    f.ry = Math.atan2(f.nx, f.nz)
    f.h = map.buildings[188].y + 6.2 - f.y
    const h = f.h
    f.box(9.4, h + 1.2, 0.3, 0, -1.2, 0.05, '#c9a08d', L.brick + 1)
    f.box(0.75, h + 1.9, 1.5, -4.6, -1.2, 0.7, '#c9a08d', L.brick + 1)
    choque(...f.at(-4.6, 0.7), 0.38, 0.75, f.ry, 6)
    // hueco de entrada, balconcillo y rótulo
    f.box(2.6, 4.6, 0.1, -2.4, 0, 0.22, '#b9b2a4', L.concrete + 1)
    f.box(1.7, 3.9, 0.08, -2.6, 0, 0.28, '#25282b', GLASS)
    f.box(0.06, 3.9, 0.1, -2.6, 0, 0.3, '#4a4f55', METAL)
    f.box(1.1, 2.3, 0.08, 0.2, 0, 0.26, '#dedbd2', SMOOTH)
    f.box(0.7, 1.9, 0.04, 0.2, 0.2, 0.31, '#2b3236', GLASS)
    f.balcony(0.3, 3, 1.7, 0.8, '#b9b2a4', { style: 'fina', rail: '#4a4f55', paso: 0.2 })
    f.win(0.3, 3, 1.1, 2, { c: '#4a4f55' })
    f.win(3.2, 3.6, 1.3, 1.3, { c: BL, trim: '#cfc8b9', blind: 0.6, bc: BL })
    f.box(1.9, 2, 0.06, 3.2, 0.3, 0.24, '#23292c', GLASS)
    f.box(1.6, 0.95, 0.06, 1.95, 3.35, 0.24, '#e9e3d2', SMOOTH)
    f.text('grau', 220, 1.5, 0.88, 1.95, 3.82, 0.285, (c, W, H) => {
      c.fillStyle = '#efe9d8'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#24406f'
      c.beginPath()
      c.ellipse(W / 2, H * 0.38, W * 0.36, H * 0.27, 0, 0, 7)
      c.fill()
      c.fillStyle = '#fff'
      c.font = `700 40px ${FONT}`
      c.fillText('GRAU', W / 2, H * 0.4)
      c.fillStyle = '#24406f'
      c.font = `600 17px ${FONT}`
      c.fillText('Materials de construcció', W / 2, H * 0.84)
    })
    f.box(10.4, 0.32, 4, 0.3, h - 0.55, 2, '#b5ada0', L.concrete + 1)
    f.box(10.4, 0.1, 4.1, 0.3, h - 0.23, 2, '#8f887b', L.concrete + 1)
    for (const u of [0.4, 4.6]) {
      f.cyl(0.27, 0.27, h - 0.5, u, 0, 3.3, '#b5ada0', L.concrete + 1, 16)
      choque(...f.at(u, 3.3), 0.28, 0.28, 0, 4)
    }
    f.box(1, 0.9, 1, 4.4, h, -1.4, '#8d4a36', L.brick + 1)
    f.box(1.2, 0.14, 1.2, 4.4, h + 0.9, -1.4, '#2a2c2e')
    f.eave(h - 0.02, '#8f887b')
    // vallado: murete, postes verdes, malla y brezo
    const A: P2 = [63.4, -45.6],
      B: P2 = [47.2, -51],
      l = Math.hypot(B[0] - A[0], B[1] - A[1]),
      ux = (B[0] - A[0]) / l,
      uz = (B[1] - A[1]) / l,
      n = 6
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) * l) / n,
        q = M(A[0] + ux * d, A[1] + uz * d, -0.317, 0.948),
        k = l / n
      q.box(k + 0.02, 1.9, 0.24, 0, -1, 0, '#cfb18a', L.plaster + 1)
      q.box(k + 0.04, 0.07, 0.32, 0, 0.9, 0, '#bdb8ad', L.concrete + 1)
      q.box(k - 0.1, 1.15, 0.05, 0, 1.02, -0.03, '#9c9484', L.persiana + 1)
      for (const y of [1.05, 1.4, 1.75, 2.1]) q.box(k, 0.025, 0.02, 0, y, 0.03, '#2d6a45', METAL)
      for (let u = -k / 2; u < k / 2; u += 0.3) q.box(0.012, 1.15, 0.012, u, 1.02, 0.03, '#2d6a45', METAL)
      q.box(0.09, 1.35, 0.09, -k / 2, 0.92, 0.02, '#1f5a3a', METAL)
      choque(q.x, q.z, k / 2, 0.15, q.ry, 2.2)
    }
    // patio: losa clara, palés de bloques, sacos y ladrillo
    franja(g, 55, -53, 62.5, -74, 13, 0.07, '#a39c8d', L.concrete + 1)
    franja(g, 41.5, -52.4, 44.5, -61, 8.6, 0.075, '#a8a192', L.concrete + 1)
    franja(g, 40.7, -46.5, 42, -52.6, 7, 0.07, '#a8a192', L.concrete + 1)
    const pale = (x: number, z: number, a: number, c: string, h: number, lay = L.concrete + 1, capas = 4) => {
      const q = M(x, z, Math.sin(a), Math.cos(a))
      for (const u of [-0.45, 0, 0.45]) q.box(0.1, 0.1, 1, u, 0.05, 0, '#9a7a52', L.wood + 1)
      q.box(1.15, 0.04, 1.05, 0, 0.15, 0, '#a98a60', L.wood + 1)
      for (let i = 0; i < capas; i++)
        q.box(1.06 - (i % 2) * 0.05, h / capas - 0.02, 0.98 - (i % 2) * 0.04, 0, 0.19 + (i * h) / capas, 0, c, lay)
      choque(x, z, 0.58, 0.53, a, h + 0.2)
    }
    const C: [string, number, number, number][] = [
      ['#a9a69e', 1.1, L.concrete + 1, 4],
      ['#b0583c', 0.95, L.brick + 1, 3],
      ['#ecebe6', 0.85, L.canvas + 1, 5],
      ['#c9b48a', 1, L.losa + 1, 4],
    ]
    ;[
      [61.6, -49.8],
      [60.2, -50.4],
      [58.7, -50.8],
      [56.2, -51.7],
      [54.8, -52.2],
      [62.8, -55],
      [61.4, -55.6],
      [59.2, -58.5],
      [57.8, -59],
      [64.4, -61],
      [62.8, -61.6],
      [60.4, -65],
      [66, -66],
      [64.4, -66.6],
      [36.5, -52.3],
      [36, -54],
      [37.6, -56.6],
      [36.2, -58],
      [38.4, -59.3],
    ].forEach(([x, z], i) => {
      const [c, h, lay, k] = i > 13 ? C[2] : C[i % 4]
      pale(x, z, -0.32 + rnd(i) * 0.1, c, h * (i % 3 ? 1 : 0.6), lay, k)
    })
    for (const [x, z, c] of [
      [48.6, -54.6, '#c9ab74'],
      [52, -55.6, '#a9a69e'],
    ] as [number, number, string][]) {
      const q = M(x, z, 0, 1)
      q.add(new THREE.ConeGeometry(1.5, 1.2, 14), 0, 0.55, 0, c, L.gravel + 1)
      choque(x, z, 1.1, 1.1, 0, 1)
    }
    for (const f of costados(191, LADRILLO, 0.75))
      if (f.nz > 0.8) {
        f.shutter(0, 4.4, 2.3, '#4a4f52')
        f.eave(f.h - 0.1, '#8f887b')
      }
    {
      const q = M(38.6, -49.6, -0.317, 0.948)
      for (const s of [-1, 1]) {
        q.cyl(0.06, 0.08, 6.5, s * 0.28, 0, 0, '#c9ccce', METAL, 8)
        q.box(0.05, 0.05, 0.9, s * 0.28, 6.4, 0.4, '#c9ccce', METAL)
        q.add(new THREE.SphereGeometry(0.24, 10, 6), s * 0.28, 6.4, 0.9, '#e9e7e0', SMOOTH)
      }
      choque(q.x, q.z, 0.4, 0.1, q.ry, 6)
    }
  }
  // Acera de enfrente: bloque anaranjado de balcones grises y bloque claro
  {
    const a = mira(costados(206, '#c98a5e', 0.1), 0.31, -0.95)
    a.panel(-1, 4, '#8f8a80', L.concrete + 1)
    for (const u of [-3.4, 0, 3.4]) {
      f0(a, u)
      for (const y of [3.4, 6.4])
        if (y + 2 < a.h) {
          a.box(2.6, 0.16, 1.1, u, y - 0.16, 0.55, '#b8b4aa', L.concrete + 1)
          a.box(2.6, 0.95, 0.07, u, y, 1.06, '#9b9d9b', L.concrete + 1)
          a.win(u, y, 1.5, 2.1, { c: '#4a4f55', blind: rnd(u + y) * 0.7, bc: BL })
        }
    }
    a.eave(a.h - 0.1, TEJA)
    a.box(1, 1.6, 1, 1.6, a.h, -2.4, '#8d4a36', L.brick + 1)
    a.box(1.15, 0.4, 1.15, 1.6, a.h + 1.6, -2.4, '#2a2c2e', SMOOTH)
    const b = mira(costados(205, '#dcd9d0', 0.1), 0.31, -0.95),
      baja = mira(costados(200, '#dcd9d0', 0.1), 0.31, -0.95)
    for (const i of [201, 202, 203, 204]) costados(i, '#dcd9d0', 0.1)
    // el cuerpo de tres plantas sobresale del bloque: los huecos van en sus dos frentes
    const este = tramo([36, -35.7], [55.9, -29.1], [0.31, -0.95], b.h - 3),
      oeste = tramo([23.7, -40.8], [36.4, -36.7], [0.31, -0.95], b.h - 3)
    for (const [f, n, bajo] of [
      [este, 6, baja],
      [oeste, 4, null],
    ] as const)
      for (let j = 0; j < n; j++) {
        const u = -f.w / 2 + ((j + 0.5) * f.w) / n
        f0(bajo ?? f, u * (bajo ? 0.96 : 1))
        for (const y of [3.5, 6.4])
          if (j % 2) f.win(u, y + 0.6, 0.8, 1.5, { c: '#4a4f55', trim: '#bdbab0', blind: rnd(j + y) * 0.8, bc: BL })
          else {
            f.box(2.5, 0.16, 0.8, u, y - 0.16, 0.4, '#dcd9d0', L.concrete + 1)
            f.box(2.5, 0.9, 0.05, u, y, 0.77, '#a9b4b8', SMOOTH)
            f.win(u, y, 1.7, 2.1, { c: '#4a4f55', blind: rnd(j * 3 + y) * 0.7, bc: BL })
          }
      }
    for (let j = 0; j < 8; j++) b.win(-b.w / 2 + ((j + 0.5) * b.w) / 8, 10, 1.4, 1.2, { c: '#4a4f55', blind: rnd(j) * 0.8, bc: BL })
    b.box(b.w + 0.2, 0.25, 0.4, 0, b.h - 0.2, 0.1, '#b8b4aa', L.concrete + 1)
    for (const u of [-9, 7]) {
      b.box(1, 1.5, 1, u, b.h, -2.4, '#dcd9d0')
      b.box(1.15, 0.4, 1.15, u, b.h + 1.5, -2.4, '#2a2c2e', SMOOTH)
    }
  }
  function f0(f: Fachada, u: number) {
    f.box(2.4, 2.3, 0.06, u, 0.1, 0.1, '#20262a', GLASS)
    f.box(2.5, 0.1, 0.1, u, 2.4, 0.1, '#4a4f55', METAL)
  }

  // ================= El Racó y su cruce =================
  otra()
  raco()
  // ================= Parròquia de Santa Maria =================
  otra()
  parroquia()
  otra()
  vecindad()
  // ================= Paseo =================
  paseo()
  // ================= Pisos =================
  otra()
  pisos()

  /** Cruce de El Racó, según fotos libres de 2019. */
  function raco() {
    const OLIVA = '#a8a12c',
      CREMA = '#e2d3b0',
      GRIS = '#b3afa4',
      BLANCO = '#eceae3',
      /** Signo de `u` que lleva hacia el este. */
      este = (f: Fachada) => (f.at(1, 0)[0] > f.x ? 1 : -1)
    {
      // El Racó: casa baja en chaflán, con cierre blanco recogido, toldillo y rótulo
      const l = costados(144, OLIVA, 0.1),
        a = mira(l, 0.86, -0.51),
        b = mira(l, 0.31, -0.95),
        s = este(b)
      a.box(3.1, 2.45, 0.06, 0, 0, 0.06, '#14191c', GLASS)
      for (const u of [-1.5, -0.5, 0.5, 1.5]) a.box(0.08, 2.45, 0.08, u, 0, 0.1, BLANCO, METAL)
      a.box(3.1, 0.08, 0.08, 0, 0.85, 0.1, BLANCO, METAL)
      a.box(3.3, 0.32, 0.26, 0, 2.45, 0.12, BLANCO, METAL)
      a.awning(3.3, 2.78, 0.45, '#efece2')
      a.text('elraco', 420, 3.3, 0.42, 0, 3.02, 0.2, (c, W, H) => {
        c.fillStyle = BLANCO
        c.fillRect(0, 0, W, H)
        c.fillStyle = '#3a3d2a'
        c.font = `italic 600 30px ${FONT}`
        c.fillText('El Racó de Castellbell', W / 2, H / 2, W * 0.94)
      })
      // la mitad oeste es otra finca, gris, con garaje
      b.panel(-1, b.h + 1, '#cfccc4', L.plaster + 1, -s * (b.w / 2 - 2.6), 5.2)
      b.shutter(-s * (b.w / 2 - 1.7), 2.4, 2.2, '#c3c6c6')
      b.door(-s * (b.w / 2 - 4.1), 0.9, 2.1, '#a9adae', { glass: true })
      b.win(-s * 0.6, 1.05, 0.8, 1.15, { c: BLANCO, bars: true })
      b.box(0.85, 0.6, 0.35, s * 0.9, 1.95, 0.24, '#e4e3dd', SMOOTH)
      b.box(0.46, 0.46, 0.02, s * 0.9 - 0.12, 2.02, 0.43, '#5a5f61', METAL)
      b.door(s * 3.4, 0.9, 2.1, '#7d7a2a')
      for (const f of [a, b]) f.eave(f.h - 0.1, TEJA)
    }
    {
      // nave blanca de la calle lateral, con teja
      const f = mira(costados(145, BLANCO, 0.1), 0.99, 0.13)
      f.shutter(-1.6, 2.5, 2.3, '#dcdedd')
      f.win(1.7, 1.1, 1, 1.1, { c: '#8a8f92', bars: true })
      f.eave(f.h - 0.1, TEJA)
    }
    {
      // garajes y almacenes bajos, de ladrillo y revoco
      const f = mira(costados(143, CREMA, 0.1), 0.31, -0.95),
        s = este(f),
        n = 5,
        w = f.w / n
      for (let j = 0; j < n; j++) {
        const u = s * (f.w / 2 - (j + 0.5) * w)
        if (j < 3) f.panel(-1, f.h + 1, j % 2 ? '#c9b48e' : LADRILLO, j % 2 ? L.plaster + 1 : L.brick + 1, u, w - 0.05)
        if (j % 2) {
          f.door(u - 1.1, 0.9, 2.1, '#6b4a33')
          f.win(u + 0.9, 1.05, 1.05, 1.1, { c: '#5b4030', bars: true })
        } else f.shutter(u, 2.6, 2.3, ['#8d9294', '', '#7a5a42', '', '#b9b7ae'][j])
      }
      f.eave(f.h - 0.1, TEJA)
    }
    {
      // casa salmón de una planta, en la esquina de enfrente
      const l = costados(274, '#e3a883', 0.1)
      for (const f of [mira(l, -0.31, 0.95), mira(l, 0.96, 0.28)]) {
        f.panel(-1, 1.5, '#d79a75')
        f.box(f.w + 0.2, 0.18, 0.3, 0, f.h - 0.2, 0.1, '#efc4a4')
        for (const u of f.w > 7 ? [-2.6, 0.4, 2.9] : [-1.6, 1.4]) f.win(u, 0.95, 1.1, 1.2, { c: BLANCO, blind: 0.55, bc: BLANCO })
      }
    }
    {
      // casa de ladrillo con tribunas y muro medianero gris a la vista
      const l = costados(277, GRIS, 0.1),
        f = mira(l, -0.31, 0.95)
      f.panel(-1, f.h + 1, '#a86b45', L.brick + 1)
      f.shutter(-1.3, 2.5, 2.3, '#8a6a4c')
      f.door(1.7, 1, 2.2, '#5b4030')
      for (let y = 3.2; y + 2.4 < f.h; y += 3) {
        f.box(3, 2.6, 0.9, -1.2, y - 0.2, 0.45, '#a86b45', L.brick + 1)
        f.box(2.6, 1.35, 0.06, -1.2, y + 0.75, 0.9, BLANCO, L.persiana + 1)
        f.win(1.7, y + 0.8, 1.1, 1.3, { c: BLANCO, blind: 0.6, bc: BLANCO })
      }
      f.eave(f.h - 0.1, TEJA)
    }
    {
      // casa clara de balcones con antepecho
      const f = mira(costados(291, '#e6dcc6', 0.1), -0.31, 0.95)
      f.panel(-1, 3.6, '#b98a58', L.stone + 1)
      f.shutter(1.4, 2.5, 2.3, '#a08058')
      f.door(-1.6, 1, 2.2, '#5b4030')
      for (let y = 3.2; y + 2.4 < f.h; y += 3) {
        f.balcony(0, y, f.w - 0.5, 0.95, '#ddd2ba', { style: 'fina', rail: '#c9b48e', paso: 0.4 })
        for (const u of [-1.5, 1.5]) f.win(u, y, 1.4, 2.1, { c: BLANCO, blind: 0.5, bc: BLANCO })
      }
      f.eave(f.h - 0.1, TEJA)
    }
    {
      // bloque de terrazas corridas color crema, ladrillo detrás y tienda en el bajo
      const l = costados(195, LADRILLO, 0.75)
      for (const [f, largo] of [
        [mira(l, 0.95, 0.3), true],
        [mira(l, -0.31, 0.95), false],
        [mira(l, -0.95, -0.3), true],
      ] as const) {
        f.panel(-1, 4, CREMA)
        for (const y of [3.2, 6.2]) {
          f.box(f.w + 0.6, 0.3, 1.3, 0, y - 0.3, 0.6, CREMA, L.concrete + 1)
          f.box(f.w + 0.6, largo ? 0.45 : 0.95, 0.12, 0, y, 1.2, CREMA, L.concrete + 1)
          if (largo) {
            f.box(f.w - 1, 0.05, 0.06, 0, y + 0.95, 1.2, '#d5d8da', METAL)
            for (let u = -f.w / 2 + 0.6; u < f.w / 2 - 0.5; u += 0.75) f.box(0.05, 0.5, 0.03, u, y + 0.45, 1.2, '#d5d8da', METAL)
          }
          const n = Math.round(f.w / 3)
          for (let j = 0; j < n; j++)
            f.win(((j + 0.5) / n - 0.5) * f.w, y, 1.5, 2.1, { c: BLANCO, blind: 0.3 + rnd(j * 7 + y) * 0.6, bc: BLANCO })
        }
        f.box(f.w + 0.8, 0.45, 1.6, 0, f.h - 0.3, 0.6, CREMA, L.concrete + 1)
      }
      for (const f of [mira(l, -0.31, 0.95), mira(l, -0.89, 0.46)]) {
        f.box(f.w - 0.6, 2.5, 0.06, 0, 0.1, 0.1, '#1c2226', GLASS)
        for (const u of [-1, 0, 1]) f.box(0.08, 2.5, 0.1, u * (f.w / 2 - 0.4), 0.1, 0.12, BL, METAL)
        f.awning(f.w - 0.2, 2.95, 1.2, '#e6d9b8')
      }
      // torre blanca del ascensor
      for (const f of costados(192, BLANCO, 0.1)) {
        f.box(f.w + 0.04, 1.3, 0.12, 0, f.h - 0.2, -0.05, BLANCO)
        for (let y = 1.2; y < f.h; y += 1.2) f.box(f.w, 0.03, 0.02, 0, y, 0.05, '#c3c4c0')
      }
      costados(194, CREMA, 0.1)
      costados(196, CREMA, 0.1)
      // detrás, sin fotos: solo el color
      costados(191, '#cbb894', 0.1)
      costados(275, '#e3a883', 0.1)
      costados(147, CREMA, 0.1)
    }
  }

  function parroquia() {
    const A: P2 = [-22.7, -91.8],
      B: P2 = [-51.2, -101],
      C: P2 = [-47, -114.1],
      D: P2 = [-18.6, -104.7],
      y = PARROQUIA.piso,
      h = 6.2,
      cu = 8.7,
      lad = '#d0a28c'
    const S = tramo(A, B, [-0.31, 0.95], h, y),
      N = tramo(C, D, [0.31, -0.95], h, y),
      E = tramo(A, D, [0.95, 0.3], h, y),
      O = tramo(B, C, [-0.95, -0.3], h, y)
    for (const f of [S, N, E, O]) f.box(f.w, h + 4, 0.3, 0, -4, -0.15, lad, L.brick + 1)
    for (const f of [E, O]) {
      const s = new THREE.Shape([new THREE.Vector2(-f.w / 2, 0), new THREE.Vector2(f.w / 2, 0), new THREE.Vector2(0, cu - h)])
      f.add(new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.3), 0, h, 0, lad, L.brick + 1)
      const k = Math.hypot(f.w / 2, cu - h),
        a = Math.atan2(cu - h, f.w / 2)
      for (const e of [-1, 1]) f.box(k + 0.3, 0.22, 0.55, (e * f.w) / 4, (h + cu) / 2, -0.05, '#d2cabb', L.concrete + 1, 0, -e * a)
    }
    {
      const a = Math.atan2(cu - h, E.w / 2),
        k = Math.hypot(E.w / 2, cu - h) + 0.2
      for (const f of [S, N]) f.add(new THREE.BoxGeometry(f.w, 0.12, k), 0, (h + cu) / 2, -E.w / 4, TEJA, L.roof + 1, a)
    }
    // frente este: enlucido, esquinas de ladrillo, óculo, puerta lateral con marquesina y placa
    E.panel(-1, h + 1, '#d0ae92', L.plaster + 1, -0.6, E.w - 2.4)
    E.panel(-1, 3.6, '#c7a678', L.rubble + 1, 3.6, 3.6, 0.1)
    E.add(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 24).rotateX(Math.PI / 2), 0, 6.1, 0.06, '#d2cabb', L.concrete + 1)
    E.add(new THREE.CylinderGeometry(0.68, 0.68, 0.1, 24).rotateX(Math.PI / 2), 0, 6.1, 0.1, '#31506b', GLASS)
    E.box(0.05, 1.3, 0.05, 0, 5.45, 0.16, '#4a4f55')
    E.box(1.3, 0.05, 0.05, 0, 6.08, 0.16, '#4a4f55')
    const pu = E.at(1, 0)[1] > E.z ? 3.6 : -3.6
    E.door(pu, 1.3, 2.3, '#5a3a24')
    E.box(3.2, 0.2, 1.4, pu, 2.75, 0.7, '#c9bfa9', L.concrete + 1)
    E.box(1.2, 0.8, 0.04, pu * 0.5, 1.4, 0.1, '#e9e7e0', SMOOTH)
    E.text('parroquia', 260, 1.14, 0.74, pu * 0.5, 1.8, 0.13, (c, W, H) => {
      c.fillStyle = '#efede6'
      c.fillRect(0, 0, W, H)
      c.fillStyle = '#7a3a33'
      c.font = `700 23px ${FONT}`
      ;['PARRÒQUIA DE', 'SANTA MARIA', 'de Castellbell i el Vilar'].forEach((s, i) => c.fillText(s, W / 2, 38 + i * 42))
    })
    // costado sur: ventanas corridas, puerta principal con tres cruces
    const su = S.at(1, 0)[0] > S.x ? 1 : -1,
      U = (d: number) => su * (S.w / 2 - d)
    for (let i = 0; i < 6; i++) {
      const u = U(12.2 + i * 2.9)
      S.box(2.45, 0.95, 0.06, u, 4.3, 0.06, '#23303a', GLASS)
      S.box(0.35, 1, 0.1, U(10.8 + i * 2.9), 4.28, 0.06, '#d2cabb', L.concrete + 1)
    }
    S.box(18, 0.14, 0.16, U(19.5), 4.2, 0.06, '#d2cabb', L.concrete + 1)
    S.box(S.w + 0.3, 0.2, 0.5, 0, h - 0.1, 0.15, '#d2cabb', L.concrete + 1)
    S.box(2.2, 2.9, 0.12, U(3), 0, 0.1, '#2a2d30', GLASS)
    for (let i = 0; i <= 8; i++) S.box(0.04, 2.9, 0.05, U(1.9 + i * 0.275), 0, 0.18, '#3a3d40', METAL)
    for (const k of [0.9, 1.9, 2.8]) S.box(2.2, 0.05, 0.05, U(3), k, 0.18, '#3a3d40', METAL)
    S.box(4.6, 0.2, 1.7, U(2.7), 3.1, 0.85, '#c9bfa9', L.concrete + 1)
    S.box(0.5, 3.1, 0.5, U(5), 0, 0.3, '#c7bca6', L.plaster + 1)
    S.box(1, 0.75, 0.06, U(4.6), 4.3, 0.06, '#23303a', GLASS)
    for (const [d, k, H] of [
      [2.9, 0, 2.3],
      [2.3, 0.15, 1.6],
      [3.45, -0.1, 1.5],
    ]) {
      S.box(0.1, H, 0.1, U(d), 3.5 + k, 0.1, '#cbbf9f', L.concrete + 1)
      S.box(0.75, 0.1, 0.1, U(d), 3.5 + k + H * 0.7, 0.1, '#cbbf9f', L.concrete + 1)
    }
    // torre
    {
      const f = M(-30.5, -90.4, -0.307, 0.952)
      f.y = y - 0.4
      const H = 16.5,
        w = 3.1
      f.box(w + 0.25, 3, w + 0.25, 0, -1.9, 0, '#c4b9a3', L.concrete + 1)
      f.box(w, H - 4, w, 0, 0.9, 0, lad, L.brick + 1)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) f.box(0.75, 2.6, 0.75, a * (w / 2 - 0.375), H - 3.1, b * (w / 2 - 0.375), lad, L.brick + 1)
      f.box(w, 0.5, w, 0, H - 0.6, 0, lad, L.brick + 1)
      f.add(new THREE.ConeGeometry(w * 0.76, 0.8, 4).rotateY(Math.PI / 4), 0, H + 0.3, 0, '#c9bfa9', L.concrete + 1)
      for (const [k, q] of [
        [2.6, 0.3],
        [6.2, 0.3],
      ])
        f.box(0.28, 1.2, 0.06, q, k, w / 2 + 0.01, '#1c1f22')
      f.box(w - 1.2, 0.14, 0.14, 0, H - 0.95, 0, '#4a3a2c', L.wood + 1)
      f.add(
        new THREE.LatheGeometry(
          [
            [0, 0.8],
            [0.14, 0.78],
            [0.22, 0.6],
            [0.27, 0.25],
            [0.42, 0],
          ].map(([a, b]) => new THREE.Vector2(a, b)),
          14,
        ),
        0,
        H - 1.95,
        0,
        '#8a7440',
        METAL,
      )
      f.box(0.05, 1.7, 0.05, 0, H + 0.6, 0, '#4a4f55', METAL)
      f.box(0.8, 0.05, 0.05, 0, H + 1.7, 0, '#4a4f55', METAL)
      for (const s of [-1, 1]) f.box(0.9, 0.035, 0.035, 0, H + 1.7, 0, '#4a4f55', METAL, 0, s * 0.7)
      choque(-30.5, -90.4, w / 2, w / 2, f.ry, 16)
    }
    // escalinata: tres tramos con rellanos y murete a cada lado
    const p0: P2 = [-29.4, -71.4],
      p1: P2 = [-26.2, -90],
      l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]),
      ux = (p1[0] - p0[0]) / l,
      uz = (p1[1] - p0[1]) / l,
      y0 = Y(...p0) + 0.06,
      sube = y - y0,
      perfil: P2[] = [
        [0, 0],
        [1.6, 0.3],
        [4.6, 0.3],
        [9.6, 0.88],
        [15.6, 0.88],
        [16.8, 1],
        [l + 1.4, 1],
      ],
      en = (d: number) => {
        for (let i = 1; i < perfil.length; i++)
          if (d <= perfil[i][0]) {
            const [a, b] = perfil[i - 1],
              [c, e] = perfil[i]
            return y0 + sube * (b + ((e - b) * (d - a)) / (c - a))
          }
        return y
      }
    const esc = (d0: number, d1: number, w: number) => {
      const ya = en(d0),
        yb = en(d1),
        n = Math.max(1, Math.round((yb - ya) / 0.16)),
        q = (d1 - d0) / n
      for (let i = 0; i < n; i++) {
        const d = d0 + (i + 0.5) * q,
          f = M(p0[0] + ux * d, p0[1] + uz * d, -ux, -uz)
        f.y = 0
        const top = n === 1 ? yb : ya + ((i + 1) * (yb - ya)) / n
        f.box(w, 1.6, q + 0.06, 0, top - 1.6, 0, '#b3aa98', L.concrete + 1)
        if (n > 1) f.box(w, 0.04, 0.06, 0, top - 0.035, q / 2 + 0.01, '#d0c8b8', L.concrete + 1)
      }
    }
    esc(0, 1.6, 6.4)
    esc(1.6, 4.6, 6)
    esc(4.6, 9.6, 4.6)
    esc(9.6, 15.6, 4.6)
    esc(15.6, 16.8, 4.6)
    esc(16.8, l + 1.4, 5.2)
    const camino: number[] = []
    for (let i = 0; i <= 14; i++) {
      const d = (i / 14) * (l + 1.2)
      camino.push(p0[0] + ux * d, en(d), p0[1] + uz * d)
    }
    map.strip(camino, 2.6)
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const d = 2 + i * 1.65 + 0.8,
          x = p0[0] + ux * d - uz * s * 2.55,
          z = p0[1] + uz * d + ux * s * 2.55,
          f = M(x, z, -uz, ux),
          top = en(d) + (s < 0 ? 0.75 : 0.35)
        f.y = 0
        f.box(1.7, 3, 0.28, 0, top - 3, 0, '#b0a694', L.concrete + 1)
        choque(x, z, 0.85, 0.16, f.ry, 3)
        if (i % 2 === 0) f.cyl(0.025, 0.025, 0.95, 0, top, 0, '#c9ccce', METAL, 6)
        const da = en(d + 0.8) - en(d - 0.8),
          dir = f.nz * ux - f.nx * uz > 0 ? 1 : -1
        f.box(1.75, 0.05, 0.05, 0, top + 0.92, 0, '#c9ccce', METAL, 0, dir * Math.atan2(da, 1.6))
      }
    // muro de contención de la avinguda, jardín, pino y olivos
    {
      const a: P2 = [-32.2, -73.6],
        b: P2 = [-58.5, -82.8],
        k = 14
      for (let i = 0; i < k; i++) {
        const s = (i + 0.5) / k,
          x = a[0] + (b[0] - a[0]) * s,
          z = a[1] + (b[1] - a[1]) * s,
          f = tramo(
            [a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k],
            [a[0] + ((b[0] - a[0]) * (i + 1)) / k, a[1] + ((b[1] - a[1]) * (i + 1)) / k],
            [-0.32, 0.95],
            2,
            Y(x - 0.3, z + 1),
          )
        f.box(f.w + 0.03, 2.4, 0.3, 0, -0.9, 0, '#b0a694', L.concrete + 1)
        choque(x, z, f.w / 2, 0.2, f.ry, 1.7)
      }
    }
    const fijos = (map.orto.fijos ??= new Set<number>()),
      arbol = (x: number, z: number, k: number) => {
        fijos.add(x)
        map.orto.trees.push(x, z, k)
        choque(x, z, 0.2, 0.2, 0, 3)
      }
    for (const [x, z, k] of [
      [-37.5, -79.5, 62],
      [-43.6, -82.6, 24],
      [-34.2, -83.4, 22],
      [-49.5, -86.4, 25],
      [-41, -90.6, 20],
      [-55, -91, 23],
    ])
      arbol(x, z, k)
    for (let i = 0; i < 26; i++) {
      const s = rnd(i * 3.7),
        x = -34 - s * 23,
        z = -75.6 - s * 8.2 - rnd(i * 5.1) * 7
      arbusto(x, z, 0.35 + rnd(i) * 0.4, i, ['#6f7a42', '#8a8a50', '#566b38'])
    }
    for (let i = 0; i < 12; i++)
      arbusto(-25.4 + rnd(i) * 1.2 + i * 0.13, -74.5 - i * 1.1, 0.4 + rnd(i * 2) * 0.35, i, ['#5d7a3c', '#9a9a52', '#48622f'])
    valla(-31.2, -71.6, -0.2, 0.98, 1.7)
    // rampa del carrer de l'Església con barandilla
    for (let i = 0; i < 7; i++) {
      const s = i / 7,
        x = -22.6 + s * 4.2,
        z = -89 - s * 14,
        f = M(x + 0.3, z - 1, 0.957, 0.29)
      f.box(2.05, 1.5, 0.25, 0, -1, 0, '#b9ad98', L.concrete + 1)
      for (const k of [1, 1.45]) f.box(2.1, 0.045, 0.045, 0, k, 0, '#c9ccce', METAL)
      f.box(0.05, 1, 0.05, 1, 0.5, 0, '#c9ccce', METAL)
      choque(f.x, f.z, 1.02, 0.14, f.ry, 1.5)
    }
  }

  function vecindad() {
    // edificio de planta baja con porche en la esquina de Rosa d'Abril
    {
      const l = costados(167, LADRILLO, 0.75),
        f = mira(l, -0.31, 0.95),
        v = (q: Fachada) => {
          q.box(q.w - 0.6, 0.95, 0.1, 0, 1.65, 0.08, '#e4e1d8', L.persiana + 1)
          q.box(q.w - 0.4, 0.1, 0.14, 0, 2.62, 0.08, '#d2cabb', L.concrete + 1)
          q.eave(q.h - 0.1, TEJA)
        }
      v(f)
      const e = mira(l, 0.95, 0.3)
      if (e !== f && e.w > 3) v(e)
      const p = M(-13.6, -117.4, 0.3, 0.95),
        y = map.buildings[167].y + 2.8 - p.y
      p.box(7.4, 0.55, 5.2, 0, y - 0.2, -0.2, LADRILLO, L.brick + 1)
      p.box(7.6, 0.14, 5.4, 0, y - 0.3, -0.2, '#dcd7ca', L.plaster + 1)
      for (const u of [-2.9, 2.9]) {
        p.cyl(0.2, 0.2, y - 0.2, u, 0, 1.9, '#b5ada0', L.concrete + 1, 14)
        choque(...p.at(u, 1.9), 0.2, 0.2, 0, 3)
      }
      p.box(3, 2.2, 0.08, 0, 0.05, -2.5, '#23303a', GLASS)
      for (const u of [-1.5, -0.5, 0.5, 1.5]) p.box(0.07, 2.2, 0.1, u, 0.05, -2.46, '#c9ccce', METAL)
      p.box(1.6, 0.5, 0.5, -2.4, 0, 1.2, LADRILLO, L.brick + 1)
      for (let i = 0; i < 7; i++)
        p.add(new THREE.IcosahedronGeometry(0.17, 0), -3 + i * 0.2, 0.6, 1.2, i % 2 ? '#8a5aa8' : '#4f7a3c', L.forest + 1)
    }
    // hilera de casas de ladrillo del otro lado
    const casas: [number, string][] = [
      [280, '#b0603f'],
      [282, '#c9a27e'],
      [284, '#b0603f'],
      [286, '#a85a40'],
      [287, '#c4956c'],
    ]
    for (const [i, c] of casas) {
      const f = mira(costados(i, '#c9a27e', 0.1), -0.94, -0.33)
      f.panel(3, f.h - 3, c, c === '#c9a27e' ? L.plaster + 1 : L.brick + 1)
      f.box(f.w, 0.35, 0.16, 0, 2.85, 0.08, '#bdb2a0', L.concrete + 1)
      f.box(f.w, 0.4, 0.4, 0, f.h - 0.4, 0.1, '#bdb2a0', L.concrete + 1)
      const n = Math.max(2, Math.round(f.w / 3.4))
      for (let j = 0; j < n; j++) {
        const u = -f.w / 2 + ((j + 0.5) * f.w) / n
        f.win(u, 3.9, 1.2, 1.25, { c: BL, trim: '#d8cfba', blind: rnd(i + j), bc: '#d9d6cc' })
        if (j % 2 === i % 2) f.shutter(u, 2.4, 2.25, '#c2a468')
        else {
          f.door(u - 0.6, 0.9, 2.1, '#5a3a24', { trim: '#d8cfba' })
          f.win(u + 0.8, 1, 0.9, 1.1, { bars: true, c: BL })
        }
      }
      f.box(0.8, 0.55, 0.3, f.w / 2 - 1, 3, 0.2, '#dcdcd6', SMOOTH)
      f.pipe(f.w / 2 - 0.15, f.h - 0.3, '#8b9093')
    }
    // bloque de la esquina del paseo: medianera de chapa blanca y balcones hacia los árboles
    {
      const l = [45, 52, 57].map(i => costados(i, '#b8764f', 0.75)),
        e = mira(l[0], 0.95, 0.29)
      e.panel(-1, e.h + 1, '#e6e4dc', L.persiana + 1)
      for (let y = 2; y < e.h; y += 2.1) e.box(e.w, 0.05, 0.08, 0, y, 0.05, '#c9c6bd', METAL)
      for (const q of l) {
        const f = mira(q, 0.32, -0.95)
        f.panel(-1, 3.8, '#4a4b47', L.granite + 1)
        const n = Math.max(1, Math.round(f.w / 4))
        for (let j = 0; j < n; j++) {
          const u = -f.w / 2 + ((j + 0.5) * f.w) / n
          f0(f, u)
          for (const y of [3.3, 6.3])
            if (y + 2 < f.h) {
              vidrio(f, u - 0.4, y, 2.4, 1.1, '#5a7186')
              f.win(u - 0.6, y, 1.5, 2.1, { c: '#3a3d40', blind: rnd(u + y) * 0.6, bc: '#8f8f88' })
              if (f.w / n > 3.4) f.win(u + 1.35, y + 0.9, 0.8, 1.2, { c: '#3a3d40' })
            }
        }
        f.eave(f.h - 0.1, '#8d5b48')
      }
    }
  }

  function paseo() {
    const av = map.roads.filter(r => r.n === 'Avinguda de Catalunya' && r.k === 'residential'),
      n = av.find(r => r.p[0] > -100 && r.p[r.p.length - 3] < -500)!.p,
      s = av.find(r => r.p[0] < -570 && r.p[r.p.length - 3] > -110)!.p
    const otras = map.roads.filter(
        r =>
          !r.b && r.n !== 'Avinguda de Catalunya' && ['residential', 'tertiary', 'service', 'living_street', 'unclassified'].includes(r.k),
      ),
      T = map.orto.trees,
      fijos = (map.orto.fijos ??= new Set<number>())
    const cerca = (p: Float32Array | number[], x: number, z: number) => {
      let b = 1e9,
        q: P2 = [0, 0]
      for (let i = 0; i + 3 < p.length; i += 3) {
        const dx = p[i + 3] - p[i],
          dz = p[i + 5] - p[i + 2],
          k = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 2]) * dz) / (dx * dx + dz * dz || 1))),
          a = p[i] + dx * k,
          c = p[i + 2] + dz * k,
          d = Math.hypot(x - a, z - c)
        if (d < b) {
          b = d
          q = [a, c]
        }
      }
      return { d: b, q }
    }
    // secciones cada 2 m: borde norte, borde sur y dirección de avance
    const sec: { a: P2; b: P2; m: P2; u: P2 }[][] = [[]]
    let l = 0,
      quedan = 0
    for (let i = 0; i + 3 < n.length; i += 3) {
      const dx = n[i + 3] - n[i],
        dz = n[i + 5] - n[i + 2],
        w = Math.hypot(dx, dz)
      while (quedan <= w) {
        const x = n[i] + (dx * quedan) / w,
          z = n[i + 2] + (dz * quedan) / w,
          c = cerca(s, x, z),
          vx = (c.q[0] - x) / c.d,
          vz = (c.q[1] - z) / c.d,
          m: P2 = [(x + c.q[0]) / 2, (z + c.q[1]) / 2]
        if (c.d > 7.6 - 1.5 && otras.every(r => cerca(r.p, m[0], m[1]).d > r.w / 2 + 2.6))
          sec[sec.length - 1].push({
            a: [x + vx * (CALZADA / 2 + 0.02), z + vz * (CALZADA / 2 + 0.02)],
            b: [c.q[0] - vx * (CALZADA / 2 + 0.02), c.q[1] - vz * (CALZADA / 2 + 0.02)],
            m,
            u: [dx / w, dz / w],
          })
        else if (sec[sec.length - 1].length) sec.push([])
        quedan += 2
        l += 2
      }
      quedan -= w
    }
    const cols = ['#c9bfae', '#c1b7a6'].map(c => new THREE.Color(c)),
      kerb = new THREE.Color('#aaa69c')
    let k = 0
    const quita: P2[] = [],
      arboles: [number, number, number][] = []
    for (const tr of sec) {
      if (tr.length < 4) continue
      let prev: number[] | null = null
      tr.forEach((q, i) => {
        if (k++ % 52 === 0) {
          otra()
          prev = null
          if (i) prev = fila(tr[i - 1])
        }
        const f = fila(q)
        if (prev)
          for (let j = 0; j < 5; j++)
            if (j !== 1 && j !== 3) {
              tri(g, prev[j], prev[j + 1], f[j])
              tri(g, f[j], prev[j + 1], f[j + 1])
            }
        prev = f
        quita.push(q.m)
        if (i % 2 === 0) DESPEJES.push([q.m[0], q.m[1], 3.4])
        const w = Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]),
          P = (v: number): P2 => [q.m[0] + ((q.a[0] - q.b[0]) / w) * v, q.m[1] + ((q.a[1] - q.b[1]) / w) * v],
          borde = i < 2 || i > tr.length - 3
        if (!borde && i % 4 === 2) {
          const v = (i % 8 === 2 ? 0.3 : -0.3) * w * 0.5,
            [x, z] = P(v)
          arboles.push([x, z, 26 + rnd(i) * 5])
          const h = M(x, z, 0, 1)
          h.box(1.1, 0.03, 1.1, 0, 0.085, 0, '#8a6f4e', L.gravel + 1)
          choque(x, z, 0.18, 0.18, 0, 3)
        }
        if (!borde && i % 12 === 4) {
          const [x, z] = P(w * 0.12)
          banco(x, z, Math.atan2(q.b[0] - q.a[0], q.b[1] - q.a[1]) + (i % 24 === 4 ? Math.PI : 0))
        }
        if (!borde && i % 36 === 6) papelera(...P(w * 0.2))
      })
    }
    function fila(q: { a: P2; b: P2 }) {
      const w = Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]),
        at = (d: number): P2 => [q.a[0] + ((q.b[0] - q.a[0]) * d) / w, q.a[1] + ((q.b[1] - q.a[1]) * d) / w],
        c = cols[k % 2]
      return [
        [0, 0.02],
        [0, 0.13],
        [0.2, 0.13],
        [w - 0.2, 0.13],
        [w, 0.13],
        [w, 0.02],
      ].map(([d, up], j) => {
        const [x, z] = at(d)
        return punto(g, x, Y(x, z) + up, z, j < 2 || j > 3 ? kerb : c, (j < 2 || j > 3 ? L.granite : L.paver) + 1)
      })
    }
    // los árboles de la foto aérea ceden su sitio a los del paseo, alineados
    {
      const r: number[] = []
      for (let i = 0; i < T.length; i += 3)
        if (fijos.has(T[i]) || !quita.some(([x, z]) => Math.abs(T[i] - x) < 4.2 && Math.abs(T[i + 1] - z) < 4.2))
          r.push(T[i], T[i + 1], T[i + 2])
      T.length = 0
      for (const v of r) T.push(v)
      for (const [x, z, k] of arboles) {
        fijos.add(x)
        T.push(x, z, k)
      }
    }
    // línea blanca entre la calzada y el carril bici
    const bici = map.roads.find(r => r.k === 'cycleway' && r.n === 'Avinguda de Catalunya')
    if (bici)
      for (let i = 6; i + 3 < bici.p.length; i += 3) {
        const lado = (a: number, distancia = 0.95): P2 => {
            const x = bici.p[a],
              z = bici.p[a + 2],
              c = cerca(n, x, z)
            return c.d > 6 || c.d < 0.001 ? [NaN, NaN] : [x + ((c.q[0] - x) / c.d) * distancia, z + ((c.q[1] - z) / c.d) * distancia]
          },
          a = lado(i),
          b = lado(i + 3)
        if (Number.isFinite(a[0]) && Number.isFinite(b[0])) {
          pinta(...a, ...b, 0.16)
          if (a[0] > -195 && a[0] < -111) franja(g, ...lado(i, -1.85), ...lado(i + 3, -1.85), 1.75, 0.12, '#d7cbbc', L.panot + 1)
        }
      }
    // cruce de la Rosa d'Abril: señales, pasos de peatones, contenedores y valla
    const c0 = sec.find(q => q.length > 3)![0],
      [mx, mz] = c0.m,
      [ux, uz] = c0.u
    {
      const f = M(mx - ux * 1.6, mz - uz * 1.6, -ux, -uz)
      poste(f, 0, 3.1)
      disc(f, 2.35, 0.31, '#c5262c', 0.05)
      f.g = g
      f.box(0.42, 0.1, 0.03, 0, 2.3, 0.07, '#fff')
      disc(f, 1.7, 0.31, '#1c55a3', 0.05)
      f.box(0.1, 0.4, 0.03, 0, 1.5, 0.07, '#fff', 0, 0, 0.78)
      f.add(new THREE.SphereGeometry(0.4, 14, 7, 0, 6.3, 0, 1).rotateX(Math.PI / 2).translate(0, 0, -0.24), 0, 2.98, 0.05, '#b9c8d2', METAL)
      verde(mx - ux * 2.3, mz - uz * 2.3)
      const x = mx - ux * 2.9,
        z = mz - uz * 2.9
      for (const s of [-1, 1])
        for (const d of [0, 0.5]) pinta(x - ux * d, z - uz * d, x + ux * 2.4 - uz * s * (2 + d), z + uz * 2.4 + ux * s * (2 + d), 0.14)
    }
    const cebra = (x: number, z: number, ax: number, az: number, n: number) => {
      map.pasos.push({ x, z, nx: ax, nz: az, l: n * 0.46 })
      for (let i = 0; i < n; i++) {
        const d = (i - (n - 1) / 2) * 0.92,
          px = x + ax * d,
          pz = z + az * d
        pinta(px - az * 1.5, pz + ax * 1.5, px + az * 1.5, pz - ax * 1.5, 0.46)
      }
    }
    {
      const p = cerca(n, mx, mz).q,
        q = cerca(s, mx, mz).q
      cebra(p[0] + ux * 5, p[1] + uz * 5, -uz, ux, 6)
      cebra(q[0] + ux * 5, q[1] + uz * 5, -uz, ux, 6)
      cebra(-93.2, -97.5, 0.95, 0.31, 6)
    }
    const cruce = (x: number, z: number, nx: number, nz: number) => {
      const f = M(x, z, nx, nz)
      poste(f, 0, 2.7)
      f.box(0.6, 0.6, 0.03, 0, 2.05, 0.05, '#1c55a3', SMOOTH)
      f.add(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), 0, 2.33, 0.075, '#fff', SMOOTH)
      f.box(0.06, 0.22, 0.02, 0, 2.2, 0.09, '#1a1a1a')
      choque(x, z, 0.05, 0.05, 0, 2.5)
    }
    cruce(-101.8, -99.6, -ux, -uz)
    cruce(mx + ux * 3 - uz * 1.2, mz + uz * 3 + ux * 1.2, -ux, -uz)
    DESPEJES.push([-82, -88, 6])
    contenedor(-82.6, -89.2, -0.32, 0.947, '#7a4a33')
    contenedor(-80.9, -88.6, -0.32, 0.947, '#4a4f52')
    contenedor(-79.2, -88, -0.32, 0.947, '#d9a928')
    {
      const f = valla(-98.6, -104.6, 0.5, 0.86, 2.2)
      disc(f, 0.75, 0.27, '#c5262c', 0.05)
      f.box(0.36, 0.09, 0.03, 0, 0.71, 0.07, '#fff')
    }
    for (let i = 0; i < 20; i++) {
      const j = 4 + i * 3,
        q = sec.find(r => r.length > 3)![j]
      if (!q) break
      const w = Math.hypot(q.a[0] - q.b[0], q.a[1] - q.b[1]),
        vx = (q.a[0] - q.b[0]) / w,
        vz = (q.a[1] - q.b[1]) / w,
        d = w / 2 + 14 + rnd(i) * 1.6
      arbusto(q.m[0] + vx * d, q.m[1] + vz * d, 0.55 + rnd(i * 3) * 0.4, i, ['#5d7a3c', '#7f8f4e', '#48622f'])
    }
  }

  function pisos() {
    const rojo = '#a8483e',
      ROJO = [712, 713, 714, 715, 716]
    for (const i of ROJO)
      for (const f of costados(i, '#e6e2d8', 0.1)) {
        const w = f.w,
          base = map.buildings[i].y - f.y,
          tira = (u: number, a: number) => {
            // La cara exterior debe quedar detrás del marco y del vidrio (5,5 cm).
            f.box(a, f.h + 1, 0.04, u, -1, 0.023, rojo, L.plaster + 1)
            for (let k = 0; k < 4; k++) {
              const y = base + k * 3 + 0.95
              f.win(u, y, a - 0.3, 1.45, { c: BL, blind: rnd(i + k * 3 + u) * 0.8, bc: '#d9d6cc', bars: k === 0 })
              f.box(a, 0.06, 0.3, u, y - 0.1, 0.15, '#cfc8b9', L.concrete + 1)
              if (k) for (const e of [0.35, 0.7]) f.box(a - 0.1, 0.03, 0.03, u, y + e, 0.28, '#c9ccce', METAL)
            }
          }
        // Los huecos del patio van en parejas en los extremos, con dos ejes simples entre ellas.
        const balconera = (u: number, doble = false) => {
          const ancho = doble ? 2.98 : 1.53
          f.box(ancho, f.h + 1, 0.03, u, -1, 0.018, rojo, L.plaster + 1)
          for (const d of [-1, 1]) f.box(0.16, f.h + 1, 0.21, u + d * (ancho / 2 - 0.08), -1, 0.1, rojo)
          if (doble) f.box(0.16, f.h + 1, 0.21, u, -1, 0.1, rojo)
          for (let k = 0; k < 4; k++) {
            const y = base + k * 3 + 0.25
            for (const d of doble ? [-0.71, 0.71] : [0]) {
              f.win(u + d, y, 1.22, 2.24, { c: BL, blind: 0.1 + rnd(i + u + d + k * 7) * 0.88, bc: '#dbd8d1', bars: !k })
            }
            f.box(ancho, 0.08, 0.29, u, y - 0.08, 0.14, '#dcccb9', L.concrete + 1)
            if (!k) continue
            for (const h of [0.08, 0.94]) f.box(ancho, 0.04, 0.04, u, y + h, 0.25, BL, METAL)
            for (let j = 0.12; j < ancho; j += 0.16) f.box(0.024, 0.86, 0.024, u + j - ancho / 2, y + 0.08, 0.25, BL, METAL)
          }
        }
        if (w < 4) continue
        if (f.nz > 0.9 && w > 10) {
          for (const s of [-1, 1]) {
            balconera(s * (w / 2 - 1.55), true)
            balconera(s * 1.24)
          }
          for (const k of [1, 2]) {
            f.box(0.74, 0.52, 0.38, 0, base + 3 * k + 0.65, 0.22, '#c6bca9', METAL)
            f.box(0.42, 0.4, 0.04, -0.1, base + 3 * k + 0.71, 0.42, '#756f64', METAL)
          }
        } else if (f.nz > 0.9 && w > 6) balconera(-w * 0.25, true)
        else if (f.nx > 0.9 || f.nx < -0.9) {
          if (f.nx < 0 && w < 5) balconera(-0.74)
          else if (f.nx < 0 && w > 6) balconera(-w * 0.17)
          else if (w > 6) {
            tira(w * 0.1, 1.25)
            tira(w * 0.1 - 2.7, 1.25)
          }
          for (let k = 0; k < 4; k++) if (w > 10) f.win(w * 0.36, base + k * 3 + 1.5, 0.55, 0.6, { c: '#8f8a80' })
        } else if (f.nz < 0) {
          f.panel(-1, f.h + 1, '#b4694c', L.brick + 1, 0, w * 0.56, 0.025)
          for (const s of [-1, 1]) {
            tira(s * w * 0.2, 1.5)
            tira(s * w * 0.08, 1.2)
          }
          f.door(0, 1.5, 2.2, '#4a4f55', { glass: true })
          for (const s of [-1, 1])
            for (let k = 0; k < 4; k++)
              if (w > 14) f.win(s * w * 0.39, base + k * 3 + 1, 1.2, 1.2, { c: BL, blind: rnd(k + s) * 0.8, bc: BL })
        } else for (let u = -w / 2 + 2.2; u < w / 2 - 1; u += 3.4) tira(u, 1.4)
        f.box(w + 0.5, 0.18, 0.7, 0, f.h - 0.1, 0.1, '#b04a38', SMOOTH)
        f.pipe(w / 2 - 0.15, f.h, rojo)
      }
    for (const i of ROJO) {
      const r = map.buildings[i].r,
        y = map.buildings[i].y + (map.buildings[i].m?.[0] ?? 120) / 10,
        q = new Fachada(g, t, (r[0] + r[2]) / 2, y, (r[1] + r[3]) / 2, 0, 1)
      q.box(0.8, 1.7, 0.8, 0, -0.45, 0, '#8f3b32', L.brick + 1)
      q.box(0.04, 2.4, 0.04, 2, -0.25, 0, '#8f9396', METAL)
      for (const k of [1.6, 2, 2.3]) q.box(0.9, 0.03, 0.03, 2, k, 0, '#8f9396', METAL)
    }
    for (const f of costados(1100, '#b4694c', 0.75)) f.box(f.w + 0.2, 0.16, 0.3, 0, f.h - 0.1, 0, '#cfc8b9', L.concrete + 1)
    // valla de madera y acera ancha de lo alto de la calle
    const camino: P2[] = [
      [-419.6, -172.4],
      [-414.6, -181.2],
      [-409.4, -190.2],
      [-404.9, -197.6],
      [-409.6, -201],
      [-417, -205.4],
      [-424, -208.8],
      [-433, -208.6],
      [-441, -207.6],
    ]
    const mad = '#8a7154',
      palo = '#7d664c'
    let j = 0
    for (let i = 0; i + 1 < camino.length; i++) {
      const [a, b] = [camino[i], camino[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.round(l / 1.9)
      for (let k = 0; k < n; k++) {
        const P = (s: number): P2 => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s],
          p = P(k / n),
          q = P((k + 1) / n),
          m = P((k + 0.5) / n),
          f = M(...m, b[1] - a[1], -(b[0] - a[0])),
          dy = Y(...q) - Y(...p),
          w = l / n,
          rz = Math.atan2(dy, w) * (f.nz * (b[0] - a[0]) - f.nx * (b[1] - a[1]) > 0 ? 1 : -1)
        for (const y of [0.18, 0.92]) f.box(w + 0.1, 0.1, 0.1, 0, y, 0, palo, L.wood + 1, 0, rz)
        for (let c = 0; c < 9; c++) {
          const u = -w / 2 + ((c + 0.5) * w) / 9
          f.box(0.07, 0.86, 0.06, u, 0.15 + u * Math.tan(rz), 0, mad, L.wood + 1, 0, (j * 7 + c) % 11 === 0 ? 0.12 : 0)
        }
        const h = M(...p, f.nx, f.nz)
        h.cyl(0.09, 0.1, 1.25, 0, 0, 0, palo, L.wood + 1, 8)
        choque(...m, w / 2, 0.1, f.ry, 1.1)
        j++
      }
    }
    franja(g, -415.5, -174.4, -402.7, -196.6, 1.7, 0.075, '#cbc4b4', L.panot + 1)
    franja(g, -402.5, -198.6, -424, -210.6, 2.4, 0.075, '#d2cbbb', L.panot + 1)
    farola(-410.4, -186.4, 1.1)
    farola(-416, -206.9, -2.6)
    // aparcamiento entre bloques
    for (const [x, z] of [
      [-452, -192.5],
      [-431, -193.6],
      [-458, -175.5],
    ]) {
      franja(g, x - 8, z, x + 8, z - 0.3, 9, 0.06, '#8b8a87', L.asphalt + 1)
      for (let i = 0; i < 6; i++) pinta(x - 7 + i * 2.8, z - 4.2, x - 7 + i * 2.8, z - 0.6, 0.1)
    }
    for (const [x, z] of [
      [-421, -200.5],
      [-419.5, -198],
      [-423, -203],
    ])
      arbusto(x, z, 1.1, x | 0, ['#8aa04e', '#7f9a48', '#93a85c'])
  }
}
