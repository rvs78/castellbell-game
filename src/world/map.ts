/** Datos del mapa real y consultas físicas (alturas, puentes, agua y colisiones). */
import { pide } from './pide'
import type { Paso } from '../systems/trafico'
import placesInfo from '../places/places.json'
import { ajustar, macizos } from '../places/ajustes'
import { AGUA, alzaPuente, bures, type Canal } from '../places/bures'
import { azud, type Relieve } from '../places/azud'

export type RoadKind = string
export interface Road {
  k: RoadKind
  w: number
  n: string
  b: boolean
  g: string
  p: Float32Array
  /** Puente que dibuja su propio módulo. */ propio?: boolean
}
export interface PlaceInfo {
  id: string
  name: string
  kind: string
  lat: number
  lon: number
  terrace?: boolean
  star?: boolean
  color: string
  open?: boolean
}
export interface Place extends PlaceInfo {
  /** No sale en los mapas todavía. */ oculto?: boolean
  x: number
  z: number
  y: number
  nx: number
  nz: number
  g: number
  len: number
  off: number
}
export interface Building {
  patio?: boolean
  g: number
  f: number
  y: number
  lo: number
  r: number[]
  /** Medida del LiDAR: alero y cumbrera en decímetros sobre `y`, ángulo, desplazamiento en decímetros y pendiente en tanto por ciento. */
  m?: number[]
}
const PORCHES = [625, 627, 629, 631, 634, 636, 640, 642, 644, 1087]
/** Altura del muro sobre la planta baja. */
export const alero = (b: Building) => (b.m ? b.m[0] / 10 : b.f * 3 + (b.f > 1 ? 0.2 : -0.2))
export interface Door {
  g: number
  x: number
  z: number
  nx: number
  nz: number
  y: number
}
interface Deck {
  ax: number
  ay: number
  az: number
  bx: number
  by: number
  bz: number
  hw: number
}
export interface Solid {
  r: number[]
  top: number
  bottom: number
}

interface Raw {
  x0: number
  z0: number
  nx: number
  nz: number
  s: number
  far: { n: number; s: number; x: number; z: number }
  roads: [string, number, string, number, string, number[]][]
  buildings: number[][]
  doors: number[][]
  pools: { r: number[]; h: number; n: string }[]
  water: { cells: number[][]; line: number[]; lev: number[] }
  nodes: number[][]
  edges: number[][]
  places: { id: string; x: number; z: number; g: number; nx?: number; nz?: number; len?: number; off?: number }[]
}

export async function load(name: string): Promise<ArrayBuffer> {
  const buf = await pide(`map/${name}`)
  const b = new Uint8Array(buf)
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf // el servidor ya lo ha descomprimido
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}

const CELL = 16
const key = (i: number, j: number) => i * 4096 + j

export interface Level {
  ground(x: number, z: number, y: number): number
  water(x: number, z: number): number | null
  collide(x: number, z: number, r: number, y: number): { x: number; z: number; hit: boolean }
}

export class WorldMap implements Level {
  h!: Float32Array
  cls!: Uint8Array
  far!: Uint16Array
  raw!: Raw
  x0 = 0
  z0 = 0
  nx = 0
  nz = 0
  s = 4
  roads: Road[] = []
  buildings: Building[] = []
  doors: Door[] = []
  places: Place[] = []
  /** Pasos de peatones pintados: los añade cada calle al construirse. */ pasos: Paso[] = []
  /** Plazas en fila junto a la acera: las calcula borras.ts con las calles ya hechas. */ filas: { x: number; z: number; yaw: number }[] =
    []
  private solids = new Map<number, Solid[]>()
  private decks = new Map<number, Deck[]>()

