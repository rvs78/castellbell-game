/** Interior de la Sagrada Família de la Bauma. Un tramo sale de una foto del autor: pilares gruesos, arcos apuntados de dos en dos, ventanas altas y bancos de madera.
 * El presbiterio, la bóveda y la pared de los pies no se ven en ella: son aproximados. */
import * as THREE from 'three'
import { mat } from '../world/geo'
import { rnd } from '../world/map'
import { L, METAL, SMOOTH } from '../world/surface'
import { PLANTAS, type Obra } from './plantas'

const PI = Math.PI,
  /** Medio ancho de la nave central, de las laterales y largo de un tramo. */
  NAVE = 4.4,
  LADO = 6.8,
  VANO = 6.1,
  FIN = -6.1,
  PIE = 12.2,
  FONDO = -12.5,
  /** Arranque de los arcos, techo de las laterales y arranque de la bóveda. */
  ARCO = 3.05,
  BAJA = 5.7,
  IMPOSTA = 9.6,
  PRESB = 0.36,
  YESO = L.plaster + 1,
  PIEDRA = L.concrete + 1,
  MADERA = L.wood + 1,
  CAL = '#ded6c4',
  SILLAR = '#a89a7c',
  NOGAL = '#4a3022',
  ROBLE = '#7a5233',
  VIDRIOS = ['#a8372a', '#d9962f', '#e3b659', '#2c558f', '#3a7350', '#ead9a4', '#7fa9b8']

/** Contorno de un arco apuntado desde el suelo. */
function ojiva<T extends THREE.Path>(s: T, x: number, w: number, y: number, h: number, f: number) {
  s.moveTo(x - w / 2, y)
  s.lineTo(x + w / 2, y)
  s.lineTo(x + w / 2, h)
  s.quadraticCurveTo(x + w * 0.44, h + f * 0.64, x, h + f)
  s.quadraticCurveTo(x - w * 0.44, h + f * 0.64, x - w / 2, h)
  return s
}
const extrude = (s: THREE.Shape, depth: number, curveSegments = 8) =>
  new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments }).translate(0, 0, -depth / 2)
/** Moldura de un arco: solo la banda, sin las jambas. */
function banda(w: number, h: number, f: number, g: number, d: number) {
  const s = new THREE.Shape()
  s.moveTo(w / 2, h)
  s.quadraticCurveTo(w * 0.44, h + f * 0.64, 0, h + f)
  s.quadraticCurveTo(-w * 0.44, h + f * 0.64, -w / 2, h)
  s.lineTo(-w / 2 - g, h)
  s.quadraticCurveTo(-w * 0.44 - g, h + f * 0.68, 0, h + f + g * 1.25)
  s.quadraticCurveTo(w * 0.44 + g, h + f * 0.68, w / 2 + g, h)
  return extrude(s, d)
}

