/** Bar-restaurante El Caliu y su explanada, en el Carrer de la Bauma, 2.
 * Alturas del LiDAR y planta de las ortofotos del ICGC (CC BY 4.0). Aspecto de noviembre de 2018 según fotos libres de Mapillary hechas a unos
 * 140 m, solo miradas. Son aproximados, y por eso sobrios: puerta, barandilla, vidrios del porche, pavimento, luces y número de mesas. */
import * as THREE from 'three'
import type { WorldMap } from '../../world/map'
import { boxRing } from '../../world/map'
import { mat, type Geo } from '../../world/geo'
import { GLASS, L, METAL, SMOOTH } from '../../world/surface'
import { CALIU, frente } from '../ajustes'
import { FONT, Fachada, mesa, silla } from '../fachada'
import { utiles } from '../suelo'
import { MUROS, type Obra } from './comun'

type P2 = [number, number]
const V3 = THREE.Vector3,
  MURO = '#f4eedd',
  OCRE = '#dccfae',
  BLANCO = '#f3f0e8',
  TEJA = '#a4573f',
  CANAL = '#43392f',
  LOSA = '#dcd7ca'

/** Polígono plano con grueso, como una losa; el color de abajo puede ser otro. */
function placa(g: Geo, P: THREE.Vector3[], e: number, c: string, bajo: string, lay: number) {
  const n = new V3().crossVectors(P[1].clone().sub(P[0]), P[2].clone().sub(P[0]))
  if (n.y < 0) P = [...P].reverse()
  const pon = (T: THREE.Vector3[][], color: string, capa: number) => {
    const q = new THREE.BufferGeometry()
    q.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        T.flat().flatMap(p => p.toArray()),
        3,
      ),
    )
    q.computeVertexNormals()
    g.layer = capa
    g.add(q, color)
    g.layer = 0
  }
  const abanico = (Q: THREE.Vector3[]) => Q.slice(2).map((_, i) => [Q[0], Q[i + 1], Q[i + 2]]),
    B = P.map(p => p.clone().setY(p.y - e))
  pon(abanico(P), c, lay)
  pon(
    [
      ...abanico([...B].reverse()),
      ...P.flatMap((_, i) => {
        const j = (i + 1) % P.length
        return [
          [B[i], B[j], P[j]],
          [B[i], P[j], P[i]],
        ]
      }),
    ],
    bajo,
    0,
  )
}
/** Tubo recto entre dos puntos. */
export function tubo(g: Geo, a: THREE.Vector3, b: THREE.Vector3, r: number, c: string, lay = METAL, seg = 7) {
  const d = b.clone().sub(a),
    q = new THREE.CylinderGeometry(r, r, d.length(), seg)
  g.layer = lay
  g.add(
    q,
    c,
    new THREE.Matrix4().compose(
      a.clone().addScaledVector(d, 0.5),
      new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()),
      new V3(1, 1, 1),
    ),
  )
  g.layer = 0
}
/** Faldón de teja: el alero va de `a` a `b` y sube hasta `c` y `d`; si son el mismo punto, es un faldón triangular. */
function faldon(g: Geo, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) {
  const tri = c.distanceTo(d) < 0.01
  placa(g, tri ? [a, b, c] : [a, b, c, d], 0.13, TEJA, '#cbb79c', L.roof + 1)
  // hiladas de cobijas, de la línea de máxima pendiente
  const w = a.distanceTo(b),
    n = Math.round(w / 0.26),
    e = b.clone().sub(a).normalize(),
    N = new V3().crossVectors(e, c.clone().sub(a)).normalize()
  if (N.y < 0) N.negate()
  const pico = c.clone().sub(a).dot(e) / w,
    alto = c
      .clone()
      .sub(a)
      .addScaledVector(e, -pico * w)
  // la cima puede caer fuera del alero: entonces hay hiladas que nacen en un costado y no en el borde
  const t0 = tri ? Math.min(0, pico) : 0,
    t1 = tri ? Math.max(1, pico) : 1,
    m = Math.round((t1 - t0) * n),
    // altura, de 0 a 1, del costado que va del extremo `x` del alero a la cima
    costado = (t: number, x: number) => (t - x) / (pico - x)
  for (let i = 0; i <= m; i++) {
    const t = t0 + ((t1 - t0) * i) / m,
      p = a.clone().lerp(b, t),
      q = tri ? p.clone() : d.clone().lerp(c, t)
    if (tri) {
      q.addScaledVector(alto, t < pico ? costado(t, 0) : t > pico ? costado(t, 1) : 1)
      if (t > 1) p.addScaledVector(alto, costado(t, 1))
      if (t < 0) p.addScaledVector(alto, costado(t, 0))
    }
    const s = q.clone().sub(p),
      l = s.length()
    if (l < 0.3) continue
    s.normalize()
    g.layer = L.roof + 1
    g.add(
      new THREE.CylinderGeometry(0.075, 0.085, l, 4, 1, true, 0, Math.PI),
      ['#a85c43', '#9a5039', '#b0664a', '#94503c'][(i * 7 + ((i * i) % 5)) % 4],
      new THREE.Matrix4().makeBasis(N, s, new V3().crossVectors(N, s)).setPosition(p.addScaledVector(s, l / 2)),
    )
    g.layer = 0
  }
}
/** Pavimento ceñido a los triángulos del relieve: cada pieza queda siempre a la misma altura sobre el suelo. */
function manto(
  map: WorldMap,
  g: Geo,
  punto: ReturnType<typeof utiles>['punto'],
  R: number[],
  up: number,
  color: string | ((x: number, z: number) => THREE.Color),
  lay: number,
  /** Partes de cada celda del terreno, para que el color cambie a menor escala. */ partes = 1,
) {
  const P = Array.from({ length: R.length / 2 }, (_, i) => new THREE.Vector2(R[i * 2], R[i * 2 + 1])),
    liso = new THREE.Color(typeof color === 'string' ? color : 0),
    S = map.s / partes,
    lado = (a: THREE.Vector2, b: THREE.Vector2, p: THREE.Vector2) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
  for (const t of THREE.ShapeUtils.triangulateShape(P, [])) {
    const T = t.map(i => P[i]),
      X = T.map(p => p.x),
      Z = T.map(p => p.y)
    for (let i = Math.floor((Math.min(...X) - map.x0) / S); i <= (Math.max(...X) - map.x0) / S; i++)
      for (let j = Math.floor((Math.min(...Z) - map.z0) / S); j <= (Math.max(...Z) - map.z0) / S; j++) {
        const at = (a: number, b: number) => new THREE.Vector2(map.x0 + (i + a) * S, map.z0 + (j + b) * S)
        for (const K of [
          [at(0, 0), at(1, 0), at(0, 1)],
          [at(1, 0), at(1, 1), at(0, 1)],
        ]) {
          // recorte de Sutherland-Hodgman entre dos triángulos
          let Q = T
          for (let k = 0; k < 3 && Q.length; k++) {
            const a = K[k],
              b = K[(k + 1) % 3],
              s: THREE.Vector2[] = []
            Q.forEach((p, m) => {
              const q = Q[(m + 1) % Q.length],
                u = lado(a, b, p),
                v = lado(a, b, q)
              if (u >= 0) s.push(p)
              if (u * v < 0) s.push(p.clone().lerp(q, u / (u - v)))
            })
            Q = s
          }
          if (Q.length < 3) continue
          const v = Q.map(p => punto(g, p.x, map.terrain(p.x, p.y) + up, p.y, typeof color === 'string' ? liso : color(p.x, p.y), lay)),
            derecho = THREE.ShapeUtils.area(Q) < 0
          for (let k = 2; k < v.length; k++) g.idx.push(v[0], v[derecho ? k - 1 : k], v[derecho ? k : k - 1])
        }
      }
  }
}