  /** Relieve a medio metro de la zona del azud. */ fino?: Relieve
  /** Láminas de agua planas que sustituyen a las celdas del río. */ planos: { r: number[]; h: number }[] = []
  /** Canal Burés: corta el terreno y tiene su propia agua (`bures.ts`). */ canal?: Canal
  serra: any
  /** Una medida por edificio, o 0 si el LiDAR no la da: tools/bake-map/alturas.py. */
  alturas: (0 | number[])[] = []
  /** Color de tejados y arbolado urbano según la ortofoto del ICGC. */
  orto!: { roofs: number[]; trees: number[]; fijos?: Set<number>; /** Chopos: copa estrecha y alta. */ chopos?: Set<number> }
  async init() {
    const [m, h, c, f, s, o, t, a] = await Promise.all(
      ['map.dat', 'height.dat', 'class.dat', 'far.dat', 'serra.dat', 'orto.dat', 'terme.dat', 'alturas.dat'].map(load),
    )
    this.orto = JSON.parse(new TextDecoder().decode(o))
    this.terme = JSON.parse(new TextDecoder().decode(t))
    this.alturas = JSON.parse(new TextDecoder().decode(a))
    this.serra = JSON.parse(new TextDecoder().decode(s))
    this.build(JSON.parse(new TextDecoder().decode(m)), new Uint16Array(h), new Uint8Array(c), new Uint16Array(f))
    // los portales del otro lado de la valla no cuentan para encargos ni vecinos
    this.doors = this.doors.filter(d => this.inside(d.x, d.z, 24))
  }

  build(raw: Raw, q: Uint16Array, cls: Uint8Array, far: Uint16Array) {
    this.raw = raw
    this.cls = cls
    this.far = far
    Object.assign(this, { x0: raw.x0, z0: raw.z0, nx: raw.nx, nz: raw.nz, s: raw.s })
    const W = raw.nx + 1
    this.h = new Float32Array(q.length)
    for (let j = 0; j <= raw.nz; j++) {
      let v = 0
      for (let i = 0; i < W; i++) {
        v = (v + q[j * W + i]) & 0xffff
        this.h[j * W + i] = v / 50 + 50
      }
    }
    this.roads = raw.roads.map(([k, w, n, b, g, p]) => ({ k, w, n, b: !!b, g, p: new Float32Array(p) }))
    alzaPuente(this.roads)
    for (const r of this.roads) if (r.b) this.addDeck(r)
    this.buildings = raw.buildings.map((a, i) => ({ g: a[0], f: a[1], y: a[2], lo: a[3], r: a.slice(4), m: this.alturas[i] || undefined }))
    // El grupo 334 comparte portal en lo alto de la cuesta. Cada bloque tiene su propia rasante.
    // Corregirla antes de crear los sólidos para que la cubierta y el choque bajen juntos.
    // Los porches de Joaquim Borràs (hilera 624 a 643 y esquina 1086) se modelan abiertos.
    for (const i of PORCHES) this.buildings[i].patio = true
    for (const b of this.buildings) {
      if (b.patio) continue
      // La plataforma del acceso no es una vivienda. Conservamos su índice para las demás parcelas.
      if (b === this.buildings[711] && b.g === 334 && b.f === 1) {
        b.patio = true
        continue
      }
      if (b.g === 334 && b.f === 4) {
        const cotas = []
        for (let j = 0; j < b.r.length; j += 2) cotas.push(this.terrain(b.r[j], b.r[j + 1]))
        cotas.sort((a, b) => a - b)
        b.y = cotas[Math.floor(cotas.length / 2)]
      }
      this.addSolid({ r: b.r, bottom: b.lo - 5, top: b.y + Math.max(b.f * 3 + 2, b.m ? b.m[1] / 10 + 0.3 : 0) })
    }
    this.doors = raw.doors.map(d => ({ g: d[0], x: d[1], z: d[2], nx: d[3], nz: d[4], y: this.terrain(d[1] + d[3], d[2] + d[4]) }))
    this.places = raw.places.map(p => {
      const i = (placesInfo as PlaceInfo[]).find(q => q.id === p.id)!
      const nx = p.nx ?? 0,
        nz = p.nz ?? 1
      return { ...i, x: p.x, z: p.z, nx, nz, g: p.g, len: p.len ?? 0, off: p.off ?? 0, y: this.terrain(p.x + nx * 1.5, p.z + nz * 1.5) }
    })
    ajustar(this)
    azud(this)
    bures(this)
    // hasta aquí se han podido apartar vías
    marcos = new WeakMap()
    macizos(this)
    this.barandas()
  }

