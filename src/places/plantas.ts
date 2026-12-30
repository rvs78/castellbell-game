/** Interiores hechos con los croquis a mano del autor. Cada planta conserva la proporción del dibujo; x crece hacia el este y z hacia la calle.
 * Los muros exteriores y el techo tienen una sola cara: la cámara puede salir de la sala sin que tapen nada. Los tabiques son volúmenes y sí la frenan. */
import * as THREE from 'three'
import { nivel, Geo, glow, mat } from '../world/geo'
import { GLASS, L, METAL, SMOOTH, solid, vitrina } from '../world/surface'
import { rnd } from '../world/map'
import { carteles, type Cartel } from './salas'
import type { Room } from './interior'

/** Altura del techo. */
const H = 2.9
const PI = Math.PI,
  MADERA = L.wood + 1,
  PIEDRA = L.rubble + 1,
  LOSA = L.losa + 1,
  /** Pintura lisa: el revoco lleva manchas de lluvia. */
  YESO = L.canvas + 1,
  /** Lo que se alarga la envolvente hacia la calle, por donde se asoma la cámara. */
  FUERA = 2.4
type C = THREE.ColorRepresentation

/** Mueble con ejes propios: u a lo largo, v hacia el frente. Con a = 0 mira a la calle; con PI/2, a la derecha. */
class Mueble {
  private s: number
  private c: number
  constructor(
    private g: Geo,
    private x: number,
    private z: number,
    private a: number,
  ) {
    this.s = Math.sin(a)
    this.c = Math.cos(a)
  }
  en(u: number, v: number): [number, number] {
    return [this.x + u * this.c + v * this.s, this.z - u * this.s + v * this.c]
  }
  /** Caja apoyada en la cota y. */
  caja(capa: number, w: number, h: number, d: number, u: number, y: number, v: number, c: C, giro = 0) {
    const [x, z] = this.en(u, v)
    this.g.layer = capa
    this.g.box(w, h, d, x, y + h / 2, z, c, this.a + giro)
    this.g.layer = 0
  }
  tubo(capa: number, r0: number, r1: number, h: number, u: number, y: number, v: number, c: C, seg = 8) {
    const [x, z] = this.en(u, v)
    this.g.layer = capa
    this.g.cyl(r0, r1, h, x, y + h / 2, z, c, seg)
    this.g.layer = 0
  }
}

