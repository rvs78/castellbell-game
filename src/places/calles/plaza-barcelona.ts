/** Rotonda del Jackpot, parque de la plaça de Barcelona y edificios que los rodean, según las fotografías del autor. */
import * as THREE from 'three'
import { WorldMap, boxRing, inPoly, rnd } from '../../world/map'
import { Geo } from '../../world/geo'
import { L, GLASS, METAL, SMOOTH, solid } from '../../world/surface'
import { PARQUE, ROTONDA, frente } from '../ajustes'
import { SQUARES, petancaY, type Seat } from '../exterior'
import { FONT, Rotulos, Fachada, mesa, silla } from '../fachada'
import { utiles } from '../suelo'
import type { Obra } from './comun'

const BLANCO = '#e9e7e0',
  TEJA = '#a9573a'

/** Columna estriada de hormigón. */
const COLUMNA = (() => {
  const s = new THREE.Shape()
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      r = i % 2 ? 0.245 : 0.3
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0)
  }
  return new THREE.ExtrudeGeometry(s, { depth: 3.7, bevelEnabled: false }).rotateX(-Math.PI / 2)
})()

export function plazaBarcelona(o: Obra) {
  const { map, zona, t, paint, cara } = o,
    zonaActual = () => o.g
  let g = zonaActual()
  const otra = () => {
    zona()
    g = zonaActual()
  }
  const { Y, M, punto, tri, franja, pinta, choque, poste, disc, banco, papelera, farola, verde, contenedor, valla } = utiles(
    map,
    zonaActual,
    t,
    paint,
  )

  // ---- calzada de la rotonda: asfalto continuo que tapa los bordes de cada ramal ----
  const { x: X, z: Z, r: R } = ROTONDA,
    disco = new Geo(),
    gris = new THREE.Color('#77767a'),
    RO = R + 3.42
  {
    const c = punto(disco, X, Y(X, Z) + 0.1, Z, gris, L.asphalt + 1)
    let prev: number[] = []
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2,
        fila = [2.4, 4.8, 7.2, RO].map(r => {
          const x = X + Math.cos(a) * r,
            z = Z + Math.sin(a) * r
          return punto(disco, x, Y(x, z) + 0.1, z, gris, L.asphalt + 1)
        })
      if (i) {
        tri(disco, c, prev[0], fila[0])
        for (let k = 0; k < 3; k++) {
          tri(disco, prev[k], prev[k + 1], fila[k])
          tri(disco, fila[k], prev[k + 1], fila[k + 1])
        }
      }
      prev = fila
    }
  }
  const mat = solid.clone()
  mat.onBeforeCompile = solid.onBeforeCompile
  mat.customProgramCacheKey = solid.customProgramCacheKey
  mat.polygonOffset = true
  mat.polygonOffsetFactor = -5
  mat.polygonOffsetUnits = -10
  const suelo = new THREE.Mesh(disco.build(), mat)
  suelo.receiveShadow = true
  suelo.renderOrder = 1
  // isleta central montable, de adoquín oscuro con corona discontinua
  g.layer = L.granite + 1
  g.add(
    new THREE.SphereGeometry(9.2, 24, 3, 0, Math.PI * 2, 0, 0.27).translate(0, -8.87, 0),
    '#6d6c6e',
    new THREE.Matrix4().makeTranslation(X, Y(X, Z) + 0.02, Z),
  )
  g.layer = 0
  const arco = (r: number, a0: number, a1: number, w: number, trozo: number, hueco: number) => {
    for (let a = a0; a < a1 - 0.01; a += (trozo + hueco) / r) {
      const b = Math.min(a1, a + trozo / r),
        m = Math.max(1, Math.round(((b - a) * r) / 1.2))
      for (let k = 0; k < m; k++) {
        const p = a + ((b - a) * k) / m,
          q = a + ((b - a) * (k + 1)) / m
        pinta(X + Math.cos(p) * r, Z + Math.sin(p) * r, X + Math.cos(q) * r, Z + Math.sin(q) * r, w)
      }
    }
  }
  arco(2.75, 0, Math.PI * 2, 0.22, 0.75, 0.6)
  // ramales: dirección de salida, medio ancho angular y si lleva isleta pintada
  const ramales = [
    { a: Math.atan2(-4.7, -7.9), isla: 1 },
    { a: Math.atan2(-9.2, 5.6), isla: 0 },
    { a: Math.atan2(1.1, 9.8), isla: 1 },
    { a: Math.atan2(8, -5), isla: 1 },
  ].sort((p, q) => p.a - q.a)
  ramales.forEach((r, i) => {
    const n = ramales[(i + 1) % ramales.length],
      b = n.a + (i === ramales.length - 1 ? Math.PI * 2 : 0)
    arco(RO - 0.2, r.a + 0.4, b - 0.4, 0.12, 1.2, 0)
    const dx = Math.cos(r.a),
      dz = Math.sin(r.a),
      P = (d: number, s: number): [number, number] => [X + dx * d + dz * s, Z + dz * d - dx * s],
      L2 = (a: [number, number], c: [number, number], w: number) => pinta(...a, ...c, w)
    // línea de ceda el paso en el carril de entrada (derecha de quien llega) y triángulo
    for (let s = 0.5; s < 3; s += 0.95) L2(P(RO + 0.1, s), P(RO + 0.1, s + 0.55), 0.32)
    if (r.isla) {
      L2(P(RO + 3.6, 1.35), P(RO + 3.6, 2.45), 0.16)
      L2(P(RO + 3.6, 1.35), P(RO + 1.6, 1.9), 0.16)
      L2(P(RO + 3.6, 2.45), P(RO + 1.6, 1.9), 0.16)
      L2(P(RO + 0.4, 0.55), P(RO + 9, -0.05), 0.13)
      L2(P(RO + 0.4, -0.75), P(RO + 9, -0.05), 0.13)
      L2(P(RO + 4.4, -0.06), P(RO + 6.6, -0.05), 0.42)
      L2(P(RO + 6.6, -0.05), P(RO + 8.4, -0.05), 0.22)
      L2(P(RO + 0.4, -0.75), P(RO + 0.4, 0.55), 0.13)
      for (const d of [1.2, 2.2, 3.2]) L2(P(RO + d, 0.5 - d * 0.1), P(RO + d + 0.55, -0.65 + d * 0.12), 0.22)
    }
  })
  // paso de peatones delante del bar y rayado a la salida hacia la Bauma
  {
    const nx = 0.311,
      nz = -0.95,
      ux = 0.95,
      uz = 0.311
    map.pasos.push({ x: 135.4 + nx * 7.2, z: -4.4 + nz * 7.2, nx, nz, l: 3.2 })
    for (let k = 0; k < 7; k++) {
      const x = 135.4 + nx * (4.5 + k * 0.9),
        z = -4.4 + nz * (4.5 + k * 0.9)
      pinta(x - ux * 1.6, z - uz * 1.6, x + ux * 1.6, z + uz * 1.6, 0.48)
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = 171.5 + i * 1.88,
      z = 1.9 + i * 0.73
    pinta(x - 0.35, z - 0.55, x + 0.55, z + 0.55, 0.3)
  }

  // ---- señales ----
  const ceda = (x: number, z: number, nx: number, nz: number) => {
    const f = M(x, z, nx, nz)
    poste(f, 0, 3)
    for (const [r, c, v] of [
      [0.46, '#c5262c', 0.05],
      [0.3, '#f4f2ec', 0.066],
    ] as const)
      f.add(new THREE.CylinderGeometry(r, r, 0.02, 3).rotateX(Math.PI / 2), 0, 2.72, v, c, SMOOTH)
    disc(f, 2.05, 0.33, '#f2f1ec')
    disc(f, 2.05, 0.3, '#1c55a3', 0.06)
    f.text('rotonda', 128, 0.52, 0.52, 0, 2.05, 0.085, (k, W) => {
      k.strokeStyle = '#fff'
      k.fillStyle = '#fff'
      k.lineWidth = 11
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094
        k.beginPath()
        k.arc(W / 2, W / 2, 34, a, a + 1.45)
        k.stroke()
        k.save()
        k.translate(W / 2 + Math.cos(a + 1.55) * 34, W / 2 + Math.sin(a + 1.55) * 34)
        k.rotate(a + 1.55)
        k.beginPath()
        k.moveTo(-15, -6)
        k.lineTo(15, -6)
        k.lineTo(0, 17)
        k.fill()
        k.restore()
      }
    })
    choque(x, z, 0.06, 0.06, 0, 2.5)
  }
  ceda(140.6, -8.4, -0.93, -0.37)
  ceda(147.3, 6.9, -0.55, 0.84)
  ceda(162.4, 2.5, 0.97, 0.2)
  ceda(159.7, -14.2, 0.52, -0.85)
  {
    // panel de direcciones en la isleta de la avinguda: por detrás es gris, como en la foto
    const f = M(
      X + Math.cos(ramales.find(r => r.a < -2)!.a) * (RO + 3.4),
      Z + Math.sin(ramales.find(r => r.a < -2)!.a) * (RO + 3.4),
      0.93,
      0.37,
    )
    f.box(1.5, 0.3, 0.8, 0, -0.14, 0, '#b9b3a6', L.concrete + 1)
    f.cyl(0.06, 0.06, 4.4, 0, 0, 0, '#c6cacc', METAL, 10)
    disc(f, 2, 0.34, '#a5a9aa', -0.05)
    disc(f, 2, 0.33, '#1c55a3', 0.05)
    ;['Manresa', 'Monistrol', 'La Bauma', 'El Burés', 'El Vilar', 'Ajuntament', 'Piscina'].forEach((s, i) => {
      const y = 4.2 - i * 0.265
      f.box(1.7, 0.24, 0.05, 0, y - 0.12, 0, '#9ea2a3', METAL)
      f.text('dirp' + i, 420, 1.62, 0.21, 0, y, 0.032, (k, W, H) => {
        k.fillStyle = i < 2 ? '#1f5fae' : '#eceeec'
        k.fillRect(0, 0, W, H)
        k.fillStyle = i < 2 ? '#fff' : '#23272e'
        k.font = `600 40px ${FONT}`
        k.fillText(s, W / 2, H / 2 + 2)
      })
    })
    choque(f.x, f.z, 0.5, 0.25, f.ry, 1)
  }

  // ---- parque ----
  otra()
  const n = PARQUE.length / 2,
    V = (i: number): [number, number] => [PARQUE[(i % n) * 2], PARQUE[(i % n) * 2 + 1]],
    [cx, cz] = [177, -12]
  {
    const tierra = ['#c6ab7e', '#bfa67c', '#cbb288'].map(c => new THREE.Color(c)),
      borde: [number, number][] = []
    for (let i = 0; i < n; i++) {
      const [a, b] = V(i),
        [c, d] = V(i + 1),
        m = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.5))
      for (let k = 0; k < m; k++) borde.push([a + ((c - a) * k) / m, b + ((d - b) * k) / m])
    }
    const K = 9,
      c0 = punto(g, cx, Y(cx, cz) + 0.06, cz, tierra[0], L.gravel + 1),
      filas = borde.map(([x, z], i) =>
        Array.from({ length: K }, (_, k) => {
          const q = (k + 1) / K,
            a = cx + (x - cx) * q,
            b = cz + (z - cz) * q
          return punto(g, a, Y(a, b) + 0.06, b, tierra[(i + k * 2) % 3], L.gravel + 1)
        }),
      )
    filas.forEach((f, i) => {
      const h = filas[(i + 1) % filas.length]
      tri(g, c0, f[0], h[0])
      for (let k = 0; k < K - 1; k++) {
        tri(g, f[k], f[k + 1], h[k])
        tri(g, h[k], f[k + 1], h[k + 1])
      }
    })
  }
  // muro bajo con albardilla; se abre junto a la rotonda, arriba y hacia el bonÀrea
  const abierto = (x: number, z: number) =>
    [
      [161, -10.6],
      [178.5, -24],
      [194.6, 0],
    ].some(([a, b]) => Math.hypot(a - x, b - z) < 1.7)
  for (let i = 0; i < n; i++) {
    const [ax, az] = V(i),
      [bx, bz] = V(i + 1),
      l = Math.hypot(bx - ax, bz - az),
      m = Math.max(1, Math.round(l / 1.6)),
      sur = i < 3
    for (let k = 0; k < m; k++) {
      const x = ax + ((bx - ax) * (k + 0.5)) / m,
        z = az + ((bz - az) * (k + 0.5)) / m
      if (abierto(x, z)) continue
      const f = M(x, z, bz - az, -(bx - ax)),
        a = Y(ax + ((bx - ax) * k) / m, az + ((bz - az) * k) / m),
        b = Y(ax + ((bx - ax) * (k + 1)) / m, az + ((bz - az) * (k + 1)) / m),
        rz = Math.atan2(b - a, l / m) * (f.nz * (bx - ax) - f.nx * (bz - az) > 0 ? 1 : -1),
        w = l / m + 0.03
      f.box(w, 1.15, 0.26, 0, -0.6, 0, sur ? '#d8c9b8' : '#c2937f', L.plaster + 1, 0, rz)
      f.box(w, 0.09, 0.4, 0, 0.55, 0, '#bdb8ad', L.granite + 1, 0, rz)
      choque(x, z, w / 2, 0.2, f.ry, 0.9)
      if (sur) {
        // barandilla con paños claros entre columnas
        for (const y of [0.72, 1.32]) f.box(w, 0.045, 0.045, 0, y, 0, '#b9bec0', METAL, 0, rz)
        f.box(0.05, 0.75, 0.05, -w / 2, 0.6, 0, '#b9bec0', METAL)
        f.box(w - 0.16, 0.5, 0.025, 0, 0.78, 0, '#dcd9cf', SMOOTH, 0, rz)
      }
    }
  }
  {
    const [ax, az] = V(2),
      [bx, bz] = V(3),
      l = Math.hypot(bx - ax, bz - az),
      ux = (bx - ax) / l,
      uz = (bz - az) / l
    for (let k = 0; k < 10; k++) {
      const d = -2.6 + k * 2.95,
        x = ax + ux * d + uz * 0.62,
        z = az + uz * d - ux * 0.62,
        y = Y(x, z)
      g.layer = L.concrete + 1
      g.add(COLUMNA, '#a59f8b', new THREE.Matrix4().makeTranslation(x, y, z))
      g.layer = 0
      choque(x, z, 0.3, 0.3, 0, 3.7)
    }
    // acera de Sant Jeroni con bolardos negros
    const fuera = (d: number, v: number): [number, number] => [ax + ux * d - uz * v, az + uz * d + ux * v]
    franja(g, ...fuera(-3, 1.02), ...fuera(l + 0.2, 1.02), 1.75, 0.07, '#c3b9a8', L.panot + 1)
    franja(g, ...fuera(-3, 1.96), ...fuera(l + 0.2, 1.96), 0.18, 0.1, '#a8a49b', L.granite + 1)
    for (let d = -1; d < l; d += 2.3) {
      const [x, z] = fuera(d, 1.6),
        f = M(x, z, 0, 1)
      f.cyl(0.055, 0.065, 0.85, 0, 0, 0, '#1c1d1f', METAL, 8)
      f.cyl(0.06, 0.06, 0.05, 0, 0.66, 0, '#d9d9d5', 0, 8)
      choque(x, z, 0.06, 0.06, 0, 0.9)
    }
    const [ex, ez] = fuera(15, 1.35),
      e = M(ex, ez, 0.9, 0.43)
    poste(e, 0, 2.9)
    e.add(new THREE.SphereGeometry(0.42, 16, 8, 0, 6.3, 0, 1).rotateX(Math.PI / 2).translate(0, 0, -0.25), 0, 2.75, 0.06, '#b9c8d2', METAL)
    e.add(new THREE.TorusGeometry(0.36, 0.04, 6, 20), 0, 2.75, 0.05, '#c9482f')
  }
  // pista de petanca con bordillo de hormigón
  {
    const P = SQUARES.barcelona,
      y = petancaY(map, P),
      f = new Fachada(g, t, P.x, y, P.z, Math.sin(P.a), Math.cos(P.a)),
      H = '#aaa598'
    f.box(5, 2, 14, 0, -1.94, 0, '#d9c08e', L.gravel + 1)
    for (const s of [-1, 1]) {
      f.box(0.22, 2, 14.4, s * 2.6, -1.84, 0, H, L.concrete + 1)
      f.box(5.4, 2, 0.22, 0, -1.84, s * 7.1, H, L.concrete + 1)
    }
    // el suelo de la pista es plano: por debajo de ella manda su cota
    const antes = map.llano
    map.llano = (x, z) => {
      const dx = x - P.x,
        dz = z - P.z,
        c = Math.cos(P.a),
        s = Math.sin(P.a),
        u = dx * c - dz * s,
        v = dx * s + dz * c
      return Math.abs(u) < 2.7 && Math.abs(v) < 7.2 ? y + 0.06 : antes(x, z)
    }
  }
  // bancos, papeleras, farolas blancas y plátanos
  for (const [x, z, a] of [
    [171.6, -16.2, 1.3],
    [174.6, -17.4, 1.3],
    [183.2, -17.6, 0.2],
    [187, -14.6, -0.5],
    [190.6, -6.2, -1.5],
    [168, -13.2, 1.7],
  ])
    banco(x, z, a)
  papelera(173.2, -16.4)
  papelera(185, -16.6)
  papelera(191, -9)
  farola(166.2, -10, 0.4)
  farola(170.4, -20.6, 2.4)
  farola(181, -14.2, 0.3)
  farola(191.8, -13.4, -1.2)
  farola(188.2, -2.4, 0)
  // plátanos colocados a mano: conservan su sitio aunque el tronco ya sea un obstáculo
  const fijos = (map.orto.fijos ??= new Set<number>()),
    arboles = [
      [165, -13.4, 24],
      [168.4, -17.8, 27],
      [173.2, -20.8, 26],
      [179.4, -20.6, 28],
      [185.6, -18.6, 26],
      [190.2, -15.2, 25],
      [192, -10.4, 24],
      [191.4, -2, 25],
      [169.6, -9.4, 23],
    ]
  {
    const T = map.orto.trees,
      q: number[] = []
    for (let i = 0; i < T.length; i += 3) if (!inPoly(PARQUE, T[i], T[i + 1])) q.push(T[i], T[i + 1], T[i + 2])
    T.length = 0
    for (const v of q) T.push(v)
  }
  for (const [x, z, k] of arboles) {
    fijos.add(x)
    map.orto.trees.push(x, z, k)
    const f = M(x, z, 0, 1)
    f.add(new THREE.TorusGeometry(0.75, 0.05, 5, 18).rotateX(Math.PI / 2), 0, 0.08, 0, '#8d8778', L.concrete + 1)
    choque(x, z, 0.16, 0.16, 0, 3)
  }
  // matas de hierba en los alcorques y al pie del muro
  for (let i = 0; i < 28; i++) {
    const a = rnd(i * 3.1) * 6.28,
      r = 3 + rnd(i * 7.3) * 9,
      x = cx - 4 + Math.cos(a) * r,
      z = cz + Math.sin(a) * r * 0.6
    if (!inPoly(PARQUE, x, z) || map.llano(x, z) !== null) continue
    const f = M(x, z, 0, 1)
    for (let k = 0; k < 4; k++)
      f.add(
        new THREE.ConeGeometry(0.05, 0.14 + rnd(i + k) * 0.1, 4),
        (rnd(i * 2 + k) - 0.5) * 0.5,
        0.1,
        (rnd(i * 5 + k) - 0.5) * 0.5,
        ['#7f8f4e', '#93a05c', '#6f8145'][k % 3],
      )
  }
  {
    // tina de flores y bolardos de color junto a la rotonda
    const f = M(163.8, -5.9, 0, 1)
    f.cyl(0.6, 0.52, 0.5, 0, 0, 0, '#6b4f3a', L.wood + 1, 14)
    for (let i = 0; i < 12; i++)
      f.add(
        new THREE.IcosahedronGeometry(0.17, 0),
        Math.cos(i * 2.4) * 0.36,
        0.55 + rnd(i) * 0.14,
        Math.sin(i * 2.4) * 0.36,
        i % 4 ? '#5f7a3c' : '#c9b45a',
        L.forest + 1,
      )
    choque(163.8, -5.9, 0.6, 0.6, 0, 0.9)
  }
  verde(165.6, -5.3)

  // ---- parterre florido delante de la casa de ladrillo ----
  const mata = (x: number, z: number, r: number, i: number) => {
    const f = M(x, z, 0, 1)
    for (let k = 0; k < 5; k++)
      f.add(
        new THREE.IcosahedronGeometry(r * (0.62 + rnd(i * 4 + k) * 0.4), 1),
        (rnd(i + k) - 0.5) * 1,
        r * (0.35 + k * 0.22),
        (rnd(i * 2 + k) - 0.5) * 0.9,
        ['#3f5a30', '#4c6838', '#5b7741'][(i + k) % 3],
        L.forest + 1,
      )
    for (let k = 0; k < 11; k++) {
      const a = rnd(i * 9 + k) * 6.28,
        q = rnd(k * 3 + i)
      f.add(
        new THREE.IcosahedronGeometry(0.05 + rnd(k + i) * 0.035, 0),
        Math.cos(a) * r * (1.2 - q * 0.5),
        r * (0.5 + q * 0.95),
        Math.sin(a) * r * (1.15 - q * 0.5),
        k % 3 ? '#efe9dc' : '#dcc3b4',
      )
    }
    choque(x, z, 0.6, 0.6, 0, 0.9)
  }
  const seto = [
    [146.2, 13.6],
    [147, 12.2],
    [147.9, 10.9],
    [149, 9.6],
    [150.4, 8.6],
    [153.6, 6.9],
    [155, 6.5],
    [156.4, 6.2],
    [157.8, 5.8],
    [161.4, 5],
    [162.8, 4.7],
    [164.2, 4.5],
  ]
  seto.forEach(([x, z], i) => mata(x, z, 0.62 + rnd(i) * 0.16, i))
  for (const [x, z, k] of [
    [152, 7.4, 25],
    [159.6, 5.2, 24],
    [166.4, 3.7, 24],
    [173.4, 6.4 - 1.9, 23],
    [145.4, 15.4, 24],
  ]) {
    fijos.add(x)
    map.orto.trees.push(x, z, k)
    choque(x, z, 0.16, 0.16, 0, 3)
  }

  // ---- lado oeste del bar: muro de piedra con hiedra, contenedores y valla amarilla ----
  {
    const [ax, az, bx, bz] = [119.6, -9.5, 104.9, -14.4],
      l = Math.hypot(bx - ax, bz - az),
      ux = (bx - ax) / l,
      uz = (bz - az) / l,
      n = 8
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) * l) / n,
        f = M(ax + ux * d, az + uz * d, 0.316, -0.949)
      f.box(l / n + 0.02, 3.2, 0.3, 0, -1, 0, '#a2988a', L.rubble + 1)
      f.box(l / n + 0.04, 0.1, 0.42, 0, 2.2, 0, '#bdb8ad', L.granite + 1)
      if (i > 4) f.box(l / n, 0.6, 0.12, 0, 2.3, 0, '#a5523a', L.brick + 1)
      choque(f.x, f.z, l / n / 2, 0.2, f.ry, 2.4)
      if (i < 4)
        for (let k = 0; k < 7; k++)
          f.add(
            new THREE.IcosahedronGeometry(0.42 + rnd(i * 7 + k) * 0.3, 1).scale(1, 1.1, 0.55),
            ((rnd(i * 5 + k) - 0.5) * l) / n,
            1.25 + rnd(i * 3 + k * 2) * 1.35,
            0.16,
            ['#3f5a30', '#567038', '#48622f'][(i + k) % 3],
            L.forest + 1,
          )
    }
    // cuatro contenedores de tapa de color, con reflectante
    ;[
      ['#1f4fa8', 0],
      ['#4a4f52', 1],
      ['#1f4fa8', 2],
      ['#d9a928', 3],
    ].forEach(([c, i]) => {
      const d = 3.4 + +i * 1.75
      contenedor(ax + ux * d + 0.316 * 1.45, az + uz * d - 0.949 * 1.45, 0.316, -0.949, c as string)
    })
    valla(118.2, -12.6, 0.316, -0.949, 0.9)
  }

  edificios(map, otra, cara, t, () => g)
  o.group.add(suelo)

  function edificios(map: WorldMap, otra: () => void, cara: Obra['cara'], t: Rotulos, G: () => Geo) {
    /** Mirador curvo acristalado. */
    const mirador = (f: Fachada, u: number, y: number, w: number, h = 2.3) => {
      const c = (r: number, hh: number, col: string, yy: number, lay = 0) =>
        f.add(
          new THREE.CylinderGeometry(1, 1, hh, 10, 1, false, -Math.PI / 2, Math.PI).scale((w / 2) * r, 1, 0.7 * r),
          u,
          yy + hh / 2,
          0,
          col,
          lay,
        )
      c(1.06, 0.16, '#b8ada0', y - 0.16, L.concrete + 1)
      c(1, 0.75, '#aba094', y, L.plaster + 1)
      c(0.97, h - 0.95, '#1a2228', y + 0.75, GLASS)
      c(1.02, 0.2, BLANCO, y + h - 0.2, SMOOTH)
      c(1.02, 0.08, BLANCO, y + 0.72, SMOOTH)
      for (let i = 0; i <= 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        f.box(0.07, h - 0.9, 0.07, u + (Math.sin(a) * w) / 2, y + 0.75, Math.cos(a) * 0.7, BLANCO, SMOOTH)
      }
    }
    const garaje = (f: Fachada, u: number, w = 2.6, c = '#dedbd2') => {
      f.box(w + 0.24, 2.55, 0.06, u, 0, 0.03, '#8f877c')
      f.shutter(u, w, 2.3, c)
    }
    // Bloque gris de miradores (381, 383, 382)
    otra()
    for (const [i, nx, nz, plan] of [
      [381, -0.7, 0.71, 'mgb'],
      [383, -0.96, 0.29, 'bm'],
      [382, -0.98, 0.21, 'mb'],
    ] as const) {
      const f = cara(i, [nx, nz], '#a89b8d'),
        w = f.w,
        k = plan.length
      f.panel(0, 3, '#93877a', L.concrete + 1)
      f.box(w, 0.16, 0.22, 0, 2.98, 0.1, '#b8ada0', L.concrete + 1)
      f.box(w, 0.12, 0.16, 0, 6.05, 0.07, '#b8ada0', L.concrete + 1)
      ;[...plan].forEach((p, j) => {
        const u = -w / 2 + ((j + 0.5) * w) / k
        for (const y of [3.2, 6.25]) {
          if (p === 'm') mirador(f, u, y, Math.min(3, w / k - 0.3))
          else if (p === 'b') {
            f.balcony(u, y, Math.min(2.2, w / k - 0.2), 0.75, '#b8ada0', { style: 'fina', paso: 0.21, rail: '#5b5f62' })
            f.win(u, y, 1.4, 2.1, { c: BLANCO, blind: y > 5 ? 0.35 : 0, bc: '#e6e2d6' })
          } else f.win(u, y + 0.9, 1.7, 1.25, { c: BLANCO, trim: '#bdb2a4', sill: '#bdb2a4', blind: 0.3, bc: '#e6e2d6' })
        }
      })
      if (i === 383) {
        f.box(w - 0.5, 2.45, 0.06, 0, 0.12, 0.05, '#17191b', GLASS)
        for (const u of [-1.6, 0, 1.6]) f.box(0.07, 2.4, 0.1, u, 0.12, 0.06, '#3a3d40', METAL)
        f.box(w - 0.3, 0.55, 0.16, 0, 2.5, 0.1, '#262424', SMOOTH)
        f.text('babia', 512, 3, 0.62, -0.7, 2.78, 0.19, (c, W, H) => {
          c.fillStyle = '#f1efe8'
          c.font = `700 100px ${FONT}`
          c.fillText('Babià', W / 2, H / 2 + 4)
        })
      } else
        for (let j = 0; j < Math.round(w / 3.3); j++)
          garaje(f, -w / 2 + ((j + 0.5) * w) / Math.round(w / 3.3), 2.4, j ? '#b9bdbe' : '#dedbd2')
      f.eave(f.h - 0.12, TEJA)
      f.pipe(w / 2 - 0.15, f.h - 0.2, '#8b9093')
    }
    // bonÀrea: bajo oscuro acristalado y paño liso encima
    {
      const f = cara(385, [-0.98, 0.19], '#a99c8e'),
        w = f.w
      f.panel(0, 3.3, '#8f8375', L.concrete + 1)
      f.box(w - 1, 2.6, 0.06, 0, 0.1, 0.06, '#141a1c', GLASS)
      f.box(1.7, 2.45, 0.05, 0, 0.1, 0.1, '#1c2426', GLASS)
      for (const u of [-3, -1.85, -0.88, 0, 0.88, 1.85, 3]) f.box(0.06, 2.55, 0.08, u, 0.1, 0.1, '#c9ccce', METAL)
      f.box(w - 0.7, 0.75, 0.2, 0, 2.6, 0.1, '#22262a', SMOOTH)
      f.text('bonarea', 640, 3.6, 0.7, 0, 2.97, 0.21, (c, W, H) => {
        c.fillStyle = '#f4f3ee'
        c.font = `700 104px ${FONT}`
        c.fillText('bonÀrea', W / 2, H / 2 + 6)
      })
      for (const u of [-2.4, 2.4]) {
        f.box(1.5, 0.5, 0.02, u, 1, 0.12, '#2f7d52')
        f.box(1.5, 0.06, 0.02, u, 1.55, 0.12, '#e3b23a')
      }
      for (let i = 0; i < 4; i++) f.box(0.55, 0.85, 0.8, 3.1, 0.08, 0.7 + i * 0.2, '#aab2b8', METAL)
      f.box(w, 0.22, 0.22, 0, f.h - 0.2, 0.08, '#b8ada0', L.concrete + 1)
    }
    // casa blanca de la esquina: galería, balcón corrido y celosía
    {
      const f = cara(387, [-0.93, 0.37], '#eceae2'),
        e = frente(map, 387, [-0.46, 0.89]),
        s = new Fachada(G(), t, e.x, f.y, e.z, e.nx, e.nz, e.w, f.h)
      f.panel(0, 0.7, '#b8a088', L.rubble + 1)
      for (let a = 0; a < 7; a++)
        for (let b = 0; b < 2; b++) f.box(0.24, 0.24, 0.03, -0.9 + a * 0.3, 1.75 + b * 0.32, 0.05, (a + b) % 2 ? '#2b2e2f' : '#cfcac0')
      f.balcony(0, 3.1, f.w, 0.9, '#d7d2c6', { style: 'fina', paso: 0.21, rail: '#5a6064' })
      f.win(-1, 3.1, 1.2, 2.1, { c: '#4b3524', trim: '#d9d2c0', blind: 0.3 })
      f.win(1.2, 4, 1.1, 1.2, { c: BLANCO, trim: '#d9d2c0' })
      f.eave(f.h - 0.1, TEJA)
      s.panel(0, 0.7, '#b8a088', L.rubble + 1)
      s.shutter(-0.6, 2, 2.3, '#8f9396')
      s.balcony(0, 3.1, s.w, 0.9, '#d7d2c6', { style: 'fina', paso: 0.21, rail: '#5a6064' })
      s.win(0, 3.1, 1.3, 2.1, { c: '#4b3524', blind: 0.5 })
      s.eave(s.h - 0.1, TEJA)
    }

    // Casa beige de la esquina de la avinguda (408): paño ciego a un lado y balcones que doblan la esquina
    otra()
    {
      const f = cara(408, [-0.33, 0.94], '#b49a79'),
        e = frente(map, 408, [0.19, 0.98]),
        s = new Fachada(G(), t, e.x, f.y, e.z, e.nx, e.nz, e.w, f.h),
        w = f.w
      f.panel(0, 3, '#a78d6e', L.plaster + 1)
      for (const y of [4, 7]) {
        f.win(-w / 2 + 1.5, y, 1.1, 1.2, { c: '#6a5a48', trim: '#a48a6a', blind: 0.8, bc: '#8a7a66' })
        f.win(-0.6, y, 1.2, 1.25, { c: '#6a5a48', trim: '#a48a6a', blind: 0.6, bc: '#8a7a66' })
      }
      for (const y of [3.35, 6.4]) {
        f.balcony(w / 4 + 0.45, y, w / 2 - 0.9, 1, '#bfa384', { style: 'fina', paso: 0.21, rail: '#d9d3c6' })
        f.win(w / 4 - 0.6, y, 1.3, 2.1, { c: '#6a5a48', blind: 0.4, bc: '#8a7a66' })
        f.win(w / 4 + 1.5, y, 1.5, 2.1, { c: BLANCO, blind: 0.3, bc: BLANCO })
        s.balcony(-0.1, y, s.w + 0.3, 1, '#bfa384', { style: 'fina', paso: 0.21, rail: '#d9d3c6' })
        s.win(0, y, 1.7, 2.1, { c: '#6a5a48', blind: 0.5, bc: '#8a7a66' })
      }
      f.box(w - 1, 2.5, 0.06, 0.2, 0.1, 0.05, '#1a1d1f', GLASS)
      for (let u = -w / 2 + 0.8; u < w / 2; u += 1.9) f.box(0.12, 2.5, 0.1, u, 0.1, 0.06, '#4a4f55', METAL)
      f.box(w - 0.8, 0.45, 0.18, 0.2, 2.62, 0.1, '#2b2f36', SMOOTH)
      s.box(s.w - 0.5, 2.5, 0.06, 0, 0.1, 0.05, '#1a1d1f', GLASS)
      s.box(s.w - 0.3, 0.45, 0.18, 0, 2.62, 0.1, '#2b2f36', SMOOTH)
      for (const q of [f, s]) q.eave(q.h - 0.1, TEJA)
      f.pipe(-w / 2 + 0.3, f.h, '#7a4a38')
    }
    // Casitas blancas detrás de la plaza y casa roja
    {
      const f = cara(409, [0.67, 0.74], '#ece9e0'),
        w = f.w
      for (const u of [-w / 3.2, 0, w / 3.2]) f.win(u, u ? 0.9 : 0, 1.1, u ? 1.5 : 2.3, { arch: 0.9, trim: '#d8d2c4', c: '#5b4030' })
      f.eave(f.h - 0.1, TEJA)
      f.plinth(0.5, '#b8a088', L.rubble + 1)
    }
    {
      const f = cara(399, [-0.13, 0.99], '#e8e4d8')
      f.plinth(0.5, '#a59a88')
      garaje(f, -1.9, 2.6, '#cfcabd')
      f.door(1, 0.95, 2.15, '#6a4329', { trim: '#d8cfba' })
      f.win(2.9, 1, 1, 1.2, { bars: true, trim: '#d8cfba' })
      f.cornice(f.h - 0.05, '#dcd6c8', 0.25)
    }
    {
      const f = cara(394, [-0.18, 0.98], '#b98a78'),
        w = f.w
      f.panel(0, 3, '#c9b69a', L.plaster + 1)
      garaje(f, -w / 4 - 0.1, 2.5)
      f.door(1.6, 1, 2.2, '#5a3a24', { trim: '#d8cfba' })
      for (const y of [3.3, 6.35]) {
        f.balcony(-0.6, y, w - 1.6, 0.95, '#e3dccb', { style: 'fina', paso: 0.21, rail: '#e3dccb' })
        for (const u of [-2.1, 0.8]) f.win(u, y, 1.5, 2.1, { c: BLANCO, blind: 0.5, bc: '#d9cdb4' })
      }
      f.eave(f.h - 0.1, TEJA)
    }
    {
      const f = cara(393, [-0.4, 0.92], '#8d705c'),
        w = f.w
      f.plinth(0.6, '#a59a88')
      garaje(f, -w / 4, 2.8, '#7a5a42')
      f.win(w / 4, 1, 1.6, 1.2, { c: '#4b3524', trim: '#cdb98d', blind: 0.4 })
      f.eave(f.h - 0.1, '#6f4334')
    }
    for (const [i, nx, nz, c] of [
      [403, 0.4, 0.9, '#eae7de'],
      [402, 0.37, 0.93, '#dfd8c8'],
    ] as const) {
      const f = cara(i, [nx, nz], c)
      f.win(0, 1, 1.2, 1.3, { c: '#4b3524', trim: '#d8cfba', sill: '#d8cfba' })
      f.eave(f.h - 0.1, TEJA)
    }

    // Edificio blanco tras el muro
    {
      const f = cara(211, [0.95, 0.31], '#edebe4'),
        w = f.w
      for (const u of [-w / 3, 0, w / 3])
        for (const y of [3.9, 6.9]) f.win(u, y, 1.1, 1.2, { c: '#6a6f72', trim: '#d9d6cc', blind: rnd(u + y) * 0.8, bc: BLANCO })
      f.eave(f.h - 0.1, TEJA)
    }

    // Casa de ladrillo de Sant Jeroni (337): bajo de hormigón, balcones blancos y paños de ladrillo
    otra()
    {
      const f = cara(337, [-0.23, -0.97], '#a8765a', 0.1),
        e = frente(map, 337, [-0.85, -0.52]),
        s = new Fachada(G(), t, e.x, f.y, e.z, e.nx, e.nz, e.w, f.h)
      for (const [q, n] of [
        [f, 4],
        [s, 3],
      ] as const) {
        const w = q.w,
          b = w / n
        q.panel(3, q.h - 3, '#b08468', L.brick + 1)
        q.panel(-1.5, 4.5, '#a8a197', L.concrete + 1, 0, w, 0.08)
        for (const y of [2.95, 6]) q.box(w, 0.22, 0.14, 0, y, 0.07, '#e4e0d5', L.plaster + 1)
        for (let j = 0; j < n; j++) {
          const u = -w / 2 + (j + 0.5) * b
          for (const y of [3.2, 6.25]) {
            q.box(b * 0.56, 2.55, 0.06, u - b * 0.16, y, 0.04, '#e4e0d5', L.plaster + 1)
            q.balcony(u - b * 0.16, y, b * 0.56, 0.85, '#dcd8cd', { style: 'fina', paso: 0.21, rail: '#dedbd2' })
            q.win(u - b * 0.27, y, 1, 2.15, { c: BLANCO, blind: rnd(j * 3 + y) > 0.5 ? 1 : 0.35, bc: BLANCO })
            q.win(u - b * 0.03, y + 0.9, 0.95, 1.2, { c: BLANCO, blind: rnd(j + y) * 0.8, bc: BLANCO })
            q.win(u + b * 0.32, y + 0.9, 1, 1.25, { c: BLANCO, blind: rnd(j * 5 + y), bc: BLANCO, sill: '#dcd8cd' })
          }
          if (j % 2) {
            q.shutter(u - 0.6, 2.5, 2.25, '#dfdcd3')
            q.door(u + 1.6, 0.95, 2.15, '#6a4a34', { trim: '#c9c3b6' })
          } else
            for (const a of [-1.1, 1.2]) {
              q.win(u + a, 1.35, 0.95, 0.9, { c: '#d9d5ca', bars: true })
            }
        }
        q.eave(q.h - 0.1, TEJA)
        q.pipe(w / 2 - 0.2, q.h - 0.2, '#dcd9d0')
      }
      const h = cara(336, [-0.23, -0.97], '#b8a994')
      h.plinth(0.6, '#a59a88')
      garaje(h, -1.6, 2.6)
      h.door(1.7, 0.95, 2.1, '#5a3a24')
    }
    // Casa crema junto al bar (213 y 212): tres ventanas por planta y galería granate arriba
    {
      const f = cara(213, [0.311, -0.95], '#dcc9a0'),
        h = cara(212, [0.311, -0.95], '#dcc9a0')
      f.plinth(0.9, '#c9b48c', L.plaster + 1)
      f.door(1.6, 0.95, 2.2, '#8a5630', { trim: '#c9b48c' })
      f.win(-1.8, 1.1, 1, 1, { bars: true, c: '#4a4f55' })
      f.box(0.5, 0.55, 0.06, 0.5, 1.3, 0.06, '#b9bec1', METAL)
      for (const u of [-2.1, 0.3, 2.3]) f.win(u, 4, 1.05, 1.25, { c: BLANCO, trim: '#cdb98d', blind: 0.7, bc: '#b9b2a2', sill: '#cdb98d' })
      f.box(3, 2.7, 0.5, 1.5, 6.3, 0.2, '#8c3426', L.plaster + 1)
      f.box(2.6, 1.05, 0.06, 1.5, 7.55, 0.46, '#10161a', GLASS)
      for (const u of [0.2, 1.07, 1.93, 2.8]) f.box(0.07, 1.1, 0.09, u, 7.52, 0.47, BLANCO)
      for (let a = 0; a < 9; a++)
        for (let b = 0; b < 3; b++) f.box(0.2, 0.2, 0.03, 0.3 + a * 0.3, 6.5 + b * 0.3, 0.46, '#b5533c', 0, 0, Math.PI / 4)
      f.pipe(-0.5, f.h - 0.3, '#aeb4b6')
      f.eave(f.h - 0.1, TEJA)
      h.door(0, 0.85, 2.1, '#4a3224')
      h.eave(h.h - 0.1, TEJA)
    }
  }
}