  place(id: string) {
    return this.places.find(p => p.id === id)!
  }
  /** Recorrido de las vallas: término municipal según el ICGC, recortado al mapa. Sin él, el rectángulo. */ terme: number[] = []
  private celdas = new Map<number, { s: number[]; dentro: boolean }>()
  /** Si un punto queda dentro de las vallas, con `m` metros contados desde 16 más allá de ellas (que es el borde del mapa donde no hay término). */
  inside(x: number, z: number, m = 0) {
    return this.enMapa(x, z, m) && (!this.terme.length || this.margen(x, z) >= m - 16)
  }
  /** Metros hasta la valla, negativos por fuera; con más de 80 da ±80. */
  margen(x: number, z: number) {
    const T = this.terme,
      C = 40,
      i = Math.floor(x / C),
      j = Math.floor(z / C),
      k = key(i + 512, j + 512)
    let c = this.celdas.get(k)
    if (!c) {
      const cx = (i + 0.5) * C,
        cz = (j + 0.5) * C
      c = { s: [], dentro: inPoly(T, cx, cz) }
      for (let q = 0; q < T.length; q += 2) if (aTramo(T, q, cx, cz) < 80 + C) c.s.push(q)
      this.celdas.set(k, c)
    }
    if (!c.s.length) return c.dentro ? 80 : -80
    let d = 80
    for (const q of c.s) d = Math.min(d, aTramo(T, q, x, z))
    return inPoly(T, x, z) ? d : -d
  }
  /** Punto dentro de las vallas más cercano, a `m` metros de ellas. */
  dentro(x: number, z: number, m: number): [number, number] {
    for (let r = 0; r < 1500; r += 4)
      for (let i = 0; i < 16; i++) {
        const X = x + Math.sin((i / 16) * 6.283) * r,
          Z = z + Math.cos((i / 16) * 6.283) * r
        if (this.inside(X, Z, m) && !this.blocked(X, Z, 0.4, this.terrain(X, Z) + 0.5) && this.water(X, Z) === null) return [X, Z]
      }
    return [x, z]
  }
  /** Dentro del terreno calculado, haya valla o no. */
  enMapa(x: number, z: number, m = 0) {
    return x > this.x0 + m && z > this.z0 + m && x < this.x0 + this.nx * this.s - m && z < this.z0 + this.nz * this.s - m
  }

  /** Altura del terreno, interpolada sobre los mismos triángulos que se dibujan. */
  terrain(x: number, z: number) {
    if (this.fino?.en(x, z)) return this.fino.y(x, z)
    const c = this.canal?.suelo(x, z)
    if (c != null) return c
    const W = this.nx + 1
    const fx = Math.min(Math.max((x - this.x0) / this.s, 0), this.nx - 1e-3),
      fz = Math.min(Math.max((z - this.z0) / this.s, 0), this.nz - 1e-3)
    const i = fx | 0,
      j = fz | 0,
      u = fx - i,
      v = fz - j,
      o = j * W + i,
      h = this.h
    return u + v <= 1
      ? h[o] + (h[o + 1] - h[o]) * u + (h[o + W] - h[o]) * v
      : h[o + W + 1] + (h[o + W] - h[o + W + 1]) * (1 - u) + (h[o + 1] - h[o + W + 1]) * (1 - v)
  }
  classAt(x: number, z: number) {
    const i = Math.round((x - this.x0) / this.s),
      j = Math.round((z - this.z0) / this.s)
    return i < 0 || j < 0 || i > this.nx || j > this.nz ? 0 : this.cls[j * (this.nx + 1) + i]
  }
  slope(x: number, z: number) {
    return Math.hypot(this.terrain(x + 2, z) - this.terrain(x - 2, z), this.terrain(x, z + 2) - this.terrain(x, z - 2)) / 4
  }