/** Mallas de una planta: envolvente, muebles, luces y vidrio. Cada una es una sola llamada de dibujo. */
export class Obra {
  casco = new Geo()
  luz = new Geo()
  /** Muebles pegados a la fachada: se quitan de en medio cuando la cámara queda fuera. */
  frente = new Geo()
  vidrio = new Geo()
  letras: Cartel[] = []
  constructor(
    public r: Room,
    public g: Geo,
  ) {}
  mueble(x: number, z: number, a = 0, g = this.g) {
    return new Mueble(g, x, z, a)
  }
  /** Paño de una sola cara. Se ve desde dentro si las paredes se recorren en este orden: fondo hacia la derecha, derecha hacia la calle, fachada hacia la izquierda e izquierda hacia el fondo. */
  pano(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, c: C, capa: number, g = this.casco) {
    const dx = x1 - x0,
      dz = z1 - z0
    g.layer = capa
    g.add(new THREE.PlaneGeometry(Math.hypot(dx, dz), y1 - y0), c, mat((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, Math.atan2(-dz, dx)))
    g.layer = 0
  }
  suelo(c: C, capa: number, x0 = -this.r.w / 2, x1 = this.r.w / 2, z0 = -this.r.d / 2, z1 = this.r.d / 2 + FUERA, y = 0) {
    this.casco.layer = capa
    this.casco.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0), c, mat((x0 + x1) / 2, y, (z0 + z1) / 2, -PI / 2))
    this.casco.layer = 0
  }
  /** Techo y las cuatro paredes; la fachada lleva sus huecos [x, ancho, tipo]. */
  sala(pared: C, capa: number, techo: C, huecos: [number, number, 'puerta' | 'ventana'][], fachada: C = pared, capaF = capa) {
    const { w, d } = this.r,
      W = w / 2,
      D = d / 2
    this.casco.add(new THREE.PlaneGeometry(w, d + FUERA), techo, mat(0, H, FUERA / 2, PI / 2))
    this.pano(-W, -D, W, -D, 0, H, pared, capa)
    this.pano(W, -D, W, D + FUERA, 0, H, pared, capa)
    this.pano(-W, D + FUERA, -W, -D, 0, H, pared, capa)
    // de noche, los cristales de la calle se ven oscuros
    const cielo = new THREE.Color('#d6e6ee').lerp(new THREE.Color('#1c2836'), vitrina.uNoche.value)
    let x = W
    for (const [c, a, t] of [...huecos].sort((p, q) => q[0] - p[0])) {
      const i = c + a / 2,
        f = c - a / 2,
        y = t === 'puerta' ? 0 : 0.9
      this.pano(x, D, i, D, 0, H, fachada, capaF)
      this.pano(i, D, f, D, 2.3, H, fachada, capaF)
      if (y) this.pano(i, D, f, D, 0, y, fachada, capaF)
      this.pano(i, D, f, D, y, 2.3, cielo, GLASS)
      for (const u of t === 'puerta' ? [i, c, f] : [i, f]) this.pano(u + 0.04, D - 0.02, u - 0.04, D - 0.02, y, 2.3, '#4a4f55', METAL)
      this.pano(i + 0.04, D - 0.02, f - 0.04, D - 0.02, 2.24, 2.34, '#4a4f55', METAL)
      if (t === 'puerta') this.suelo('#4b463f', SMOOTH, f, i, D - 0.75, D - 0.1, 0.006)
      x = f
    }
    this.pano(x, D, -W, D, 0, H, fachada, capaF)
  }
  /** Tabique o macizo hasta el techo. */
  macizo(x0: number, x1: number, z0: number, z1: number, c: C, capa: number, alto = H) {
    this.g.layer = capa
    this.g.box(x1 - x0, alto, z1 - z0, (x0 + x1) / 2, alto / 2, (z0 + z1) / 2, c)
    this.g.layer = 0
    this.tope(x0, x1, z0, z1, alto)
  }
  tope(x0: number, x1: number, z0: number, z1: number, alto = 1.2) {
    this.r.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, alto)
  }
  zocalo(x0: number, z0: number, x1: number, z1: number, h: number, c: C, capa: number) {
    const n = Math.hypot(x1 - x0, z1 - z0),
      a = -(z1 - z0) / n,
      b = (x1 - x0) / n
    this.pano(x0 + a * 0.015, z0 + b * 0.015, x1 + a * 0.015, z1 + b * 0.015, 0, h, c, capa)
  }
  /** Lámpara de tira pegada al techo, girada si va a lo largo de z. */
  tira(x: number, z: number, l: number, aZ = false, c: C = '#fff6e2') {
    // una sola cara, hacia abajo: por encima del techo puede quedar la cámara
    this.luz.add(new THREE.PlaneGeometry(aZ ? 0.14 : l, aZ ? l : 0.14), c, mat(x, H - 0.03, z, PI / 2))
  }
  /** Lámpara colgante de pantalla. */
  colgante(x: number, z: number, c: C, y = 1.95) {
    this.g.cyl(0.008, 0.008, H - y - 0.2, x, (H + y + 0.2) / 2, z, '#1c1a18', 4)
    this.g.layer = SMOOTH
    this.g.cyl(0.05, 0.17, 0.2, x, y + 0.1, z, c, 12)
    this.g.layer = 0
    this.luz.cyl(0.13, 0.13, 0.02, x, y + 0.005, z, '#ffdf9e', 10)
  }
  /** Puerta cerrada con su marco, apoyada en un muro. */
  puerta(x: number, z: number, a: number, w: number, c: C, texto?: string) {
    const m = this.mueble(x, z, a)
    m.caja(MADERA, w + 0.16, 2.14, 0.04, 0, 0, 0.02, new THREE.Color(c).multiplyScalar(0.7))
    m.caja(MADERA, w, 2.05, 0.05, 0, 0, 0.04, c)
    m.caja(METAL, 0.12, 0.03, 0.05, w / 2 - 0.14, 1.02, 0.08, '#b8bcc0')
    if (texto) this.texto(texto, m.en(0, 0.075), 1.62, a, Math.min(w * 0.6, 0.18 * texto.length), 0.17, '#23272e', '#f2efe6')
  }
  texto(t: string, [x, z]: [number, number], y: number, a: number, w: number, h: number, fondo: string, tinta: string) {
    this.letras.push([t, x, y, z, w, h, fondo, tinta, a])
  }
  /** Botellas en fila sobre una balda. */
  botellas(m: Mueble, u0: number, u1: number, y: number, v: number, semilla: number, paso = 0.105) {
    for (let u = u0, i = 0; u <= u1; u += paso, i++) {
      const q = rnd(i * 1.7 + semilla),
        h = 0.17 + rnd(i + semilla * 3) * 0.06,
        c = ['#2f6b46', '#7c2a33', '#d3a24a', '#c9d5d6', '#5a3a24', '#31506b'][Math.floor(q * 6)]
      m.tubo(GLASS, 0.034, 0.038, h, u, y, v, c, 6)
      m.tubo(GLASS, 0.012, 0.016, 0.09, u, y + h, v, c, 5)
      m.caja(0, 0.045, 0.07, 0.02, u, y + 0.05, v + 0.03, i % 3 ? '#efe7d2' : '#c9b27a')
    }
  }
  /** Botellero de barra: mueble bajo, baldas y espejo. */
  botellero(x: number, z: number, a: number, l: number, c: string, semilla: number) {
    const m = this.mueble(x, z, a)
    m.caja(MADERA, l, 0.95, 0.42, 0, 0, 0.21, c)
    m.caja(SMOOTH, l, 0.04, 0.46, 0, 0.95, 0.23, '#cfc6b6')
    m.caja(GLASS, l - 0.1, 1.25, 0.02, 0, 1.1, 0.02, '#8fa3a6')
    for (const y of [1.3, 1.68, 2.06]) {
      m.caja(MADERA, l, 0.035, 0.24, 0, y, 0.13, c)
      this.botellas(m, -l / 2 + 0.08, l / 2 - 0.08, y + 0.035, 0.13, semilla + y * 7)
    }
    for (const s of [-1, 1]) m.caja(MADERA, 0.05, 1.45, 0.26, s * (l / 2 - 0.025), 0.98, 0.13, c)
    for (let i = 0; i < l / 0.12 - 2; i++) m.tubo(GLASS, 0.03, 0.026, 0.09, -l / 2 + 0.16 + i * 0.12, 0.99, 0.34, '#dfe9ec', 6)
    this.tope(...this.caja(m, l, 0.46), 2.4)
  }
  /** Rectángulo en planta de un mueble girado en ángulo recto. */
  caja(m: Mueble, l: number, p: number): [number, number, number, number] {
    const [x0, z0] = m.en(-l / 2, 0),
      [x1, z1] = m.en(l / 2, p)
    return [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]
  }
  cafetera(m: Mueble, u: number, y: number, v: number) {
    m.caja(METAL, 0.78, 0.12, 0.44, u, y, v, '#5b6166')
    m.caja(METAL, 0.8, 0.26, 0.4, u, y + 0.26, v - 0.02, '#c9cdd0')
    m.caja(METAL, 0.8, 0.14, 0.2, u, y + 0.12, v - 0.12, '#8d9398')
    for (const s of [-0.2, 0.2]) {
      m.tubo(METAL, 0.035, 0.035, 0.05, u + s, y + 0.21, v + 0.12, '#3a3e42', 8)
      m.caja(SMOOTH, 0.03, 0.03, 0.14, u + s, y + 0.21, v + 0.22, '#1c1a18')
      m.tubo(SMOOTH, 0.032, 0.024, 0.05, u + s, y + 0.12, v + 0.12, '#f4f1ea', 8)
    }
    for (let i = 0; i < 6; i++) m.tubo(SMOOTH, 0.034, 0.026, 0.05, u - 0.3 + i * 0.12, y + 0.52, v, '#f4f1ea', 8)
  }
  grifo(m: Mueble, u: number, y: number) {
    m.tubo(METAL, 0.05, 0.06, 0.34, u, y, 0, '#c9a24a', 10)
    m.caja(METAL, 0.42, 0.09, 0.09, u, y + 0.32, 0, '#c9a24a')
    for (const s of [-0.15, 0, 0.15]) {
      m.caja(SMOOTH, 0.035, 0.16, 0.035, u + s, y + 0.4, 0.02, s ? '#2a1c14' : '#8c2f28')
      m.tubo(METAL, 0.012, 0.012, 0.08, u + s, y + 0.25, 0.06, '#b8bcc0', 6)
    }
    m.caja(METAL, 0.5, 0.015, 0.2, u, y, 0.1, '#9aa0a5')
  }
  taburete(x: number, z: number, c: C) {
    const g = this.g
    g.layer = SMOOTH
    g.cyl(0.18, 0.17, 0.07, x, 0.77, z, c, 12)
    g.layer = METAL
    g.cyl(0.025, 0.025, 0.72, x, 0.38, z, '#8d9398', 6)
    g.cyl(0.03, 0.18, 0.03, x, 0.02, z, '#5b6166', 10)
    g.cyl(0.13, 0.13, 0.02, x, 0.28, z, '#8d9398', 8)
    g.layer = 0
  }
  /** Mesa rectangular de pie central. */
  mesa(x: number, z: number, w: number, d: number, c: C, capa: number, pie: C = '#33302d') {
    const g = this.g
    g.layer = capa
    g.box(w, 0.045, d, x, 0.745, z, c)
    g.layer = METAL
    for (const s of Math.max(w, d) > 1.1 ? [-0.3, 0.3] : [0]) {
      const X = w > d ? x + s : x,
        Z = w > d ? z : z + s
      g.cyl(0.035, 0.035, 0.7, X, 0.37, Z, pie, 6)
      g.box(0.4, 0.03, 0.4, X, 0.018, Z, pie)
    }
    g.layer = 0
    this.r.solid(x, z, w / 2, d / 2, 0.85)
  }
  vaso(x: number, z: number, c: C) {
    this.g.layer = GLASS
    this.g.cyl(0.036, 0.028, 0.12, x, 0.83, z, c, 8)
    this.g.layer = 0
  }
  /** Máquina expendedora de tabaco: paquetes lisos, sin marcas. */
  expendedora(x: number, z: number, a: number, g = this.g) {
    const m = this.mueble(x, z, a, g)
    m.caja(SMOOTH, 0.95, 1.75, 0.42, 0, 0.1, 0, '#5a2f1f')
    m.caja(METAL, 0.97, 0.1, 0.4, 0, 0, 0, '#2a2f33')
    m.caja(GLASS, 0.8, 0.62, 0.02, 0, 1.08, 0.21, '#1a2024')
    for (let i = 0; i < 24; i++)
      m.caja(
        0,
        0.075,
        0.12,
        0.012,
        -0.33 + (i % 8) * 0.094,
        1.12 + Math.floor(i / 8) * 0.19,
        0.226,
        ['#e9e6df', '#8c2f28', '#2f4f6f', '#c9a24a', '#5a6f5a'][Math.floor(rnd(i * 5 + x) * 5)],
      )
    for (let i = 0; i < 8; i++) m.caja(METAL, 0.05, 0.025, 0.03, -0.33 + i * 0.094, 0.98, 0.215, '#e6e9ea')
    m.caja(METAL, 0.7, 0.14, 0.02, 0, 0.42, 0.21, '#22262a')
    this.texto('TABACO', m.en(0, 0.216), 1.78, a, 0.7, 0.13, '#5a2f1f', '#f4d58a')
    const [x0, x1, z0, z1] = this.caja(m, 0.95, 0.21)
    this.r.solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.05, (z1 - z0) / 2 + 0.05, 2)
  }
  /** Estantería con género: baldas a las cotas `ys` y colores de `cs`. */
  estante(
    x: number,
    z: number,
    a: number,
    l: number,
    p: number,
    ys: number[],
    cs: string[],
    { alto = 2, capa = SMOOTH, c = '#dfe2e0', paso = 0.17, h = 0.24, semilla = 1, tira = '#f2c230' } = {},
  ) {
    const m = this.mueble(x, z, a)
    m.caja(capa, l, alto, 0.04, 0, 0, 0.02, c)
    m.caja(capa, l, 0.03, p, 0, alto - 0.03, p / 2, c)
    for (const s of [-1, 1]) m.caja(capa, 0.04, alto, p, s * (l / 2 - 0.02), 0, p / 2, c)
    m.caja(capa, l, 0.12, p, 0, 0, p / 2, c)
    ys.forEach((y, f) => {
      if (y > 0.13) m.caja(capa, l - 0.06, 0.03, p - 0.03, 0, y - 0.03, p / 2, c)
      for (let u = -l / 2 + 0.12, i = 0; u < l / 2 - 0.08; u += paso, i++) {
        const q = rnd(i * 2.3 + f * 17 + semilla)
        if (q > 0.965) continue
        const t = cs[Math.floor(rnd(Math.floor(i / 3) + f * 31 + semilla) * cs.length)],
          k = h * (0.75 + rnd(Math.floor(i / 3) * 3 + f + semilla) * 0.35)
        m.caja(SMOOTH, paso * 0.86, k, p * 0.62, u, y, p * 0.58, t)
        m.caja(0, paso * 0.5, k * 0.34, 0.006, u, y + k * 0.36, p * 0.89 + 0.004, '#f4f1e6')
      }
      m.caja(0, l - 0.08, 0.035, 0.012, 0, y - 0.035, p + 0.002, tira)
    })
    this.tope(...this.caja(m, l, p), alto)
  }
  /** Vitrina frigorífica: interior iluminado, género y puertas de cristal. */
  nevera(x: number, z: number, a: number, l: number, p: number, puertas: number, cs: string[], semilla: number) {
    const m = this.mueble(x, z, a),
      b = l / puertas
    m.caja(METAL, l, 0.18, p, 0, 0, p / 2, '#3a4045')
    m.caja(SMOOTH, l, 0.32, p, 0, 1.88, p / 2, '#eef1f1')
    m.caja(SMOOTH, l, 1.7, 0.05, 0, 0.18, 0.03, '#e6edef')
    for (let i = 0; i <= puertas; i++) m.caja(METAL, 0.05, 1.7, p - 0.02, -l / 2 + i * b, 0.18, p / 2, '#c3c9cc')
    for (let f = 0; f < 4; f++) {
      const y = 0.22 + f * 0.42
      if (f) m.caja(METAL, l - 0.08, 0.02, p - 0.16, 0, y - 0.02, p / 2 - 0.04, '#b9c0c3')
      for (let u = -l / 2 + 0.14, i = 0; u < l / 2 - 0.1; u += 0.2, i++) {
        const j = Math.floor(i / 2),
          k = 0.12 + rnd(j + f * 9 + semilla) * 0.16
        m.caja(SMOOTH, 0.17, k, p * 0.5, u, y, p * 0.45, cs[Math.floor(rnd(j * 3 + f * 13 + semilla) * cs.length)])
      }
    }
    for (let i = 0; i < puertas; i++) {
      const u = -l / 2 + (i + 0.5) * b,
        [X, Z] = m.en(u, p - 0.01)
      this.vidrio.box(b - 0.06, 1.68, 0.015, X, 1.03, Z, '#cfe6ea', a)
      m.caja(METAL, 0.025, 0.5, 0.04, u + b / 2 - 0.09, 0.85, p + 0.01, '#8d9398')
      const [Lx, Lz] = m.en(u, p - 0.1)
      this.luz.add(new THREE.BoxGeometry(b - 0.14, 0.025, 0.05), '#eefaff', mat(Lx, 1.86, Lz, 0, a))
    }
    this.tope(...this.caja(m, l, p), 2.2)
  }
  /** Une las piezas y las pone en la escena. */
  acaba() {
    const { r } = this,
      pon = (g: Geo, m: THREE.Material, sombra: [boolean, boolean]) => {
        if (!g.idx.length) return
        const q = new THREE.Mesh(g.build(), m)
        q.castShadow = sombra[0]
        q.receiveShadow = sombra[1]
        q.matrixAutoUpdate = false
        r.scene.add(q)
        return q
      }
    pon(this.casco, solid, [false, true])
    pon(this.g, solid, [true, true])
    r.frente = pon(this.frente, solid, [true, true]) ?? null
    pon(this.luz, glow, [false, false])
    const v = pon(this.vidrio, VIDRIO, [false, false])
    if (v) v.renderOrder = 2
    carteles(r, this.letras)
  }
}
/** Vidrio que se atraviesa con la vista. Sin transmisión, que obligaría a dibujar la sala dos veces. */
const VIDRIO = new THREE.MeshStandardMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.2,
  roughness: 0.05,
  depthWrite: false,
})