export function caliu(o: Obra) {
  const { map } = o,
    g = o.g,
    t = o.rotulos(256),
    { M, choque, punto } = utiles(map, () => o.g, t, o.paint),
    Y = CALIU.y,
    A = CALIU.aleros,
    p3 = (x: number, z: number, h: number) => new V3(x, Y + h, z)

  // ---- muros: los tres cuerpos, con los hastiales hasta la cubierta ----
  const cara = (i: number, dir: P2) => {
    const f = o.cara(i, dir, MURO, 0, Y)
    Object.assign(MUROS[i], { todo: true, medida: true })
    f.t = t
    f.h = A[i]
    f.box(f.w, f.h + 1.2, 0.05, 0, -1.2, 0.015, MURO, L.plaster + 1)
    return f
  }
  const f4 = cara(1574, [-0.47, -0.88]),
    f6 = cara(1576, [-0.55, -0.83]),
    f5 = cara(1575, [-0.69, -0.72])
  /** Otro costado: `H` son las alturas del muro a la izquierda, en la cumbrera y a la derecha. */
  const lado = (i: number, dir: P2, H: number[], c = MURO, y0 = -1.4) => {
    const q = frente(map, i, dir),
      f = new Fachada(g, t, q.x, Y, q.z, q.nx, q.nz, q.w, A[i]),
      s = new THREE.Shape(
        [
          [-0.5, y0],
          [0.5, y0],
          [0.5, H[2]],
          [0, H[1]],
          [-0.5, H[0]],
        ].map(([u, y]) => new THREE.Vector2(u * q.w, y)),
      )
    f.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), 0, 0, -0.01, c, L.plaster + 1)
    return f
  }
  const hastial = lado(1574, [-0.6, 0.8], [7.6, 9.8, 7.9])
  lado(1576, [-0.85, 0.52], [8.9, 11.1, 9], MURO, 5.5)
  lado(1576, [0.52, -0.85], [9, 11.1, 8.9], MURO, 5.5)
  lado(1575, [0.51, -0.86], [7.9, 7.85, 7.8])
  // trasera, contra el talud: casi sin información
  lado(1574, [0.56, 0.83], [7.9, 7.9, 7.9], OCRE)
  lado(1576, [0.57, 0.82], [9, 9, 9], OCRE)
  lado(1575, [0.59, 0.81], [7.9, 7.9, 7.9], OCRE)

  // ---- cubiertas de teja: dos a dos aguas y la del nordeste, con faldón hacia el torrente ----
  const VUELO = 0.38,
    /** Alarga la recta que baja de `r` a `e`, sin salirse del plano. */
    baja = (e: THREE.Vector3, r: THREE.Vector3) => {
      const d = e.clone().sub(r)
      return e.clone().addScaledVector(d, VUELO / Math.hypot(d.x, d.z))
    },
    canal = (a: THREE.Vector3, b: THREE.Vector3) => tubo(g, a.clone().setY(a.y - 0.13), b.clone().setY(b.y - 0.13), 0.075, CANAL)
  const dosAguas = (F: P2[], R: P2[], B: P2[], h: number[], v0: number, v1: number) => {
    // cada recta se prolonga `v0` y `v1` por los costados
    const recta = ([a, b]: P2[], y: number) => {
      const p = p3(...a, y),
        q = p3(...b, y),
        d = q.clone().sub(p).normalize()
      return [p.addScaledVector(d, -v0), q.addScaledVector(d, v1)]
    }
    const [r0, r1] = recta(R, h[1])
    for (const [E, y] of [
      [F, h[0]],
      [B, h[2]],
    ] as [P2[], number][]) {
      const [e0, e1] = recta(E, y),
        a = baja(e0, r0),
        b = baja(e1, r1)
      faldon(g, a, b, r1, r0)
      canal(a, b)
    }
    tubo(g, r0, r1, 0.12, '#9c5540', L.roof + 1, 8)
  }
  dosAguas(
    [
      [256.4, 900.2],
      [264.9, 895.7],
    ],
    [
      [262.35, 904.7],
      [268.3, 901.3],
    ],
    [
      [268.3, 909.2],
      [271.7, 906.9],
    ],
    [7.65, 9.85, 7.95],
    0.2,
    0,
  )
  dosAguas(
    [
      [264.9, 895.7],
      [270.8, 891.8],
    ],
    [
      [268.3, 901.3],
      [276.8, 895.5],
    ],
    [
      [271.7, 906.9],
      [282.8, 899.1],
    ],
    [8.95, 11.15, 9.05],
    0.16,
    0.16,
  )
  {
    // las limas salen de las dos esquinas del nordeste y se juntan en el muro del cuerpo central
    const cima = p3(277, 895.57, 9.15),
      [a, b, c, d] = (
        [
          [270.8, 891.8, 7.85],
          [275.7, 887.1, 7.85],
          [288.7, 894.8, 7.95],
          [282.8, 899.1, 7.95],
        ] as const
      ).map(([x, z, h]) => baja(p3(x, z, h), cima))
    for (const [q, r] of [
      [a, b],
      [b, c],
      [c, d],
    ]) {
      faldon(g, q, r, cima, cima)
      canal(q, r)
    }
    for (const q of [b, c]) tubo(g, q, cima, 0.11, '#9c5540', L.roof + 1, 8)
  }

  // ---- cuerpo del nordeste ----
  f5.win(0, 5.1, 1.1, 1.5, { c: '#4b443c', trim: BLANCO, blind: 0.15, bc: '#8f8a80' })
  f5.box(f5.w, 0.1, 0.06, 0, 4.35, 0.06, '#cfc8b4')
  f5.box(0.9, 2.05, 0.05, -f5.w / 2 + 1, -0.05, 0.05, '#46352b', L.wood + 1)
  f5.box(1.1, 0.8, 0.45, -f5.w / 2 + 1, -0.85, 0.2, '#b5afa2', L.concrete + 1)

  // ---- cuerpo central ----
  const w = f6.w
  f6.win(-1.5, 6, 1, 1.5, { c: '#4b443c', trim: BLANCO, blind: 0 })
  f6.box(1.06, 0.26, 0.16, -1.5, 7.5, 0.1, '#d9d6cc', METAL) // cajón de la persiana
  f6.win(1.5, 5.2, 1, 2.3, { c: '#6f7275', trim: BLANCO, blind: 1, bc: '#8b8e90' })
  f6.balcony(0, 5.2, 5, 0.85, '#d6cfbd', { style: 'fina', rail: '#3b3834', paso: 0.16 })
  for (let k = 0; k < 6; k++) f6.box(0.16, 0.24, 0.7, -2.2 + k * 0.88, 4.66, 0.36, '#9a8a72')
  f6.box(4.06, 0.66, 0.05, -0.3, 5.67, 0.9, BLANCO, SMOOTH)
  f6.text('restaurant', 640, 4, 0.6, -0.3, 6, 0.935, (k, W, H) => {
    k.fillStyle = '#f6f4ee'
    k.fillRect(0, 0, W, H)
    k.fillStyle = '#2d2b2a'
    k.font = `700 ${Math.round(H * 0.72)}px ${FONT}`
    k.fillText('RESTAURANT', W / 2, H / 2 + 3, W * 0.8)
  })
  // franja marrón y marquesina; no se sabe si la franja es toldo, persiana o letrero
  f6.box(4.4, 0.9, 0.09, 0, 3.6, 0.07, '#6f5640', SMOOTH)
  f6.box(5.9, 0.13, 1.15, 0, 3.24, 0.56, LOSA, L.concrete + 1, 0.05)
  f6.box(5.94, 0.2, 0.05, 0, 3.15, 1.15, BLANCO, SMOOTH)
  // bajante de la junta: sortea el escalón entre los dos aleros
  {
    const u = -w / 2,
      q = [
        [u + 0.35, 8.75, 0.3],
        [u + 0.35, 8.1, 0.12],
        [u + 0.04, 7.2, 0.12],
        [u + 0.04, -0.3, 0.12],
      ].map(([a, y, v]) => {
        const [x, z] = f6.at(a, v)
        return p3(x, z, y)
      })
    for (let i = 1; i < q.length; i++) tubo(g, q[i - 1], q[i], 0.05, '#cfcabb', SMOOTH)
  }
  // puerta de madera lisa de dos hojas
  const PU = 1,
    MADERA = '#5b2f26'
  f6.box(2.1, 2.5, 0.05, PU, -0.05, 0.05, '#3b211b')
  for (const s of [-1, 1]) {
    f6.box(0.98, 2.38, 0.05, PU + s * 0.5, 0, 0.075, MADERA, L.wood + 1)
    f6.box(0.03, 0.42, 0.05, PU + s * 0.09, 0.95, 0.13, '#c9ccce', METAL)
  }
  f6.box(2.2, 0.8, 0.5, PU, -0.78, 0.22, '#b5afa2', L.concrete + 1)
  f6.text('caliu', 256, 1.4, 0.42, 2.95, 1.75, 0.06, (k, W, H) => {
    k.fillStyle = '#4a2a20'
    k.font = `600 60px ${FONT}`
    k.fillText('El Caliu', W / 2, H / 2 + 2)
  })

  // ---- cuerpo del suroeste y hastial ----
  f4.win(-f4.w / 2 + 1.05, 0.95, 0.7, 1.1, { c: '#4b443c' })
  // la tercera, más alta: ahí el talud ya llega a la segunda
  for (const [u, y] of [
    [-5.7, 2],
    [-1.8, 2],
    [0.8, 2.35],
  ])
    hastial.win(u, y, 0.6, 0.55, { c: '#4b443c' })
  /** Tubo metálico con caperuza; `y0` e `y1`, sobre la planta baja. */
  const salida = (x: number, z: number, r: number, y0: number, y1: number) => {
    tubo(g, p3(x, z, y0), p3(x, z, y1), r, '#a9b0b4', METAL, 12)
    g.layer = METAL
    g.add(new THREE.CylinderGeometry(r * 0.25, r * 1.75, r * 0.9, 12), '#b9bfc2', mat(x, Y + y1 + r * 0.85, z))
    g.add(new THREE.CylinderGeometry(r * 0.35, r * 0.35, r * 0.8, 6), '#8d9497', mat(x, Y + y1 + r * 0.25, z))
    g.layer = 0
  }
  {
    const [x, z] = hastial.at(-3.85, 0.29)
    salida(x, z, 0.23, 2.6, 10)
    for (const y of [4, 6.4, 8.1]) hastial.box(0.56, 0.05, 0.34, -3.85, y, 0.16, '#7f868a', METAL)
    const [a, b] = hastial.at(-1.5, -0.45)
    salida(a, b, 0.1, 9, 10.7)
    salida(267.2, 901.6, 0.12, 9.5, 11.6)
  }
  /** Chimenea de obra con sombrerete de teja. */
  const chimenea = (x: number, z: number, l: number, y0: number, y1: number) => {
    const f = new Fachada(g, t, x, Y, z, f6.nx, f6.nz)
    f.box(l, y1 - y0, l, 0, y0, 0, MURO, L.plaster + 1)
    f.box(l + 0.14, 0.08, l + 0.14, 0, y1, 0, LOSA, L.concrete + 1)
    for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(0.1, 0.2, 0.1, a * (l / 2 - 0.06), y1 + 0.08, b * (l / 2 - 0.06), MURO)
    for (const s of [-1, 1]) f.box(l + 0.3, 0.06, l * 0.68, 0, y1 + 0.31, s * l * 0.27, TEJA, L.roof + 1, s * 0.42)
  }
  chimenea(274, 904, 0.75, 9, 11.35)
  chimenea(276.4, 896.6, 0.5, 10.4, 12)

  // ---- porche: pilares y dintel blancos, vidrio en la mitad nordeste y paso libre frente a la puerta ----
  const U0 = -4.5,
    U1 = 5.2,
    VF = 5.55,
    PIL = [U0, -2.3, -0.15, 2.45, U1]
  for (const [a, b, c, lay] of [
    [U0 - 0.12, 0.9, '#b4694c', L.roof + 1],
    [0.9, 3.1, '#eeece5', SMOOTH],
    [3.1, U1 + 0.12, '#7f9db0', SMOOTH],
  ] as [number, number, string, number][])
    f6.box(b - a, 0.09, 5.95, (a + b) / 2, 2.72, 2.95, c, lay, 0.095)
  {
    // el techo también frena la cámara, que si no miraría desde encima
    const [x, z] = f6.at((U0 + U1) / 2, 2.95)
    map.addSolid({ r: boxRing(x, z, (U1 - U0) / 2, 2.95, f6.ry), bottom: Y + 2.4, top: Y + 3.2 })
  }
  f6.box(U1 - U0 + 0.2, 0.26, 0.16, (U0 + U1) / 2, 2.2, VF, BLANCO, SMOOTH)
  for (const u of PIL) {
    f6.box(0.2, 2.9, 0.2, u, -0.7, VF, BLANCO, SMOOTH)
    choque(...f6.at(u, VF), 0.11, 0.11, f6.ry, 2.6)
  }
  for (const u of [U0, U1]) f6.box(0.12, 0.2, VF, u, 2.3, VF / 2, BLANCO, SMOOTH, 0.095)
  const vidriera = (u: number, v: number, l: number, r: number) => {
    const [x, z] = f6.at(u, v),
      f = new Fachada(g, t, x, Y, z, Math.sin(f6.ry + r), Math.cos(f6.ry + r), l),
      n = Math.max(2, Math.round(l / 1.15))
    f.box(l, 1.5, 0.12, 0, -0.7, 0, BLANCO, SMOOTH)
    f.box(l, 1.4, 0.03, 0, 0.8, 0, '#2c2723', GLASS)
    for (let k = 0; k <= n; k++) f.box(0.05, 1.42, 0.07, -l / 2 + (l * k) / n, 0.79, 0, BLANCO, SMOOTH)
    // de noche se ve luz dentro
    for (const s of [0, Math.PI]) {
      const q = s ? new Fachada(g, t, x, Y, z, -f.nx, -f.nz, l) : f
      q.text('vidrio', 128, l - 0.06, 1.34, 0, 1.5, 0.02, (k, W, H) => {
        const d = k.createLinearGradient(0, 0, 0, H)
        d.addColorStop(0, 'rgba(214,160,92,.62)')
        d.addColorStop(0.5, 'rgba(120,82,48,.45)')
        d.addColorStop(1, 'rgba(40,30,24,.25)')
        k.fillStyle = d
        k.fillRect(0, 0, W, H)
      })
    }
    choque(x, z, l / 2, 0.08, f.ry, 2.4)
  }
  vidriera((U0 + PIL[1]) / 2, VF, PIL[1] - U0 - 0.2, 0)
  vidriera((PIL[1] + PIL[2]) / 2, VF, PIL[2] - PIL[1] - 0.2, 0)
  vidriera(U0, VF / 2 + 0.1, VF - 0.4, -Math.PI / 2)
  // luminarias bajo el techo, encendidas con los rótulos
  for (const [u, v] of [
    [-2.3, 3.4],
    [1.2, 3.4],
    [3.8, 3.4],
  ]) {
    f6.box(1.2, 0.05, 0.16, u, 2.6, v, '#d9d9d5', SMOOTH, 0.095)
    f6.text(
      'luz',
      64,
      1.16,
      0.13,
      u,
      2.585,
      v,
      (k, W, H) => {
        k.fillStyle = '#ffe6b8'
        k.fillRect(0, 0, W, H)
      },
      -Math.PI / 2,
    )
  }
  // y su resplandor en la pared de la puerta y en el suelo
  const halo = (k: CanvasRenderingContext2D, W: number, H: number) => {
    k.save()
    k.scale(W, H)
    const d = k.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5)
    for (const [e, a] of [
      [0, 0.6],
      [0.5, 0.38],
      [1, 0],
    ])
      d.addColorStop(e, `rgba(255,214,150,${a})`)
    k.fillStyle = d
    k.fillRect(0, 0, 1, 1)
    k.restore()
  }
  f6.text('pared', 128, 7, 3.6, PU, 1.5, 0.045, (k, W, H) => {
    halo(k, W, H)
    // sin el hueco de la puerta: vista de lado, la taparía
    k.clearRect(W * 0.34, H * 0.22, W * 0.32, H)
  })
  {
    const cota = (v: number) => map.terrain(...f6.at(1, v)) + 0.09 - Y
    f6.text('halo', 128, 7.4, 4.8, PU, (cota(0.6) + cota(5.4)) / 2, 3, halo, Math.PI / 2 - Math.atan((cota(0.6) - cota(5.4)) / 4.8))
  }

  // ---- suelo: explanada de tierra y grava gris, sin asfaltar ni pintar; paño oscuro y terraza blanca ----
  // hacia el talud del sur se funde con la tierra, sin borde recto
  const sur = CALIU.suelo.slice(24),
    claro = new THREE.Color('#a6a5a2'),
    oscuro = new THREE.Color('#7f7f7c'),
    tierra = new THREE.Color('#958873'),
    alSur = (x: number, z: number) => {
      let b = 1e9
      for (let i = 0; i + 3 < sur.length; i += 2) {
        const dx = sur[i + 2] - sur[i],
          dz = sur[i + 3] - sur[i + 1],
          k = Math.min(1, Math.max(0, ((x - sur[i]) * dx + (z - sur[i + 1]) * dz) / (dx * dx + dz * dz)))
        b = Math.min(b, Math.hypot(x - sur[i] - dx * k, z - sur[i + 1] - dz * k))
      }
      return b
    }
  const mancha = (x: number, z: number) => {
    const n = (k: number, f: number) => Math.sin(x * f + k) * Math.sin(z * f * 1.17 + k * 2.3)
    return Math.min(1, Math.max(0, 0.42 + 0.34 * n(1, 0.31) + 0.26 * n(4, 0.83) + 0.2 * n(7, 1.9)))
  }
  manto(
    map,
    g,
    punto,
    CALIU.suelo,
    0.05,
    (x, z) => tierra.clone().lerp(claro.clone().lerp(oscuro, mancha(x, z)), Math.min(1, alSur(x, z) / 3.5)),
    L.gravel + 1,
    4,
  )
  // rodadas: tierra apisonada por donde entran, maniobran y salen los coches
  for (const via of [
    [
      [225.5, 879.2],
      [232, 878.5],
      [240, 878.6],
      [247, 880.2],
      [253, 882.6],
      [257.5, 885.6],
    ],
    [
      [229.5, 875.8],
      [237, 874.6],
      [245, 873.6],
      [251, 873.8],
      [255, 876.4],
    ],
    [
      [231, 877.6],
      [236.5, 878.8],
      [240.4, 881.2],
      [241.6, 883.6],
    ],
  ] as P2[][]) {
    const c = new THREE.CatmullRomCurve3(via.map(([x, z]) => new THREE.Vector3(x, 0, z))),
      N = Math.ceil(c.getLength() / 0.8)
    for (const s of [-0.74, 0.74]) {
      let antes: [number, number] | null = null
      for (let i = 0; i <= N; i++) {
        const p = c.getPointAt(i / N),
          t = c.getTangentAt(i / N),
          // se borran en los extremos
          k = Math.min(1, Math.min(i, N - i) / 5),
          v = [-0.2, 0.2].map(e => {
            const x = p.x - t.z * (s + e),
              z = p.z + t.x * (s + e),
              base = claro.clone().lerp(oscuro, mancha(x, z))
            return punto(g, x, map.terrain(x, z) + 0.085, z, base.multiplyScalar(1 - 0.17 * k), L.gravel + 1)
          }) as [number, number]
        if (antes) g.idx.push(antes[0], antes[1], v[0], antes[1], v[1], v[0])
        antes = v
      }
    }
  }
  // chopos altos tras los coches y al otro lado de la casa
  for (const [x, z, k] of [
    [240.5, 894.6, 52],
    [245, 896.8, 60],
    [249.6, 899.8, 56],
    [234, 891.8, 46],
    [283.5, 880.6, 54],
    [287.5, 884.5, 60],
    [291, 889.5, 50],
  ]) {
    map.orto.trees.push(x, z, k)
    ;(map.orto.fijos ??= new Set()).add(x)
    ;(map.orto.chopos ??= new Set()).add(x)
  }
  manto(map, g, punto, [262.4, 877.3, 268.2, 879.4, 267.4, 885.9, 261.6, 883.4], 0.09, '#a39c90', L.asphalt + 1)
  manto(map, g, punto, [268.6, 879, 277.6, 883.6, 275.8, 886.9, 267.8, 886.4], 0.09, '#ece8de', L.losa + 1)

  // ---- mesas: cinco en la terraza y dos bajo el porche ----
  const conjunto = (x: number, z: number, a: number, n: number, sombra: boolean) => {
    const f = M(x, z, Math.sin(a), Math.cos(a)),
      y = sombra ? 0.09 : 0.05
    mesa(f, 0, y, 0, '#4d4238')
    for (let k = 0; k < n; k++) {
      const e = (k * 2 * Math.PI) / n,
        u = Math.sin(e) * 0.76,
        v = Math.cos(e) * 0.76,
        [X, Z] = f.at(u, v),
        dy = map.terrain(X, Z) - f.y + y
      silla(f, u, dy, v, e + Math.PI, 'negra')
      o.seats.push({ place: 'caliu', x: X, y: f.y + dy, z: Z, yaw: f.ry + e + Math.PI })
    }
    choque(x, z, 0.4, 0.4, f.ry, 0.9)
    if (!sombra) return
    // parasol rojo liso; por dentro, la misma lona del revés
    f.cyl(0.03, 0.03, 2.55, 0, y, 0, '#d9d9d5', METAL, 8)
    for (const s of [1, -1])
      f.add(
        new THREE.ConeGeometry(1.42, 0.5, 8, 1, true).scale(s, 1, 1),
        0,
        2.45 + s * 0.01,
        0,
        s > 0 ? '#b02a2c' : '#8f2426',
        L.canvas + 1,
      )
  }
  for (const [i, [x, z]] of (
    [
      [270, 881.5],
      [273, 882.5],
      [275.5, 884.5],
      [270, 885],
      [273, 885.5],
    ] as P2[]
  ).entries())
    conjunto(x, z, f6.ry + (i % 2) * 0.5, 4, true)
  for (const [u, v] of [
    [-2.4, 3.7],
    [3.9, 3.7],
  ]) {
    const [x, z] = f6.at(u, v)
    conjunto(x, z, f6.ry + 0.3, 4, false)
  }
}