  deckAt(x: number, z: number) {
    let best = -1e9,
      punta = -1e9
    for (const d of this.decks.get(key(Math.floor(x / 32) + 200, Math.floor(z / 32) + 200)) ?? []) {
      const dx = d.bx - d.ax,
        dz = d.bz - d.az,
        l2 = dx * dx + dz * dz
      const k = ((x - d.ax) * dx + (z - d.az) * dz) / l2,
        t = Math.min(1, Math.max(0, k))
      if (Math.hypot(x - d.ax - dx * t, z - d.az - dz * t) >= d.hw) continue
      const y = d.ay + (d.by - d.ay) * t
      if (t === k) best = Math.max(best, y)
      else punta = Math.max(punta, y)
    }
    // en una cuesta, el extremo redondo del tramo siguiente haría un escalón: solo cuenta donde no hay otro suelo
    return best < -1e8 || punta > best + 0.6 ? punta : best
  }
  private poolAt(x: number, z: number) {
    for (const p of this.raw.pools) if (Math.abs(p.r[0] - x) < 60 && Math.abs(p.r[1] - z) < 60 && inPoly(p.r, x, z)) return p
    return null
  }
  /** Suelo allanado (recinto de la piscina). */
  llano: (x: number, z: number) => number | null = () => null
  ground(x: number, z: number, y: number) {
    const pool = this.poolAt(x, z)
    if (pool) return pool.h - 1.7
    const flat = this.llano(x, z)
    if (flat !== null) return flat
    const c = this.classAt(x, z),
      t = this.terrain(x, z) + (c === 7 ? 0.08 : 0),
      d = this.deckAt(x, z)
    return d > t - 0.6 && d <= y + 1.3 ? Math.max(d, t) : t
  }
  private waterLevel(x: number, z: number) {
    if (this.fino?.en(x, z)) return this.fino.nivel(x, z)
    if (this.canal?.dentro(x, z)) return AGUA
    const { line, lev } = this.raw.water
    let b = 1e9,
      l = 0
    for (let i = 0; i < lev.length; i++) {
      const d = (line[i * 2] - x) ** 2 + (line[i * 2 + 1] - z) ** 2
      if (d < b) {
        b = d
        l = lev[i]
      }
    }
    return b < 80 * 80 ? l : null
  }
  waterLevelAt = (x: number, z: number) => this.waterLevel(x, z)
  water(x: number, z: number) {
    const pool = this.poolAt(x, z)
    if (pool) return pool.h + 0.1
    if (this.fino?.en(x, z)) {
      const l = this.fino.nivel(x, z)
      return this.fino.y(x, z) < l - 0.04 ? l : null
    }
    const b = this.canal?.borde(x, z) ?? 99
    if (b < 0) return this.terrain(x, z) < AGUA - 0.04 ? AGUA : null
    if (b < 6 || this.classAt(x, z) !== 4) return null
    return this.waterLevel(x, z)
  }

