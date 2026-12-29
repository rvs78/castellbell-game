/** Joaquim Borràs, extremo oeste: la hilera ocre, la esquina de El Refugi y las casas bajas que siguen.
 * Colores, huecos y porches según fotos libres de Mapillary de 2019; alturas y plantas, del LiDAR y el Catastro. */
import * as THREE from 'three'
import { GLASS, L, METAL } from '../../world/surface'
import { FONT, Fachada, IRON, mesa, silla } from '../fachada'
import { frente } from '../ajustes'
import { utiles } from '../suelo'
import { MUROS, type Obra } from './comun'

type P2 = [number, number]

export function ponentOest(o: Obra) {
  const { map, medida } = o,
    t = o.rotulos(512),
    { M, choque, franja } = utiles(map, () => o.g, t, o.paint),
    BLANCO = '#f1ede3',
    TEJA = '#9a5a40'
  const casa = (i: number, dir: P2, muro: string, s = 0.1, alto?: number, agua?: number) => {
    const f = medida(i, dir, muro, s, alto, agua)
    f.t = t
    return f
  }
  /** Otra cara del mismo edificio, con la misma base y altura. */
  const lado = (i: number, dir: P2, f: Fachada) => {
    const q = frente(map, i, dir)
    return new Fachada(o.g, t, q.x, f.y, q.z, q.nx, q.nz, q.w, f.h)
  }

  // ---- Hilera ocre: porche con pilares, balcón corrido o galería, y alero común ----
  const V = 1.35,
    hilera = [624, 626, 628, 630, 632, 633, 635, 637, 638, 639, 641, 643]
  for (const [k, i] of hilera.entries()) {
    if (k === 6) o.zona()
    const f = casa(i, [0.46, -0.89], '#e6b964', 0.1, 6.1, 0.27),
      w = f.w,
      galeria = k > 6 && k < 11,
      pilar = '#7d7a70'
    f.plinth(0.5, '#a89a80', L.stone + 1)
    f.door(-w * 0.3, 0.95, 2.1, k % 3 ? '#6b4a33' : '#e6e2d8', { trim: '#c88f38' })
    if (k % 4 === 1) f.win(w * 0.16, 0.95, 1.5, 1.2, { c: '#5a4636', bars: true, sill: BLANCO })
    else f.shutter(w * 0.16, 2.3, 2.15, ['#8d6a48', '#cfcabd', '#6f7a72'][k % 3])
    // forjado y pilares
    f.box(w + 0.02, 0.26, V, 0, 2.72, V / 2, BLANCO, L.plaster + 1)
    f.box(0.32, 6, 0.32, -w / 2, -0.3, V - 0.18, pilar, L.stone + 1)
    if (k === hilera.length - 1) f.box(0.32, 6, 0.32, w / 2, -0.3, V - 0.18, pilar, L.stone + 1)
    choque(...f.at(-w / 2, V - 0.18), 0.16, 0.16, f.ry, 5)
    f.box(0.14, 2.75, V - 0.35, -w / 2, 2.98, V / 2 - 0.17, '#cfa052', L.plaster + 1)
    if (galeria) {
      const g = V + 0.12,
        c = k === 8 ? '#3f342c' : '#e9e7e0'
      f.box(w * 0.62, 0.95, 0.12, w * 0.12, 2.98, g, BLANCO, L.plaster + 1)
      f.box(w * 0.62, 1.4, 0.05, w * 0.12, 3.93, g, '#10161a', GLASS)
      for (let j = 0; j <= 4; j++) f.box(0.06, 1.4, 0.09, w * 0.12 + (j / 4 - 0.5) * w * 0.61, 3.93, g, c)
      for (const s of [-1, 1]) f.box(0.08, 2.4, g, w * 0.12 + s * w * 0.31, 2.98, g / 2, BLANCO, L.plaster + 1)
      f.box(w * 0.62, 0.42, 0.14, w * 0.12, 5.33, g, c, k % 2 ? L.persiana + 1 : 0)
    } else {
      const c = ['#ece9e0', '#ece9e0', '#7f9298', '#8a7446'][k % 4]
      for (const h of [0.12, 0.98]) f.box(w - 0.3, 0.05, 0.05, 0, 2.98 + h, V - 0.06, c, METAL)
      const n = Math.round(w / 0.17)
      for (let j = 1; j < n; j++) f.box(0.05, 0.86, 0.025, -w / 2 + (j * w) / n, 3.1, V - 0.06, c)
      f.win(-w * 0.22, 2.98, 0.95, 2.1, { c: '#6b4a33', blind: (k % 3) / 3, bc: BLANCO })
      f.win(w * 0.2, 3.8, 1.15, 1.2, { c: '#e9e7e0', blind: ((k + 1) % 4) / 4, bc: BLANCO, sill: '#c88f38' })
    }
    // el faldón sigue la pendiente hasta cubrir el balcón
    const vuelo = V + 0.4
    f.box(w + 0.02, 0.1, vuelo * 1.035, 0, 5.87, vuelo / 2, TEJA, L.roof + 1, 0.264)
    f.box(w + 0.02, 0.24, 0.07, 0, 5.52, vuelo, BLANCO)
    f.box(w + 0.02, 0.04, vuelo, 0, 5.54, vuelo / 2, BLANCO, L.plaster + 1)
  }

  // ---- Esquina de El Refugi: bajo blanco, porche en chaflán y vivienda de ladrillo ----
  o.zona()
  const LAD = '#ae8f68',
    calle: P2 = [-0.61, 0.79],
    trav: P2 = [0.82, 0.57]
  {
    const f = casa(1086, calle, LAD, 0.75, 6.9),
      s = lado(1086, trav, f)
    for (const q of [f, s]) {
      q.panel(-1, 4.05, BLANCO)
      q.plinth(0.5, '#b9b5aa')
    }
    f.door(1.2, 1.5, 2.25, '#e9e7e0', { glass: true, trim: '#d8d3c6' })
    f.shutter(-2.2, 3.6, 2, '#e9e7e0')
    f.box(3.6, 0.55, 0.05, -2.2, 2.35, 0.05, '#10161a', GLASS)
    for (let j = 0; j <= 5; j++) f.box(0.06, 0.55, 0.08, -4 + j * 0.72, 2.35, 0.06, '#33302c')
    for (const u of [-3, 0, 3]) f.win(u, 3.35, u ? 1.5 : 1.1, 2.1, { c: '#54402f', blind: u ? 0.3 : 0 })
    s.win(-1.2, 1.1, 1.7, 1.35, { c: '#33302c' })
    s.box(2.1, 0.32, 0.4, -1.2, 2.5, 0.2, '#6b2f28', L.canvas + 1)
    s.win(0, 4, 1.9, 1.45, { c: BLANCO, blind: 0.65, bc: BLANCO, sill: BLANCO })
    s.box(s.w, 0.26, 0.12, 0, 5.75, 0.05, BLANCO, L.plaster + 1)

    MUROS[1086].todo = true

    // porche y balcón sobre la planta del 1087
    const r = map.buildings[1087].r,
      n = r.length / 2,
      y = f.y
    const losa = (h: number, e: number, c: string, lay: number) => {
      const p = new THREE.Shape(Array.from({ length: n }, (_, j) => new THREE.Vector2(r[j * 2], -r[j * 2 + 1])))
      o.g.layer = lay
      o.g.add(
        new THREE.ExtrudeGeometry(p, { depth: e, bevelEnabled: false }).rotateX(-Math.PI / 2),
        c,
        new THREE.Matrix4().setPosition(0, y + h, 0),
      )
      o.g.layer = 0
    }
    losa(-0.35, 0.4, '#a9563c', L.panot + 1)
    losa(2.95, 0.3, BLANCO, L.plaster + 1)
    losa(6.1, 0.26, BLANCO, L.plaster + 1)
    let area = 0
    for (let j = 0, k = n - 1; j < n; k = j++) area += r[k * 2] * r[j * 2 + 1] - r[j * 2] * r[k * 2 + 1]
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n,
        dx = r[k * 2] - r[j * 2],
        dz = r[k * 2 + 1] - r[j * 2 + 1],
        w = Math.hypot(dx, dz),
        a = area > 0 ? 1 : -1,
        q = new Fachada(o.g, t, (r[j * 2] + r[k * 2]) / 2, y, (r[j * 2 + 1] + r[k * 2 + 1]) / 2, (dz / w) * a, (-dx / w) * a, w)
      if (q.nx * calle[0] + q.nz * calle[1] < -0.5) continue // cara pegada a la casa
      const ancho = w > 5
      for (const [h, e] of [
        [3.25, 0.62],
        [6.36, 0.6],
      ])
        q.box(w + 0.1, e, 0.16, 0, h, -0.06, LAD, L.brick + 1)
      q.box(w + 0.1, 0.06, 0.22, 0, 6.96, -0.06, BLANCO)
      for (const h of [4.02, 4.22]) q.box(w, 0.04, 0.04, 0, h, -0.06, '#b9bcbc', METAL)
      q.cyl(0.17, 0.17, 2.95, w / 2 - 0.1, 0, -0.25, BLANCO, L.plaster + 1, 14)
      q.cyl(0.15, 0.15, 2.25, w / 2 - 0.1, 3.85, -0.25, BLANCO, L.plaster + 1, 14)
      choque(...q.at(w / 2 - 0.1, -0.25), 0.17, 0.17, 0, 6)
      // jardinera de ladrillo, abierta a la entrada
      const l = ancho ? w * 0.6 : w,
        u = ancho ? -w * 0.2 : 0
      q.box(l, 1.05, 0.2, u, -0.35, -0.05, LAD, L.brick + 1)
      q.box(l + 0.04, 0.06, 0.26, u, 0.7, -0.05, BLANCO, L.concrete + 1)
      choque(...q.at(u, -0.05), l / 2, 0.12, q.ry, 0.9)
      if (ancho)
        for (let j = 0; j < 5; j++)
          q.add(
            new THREE.IcosahedronGeometry(0.17 + (j % 2) * 0.07, 1),
            u - l / 2 + 0.45 + j * 0.8,
            0.78,
            -0.05,
            ['#4d6b3c', '#5f7a45'][j % 2],
          )
    }
    // rótulo de bandera, legible en los dos sentidos
    const [x, z] = f.at(f.w / 2 - 1.9, 2.15)
    for (const s of [-1, 1]) {
      const q = new Fachada(o.g, t, x, y, z, calle[1] * s, -calle[0] * s)
      if (s > 0) q.box(0.72, 1.05, 0.16, 0, 1.78, 0, '#2f2b2b')
      q.text('refugi', 260, 0.64, 0.97, 0, 2.305, 0.09, (g, W, H) => {
        g.fillStyle = '#b3212c'
        g.fillRect(0, 0, W, H)
        g.fillStyle = '#fbeee6'
        g.font = `600 66px ${FONT}`
        g.fillText('El Refugi', W / 2, H * 0.32, W * 0.86)
        g.font = `600 36px ${FONT}`
        g.fillText('BAR BRASERIA', W / 2, H * 0.62, W * 0.86)
      })
    }
  }
  {
    const f = casa(1088, trav, LAD, 0.75),
      w = f.w
    f.panel(-1, 4.05, BLANCO)
    f.plinth(0.55, '#b9b5aa')
    for (const u of [-3.4, 0.4]) f.win(u, 1.1, 1.7, 1.15, { c: '#8a8d8e', bars: true })
    f.door(3.6, 1, 2.15, '#e9e7e0', { glass: true })
    for (const [u, a] of [
      [-3.6, 1.9],
      [-0.4, 0.8],
      [3, 1.9],
    ])
      f.win(u, 3.95, a, 1.4, { c: BLANCO, blind: 0.7, bc: BLANCO, sill: BLANCO })
    // paños blancos bajo el hastial, con la ventana corrida
    for (const s of [-1, 1]) {
      const p = new THREE.Shape([
        new THREE.Vector2(s * 0.6, 0),
        new THREE.Vector2(s * (w / 2 - 1), 0),
        new THREE.Vector2(s * (w / 2 - 1), f.h - 6.05),
        new THREE.Vector2(s * 0.6, f.h - 5.1),
      ])
      f.add(new THREE.ExtrudeGeometry(p, { depth: 0.05, bevelEnabled: false }), 0, 6.25, 0, BLANCO, L.plaster + 1)
      f.win(s * (w / 4 - 0.2), 6.4, w / 2 - 2.2, 1.1, { c: BLANCO, blind: 0.9, bc: '#f7f5ef' })
    }
    f.pipe(-w / 2 + 0.12, f.h, '#a5673f')
  }

  // ---- Casas bajas tras la esquina ----
  // ---- terraza de El Refugi: cruzando la calle, junto al talud. Contorno y altura del techo, de la ortofoto y el LiDAR ----
  o.zona()
  {
    const X = -516,
      Z = -209,
      T = M(X, Z, 0, -1),
      hu = 4.6,
      hv = 1.9,
      techo = 170.85 - T.y,
      suelo = (u: number, v: number) => map.terrain(...T.at(u, v)) - T.y
    franja(o.paint, X - hu, Z, X + hu, Z, hv * 2, 0.05, '#b5a999', L.panot + 1)
    for (const u of [-hu + 0.12, -hu / 3, hu / 3, hu - 0.12])
      for (const v of [-hv + 0.12, hv - 0.12]) {
        const y = suelo(u, v)
        T.box(0.12, techo - y + 0.3, 0.12, u, y - 0.3, v, '#6b4128', L.wood + 1)
        choque(...T.at(u, v), 0.08, 0.08, T.ry, 2.4)
      }
    for (const v of [-hv + 0.12, hv - 0.12]) T.box(hu * 2 + 0.2, 0.16, 0.1, 0, techo, v, '#6b4128', L.wood + 1)
    T.box(hu * 2 + 0.5, 0.07, hv * 2 + 0.5, 0, techo + 0.17, 0, '#a5503a', L.roof + 1, 0.04)
    for (const u of [-3, 0, 3]) {
      const y = suelo(u, 0)
      mesa(T, u, y, 0, '#e6e2d8')
      choque(...T.at(u, 0), 0.36, 0.36, T.ry, 0.8)
      for (const e of [-1, 1]) {
        const v = e * 0.72,
          h = suelo(u, v),
          [x, z] = T.at(u, v)
        silla(T, u, h, v, e > 0 ? Math.PI : 0, 'negra')
        o.seats.push({ place: 'refugi', x, y: T.y + h, z, yaw: T.ry + (e > 0 ? Math.PI : 0) })
      }
    }
  }
  o.zona()
  const muro = (x: number, z: number, X: number, Z: number, h: number, c: string) => {
    const f = M((x + X) / 2, (z + Z) / 2, z - Z, X - x),
      w = Math.hypot(X - x, Z - z)
    f.box(w, h + 0.5, 0.22, 0, -0.5, 0, c, L.plaster + 1)
    f.box(w, 0.07, 0.3, 0, h, 0, '#cfc3a6', L.concrete + 1)
    choque(f.x, f.z, w / 2, 0.12, f.ry, h)
    return f
  }
  {
    const f = casa(1083, calle, '#ecd08c', 0.1, 3.3)
    f.plinth(0.9, '#e6c67e', L.plaster + 1)
    f.door(-1.6, 1, 2.2, '#8f979b')
    f.cornice(3.05, '#e6c67e', 0.14)
    MUROS[1083].todo = true
    const q = new Fachada(o.g, t, ...([f.at(1.6, 0.5)[0], f.y, f.at(1.6, 0.5)[1]] as [number, number, number]), -calle[1], calle[0])
    for (const s of [1, -1]) {
      const v = s > 0 ? q : new Fachada(o.g, t, q.x, q.y, q.z, -q.nx, -q.nz)
      if (s > 0) v.box(0.95, 0.78, 0.2, 0, 2.55, 0, '#b3212c')
      v.text('vending', 260, 0.85, 0.68, 0, 2.94, 0.11, (g, W, H) => {
        g.fillStyle = '#f4f1ea'
        g.fillRect(0, 0, W, H)
        g.fillStyle = '#2b2a2a'
        g.font = `600 62px ${FONT}`
        g.fillText('VENDING', W / 2, H * 0.34, W * 0.86)
        g.fillText('24 H', W / 2, H * 0.7, W * 0.86)
      })
    }
    muro(-551.4, -214.8, -553.2, -216.2, 2, '#ecd08c')
  }
  {
    const f = casa(1084, calle, '#fff6e6', 0.1)
    f.plinth(0.85, '#e7b79d', L.plaster + 1)
    f.door(0, 1.05, 2.35, '#d9d2bf', { trim: '#e6d3a6' })
    for (const u of [-2.4, 2.4]) {
      f.win(u, 1, 0.95, 1.6, { arch: 0.4, trim: '#cf9a7c', c: '#4c3b30' })
      for (let j = -3; j < 4; j++) f.box(0.02, 1.55, 0.02, u + j * 0.13, 1, 0.2, IRON)
    }
    f.cornice(f.h - 0.12, '#e6ddc8', 0.22)
    MUROS[1084].todo = true
    f.pipe(-f.w / 2 + 0.15, f.h)
    const q = muro(-559.6, -221.5, -566.2, -227, 2.35, '#fbf6ec')
    q.win(1.2, 0.95, 1.5, 0.95, { c: '#7b4a34' })
    for (let j = -5; j < 6; j++) q.box(0.05, 0.95, 0.03, 1.2 + j * 0.14, 0.95, 0.16, '#7b4a34')
    q.door(-2, 0.95, 2, '#cfcabd')
    const b = casa(1063, calle, '#fbf6ec', 0.1, 2.6)
    b.shutter(0, 2.4, 2.1, '#cfcabd')
  }
  {
    const f = casa(1069, calle, '#cfa98a', 0.1),
      w = f.w,
      p = 2.75
    // zócalo de piezas de piedra de tres tonos
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 22; k++)
        f.box(
          w / 22 - 0.02,
          0.34,
          0.06,
          -w / 2 + ((k + 0.5) * w) / 22,
          j * 0.36 - 0.1,
          0.03,
          ['#d9d2c2', '#b9ab93', '#c7c4bb', '#a99a82'][(k * 7 + j * 5) % 4],
          L.stone + 1,
        )
    f.box(w, 0.8, 0.06, 0, -0.9, 0.02, '#a99a82', L.stone + 1)
    f.win(w / 2 - 2, 1.15, 1.9, 1.5, { c: '#e6e2d2' })
    for (let j = 1; j < 6; j++) f.box(0.05, 1.5, 0.05, w / 2 - 2.95 + j * 0.317, 1.15, 0.07, '#e6e2d2')
    for (let j = 1; j < 5; j++) f.box(1.9, 0.05, 0.05, w / 2 - 2, 1.15 + j * 0.3, 0.07, '#e6e2d2')
    f.shutter(0.6, 2.9, 2.5, '#e4e1d9')
    f.door(-2.6, 1.05, 2.3, '#5b4030', { trim: '#b98f70' })
    f.win(-w / 2 + 1.6, 1.15, 1.3, 1.3, { c: '#5b4030', bars: true })
    for (let k = 0; k < 3; k++) {
      const y = 3.15 + k * p
      f.box(w, 0.22, 0.07, 0, y - 0.35, 0.02, '#dcbca0', L.plaster + 1)
      for (const u of [-2.9, 2.9]) {
        f.box(3.4, 0.16, 0.95, u, y - 0.16, 0.47, '#cfc3ae', L.concrete + 1)
        for (const s of [-1, 1]) f.box(0.32, 1, 0.32, u + s * 1.54, y, 0.78, '#a8573c', L.brick + 1)
        for (const h of [0.08, 0.92]) f.box(2.76, 0.04, 0.04, u, y + h, 0.84, IRON, METAL)
        for (let j = -6; j < 7; j++) f.box(0.025, 0.86, 0.025, u + j * 0.21, y + 0.08, 0.84, IRON)
        f.win(u, y, 1.4, 2.1, { c: '#5b4030', blind: ((k + (u > 0 ? 1 : 0)) % 3) / 3, bc: '#d9cdb4' })
      }
      f.win(0, y + 0.85, 0.8, 1.15, { c: '#5b4030', blind: 0.4, sill: '#dcbca0' })
    }
    f.eave(f.h - 0.1, TEJA)
    f.pipe(w / 2 - 0.12, f.h)
  }

  // ---- Acera sur: naves y casas bajas ----
  const sur: P2 = [0.62, -0.79]
  {
    const f = casa(1092, sur, '#e0cd97', 0.1)
    for (const u of [-2.1, 2.1]) f.win(u, 1.1, 1.5, 1.6, { c: '#7a5a3a', blind: 1, bc: '#8a6a44', sill: '#cdb983' })
    f.plinth(0.6, '#c9b78a', L.plaster + 1)
    f.cornice(f.h - 0.1, '#cdb983', 0.2)
    const s = lado(1092, [0.78, 0.62], f)
    s.shutter(-3, 2.8, 2.6, '#b59a63')
    s.door(1.4, 1, 2.1, '#7a5a3a')
    s.win(4.3, 1.1, 1.3, 1.2, { c: '#7a5a3a', bars: true })
    s.cornice(f.h - 0.1, '#cdb983', 0.16)
  }
  for (const [i, c] of [
    [990, '#f0ebdc'],
    [986, '#efe6cf'],
    [984, '#f6f2e8'],
  ] as const) {
    const f = casa(i, sur, c, 0.1),
      w = f.w
    f.plinth(0.6, i === 990 ? '#4c5f50' : '#c3b699', L.plaster + 1)
    if (i === 990) {
      f.shutter(-w / 2 + 2, 2.7, 2.5, '#e9e7e0')
      f.box(w + 0.1, 0.3, 0.55, 0, 3.1, 0.25, '#55695a', METAL)
    } else f.door(-w / 2 + 1.3, 1, 2.1, '#6b4a33', { trim: '#ddd2b8' })
    for (const u of [w * 0.1, w * 0.34]) f.win(u, 1.1, 1.05, 1.25, { c: '#8a8d8e', blind: 0.4, bars: i !== 984, sill: '#ddd2b8' })
    f.cornice(f.h - 0.1, '#ddd2b8', 0.2)
  }
}
