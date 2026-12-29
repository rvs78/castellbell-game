/** Volumen de lo que rodea a quien juega, solo en calidad alta: aleros y cornisas de las casas genéricas, y bordillos. Se rehace al avanzar. */
import * as THREE from 'three'
import { WorldMap, alero, inPoly, type Building } from './map'
import { solid, L } from './surface'
import { filaCalzada, tipoVia, type Remate } from './town'

/** Metros hasta los que hay aleros y bordillos; en el último tramo crecen desde cero, para que no aparezcan de golpe. */
const R_ALERO = 85,
  R_BORDE = 44
/** Metros que hay que avanzar para rehacerlos. */
const P_ALERO = 16,
  P_BORDE = 7
/** Perfiles: [vuelo, altura]. El de la azotea va de la pared al antepecho; el de la nave es una chapa. */
const CORNISA = [
    [-0.02, -0.34],
    [0.06, -0.3],
    [0.07, -0.19],
    [0.18, -0.11],
    [0.2, -0.02],
    [0.2, 0.06],
    [-0.14, 0.06],
    [-0.14, -0.08],
  ],
  CHAPA = [
    [-0.02, -0.24],
    [0.08, -0.24],
    [0.08, 0.05],
    [-0.12, 0.05],
    [-0.12, -0.06],
  ],
  /** Hilada de ladrillo bajo el alero de teja, medida desde su cara inferior. */
  HILADA = [
    [-0.02, -0.15],
    [0.05, -0.15],
    [0.05, -0.08],
    [0.11, -0.08],
    [0.11, 0.01],
  ]
/** Grueso del alero de teja. */
const CANTO = 0.12
/** Funda de canto redondeado para las piedras puestas a mano, que son cajas: [desde el centro, altura]. */
const FUNDA = [
  [0.109, -0.12],
  [0.109, -0.012],
  [0.101, 0],
  [0.086, 0.005],
  [-0.086, 0.005],
  [-0.101, 0],
  [-0.109, -0.012],
  [-0.109, -0.12],
]
/** Lo que sobresale el bordillo de la calzada: el suelo físico no lo cuenta, así que no debe pasar de unos milímetros. */
const RESALTE = 0.014
/** Bordillo: [metros desde el borde de la calzada hacia dentro, altura en resaltes]. La cara exterior baja hasta la acera. */
const PERFIL = [
  [0.425, 0.15],
  [0.405, 0.6],
  [0.37, 1],
  [0.05, 1],
  [0.015, 0.6],
  [-0.004, -0.6],
]
// tonos en lineal: el de la piedra es el del bordillo que pinta la calzada
const RIGOLA = new THREE.Color(0.3, 0.295, 0.28),
  PIEDRA = new THREE.Color(0.6, 0.575, 0.525),
  /** Cantos que miran a la calzada: más sucios. */
  CANTO_B = new THREE.Color(0.36, 0.345, 0.315),
  GRANITO = new THREE.Color('#a8a49b'),
  CHAPA_C = new THREE.Color('#8d8f8e')
type P3 = [number, number, number]
const mezcla = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, t: number): P3 => [
  a[i] + (b[j] - a[i]) * t,
  a[i + 1] + (b[j + 1] - a[i + 1]) * t,
  a[i + 2] + (b[j + 2] - a[i + 2]) * t,
]