function iglesia(o: Obra) {
  const { r, g, casco } = o,
    vidrio = new THREE.MeshBasicMaterial({ vertexColors: true }),
    vid: THREE.BufferGeometry[] = []
  // penumbra de iglesia: menos luz de relleno que en un bar
  for (const l of r.scene.children) {
    if (l instanceof THREE.HemisphereLight) {
      l.intensity *= 0.62
      l.color.set('#f1efe8')
    } else if (l instanceof THREE.DirectionalLight) l.intensity *= 0.8
  }
  r.ambiente *= 0.7
  /** Pieza con capa, en la envolvente o entre los muebles. */
  const pon = (q: THREE.BufferGeometry, capa: number, c: string, x: number, y: number, z: number, a = 0, G = casco) => {
    G.layer = capa
    G.add(q, c, mat(x, y, z, 0, a))
    G.layer = 0
  }
  /** Vidriera apuntada de paños de colores; `a` la orienta. */
  const vidriera = (x: number, y: number, z: number, w: number, h: number, a: number, semilla: number, claro = false) => {
    pon(
      new THREE.ShapeGeometry(ojiva(new THREE.Shape(), 0, w, 0, h, w * 1.1)),
      SMOOTH,
      '#1d1a17',
      x - Math.sin(a) * 0.012,
      y,
      z - Math.cos(a) * 0.012,
      a,
    )
    const f = w * 1.1,
      filas = Math.max(4, Math.round((h + f) / 0.17))
    for (let i = 0; i < filas; i++)
      for (let j = 0; j < 3; j++) {
        const y0 = (i * (h + f)) / filas,
          y1 = ((i + 1) * (h + f)) / filas,
          ancho = (q: number) => (q <= h ? w : w * Math.sqrt(Math.max(0, 1 - ((q - h) / f) ** 1.7))),
          s = new THREE.Shape(),
          a0 = ancho(y0),
          a1 = ancho(y1),
          u = (q: number, k: number) => q * ((k + (k > j ? -0.045 : 0.045)) / 3 - 0.5)
        s.moveTo(u(a0, j), y0 + 0.012)
        s.lineTo(u(a0, j + 1), y0 + 0.012)
        s.lineTo(u(a1, j + 1), y1)
        s.lineTo(u(a1, j), y1)
        const q = new THREE.ShapeGeometry(s).applyMatrix4(mat(x, y, z, 0, a)),
          c = new THREE.Color(
            claro
              ? ['#dfe6df', '#d3dde0', '#e8e4cf'][(i + j) % 3]
              : j === 1 && i > 1 && i < filas - 2
                ? '#f0e3b8'
                : VIDRIOS[Math.floor(rnd(i * 3.3 + j * 7 + semilla) * 7)],
          ).multiplyScalar(claro ? 0.86 : 0.75 + rnd(i + j * 5 + semilla) * 0.4),
          n = q.attributes.position.count
        q.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3))
        vid.push(q)
      }
  }
  /** Marco abocinado de piedra. */
  const recerco = (x: number, y: number, z: number, w: number, h: number, a: number) => {
    const s = ojiva(new THREE.Shape(), 0, w + 0.34, -0.17, h, w * 1.1 + 0.2)
    s.holes.push(ojiva(new THREE.Path(), 0, w, 0, h, w * 1.1))
    pon(extrude(s, 0.12), PIEDRA, '#94886c', x, y, z, a)
  }

  // ---- suelo de terrazo, con la calle central clara ----
  o.suelo('#8f8778', L.granite + 1, -LADO, LADO, FONDO, PIE + 2.4)
  o.suelo('#b9b3a4', L.granite + 1, -0.95, 0.95, FIN, PIE + 0.3, 0.006)

  // ---- muros exteriores ----
  for (const s of [-1, 1]) {
    const x = s * LADO
    if (s < 0) o.pano(x, PIE + 2.4, x, FONDO, 0, BAJA, CAL, YESO)
    else o.pano(x, FONDO, x, PIE + 2.4, 0, BAJA, CAL, YESO)
    if (s < 0) o.zocalo(x, PIE, x, FIN, 0.18, SILLAR, PIEDRA)
    else o.zocalo(x, FIN, x, PIE, 0.18, SILLAR, PIEDRA)
    // techo de la nave lateral
    casco.layer = YESO
    casco.add(
      new THREE.PlaneGeometry(LADO - NAVE + 0.3, PIE - FIN),
      '#cfc4aa',
      mat((s * (LADO + NAVE - 0.3)) / 2, BAJA, (PIE + FIN) / 2, PI / 2),
    )
    casco.layer = 0
  }

  // ---- tramos ----
  for (const s of [-1, 1]) {
    const a = (-s * PI) / 2,
      X = s * NAVE
    for (let i = 0; i < 3; i++) {
      const zc = PIE - (i + 0.5) * VANO,
        W = VANO / 2 - 0.62
      // muro de la nave: dos arcos abajo y el hueco de las ventanas arriba
      const m = new THREE.Shape()
      m.moveTo(-VANO / 2, ARCO)
      for (const k of [-1, 1]) {
        const c = (k * VANO) / 4
        m.lineTo(c - W / 2, ARCO)
        m.quadraticCurveTo(c - W * 0.44, ARCO + 1.05, c, ARCO + 1.65)
        m.quadraticCurveTo(c + W * 0.44, ARCO + 1.05, c + W / 2, ARCO)
      }
      m.lineTo(VANO / 2, ARCO)
      m.lineTo(VANO / 2, IMPOSTA)
      m.lineTo(-VANO / 2, IMPOSTA)
      m.closePath()
      const h = new THREE.Path()
      h.moveTo(-1.75, 6)
      h.lineTo(1.75, 6)
      h.lineTo(1.75, 9)
      h.lineTo(-1.75, 9)
      h.closePath()
      m.holes.push(h)
      pon(extrude(m, 0.5), YESO, CAL, X, 0, zc, a)
      for (const k of [-1, 1]) {
        const z = zc + (k * VANO) / 4
        pon(banda(W, ARCO, 1.65, 0.16, 0.62), PIEDRA, SILLAR, X, 0, z, a)
        pon(banda(W + 0.32, ARCO, 1.65 + 0.2, 0.1, 0.56), PIEDRA, '#968a6e', X, 0, z, a)
        // vidriera de la nave lateral
        const x = s * (LADO - 0.03)
        vidriera(x, 1.65, z, 0.4, 1.3, a, i * 5 + k + s * 3)
        recerco(x - s * 0.03, 1.65, z, 0.42, 1.3, a)
      }
      // ventanas altas: fondo, alféizar inclinado y dos parteluces
      const xf = X + s * 0.32
      pon(new THREE.PlaneGeometry(3.6, 3.2), YESO, '#a89d86', xf, 7.5, zc, a)
      pon(new THREE.BoxGeometry(3.5, 0.06, 0.62).rotateX(0.62), PIEDRA, SILLAR, X + s * 0.05, 6.14, zc, a)
      for (const k of [-0.58, 0.58]) pon(new THREE.BoxGeometry(0.16, 3, 0.46), PIEDRA, SILLAR, X + s * 0.03, 7.5, zc + k, a)
      for (const k of [-1.16, 0, 1.16]) vidriera(xf - s * 0.02, 6.5, zc + k, 0.62, k ? 1.35 : 1.7, a, 0, true)
      // columna delgada en medio del tramo
      const c = [X, zc] as const
      pon(new THREE.CylinderGeometry(0.19, 0.21, 2.45, 14), PIEDRA, SILLAR, c[0], 1.4, c[1], 0, g)
      pon(new THREE.CylinderGeometry(0.3, 0.34, 0.2, 14), PIEDRA, SILLAR, c[0], 0.1, c[1], 0, g)
      pon(new THREE.BoxGeometry(0.46, 0.2, 0.46), PIEDRA, SILLAR, c[0], 2.72, c[1], 0, g)
      pon(new THREE.BoxGeometry(0.6, 0.24, 0.6), PIEDRA, SILLAR, c[0], 2.93, c[1], 0, g)
      r.solid(c[0], c[1], 0.26, 0.26, 3)
    }
    // pilares, ménsula y haz de baquetones hasta la bóveda
    for (let i = 0; i < 4; i++) {
      const z = PIE - i * VANO - (i ? 0 : 0.35)
      pon(new THREE.CylinderGeometry(0.56, 0.58, 2.4, 22), PIEDRA, SILLAR, X, 1.2, z, 0, g)
      pon(new THREE.CylinderGeometry(0.68, 0.7, 0.16, 22), PIEDRA, '#968a6e', X, 0.08, z, 0, g)
      pon(new THREE.BoxGeometry(1.42, 0.24, 1.42), PIEDRA, SILLAR, X, 2.52, z, 0, g)
      pon(new THREE.BoxGeometry(1.2, 0.28, 1.2), PIEDRA, SILLAR, X, 2.78, z, 0, g)
      pon(new THREE.BoxGeometry(1.02, 0.16, 1.02), PIEDRA, '#968a6e', X, 3, z, 0, g)
      for (const k of [-0.28, 0.28]) {
        pon(new THREE.CylinderGeometry(0.15, 0.15, IMPOSTA - 3, 12), PIEDRA, SILLAR, X - s * 0.3, (IMPOSTA + 3) / 2, z + k)
        pon(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 12), PIEDRA, '#968a6e', X - s * 0.3, 3.14, z + k)
      }
      pon(new THREE.BoxGeometry(0.5, 0.24, 1), PIEDRA, SILLAR, X - s * 0.28, IMPOSTA, z)
      r.solid(X, z, 0.6, 0.6, 3)
    }
    pon(new THREE.BoxGeometry(0.16, 0.14, PIE - FONDO), PIEDRA, SILLAR, X - s * 0.28, 5.55, (PIE + FONDO) / 2)
  }

  // ---- bóveda apuntada con arcos fajones ----
  const perfil = Array.from({ length: 11 }, (_, i) => {
    const t = (i / 10) * 2 - 1
    return [t * (NAVE - 0.22), IMPOSTA + 3.1 * (1 - Math.abs(t) ** 1.75)] as const
  })
  for (let i = 0; i < 10; i++) {
    const [x0, y0] = perfil[i],
      [x1, y1] = perfil[i + 1],
      l = Math.hypot(x1 - x0, y1 - y0),
      q = new THREE.PlaneGeometry(l, PIE + 2.4 - FONDO).rotateX(PI / 2).rotateZ(Math.atan2(y1 - y0, x1 - x0))
    pon(q, YESO, '#cdc2a8', (x0 + x1) / 2, (y0 + y1) / 2, (PIE + 2.4 + FONDO) / 2)
    for (const z of [PIE - 0.35, PIE - VANO, PIE - 2 * VANO, FIN, FONDO + 0.2])
      pon(
        new THREE.BoxGeometry(l + 0.06, 0.24, 0.5).rotateZ(Math.atan2(y1 - y0, x1 - x0)),
        PIEDRA,
        SILLAR,
        (x0 + x1) / 2,
        (y0 + y1) / 2 - 0.08,
        z,
      )
  }

  // ---- presbiterio ----
  for (const s of [-1, 1]) {
    // la cabecera queda cerrada a los lados, con la puerta de la sacristía
    o.g.layer = YESO
    o.g.box(LADO - NAVE + 0.25, BAJA, FIN - FONDO, (s * (LADO + NAVE - 0.25)) / 2, BAJA / 2, (FIN + FONDO) / 2, CAL)
    o.g.layer = 0
    o.tope(...((s < 0 ? [-LADO, -NAVE + 0.25] : [NAVE - 0.25, LADO]) as [number, number]), FONDO, FIN, 3)
    if (s < 0) o.pano(-NAVE + 0.25, FIN, -NAVE + 0.25, FONDO, BAJA, IMPOSTA, CAL, YESO)
    else o.pano(NAVE - 0.25, FONDO, NAVE - 0.25, FIN, BAJA, IMPOSTA, CAL, YESO)
    for (const z of [-8, -10.4]) {
      vidriera(s * (NAVE - 0.27), 6.6, z, 0.6, 1.6, (-s * PI) / 2, z + s, true)
      recerco(s * (NAVE - 0.3), 6.6, z, 0.62, 1.6, (-s * PI) / 2)
    }
  }
  o.puerta(5.6, FIN + 0.01, 0, 0.85, '#5a3a24')
  o.pano(-NAVE, FONDO, NAVE, FONDO, 0, IMPOSTA + 3.4, CAL, YESO)
  pon(banda(6.2, 3.4, 4.4, 0.34, 0.3), PIEDRA, SILLAR, 0, 0, FONDO + 0.12)
  for (const s of [-1, 1]) pon(new THREE.BoxGeometry(0.34, 3.4, 0.3), PIEDRA, SILLAR, s * 3.27, 1.7, FONDO + 0.12)
  for (const [x, h] of [
    [-1.5, 1.9],
    [0, 2.5],
    [1.5, 1.9],
  ]) {
    vidriera(x, 4.1, FONDO + 0.04, 0.62, h - 0.4, 0, x * 9 + 20)
    recerco(x, 4.1, FONDO + 0.06, 0.64, h - 0.4, 0)
  }
  const grada = (z0: number, h: number, w: number) => {
    pon(new THREE.BoxGeometry(w * 2, 0.18, z0 - FONDO), L.granite + 1, '#b5ad9b', 0, h - 0.09, (z0 + FONDO) / 2, 0, g)
    r.tarimas.push([-w, w, FONDO, z0, h])
  }
  grada(-6.9, PRESB / 2, NAVE - 0.25)
  grada(-7.3, PRESB, NAVE - 0.25)
  const K = PRESB,
    caja = (capa: number, w: number, h: number, d: number, x: number, y: number, z: number, c: string) => {
      g.layer = capa
      g.box(w, h, d, x, y + h / 2, z, c)
      g.layer = 0
    }
  // altar de piedra con mantel, sagrario, ambón y sede
  caja(PIEDRA, 1.9, 0.85, 0.72, 0, K, -9.4, SILLAR)
  caja(PIEDRA, 2.2, 0.12, 0.95, 0, K + 0.85, -9.4, '#cfc3a8')
  caja(SMOOTH, 2.24, 0.02, 0.6, 0, K + 0.97, -9.4, '#f3efe4')
  for (const s of [-1, 1]) {
    caja(SMOOTH, 0.02, 0.34, 0.6, s * 1.12, K + 0.64, -9.4, '#f3efe4')
    pon(new THREE.CylinderGeometry(0.03, 0.06, 0.22, 10), METAL, '#c9a24a', s * 0.85, K + 1.1, -9.4, 0, g)
    pon(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 8), SMOOTH, '#f1ead6', s * 0.85, K + 1.33, -9.4, 0, g)
    pon(new THREE.ConeGeometry(0.018, 0.06, 6), 0, '#ffd27a', s * 0.85, K + 1.48, -9.4, 0, o.luz)
  }
  r.solid(0, -9.4, 1.15, 0.5, 1.4)
  caja(PIEDRA, 0.7, 1.15, 0.5, 0, K, FONDO + 0.45, SILLAR)
  caja(METAL, 0.46, 0.52, 0.36, 0, K + 1.15, FONDO + 0.45, '#b8923f')
  r.solid(0, FONDO + 0.45, 0.4, 0.35, 2)
  caja(MADERA, 0.5, 1.05, 0.4, -2.5, K, -8.1, ROBLE)
  pon(new THREE.BoxGeometry(0.62, 0.05, 0.5).rotateX(0.4), MADERA, ROBLE, -2.5, K + 1.12, -8.1, 0, g)
  r.solid(-2.5, -8.1, 0.32, 0.28, 1.5)
  for (const x of [2.1, 2.85]) {
    caja(MADERA, 0.6, 0.46, 0.55, x, K, -11, NOGAL)
    caja(MADERA, 0.6, 1.1, 0.07, x, K, -11.28, NOGAL)
    r.solid(x, -11, 0.32, 0.32, 1.4)
  }
  // cruz de madera en su pie, junto al primer pilar, como en la foto
  const cruz = (x: number, z: number, y: number, h: number, G = g) => {
    pon(new THREE.BoxGeometry(0.1, h, 0.07), MADERA, '#2f1e14', x, y + h / 2, z, 0, G)
    pon(new THREE.BoxGeometry(h * 0.48, 0.1, 0.07), MADERA, '#2f1e14', x, y + h * 0.74, z, 0, G)
  }
  cruz(-3.3, -5.7, 0, 2.3)
  caja(MADERA, 0.5, 0.14, 0.5, -3.3, 0, -5.7, '#2f1e14')
  r.solid(-3.3, -5.7, 0.28, 0.28, 2.2)
  cruz(0, FONDO + 0.2, 2.4, 1.5, casco)

  // ---- asientos: butacas de madera delante y bancos corridos detrás ----
  const butaca = (x: number, z: number) => {
    caja(MADERA, 0.44, 0.035, 0.4, x, 0.43, z, NOGAL)
    g.layer = MADERA
    g.box(0.44, 0.46, 0.03, x, 0.72, z + 0.22, NOGAL, 0, 0, 0.16)
    g.layer = 0
    for (const s of [-1, 1]) {
      caja(MADERA, 0.045, 0.05, 0.46, x + s * 0.25, 0.63, z, ROBLE)
      caja(MADERA, 0.04, 0.62, 0.05, x + s * 0.25, 0, z + 0.12, NOGAL)
    }
    caja(MADERA, 0.54, 0.04, 0.06, x, 0.02, z + 0.12, NOGAL)
  }
  const fila = (z: number, s: number, tipo: 'butacas' | 'banco') => {
    const x0 = 1.15,
      x1 = 3.35,
      xc = (s * (x0 + x1)) / 2
    if (tipo === 'butacas') for (let k = 0; k < 4; k++) butaca(s * (x0 + 0.28 + k * 0.55), z)
    else {
      caja(MADERA, x1 - x0, 0.045, 0.36, xc, 0.42, z, ROBLE)
      for (const y of [0.62, 0.84]) caja(MADERA, x1 - x0, 0.1, 0.035, xc, y, z + 0.22, ROBLE)
      caja(MADERA, x1 - x0, 0.04, 0.18, xc, 0.16, z + 0.5, ROBLE)
      for (const x of [x0 + 0.06, x1 - 0.06]) {
        caja(MADERA, 0.06, 0.95, 0.06, s * x, 0, z + 0.22, ROBLE)
        caja(MADERA, 0.06, 0.42, 0.34, s * x, 0, z, ROBLE)
      }
    }
    r.solid(xc, z + 0.06, (x1 - x0) / 2, 0.24, 0.95)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) fila(-3.9 + i * 0.98, s, 'butacas')
    for (let i = 0; i < 5; i++) fila(2.7 + i * 1.16, s, 'banco')
  }
  const sienta = (x: number, z: number) => r.spots.push({ x, z, r: 0.95, label: 'Sentarse', id: `sit:${x}:${z}:${PI}` })
  for (const [s, z] of [
    [1, -1.94],
    [-1, 0.02],
    [1, 3.86],
    [-1, 5.02],
  ])
    sienta(s * 1.43, z)

  // ---- lampadario de velas, pila y lámparas ----
  {
    const x = 5.9,
      z = 7.6,
      v = (r.items.velas = new THREE.Group())
    caja(METAL, 0.9, 0.05, 0.36, x, 0.85, z, '#2b2622')
    caja(METAL, 0.9, 0.05, 0.2, x, 1.02, z - 0.2, '#2b2622')
    for (const s of [-1, 1]) caja(METAL, 0.05, 0.85, 0.3, x + s * 0.4, 0, z, '#2b2622')
    for (let i = 0; i < 14; i++) {
      const X = x - 0.36 + (i % 7) * 0.12,
        alta = i > 6,
        Y = alta ? 1.07 : 0.9,
        Z = alta ? z - 0.2 : z + 0.05
      pon(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 8), SMOOTH, i % 3 ? '#b8322a' : '#e9e0cc', X, Y + 0.035, Z, 0, g)
      const l = new THREE.Mesh(LLAMA, FUEGO)
      l.position.set(X, Y + 0.11, Z)
      l.visible = rnd(i * 4.7) > 0.6
      v.add(l)
    }
    r.scene.add(v)
    r.solid(x, z - 0.05, 0.48, 0.25, 1.3)
    r.spots.push({ x, z: z + 0.75, r: 1, label: 'Encender una vela (1 €)', id: 'vela' })
  }
  pon(new THREE.CylinderGeometry(0.3, 0.12, 0.24, 14), PIEDRA, SILLAR, -2.2, 0.98, 11.5, 0, g)
  pon(new THREE.CylinderGeometry(0.12, 0.2, 0.86, 12), PIEDRA, SILLAR, -2.2, 0.43, 11.5, 0, g)
  r.solid(-2.2, 11.5, 0.3, 0.3, 1.2)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const z = PIE - (i + 0.5) * VANO,
        x = s * 2.3
      pon(new THREE.CylinderGeometry(0.012, 0.012, 5.6, 4), METAL, '#2b2622', x, 7.4, z)
      pon(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 10), METAL, '#3a332b', x, 4.55, z)
      pon(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 10), 0, '#ffdca0', x, 4.4, z, 0, o.luz)
    }

  // ---- pared de los pies: puerta de madera y rosetón ----
  o.pano(LADO, PIE + 0.3, 1.1, PIE + 0.3, 0, IMPOSTA + 3.4, CAL, YESO)
  o.pano(-1.1, PIE + 0.3, -LADO, PIE + 0.3, 0, IMPOSTA + 3.4, CAL, YESO)
  o.pano(1.1, PIE + 0.3, -1.1, PIE + 0.3, 3.3, IMPOSTA + 3.4, CAL, YESO)
  o.pano(1.1, PIE + 0.3, -1.1, PIE + 0.3, 0, 3.3, '#8a5530', MADERA)
  o.suelo('#4b463f', SMOOTH, -1, 1, PIE - 0.7, PIE + 0.1, 0.012)
  {
    const y = 8.6,
      z = PIE + 0.26,
      pieza = (q: THREE.BufferGeometry, u = 0, v = 0) => pon(q, PIEDRA, SILLAR, u, y + v, z - 0.05, PI)
    for (let i = 0; i < 16; i++)
      for (const [r0, r1] of [
        [0.5, 1.2],
        [1.2, 1.85],
      ]) {
        const q = new THREE.RingGeometry(r0, r1, 2, 1, (i * PI) / 8, PI / 8).applyMatrix4(mat(0, y, z, 0, PI)),
          c = new THREE.Color(VIDRIOS[(i * 3 + (r0 > 1 ? 2 : 0)) % 7]).multiplyScalar(0.9)
        q.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3),
        )
        vid.push(q.toNonIndexed())
      }
    {
      const q = new THREE.CircleGeometry(0.5, 14).applyMatrix4(mat(0, y, z, 0, PI))
      q.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(Array.from({ length: q.attributes.position.count }, () => [0.9, 0.72, 0.3]).flat(), 3),
      )
      vid.push(q.toNonIndexed())
    }
    pieza(new THREE.TorusGeometry(1.95, 0.17, 6, 32))
    pieza(new THREE.TorusGeometry(0.52, 0.06, 5, 16))
    for (let i = 0; i < 8; i++) {
      const t = (i * PI) / 4,
        e = t + PI / 8
      pon(new THREE.BoxGeometry(1.3, 0.08, 0.1).translate(1.2, 0, 0).rotateZ(t), PIEDRA, SILLAR, 0, y, z - 0.05, PI)
      pieza(new THREE.TorusGeometry(0.4, 0.05, 4, 10, PI).rotateZ(e - PI / 2), -Math.cos(e) * 1.38, Math.sin(e) * 1.38)
    }
  }
  r.spots.push({ x: 1.9, z: 11.2, r: 1, label: 'Leer la historia', id: 'historia:bauma' })
  o.texto('Sagrada Família de la Bauma', [1.9, PIE + 0.27], 1.55, PI, 0.9, 0.16, '#5a4a34', '#f2e8d0')

  // manchas de color que dejan en el suelo las vidrieras del lado del sol
  {
    const P: number[] = [],
      C: number[] = [],
      N = 6,
      M = 9
    for (let i = 0; i < 6; i++) {
      const z = PIE - ((i + 0.5) * VANO) / 2 - 0.5,
        en = (a: number, b: number) => {
          const k = Math.sin((a / N) * PI) * Math.sin((b / M) * PI),
            c = new THREE.Color(VIDRIOS[Math.floor(rnd(Math.floor(a / 2) * 3 + Math.floor(b / 2) * 7 + i) * 7)]).multiplyScalar(0.34 * k)
          P.push(LADO - 1.1 - b * 0.2, 0.012, z + (a / N - 0.5) * 0.75 - b * 0.07)
          C.push(c.r, c.g, c.b)
        }
      for (let a = 0; a < N; a++)
        for (let b = 0; b < M; b++)
          for (const [p, q] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 0],
            [1, 1],
            [0, 1],
          ])
            en(a + p, b + q)
    }
    const b = new THREE.BufferGeometry()
    b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3))
    const mancha = new THREE.MeshBasicMaterial({
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      m = new THREE.Mesh(b, mancha)
    m.userData.propio = true
    r.scene.add(m)
    r.vidrieras.push(mancha)
  }

  // vidrieras en una sola malla
  {
    const P: number[] = [],
      C: number[] = []
    for (const q of vid) {
      const n = q.index ? q.toNonIndexed() : q
      P.push(...n.attributes.position.array)
      C.push(...n.attributes.color.array)
      n.dispose()
      q.dispose()
    }
    const b = new THREE.BufferGeometry()
    b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    b.setAttribute('color', new THREE.Float32BufferAttribute(C, 3))
    vidrio.side = THREE.DoubleSide
    const m = new THREE.Mesh(b, vidrio)
    m.userData.propio = true
    m.matrixAutoUpdate = false
    r.scene.add(m)
    r.vidrieras.push(vidrio)
  }

  r.npc('Carme', 1.98, 1, PI, 'sit', 31)
  r.npc('Josep', -1.98, 3.86, PI, 'sit', 74)
  r.npc('Dolors', 5.1, 5.2, 2.6, 'idle', 19)
}
const LLAMA = new THREE.SphereGeometry(0.018, 6, 5).scale(1, 1.9, 1),
  FUEGO = new THREE.MeshBasicMaterial({ color: '#ffc766' })

PLANTAS.bauma = { w: LADO * 2, d: 25, x: 0, monta: iglesia }