function lacova(o: Obra) {
  const { r, g } = o,
    MURO = '#a08d74',
    ROJO = '#6a2320',
    NOGAL = '#4a2a1a',
    marmol = (x: number, z: number, w: number, d: number) => {
      o.mesa(x, z, w, d, '#e3ddd2', SMOOTH)
      for (let q = 0; q < 5; q++)
        g.box(w * (0.6 - q * 0.07), 0.003, 0.012, x - 0.04 + q * 0.03, 0.769, z - d * 0.4 + q * d * 0.19, '#a49c90', q * 0.5)
    },
    silla = (x: number, z: number, s: number) => r.chair(g, x, z, s, ROJO, '#6b3320')
  o.suelo('#9a7f6c', LOSA)
  o.sala(
    '#e9dcc0',
    YESO,
    '#d9ccb2',
    [
      [1.2, 1.4, 'puerta'],
      [-2.1, 1.8, 'ventana'],
    ],
    MURO,
    PIEDRA,
  )
  // muro de piedra de la izquierda y arrimadero de madera
  o.zocalo(-3.45, 7.4 + FUERA, -3.45, -0.66, H, MURO, PIEDRA)
  o.zocalo(3.45, -1.6, 3.45, 7.4 + FUERA, 1.1, '#6b3320', MADERA)
  // vigas
  for (let z = -0.2; z < 7.4; z += 1.45) {
    g.layer = MADERA
    g.box(6.9, 0.2, 0.18, 0, H - 0.1, z, '#5a3a24')
    g.layer = 0
  }
  // muro grueso, aseo, almacén y pasillo al comedor del fondo
  o.macizo(-3.45, -0.35, -3.5, -0.66, MURO, PIEDRA)
  o.macizo(1.01, 3.45, -3.5, -1.72, MURO, PIEDRA)
  o.macizo(-3.45, -2.55, -7.4, -3.5, MURO, PIEDRA)
  o.macizo(2.45, 3.45, -7.4, -3.5, MURO, PIEDRA)
  o.zocalo(-2.55, -7.4, 2.45, -7.4, H, MURO, PIEDRA)
  o.puerta(-0.35, -2.75, PI / 2, 0.85, '#6b3320', 'WC')
  // arco de piedra a la entrada del comedor
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * PI
    g.layer = PIEDRA
    g.box(0.3, 0.24, 0.3, 0.33 - Math.cos(a) * 0.8, 2.15 + Math.sin(a) * 0.45, -3.52, '#8a7a64', 0, 0, 0, a - PI / 2)
    g.layer = 0
  }
  // columna larga con cuadros
  o.macizo(-0.57, 1.06, 1.32, 1.72, '#8a7a6a', PIEDRA)
  for (const [x, y, w, h, c] of [
    [-0.25, 1.75, 0.42, 0.52, '#6d7f86'],
    [0.28, 1.62, 0.36, 0.3, '#a8895f'],
    [0.75, 1.8, 0.3, 0.42, '#7f8f6a'],
  ] as const) {
    g.box(w, h, 0.03, x, y, 1.735, '#2a1c14')
    g.box(w - 0.08, h - 0.08, 0.03, x, y, 1.742, c)
    g.box(w - 0.08, (h - 0.08) * 0.35, 0.03, x, y - h * 0.24, 1.744, new THREE.Color(c).multiplyScalar(0.6))
  }
  // pizarra de encargos al otro lado de la columna
  g.box(1.15, 0.8, 0.04, 0.3, 1.7, 1.3, '#4b3322')
  g.box(1.05, 0.7, 0.04, 0.3, 1.7, 1.29, '#23272e')
  for (let i = 0; i < 4; i++) g.box(0.75 - (i % 2) * 0.2, 0.03, 0.01, 0.3 + (i % 2) * 0.08, 1.92 - i * 0.14, 1.265, '#f2efe6')
  // barra
  const b = o.mueble(2.12, 2.9, -PI / 2)
  b.caja(MADERA, 6.36, 1.04, 0.5, 0, 0, 0, NOGAL)
  b.caja(MADERA, 6.5, 0.07, 0.68, 0, 1.04, 0.03, '#7a4a2a')
  for (let i = 0; i < 8; i++) {
    b.caja(MADERA, 0.64, 0.66, 0.03, -2.78 + i * 0.795, 0.22, 0.26, '#3a2014')
    b.caja(MADERA, 0.5, 0.5, 0.03, -2.78 + i * 0.795, 0.3, 0.275, '#55301d')
  }
  g.layer = METAL
  g.cyl(0.022, 0.022, 6.2, 1.74, 0.17, 2.9, '#c9a24a', 6, 0, PI / 2)
  g.layer = 0
  o.tope(1.76, 2.42, -0.3, 6.1)
  o.grifo(b, 0.2, 1.11)
  b.caja(METAL, 1.9, 0.04, 0.42, -1.7, 1.11, 0, '#c9ccce')
  for (let i = 0; i < 6; i++)
    b.caja(SMOOTH, 0.24, 0.07, 0.3, -2.45 + i * 0.3, 1.15, 0, ['#c9853c', '#b8433f', '#7a8f3c', '#e3c07a', '#d9772f', '#8c5a34'][i])
  {
    const [x, z] = b.en(-1.7, 0)
    o.vidrio.box(0.44, 0.3, 1.9, x, 1.31, z, '#cfe6ea')
    b.caja(METAL, 1.92, 0.02, 0.46, -1.7, 1.46, 0, '#c9ccce')
  }
  for (const z of [0.35, 3.39, 4.36, 5.5]) o.taburete(1.42, z, ROJO)
  // detrás de la barra: botellas, cafetera, botellas y televisor en la esquina
  o.botellero(3.45, 0.42, -PI / 2, 1.44, NOGAL, 3)
  o.botellero(3.45, 4.82, -PI / 2, 1.54, NOGAL, 8)
  const t = o.mueble(3.45, 2.48, -PI / 2)
  t.caja(MADERA, 2.6, 0.95, 0.46, 0, 0, 0.23, NOGAL)
  t.caja(SMOOTH, 2.62, 0.04, 0.5, 0, 0.95, 0.25, '#cfc6b6')
  o.cafetera(t, 0, 0.99, 0.25)
  for (let i = 0; i < 4; i++)
    t.tubo(SMOOTH, 0.08, 0.08, 0.02 + i * 0.012, -0.8 - (i % 2) * 0.22, 0.99, 0.2 + (i > 1 ? 0.12 : 0), '#f4f1ea', 12)
  t.caja(METAL, 0.3, 0.32, 0.3, 0.95, 0.99, 0.22, '#3a3e42')
  o.tope(2.95, 3.45, 1.1, 3.9, 1.6)
  const tv = o.mueble(3.05, 6.75, -PI * 0.75)
  tv.caja(SMOOTH, 1, 0.6, 0.06, 0, 1.95, 0, '#14171b')
  o.luz.add(new THREE.PlaneGeometry(0.92, 0.52), '#3f7a4a', mat(...conY(tv.en(0, 0.035), 2.25), 0, -PI * 0.75))
  o.luz.add(new THREE.PlaneGeometry(0.02, 0.52), '#d9e8d9', mat(...conY(tv.en(0, 0.037), 2.25), 0, -PI * 0.75))
  // tragaperras junto a la entrada y tabaco al lado del pasillo
  r.tragaperras(o.frente, -0.2, 7.08, PI, '#b3262e')
  o.expendedora(1.72, -1.5, 0)
  // mesas: cuatro a la izquierda y dos en el centro, tras la columna
  for (const [x, z, w, d, S] of [
    [-2.1, 0.1, 0.9, 1.4, [-1, 1]],
    [-0.5, 0.15, 0.64, 1.1, [1]],
    [-2.0, 2.72, 0.78, 1.4, [-1, 1]],
    [-1.95, 5.6, 0.85, 1.5, [-1, 1]],
    [0.05, 2.75, 0.72, 1.1, [-1, 1]],
    [0.05, 4.5, 0.72, 1.1, [-1, 1]],
  ] as [number, number, number, number, number[]][]) {
    marmol(x, z, w, d)
    for (const s of S) for (const q of [-0.3, 0.3]) silla(x + s * (w / 2 + 0.3), z + q, s)
    o.colgante(x, z, '#6a2320', 1.9)
    o.vaso(x + 0.12, z - 0.2, '#d9a441')
    g.box(0.1, 0.1, 0.06, x, 0.82, z + 0.05, '#c9ced1')
  }
  // comedor del fondo: seis mesas, en dos filas de tres
  for (const x of [-1.62, -0.05, 1.52])
    for (const z of [-6.35, -4.6]) {
      marmol(x, z, 0.72, 0.78)
      for (const s of [-1, 1]) silla(x + s * 0.6, z, s)
      g.cyl(0.03, 0.04, 0.12, x, 0.83, z, '#efe7d2', 8)
      o.luz.cyl(0.006, 0.014, 0.04, x, 0.91, z, '#ffd27a', 5)
    }
  for (const x of [-0.85, 0.75]) o.colgante(x, -5.45, '#4a2a1a', 2.05)
  for (const s of [-1, 1]) {
    const m = o.mueble(s < 0 ? -2.55 : 2.45, -5.45, (-s * PI) / 2)
    m.caja(METAL, 0.12, 0.2, 0.08, 0, 1.75, 0.05, '#4b3322')
    const [x, z] = m.en(0, 0.12)
    o.luz.cyl(0.05, 0.07, 0.14, x, 1.98, z, '#ffd89a', 8)
  }
  // barricas
  for (const [x, y] of [
    [-3.02, 0.32],
    [-3.02, 0.92],
  ]) {
    g.layer = MADERA
    g.cyl(0.29, 0.29, 0.62, x, y, -0.3, '#8a5a2f', 14, 0, PI / 2)
    g.layer = METAL
    for (const q of [-0.2, 0.2]) g.cyl(0.3, 0.3, 0.04, x, y, -0.3 + q, '#4a4f55', 14, 0, PI / 2)
    g.layer = 0
  }
  o.tope(-3.35, -2.7, -0.66, 0.05, 1.3)
  r.fijo(0, 2.72, 2.3, -PI / 2, 'talk')
  r.fijo(1, 2.72, 4.5, -PI / 2, 'idle')
  r.npc('Josep', -2.69, 2.42, PI / 2, 'sit', 21)
  r.npc('Carme', -2.675, 5.3, PI / 2, 'sit', 44)
  r.npc('Manel', 1.4, 1.35, PI / 2, 'idle', 73)
  // sábado y domingo por la mañana no queda casi un sitio libre
  if (r.lleno)
    (
      [
        ['Núria', -1.35, -0.2, -1],
        ['Pere', -2.85, 0.4, 1],
        ['Dolors', -1.31, 2.42, -1],
        ['Quim', -1.225, 5.3, -1],
        ['Aina', -0.61, 2.45, 1],
        ['Ferran', 0.71, 3.05, -1],
        ['Rosa', -0.61, 4.2, 1],
        ['Benet', 0.71, 4.8, -1],
        ['Mercè', -2.22, -4.6, 1],
        ['Nadal', -1.02, -4.6, -1],
        ['Laia', 0.92, -6.35, 1],
        ['Andreu', 2.12, -6.35, -1],
      ] as [string, number, number, number][]
    )
      .filter((_, i) => nivel.q || i % 2)
      .forEach(([n, x, z, s], i) => r.npc(n, x, z, (s * PI) / 2, 'sit', 90 + i * 7))
  const X = -1.225
  r.spots.push(
    { x: 1.45, z: 2.2, r: 1.9, label: 'Pedir en la barra', id: 'order' },
    { x: -0.2, z: 6.2, r: 0.95, label: 'Jugar a la tragaperras', id: 'slot' },
    { x: 0.9, z: 0.75, r: 0.9, label: 'Pedir un encargo', id: 'job:lacova' },
    { x: 1.72, z: -0.85, r: 0.8, label: 'Máquina de tabaco', id: 'tabac' },
    { x: X, z: 5.3, r: 0.7, label: 'Sentarse', id: `sit:${X}:5.3:${-PI / 2}` },
  )
}
const conY = ([x, z]: [number, number], y: number): [number, number, number] => [x, y, z]