/** Caras sueltas, cada una con su normal: el material es facetado. */
class Caras {
  pos: number[] = []
  nor: number[] = []
  col: number[] = []
  lay: number[] = []
  idx: number[] = []
  /** Polígono convexo que mira hacia (hx, hy, hz). */
  cara(p: P3[], hx: number, hy: number, hz: number, c: THREE.Color, capa: number) {
    const [a, b] = p,
      d = p[p.length - 1],
      [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      [vx, vy, vz] = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz)
    if (l < 1e-7) return
    const s = nx * hx + ny * hy + nz * hz < 0 ? -1 : 1
    nx *= s / l
    ny *= s / l
    nz *= s / l
    const o = this.pos.length / 3
    for (const q of p) {
      this.pos.push(q[0], q[1], q[2])
      this.nor.push(nx, ny, nz)
      this.col.push(c.r, c.g, c.b)
      this.lay.push(capa + 1)
    }
    for (let i = 2; i < p.length; i++) s > 0 ? this.idx.push(o, o + i - 1, o + i) : this.idx.push(o, o + i, o + i - 1)
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    g.setAttribute('lay', new THREE.Float32BufferAttribute(this.lay, 1))
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
}

export class Cerca {
  aleros: THREE.Mesh
  bordes: THREE.Mesh
  private casas = new Map<number, Building[]>()
  private centro = [
    [1e9, 0],
    [1e9, 0],
  ]
  private vacia = new THREE.BufferGeometry()
  constructor(
    private map: WorldMap,
    private remates: Remate[],
  ) {
    for (const b of map.buildings) {
      if (b.patio) continue
      const X = b.r.filter((_, i) => !(i % 2)),
        Z = b.r.filter((_, i) => i % 2)
      for (let i = Math.floor((Math.min(...X) - 1) / 32); i <= Math.floor((Math.max(...X) + 1) / 32); i++)
        for (let j = Math.floor((Math.min(...Z) - 1) / 32); j <= Math.floor((Math.max(...Z) + 1) / 32); j++) {
          const k = i * 4096 + j,
            l = this.casas.get(k)
          l ? l.push(b) : this.casas.set(k, [b])
        }
    }
    // el mismo desplazamiento de profundidad que la calzada: si no, de lejos ella taparía el bordillo
    const m = solid.clone()
    m.onBeforeCompile = solid.onBeforeCompile
    m.customProgramCacheKey = solid.customProgramCacheKey
    m.polygonOffset = true
    m.polygonOffsetFactor = -4
    m.polygonOffsetUnits = -8
    this.aleros = new THREE.Mesh(this.vacia, solid)
    this.bordes = new THREE.Mesh(this.vacia, m)
    this.bordes.renderOrder = 1
    this.aleros.castShadow = true
    for (const o of [this.aleros, this.bordes]) {
      o.receiveShadow = true
      o.matrixAutoUpdate = false
      o.visible = false
    }
  }
  update(x: number, z: number, quality: number) {
    if (quality < 2) {
      if (this.centro[0][0] < 1e9 || this.centro[1][0] < 1e9) {
        this.pon(this.aleros)
        this.pon(this.bordes)
        this.centro[0][0] = this.centro[1][0] = 1e9
      }
      return
    }
    // como mucho uno por fotograma
    const lejos = (i: number, d: number) => Math.hypot(x - this.centro[i][0], z - this.centro[i][1]) > d
    if (lejos(1, P_BORDE)) {
      this.centro[1] = [x, z]
      this.pon(this.bordes, this.bordillos(x, z))
    } else if (lejos(0, P_ALERO)) {
      this.centro[0] = [x, z]
      this.pon(this.aleros, this.tejados(x, z))
    }
  }
  private pon(m: THREE.Mesh, c?: Caras) {
    if (m.geometry !== this.vacia) m.geometry.dispose()
    m.visible = !!c?.idx.length
    m.geometry = m.visible ? c!.build() : this.vacia
  }