  addSolid(s: Solid) {
    let a = 1e9,
      b = 1e9,
      c = -1e9,
      d = -1e9
    for (let i = 0; i < s.r.length; i += 2) {
      a = Math.min(a, s.r[i])
      c = Math.max(c, s.r[i])
      b = Math.min(b, s.r[i + 1])
      d = Math.max(d, s.r[i + 1])
    }
    for (let i = Math.floor((a - 3) / CELL); i <= Math.floor((c + 3) / CELL); i++)
      for (let j = Math.floor((b - 3) / CELL); j <= Math.floor((d + 3) / CELL); j++) {
        const k = key(i + 512, j + 512)
        let l = this.solids.get(k)
        if (!l) this.solids.set(k, (l = []))
        l.push(s)
      }
  }
  /** Mobiliario suelto (nunca edificios) a menos de r: lo retira de las colisiones y lo devuelve. */
  sueltos(x: number, z: number, r: number, y: number) {
    this.fijos ??= new Set(this.buildings.map(b => b.r))
    const o: Solid[] = []
    for (const s of this.solids.get(key(Math.floor(x / CELL) + 512, Math.floor(z / CELL) + 512)) ?? []) {
      if (this.fijos.has(s.r) || s.top - y > 9 || s.top < y - 1 || o.includes(s)) continue
      const X = s.r.filter((_, i) => !(i % 2)),
        Z = s.r.filter((_, i) => i % 2)
      if (Math.max(...X) - Math.min(...X) < 3.2 && Math.max(...Z) - Math.min(...Z) < 3.2 && pushOut(s.r, x, z, r)) o.push(s)
    }
    for (const [k, l] of this.solids)
      if (o.some(s => l.includes(s)))
        this.solids.set(
          k,
          l.filter(s => !o.includes(s)),
        )
    return o
  }
  private fijos?: Set<number[]>
  /** Superficie plana elevada sobre el terreno. */
  platform(x: number, z: number, hx: number, hz: number, y: number) {
    const d: Deck = { ax: x - hx, ay: y, az: z, bx: x + hx, by: y, bz: z, hw: hz }
    for (let u = Math.floor((x - hx) / 32); u <= Math.floor((x + hx) / 32); u++)
      for (let v = Math.floor((z - hz) / 32); v <= Math.floor((z + hz) / 32); v++) {
        const k = key(u + 200, v + 200)
        let l = this.decks.get(k)
        if (!l) this.decks.set(k, (l = []))
        l.push(d)
      }
  }
  /** Aceras y tarimas: franjas por las que se camina algo por encima del terreno. */
  aceras: { p: number[]; hw: number }[] = []
  /** Piedras de bordillo puestas a mano: extremos de la arista central de arriba, [x, y, z, x, y, z]. */
  piedras: number[][] = []
  strip(p: number[], hw: number) {
    this.aceras.push({ p, hw })
    this.addDeck({ k: 'acera', w: hw * 2 - 0.8, n: '', b: true, g: '', p: new Float32Array(p) })
  }
  enAcera(x: number, z: number) {
    return this.aceras.some(({ p, hw }) => {
      for (let i = 0; i + 5 < p.length; i += 3) {
        const dx = p[i + 3] - p[i],
          dz = p[i + 5] - p[i + 2],
          t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 2]) * dz) / (dx * dx + dz * dz || 1)))
        if (Math.hypot(x - p[i] - dx * t, z - p[i + 2] - dz * t) < hw) return true
      }
      return false
    })
  }
  private addDeck(r: Road) {
    const p = r.p
    for (let i = 0; i + 5 < p.length; i += 3) {
      const d: Deck = { ax: p[i], ay: p[i + 1], az: p[i + 2], bx: p[i + 3], by: p[i + 4], bz: p[i + 5], hw: r.w / 2 + 0.4 }
      const a = Math.floor((Math.min(d.ax, d.bx) - d.hw) / 32),
        b = Math.floor((Math.max(d.ax, d.bx) + d.hw) / 32)
      const c = Math.floor((Math.min(d.az, d.bz) - d.hw) / 32),
        e = Math.floor((Math.max(d.az, d.bz) + d.hw) / 32)
      for (let u = a; u <= b; u++)
        for (let v = c; v <= e; v++) {
          const k = key(u + 200, v + 200)
          let l = this.decks.get(k)
          if (!l) this.decks.set(k, (l = []))
          l.push(d)
        }
    }
  }
  /** Arbustos: no detienen a nadie, pero frenan a los vehículos. [x, z, radio]. */ matas: [number, number, number][] = []
  enMata(x: number, z: number) {
    return this.matas.some(([a, b, r]) => r > 0.4 && Math.abs(a - x) < 2 && Math.abs(b - z) < 2 && Math.hypot(a - x, b - z) < r + 0.7)
  }
  /** Barandillas y pretiles de los puentes, salvo donde los cruza o se les une otra vía. */
  private barandas() {
    for (const r of this.roads) {
      if (!r.b || r.k === 'rail') continue
      const p = r.p,
        hw = r.w / 2 + 0.4
      for (let i = 0; i + 5 < p.length; i += 3) {
        const dx = p[i + 3] - p[i],
          dy = p[i + 4] - p[i + 1],
          dz = p[i + 5] - p[i + 2],
          l = Math.hypot(dx, dz),
          n = Math.max(1, Math.round(l / 2.5)),
          h = l / n / 2
        if (l < 0.05) continue
        for (let k = 0; k < n; k++)
          for (const e of [-1, 1]) {
            const t = (k + 0.5) / n,
              x = p[i] + dx * t + (dz / l) * e * hw,
              y = p[i + 1] + dy * t,
              z = p[i + 2] + dz * t - (dx / l) * e * hw
            if (this.roads.some(q => q !== r && q.k !== 'rail' && cruza(q, x, z, y))) continue
            this.addSolid({ r: boxRing(x, z, 0.12, h, Math.atan2(dx, dz)), bottom: y - 0.8, top: y + 1.1 })
          }
      }
    }
  }
  /** Troncos por celda, aparte de los sólidos: [x, z, radio, altura]. */
  private troncos = new Map<number, number[][]>()
  tronco(x: number, z: number, r: number, top: number) {
    for (let i = Math.floor((x - 2) / CELL); i <= Math.floor((x + 2) / CELL); i++)
      for (let j = Math.floor((z - 2) / CELL); j <= Math.floor((z + 2) / CELL); j++) {
        const k = key(i + 512, j + 512),
          l = this.troncos.get(k)
        l ? l.push([x, z, r, top]) : this.troncos.set(k, [[x, z, r, top]])
      }
  }
  /** Paredes, muros y mobiliario, y también los troncos de los árboles. */
  collide(x: number, z: number, r: number, y: number) {
    const q = this.contra(x, z, r, y)
    for (const [a, b, R, top] of this.troncos.get(key(Math.floor(x / CELL) + 512, Math.floor(z / CELL) + 512)) ?? []) {
      const dx = q.x - a,
        dz = q.z - b,
        d = Math.hypot(dx, dz)
      if (d >= R + r || y > top || y < top - 9) continue
      const k = d > 1e-4 ? (R + r) / d : 0
      q.x = k ? a + dx * k : a + R + r
      q.z = b + dz * k
      q.hit = true
    }
    return q
  }
  /** Igual que `blocked`, sin contar los árboles. */
  tapia(x: number, z: number, r: number, y: number) {
    return this.contra(x, z, r, y).hit
  }
  private contra(x: number, z: number, r: number, y: number) {
    let hit = false
    for (let pass = 0; pass < 2; pass++)
      for (const s of this.solids.get(key(Math.floor(x / CELL) + 512, Math.floor(z / CELL) + 512)) ?? []) {
        if (y > s.top - 0.25 || y < s.bottom) continue
        const q = pushOut(s.r, x, z, r)
        if (q) {
          x = q[0]
          z = q[1]
          hit = true
        }
      }
    return { x, z, hit }
  }
  blocked(x: number, z: number, r: number, y: number) {
    return this.collide(x, z, r, y).hit
  }
  private tramos?: Map<number, { a: number[]; hw: number; pie: boolean }[]>
  /** Metros hasta el borde de la calzada más cercana, contando el tramo entero; negativo si está dentro y 9 si no hay ninguna cerca. */
  calzada(x: number, z: number, conSendas = true) {
    const C = 24,
      k = (v: number) => Math.floor(v / C)
    if (!this.tramos) {
      this.tramos = new Map()
      for (const r of this.roads) {
        if (r.b || /rail|train|fgc/.test(r.k)) continue
        const pie = /footway|path|steps/.test(r.k),
          hw = pie ? 0.9 : r.w / 2,
          p = r.p
        for (let i = 0; i + 5 < p.length; i += 3) {
          const t = { a: [p[i], p[i + 2], p[i + 3], p[i + 5]], hw, pie },
            m = hw + 9
          for (let u = k(Math.min(p[i], p[i + 3]) - m); u <= k(Math.max(p[i], p[i + 3]) + m); u++)
            for (let v = k(Math.min(p[i + 2], p[i + 5]) - m); v <= k(Math.max(p[i + 2], p[i + 5]) + m); v++) {
              const q = key(u + 512, v + 512),
                L = this.tramos.get(q)
              L ? L.push(t) : this.tramos.set(q, [t])
            }
        }
      }
    }
    let b = 9
    for (const { a, hw, pie } of this.tramos.get(key(k(x) + 512, k(z) + 512)) ?? []) {
      if (pie && !conSendas) continue
      const dx = a[2] - a[0],
        dz = a[3] - a[1],
        t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
      b = Math.min(b, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - hw)
    }
    return b
  }
  /** Punto de calzada más cercano para vehículos. */
  nearestRoad(x: number, z: number, kinds = DRIVE) {
    let b = 1e12,
      q: Road | null = null,
      k = 0
    for (const r of this.roads) {
      if (r.b || !kinds.has(r.k)) continue
      const p = r.p,
        [x0, z0, x1, z1] = marco(p)
      if (Math.max(0, x0 - x, x - x1) ** 2 + Math.max(0, z0 - z, z - z1) ** 2 >= b) continue
      for (let i = 0; i + 5 < p.length; i += 3) {
        const d = (p[i] - x) ** 2 + (p[i + 2] - z) ** 2
        if (d < b) {
          b = d
          q = r
          k = i
        }
      }
    }
    if (!q) return { x, z, y: 0, dir: 0, w: 6, n: '', d: Math.sqrt(b) }
    const p = (q as Road).p
    return {
      x: p[k],
      y: p[k + 1],
      z: p[k + 2],
      dir: Math.atan2(p[k + 3] - p[k], p[k + 5] - p[k + 2]),
      w: (q as Road).w,
      n: (q as Road).n,
      d: Math.sqrt(b),
    }
  }
}

