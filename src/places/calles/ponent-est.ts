/** Joaquim Borràs, del 78 a los bloques: casas de renta, villas con jardín y la casa moderna de piedra.
 * Colores y huecos según fotos libres de Mapillary de 2019. Lo que ninguna foto muestra se deja sobrio. */
import * as THREE from 'three'
import { GLASS, L, METAL } from '../../world/surface'
import { FONT, Fachada, IRON } from '../fachada'
import { frente } from '../ajustes'
import { MUROS, type Obra } from './comun'

type P2 = [number, number]
type Casa = {
  /** Muro y zócalo. */
  c: string
  z?: string
  /** Carpintería y persiana. */
  m?: string
  p?: string
  /** Plantas a la vista y ejes de huecos. */
  n: number
  e: number
  /** Eje de la puerta; -1, sin puerta. */
  d?: number
  /** Balcones: 0 ninguno, 1 uno por hueco, 2 corrido. */
  b?: 0 | 1 | 2
  reja?: boolean
  garaje?: boolean
  arco?: boolean
}

export function ponentEst(o: Obra) {
  const { map, medida } = o,
    NORD: P2 = [-0.53, 0.85],
    NORD2: P2 = [-0.18, 0.98],
    SUD: P2 = [0.53, -0.85],
    SUD2: P2 = [0.3, -0.95],
    PIEDRA = '#d8cbb0'
  /** Casa entre medianeras: huecos por ejes, zócalo, forjados y cornisa. */
  const casa = (i: number, dir: P2, k: Casa) => {
    const f = medida(i, dir, k.c),
      { m = '#5b4030', p = '#cfc6b0', n, e, d = -1 } = k,
      a = f.w / e,
      h = Math.min(3.5, f.h / n)
    f.plinth(0.7, k.z ?? '#a89a80', k.z ? L.plaster + 1 : L.stone + 1)
    for (let j = 0; j < e; j++) {
      const u = (j + 0.5 - e / 2) * a,
        w = Math.min(1.15, a * 0.5)
      if (j === d) f.door(u, Math.min(1.05, a * 0.6), Math.min(2.4, h - 0.45), m, { trim: PIEDRA })
      else if (k.garaje && j === (d ? 0 : e - 1)) f.shutter(u, Math.min(2.7, a - 0.5), Math.min(2.5, h - 0.4), '#a9a79c')
      else
        f.win(u, 1, w, Math.min(1.5, h - 1.4), {
          c: m,
          bars: k.reja,
          blind: ((i + j) % 3) / 4,
          bc: p,
          sill: PIEDRA,
          ...(k.arco ? { arch: 0.4, trim: PIEDRA } : {}),
        })
      for (let q = 1; q < n; q++) {
        const y = q * h
        if (k.b && (k.b === 2 || q === 1)) f.win(u, y + 0.05, w, 2.1, { c: m, blind: ((i + j * 2 + q) % 4) / 5, bc: p })
        else f.win(u, y + 0.9, w * 0.95, 1.25, { c: m, blind: ((i + j + q) % 4) / 4, bc: p, sill: PIEDRA })
        if (k.b === 1 && q === 1) f.balcony(u, y, Math.min(1.7, a - 0.25), 0.6, PIEDRA, { style: 'fina', paso: 0.27 })
      }
    }
    for (let q = 1; q < n; q++) {
      if (k.b === 2) f.balcony(0, q * h, f.w - 0.5, 0.8, PIEDRA, { style: 'fina', paso: 0.27 })
      else f.box(f.w, 0.1, 0.06, 0, q * h - 0.2, 0.03, PIEDRA)
    }
    f.cornice(f.h - 0.12, PIEDRA, 0.26)
    f.pipe(f.w / 2 - 0.12, f.h)
    return f
  }
  /** Antepecho de balaustres con bolas. */
  const balaustres = (f: Fachada, y: number, w = f.w) => {
    f.box(w, 0.1, 0.2, 0, y, 0.02, PIEDRA, L.concrete + 1)
    f.box(w, 0.1, 0.24, 0, y + 0.62, 0.02, PIEDRA, L.concrete + 1)
    const n = Math.round(w / 0.36),
      t = Math.round(n / 6)
    for (let j = 0; j <= n; j++) if (j % 6) f.box(0.11, 0.54, 0.11, (j / n - 0.5) * w, y + 0.09, 0.02, PIEDRA)
    for (let j = 0; j <= t; j++) {
      const u = (j / t - 0.5) * (w - 0.3)
      f.box(0.3, 0.72, 0.3, u, y, 0.02, PIEDRA, L.plaster + 1)
      f.add(new THREE.SphereGeometry(0.17, 7, 5), u, y + 0.88, 0.02, '#b9ab8c')
    }
  }

  // ---- Acera norte, del garaje de granito a la casa moderna ----
  {
    const f = medida(739, NORD, '#d9d5cc'),
      w = f.w,
      s = -w / 2
    f.panel(-1, 4.1, '#1d1f22', L.granite + 1, s + 3.4, 6.8, 0.12)
    f.shutter(s + 2.2, 3, 2.5, '#eceae4')
    f.box(3, 0.45, 0.06, s + 2.2, 2.45, 0.14, '#10161a', GLASS)
    f.door(s + 5.2, 1, 2.2, '#2b2d30', { glass: true })
    f.door(w / 2 - 1.5, 1, 2.1, '#8d9397')
    for (const y of [3.3, 6.05]) {
      f.balcony(s + 3.4, y, 6.4, 0.9, '#cfc6b4', { style: 'fina', paso: 0.25 })
      for (const u of [1.8, 4.9]) f.win(s + u, y, 1.5, 2.1, { c: '#e6e4de', blind: 0.5, bc: '#efece4' })
      f.win(w / 2 - 1.6, y + 0.9, 1.4, 1.1, { c: '#e6e4de', blind: 0.3, bc: '#efece4' })
    }
    f.cornice(f.h - 0.12, '#bdb8ac', 0.2)
  }
  for (const i of [736, 735]) {
    // volúmenes ciegos de piedra clara con cortes horizontales de vidrio
    const f = medida(i, NORD, '#e3d3b2', 0.1),
      w = f.w
    MUROS[i].todo = true
    for (let q = 0; q < 10; q++) f.box(w + 0.02, 0.02, 0.03, 0, 0.3 + q * 0.6, 0, '#b8a888')
    if (i === 736) {
      f.box(w * 0.7, 0.85, 0.08, w * 0.12, f.h - 1.9, 0.02, '#2a2f33', GLASS)
      f.box(w * 0.74, 0.1, 0.3, w * 0.12, f.h - 1.02, 0.12, '#c9b994', L.concrete + 1)
    } else f.box(0.8, 2.6, 0.08, 0, f.h - 3.4, 0.02, '#2a2f33', GLASS)
    f.box(w + 0.06, 0.12, 0.2, 0, f.h - 0.1, 0, '#cbbb97', L.concrete + 1)
    if (i === 736) {
      const q = new Fachada(o.g, o.t, -389.75, f.y, -122.75, f.nx, f.nz, 4.4, f.h)
      q.box(3.4, 0.85, 0.08, 0, f.h - 1.9, 0.02, '#2a2f33', GLASS)
      q.box(1, 2.3, 0.08, 1.2, 0, 0.02, '#4a4238', L.wood + 1)
      q.box(4.46, 0.12, 0.2, 0, f.h - 0.1, 0, '#cbbb97', L.concrete + 1)
    }
  }
  casa(733, NORD, { c: '#fffaee', z: '#e4ddcc', m: '#e6e4de', n: 1, e: 3, d: 1, reja: true })

  // ---- Casas bajas con jardín delantero ----
  casa(730, NORD, { c: '#eee3c8', n: 1, e: 3, d: 1 })
  casa(726, NORD, { c: '#d9c9a2', n: 1, e: 3, d: 0, arco: true })
  casa(723, NORD, { c: '#efd8c4', n: 1, e: 3, d: 1 })
  const bola = casa(722, NORD, { c: '#f2e8c8', n: 1, e: 3, d: 1, arco: true })
  balaustres(bola, bola.h)
  {
    // casa alta con dos miradores que flanquean la entrada; detrás asoma la última planta
    const alta = medida(745, NORD, '#e9dcc0'),
      f = medida(743, NORD, '#efe6d2')
    for (const u of [-2, 2]) alta.win(u, alta.h - 1.75, 1, 1.15, { c: '#5b4030', sill: PIEDRA })
    alta.cornice(alta.h - 0.12, PIEDRA, 0.26)
    MUROS[743].todo = true
    for (const [k, x, z] of [
      [0, -330.1, -84.45],
      [1, -331.9, -86.6],
      [2, -334.7, -87.3],
    ]) {
      const q = new Fachada(o.g, o.t, x, f.y, z, -0.52, 0.854, 2.6, f.h)
      q.plinth(1, '#a89a80', L.stone + 1)
      if (k === 1) {
        q.door(0, 1.1, 2.3, '#5b4030', { trim: PIEDRA, step: PIEDRA })
        q.balcony(0, 3.4, 2.5, 0.7, PIEDRA, { style: 'fina', paso: 0.27 })
        q.win(0, 3.4, 1.05, 2.1, { c: '#5b4030', blind: 0.4, bc: PIEDRA })
      } else for (const y of [1.4, 4.2]) q.win(0, y, 1.25, 1.5, { c: '#5b4030', blind: k / 4, bc: '#cfc6b0', trim: PIEDRA })
      q.cornice(f.h - 0.12, PIEDRA, 0.22)
    }
  }
  {
    const f = casa(721, NORD, { c: '#fffaf0', m: '#8a4a34', p: '#8a4a34', n: 2, e: 2, d: 0 }),
      q = frente(map, 721, [0.85, 0.5]),
      s = new Fachada(o.g, o.t, q.x, f.y, q.z, q.nx, q.nz, q.w, f.h)
    MUROS[721].todo = true
    for (const u of [-2.6, 2.4]) s.win(u, 3.4, 1.5, 1.15, { c: '#8a4a34', blind: 1, bc: '#8a4a34', sill: '#e6e0d2' })
  }

  // ---- De la esquina con local al 78 ----
  o.zona()
  {
    // esquina con local: carpintería de madera, aplacado claro y vuelo con antepecho macizo. Es Super Castellbell, en el 104, esquina con Joan Valls
    const f = medida(774, NORD2, '#e6dfcc'),
      w = f.w
    f.panel(-1, 3.8, '#d9cfb8', L.concrete + 1)
    f.box(1.9, 2.55, 0.1, -w * 0.2, 0, 0.05, '#8a5a30', L.wood + 1)
    f.box(1.5, 2.2, 0.08, -w * 0.2, 0.12, 0.1, '#10161a', GLASS)
    f.box(0.07, 2.2, 0.1, -w * 0.2 - 0.25, 0.12, 0.12, '#8a5a30', L.wood + 1)
    f.door(w * 0.28, 1.3, 2.4, '#c9ccca', { glass: true })
    f.box(w + 0.2, 0.28, 1.15, 0, 2.85, 0.5, PIEDRA, L.concrete + 1)
    f.box(w + 0.2, 0.7, 0.12, 0, 3.12, 1.02, PIEDRA, L.plaster + 1)
    f.text('queviures', 460, 3.3, 0.42, -w * 0.2, 2.78, 1.1, (g, W, H) => {
      g.fillStyle = '#2f5a3c'
      g.fillRect(0, 0, W, H)
      g.fillStyle = '#f6f1e2'
      g.font = `600 ${Math.round(H * 0.66)}px ${FONT}`
      g.fillText('SUPER CASTELLBELL', W / 2, H / 2 + 2, W * 0.92)
    })
    for (const u of [-w * 0.25, w * 0.25]) f.win(u, 3.13, 2, 2.2, { c: '#4a3a30', blind: 0.75, bc: '#6b5a4a' })
    f.cornice(f.h - 0.1, PIEDRA, 0.5)
  }
  casa(799, NORD2, { c: '#a9bdcc', z: '#8fa5b6', m: '#e6e4de', n: 2, e: 3, d: 1, garaje: true })
  {
    // muro antiguo manchado, sin huecos en el bajo, con terraza de barandilla blanca encima
    const f = medida(797, NORD2, '#cdbd98')
    f.plinth(1.1, '#9c8b6c', L.stone + 1)
    f.door(f.w * 0.28, 1, 2.2, '#6b4a33', { trim: PIEDRA })
    f.balcony(0, 3.3, f.w - 0.1, 0.95, '#9a5238', { style: 'fina', rail: '#ece7da', paso: 0.16 })
    for (const u of [-1.2, 1.2]) f.win(u, 3.3, 1.05, 2.1, { c: '#5b4030', blind: 0.4, bc: PIEDRA })
    f.cornice(f.h - 0.12, PIEDRA, 0.26)
  }
  const crema = casa(794, NORD2, { c: '#f3e9cf', z: '#cda768', m: '#6a4424', p: '#7a5230', n: 3, e: 3, d: 1, b: 1 })
  balaustres(crema, crema.h)
  casa(792, NORD2, { c: '#cbb083', n: 2, e: 2, d: 0 })
  const estret = casa(789, NORD2, { c: '#eee9dc', n: 3, e: 2, d: 1, b: 1, reja: true })
  estret.panel(estret.h - 1.5, 1.3, '#b3694a', L.brick + 1)
  casa(787, NORD2, { c: '#dcc79c', n: 4, e: 4, d: 1, b: 1, reja: true })
  casa(785, NORD2, { c: '#dfb98c', n: 2, e: 3, d: 0 })
  // 88, 86 y 84: ocre, blanca y crema, según las fotos de 2019
  casa(783, NORD2, { c: '#eeebe2', n: 2, e: 2, d: 1, b: 1 })
  casa(781, NORD2, { c: '#ecd5a4', n: 3, e: 2, d: 0, b: 1 })

  // ---- Acera sur, de los bloques de ladrillo a la villa ----
  o.zona()
  casa(747, SUD, { c: '#c4c6c4', z: '#a5a8a6', m: '#8a8d8e', n: 2, e: 4, d: 1 })
  casa(751, SUD, { c: '#e0cfa6', n: 2, e: 2, d: 0, garaje: true })
  casa(752, SUD, { c: '#d9c08a', n: 1, e: 3, d: 1 })
  casa(753, SUD, { c: '#a59a88', m: '#8a4f38', n: 1, e: 2, garaje: true })
  for (const i of [754, 756]) {
    const f = casa(i, SUD, { c: i === 754 ? '#e2d09f' : '#eadbb6', n: 1, e: 3, d: 1 })
    f.box(f.w * 0.5, 0.5, 0.2, 0, f.h, 0, '#dccb9c', L.plaster + 1)
  }
  {
    // villa con torre y bajo de sillería con terraza de balaustres
    const f = casa(758, SUD, { c: '#d9c8a0', m: '#7a3f2c', p: '#7a3f2c', n: 3, e: 3, d: 1, b: 1 })
    f.eave(f.h - 0.05, '#8a4a34')
    const g = medida(757, SUD, '#c9ad78', 0.9)
    g.panel(-1, 1.7, '#a88f62', L.stone + 1)
    for (const u of [-3.2, -1.1, 1.1, 3.2]) g.win(u, 1.1, 1, 1.7, { arch: 0.35, trim: '#b9774f', c: '#5b4030' })
    g.cornice(g.h - 0.12, '#b9774f', 0.3)
    balaustres(g, g.h)
  }
  {
    // edificio moderno en dos colores
    const f = medida(761, SUD, '#cf6f45'),
      w = f.w
    f.panel(-1, f.h + 1, '#e9bd55', L.plaster + 1, w * 0.22, w * 0.56, 0.16)
    f.box(w * 0.5, 2.7, 0.1, -w * 0.2, 0, 0.02, '#10161a', GLASS)
    f.shutter(w * 0.24, 2.7, 2.5, '#cfcabd')
    for (const y of [3.35, 6.2]) {
      f.balcony(-w * 0.27, y, w * 0.4, 0.8, '#cf6f45', { style: 'fina', paso: 0.27 })
      f.win(-w * 0.27, y, 2, 2.1, { c: '#e6e4de', blind: 0.4, bc: '#efece4' })
      for (const u of [w * 0.1, w * 0.36]) {
        f.box(1.3, 1.3, 0.05, u, y + 0.85, 0.17, '#8d9397')
        f.box(1.15, 1.15, 0.05, u, y + 0.92, 0.19, '#10161a', GLASS)
      }
    }
    f.box(w, 0.14, 0.34, 0, f.h - 0.06, 0.12, '#b3603c')
  }
  casa(763, SUD2, { c: '#f3eee0', n: 2, e: 2, d: 0, b: 1 })
  {
    const f = casa(765, SUD2, { c: '#e0a24a', n: 3, e: 3, d: 1 })
    f.eave(f.h - 0.05, '#8a4a34')
  }
  {
    // casa alta con dos arcos bajo la cubierta y medianera de chapa
    const f = casa(767, SUD2, { c: '#d9d6cc', n: 3, e: 2, d: 0 }),
      y = f.h - 2.6
    for (const u of [-1.2, 1.2]) f.win(u, y, 1.1, 1.9, { arch: 0.8, trim: PIEDRA, c: '#7a5a44' })
  }
  casa(772, SUD2, { c: '#f0eadb', n: 2, e: 2, d: 1, b: 1 })
  {
    const f = casa(769, SUD2, { c: '#fffaf0', z: '#b9b2a0', n: 2, e: 3, d: 0, garaje: true })
    f.balcony(0, 3.5, 2.6, 0.85, '#e6e0d2', { style: 'fina', paso: 0.25 })
    f.box(1.6, 0.06, 0.03, 0, 3.2, 0.06, IRON, METAL)
  }
}
