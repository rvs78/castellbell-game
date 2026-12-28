/** Motos, bicicletas y patinetes: geometría por piezas (cuadro, dirección, ruedas y bielas) y puntos de apoyo de quien los conduce. */
import * as THREE from 'three'
import { Geo, mat } from '../world/geo'
import { CROMO, MATE, NEGRO, OPTICA, PINTURA, TELA, malla } from './cars'

type P3 = [number, number, number]
export type Estilo = 'sh' | 'vespa' | 'senda' | 'naked' | 'deportiva' | 'mtb' | 'carretera' | 'electrica' | 'patin'
/** `r` y `z`: radio y eje de cada rueda (delantera, trasera). `H` y `lanza`: punto y ángulo del eje de dirección. `mano`: puño izquierdo. `pie`: reposapiés izquierdo o centro de bielas. */
export interface Dos {
  estilo: Estilo
  L: number
  W: number
  h: number
  r: [number, number]
  t: [number, number]
  z: [number, number]
  H: P3
  lanza: number
  cadera: [number, number]
  torso: number
  mano: P3
  pie: P3
  biela?: number
}
export const DOS: Record<Estilo, Dos> = {
  sh: {
    estilo: 'sh',
    L: 2.03,
    W: 0.74,
    h: 1.15,
    r: [0.32, 0.32],
    t: [0.05, 0.06],
    z: [0.68, -0.67],
    H: [0, 0.92, 0.42],
    lanza: 0.45,
    cadera: [0.94, -0.3],
    torso: 0.1,
    mano: [0.33, 1.05, 0.28],
    pie: [0.12, 0.33, 0.22],
  },
  vespa: {
    estilo: 'vespa',
    L: 1.86,
    W: 0.73,
    h: 1.12,
    r: [0.255, 0.255],
    t: [0.055, 0.06],
    z: [0.66, -0.64],
    H: [0, 0.9, 0.4],
    lanza: 0.42,
    cadera: [0.92, -0.28],
    torso: 0.06,
    mano: [0.33, 1.02, 0.26],
    pie: [0.12, 0.3, 0.2],
  },
  senda: {
    estilo: 'senda',
    L: 2.05,
    W: 0.8,
    h: 1.2,
    r: [0.35, 0.33],
    t: [0.042, 0.055],
    z: [0.74, -0.66],
    H: [0, 1, 0.4],
    lanza: 0.46,
    cadera: [1.02, -0.2],
    torso: 0.16,
    mano: [0.37, 1.16, 0.24],
    pie: [0.2, 0.4, -0.12],
  },
  naked: {
    estilo: 'naked',
    L: 2.08,
    W: 0.75,
    h: 1.12,
    r: [0.305, 0.315],
    t: [0.06, 0.088],
    z: [0.72, -0.68],
    H: [0, 0.98, 0.42],
    lanza: 0.42,
    cadera: [0.95, -0.24],
    torso: 0.4,
    mano: [0.34, 1.08, 0.27],
    pie: [0.2, 0.42, -0.24],
  },
  deportiva: {
    estilo: 'deportiva',
    L: 2.02,
    W: 0.66,
    h: 1.16,
    r: [0.3, 0.305],
    t: [0.05, 0.062],
    z: [0.69, -0.66],
    H: [0, 0.92, 0.4],
    lanza: 0.42,
    cadera: [0.9, -0.3],
    torso: 0.62,
    mano: [0.28, 0.94, 0.3],
    pie: [0.2, 0.43, -0.32],
  },
  mtb: {
    estilo: 'mtb',
    L: 1.85,
    W: 0.7,
    h: 1.05,
    r: [0.36, 0.36],
    t: [0.028, 0.028],
    z: [0.6, -0.5],
    H: [0, 0.88, 0.36],
    lanza: 0.35,
    cadera: [1.03, -0.27],
    torso: 0.58,
    mano: [0.32, 1, 0.33],
    pie: [0.12, 0.31, -0.06],
    biela: 0.17,
  },
  carretera: {
    estilo: 'carretera',
    L: 1.7,
    W: 0.46,
    h: 1,
    r: [0.34, 0.34],
    t: [0.014, 0.014],
    z: [0.55, -0.46],
    H: [0, 0.86, 0.35],
    lanza: 0.3,
    cadera: [1.04, -0.27],
    torso: 0.86,
    mano: [0.21, 0.99, 0.51],
    pie: [0.115, 0.28, -0.05],
    biela: 0.17,
  },
  electrica: {
    estilo: 'electrica',
    L: 1.8,
    W: 0.64,
    h: 1.12,
    r: [0.35, 0.35],
    t: [0.024, 0.024],
    z: [0.6, -0.5],
    H: [0, 0.92, 0.37],
    lanza: 0.33,
    cadera: [1.02, -0.3],
    torso: 0.24,
    mano: [0.29, 1.1, 0.2],
    pie: [0.12, 0.29, -0.06],
    biela: 0.17,
  },
  patin: {
    estilo: 'patin',
    L: 1.14,
    W: 0.48,
    h: 1.14,
    r: [0.115, 0.115],
    t: [0.028, 0.028],
    z: [0.5, -0.44],
    H: [0, 0.2, 0.46],
    lanza: 0.1,
    cadera: [1.07, -0.07],
    torso: 0.06,
    mano: [0.215, 1.11, 0.355],
    pie: [0.045, 0.15, 0.12],
  },
}
const eje = (f: Dos) => new THREE.Vector3(0, Math.cos(f.lanza), -Math.sin(f.lanza))
export const giroDireccion = (f: Dos, a: number, q = new THREE.Quaternion()) => q.setFromAxisAngle(eje(f), a)
/** Dónde van la cadera, las manos y los pies (izquierda y derecha) en coordenadas del vehículo. */
export interface Apoyo {
  cadera: THREE.Vector3
  torso: number
  manos: THREE.Vector3[]
  pies: THREE.Vector3[]
  parado: boolean
}
export function apoyos(f: Dos, giro: number, biela: number, parado = false): Apoyo {
  const q = giroDireccion(f, giro),
    H = new THREE.Vector3(...f.H)
  const manos = [1, -1].map(s => new THREE.Vector3(s * f.mano[0], f.mano[1], f.mano[2]).sub(H).applyQuaternion(q).add(H))
  const pies = [1, -1].map((s, i) => {
    const [x, y, z] = f.pie
    if (parado && i === 0) return new THREE.Vector3(f.W * 0.5 + 0.02, 0.02, f.estilo === 'patin' ? 0.02 : f.cadera[1] + 0.24)
    if (f.biela) {
      const a = biela + i * Math.PI
      return new THREE.Vector3(s * x, y + Math.cos(a) * f.biela, z + Math.sin(a) * f.biela)
    }
    return f.estilo === 'patin' && i ? new THREE.Vector3(-x, y, -0.2) : new THREE.Vector3(s * x, y, z)
  })
  return { cadera: new THREE.Vector3(0, f.cadera[0], f.cadera[1]), torso: f.torso, manos, pies, parado }
}
/** Altura de los ojos para la vista en primera persona. */
export const ojos = (f: Dos): P3 => [0, f.cadera[0] + 0.19 + 0.56 * Math.cos(f.torso), f.cadera[1] - 0.02 + 0.5 * Math.sin(f.torso)]