export const DRIVE = new Set([
  'primary',
  'tertiary',
  'residential',
  'unclassified',
  'service',
  'living_street',
  'primary_link',
  'tertiary_link',
])

let marcos = new WeakMap<Float32Array, [number, number, number, number]>()
/** Rectángulo que ocupa el trazado de una vía: evita recorrer entera la que queda lejos. */
function marco(p: Float32Array) {
  let m = marcos.get(p)
  if (!m) {
    m = [1e9, 1e9, -1e9, -1e9]
    for (let i = 0; i < p.length; i += 3) {
      m[0] = Math.min(m[0], p[i])
      m[1] = Math.min(m[1], p[i + 2])
      m[2] = Math.max(m[2], p[i])
      m[3] = Math.max(m[3], p[i + 2])
    }
    marcos.set(p, m)
  }
  return m
}
/** Si la vía pasa a menos de media calzada de un tramo de baranda y a su misma altura. */
function cruza(q: Road, x: number, z: number, y0: number) {
  const p = q.p,
    [x0, z0, x1, z1] = marco(p),
    a = q.w / 2 + 0.7
  if (x < x0 - a || x > x1 + a || z < z0 - a || z > z1 + a) return false
  for (let i = 0; i + 5 < p.length; i += 3) {
    const dx = p[i + 3] - p[i],
      dz = p[i + 5] - p[i + 2],
      t = Math.min(1, Math.max(0, ((x - p[i]) * dx + (z - p[i + 2]) * dz) / (dx * dx + dz * dz || 1))),
      y = p[i + 1] + (p[i + 4] - p[i + 1]) * t
    if (Math.abs(y - y0) < 2 && Math.hypot(x - p[i] - dx * t, z - p[i + 2] - dz * t) < a) return true
  }
  return false
}
/** Distancia de un punto al lado que empieza en el índice `q` de un polígono cerrado. */
function aTramo(T: number[], q: number, x: number, z: number) {
  const n = T.length,
    ax = T[q],
    az = T[q + 1],
    dx = T[(q + 2) % n] - ax,
    dz = T[(q + 3) % n] - az,
    t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - ax - dx * t, z - az - dz * t)
}
export function inPoly(r: number[], x: number, z: number) {
  let c = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c
  return c
}
/** Empuja un círculo fuera de un polígono; devuelve null si no se tocan. */
export function pushOut(r: number[], x: number, z: number, rad: number): [number, number] | null {
  let b = 1e12,
    bx = 0,
    bz = 0
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const dx = r[i] - r[j],
      dz = r[i + 1] - r[j + 1],
      l = dx * dx + dz * dz || 1e-9
    const t = Math.min(1, Math.max(0, ((x - r[j]) * dx + (z - r[j + 1]) * dz) / l)),
      px = r[j] + dx * t,
      pz = r[j + 1] + dz * t
    const d = (px - x) ** 2 + (pz - z) ** 2
    if (d < b) {
      b = d
      bx = px
      bz = pz
    }
  }
  const ins = inPoly(r, x, z),
    d = Math.sqrt(b)
  if (!ins && d >= rad) return null
  if (d < 1e-5) return [x + rad, z]
  const k = ins ? -(rad + d) / d : (rad - d) / d
  return [x + (x - bx) * k, z + (z - bz) * k]
}
export const boxRing = (x: number, z: number, hx: number, hz: number, a = 0) => {
  const c = Math.cos(a),
    s = Math.sin(a)
  return [
    [-hx, -hz],
    [hx, -hz],
    [hx, hz],
    [-hx, hz],
  ].flatMap(([u, v]) => [x + u * c + v * s, z - u * s + v * c])
}
/** Pseudoaleatorio determinista: el mismo pueblo para todo el mundo. */
export const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}