/** Terraza cubierta del bar: tarima y listones de madera, paños transparentes y tejadillo de teja. */
export function pergola(map: WorldMap, s: Fachada, k: number, u0: number, largo: number, v0: number, v1: number, seats: Seat[]) {
  const uc = k * (u0 + largo / 2),
    vc = (v0 + v1) / 2,
    wd = '#6b4128',
    alto = (u: number, v: number) => {
      const [x, z] = s.at(u, v)
      return map.terrain(x, z) - s.y
    }
  let y = -9
  for (const u of [0, largo / 2, largo]) for (const v of [v0, v1]) y = Math.max(y, alto(k * (u0 + u), v))
  y += 0.1
  s.box(largo, 0.9, v1 - v0, uc, y - 0.9, vc, '#7a5a44', L.deck + 1)
  const n = 3
  for (let i = 0; i <= n; i++)
    for (const v of [v0 + 0.07, v1 - 0.07]) s.box(0.12, 2.35, 0.12, k * (u0 + 0.07 + (i * (largo - 0.14)) / n), y, v, wd, L.wood + 1)
  for (let h = 0; h < 7; h++) {
    s.box(largo, 0.125, 0.04, uc, y + 0.02 + h * 0.15, v1 + 0.01, '#7c4d31', L.wood + 1)
    for (const e of [0, largo]) s.box(0.04, 0.125, v1 - v0, k * (u0 + e), y + 0.02 + h * 0.15, vc, '#7c4d31', L.wood + 1)
  }
  s.box(largo + 0.1, 0.06, 0.16, uc, y + 1.08, v1, wd, L.wood + 1)
  for (const v of [v0 + 0.07, v1 - 0.07]) s.box(largo + 0.2, 0.14, 0.1, uc, y + (v < vc ? 2.42 : 2.24), v, wd, L.wood + 1)
  for (let i = 0; i < n; i++) {
    const w = (largo - 0.14) / n,
      u = k * (u0 + 0.07 + (i + 0.5) * w)
    for (const e of [-1, 1]) s.box(0.09, 1.12, 0.05, u + e * (w / 2 - 0.11), y + 1.12, v1 - 0.02, '#ecebe6', SMOOTH)
    s.box(w - 0.14, 0.1, 0.05, u, y + 2.14, v1 - 0.02, '#ecebe6', SMOOTH)
  }
  const q = Math.round((largo + 0.5) / 0.23)
  for (let i = 0; i < q; i++)
    s.add(
      new THREE.CylinderGeometry(0.12, 0.12, v1 - v0 + 0.5, 6, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2),
      k * (u0 - 0.22 + i * 0.23),
      y + 2.52,
      vc,
      i % 3 ? '#b0643f' : '#c07a55',
      L.roof + 1,
      0.065,
    )
  s.box(largo + 0.5, 0.05, v1 - v0 + 0.5, uc, y + 2.46, vc, '#8a5a3c', L.wood + 1, 0.065)
  for (let i = 0; i < 3; i++) {
    const u = k * (u0 + (largo * (i + 0.5)) / 3),
      v = vc + 0.15
    mesa(s, u, y, v, '#5a3a24')
    const [mx, mz] = s.at(u, v)
    map.addSolid({ r: boxRing(mx, mz, 0.34, 0.34, s.ry), bottom: s.y - 2, top: s.y + y + 0.95 })
    for (const e of [-1, 1]) {
      silla(s, u + e * 0.68, y, v, (-e * Math.PI) / 2, 'negra')
      const [x, z] = s.at(u + e * 0.68, v)
      seats.push({ place: 'jackpot', x, y: s.y + y, z, yaw: s.ry - (e * Math.PI) / 2 })
    }
  }
  const muro = (u: number, v: number, hx: number, hz: number) => {
    const [x, z] = s.at(u, v)
    map.addSolid({ r: boxRing(x, z, hx, hz, s.ry), bottom: s.y - 3, top: s.y + y + 1.2 })
  }
  muro(uc, v1, largo / 2, 0.07)
  for (const e of [0, largo]) muro(k * (u0 + e), vc, 0.07, (v1 - v0) / 2)
  const [ax, az] = s.at(k * u0, vc),
    [bx, bz] = s.at(k * (u0 + largo), vc)
  map.strip([ax, s.y + y, az, bx, s.y + y, bz], (v1 - v0) / 2)
  // cubos marrón y negro, bolardos verdes y de acero
  for (const [i, col] of ['#6b3a26', '#2a2c2e'].entries()) {
    const u = k * (u0 - 0.5 - i * 0),
      v = v1 - 0.35 - i * 0.75,
      h = alto(u, v) + 0.08
    s.box(0.5, 0.82, 0.55, u, h, v, col, SMOOTH)
    s.box(0.54, 0.07, 0.6, u, h + 0.82, v, col, SMOOTH)
  }
  for (const [u, v, a] of [
    [u0 - 0.95, v1 + 0.1, 1],
    [u0 + 0.4, v1 + 0.3, 1],
    [u0 + 3.2, v1 + 0.3, 0],
    [u0 + 5, v1 + 0.3, 0],
  ]) {
    const h = alto(k * u, v) + 0.06
    if (a) {
      s.cyl(0.09, 0.11, 0.85, k * u, h, v, '#2f8a54', SMOOTH, 10)
      for (const b of [0.3, 0.55]) s.cyl(0.115, 0.115, 0.09, k * u, h + b, v, '#eef0ea', SMOOTH, 10)
    } else s.cyl(0.05, 0.05, 0.9, k * u, h, v, '#9da2a4', METAL, 8)
  }
}