export interface PiezasDos {
  cuadro: THREE.BufferGeometry
  dir: THREE.BufferGeometry
  rd: THREE.BufferGeometry
  rt: THREE.BufferGeometry
  biela: THREE.BufferGeometry | null
  faro: THREE.BufferGeometry
  piloto: THREE.BufferGeometry
  todo: THREE.BufferGeometry
}
const AL = '#b4b8bc',
  NG = '#1a1c1e',
  GR = '#5b6065',
  GOMA = '#17181a'

export function montar(f: Dos, color: string, D: boolean): PiezasDos {
  const c = new Geo(),
    d = new Geo(),
    rd = new Geo(),
    rt = new Geo(),
    b = new Geo(),
    fa = new Geo(),
    pi = new Geo(),
    pt = new Geo(),
    H = f.H,
    e = f.estilo,
    [r0, r1] = f.r,
    [z0, z1] = f.z
  const add = (g: Geo, l: number, q: THREE.BufferGeometry, k: string, m?: THREE.Matrix4) => {
    g.layer = l
    g.add(q, k, m)
  }
  const caja = (g: Geo, l: number, w: number, h: number, p: number, x: number, y: number, z: number, k: string, rx = 0, ry = 0, rz = 0) =>
    add(g, l, new THREE.BoxGeometry(w, h, p), k, mat(x, y, z, rx, ry, rz))
  const tubo = (g: Geo, l: number, r: number, k: string, ...p: P3[]) => {
    if (p.length === 2) {
      const A = new THREE.Vector3(...p[0]),
        B = new THREE.Vector3(...p[1]),
        v = B.clone().sub(A)
      add(
        g,
        l,
        new THREE.CylinderGeometry(r, r, v.length(), D ? 9 : 5),
        k,
        new THREE.Matrix4()
          .makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()))
          .setPosition(A.add(B).multiplyScalar(0.5)),
      )
    } else
      add(
        g,
        l,
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), (p.length - 1) * (D ? 6 : 3), r, D ? 8 : 4),
        k,
      )
  }
  const par = (g: Geo, l: number, r: number, k: string, ...p: P3[]) => {
    for (const s of [1, -1]) tubo(g, l, r, k, ...p.map(q => [q[0] * s, q[1], q[2]] as P3))
  }
  /** Volumen redondeado a lo largo de z: secciones [z, altura, semiancho, semialto]. */
  const loft = (g: Geo, l: number, k: string, secs: number[][], x = 0, n = 2.6) => {
    const S = [[...secs[0].slice(0, 2), 0.001, 0.001], ...secs, [...secs.at(-1)!.slice(0, 2), 0.001, 0.001]],
      nu = D ? 20 : 8,
      sg = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 2 / n)
    add(
      g,
      l,
      malla(nu, S.length - 1, (u, v) => {
        const q = S[Math.round(v * (S.length - 1))],
          a = u * Math.PI * 2
        return [x + sg(Math.cos(a)) * q[2], q[1] + sg(Math.sin(a)) * q[3], q[0]]
      }),
      k,
    )
  }
  const bola = (g: Geo, l: number, r: number, x: number, y: number, z: number, k: string, sx = 1, sy = 1, sz = 1) =>
    add(g, l, new THREE.SphereGeometry(r, D ? 14 : 7, D ? 10 : 5), k, mat(x, y, z).scale(new THREE.Vector3(sx, sy, sz)))
  const disco = (g: Geo, l: number, r: number, w: number, x: number, y: number, z: number, k: string, s = 18) =>
    add(g, l, new THREE.CylinderGeometry(r, r, w, D ? s : 8), k, mat(x, y, z, 0, 0, Math.PI / 2))
  /** Guardabarros: arco de cinta sobre la rueda, de `a` a `b` radianes desde la horizontal delantera. */
  const aleta = (g: Geo, l: number, k: string, y: number, z: number, R: number, w: number, a: number, b2: number) =>
    add(
      g,
      l,
      malla(D ? 6 : 2, D ? 12 : 5, (u, v) => {
        const t = a + (b2 - a) * v,
          q = u * 2 - 1,
          R2 = R - q * q * w * 0.45
        return [q * w, y + Math.sin(t) * R2, z + Math.cos(t) * R2]
      }),
      k,
    )
  const rueda = (g: Geo, r: number, t: number, tipo: 'palos' | 'radios' | 'maciza', plano = 1.15, n = 5) => {
    const ri = r - t * (tipo === 'radios' && t < 0.035 ? 2 : 1.75),
      giro = new THREE.Matrix4().makeRotationY(Math.PI / 2)
    add(
      g,
      MATE,
      new THREE.TorusGeometry(r - t, t, D ? 10 : 5, D ? 36 : 14),
      GOMA,
      giro.clone().premultiply(new THREE.Matrix4().makeScale(plano, 1, 1)),
    )
    add(
      g,
      tipo === 'maciza' ? MATE : CROMO,
      new THREE.TorusGeometry(ri, t * 0.42, 6, D ? 32 : 14),
      tipo === 'radios' ? '#8f9498' : tipo === 'maciza' ? '#2a2d30' : '#2c2f32',
      giro,
    )
    if (tipo === 'radios') {
      disco(g, CROMO, 0.022, 0.1, 0, 0, 0, AL, 10)
      for (let i = 0; i < (D ? 28 : 6); i++) {
        const a = (i / (D ? 28 : 6)) * Math.PI * 2,
          s = i % 2 ? 1 : -1
        g.layer = CROMO
        const A = new THREE.Vector3(s * 0.035, Math.cos(a + 0.35 * s) * 0.02, Math.sin(a + 0.35 * s) * 0.02),
          B = new THREE.Vector3(0, Math.cos(a) * ri, Math.sin(a) * ri),
          v = B.clone().sub(A)
        g.add(
          new THREE.CylinderGeometry(D ? 0.0016 : 0.004, D ? 0.0016 : 0.004, v.length(), 3, 1, true),
          '#c9cdd0',
          new THREE.Matrix4()
            .makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()))
            .setPosition(A.add(B).multiplyScalar(0.5)),
        )
      }
    } else if (tipo === 'palos') {
      disco(g, CROMO, 0.045, 0.13, 0, 0, 0, GR, 14)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        add(
          g,
          PINTURA,
          new THREE.BoxGeometry(t * 0.55, ri - 0.02, t * 0.55),
          '#2c2f32',
          new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0, ri / 2, 0)),
        )
      }
    } else disco(g, MATE, ri, t * 1.1, 0, 0, 0, '#34383c', 20)
  }
  const freno = (g: Geo, R: number, x: number) => {
    add(
      g,
      CROMO,
      new THREE.RingGeometry(R * 0.62, R, D ? 28 : 10),
      '#c3c7ca',
      new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, 0),
    )
    disco(g, MATE, R * 0.4, 0.006, x, 0, 0, NG, 12)
  }
  const punos = (l: number, x: number, y: number, z: number, cz = 0) => {
    for (const s of [1, -1]) {
      tubo(d, MATE, 0.0165, GOMA, [s * (x - l / 2), y, z + (cz * l) / 2], [s * (x + l / 2), y, z - (cz * l) / 2])
      if (D) tubo(d, CROMO, 0.005, AL, [s * (x - l * 0.6), y - 0.005, z + 0.035], [s * (x + l * 0.45), y - 0.015, z + 0.055])
    }
  }
  const espejos = (x: number, y: number, z: number, k = NG) => {
    for (const s of [1, -1]) {
      tubo(d, CROMO, 0.005, k, [s * x, y, z], [s * (x + 0.03), y + 0.1, z], [s * (x + 0.06), y + 0.17, z - 0.02])
      bola(d, MATE, 0.05, s * (x + 0.07), y + 0.19, z - 0.02, k, 1.15, 0.8, 0.35)
      bola(d, CROMO, 0.045, s * (x + 0.07), y + 0.19, z - 0.032, '#9fb0ba', 1.1, 0.75, 0.18)
    }
  }
  const matricula = (y: number, z: number, i = -0.25) => {
    caja(c, MATE, 0.21, 0.16, 0.006, 0, y, z, '#f1f1ec', i)
    if (D) {
      caja(c, MATE, 0.025, 0.15, 0.008, 0.09, y, z - 0.001, '#1c4fa0', i)
      for (const [k, n] of [
        [0.03, 4],
        [-0.035, 3],
      ])
        for (let j = 0; j < n; j++) caja(c, MATE, 0.02, 0.045, 0.009, 0.045 - j * 0.035, y + k, z - k * 0.25 - 0.001, '#1b1b1b', i)
    }
  }
  const farol = (g: Geo, x: number, y: number, z: number, r: number, w = 1) => {
    bola(g, OPTICA, r, x, y, z, '#e9eef0', w, 1, 0.5)
    bola(fa, 0, r * 0.82, x, y, z + r * 0.16, '#fff6da', w, 1, 0.5)
  }
  const rojo = (y: number, z: number, w: number, h: number) => {
    caja(c, OPTICA, w, h, 0.03, 0, y, z, '#a3161a')
    caja(pi, 0, w * 0.9, h * 0.8, 0.01, 0, y, z - 0.018, '#ff2a1a')
  }
  /** Pata de cabra: solo se ve con el vehículo aparcado. */
  const patas = (y: number, z: number) => tubo(pt, MATE, 0.009, NG, [0.09, y, z], [0.2, 0.02, z - 0.06])

  if (e === 'sh' || e === 'vespa') {
    const V = e === 'vespa',
      in_ = V ? '#ddd6c6' : '#2a2d30',
      y0 = f.pie[1]
    rueda(rd, r0, f.t[0], 'palos', 1.1, V ? 5 : 6)
    rueda(rt, r1, f.t[1], 'palos', 1.15, V ? 5 : 6)
    freno(rd, 0.11, 0.062)
    // dirección: horquilla, guardabarros, manillar carenado
    par(d, CROMO, 0.018, GR, [0.075, V ? 0.5 : 0.62, V ? 0.585 : 0.56], [0.075, r0, z0])
    aleta(d, PINTURA, color, r0, z0, r0 + 0.045, 0.075, V ? -0.25 : 0.1, 2.75)
    if (V) {
      bola(d, PINTURA, 0.13, 0, r0 + 0.2, z0 - 0.02, color, 0.62, 0.9, 1.35)
    }
    loft(d, PINTURA, color, [
      [0.2, 1.02, 0.16, 0.035],
      [0.27, 1.035, 0.235, 0.055],
      [0.36, 1.03, 0.2, 0.07],
      [0.43, 1.02, 0.1, 0.06],
    ])
    punos(0.13, f.mano[0], f.mano[1] - 0.005, f.mano[2], 0.15)
    caja(d, MATE, 0.2, 0.012, 0.1, 0, 1.092, 0.27, NG, 0.35)
    if (D) {
      disco(d, CROMO, 0.001, 0.001, 0, 0, 0, AL)
      add(d, OPTICA, new THREE.CircleGeometry(0.052, 24), '#e8ecef', mat(0, 1.1, 0.262, -Math.PI / 2 + 0.35))
      caja(d, MATE, 0.004, 0.004, 0.04, 0.012, 1.104, 0.27, '#d02a20', 0.35, 0.5)
    }
    espejos(0.2, 1.06, 0.28, V ? AL : NG)
    farol(d, 0, V ? 1.035 : 0.99, V ? 0.425 : 0.5, V ? 0.062 : 0.055, V ? 1 : 1.7)
    if (!V)
      loft(d, PINTURA, color, [
        [0.38, 0.98, 0.11, 0.07],
        [0.47, 0.98, 0.13, 0.06],
        [0.51, 0.97, 0.09, 0.035],
      ])
    // escudo por fuera y por dentro
    const esc = (o: number, k: string, l: number) =>
      add(
        c,
        l,
        malla(D ? 14 : 6, D ? 10 : 4, (u, v) => {
          const q = u * 2 - 1,
            y = y0 - 0.02 + v * (0.96 - y0),
            w = 0.17 + 0.07 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.8) - (v > 0.85 ? (v - 0.85) * 0.5 : 0)
          return [q * w, y, 0.5 - v * 0.13 - 0.12 * q * q + o]
        }),
        k,
      )
    esc(0, color, PINTURA)
    esc(-0.055, in_, MATE)
    tubo(c, PINTURA, 0.014, V ? AL : color, ...[-1, -0.6, 0, 0.6, 1].map(q => [q * 0.2, 0.955, 0.345 - 0.11 * q * q] as P3))
    par(c, PINTURA, 0.016, V ? AL : in_, [0.18, y0, 0.37], [0.235, 0.55, 0.32], [0.215, 0.85, 0.27], [0.17, 0.94, 0.25])
    if (!V)
      loft(c, MATE, in_, [
        [0.42, 0.62, 0.1, 0.12],
        [0.3, 0.6, 0.11, 0.1],
        [0.24, 0.58, 0.08, 0.07],
      ])
    // plataforma y cuerpo trasero
    caja(c, V ? PINTURA : MATE, 0.32, 0.05, 0.56, 0, y0 - 0.03, 0.2, V ? color : in_)
    for (let i = 0; i < (D ? 5 : 1); i++) caja(c, MATE, 0.02, 0.006, 0.42, -0.12 + i * 0.06, y0 - 0.001, 0.2, NG)
    loft(
      c,
      PINTURA,
      color,
      V
        ? [
            [-0.06, 0.52, 0.12, 0.24],
            [-0.18, 0.56, 0.15, 0.23],
            [-0.5, 0.62, 0.15, 0.17],
            [-0.85, 0.64, 0.12, 0.13],
            [-0.95, 0.62, 0.07, 0.08],
          ]
        : [
            [-0.06, 0.52, 0.13, 0.22],
            [-0.2, 0.56, 0.165, 0.21],
            [-0.5, 0.65, 0.165, 0.14],
            [-0.8, 0.74, 0.12, 0.08],
            [-0.95, 0.79, 0.06, 0.045],
          ],
    )
    if (V)
      for (const s of [1, -1]) {
        bola(c, PINTURA, 0.2, s * 0.16, 0.5, -0.56, color, 0.5, 0.95, 1.5)
        caja(c, CROMO, 0.006, 0.012, 0.2, s * 0.262, 0.52, -0.56, AL)
      }
    loft(c, TELA, V ? '#5a3a26' : '#1d1e20', [
      [0.04, 0.79, 0.08, 0.025],
      [-0.05, 0.81, 0.13, 0.04],
      [-0.3, 0.835, 0.155, 0.045],
      [-0.52, 0.85, 0.15, 0.045],
      [-0.75, 0.86, 0.13, 0.04],
      [-0.88, 0.86, 0.08, 0.025],
    ])
    // motor, escape, amortiguador y cola
    loft(
      c,
      MATE,
      GR,
      [
        [-0.25, 0.34, 0.07, 0.08],
        [-0.45, 0.33, 0.08, 0.09],
        [-0.72, 0.33, 0.06, 0.085],
      ],
      0.13,
    )
    par(c, CROMO, 0.012, AL, [0.13, 0.36, z1 - 0.02], [0.13, 0.66, -0.72])
    tubo(c, CROMO, 0.02, GR, [-0.06, 0.3, -0.2], [-0.14, 0.26, -0.35], [-0.17, 0.3, -0.5])
    loft(
      c,
      V ? CROMO : MATE,
      V ? AL : '#34373a',
      [
        [-0.48, 0.3, 0.045, 0.05],
        [-0.6, 0.33, 0.055, 0.06],
        [-0.95, 0.4, 0.05, 0.055],
      ],
      -0.18,
    )
    aleta(c, MATE, in_, r1, z1, r1 + 0.05, 0.07, 1.8, 3.7)
    matricula(0.5, z1 - r1 - 0.06)
    rojo(V ? 0.66 : 0.79, V ? -0.965 : -0.955, V ? 0.1 : 0.16, 0.05)
    for (const s of [1, -1]) bola(c, OPTICA, 0.02, s * 0.13, V ? 0.66 : 0.74, -0.9, '#e08a2a', 1, 1, 1.4)
    tubo(c, CROMO, 0.01, V ? AL : NG, [0.12, 0.84, -0.7], [0.13, 0.9, -0.95], [0, 0.91, -1.03], [-0.13, 0.9, -0.95], [-0.12, 0.84, -0.7])
    if (!V)
      loft(
        c,
        MATE,
        '#202225',
        [
          [-0.74, 1.05, 0.16, 0.12],
          [-0.8, 1.06, 0.2, 0.145],
          [-1.08, 1.06, 0.2, 0.145],
          [-1.14, 1.05, 0.16, 0.11],
        ],
        0,
        4,
      )
    patas(0.3, -0.12)
  } else if (e === 'senda') {
    rueda(rd, r0, f.t[0], 'radios')
    rueda(rt, r1, f.t[1], 'radios')
    freno(rd, 0.12, 0.05)
    disco(rt, CROMO, 0.1, 0.006, 0.06, 0, 0, '#8f9498', 24)
    par(d, CROMO, 0.026, '#d9b45a', [0.095, r0 + 0.3, z0 - 0.15], [0.095, 1.02, 0.39])
    par(d, MATE, 0.032, NG, [0.095, r0 - 0.03, z0], [0.095, r0 + 0.38, z0 - 0.185])
    for (const y of [0.86, 1]) caja(d, MATE, 0.25, 0.03, 0.07, 0, y, 0.4 + (1 - y) * 0.5, NG, -0.46)
    loft(d, PINTURA, color, [
      [0.32, 0.86, 0.05, 0.012],
      [0.55, 0.88, 0.09, 0.016],
      [0.8, 0.85, 0.085, 0.013],
      [1.04, 0.77, 0.045, 0.008],
    ])
    loft(d, PINTURA, color, [
      [0.46, 1, 0.1, 0.13],
      [0.53, 0.97, 0.12, 0.14],
      [0.57, 0.95, 0.09, 0.1],
    ])
    farol(d, 0, 0.94, 0.565, 0.06, 1.25)
    tubo(
      d,
      CROMO,
      0.012,
      AL,
      [-0.4, 1.16, 0.23],
      [-0.24, 1.17, 0.29],
      [-0.09, 1.08, 0.37],
      [0.09, 1.08, 0.37],
      [0.24, 1.17, 0.29],
      [0.4, 1.16, 0.23],
    )
    tubo(d, MATE, 0.018, color, [-0.13, 1.145, 0.325], [0.13, 1.145, 0.325])
    punos(0.12, f.mano[0], f.mano[1], f.mano[2], 0.3)
    espejos(0.25, 1.16, 0.28)
    loft(c, PINTURA, color, [
      [0.34, 0.86, 0.07, 0.1],
      [0.2, 0.84, 0.14, 0.13],
      [0.02, 0.82, 0.12, 0.1],
      [-0.12, 0.82, 0.08, 0.05],
    ])
    for (const s of [1, -1]) {
      add(
        c,
        PINTURA,
        malla(5, 4, (u, v) => [s * (0.13 + 0.03 * Math.sin(u * 3)), 0.92 - v * (0.3 - u * 0.06) + u * 0.02, 0.38 - u * 0.42 - v * 0.08]),
        '#f1f1ec',
      )
      add(
        c,
        PINTURA,
        malla(4, 3, (u, v) => [s * (0.12 - u * 0.02), 0.83 + u * 0.1 - v * (0.2 - u * 0.08), -0.36 - u * 0.4]),
        '#f1f1ec',
      )
    }
    loft(c, TELA, '#1d1e20', [
      [0.2, 0.94, 0.05, 0.02],
      [0.1, 0.935, 0.075, 0.035],
      [-0.2, 0.93, 0.1, 0.045],
      [-0.55, 0.95, 0.1, 0.04],
      [-0.76, 0.97, 0.07, 0.025],
    ])
    loft(c, PINTURA, color, [
      [-0.5, 0.9, 0.09, 0.02],
      [-0.8, 0.97, 0.095, 0.014],
      [-1.03, 1.04, 0.06, 0.008],
    ])
    par(c, PINTURA, 0.017, '#2a2d30', [0.05, 0.95, 0.36], [0.1, 0.6, 0.16], [0.09, 0.34, 0.1], [0.09, 0.32, -0.2], [0.1, 0.5, -0.24])
    par(c, PINTURA, 0.014, '#2a2d30', [0.06, 0.84, 0.1], [0.09, 0.86, -0.4], [0.07, 0.9, -0.72])
    par(c, MATE, 0.02, AL, [0.09, 0.42, -0.22], [0.085, r1, z1])
    tubo(c, CROMO, 0.03, '#c93a2a', [0, 0.44, -0.24], [0, 0.74, -0.16])
    caja(c, MATE, 0.2, 0.22, 0.3, 0, 0.42, 0.02, GR)
    for (let i = 0; i < (D ? 6 : 2); i++) caja(c, MATE, 0.15 - i * 0.004, 0.012, 0.16, 0, 0.56 + i * 0.03, 0.06, '#7b8085', -0.15)
    tubo(c, CROMO, 0.03, '#7d7468', [0, 0.62, 0.14], [-0.1, 0.5, 0.26], [-0.13, 0.32, 0.14], [-0.14, 0.45, -0.14], [-0.13, 0.72, -0.32])
    loft(
      c,
      CROMO,
      AL,
      [
        [-0.3, 0.74, 0.035, 0.035],
        [-0.4, 0.77, 0.042, 0.042],
        [-0.72, 0.86, 0.038, 0.038],
      ],
      -0.13,
    )
    par(c, CROMO, 0.014, GR, [0.09, 0.4, -0.12], [0.23, 0.4, -0.12])
    matricula(0.72, -0.93, -0.35)
    tubo(c, MATE, 0.01, NG, [0, 0.96, -0.8], [0, 0.74, -0.92])
    rojo(0.985, -0.95, 0.08, 0.035)
    tubo(c, MATE, 0.006, '#6d6250', [0.055, r1 + 0.05, z1], [0.055, 0.4, -0.1])
    patas(0.36, -0.1)
  } else if (e === 'naked') {
    rueda(rd, r0, f.t[0], 'palos', 1.05, 10)
    rueda(rt, r1, f.t[1], 'palos', 1.08, 10)
    freno(rd, 0.14, 0.075)
    freno(rd, 0.14, -0.075)
    freno(rt, 0.11, -0.085)
    disco(rt, CROMO, 0.1, 0.007, 0.1, 0, 0, '#8f9498', 28)
    par(d, CROMO, 0.025, '#c9a24a', [0.105, r0 + 0.24, z0 - 0.12], [0.105, 1.02, 0.4])
    par(d, MATE, 0.032, NG, [0.105, r0 - 0.03, z0], [0.105, r0 + 0.3, z0 - 0.14])
    for (const y of [0.84, 1]) caja(d, MATE, 0.27, 0.035, 0.08, 0, y, 0.42 + (0.98 - y) * 0.45, NG, -0.42)
    aleta(d, PINTURA, color, r0, z0, r0 + 0.03, 0.068, 0.55, 2.5)
    for (const s of [1, -1]) caja(d, MATE, 0.035, 0.1, 0.05, s * 0.1, r0 + 0.05, z0 - 0.13, '#2a5fae', -0.4)
    loft(d, MATE, NG, [
      [0.42, 0.9, 0.08, 0.08],
      [0.5, 0.9, 0.11, 0.1],
      [0.56, 0.89, 0.1, 0.085],
    ])
    farol(d, 0, 0.89, 0.56, 0.072, 1.1)
    caja(d, MATE, 0.15, 0.07, 0.03, 0, 1.06, 0.47, NG, -0.7)
    if (D) caja(d, OPTICA, 0.12, 0.05, 0.004, 0, 1.072, 0.458, '#9fc4cf', -0.7)
    tubo(
      d,
      CROMO,
      0.012,
      NG,
      [-0.38, 1.075, 0.255],
      [-0.24, 1.09, 0.32],
      [-0.08, 1.045, 0.4],
      [0.08, 1.045, 0.4],
      [0.24, 1.09, 0.32],
      [0.38, 1.075, 0.255],
    )
    punos(0.12, f.mano[0], f.mano[1], f.mano[2], 0.35)
    espejos(0.24, 1.09, 0.32)
    for (const s of [1, -1]) bola(d, OPTICA, 0.02, s * 0.17, 0.88, 0.5, '#e08a2a', 1.8, 0.8, 1)
    loft(c, PINTURA, color, [
      [0.36, 0.87, 0.07, 0.05],
      [0.29, 0.89, 0.14, 0.095],
      [0.14, 0.91, 0.165, 0.115],
      [-0.02, 0.88, 0.14, 0.1],
      [-0.13, 0.83, 0.09, 0.06],
    ])
    for (const s of [1, -1])
      add(
        c,
        PINTURA,
        malla(D ? 8 : 3, 4, (u, v) => [
          s * (0.17 - 0.05 * u + 0.02 * Math.sin(v * 3)),
          0.9 - v * (0.26 - u * 0.14),
          0.44 - u * 0.42 - v * 0.06,
        ]),
        '#2c2f32',
      )
    loft(c, TELA, '#1b1c1e', [
      [-0.06, 0.835, 0.07, 0.03],
      [-0.16, 0.83, 0.13, 0.045],
      [-0.34, 0.835, 0.15, 0.045],
      [-0.44, 0.86, 0.12, 0.04],
    ])
    loft(c, TELA, '#1b1c1e', [
      [-0.42, 0.9, 0.1, 0.035],
      [-0.6, 0.935, 0.1, 0.035],
      [-0.74, 0.955, 0.06, 0.022],
    ])
    loft(c, PINTURA, color, [
      [-0.3, 0.78, 0.11, 0.045],
      [-0.55, 0.85, 0.1, 0.05],
      [-0.78, 0.92, 0.065, 0.035],
      [-0.88, 0.95, 0.035, 0.018],
    ])
    par(c, PINTURA, 0.02, '#26282b', [0.06, 0.95, 0.38], [0.15, 0.72, 0.2], [0.15, 0.55, -0.1], [0.12, 0.4, -0.24])
    par(c, PINTURA, 0.016, '#26282b', [0.13, 0.62, -0.12], [0.1, 0.8, -0.5])
    for (const s of [1, -1]) caja(c, PINTURA, 0.035, 0.07, 0.5, s * 0.115, 0.36, -0.45, '#33363a', -0.16)
    tubo(c, CROMO, 0.035, '#d5b13a', [0, 0.42, -0.26], [0, 0.7, -0.2])
    loft(
      c,
      MATE,
      '#3a3e42',
      [
        [0.24, 0.42, 0.12, 0.1],
        [0.1, 0.42, 0.17, 0.15],
        [-0.12, 0.43, 0.17, 0.14],
        [-0.24, 0.44, 0.12, 0.1],
      ],
      0,
      3.5,
    )
    caja(c, MATE, 0.34, 0.24, 0.2, 0, 0.64, 0.16, '#4a4e52', 0.3)
    for (let i = 0; i < (D ? 5 : 0); i++) caja(c, MATE, 0.35, 0.008, 0.21, 0, 0.56 + i * 0.035, 0.19 - i * 0.012, '#2f3235', 0.3)
    caja(c, MATE, 0.32, 0.24, 0.035, 0, 0.64, 0.35, '#1d1f21', -0.15)
    for (const s of [1, -1]) disco(c, CROMO, 0.085, 0.03, s * 0.17, 0.42, -0.02, '#6a6f74', 22)
    par(c, CROMO, 0.02, '#8a7a63', [0.07, 0.62, 0.27], [0.08, 0.46, 0.38], [0.06, 0.26, 0.28], [0, 0.22, 0.05])
    tubo(c, CROMO, 0.035, '#8a7a63', [0, 0.22, 0.08], [-0.05, 0.22, -0.08], [-0.13, 0.3, -0.24])
    loft(
      c,
      MATE,
      '#2c2f32',
      [
        [-0.2, 0.28, 0.045, 0.055],
        [-0.3, 0.33, 0.055, 0.07],
        [-0.52, 0.42, 0.045, 0.055],
      ],
      -0.17,
    )
    par(c, CROMO, 0.013, AL, [0.13, 0.42, -0.24], [0.24, 0.42, -0.24])
    tubo(c, MATE, 0.012, NG, [0, 0.86, -0.78], [0, 0.62, -0.98])
    matricula(0.6, -1, -0.3)
    rojo(0.92, -0.86, 0.12, 0.035)
    for (const s of [1, -1]) bola(c, OPTICA, 0.018, s * 0.13, 0.76, -0.86, '#e08a2a', 1.8, 0.8, 1)
    tubo(c, MATE, 0.008, '#6d6250', [0.1, r1 + 0.08, z1], [0.1, 0.46, -0.16])
    patas(0.34, -0.08)
  } else if (e === 'deportiva') {
    // dos tiempos de finales de los 80, con carenado completo
    const BL = '#f1efe8',
      RO = '#b3202a',
      lado = (y0: number, y1: number, za: number, zb: number, x: number, k: string, cae = 0.3) => {
        for (const s of [1, -1])
          add(
            c,
            PINTURA,
            malla(D ? 10 : 4, D ? 6 : 3, (u, v) => {
              const t = Math.sin((Math.min(1, u * 1.5) * Math.PI) / 2)
              return [
                s * (0.07 + x * t - 0.07 * v * v),
                y0 + (y1 - y0) * v - u * 0.03 * (1 - v),
                za + (zb - za) * u - cae * v * (1 - u * 0.7),
              ]
            }),
            k,
          )
      }
    rueda(rd, r0, f.t[0], 'palos', 1.08, 3)
    rueda(rt, r1, f.t[1], 'palos', 1.08, 3)
    freno(rd, 0.14, 0.07)
    freno(rt, 0.1, -0.075)
    par(d, CROMO, 0.02, '#c9ccd0', [0.09, r0 + 0.22, z0 - 0.1], [0.09, 0.9, 0.39])
    par(d, MATE, 0.028, '#d5d7d8', [0.09, r0 - 0.03, z0], [0.09, r0 + 0.25, z0 - 0.12])
    aleta(d, PINTURA, color, r0, z0, r0 + 0.02, 0.05, 0.9, 2.5)
    par(d, MATE, 0.013, NG, [0.07, 0.92, 0.38], [0.34, 0.92, 0.27])
    punos(0.12, f.mano[0], f.mano[1], f.mano[2], 0.3)
    // cúpula, faro rectangular y espejos sobre el carenado
    loft(
      c,
      PINTURA,
      BL,
      [
        [0.74, 0.775, 0.125, 0.06],
        [0.7, 0.785, 0.15, 0.085],
        [0.56, 0.83, 0.18, 0.115],
        [0.36, 0.85, 0.19, 0.1],
      ],
      0,
      3.6,
    )
    loft(
      c,
      OPTICA,
      '#2c3c46',
      [
        [0.55, 0.94, 0.09, 0.03],
        [0.44, 1.02, 0.135, 0.06],
        [0.32, 1.08, 0.125, 0.045],
        [0.27, 1.1, 0.1, 0.02],
      ],
      0,
      2.2,
    )
    caja(c, MATE, 0.235, 0.115, 0.02, 0, 0.778, 0.745, NG)
    farol(c, 0, 0.778, 0.752, 0.052, 1.95)
    for (const [y, k] of [
      [0.862, RO],
      [0.838, '#1c3769'],
    ] as const)
      caja(c, PINTURA, 0.27, 0.014, 0.02, 0, y, 0.7, k, -0.5)
    caja(c, MATE, 0.24, 0.05, 0.02, 0, 0.92, 0.33, NG, -0.6)
    for (const s of [1, -1]) {
      tubo(c, MATE, 0.008, NG, [s * 0.15, 0.95, 0.44], [s * 0.27, 1.06, 0.42])
      bola(c, MATE, 0.05, s * 0.3, 1.07, 0.42, NG, 1.2, 0.75, 0.5)
      bola(c, OPTICA, 0.022, s * 0.19, 0.72, 0.6, '#e08a2a', 1.4, 0.8, 1)
    }
    lado(0.86, 0.34, 0.62, -0.14, 0.155, BL)
    lado(0.75, 0.64, 0.6, -0.16, 0.161, RO, 0.06)
    lado(0.61, 0.57, 0.55, -0.16, 0.163, '#1c3769', 0.03)
    loft(c, PINTURA, color, [
      [0.36, 0.33, 0.06, 0.05],
      [0.2, 0.29, 0.115, 0.07],
      [-0.12, 0.29, 0.115, 0.07],
      [-0.24, 0.33, 0.08, 0.05],
    ])
    // depósito, asiento y colín
    loft(c, PINTURA, color, [
      [0.32, 0.84, 0.09, 0.06],
      [0.22, 0.88, 0.15, 0.1],
      [0.05, 0.9, 0.16, 0.12],
      [-0.1, 0.86, 0.13, 0.1],
      [-0.18, 0.8, 0.08, 0.06],
    ])
    if (D) disco(c, CROMO, 0.035, 0.012, 0, 1.012, 0.1, '#b8bcc0', 18)
    loft(c, TELA, '#1b1c1e', [
      [-0.12, 0.8, 0.08, 0.03],
      [-0.24, 0.8, 0.13, 0.04],
      [-0.42, 0.82, 0.13, 0.04],
      [-0.5, 0.85, 0.1, 0.04],
    ])
    loft(c, PINTURA, BL, [
      [-0.28, 0.74, 0.12, 0.05],
      [-0.5, 0.84, 0.125, 0.07],
      [-0.72, 0.91, 0.095, 0.055],
      [-0.88, 0.94, 0.05, 0.03],
    ])
    for (const s of [1, -1]) caja(c, PINTURA, 0.012, 0.035, 0.42, s * 0.118, 0.83, -0.55, RO, 0.28)
    loft(c, TELA, '#1b1c1e', [
      [-0.52, 0.92, 0.085, 0.022],
      [-0.7, 0.965, 0.075, 0.02],
    ])
    // chasis, motor y cámara de expansión
    par(c, CROMO, 0.024, '#c3c6c9', [0.05, 0.86, 0.36], [0.13, 0.68, 0.05], [0.13, 0.5, -0.22])
    for (const s of [1, -1]) caja(c, CROMO, 0.035, 0.07, 0.46, s * 0.095, 0.36, -0.44, '#c3c6c9', -0.14)
    loft(c, MATE, '#4a4e52', [
      [0.16, 0.44, 0.1, 0.09],
      [0, 0.45, 0.12, 0.12],
      [-0.16, 0.45, 0.1, 0.1],
    ])
    tubo(c, CROMO, 0.025, '#a9adb0', [0, 0.55, 0.2], [-0.05, 0.27, 0.15], [-0.13, 0.24, -0.1])
    loft(
      c,
      CROMO,
      '#8f9498',
      [
        [-0.08, 0.25, 0.03, 0.03],
        [-0.2, 0.28, 0.055, 0.055],
        [-0.42, 0.35, 0.055, 0.055],
        [-0.56, 0.4, 0.025, 0.025],
      ],
      -0.17,
    )
    tubo(c, MATE, 0.026, NG, [-0.17, 0.4, -0.56], [-0.18, 0.5, -0.86])
    par(c, CROMO, 0.012, AL, [0.12, 0.43, -0.32], [0.23, 0.43, -0.32])
    matricula(0.66, -0.93, -0.35)
    rojo(0.9, -0.86, 0.13, 0.035)
    for (const s of [1, -1]) bola(c, OPTICA, 0.018, s * 0.13, 0.8, -0.84, '#e08a2a', 1.8, 0.8, 1)
    patas(0.34, -0.08)
  } else if (e === 'patin') {
    rueda(rd, r0, f.t[0], 'maciza', 1)
    rueda(rt, r1, f.t[1], 'maciza', 1)
    freno(rt, 0.06, 0.035)
    loft(
      c,
      MATE,
      '#26292c',
      [
        [0.37, 0.15, 0.05, 0.02],
        [0.33, 0.135, 0.072, 0.024],
        [-0.32, 0.135, 0.078, 0.026],
        [-0.37, 0.14, 0.06, 0.022],
      ],
      0,
      5,
    )
    caja(c, TELA, 0.135, 0.004, 0.62, 0, 0.162, 0.01, '#3a3e42')
    caja(c, PINTURA, 0.162, 0.008, 0.6, 0, 0.137, 0, color)
    tubo(c, PINTURA, 0.024, '#26292c', [0, 0.14, 0.34], [0, 0.2, 0.42], [0, 0.24, 0.455])
    par(c, MATE, 0.011, NG, [0.045, 0.13, -0.34], [0.045, r1, z1])
    aleta(c, MATE, NG, r1, z1, r1 + 0.025, 0.035, 1.2, 3.1)
    rojo(0.215, z1 - 0.1, 0.05, 0.022)
    par(d, PINTURA, 0.011, '#26292c', [0.04, 0.25, 0.46], [0.04, r0, z0])
    aleta(d, MATE, NG, r0, z0, r0 + 0.022, 0.034, 0.3, 2.2)
    tubo(d, PINTURA, 0.023, '#26292c', [0, 0.22, 0.462], [0, 1.08, 0.375])
    tubo(d, PINTURA, 0.0245, color, [0, 0.3, 0.455], [0, 0.36, 0.449])
    loft(d, MATE, NG, [
      [0.31, 1.115, 0.025, 0.014],
      [0.36, 1.115, 0.045, 0.022],
      [0.4, 1.1, 0.035, 0.025],
    ])
    if (D) caja(d, OPTICA, 0.055, 0.004, 0.04, 0, 1.139, 0.345, '#7fd0ff', 0.25)
    tubo(d, MATE, 0.012, NG, [-0.24, 1.11, 0.355], [0.24, 1.11, 0.355])
    punos(0.11, f.mano[0], f.mano[1], f.mano[2])
    farol(d, 0, 1.05, 0.405, 0.022, 1.3)
    tubo(pt, MATE, 0.007, NG, [0.07, 0.13, -0.05], [0.15, 0.01, -0.1])
  } else {
    const M = e === 'mtb',
      R = e === 'carretera',
      E = e === 'electrica',
      [, by, bz] = f.pie,
      sy = f.cadera[0] - 0.1,
      sz = f.cadera[1] + 0.02,
      hb = R ? 0.15 : 0.11,
      ax = eje(f),
      hd: P3 = [0, H[1] - ax.y * hb, H[2] - ax.z * hb],
      gr = R ? 0.017 : 0.02
    rueda(rd, r0, f.t[0], 'radios')
    rueda(rt, r1, f.t[1], 'radios')
    if (!R) {
      freno(rd, 0.08, 0.04)
      freno(rt, 0.08, 0.04)
    }
    for (let i = 0; i < (D ? 6 : 1); i++) disco(rt, CROMO, 0.055 - i * 0.006, 0.004, -0.025 - i * 0.005, 0, 0, '#a5a9ac', 20)
    tubo(c, PINTURA, gr + 0.006, color, [0, H[1] + 0.005, H[2]], hd)
    const u: P3 = [0, sy - 0.15, mixN(bz, sz, 0.86)]
    if (E) tubo(c, PINTURA, 0.024, color, hd, [0, by + 0.22, bz + 0.2], [0, by + 0.02, bz])
    else {
      tubo(c, PINTURA, gr, color, [0, H[1] - 0.02, H[2] - 0.01], [0, u[1] - (M ? 0.1 : 0), u[2] + (M ? 0.02 : 0)])
      tubo(c, PINTURA, gr + 0.005, color, hd, [0, by, bz])
    }
    tubo(c, PINTURA, gr - 0.002, color, [0, by, bz], [0, u[1], u[2]])
    tubo(c, CROMO, 0.014, NG, [0, u[1], u[2]], [0, sy - 0.02, sz])
    par(c, PINTURA, 0.009, color, [0.02, u[1] - 0.04, u[2]], [0.055, r1, z1])
    par(c, PINTURA, 0.01, color, [0.025, by, bz], [0.055, r1, z1])
    disco(c, MATE, 0.024, 0.085, 0, by, bz, NG, 14)
    loft(
      c,
      TELA,
      E ? '#5a3a26' : '#1b1c1e',
      E
        ? [
            [0.12, 0, 0.025, 0.015],
            [0, 0.005, 0.06, 0.025],
            [-0.12, 0.01, 0.1, 0.035],
            [-0.17, 0.01, 0.06, 0.02],
          ].map(q => [q[0] + sz, q[1] + sy, q[2], q[3]])
        : [
            [0.14, 0, 0.017, 0.012],
            [0.02, 0, 0.03, 0.016],
            [-0.09, 0.01, 0.07, 0.02],
            [-0.13, 0.012, 0.05, 0.012],
          ].map(q => [q[0] + sz, q[1] + sy, q[2], q[3]]),
    )
    par(
      d,
      M ? CROMO : PINTURA,
      M ? 0.016 : 0.011,
      M ? '#22252a' : color,
      [M ? 0.06 : 0.02, hd[1] - 0.02, hd[2] + 0.01],
      [M ? 0.06 : 0.045, r0 + (M ? 0.16 : 0), z0 - (M ? 0.07 : 0)],
    )
    if (M) {
      par(d, PINTURA, 0.023, '#2a2d30', [0.06, r0 + 0.24, z0 - 0.1], [0.06, r0 - 0.01, z0])
      caja(d, MATE, 0.15, 0.035, 0.045, 0, hd[1] - 0.02, hd[2] + 0.01, NG, -0.35)
    }
    tubo(d, CROMO, 0.013, NG, [0, H[1], H[2]], [0, f.mano[1] - 0.02, H[2] + (E ? -0.05 : -0.03)])
    if (R) {
      tubo(d, CROMO, 0.013, NG, [0, 0.97, H[2] - 0.03], [0, 0.975, 0.45])
      for (const s of [1, -1])
        tubo(
          d,
          MATE,
          0.0145,
          '#202225',
          [0, 0.975, 0.45],
          [s * 0.16, 0.975, 0.45],
          [s * 0.21, 0.968, 0.5],
          [s * 0.212, 0.92, 0.545],
          [s * 0.214, 0.86, 0.5],
          [s * 0.214, 0.85, 0.42],
        )
      par(d, MATE, 0.017, NG, [0.21, 0.975, 0.49], [0.21, 1, 0.545])
    } else if (E) {
      tubo(
        d,
        CROMO,
        0.012,
        AL,
        [-0.33, 1.09, 0.16],
        [-0.25, 1.1, 0.24],
        [-0.08, 1.09, 0.33],
        [0.08, 1.09, 0.33],
        [0.25, 1.1, 0.24],
        [0.33, 1.09, 0.16],
      )
      punos(0.11, f.mano[0], f.mano[1], f.mano[2], 0.9)
    } else {
      tubo(d, CROMO, 0.0125, NG, [-0.35, 1, 0.325], [0, 0.985, 0.37], [0.35, 1, 0.325])
      punos(0.12, f.mano[0], f.mano[1], f.mano[2] + 0.002)
    }
    farol(d, 0, E ? 0.93 : 0.96, E ? 0.46 : R ? 0.485 : 0.4, 0.022)
    rojo(sy - 0.09, sz - 0.012, 0.03, 0.04)
    if (E) {
      tubo(c, MATE, 0.042, '#1d1f21', [0, by + 0.32, bz + 0.31], [0, by + 0.1, bz + 0.1])
      aleta(d, PINTURA, NG, r0, z0, r0 + 0.02, 0.03, 0.2, 2.7)
      aleta(c, PINTURA, NG, r1, z1, r1 + 0.02, 0.03, 0.6, 3.3)
      par(c, CROMO, 0.006, NG, [0.05, r1, z1], [0.06, 0.75, z1 - 0.05])
      for (const x of [-0.06, 0, 0.06]) tubo(c, CROMO, 0.006, NG, [x, 0.755, -0.3], [x, 0.755, -0.72])
      tubo(d, CROMO, 0.006, NG, [-0.15, 0.88, 0.5], [-0.15, 0.7, 0.5], [0, 0.69, 0.5], [0.15, 0.7, 0.5], [0.15, 0.88, 0.5])
      for (const y of [0.74, 0.8, 0.87]) tubo(d, CROMO, 0.004, NG, [-0.16, y, 0.42], [-0.16, y, 0.68], [0.16, y, 0.68], [0.16, y, 0.42])
    } else tubo(c, MATE, 0.034, R ? '#e8e8e4' : '#3b7fc0', [0, by + 0.16, bz + 0.14], [0, by + 0.32, bz + 0.26])
    // transmisión (lado derecho) y bielas
    const cr = R ? 0.1 : 0.085
    tubo(c, MATE, 0.004, '#6b665d', [-0.045, by + cr, bz], [-0.045, r1 + 0.05, z1])
    tubo(c, MATE, 0.004, '#6b665d', [-0.045, by - cr, bz], [-0.045, r1 - 0.055, z1])
    if (D) {
      caja(c, MATE, 0.02, 0.09, 0.03, -0.05, r1 - 0.08, z1, NG)
    }
    add(
      b,
      CROMO,
      new THREE.RingGeometry(cr * 0.72, cr, D ? 32 : 12),
      '#4a4e52',
      new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(-0.045, 0, 0),
    )
    for (let i = 0; i < 4; i++)
      add(
        b,
        CROMO,
        new THREE.BoxGeometry(0.005, cr * 1.5, 0.016),
        '#3a3e42',
        new THREE.Matrix4().makeRotationX((i * Math.PI) / 4).setPosition(-0.045, 0, 0),
      )
    for (const s of [1, -1]) {
      caja(b, CROMO, 0.014, f.biela! + 0.02, 0.024, s * 0.062, (s * f.biela!) / 2, 0, '#7f8488')
      caja(b, MATE, 0.09, 0.018, 0.075, s * f.pie[0], s * f.biela!, 0, NG)
    }
    if (!R) tubo(pt, MATE, 0.008, NG, [0.05, by, bz - 0.12], [0.14, 0.02, bz - 0.2])
  }
  const S = (g: Geo) => g.build(),
    todo = new Geo(),
    une = (g: Geo, x = 0, y = 0, z = 0) => {
      const o = todo.n,
        i0 = todo.idx.length
      for (const k of g.finas) todo.finas.push(k + i0)
      for (let i = 0; i < g.pos.length; i += 3) todo.pos.push(g.pos[i] + x, g.pos[i + 1] + y, g.pos[i + 2] + z)
      for (const k of ['nor', 'col', 'lay'] as const) for (const v of g[k]) todo[k].push(v)
      for (const v of g.idx) todo.idx.push(v + o)
    }
  une(c)
  une(pt)
  une(d)
  une(rd, 0, r0, z0)
  une(rt, 0, r1, z1)
  if (f.biela) une(b, 0, f.pie[1], f.pie[2])
  for (const g of [d, fa])
    for (let i = 0; i < g.pos.length; i += 3) {
      g.pos[i + 1] -= H[1]
      g.pos[i + 2] -= H[2]
    }
  return { cuadro: S(c), dir: S(d), rd: S(rd), rt: S(rt), biela: f.biela ? S(b) : null, faro: S(fa), piloto: S(pi), todo: S(todo) }
}
function mixN(a: number, b: number, t: number) {
  return a + (b - a) * t
}
