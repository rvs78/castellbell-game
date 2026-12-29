/** Blindado de ruedas y camión de lona: diseño propio y genérico, sin emblemas ni armas. */
import * as THREE from 'three'
import { Geo } from '../world/geo'
import { CROMO, Ficha, formaDe, MATE, NEGRO, OPTICA, Piezas, PINTURA, rueda } from './cars'

const VERDE = '#4d5538',
  OSCURO = '#363d29',
  TIERRA = '#6b5f43',
  GOMA = '#1b1d1e'
/** Perfil lateral [z, y] extruido a lo ancho y centrado; `pinza` estrecha lo que pasa de `y0`. */
function perfil(P: number[][], w: number, y0 = 99, pinza = 0) {
  const s = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(z, y))),
    q = new THREE.ExtrudeGeometry(s, { depth: w - 0.06, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 })
  // la forma se dibuja en (z, y) y se extruye en x
  q.translate(0, 0, -(w - 0.06) / 2).rotateY(-Math.PI / 2)
  const p = q.getAttribute('position')
  for (let i = 0; i < p.count; i++) if (p.getY(i) > y0) p.setX(i, p.getX(i) * (1 - pinza * (p.getY(i) - y0)))
  q.computeVertexNormals()
  return q
}
export function construirMilitar(id: string, f: Ficha, o: { det: boolean; wheels: boolean }): Piezas {
  const g = new Geo(),
    l = new Geo(),
    fr = new Geo(),
    at = new Geo(),
    ax = formaDe(f).ax,
    W = f.W / 2,
    Z = f.L / 2
  g.layer = MATE
  const manchas = (L: number[][], w: number) => {
    for (const [z, y, a, b, c] of L) for (const k of [1, -1]) g.box(0.02, b, a, k * w, y, z, c ? TIERRA : OSCURO, 0, 0, z * 0.7)
  }
  if (id === 'blindado') {
    g.add(
      perfil(
        [
          [-Z, 0.95],
          [-Z + 0.25, 0.55],
          [Z - 0.7, 0.55],
          [Z, 1.05],
          [Z - 0.95, 1.62],
          [Z - 1.5, 2.02],
          [-Z + 0.2, 2.02],
        ],
        f.W - 0.34,
        1.2,
        0.16,
      ),
      VERDE,
    )
    // guardabarros corridos sobre las seis ruedas
    for (const k of [1, -1]) {
      g.box(0.36, 0.07, f.L - 1.1, k * (W - 0.18), 1.17, -0.15, OSCURO)
      g.box(0.05, 0.3, 1.1, k * (W - 0.25), 1.4, 0.4, OSCURO)
      g.box(0.12, 0.2, 0.6, k * (W - 0.1), 1.32, -1.5, TIERRA)
    }
    manchas(
      [
        [1.2, 1.5, 0.8, 0.35, 1],
        [-0.6, 1.62, 1.1, 0.28, 0],
        [-2, 1.45, 0.7, 0.4, 1],
      ],
      W - 0.2,
    )
    // escotillas, cúpula de observación y visores
    g.cyl(0.52, 0.6, 0.34, 0, 2.17, 0.5, VERDE, 12)
    g.cyl(0.36, 0.36, 0.06, 0, 2.37, 0.5, OSCURO, 12)
    g.cyl(0.3, 0.3, 0.07, 0.5, 2.05, 1.35, OSCURO, 10)
    g.box(0.7, 0.05, 0.8, 0, 2.05, -1.6, OSCURO)
    g.layer = NEGRO
    for (const x of [-0.6, 0, 0.6]) g.box(0.36, 0.13, 0.03, x, 1.78, Z - 1.13, '#1c2a30', 0, 0, -0.63)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      g.box(0.18, 0.1, 0.02, Math.sin(a) * 0.565, 2.2, 0.5 + Math.cos(a) * 0.565, '#1c2a30', a)
    }
    g.layer = MATE
    g.cyl(0.012, 0.012, 1.6, -0.7, 2.8, -1.9, GOMA, 5)
    for (const [x, z] of [
      [0.95, Z - 0.35],
      [-0.95, Z - 0.35],
    ])
      g.box(0.3, 0.24, 0.2, x, 1.2, z, OSCURO)
  } else {
    // bastidor, cabina adelantada y caja con lona
    g.box(1, 0.22, f.L - 0.5, 0, 0.82, -0.1, GOMA)
    g.add(
      perfil(
        [
          [Z - 1.95, 0.75],
          [Z - 0.08, 0.75],
          [Z, 1.55],
          [Z - 0.28, 2.5],
          [Z - 0.5, 2.62],
          [Z - 1.95, 2.62],
        ],
        f.W - 0.12,
        1.6,
        0.09,
      ),
      VERDE,
    )
    g.layer = NEGRO
    g.box(1.85, 0.68, 0.03, 0, 2.02, Z - 0.1, '#1c2a30', 0, 0, -0.285)
    for (const k of [1, -1]) g.box(0.03, 0.55, 0.85, k * (W - 0.085), 2.05, Z - 0.95, '#1c2a30', 0, 0, 0, k * 0.09)
    g.layer = MATE
    g.box(1.9, 0.3, 0.06, 0, 1.3, Z + 0.01, OSCURO)
    g.box(f.W, 0.26, 0.18, 0, 0.72, Z - 0.02, OSCURO)
    for (const k of [1, -1]) g.box(0.07, 0.34, 0.16, k * (W + 0.08), 2.05, Z - 0.35, GOMA)
    const c0 = -Z,
      c1 = Z - 2.1,
      m = (c0 + c1) / 2,
      n = c1 - c0
    g.box(f.W, 0.1, n, 0, 1.08, m, OSCURO)
    for (const k of [1, -1]) g.box(0.06, 0.55, n, k * (W - 0.03), 1.38, m, VERDE)
    g.box(f.W, 0.55, 0.06, 0, 1.38, c0 + 0.03, VERDE)
    // lona sobre arquillos
    const lona = new THREE.CylinderGeometry(W - 0.04, W - 0.04, n - 0.04, o.det ? 18 : 10, 1, false, Math.PI / 2, Math.PI)
    g.add(lona.rotateX(Math.PI / 2).scale(1, 0.55, 1), TIERRA, new THREE.Matrix4().setPosition(0, 2.35, m))
    for (const k of [1, -1]) g.box(0.03, 0.74, n - 0.04, k * (W - 0.05), 2, m, TIERRA)
    g.box(f.W - 0.1, 0.74, 0.03, 0, 2, c1 - 0.03, TIERRA)
    g.box(f.W - 0.1, 0.74, 0.03, 0, 2, c0 + 0.04, '#2b2d22')
    if (o.det) for (let i = 1; i < 4; i++) g.box(f.W - 0.06, 0.76, 0.05, 0, 2, c0 + (n * i) / 4, '#5d5239')
    manchas(
      [
        [-0.6, 1.4, 1, 0.3, 1],
        [-2.3, 1.38, 0.8, 0.34, 0],
        [Z - 1, 1.35, 0.7, 0.4, 0],
      ],
      W - 0.005,
    )
    g.box(0.3, 0.45, 0.8, W - 0.25, 0.85, -0.1, OSCURO)
  }
  // faros, pilotos y rueda central
  const zf = id === 'blindado' ? Z - 0.24 : Z + 0.045,
    yf = id === 'blindado' ? 1.2 : 1.32,
    xf = id === 'blindado' ? 0.95 : 0.8
  for (const k of [1, -1]) {
    g.layer = CROMO
    g.cyl(0.1, 0.1, 0.03, k * xf, yf, zf, '#9ba0a4', 12, 0, Math.PI / 2)
    g.layer = OPTICA
    g.cyl(0.085, 0.085, 0.034, k * xf, yf, zf, '#f3f1e2', 12, 0, Math.PI / 2)
    g.box(0.12, 0.16, 0.03, k * (W - 0.32), 1, -Z - 0.01, '#8e1016')
    l.box(0.15, 0.15, 0.01, k * xf, yf, zf + 0.025, '#fff4d8')
    fr.box(0.12, 0.16, 0.01, k * (W - 0.32), 1, -Z - 0.035, '#ff2a1a')
    at.box(0.07, 0.07, 0.01, k * (W - 0.5), 1, -Z - 0.035, '#ffffff')
    const medio = id === 'blindado' ? (ax[0] + ax[1]) / 2 : ax[1] + f.r * 2.15
    rueda(g, f, new THREE.Matrix4().makeTranslation(k * (W - 0.17), f.r, medio), k, false)
    if (o.wheels) for (const a of ax) rueda(g, f, new THREE.Matrix4().makeTranslation(k * (W - 0.17), f.r, a), k, false)
  }
  g.layer = PINTURA
  return { body: g.build(), glass: null, luces: l.build(), freno: fr.build(), atras: at.build() }
}
