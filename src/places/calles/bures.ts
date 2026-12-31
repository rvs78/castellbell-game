/** Canal Burés: muros, escaleras, pasarela de celosía, puente de la carretera y lo que hay en las dos orillas de la plaza.
 * Planta de la ortofoto y cotas del LiDAR del ICGC (CC BY 4.0). El aspecto sale de fotos del autor, solo miradas. */
import * as THREE from 'three'
import { Geo, mat } from '../../world/geo'
import { rnd } from '../../world/map'
import { L, METAL, SMOOTH } from '../../world/surface'
import { night } from '../../world/town'
import { ANCHO, BAJADA, ESCALERAS, FONDO, PIE, RELLANO, TRAMOS, extremos, muelles, mundo, orilla, sale } from '../bures'
import { Fachada, mesa, silla } from '../fachada'
import { utiles } from '../suelo'
import { tubo } from './caliu'
import type { Obra } from './comun'

type P2 = [number, number]
const v3 = (p: P2, y: number) => new THREE.Vector3(p[0], y, p[1]),
  mas = (p: P2, n: P2, d: number): P2 => [p[0] + n[0] * d, p[1] + n[1] * d],
  MAMPOSTERIA = '#877565',
  REVOCO = '#c2b9a8',
  LOSA = '#c9c4b8',
  REJA = '#5a4a42',
  GRIS = '#a9b1b3',
  CAL = '#e9e7df'

