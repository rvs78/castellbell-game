/** Carrer de Joaquim Borràs, del número 22 a la rotonda: casas bajas, casa de piedra, tapia y viviendas de ladrillo. */
import * as THREE from 'three'
import { boxRing, rnd } from '../../world/map'
import { GLASS, L, METAL } from '../../world/surface'
import { FONT, Fachada, IRON, arco } from '../fachada'
import { MUROS, type Obra } from './comun'

type P2 = [number, number]

export function borrasEst(o: Obra) {
  const { map, P, zona } = o,
    N: P2 = [P.nx, P.nz],
    S: P2 = [-P.nx, -P.nz],
    BLANCO = '#eceae4',
    t = o.rotulos()
  const cara = (i: number, dir: P2, muro: string, k?: number) => {
    const f = o.cara(i, dir, muro, k)
    f.t = t
    return f
  }
  /** Paño suelto entre dos puntos, con la cara a la izquierda al ir de a hacia b, vista en planta con el norte arriba. */
  const pano = (a: P2, b: P2, h: number) => {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]),
      nx = (b[1] - a[1]) / w,
      nz = -(b[0] - a[0]) / w,
      x = (a[0] + b[0]) / 2,
      z = (a[1] + b[1]) / 2
    return new Fachada(o.g, t, x, map.terrain(x + nx, z + nz) + 0.1, z, nx, nz, w, h)
  }
  const numero = (f: Fachada, u: number, n: string) =>
    f.text(`est${n}`, 60, 0.26, 0.2, u, 2.95, 0.07, (k, W, H) => {
      k.fillStyle = '#f4f2ea'
      k.fillRect(0, 0, W, H)
      k.fillStyle = '#27415f'
      k.font = `600 38px ${FONT}`
      k.fillText(n, W / 2, H / 2 + 2)
    })
  const baranda = (f: Fachada, u: number, y: number, w: number, v: number, h: number, c: string, paso = 0.14) => {
    for (const a of [0, h]) f.box(w, 0.04, 0.04, u, y + a, v, c, METAL)
    for (let k = -w / 2 + 0.05; k < w / 2; k += paso) f.box(0.025, h, 0.025, u + k, y, v, c)
  }
  // ---- acera norte: 24 y 22 ----
  {
    const f = cara(74, N, '#e6dcc4')
    f.plinth(1, '#a9a294', L.concrete + 1)
    f.shutter(-2.1, 1.7, 2.4, '#8d9396')
    f.win(0.35, 1.1, 0.85, 1.35, { c: BLANCO, trim: '#d8cdb4', blind: 0.8, bc: '#efede6' })
    f.door(2.2, 1, 2.4, BLANCO, { trim: '#cfcabd', step: '#8a8987' })
    for (const u of [-1.6, 1.6]) {
      f.balcony(u, 3.5, 1.9, 0.75, '#b8a585')
      f.win(u, 3.5, 1, 2.1, { c: '#6f9184', blind: 0.75, bc: '#7fa394' })
    }
    f.eave(f.h - 0.1, '#a9573a')
    f.pipe(f.w / 2 - 0.12, f.h)
  }
  {
    const f = cara(70, N, '#d9c7a2')
    f.plinth(0.5, '#a3967d', L.concrete + 1)
    f.door(1.9, 1.05, 2.4, BLANCO, { trim: '#c4b591', step: '#8a8987' })
    numero(f, 1.1, '22')
    f.balcony(0.5, 3.5, 3.4, 0.9, '#b3a07c')
    f.win(0.5, 3.5, 1.2, 2.15, { trim: '#c4b591', blind: 0.5, bc: '#dfdacb' })
    f.eave(f.h - 0.1, '#a9573a')
  }
  // ---- acera sur: Cal Mau ----
  zona()
  {
    const f = cara(323, S, '#dfcb9f'),
      tr = '#a35d43'
    f.plinth(0.9, '#b7a482', L.concrete + 1)
    f.win(3.3, 0.9, 1.9, 1.5, { c: '#4b3524', trim: '#c9b184' })
    f.add(arco(1.35, 2.5, 0.05, 0.35), 0.6, 0, 0.03, '#3a2c22', L.wood + 1)
    f.win(-1.5, 0.9, 1.3, 1.5, { c: '#4b3524', trim: '#c9b184' })
    f.win(-3.6, 0.9, 1.2, 1.5, { c: '#4b3524', trim: '#c9b184' })
    f.box(3.2, 0.62, 0.06, 0.4, 2.72, 0.05, '#e8dcbc')
    f.text('calmau', 520, 2.9, 0.52, 0.4, 3.03, 0.095, (k, W, H) => {
      k.fillStyle = '#6b4a2c'
      k.font = 'italic 600 66px Georgia,"Times New Roman",serif'
      k.fillText('Cal Mau', W / 2, H / 2 + 2)
    })
    for (const u of [-3.4, -1, 3]) f.win(u, u > 2 ? 3.62 : 3.95, 0.95, u > 2 ? 2.05 : 1.55, { trim: tr, c: '#5b4030', blind: 0.35 })
    f.win(1.1, 3.62, 0.95, 2.05, { trim: tr, c: '#5b4030' })
    f.balcony(2.2, 3.62, 4.2, 0.8, '#b3a07c', { style: 'fina' })
    f.eave(f.h - 0.1, '#a9573a')
  }
  {
    const f = cara(325, S, '#dcc592')
    f.plinth(0.9, '#a99a7c', L.concrete + 1)
    f.door(0, 1.1, 2.4, '#5a3a24', { trim: '#c4b184', step: '#8a8987' })
    for (const s of [-1, 1]) f.win(s * 2.4, 1, 1.05, 1.45, { trim: '#c4b184', bars: true })
    for (const y of [3.55, 6.55])
      for (const s of [-1, 1]) {
        f.balcony(s * 2, y, 2.3, 0.75, '#b3a07c', { style: 'fina' })
        f.win(s * 2, y, 1.05, 2.1, { trim: '#c4b184', blind: s < 0 ? 0.7 : 0.3, bc: '#7a5a3f' })
      }
    f.eave(f.h - 0.1, '#a9573a')
  }
  // ---- casa de piedra: dos plantas hasta el alero, según el LiDAR y la foto ----
  {
    map.buildings[327].f = 2
    const f = cara(327, S, '#a98d62', 0.97),
      tr = '#9c5a3c'
    f.panel(0, f.h, '#b89a6c', L.rubble + 1)
    f.add(arco(1.75, 2.75, 0.1, 0.55), 1.1, 0, 0.02, tr, L.brick + 1)
    f.add(arco(1.4, 2.55, 0.05, 0.55), 1.1, 0, 0.1, '#54301f', L.wood + 1)
    f.box(0.03, 2.3, 0.03, 1.1, 0, 0.16, '#2f1a10')
    f.win(-1.35, 0.85, 0.85, 1.6, { arch: 1, trim: tr, c: '#3a2418' })
    f.balcony(1.1, 3.55, 2.5, 0.8, '#8d7a5e')
    f.win(1.1, 3.55, 1.05, 2, { trim: tr, c: '#5b3a28', blind: 0.5, bc: '#7a4a30' })
    f.win(-1.9, 3.9, 0.8, 1.45, { trim: tr, c: '#5b3a28' })
    for (let i = 0; i < 9; i++) f.add(new THREE.IcosahedronGeometry(0.17, 0), 0.05 + i * 0.26, 3.7, 0.72, i % 3 ? '#5d7f46' : '#7a9a55')
    f.eave(f.h - 0.1, '#a9573a')
    f.pipe(-f.w / 2 + 0.12, f.h, '#6b5138')
  }
  // portal de ladrillo entre la casa de piedra y el bloque
  {
    const f = pano([90, 53.8], [93.1, 54.5], 3.3)
    f.box(f.w, f.h + 1.2, 0.35, 0, -1.2, -0.12, '#a98d62', L.rubble + 1)
    f.add(arco(2.35, 2.75, 0.06, 0.3), 0, 0, 0.03, '#9c5a3c', L.brick + 1)
    f.add(arco(2, 2.55, 0.05, 0.3), 0, 0, 0.07, '#6b2f20', L.wood + 1)
    f.box(f.w + 0.1, 0.14, 0.5, 0, f.h, -0.12, '#a9573a', L.brick + 1)
    map.addSolid({ r: boxRing(f.x, f.z, f.w / 2, 0.25, f.ry), bottom: f.y - 1.5, top: f.y + f.h })
  }
  zona()
  {
    const f = cara(328, S, '#dcc695')
    f.panel(0, 3.1, '#b3a78c')
    f.plinth(1.05, '#7f7768', L.concrete + 1)
    f.shutter(1.35, 2.5, 2.45, '#cfc6b0')
    f.box(1.3, 1.9, 0.04, -1.9, 1.05, 0.05, '#c5baa0', L.plaster + 1)
    for (const y of [3.55, 6.55]) {
      f.box(f.w, 0.24, 1, 0, y - 0.24, 0.5, '#c9bea6', L.concrete + 1)
      baranda(f, 0, y + 0.05, f.w - 0.1, 0.94, 0.95, BLANCO)
      f.win(1.3, y, 1.5, 2.1, { c: BLANCO, blind: y > 5 ? 0.7 : 0.3 })
      f.win(-1.5, y + 0.75, 1.1, 1.3, { c: BLANCO, blind: 0.5 })
    }
    f.eave(f.h - 0.1, '#a9573a')
  }
  // casas de una planta: más altas de lo que supone el mapa, según el LiDAR
  for (const i of [330, 334, 335]) map.buildings[i].y += 1.35
  {
    const f = cara(330, S, '#d3bf92')
    f.plinth(1, '#b5814f', L.plaster + 1)
    for (const u of [-2.3, 2.3]) f.win(u, 0.95, 0.9, 1.9, { c: '#4a3a2c', trim: '#c3ae80', bars: true })
    f.door(0, 1.05, 2.6, '#3a332c', { trim: '#c3ae80', step: '#8a8987' })
    for (let k = -0.42; k < 0.5; k += 0.14) f.box(0.02, 2.5, 0.02, k, 0.04, 0.17, IRON)
    f.cornice(3.35, '#b98a5c', 0.26)
    f.panel(3.5, f.h - 3.5, '#a5694a', L.brick + 1)
    f.eave(f.h - 0.08, '#a9573a')
    f.pipe(f.w / 2 - 0.12, f.h, '#8d7a5e')
  }
  {
    const f = cara(331, S, '#9c5f45', 0.75),
      k = '#aa9e86'
    f.panel(0, 3.35, k, L.concrete + 1)
    f.shutter(-0.95, 3.4, 2.65, '#a9acab')
    f.door(2.05, 1.15, 2.4, '#7a5634', { glass: true, trim: '#94896f', step: '#8a8987' })
    f.box(1.15, 0.45, 0.05, 2.05, 2.5, 0.07, '#10161a', GLASS)
    f.box(f.w, 0.18, 0.16, 0, 3.35, 0.07, '#cfc7b4', L.concrete + 1)
    f.box(f.w, 0.1, 0.12, 0, 3.2, 0.12, '#e6e3da')
    for (const u of [-1.5, 1.5]) f.win(u, 4.2, 1.9, 1.3, { c: '#8a6a44', trim: '#b8ab8c', blind: 0.85, bc: '#c9b184' })
    f.eave(f.h - 0.1, '#a9573a')
  }
  {
    const f = cara(332, [-0.376, -0.927], '#a8604c', 0.1)
    f.panel(0, 3.3, '#ad5f4b')
    f.panel(3.3, f.h - 3.3, '#a3634f', L.brick + 1)
    f.shutter(-0.6, 2.5, 2.35, '#e4e2dc')
    f.door(1.6, 0.8, 2.3, '#8d8a84', { trim: '#94503f' })
    f.box(f.w, 0.14, 0.12, 0, 3.3, 0.06, BLANCO)
    f.box(3.4, 0.2, 0.85, 0, 3.42, 0.42, BLANCO, L.concrete + 1)
    baranda(f, 0, 3.7, 3.4, 0.8, 0.85, BLANCO, 0.17)
    for (const s of [-1, 1]) f.box(0.04, 0.9, 0.8, s * 1.68, 3.65, 0.42, BLANCO)
    f.win(0, 3.62, 1.05, 2.15, { c: BLANCO, trim: BLANCO, blind: 0.9, bc: '#efede6' })
    f.cornice(f.h - 0.1, BLANCO, 0.25)
  }
  {
    const f = cara(334, [-0.48, -0.877], '#e5d29c')
    f.plinth(0.25, '#b9a273', L.concrete + 1)
    f.add(arco(1.3, 2.65, 0.05, 0.5), 0.3, 0, 0.02, '#c39a5a', L.plaster + 1)
    f.add(arco(1.05, 2.5, 0.05, 0.5), 0.3, 0, 0.06, '#33261c', L.wood + 1)
    f.win(-2.2, 1, 0.8, 1.45, { c: '#4b3524', blind: 1, bc: '#54402f' })
    f.win(2.6, 1, 0.9, 1.45, { c: '#4b3524', trim: '#c39a5a', blind: 1, bc: '#54402f' })
    for (const u of [-2.2, 0.3, 2.6]) {
      f.box(0.4, 0.4, 0.05, u, 3.15, 0.03, '#c39a5a')
      f.add(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12).rotateX(Math.PI / 2), u, 3.35, 0.07, '#2b2520')
    }
    f.cornice(f.h - 0.15, '#c9a869', 0.22)
  }
  {
    const f = cara(335, [-0.7, -0.714], '#e2bd97')
    f.plinth(0.6, '#c08f5a', L.plaster + 1)
    for (const u of [-2.3, 2.3]) {
      f.win(u, 0.75, 1, 1.95, { c: BLANCO, trim: '#c99a62' })
      baranda(f, u, 0.8, 1, 0.2, 1.85, '#f4f2ea', 0.16)
      f.box(0.42, 0.24, 0.04, u, 3.1, 0.03, '#f4f2ea')
    }
    f.door(0, 1, 2.5, '#f1efe9', { glass: true, trim: '#c99a62', step: '#8a8987' })
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) f.box(0.02, 0.62, 0.015, 0, 0.2 + i * 0.22, 0.12, '#f4f2ea', 0, 0, s * 0.9)
    f.cornice(3.5, '#c99a62', 0.2)
    f.eave(f.h - 0.08, '#b9694a')
  }
  // ---- jardín tapiado y viviendas de ladrillo ----
  zona()
  {
    const f = pano([129.7, 45], [134.2, 38.1], 1.35),
      c = '#dcb49c'
    f.box(f.w, f.h + 1.2, 0.22, 0, -1.2, -0.1, c, L.plaster + 1)
    f.box(f.w, 0.3, 0.26, 0, 0, -0.1, '#b98a5c', L.plaster + 1)
    f.box(1.3, 2.05, 0.08, f.w / 2 - 0.95, 0, 0.05, '#dfe0de', METAL)
    for (const u of [-f.w / 2 + 0.2, -1.1, 1.8, f.w / 2 - 0.15]) f.box(0.32, 2.35, 0.32, u, 0, -0.1, c, L.plaster + 1)
    for (const [u, w] of [
      [-2.5, 2.5],
      [0.35, 2.6],
    ])
      baranda(f, u, 1.42, w, -0.1, 0.8, '#f1efe9')
    map.addSolid({ r: boxRing(f.x, f.z, f.w / 2, 0.2, f.ry), bottom: f.y - 1.5, top: f.y + 2.2 })
  }
  {
    const LADRILLO = '#bf8559',
      dir: P2 = [-0.855, -0.52],
      f = cara(338, dir, LADRILLO, 0.75),
      n = 4,
      b = f.w / n
    f.panel(0, 3, '#b3aa96', L.plaster + 1)
    f.box(f.w, 0.32, 1.35, 0, 2.95, 0.67, '#cbc4b4', L.concrete + 1)
    f.box(f.w, 0.05, 1.3, 0, 2.9, 0.65, '#7a4a30')
    f.panel(3.27, f.h - 3.27, LADRILLO, L.brick + 1)
    f.box(f.w, 0.22, 0.08, 0, 6.1, 0.05, BLANCO)
    for (let j = 0; j <= n; j++) {
      const u = Math.max(-f.w / 2 + 0.2, Math.min(f.w / 2 - 0.2, -f.w / 2 + j * b))
      f.cyl(0.15, 0.15, 3, u, -0.05, 1.15, '#8f9290', L.concrete + 1, 9)
      f.box(0.42, f.h - 3.27, 0.28, u, 3.27, 0.12, LADRILLO, L.brick + 1)
    }
    for (let j = 0; j < n; j++) {
      const u = -f.w / 2 + (j + 0.5) * b
      f.door(u + 0.5, 0.95, 2.3, '#f1efe9', { trim: '#cfcabd' })
      f.win(u - 1.35, 1.05, 1.1, 1.15, { c: '#4a4f55', bars: true })
      f.box(1.1, 0.75, 0.45, u - 1.2, 0, 0.3, '#e9e7e1', L.concrete + 1)
      f.box(1.5, 0.12, 0.8, u + 0.5, 0, 0.45, '#e9e7e1', L.concrete + 1)
      for (const y of [3.4, 6.35]) {
        const largo = y > 5 ? 2.5 : 1.5
        f.win(u - 0.85, y, 1.2, 2.05, { c: BLANCO, blind: rnd(j + y) * 0.7, bc: '#f1efe9' })
        f.win(u + 1.05, y + 0.75, 1.2, 1.25, { c: BLANCO, trim: '#d8cfba', blind: 0.3 + rnd(j * 3 + y) * 0.6, bc: '#f1efe9' })
        f.box(largo, 0.2, 0.95, u - 0.85, y - 0.2, 0.5, BLANCO, L.concrete + 1)
        baranda(f, u - 0.85, y + 0.06, largo, 0.94, 0.85, BLANCO, 0.19)
        for (const s of [-1, 1]) f.box(0.04, 0.05, 0.9, u - 0.85 + (s * largo) / 2, y + 0.9, 0.5, BLANCO)
      }
    }
    f.eave(f.h - 0.1, '#8f8a80')
    // testero de chapa acanalada, en las dos crujías
    for (const i of [338, 339]) {
      const q = cara(i, [-0.6, 0.8], '#ead7a4')
      MUROS[i] = { c: i === 338 ? '#ead7a4' : '#c99a72', s: 0.1, n: [q.nx, q.nz], todo: true }
      q.panel(0, q.h, '#ead7a4', L.plaster + 1)
      for (let u = -q.w / 2 + 0.15; u < q.w / 2; u += 0.36) q.box(0.13, q.h, 0.05, u, 0, 0.05, '#dcc78f', METAL)
      q.box(q.w, 0.14, 0.16, 0, q.h - 0.1, 0.05, '#b9a273', METAL)
    }
  }
  // ---- tapia de piedra con pilastras y copas, frente a Cal Mau ----
  zona()
  {
    const pie: P2[] = []
    for (let x = 67; x <= 95; x += 4) {
      const z = 42 + (x - 62) * 0.25,
        r = map.nearestRoad(x, z),
        l = Math.hypot(P.nx, P.nz),
        k = r.w / 2 + 2.1
      // la vía se ajusta a su vértice más próximo: dos pasos seguidos pueden dar el mismo
      const q: P2 = [r.x - (P.nx / l) * k, r.z - (P.nz / l) * k],
        u = pie[pie.length - 1]
      if (!u || Math.hypot(q[0] - u[0], q[1] - u[1]) > 1) pie.push(q)
    }
    for (let i = 0; i + 1 < pie.length; i++) {
      const f = pano(pie[i + 1], pie[i], 3),
        portal = i === 2
      f.box(f.w + 0.05, f.h + 1.5, 0.4, 0, -1.5, -0.2, '#c9b58c', L.stone + 1)
      f.box(f.w + 0.05, 0.55, 0.46, 0, 0, -0.2, '#a59a84', L.concrete + 1)
      f.box(f.w + 0.08, 0.14, 0.52, 0, f.h, -0.2, '#a9744f', L.brick + 1)
      if (portal) {
        f.shutter(-0.5, 2, 2.3, '#c3b795')
        f.box(3, 0.4, 0.16, -0.5, 2.6, 0.05, '#c9b88e', L.plaster + 1)
      }
      f.box(0.5, f.h + 0.5, 0.52, -f.w / 2, 0, -0.18, '#b98a5c', L.brick + 1)
      f.cyl(0.24, 0.12, 0.28, -f.w / 2, f.h + 0.5, -0.18, '#a59a84', L.concrete + 1, 10)
      map.addSolid({ r: boxRing(f.x - f.nx * 0.2, f.z - f.nz * 0.2, f.w / 2, 0.22, f.ry), bottom: f.y - 2, top: f.y + f.h })
    }
  }
}