function jackpot(o: Obra) {
  const { r, g } = o,
    VERDE = '#1f6f5c',
    PARED = '#e6dcc4'
  o.suelo('#b08d6b', LOSA)
  o.sala(PARED, YESO, '#efe9da', [
    [-5.85, 1.3, 'puerta'],
    [0.74, 1.4, 'puerta'],
    [2.2, 1.1, 'ventana'],
  ])
  // fondo de la barra, medianera de la derecha y chaflán de la entrada
  o.macizo(-7.5, 4.1, -5.1, -2.35, PARED, YESO)
  o.macizo(2.95, 7.5, 1.25, 5.1, PARED, YESO)
  o.pano(-6.62, 5.1, -7.5, 4.22, 0, H, PARED, YESO)
  o.tope(-7.5, -6.95, 4.55, 5.1, H)
  // zócalo verde del salón
  o.zocalo(-7.5, 5.1 + FUERA, -7.5, -2.35, 0.95, VERDE, MADERA)
  g.layer = MADERA
  g.box(0.03, 0.95, 3.85, 2.935, 0.475, 3.175, VERDE)
  g.layer = 0
  // barra larga con grifo, y botellero detrás
  const b = o.mueble(-2.64, 0.2, 0)
  b.caja(MADERA, 8.86, 1.04, 0.6, 0, 0, 0, '#6b4630')
  b.caja(SMOOTH, 9, 0.06, 0.82, 0, 1.04, 0.02, '#2b2a2c')
  for (let i = 0; i < 11; i++) b.caja(MADERA, 0.68, 0.7, 0.03, -4 + i * 0.8, 0.2, 0.31, VERDE)
  g.layer = METAL
  g.cyl(0.022, 0.022, 8.7, -2.64, 0.17, 0.62, '#b8bcc0', 6, 0, 0, PI / 2)
  g.layer = 0
  o.tope(-7.14, 1.86, -0.2, 0.64)
  o.grifo(b, 0.5, 1.1)
  b.caja(METAL, 1.5, 0.04, 0.4, 2.7, 1.1, 0, '#c9ccce')
  for (let i = 0; i < 5; i++)
    b.caja(SMOOTH, 0.22, 0.07, 0.28, 2.12 + i * 0.29, 1.14, 0, ['#c9853c', '#e3c07a', '#b8433f', '#d9a45c', '#7a8f3c'][i])
  o.vidrio.box(1.5, 0.28, 0.42, 0.06, 1.28, 0.2, '#cfe6ea')
  b.caja(METAL, 1.52, 0.02, 0.44, 2.7, 1.42, 0, '#c9ccce')
  b.caja(SMOOTH, 0.34, 0.26, 0.3, -2.4, 1.1, -0.05, '#3a3e42')
  for (const x of [0.14, -0.83, -3.85, -5.08]) o.taburete(x, 1.02, '#8c2f39')
  o.botellero(-1.5, -2.35, 0, 5.4, '#4b3322', 12)
  const t = o.mueble(-4.68, -2.35, 0)
  t.caja(SMOOTH, 0.9, 0.95, 0.5, 0, 0, 0.25, '#3a2a20')
  o.cafetera(t, 0, 0.95, 0.27)
  o.tope(-5.13, -4.23, -2.35, -1.85, 1.6)
  // congeladores
  for (const x of [-5.75, -6.85]) {
    const m = o.mueble(x, -2.35, 0)
    m.caja(SMOOTH, 1.04, 0.86, 0.9, 0, 0, 0.45, '#eef1f1')
    m.caja(METAL, 1.0, 0.05, 0.86, 0, 0.86, 0.45, '#c3c9cc')
    m.caja(SMOOTH, 0.3, 0.03, 0.04, 0, 0.8, 0.92, '#8d9398')
  }
  o.tope(-7.4, -5.2, -2.35, -1.42, 1)
  // cocina: campana, fuegos, fregadero y paso a la barra
  const CO = '#f1efe8'
  o.macizo(2.65, 5.24, 0.12, 0.26, CO, LOSA)
  o.macizo(2.65, 2.79, -0.55, 0.12, CO, LOSA)
  o.macizo(2.65, 2.79, -2.35, -1.45, CO, LOSA)
  o.macizo(5.1, 5.24, -2.35, 0.12, CO, LOSA)
  o.macizo(4.1, 5.24, -2.75, -2.35, CO, LOSA)
  o.puerta(4.6, -2.35, 0, 0.8, '#c9ccce')
  const k = o.mueble(3.42, -2.35, 0)
  k.caja(METAL, 1.2, 0.9, 0.62, 0, 0, 0.31, '#c3c9cc')
  for (const u of [-0.35, 0, 0.35]) k.tubo(METAL, 0.1, 0.1, 0.03, u, 0.9, 0.32, '#1c1e20', 10)
  k.tubo(METAL, 0.13, 0.12, 0.16, -0.35, 0.93, 0.32, '#8d9398', 12)
  k.caja(METAL, 1.3, 0.35, 0.7, 0, 1.95, 0.35, '#b8bcc0')
  o.tope(2.79, 4.05, -2.35, -1.7, 1)
  const f = o.mueble(5.1, -1.0, -PI / 2)
  f.caja(METAL, 1.7, 0.9, 0.6, 0, 0, 0.3, '#c3c9cc')
  f.caja(METAL, 0.5, 0.02, 0.4, 0.3, 0.9, 0.3, '#7f868c')
  for (let i = 0; i < 6; i++)
    f.tubo(SMOOTH, 0.1, 0.1, 0.02 + (i % 3) * 0.015, -0.6 + (i % 3) * 0.24, 0.9, 0.2 + Math.floor(i / 3) * 0.22, '#f4f1ea', 12)
  o.tope(4.48, 5.1, -1.9, -0.1, 1)
  // aseo y almacén
  o.macizo(4.1, 5.33, -4.27, -2.75, PARED, YESO)
  o.macizo(4.1, 4.2, -5.1, -4.27, PARED, YESO)
  o.puerta(5.33, -3.5, PI / 2, 0.8, VERDE, 'WC')
  o.estante(7.5, -2.4, -PI / 2, 4.6, 0.45, [0.16, 0.75, 1.35], ['#c9a66b', '#b98f55', '#d9b98a', '#8a6a4a'], {
    capa: METAL,
    c: '#a9b0b4',
    paso: 0.42,
    h: 0.42,
    semilla: 5,
  })
  for (const [x, z, n] of [
    [7.05, 0.6, 3],
    [6.55, 0.65, 2],
    [5.6, -4.8, 4],
  ])
    for (let i = 0; i < n; i++) {
      g.layer = SMOOTH
      g.box(0.44, 0.27, 0.34, x, 0.14 + i * 0.28, z, i % 2 ? '#2f6b46' : '#b3262e', i * 0.05)
      g.layer = 0
    }
  o.tope(6.3, 7.3, 0.4, 0.85, 0.9)
  o.tope(5.35, 5.85, -5, -4.6, 1.2)
  // recreativas, tragaperras y tabaco, de espaldas a la fachada
  r.recreativa(o.frente, -1.0, 4.68, '#2a3f9c', 'naves', PI)
  r.recreativa(o.frente, -1.85, 4.68, '#c9742c', 'saltos', PI)
  r.tragaperras(o.frente, -2.95, 4.78, PI, '#b3262e')
  o.expendedora(-4.22, 4.84, PI, o.frente)
  // mesas del croquis; la de la derecha no lleva rótulo en el dibujo
  const mesa = (x: number, z: number, S: [number, number, number][]) => {
    o.mesa(x, z, 0.78, 0.72, '#8a5a2f', MADERA)
    for (const [u, v, s] of S) r.chair(g, x + u, z + v, s, '#6b4630', '#4b3322')
    o.colgante(x, z, VERDE, 2)
    g.box(0.12, 0.13, 0.05, x + 0.1, 0.83, z, '#e9e6df')
  }
  const PAR: [number, number, number][] = [
    [-0.62, 0, -1],
    [0.62, 0, 1],
  ]
  mesa(0.72, 2.3, [
    [-0.62, -0.18, -1],
    [0.62, -0.18, 1],
    [-0.62, 0.24, -1],
    [0.62, 0.24, 1],
  ])
  mesa(-1.77, 2.2, PAR)
  mesa(-1.87, 3.22, PAR)
  mesa(-4.02, 2.2, PAR)
  mesa(-4.05, 3.22, PAR)
  mesa(-6.25, 1.65, PAR)
  mesa(-6.45, 2.9, PAR)
  mesa(2.1, 3.8, [[-0.62, 0, -1]])
  // televisor y cuadros
  const tv = o.mueble(2.94, 2.4, -PI / 2)
  tv.caja(SMOOTH, 1.2, 0.7, 0.06, 0, 1.75, 0.04, '#14171b')
  o.luz.add(new THREE.PlaneGeometry(1.1, 0.6), '#2f6d8a', mat(...conY(tv.en(0, 0.075), 2.1), 0, -PI / 2))
  o.luz.add(new THREE.PlaneGeometry(1.1, 0.12), '#e9f0f2', mat(...conY(tv.en(0, 0.078), 1.86), 0, -PI / 2))
  for (const x of [-5.5, -2.6, 0.3]) o.tira(x, -1.1, 1.4)
  o.tira(3.9, -1.1, 1.1)
  o.tira(6.3, -2.2, 1.6, true)
  o.tira(4.2, 0.75, 1.2)
  r.fijo(0, -2.4, -0.75, 0, 'talk')
  r.fijo(1, 0.2, -0.75, 0, 'idle')
  r.npc('Dolors', 0.1, 2.12, PI / 2, 'sit', 8)
  r.npc('Núria', -4.64, 2.2, PI / 2, 'sit', 57)
  r.npc('Pere', -6.87, 1.65, PI / 2, 'sit', 26)
  r.spots.push(
    { x: -2.2, z: 1.15, r: 2.2, label: 'Pedir en la barra', id: 'order' },
    { x: -2.95, z: 3.95, r: 0.8, label: 'Jugar a la tragaperras', id: 'slot' },
    { x: -1.0, z: 3.9, r: 0.8, label: "Jugar a Pluja d'estels", id: 'naves' },
    { x: -1.85, z: 3.95, r: 0.8, label: 'Jugar a Pujada al castell', id: 'saltos' },
    { x: -4.22, z: 4.1, r: 0.8, label: 'Máquina de tabaco', id: 'tabac' },
    { x: -1.15, z: 2.2, r: 0.7, label: 'Sentarse', id: `sit:-1.15:2.2:${-PI / 2}` },
    { x: 0.74, z: 4.5, r: 0.9, label: 'Salir a la calle', id: 'exit' },
  )
}