/** Paño recto entre dos puntos, de `y0` a `y1`; `d` separa su eje de la línea y `e` es el grueso. */
function pano(g: Geo, a: P2, b: P2, n: P2, d: number, e: number, y0: number, y1: number, c: string, lay: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    m = mas([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n, d)
  g.layer = lay
  g.add(new THREE.BoxGeometry(e, y1 - y0, l + 0.05), c, mat(m[0], (y0 + y1) / 2, m[1], 0, Math.atan2(b[0] - a[0], b[1] - a[1])))
  g.layer = 0
}
/** Reja de barrotes sobre el muro. */
function reja(g: Geo, a: P2, b: P2, n: P2, y: number, alto: number, c: string, paso = 0.2) {
  const A = mas(a, n, 0.18),
    B = mas(b, n, 0.18),
    l = Math.hypot(B[0] - A[0], B[1] - A[1]),
    k = Math.max(1, Math.round(l / paso))
  tubo(g, v3(A, y + alto), v3(B, y + alto), 0.026, c, METAL, 5)
  tubo(g, v3(A, y + 0.1), v3(B, y + 0.1), 0.018, c, METAL, 4)
  for (let i = 0; i <= k; i++) {
    const p: P2 = [A[0] + ((B[0] - A[0]) * i) / k, A[1] + ((B[1] - A[1]) * i) / k],
      gordo = i === 0
    tubo(g, v3(p, y), v3(p, y + alto), gordo ? 0.026 : 0.011, c, METAL, gordo ? 6 : 4)
  }
}

export const bures = (o: Obra) => {
  const { map } = o,
    canal = map.canal
  if (!canal) return
  const { choque, banco } = utiles(map, () => o.g, o.t, o.paint),
    M = muelles(map)
  // una zona cada 110 m de canal: las lejanas no se dibujan
  let zona = ''
  M.sort((p, q) => p.t - q.t || Math.floor(p.u / 110) - Math.floor(q.u / 110))
  for (const q of M) {
    const k = q.t + ',' + Math.floor(q.u / 110)
    if (k !== zona) {
      if (zona) o.zona()
      zona = k
    }
    const g = o.g,
      antepecho = q.norte && q.barrera > 1.02,
      // en las huertas el muro sobresale del terreno por fuera
      pie = Math.min(FONDO - 0.3, q.suelo - 0.8)
    pano(g, q.a, q.b, q.n, 0.24, 0.48, pie, q.y - 0.1, MAMPOSTERIA, L.rubble + 1)
    pano(g, q.a, q.b, q.n, 0.24, 0.56, q.y - 0.1, q.y, LOSA, L.concrete + 1)
    if (q.barrera <= 0) continue
    if (q.barrera < 0.9) {
      pano(g, q.a, q.b, q.n, 0.26, 0.3, q.y, q.y + Math.min(0.35, q.barrera), REVOCO, L.concrete + 1)
      if (q.barrera > 0.82) {
        const A = mas(q.a, q.n, 0.26),
          B = mas(q.b, q.n, 0.26)
        tubo(g, v3(A, q.y + 0.85), v3(B, q.y + 0.85), 0.028, GRIS, METAL, 5)
        tubo(g, v3(A, q.y + 0.3), v3(A, q.y + 0.85), 0.024, GRIS, METAL, 5)
      }
    } else if (antepecho) {
      pano(g, q.a, q.b, q.n, 0.2, 0.26, q.y, q.y + 0.95, REVOCO, L.plaster + 1)
      pano(g, q.a, q.b, q.n, 0.2, 0.36, q.y + 0.95, q.y + 1.05, LOSA, L.concrete + 1)
    } else reja(g, q.a, q.b, q.n, q.y, q.barrera, q.norte ? GRIS : REJA, q.norte ? 0.34 : 0.17)
    // brezo verde sujeto a la reja de las viviendas, a trechos
    if (!q.norte && q.u < -384 && q.u > -408) pano(g, q.a, q.b, q.n, 0.22, 0.012, q.y + 0.12, q.y + 0.92, '#2f5a45', SMOOTH)
  }

  // testeros y boca del tramo cubierto
  o.zona()
  TRAMOS.forEach((t, i) =>
    extremos(t).forEach((u, k) => {
      const f = k ? 1 : -1,
        n: P2 = [t.c * f, t.s * f],
        a = mundo(t, u, orilla(t.n, u)),
        b = mundo(t, u, orilla(t.o, u)),
        m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
        y = Math.max(...[a, b, m].map(p => map.terrain(...mas(p, n, 1)))) + 0.06,
        ry = Math.atan2(-n[0], -n[1])
      pano(o.g, a, b, n, 0.24, 0.48, FONDO - 0.3, y - 0.1, MAMPOSTERIA, L.rubble + 1)
      pano(o.g, a, b, n, 0.24, 0.56, y - 0.1, y, LOSA, L.concrete + 1)
      const c = sale(t, u) ? mundo(t, u, orilla(t.o, u) - ANCHO) : b
      pano(o.g, a, c, n, 0.2, 0.26, y, y + 0.95, REVOCO, L.plaster + 1)
      pano(o.g, a, c, n, 0.2, 0.36, y + 0.95, y + 1.05, LOSA, L.concrete + 1)
      // el agua sigue por debajo: medio arco oscuro a ras de la lámina
      const boca = (r: number, c: string, d: number, lay: number) => {
        o.g.layer = lay
        o.g.add(new THREE.CircleGeometry(r, 24, 0, Math.PI).scale(1, 0.55, 1), c, mat(m[0] - n[0] * d, 145.1, m[1] - n[1] * d, 0, ry))
        o.g.layer = 0
      }
      if (i || !k) {
        boca(2.55, '#a08a74', 0.012, L.stone + 1)
        boca(2.2, '#0d0f0d', 0.02, SMOOTH)
      } else
        // compuertas de la toma
        for (const w of [-2.6, 0, 2.6]) {
          const F = new Fachada(o.g, o.t, m[0], y, m[1], -n[0], -n[1])
          F.box(1.9, 2.6, 0.06, w, -2.4, 0.06, '#6d5a49', L.wood + 1)
          for (const s of [-1, 1]) F.box(0.1, 3.6, 0.12, w + s, -2.4, 0.08, '#4e5a5c', METAL)
          F.box(2.2, 0.12, 0.16, w, 1.2, 0.08, '#4e5a5c', METAL)
          F.cyl(0.03, 0.03, 1.5, w, 0.1, 0.09, '#8b9294', METAL, 6)
        }
    }),
  )
  // desagüe de la plaza, con su rosca de ladrillo
  {
    const u = -408,
      z = orilla(TRAMOS[0].n, u),
      ry = -Math.atan2(orilla(TRAMOS[0].n, u + 1) - orilla(TRAMOS[0].n, u - 1), 2)
    for (const [r, c, d, lay] of [
      [0.92, '#9a6a52', 0.02, L.brick + 1],
      [0.68, '#0d0f0d', 0.03, SMOOTH],
    ] as const) {
      o.g.layer = lay
      o.g.add(new THREE.CircleGeometry(r, 18, 0, Math.PI), c, mat(u, 145.45, z + d, 0, ry))
      o.g.layer = 0
    }
  }

  // escaleras: peldaños macizos contra el muro
  ESCALERAS.forEach((e, i) => {
    const t = TRAMOS[e.t],
      B = e.norte ? t.n : t.o,
      Y = canal.rellanos[i],
      s = e.norte ? 1 : -1,
      N = 15,
      escalon = (w0: number, w1: number, y: number) => {
        const p = (w: number) => {
            const U = e.u + w * e.sentido
            return mundo(t, U, orilla(B, U) + (ANCHO / 2) * s)
          },
          [a, b] = [p(w0), p(w1)]
        pano(o.g, a, b, [0, 0], 0, ANCHO, FONDO - 0.2, y - 0.05, MAMPOSTERIA, L.rubble + 1)
        pano(o.g, a, b, [0, 0], 0, ANCHO + 0.05, y - 0.05, y, LOSA, L.concrete + 1)
      }
    escalon(0, RELLANO, Y - 0.02)
    for (let k = 0; k < N; k++) escalon(RELLANO + (k * BAJADA) / N, RELLANO + ((k + 1) * BAJADA) / N, Y + ((PIE - Y) * (k + 0.5)) / N)
    // pasamanos del lado del agua
    const q = (w: number, y: number) => {
      const U = e.u + w * e.sentido
      return v3(mundo(t, U, orilla(B, U) + (ANCHO + 0.02) * s), y)
    }
    tubo(o.g, q(0, Y + 0.95), q(RELLANO, Y + 0.95), 0.024, GRIS)
    tubo(o.g, q(RELLANO, Y + 0.95), q(RELLANO + BAJADA * 0.6, Y + (PIE - Y) * 0.6 + 0.95), 0.024, GRIS)
    for (const w of [0.04, RELLANO, RELLANO + BAJADA * 0.6]) {
      const y = w > RELLANO ? Y + (PIE - Y) * 0.6 : Y
      tubo(o.g, q(w, y - 0.1), q(w, y + 0.95), 0.024, GRIS)
    }
  })

  // puente de la carretera: bóveda rebajada bajo el tablero
  o.zona()
  const via = map.roads.find(r => r.b && r.n === 'Pont de Castellbell' && r.w > 6)
  if (via) {
    let y = 1e9
    for (let i = 0; i < via.p.length; i += 3) if (canal.borde(via.p[i], via.p[i + 2]) < 1) y = Math.min(y, via.p[i + 1])
    const [x0, x1] = [-351.7, -342.6],
      zn = orilla(TRAMOS[0].n, -347) - 0.3,
      zs = orilla(TRAMOS[0].o, -347) + 0.3,
      c = (zn + zs) / 2,
      a = (zs - zn) / 2 - 0.35,
      clave = y - 1.35,
      arranque = 145.35,
      // el dibujo va en (−z, y) y se extruye hacia el este
      B = new THREE.Matrix4()
        .makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0))
        .setPosition(x0, 0, c),
      arco = (r: number, d: number) =>
        Array.from({ length: 25 }, (_, k) => {
          const t = (k / 24) * Math.PI
          return new THREE.Vector2(Math.cos(t) * r, arranque + Math.sin(t) * (clave - arranque + d))
        }),
      medio = a + 0.35
    o.g.layer = L.stone + 1
    o.g.add(
      new THREE.ExtrudeGeometry(
        new THREE.Shape([
          new THREE.Vector2(-medio, y - 1),
          new THREE.Vector2(-medio, FONDO - 0.3),
          new THREE.Vector2(-a, FONDO - 0.3),
          ...arco(a, 0).reverse(),
          new THREE.Vector2(a, FONDO - 0.3),
          new THREE.Vector2(medio, FONDO - 0.3),
          new THREE.Vector2(medio, y - 1),
        ]),
        { depth: x1 - x0, bevelEnabled: false },
      ),
      '#b49a83',
      B,
    )
    // rosca de ladrillo en las dos bocas
    o.g.layer = L.brick + 1
    for (const d of [-0.05, x1 - x0 - 0.01])
      o.g.add(
        new THREE.ExtrudeGeometry(new THREE.Shape([...arco(a, 0), ...arco(a + 0.3, 0.3).reverse()]), { depth: 0.06, bevelEnabled: false }),
        '#a4674c',
        B.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, d)),
      )
    o.g.layer = 0
  }
  // pasarela: dos celosías bajas pintadas de gris claro
  const paso = map.roads.find(r => r.propio && r.w < 3)
  if (paso) {
    const p = paso.p,
      n = p.length - 3,
      a: P2 = [p[0], p[2]],
      b: P2 = [p[n], p[n + 2]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      d: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      w: P2 = [-d[1], d[0]],
      P = (s: number, e: number, y: number) => v3(mas(mas(a, d, s), w, e), p[1] + ((p[n + 1] - p[1]) * s) / l + y),
      N = 9,
      h = 1.25
    pano(o.g, a, b, w, 0, 1.9, p[1] - 0.2, p[1] - 0.02, '#8e9496', METAL)
    for (const e of [-1.05, 1.05]) {
      tubo(o.g, P(0, e, -0.1), P(l, e, -0.1), 0.07, GRIS)
      tubo(o.g, P(l / N / 2, e, h), P(l - l / N / 2, e, h), 0.055, GRIS)
      for (let i = 0; i < N; i++) {
        const s = (l * i) / N,
          t = l / N
        tubo(o.g, P(s, e, -0.1), P(s + t / 2, e, h), 0.036, GRIS)
        tubo(o.g, P(s + t / 2, e, h), P(s + t, e, -0.1), 0.036, GRIS)
      }
      for (const y of [0.35, 0.72]) tubo(o.g, P(0, e * 0.95, y), P(l, e * 0.95, y), 0.014, GRIS, METAL, 4)
    }
    // apoyos de piedra
    for (const s of [0.4, l - 0.4]) {
      const [x, z] = mas(a, d, s)
      o.g.layer = L.stone + 1
      o.g.add(new THREE.BoxGeometry(2.5, 1.6, 0.8), MAMPOSTERIA, mat(x, p[1] - 0.95, z, 0, Math.atan2(d[0], d[1])))
      o.g.layer = 0
    }
  }

  // orilla de las viviendas: macetas, tendederos y alguna mesa
  o.zona()
  const T = TRAMOS[0],
    junto = (u: number, d: number, norte = false): P2 => {
      const O = norte ? T.n : T.o,
        k = orilla(O, u)
      return [u, k + (norte ? -d : d)]
    },
    en = ([x, z]: P2, nx = 0, nz = -1) => new Fachada(o.g, o.t, x, map.terrain(x, z), z, nx, nz),
    maceta = (u: number, d: number, i: number) => {
      const f = en(junto(u, d)),
        alta = i % 4 === 1,
        h = alta ? 0.55 : 0.28 + (i % 3) * 0.05,
        r = alta ? 0.2 : 0.17
      if (i % 5 === 3) {
        f.box(0.85, 0.24, 0.3, 0, 0, 0, '#e4e2da', SMOOTH)
        for (let k = 0; k < 4; k++)
          f.add(new THREE.IcosahedronGeometry(0.13, 1), -0.3 + k * 0.2, 0.34, 0, k % 2 ? '#5d7a3a' : '#d8c23f', L.forest + 1)
        return
      }
      f.cyl(r, r * 0.74, h, 0, 0, 0, ['#a4512f', '#57322a', '#b5633c'][i % 3], SMOOTH, 12)
      if (i % 3 === 0) f.add(new THREE.ConeGeometry(0.24, 0.8, 8), 0, h + 0.36, 0, '#3f5a2c', L.forest + 1)
      else f.add(new THREE.IcosahedronGeometry(0.26, 1), 0, h + 0.18, 0, ['#4c6b34', '#58763c', '#6d7f3c'][i % 3], L.forest + 1)
    }
  let i = 0
  for (let u = -370.6; u < -358.5; u += 0.78) maceta(u, 0.78, i++)
  for (let u = -416; u < -373; u += 1.9 + rnd(i) * 1.7) maceta(u, 0.8, i++)
  for (const [u, ropa] of [
    [-377, 1],
    [-388.5, 2],
    [-400, 3],
    [-411, 1],
  ] as const) {
    const f = en(junto(u, 2)),
      C = ['#e9e6dc', '#5a7ea6', '#c7513f', '#dfb23c', '#7d8a94', '#e4e1da']
    for (const s of [-1, 1]) {
      f.cyl(0.035, 0.035, 1.9, s * 1.5, 0, 0, '#d9dbd8', METAL, 7)
      f.box(0.05, 0.05, 0.9, s * 1.5, 1.86, 0, '#d9dbd8', METAL)
      choque(...f.at(s * 1.5, 0), 0.05, 0.05, 0, 1.9)
    }
    for (const v of [-0.38, 0, 0.38]) f.box(3, 0.012, 0.012, 0, 1.9, v, '#b9bdbd', SMOOTH)
    for (let k = 0; k < 4; k++)
      f.box(
        0.5,
        0.62 + ((k + ropa) % 3) * 0.12,
        0.02,
        -1.05 + k * 0.68,
        1.24 - ((k + ropa) % 3) * 0.12,
        0.38,
        C[(k + ropa * 2) % 6],
        L.canvas + 1,
      )
  }
  for (const [u, k] of [
    [-382.5, 'blanca'],
    [-405.5, 'blanca'],
  ] as const) {
    const f = en(junto(u, 1.9))
    mesa(f, 0, 0, 0, '#e6e4dc')
    silla(f, -0.85, 0, 0, Math.PI / 2, k)
    silla(f, 0.85, 0, 0, -Math.PI / 2, k)
    choque(...f.at(0, 0), 0.4, 0.4, 0, 0.75)
  }

  // plaza: farolas de globo, plátanos encalados, cipreses y bancos
  o.zona()
  const bolas = new Geo()
  ;(
    [
      [-412.5, 4.4],
      [-399.5, 3.2],
      [-386.5, 3.2],
      [-373.5, 3.2],
      [-363, 3.4],
      [-393, 15],
    ] as P2[]
  ).forEach(([u, d]) => {
    const [x, z] = junto(u, d, true),
      f = en([x, z])
    f.cyl(0.045, 0.07, 4.1, 0, 0, 0, '#9aa5a6', METAL, 9)
    f.cyl(0.14, 0.09, 0.14, 0, 4.05, 0, '#7d8788', METAL, 10)
    choque(x, z, 0.1, 0.1, 0, 4)
    bolas.add(new THREE.SphereGeometry(0.25, 16, 12), '#fff', mat(x, f.y + 4.4, z))
  })
  const globos = new THREE.Mesh(bolas.build(), new THREE.MeshBasicMaterial())
  globos.name = 'globos del Burés'
  globos.onBeforeRender = () => {
    const c = (globos.material as THREE.MeshBasicMaterial).color
    c.setRGB(0.62, 0.63, 0.6).multiplyScalar(1 - 0.75 * night.value)
    c.r += 2.6 * night.value
    c.g += 2.2 * night.value
    c.b += 1.5 * night.value
  }
  o.group.add(globos)
  for (const [u, d] of [
    [-416, 9],
    [-407, 7.2],
    [-400, 9.5],
    [-392, 7],
    [-384, 8.8],
    [-376.5, 7],
    [-369, 8.6],
    [-396, 17],
    [-383, 16.5],
  ]) {
    const [x, z] = junto(u, d, true),
      k = 24 + Math.round(rnd(u * 3.3) * 7)
    if (map.calzada(x, z) < 0.7) continue
    map.orto.trees.push(x, z, k)
    ;(map.orto.fijos ??= new Set()).add(x)
    en([x, z]).cyl(0.17, 0.2, 1.5, 0, 0, 0, CAL, L.plaster + 1, 10)
  }
  for (const [u, d] of [
    [-361.5, 10.5],
    [-365.5, 12],
  ]) {
    const [x, z] = junto(u, d, true),
      f = en([x, z])
    f.cyl(0.13, 0.17, 0.8, 0, 0, 0, '#5d4a39', L.wood + 1, 8)
    // copa en huso, estrecha y densa
    const copa = new THREE.LatheGeometry(
        [0, 0.5, 0.74, 0.8, 0.72, 0.52, 0.28, 0].map((r, k) => new THREE.Vector2(r, [0.45, 0.9, 2, 3.6, 5.4, 7.2, 8.6, 9.5][k])),
        14,
      ),
      p = copa.attributes.position
    for (let k = 0; k < p.count; k++) {
      const a = 1 + (rnd((k % 8) * 5.1 + (Math.floor(k / 8) % 14) * 2.3) - 0.5) * 0.3
      p.setXYZ(k, p.getX(k) * a, p.getY(k), p.getZ(k) * a)
    }
    copa.computeVertexNormals()
    f.add(copa, 0, 0, 0, '#2c3f24', L.forest + 1)
    choque(x, z, 0.3, 0.3, 0, 8)
  }
  for (const u of [-404, -379]) {
    const [x, z] = junto(u, 5.6, true)
    if (map.calzada(x, z) > 0.6) banco(x, z, 0)
  }
  // zarzas al pie del muro, junto a la pasarela
  for (let k = 0; k < 14; k++) {
    const u = -372 + k * 0.95 + rnd(k) * 0.4,
      [x, z] = junto(u, -0.15, true),
      f = new Fachada(o.g, o.t, x, 146.1 + rnd(k + 5) * 0.7, z, 0, 1)
    f.add(
      new THREE.IcosahedronGeometry(0.42 + rnd(k + 2) * 0.35, 1).scale(1, 0.8, 0.7),
      0,
      0,
      0,
      ['#58693a', '#6c7142', '#4b5f33'][k % 3],
      L.forest + 1,
    )
  }
}