  /** Hay una casa pegada que llega a esta altura: medianera. */
  private pegado(x: number, y: number, z: number, propio: number[]) {
    for (const b of this.casas.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) ?? [])
      if (b.r !== propio && b.y + alero(b) > y - 0.3 && inPoly(b.r, x, z)) return true
    return false
  }
  private tejados(x: number, z: number) {
    const c = new Caras()
    for (const q of this.remates) {
      const k = Math.min(1, (R_ALERO - Math.hypot(q.x - x, q.z - z)) / 25) * q.k
      if (k > 0) this.remate(c, q, k)
    }
    return c
  }
  private remate(c: Caras, q: Remate, k: number) {
    const w = q.muro,
      n = w.length / 3,
      N: [number, number][] = []
    let area = 0
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      area += w[i * 3] * w[j * 3 + 2] - w[j * 3] * w[i * 3 + 2]
    }
    const g = area > 0 ? 1 : -1
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        dx = w[j * 3] - w[i * 3],
        dz = w[j * 3 + 2] - w[i * 3 + 2],
        l = Math.hypot(dx, dz) || 1
      N.push([(dz / l) * g, (-dx / l) * g])
    }
    // tramos libres de cada lado, en tanto por uno
    const libres = N.map(([nx, nz], i) => {
      const j = (i + 1) % n,
        l = Math.hypot(w[j * 3] - w[i * 3], w[j * 3 + 2] - w[i * 3 + 2]),
        m = l < 0.3 ? 0 : Math.max(1, Math.round(l / 1.5)),
        o: [number, number][] = []
      for (let s = 0; s < m; s++) {
        const p = mezcla(w, i * 3, w, j * 3, (s + 0.5) / m)
        // medianera, o casa baja metida en el muro de otra más alta
        if ([0.25, -0.25].some(d => this.pegado(p[0] + nx * d, p[1], p[2] + nz * d, q.planta))) continue
        const u = o[o.length - 1]
        if (u && u[1] === s / m) u[1] = (s + 1) / m
        else o.push([s / m, (s + 1) / m])
      }
      return o
    })
    /** Normal a inglete del vértice entre los lados `a` y `b`. */
    const inglete = (a: number, b: number): [number, number] => {
      const x = N[a][0] + N[b][0],
        z = N[a][1] + N[b][1],
        d = x * N[b][0] + z * N[b][1]
      return d > 0.35 ? [x / d, z / d] : N[b]
    }
    libres.forEach((T, i) => {
      const j = (i + 1) % n,
        ant = (i + n - 1) % n,
        [nx, nz] = N[i]
      for (const [t0, t1] of T) {
        const pega0 = t0 === 0 && libres[ant].some(v => v[1] === 1),
          pega1 = t1 === 1 && libres[j].some(v => v[0] === 0)
        // la esquina de una casa que asoma apenas de la fachada vecina
        if (!(pega0 && pega1) && (t1 - t0) * Math.hypot(w[j * 3] - w[i * 3], w[j * 3 + 2] - w[i * 3 + 2]) < 0.9) continue
        const m0 = pega0 ? inglete(ant, i) : N[i],
          m1 = pega1 ? inglete(j, i) : N[i],
          p0 = mezcla(w, i * 3, w, j * 3, t0),
          p1 = mezcla(w, i * 3, w, j * 3, t1)
        const barre = (perfil: number[][], base: number, col: THREE.Color, capa: number) => {
          const at = (p: P3, m: [number, number], [o, y]: number[]): P3 => [p[0] + m[0] * o * k, p[1] + base + y * k, p[2] + m[1] * o * k]
          for (let e = 1; e < perfil.length; e++) {
            const a = perfil[e - 1],
              b = perfil[e],
              // hacia fuera del perfil, que se recorre de abajo arriba
              f = b[1] - a[1],
              h = a[0] - b[0]
            c.cara([at(p0, m0, a), at(p1, m1, a), at(p1, m1, b), at(p0, m0, b)], nx * f, h, nz * f, col, capa)
          }
          const tx = -nz * g,
            tz = nx * g
          if (!pega0)
            this.tapa(
              c,
              perfil.map(v => at(p0, m0, v)),
              -tx,
              -tz,
              col,
              capa,
            )
          if (!pega1)
            this.tapa(
              c,
              perfil.map(v => at(p1, m1, v)),
              tx,
              tz,
              col,
              capa,
            )
        }
        if (!q.vuelo) {
          barre(q.nave ? CHAPA : CORNISA, 0, q.nave ? CHAPA_C : q.tono, q.nave ? L.concrete : L.plaster)
          continue
        }
        const v = q.vuelo,
          e0 = mezcla(v, i * 3, v, j * 3, t0),
          e1 = mezcla(v, i * 3, v, j * 3, t1),
          h = CANTO * k,
          baja = (p: P3): P3 => [p[0], p[1] - h, p[2]],
          sube = (p: P3): P3 => [p[0], p[1] + 0.004, p[2]],
          // el techo del alero entra un poco en el muro para no dejar rendija
          dentro = (p: P3): P3 => [p[0] - nx * 0.03, p[1] - h, p[2] - nz * 0.03]
        c.cara([baja(e0), baja(e1), sube(e1), sube(e0)], nx, 0, nz, q.teja, L.roof)
        c.cara([dentro(p0), dentro(p1), baja(e1), baja(e0)], 0, -1, 0, q.tono, L.plaster)
        const tx = -nz * g,
          tz = nx * g
        if (!pega0) c.cara([p0, dentro(p0), baja(e0), e0], -tx, 0, -tz, q.teja, L.roof)
        if (!pega1) c.cara([p1, dentro(p1), baja(e1), e1], tx, 0, tz, q.teja, L.roof)
        barre(HILADA, -h, q.tono, L.plaster)
      }
    })
  }
  /** Cierra un extremo: abanico desde el primer punto del perfil. */
  private tapa(c: Caras, p: P3[], hx: number, hz: number, col: THREE.Color, capa: number) {
    for (let i = 2; i < p.length; i++) c.cara([p[0], p[i - 1], p[i]], hx, 0, hz, col, capa)
  }

  private bordillos(x: number, z: number) {
    const c = new Caras(),
      { map } = this
    for (const r of map.roads) {
      if (r.b || tipoVia(r) !== 1) continue
      const p = r.p,
        hw = r.w / 2
      let s = 0
      for (let i = 0; i + 3 < p.length; i += 3) {
        const l = Math.hypot(p[i + 3] - p[i], p[i + 5] - p[i + 2]),
          s0 = s
        s += l
        if (l < 0.05 || Math.hypot((p[i] + p[i + 3]) / 2 - x, (p[i + 2] + p[i + 5]) / 2 - z) > R_BORDE + l / 2 + hw) continue
        const A = filaCalzada(map, r, i / 3),
          B = filaCalzada(map, r, i / 3 + 1)
        for (const lado of [0, 2]) {
          // [borde, eje] en los dos extremos del tramo
          const E0 = A[lado],
            E1 = B[lado],
            C0 = A[1],
            C1 = B[1],
            at = (t: number, d: number, y: number): P3 => {
              const e = mezcla(E0, 0, E1, 0, t),
                j = mezcla(C0, 0, C1, 0, t),
                u = d / hw
              return [e[0] + (j[0] - e[0]) * u, e[1] + (j[1] - e[1]) * Math.max(u, 0) + y, e[2] + (j[2] - e[2]) * u]
            }
          // una piedra por metro, con las juntas donde ya las pinta la calzada
          for (let a = 0; a < l - 0.01;) {
            const b = Math.min(l, Math.floor(s0 + a + 0.5 + 1e-4) + 0.5 - s0),
              junta0 = Math.abs(((s0 + a + 0.5) % 1) - 0.5) > 0.49,
              junta1 = b < l
            this.piedra(c, at, (a + (junta0 ? 0.006 : 0)) / l, (b - (junta1 ? 0.006 : 0)) / l, x, z)
            a = b
          }
        }
      }
    }
    for (const q of map.piedras) {
      if (Math.hypot(q[0] - x, q[2] - z) > R_BORDE) continue
      const l = Math.hypot(q[3] - q[0], q[5] - q[2]),
        nx = -(q[5] - q[2]) / l,
        nz = (q[3] - q[0]) / l,
        at = (i: number, [o, y]: number[]): P3 => [q[i] + nx * o, q[i + 1] + y, q[i + 2] + nz * o],
        X = (q[0] + q[3]) / 2,
        Z = (q[2] + q[5]) / 2,
        via = map.calzada(X + nx, Z + nz, false) < map.calzada(X - nx, Z - nz, false) ? 1 : -1
      for (let i = 1; i < FUNDA.length; i++) {
        const a = FUNDA[i - 1],
          b = FUNDA[i],
          m = a[0] + b[0]
        // la cara vertical del lado de la acera queda bajo el pavimento y asomaría como una raya oscura
        if (a[0] === b[0] && m * via < 0) continue
        c.cara([at(0, a), at(3, a), at(3, b), at(0, b)], nx * m, 0.02, nz * m, GRANITO, L.granite)
      }
    }
    return c
  }
  private piedra(c: Caras, at: (t: number, d: number, y: number) => P3, t0: number, t1: number, x: number, z: number) {
    const { map } = this,
      m = at((t0 + t1) / 2, 0.2, 0),
      lejos = Math.hypot(m[0] - x, m[2] - z)
    // dentro de otra calzada hay un cruce, y contra un muro no cabe
    if (lejos > R_BORDE || map.calzada(m[0], m[2], false) < -0.3) return
    const f = at((t0 + t1) / 2, -0.1, 0)
    // donde hay bordillo puesto a mano, el pintado solo separa el aparcamiento
    if (map.piedras.some(q => Math.hypot(q[0] - f[0], q[2] - f[2]) < 2.6)) return
    if (map.enAcera(f[0], f[2]) || map.blocked(f[0], f[2], 0.05, f[1] + 0.3)) return
    const alza = (t: number) => {
        const q = at(t, 0.2, 0)
        let k = Math.min(1, (R_BORDE - Math.hypot(q[0] - x, q[2] - z)) / 8 + 0.02)
        // vado: enrasado en los pasos de peatones
        for (const v of map.pasos) {
          const dx = q[0] - v.x,
            dz = q[2] - v.z,
            n = Math.hypot(v.nx, v.nz) || 1,
            u = Math.abs(dx * v.nz - dz * v.nx) / n
          if (u < 2.6 && Math.abs(dx * v.nx + dz * v.nz) / n < v.l + 1.2)
            k = Math.min(k, 0.2 + 0.8 * THREE.MathUtils.smoothstep(u, 1.8, 2.6))
        }
        return k * RESALTE
      },
      h0 = alza(t0),
      h1 = alza(t1),
      e = at(t0, 0, 0),
      j = at(t0, 1, 0),
      nx = e[0] - j[0],
      nz = e[2] - j[2]
    c.cara([at(t0, 0.62, 0.003), at(t1, 0.62, 0.003), at(t1, 0.43, 0.003), at(t0, 0.43, 0.003)], 0, 1, 0, RIGOLA, L.concrete)
    for (let i = 1; i < PERFIL.length; i++) {
      const [d0, y0] = PERFIL[i - 1],
        [d1, y1] = PERFIL[i]
      c.cara(
        [at(t0, d0, y0 * h0), at(t1, d0, y0 * h1), at(t1, d1, y1 * h1), at(t0, d1, y1 * h0)],
        nx * (y0 - y1),
        1,
        nz * (y0 - y1),
        i < 2 ? CANTO_B : PIEDRA,
        L.concrete,
      )
    }
    const [d, y] = PERFIL[PERFIL.length - 1],
      a = at(t0, d, y * h0),
      b = at(t1, d, y * h1),
      pie = (p: P3): P3 => [p[0], Math.min(p[1], map.terrain(p[0], p[2])) - 0.04, p[2]]
    c.cara([pie(a), pie(b), b, a], nx, 0, nz, PIEDRA, L.concrete)
  }
}