function bonarea(o: Obra) {
  const { r, g } = o,
    VERDE = '#2c7a4b',
    COMIDA = ['#c1443a', '#f2efe6', '#e0a24a', '#6f9a4c', '#7ab8cf', '#d9772f', '#8c5a34', '#e9c96a'],
    BEBIDA = ['#b3262e', '#2f6b46', '#7ab8cf', '#e0a24a', '#31506b', '#cfe0e6', '#d9772f']
  o.suelo('#b9b5aa', LOSA)
  o.sala('#eef0ec', YESO, '#f4f5f2', [
    [-2.4, 2.6, 'puerta'],
    [1.2, 2.3, 'puerta'],
  ])
  // muro grueso de la izquierda y pilar del fondo a la derecha
  o.macizo(-6, -4.17, -7.9, 7.9, '#dfe3de', YESO)
  o.macizo(5.1, 6, -7.0, -5.35, '#dfe3de', YESO)
  g.layer = SMOOTH
  g.box(0.02, 0.28, 15.8, -4.155, 2.45, 0, VERDE)
  g.box(12, 0.28, 0.02, 0, 2.45, -7.885, VERDE)
  g.layer = 0
  // bebidas y fruta contra el muro
  o.estante(-4.17, -2.4, PI / 2, 5.2, 0.75, [0.16, 0.72, 1.28], BEBIDA, { alto: 1.95, paso: 0.21, h: 0.36, semilla: 4 })
  const fr = o.mueble(-4.17, 0.95, PI / 2)
  fr.caja(MADERA, 1.5, 0.62, 0.9, 0, 0, 0.45, '#8a6a4a')
  for (let i = 0; i < 6; i++) {
    const u = -0.5 + (i % 3) * 0.5,
      v = i < 3 ? 0.68 : 0.26,
      y = i < 3 ? 0.62 : 0.82,
      c = ['#c93a2c', '#7fae42', '#e0a024', '#d9772f', '#5f8a3a', '#b8433f'][i]
    fr.caja(MADERA, 0.46, 0.2, 0.4, u, y - 0.1, v, '#b98f55')
    for (let k = 0; k < 12; k++) {
      const [x, z] = fr.en(u - 0.15 + (k % 4) * 0.1, v - 0.11 + Math.floor(k / 4) * 0.11)
      g.ball(0.055, x, y + 0.12 + rnd(k + i * 7) * 0.02, z, c, 1, 0.9, 1, 0, 1)
    }
  }
  o.tope(-4.17, -3.2, 0.2, 1.7)
  // góndola central de dos caras, con el frigorífico delante
  for (const s of [-1, 1])
    o.estante(1.44, s < 0 ? -2.85 : -1.42, (s * PI) / 2, s < 0 ? 4.1 : 7, 0.95, [0.16, 0.62, 1.08, 1.52], COMIDA, {
      alto: 1.9,
      paso: 0.19,
      h: 0.3,
      semilla: 20 + s,
    })
  o.macizo(0.5, 1.44, -0.72, 2.08, '#dfe2e0', SMOOTH, 1.9)
  o.nevera(0.5, 0.7, -PI / 2, 2.7, 0.8, 3, ['#b8433f', '#e3b48c', '#8b2f28', '#efe7d8'], 7)
  // cabecera de ofertas
  o.estante(1.44, 2.08, 0, 1.86, 0.4, [0.16, 0.62, 1.08, 1.52], ['#c1443a', '#e0a24a', '#f2efe6'], {
    alto: 1.9,
    paso: 0.2,
    h: 0.3,
    semilla: 33,
  })
  // pared del fondo, neveras y mostrador de embutidos
  o.estante(0.75, -7.9, 0, 8.7, 0.7, [0.16, 0.62, 1.08, 1.52], COMIDA, { alto: 2, paso: 0.21, h: 0.3, semilla: 41 })
  o.nevera(6, -1.2, -PI / 2, 8.2, 0.85, 8, ['#d9772f', '#f4f1ea', '#c1443a', '#7ab8cf', '#e9c96a', '#6f9a4c'], 11)
  const e = o.mueble(5.0, 5.35, -PI / 2)
  e.caja(SMOOTH, 3.5, 0.85, 0.8, 0, 0, 0, '#f4f5f3')
  e.caja(SMOOTH, 3.5, 0.12, 0.82, 0, 0.1, 0.01, VERDE)
  e.caja(METAL, 3.44, 0.03, 0.76, 0, 0.86, 0, '#c9ced1')
  for (let i = 0; i < 34; i++) {
    const u = -1.6 + (i % 17) * 0.2,
      v = i < 17 ? 0.18 : -0.12
    if (i % 5 === 0) e.tubo(SMOOTH, 0.09, 0.09, 0.09, u, 0.89, v, ['#e9c96a', '#f0dfae', '#d9a441'][i % 3], 12)
    else e.caja(SMOOTH, 0.15, 0.05 + rnd(i) * 0.05, 0.24, u, 0.89, v, ['#b8433f', '#8b2f28', '#d98a7a', '#c9685a', '#7f3a33'][i % 5])
  }
  {
    const [x, z] = e.en(0, 0.1)
    o.vidrio.box(0.56, 0.36, 3.46, x, 1.08, z, '#cfe6ea')
    e.caja(METAL, 3.5, 0.03, 0.62, 0, 1.26, 0.08, '#c9ced1')
  }
  // fuets y jamones colgados detrás
  const h = o.mueble(5.98, 5.35, -PI / 2)
  h.caja(METAL, 3.2, 0.03, 0.03, 0, 2.2, 0.16, '#8d9398')
  for (let i = 0; i < 14; i++) {
    if (i % 4 === 3) h.tubo(0, 0.05, 0.12, 0.5, -1.5 + i * 0.23, 1.68, 0.16, '#a9584a', 8)
    else for (const q of [-0.05, 0.05]) h.tubo(0, 0.022, 0.022, 0.4, -1.5 + i * 0.23 + q, 1.8, 0.16, '#7f3a33', 6)
  }
  o.tope(4.6, 5.4, 3.55, 7.15)
  // dos cajas alineadas con las puertas
  const caja = (x: number, s: number, n: string) => {
    const m = o.mueble(x, 5.05, 0)
    m.caja(SMOOTH, 0.62, 0.84, 2.24, -s * 0.24, 0, 0, '#eef0ee')
    m.caja(SMOOTH, 0.64, 0.14, 2.26, -s * 0.24, 0.12, 0, VERDE)
    m.caja(SMOOTH, 0.44, 0.03, 1.2, -s * 0.26, 0.85, 0.4, '#22262a')
    m.caja(METAL, 0.5, 0.03, 0.75, -s * 0.24, 0.85, -0.68, '#c9ced1')
    m.caja(SMOOTH, 0.3, 0.24, 0.05, s * 0.08, 1.05, -0.25, '#1b2026', s * 0.6)
    m.tubo(METAL, 0.02, 0.02, 0.2, s * 0.08, 0.86, -0.25, '#5b6166', 6)
    m.caja(METAL, 0.05, 2.1, 0.05, s * 0.05, 0, 1, '#8d9398')
    for (const a of [0, PI]) o.texto(n, [x + s * 0.05, 5.05 + 1 + (a ? -0.035 : 0.035)], 2.2, a, 0.62, 0.3, '#f4b730', '#10204a')
    o.tope(x - 0.55, x + 0.55, 3.93, 6.18)
  }
  caja(-3.4, -1, 'Caixa 1')
  caja(0.8, 1, 'Caixa 2')
  // carros encajados junto a la puerta
  for (let i = 0; i < 4; i++) {
    const x = 2.95 + i * 0.24,
      z = 7.3
    g.layer = METAL
    g.box(0.03, 0.42, 0.52, x - 0.32, 0.72, z, '#b8bcc0')
    g.box(0.72, 0.02, 0.5, x, 0.5, z, '#b8bcc0')
    for (const s of [-1, 1]) for (let q = 0; q < 4; q++) g.box(0.74, 0.012, 0.012, x, 0.56 + q * 0.11, z + s * 0.26, '#c9ced1')
    g.layer = SMOOTH
    g.box(0.04, 0.04, 0.54, x + 0.42, 0.98, z, VERDE)
    for (const s of [-1, 1]) g.cyl(0.05, 0.05, 0.03, x - 0.28, 0.05, z + s * 0.2, '#22262a', 8, 0, PI / 2)
    for (const s of [-1, 1]) g.box(0.02, 0.46, 0.02, x + 0.3, 0.27, z + s * 0.2, '#8d9398')
    g.layer = 0
  }
  o.tope(2.5, 4.15, 7.0, 7.62, 1)
  // pedidos para repartir
  for (let i = 0; i < 5; i++) {
    g.layer = SMOOTH
    g.box(0.46, 0.34, 0.52, -3.88, 0.17 + (i % 3) * 0.35, 2.45 + Math.floor(i / 3) * 0.6, i % 2 ? '#c9a66b' : '#b98f55', i * 0.04)
    g.layer = 0
  }
  o.tope(-4.17, -3.6, 2.1, 3.4, 1.1)
  for (const [t, x, z, a, w, c] of [
    ['Begudes', -4.15, -2.4, PI / 2, 1.8, '#1f6f8f'],
    ['Fruita', -4.15, 0.95, PI / 2, 1.2, '#4f8a3a'],
    ['Alimentació', 0.75, -7.87, 0, 2.2, '#b07d1f'],
    ['Iogurts · Pizzes', 5.1, -1.2, -PI / 2, 2.4, '#1f6f8f'],
    ['Embotits', 5.97, 5.35, -PI / 2, 2, '#8c2f28'],
  ] as [string, number, number, number, number, string][])
    o.texto(t, [x, z], 2.55, a, w, 0.36, c, '#f5f8f9')
  for (const z of [-5.6, -2.4, 0.8, 4]) for (const x of [-1.4, 3.7]) o.tira(x, z, 2.2, true, '#f7fbff')
  r.cesto(0.56, 0.88, 4.35)
  r.npc('Toni', 1.1, 5.0, -PI / 2, 'idle', 55)
  r.npc('Marisa', 5.68, 5.2, -PI / 2, 'idle', 21)
  r.fijo(0, -3.72, 4.95, PI / 2, 'idle')
  r.npc('Clienta', -1.3, -4.4, -PI / 2, 'talk', 91)
  r.spots.push(
    { x: -0.2, z: 4.35, r: 1.35, label: 'Pagar en caja', id: 'checkout' },
    { x: -2.35, z: 4.7, r: 1.2, label: 'Pagar en caja', id: 'checkout' },
    { x: -0.95, z: 0.7, r: 1.35, label: 'Frigorífico de carne', id: 'shop:carn' },
    { x: 4.0, z: 5.3, r: 1.5, label: 'Mostrador de embutidos', id: 'shop:formatge' },
    { x: 4.4, z: -1.2, r: 1.6, label: 'Neveras', id: 'shop:nevera' },
    { x: 0.75, z: -6.4, r: 1.7, label: 'Pan y despensa', id: 'shop:rebost' },
    { x: -0.3, z: -2.9, r: 1.1, label: 'Pan y despensa', id: 'shop:rebost' },
    { x: -2.7, z: -0.2, r: 1.5, label: 'Fruta y bebidas', id: 'shop:fruita' },
    { x: -2.9, z: 2.75, r: 0.95, label: 'Repartir pedidos', id: 'job:bonarea' },
    { x: -2.4, z: 7.2, r: 1.2, label: 'Salir a la calle', id: 'exit' },
  )
}

function calmisto(o: Obra) {
  const { r, g } = o,
    TAB = ['#8d9296', '#6d7276', '#a9713f', '#5a6f7f', '#b9b3a4', '#7c3a30', '#3f5a4a'],
    CAOBA = '#6b4630'
  o.suelo('#b7a58c', LOSA)
  o.sala('#eadfc8', YESO, '#f1ebdd', [
    [-0.45, 1.05, 'puerta'],
    [1.25, 1.5, 'ventana'],
    [-1.75, 0.8, 'ventana'],
  ])
  /** Pared de cajetillas lisas, sin marcas. */
  const tabaco = (x: number, z: number, a: number, l: number, s: number) =>
    o.estante(x, z, a, l, 0.42, [0.95, 1.18, 1.41, 1.64, 1.87], TAB, {
      alto: 2.15,
      capa: MADERA,
      c: CAOBA,
      paso: 0.085,
      h: 0.13,
      tira: '#c9b88f',
      semilla: s,
    })
  // tienda: tabaco y boquillas a la izquierda, revistas a la derecha
  o.estante(-2.65, 2.64, PI / 2, 4, 0.5, [0.16, 0.6, 1.02, 1.42, 1.78], TAB, {
    alto: 2.1,
    capa: MADERA,
    c: CAOBA,
    tira: '#c9b88f',
    paso: 0.13,
    h: 0.2,
    semilla: 6,
  })
  const m = o.mueble(2.65, 2.79, -PI / 2)
  m.caja(MADERA, 4.2, 2, 0.06, 0, 0, 0.03, '#8a6a4a')
  for (let f = 0; f < 5; f++) {
    m.caja(MADERA, 4.2, 0.03, 0.12 + (4 - f) * 0.07, 0, 0.28 + f * 0.36, 0.06 + (4 - f) * 0.035, '#8a6a4a')
    for (let i = 0; i < 17; i++) {
      const q = rnd(i * 3 + f * 19)
      if (q > 0.95) continue
      const u = -1.95 + i * 0.244,
        v = 0.08 + (4 - f) * 0.065,
        c = ['#c1443a', '#7ab8cf', '#e0a24a', '#6f9a4c', '#f2efe6', '#31506b', '#b85a8a'][Math.floor(q * 7.3)]
      m.caja(0, 0.21, 0.29, 0.012, u, 0.31 + f * 0.36, v, c)
      m.caja(0, 0.19, 0.055, 0.006, u, 0.53 + f * 0.36, v + 0.008, f % 2 ? '#23272e' : '#f8f5ec')
      m.caja(0, 0.12, 0.12, 0.006, u - 0.02, 0.36 + f * 0.36, v + 0.008, new THREE.Color(c).multiplyScalar(0.55))
    }
  }
  o.tope(2.2, 2.65, 0.68, 4.9, 2)
  // mostrador con mampara y recinto acristalado abierto por detrás
  const b = o.mueble(-0.2, -1.5, 0)
  b.caja(MADERA, 2.8, 0.98, 0.7, 0, 0, 0, CAOBA)
  for (let i = 0; i < 4; i++) b.caja(MADERA, 0.58, 0.68, 0.03, -1.02 + i * 0.68, 0.16, 0.36, '#55361f')
  b.caja(SMOOTH, 2.9, 0.05, 0.84, 0, 0.98, 0.02, '#e4dfd2')
  o.tope(-1.65, 1.25, -1.92, -1.06)
  o.vidrio.box(1.9, 1.05, 0.02, -0.65, 1.56, -1.3, '#cfe6ea')
  for (const u of [-1.4, 0.5]) b.caja(METAL, 0.04, 1.1, 0.04, u, 1.03, 0.2, '#8d9398')
  b.caja(METAL, 1.94, 0.04, 0.04, -0.45, 2.1, 0.2, '#8d9398')
  for (const x of [-1.6, 1.2]) {
    o.vidrio.box(0.02, 2.1, 2.2, x, 1.05, -3.03, '#cfe6ea')
    for (const z of [-4.12, -1.94]) {
      g.layer = METAL
      g.box(0.05, 2.15, 0.05, x, 1.075, z, '#8d9398')
      g.layer = 0
    }
    g.layer = METAL
    g.box(0.05, 0.05, 2.2, x, 2.13, -3.03, '#8d9398')
    g.layer = 0
    o.tope(x - 0.04, x + 0.04, -4.15, -1.92, 1.3)
  }
  // encima del mostrador: caja, mecheros, caramelos y boquillas
  b.caja(METAL, 0.34, 0.24, 0.34, 0.85, 1.03, -0.05, '#3a3e42')
  b.caja(SMOOTH, 0.28, 0.2, 0.03, 0.85, 1.29, -0.12, '#1b2026')
  for (let i = 0; i < 12; i++)
    b.tubo(
      SMOOTH,
      0.014,
      0.014,
      0.08,
      0.42 + (i % 6) * 0.045,
      1.04,
      0.3 + Math.floor(i / 6) * 0.05,
      ['#c22f2b', '#2f7054', '#f4b730', '#31506b'][i % 4],
      5,
    )
  for (const [u, c] of [
    [0.85, '#7fb8a8'],
    [1.1, '#d98a5a'],
  ] as const) {
    b.tubo(GLASS, 0.08, 0.08, 0.2, u, 1.03, 0.24, c, 12)
    b.tubo(SMOOTH, 0.085, 0.085, 0.03, u, 1.23, 0.24, '#c22f2b', 12)
  }
  // la U de tabaco y la puerta del fondo
  tabaco(-2.65, -3.05, PI / 2, 4.5, 14)
  tabaco(-0.65, -5.4, 0, 3.4, 27)
  o.puerta(1.6, -5.4, 0, 0.85, '#8a6a4a')
  o.texto('TABACO', [-2.62, -3.05], 2.42, PI / 2, 1.5, 0.3, '#5a2f1f', '#f4d58a')
  o.texto('TABACO', [-0.65, -5.37], 2.42, 0, 1.5, 0.3, '#5a2f1f', '#f4d58a')
  o.texto('TABACO · BOQUILLAS', [-2.62, 2.64], 2.35, PI / 2, 2.4, 0.28, '#5a2f1f', '#f4d58a')
  o.texto('REVISTAS', [2.62, 2.79], 2.25, -PI / 2, 1.6, 0.28, '#31506b', '#f5f8f9')
  for (const z of [-3.6, 0.2, 3]) o.tira(0, z, 1.5)
  r.fijo(0, -0.2, -2.45, 0, 'talk')
  r.npc('Assumpta', 1.55, 3.4, PI / 2, 'idle', 66)
  r.spots.push(
    { x: -0.3, z: -0.55, r: 1.5, label: 'Comprar tabaco', id: 'estanc' },
    { x: 1.6, z: 2.1, r: 1.2, label: 'Hojear las revistas', id: 'revistes' },
  )
}

/** Plantas por identificador de lugar. Pasan por delante de las salas genéricas. */
export const PLANTAS: Record<string, { w: number; d: number; x: number; monta: (o: Obra) => void }> = {
  lacova: { w: 6.9, d: 14.8, x: 1.2, monta: lacova },
  jackpot: { w: 15, d: 10.2, x: -5.85, monta: jackpot },
  bonarea: { w: 12, d: 15.8, x: 2, monta: bonarea },
  calmisto: { w: 5.3, d: 10.8, x: -0.45, monta: calmisto },
}
export function levanta(r: Room, g: Geo) {
  const o = new Obra(r, g)
  PLANTAS[r.place.id].monta(o)
  o.acaba()
}
