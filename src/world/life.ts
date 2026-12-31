/** Vecinos, tráfico, coches aparcados, policía y tren. Todo vive solo cerca del jugador. */
import { nombra } from '../audio/voces'
import type { FIJOS } from '../places/suelo'
import type { Bulto } from './tapados'
import * as THREE from 'three'
import { WorldMap, Road, rnd } from './map'
import { human, Figure, preparaUniformes, quien } from '../player/people'
import { Lejanos, type Lejano } from '../vehicles/lejanos'
import { Vehicle, CAR_COLORS, corriente, modelo, rodado } from '../vehicles/vehicle'
import { Geo, flat } from './geo'
import { chapa, CROMO } from '../vehicles/cars'
import type { Seat } from '../places/exterior'
import { Scenes } from './scenes'
import { Perro, RAZAS } from './perro'
import { drones, fuerza, type Unidad } from '../systems/busqueda'
import { enCurva, mutuo, cede, enPaso, frenada, ocupa, type Paso } from '../systems/trafico'
import { agente, Control, Dron, PINTA, vista } from './refuerzos'

export const POSTURA = { moto: 'moto', bici: 'cycle', patin: 'patin' } as const
export interface Ped {
  a: Figure
  name: string
  road: Road
  i: number
  dir: 1 | -1
  side: number
  x: number
  y: number
  z: number
  yaw: number
  stop: number
  v: number
  seat?: Seat
  /** Segundos que lleva huyendo del jugador. */ huye?: number
  /** Encarado con el jugador: segundos que le dura el enfado, hasta el próximo golpe y de brazo en alto. */
  encara?: { t: number; pega: number; brazo: number }
  /** Paso que está cruzando, hacia qué lado y segundos de espera. */ cruza?: { p: Paso; s: 1 | -1; t: number; ya: boolean }
  /** Segundos hasta poder cruzar otra vez. */ calma?: number
}
export class Graph {
  adj: { to: number; w: number; hw: number }[][]
  constructor(public map: WorldMap) {
    this.adj = map.raw.nodes.map(() => [])
    for (const [a, b, o, w] of map.raw.edges) {
      if (![a, b].every(i => map.inside(map.raw.nodes[i][0], map.raw.nodes[i][1], 34))) continue
      const l = Math.hypot(map.raw.nodes[a][0] - map.raw.nodes[b][0], map.raw.nodes[a][1] - map.raw.nodes[b][1])
      if (o >= 0) this.adj[a].push({ to: b, w: l, hw: w })
      if (o <= 0) this.adj[b].push({ to: a, w: l, hw: w })
    }
  }
  pos(i: number) {
    return this.map.raw.nodes[i]
  }
  nearest(x: number, z: number, out = true) {
    let b = 1e12,
      r = 0
    this.map.raw.nodes.forEach((n, i) => {
      if (out && !this.adj[i].length) return
      const d = (n[0] - x) ** 2 + (n[1] - z) ** 2
      if (d < b) {
        b = d
        r = i
      }
    })
    return r
  }
  /** A* sobre la red viaria. */
  path(from: number, to: number) {
    const g = new Map([[from, 0]]),
      prev = new Map<number, number>(),
      open = [[0, from]],
      T = this.pos(to),
      closed = new Set<number>()
    let n = 0
    while (open.length && n++ < 2500) {
      let k = 0
      for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i
      const [, c] = open.splice(k, 1)[0]
      if (c === to) {
        const p = [c]
        let q = c
        while (prev.has(q)) p.unshift((q = prev.get(q)!))
        return p
      }
      if (closed.has(c)) continue
      closed.add(c)
      for (const e of this.adj[c]) {
        const d = g.get(c)! + e.w
        if (d < (g.get(e.to) ?? 1e12)) {
          g.set(e.to, d)
          prev.set(e.to, c)
          const P = this.pos(e.to)
          open.push([d + Math.hypot(P[0] - T[0], P[1] - T[1]), e.to])
        }
      }
    }
    return [from]
  }
}
interface Driver {
  v: Vehicle
  from: number
  to: number
  hw: number
  route: number[]
  stuck: number
  cop: boolean
  re: number
  esq?: number
  honk: number
  rider?: Figure
  /** Patrulla: qué es, si te ve, dónde busca y cuánta gente ha bajado. */ u?: Unidad
  ve?: boolean
  ojo?: number
  busca?: [number, number]
  bajan?: number
  /** Dónde estaba y hace cuánto, para saber si avanza. */ hito?: [number, number, number]
  /** Punto de calzada al que volver si se ha salido. */ vuelta?: [number, number] | null
  /** Relevada: segundos que lleva marchándose para dejar sitio a la siguiente. */ marcha?: number
  /** Segundos cediendo el paso, y si es en un cruce o en un paso de peatones. */ cede?: number
  cedio?: number
  /** Destino de una ambulancia. */ aviso?: { x: number; z: number; t: number; llega: () => void; fin?: boolean }
}
type Fijo = (typeof FIJOS)[number]
/** Parte de las plazas en fila que están ocupadas. */
const LLENO = 0.82
export class Life {
  group = new THREE.Group()
  peds: Ped[] = []
  cars: Driver[] = []
  parked: Vehicle[] = []
  cops: Driver[] = []
  /** Autobús de línea: lo mueve autobus.ts. */ linea: Vehicle[] = []
  graph: Graph
  officers: {
    a: Figure
    x: number
    y: number
    z: number
    yaw: number
    home: Driver
    ve?: boolean
    ojo?: number
    busca?: [number, number]
    /** Segundos volviendo al coche. */ vuelve?: number
  }[] = []
  drones: Dron[] = []
  /** Perros y quién los pasea. `solo`: segundos sin su dueño, que puede estar en el suelo. */ perros = new Map<
    Ped,
    { p: Perro; mano: THREE.Object3D; solo: number }
  >()
  /** Segundos desde que una patrulla pasó cerca. */ ronda = 60
  /** Pasos de peatones con alguien cruzando o esperando. */ private ocupados = new Set<Paso>()
  control: Control | null = null
  /** Estrellas de la persecución en curso. */ nivel = 0
  /** Último lugar donde te vieron y segundos desde entonces. */ ultima: [number, number] | null = null
  perdido = 0
  /** Segundos desde que alguien te vio de verdad. */ ojos = 99
  sitters: { a: Figure; s: Seat; name: string }[] = []
  /** Personas de pie en la puerta de un bar: se descuentan de los peatones. */ corro = 0
  /** Local con la terraza llena a esta hora. */ lleno = ''
  private walk: Road[]
  private slots: {
    x: number
    z: number
    yaw: number
    id: number
    used: Vehicle | null
    gone: boolean
    dos?: string
    fijo?: Fijo
    fila?: boolean
    llena?: boolean
  }[] = []
  /** Los de las filas que quedan lejos: formas sencillas, todas en una o dos llamadas. */ private lejanos = new Lejanos()
  /** Dónde estabas en la última cuenta, para adelantarse si vas deprisa. */ private antes: [number, number] = [0, 0]
  private tick = 0
  train: Train
  scenes: Scenes
  onHonk: () => void = () => {}
  constructor(
    private map: WorldMap,
    private seats: Seat[],
    bins: { x: number; z: number; nx: number; nz: number }[] = [],
  ) {
    this.scenes = new Scenes(map, bins, seats)
    this.group.add(this.scenes.group)
    this.graph = new Graph(map)
    this.walk = map.roads.filter(
      r => !r.b && ['residential', 'living_street', 'pedestrian', 'tertiary', 'footway', 'unclassified'].includes(r.k) && r.p.length > 9,
    )
    this.train = new Train(map)
    this.group.add(this.train.group)
    this.aparcabicis()
    for (const q of map.filas) this.slots.push({ ...q, id: 7000 + this.slots.length, used: null, gone: false, fila: true })
    this.makeSlots()
    this.group.add(this.lejanos.group)
  }
  /** Aparcabicis y motos junto a los sitios más frecuentados. */
  private aparcabicis() {
    const m = this.map,
      g = new Geo(),
      barra = (x: number, z: number, y: number, yaw: number) => {
        const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)
        g.layer = CROMO
        g.add(
          new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(
              [
                [0, 0, -0.32],
                [0, 0.68, -0.32],
                [0, 0.78, -0.22],
                [0, 0.78, 0.22],
                [0, 0.68, 0.32],
                [0, 0, 0.32],
              ].map(p => new THREE.Vector3(...p)),
              false,
              'catmullrom',
              0.2,
            ),
            14,
            0.024,
            6,
          ),
          '#a9aeb2',
          M,
        )
      }
    for (const [lloc, ids] of [
      ['piscina', ['mtb', 'patin', 'electrica']],
      ['lacova', ['patin', 'vespa']],
      ['jackpot', ['sh', 'mtb']],
      ['renfe', ['electrica', 'patin', 'carretera']],
      ['ajuntament', ['patin', 'electrica']],
      ['bonarea', ['mtb', 'sh']],
      ['fgc', ['mtb', 'patin']],
      ['cafebures', ['senda', 'carretera']],
      ['taller', ['naked', 'senda']],
      ['hostalnou', ['vespa', 'patin']],
    ] as const) {
      const p = m.place(lloc),
        n = ids.length
      let ok = false
      for (const d of [1.3, 2.2, 3.4, 5, 7, 9]) {
        for (const u of [3, -3, 4.5, -4.5, 6, -6, 8, -8, 11, -11, 14, -14]) {
          const at = (i: number) => [
              p.x + p.nx * d + p.nz * (u + (i - (n - 1) / 2) * 1),
              p.z + p.nz * d - p.nx * (u + (i - (n - 1) / 2) * 1),
            ],
            yaw = Math.atan2(p.nx, p.nz)
          if (
            !ids.every((_, i) => {
              const [x, z] = at(i),
                y = m.terrain(x, z),
                r = m.nearestRoad(x, z)
              return (
                Math.abs(y - p.y) < 1.6 &&
                m.slope(x, z) < 0.2 &&
                r.d > r.w / 2 + 0.55 &&
                ![0.8, 0, -0.8].some(t => m.blocked(x + p.nx * t, z + p.nz * t, 0.3, y + 0.4)) &&
                m.water(x, z) === null &&
                !this.seats.some(s => Math.hypot(s.x - x, s.z - z) < 1.7) &&
                !m.places.some(q => Math.hypot(q.x + q.nx - x, q.z + q.nz - z) < 1.5) &&
                !m.doors.some(q => Math.hypot(q.x + q.nx * 0.8 - x, q.z + q.nz * 0.8 - z) < 1.1)
              )
            })
          )
            continue
          ids.forEach((id, i) => {
            const [x, z] = at(i)
            this.slots.push({ x, z, yaw, id: 9000 + this.slots.length, used: null, gone: false, dos: id })
            if (modelo(id).tipo === 'bici') barra(x + p.nz * 0.38, z - p.nx * 0.38, m.ground(x, z, 1e4), yaw)
          })
          ok = true
          break
        }
        if (ok) break
      }
    }
    const q = new THREE.Mesh(g.build(), chapa)
    q.castShadow = true
    this.group.add(q)
  }
  private makeSlots() {
    const m = this.map
    for (const r of m.roads) {
      if (r.b || !['residential', 'tertiary', 'service', 'living_street', 'unclassified'].includes(r.k)) continue
      let s = 0
      for (let i = 3; i + 3 < r.p.length; i += 3) {
        s += 5
        if (s < 17) continue
        const x = r.p[i],
          z = r.p[i + 2],
          dx = r.p[i + 3] - x,
          dz = r.p[i + 5] - z,
          l = Math.hypot(dx, dz) || 1,
          id = this.slots.length,
          sd = rnd(id + 7) > 0.5 ? 1 : -1,
          o = r.w / 2 + 0.95,
          px = x - (dz / l) * sd * o,
          pz = z + (dx / l) * sd * o
        if (
          m.classAt(px, pz) === 4 ||
          m.slope(px, pz) > 0.35 ||
          [2, 0, -2].some(t => m.blocked(px + (dx / l) * t, pz + (dz / l) * t, 1, m.terrain(px, pz) + 0.5)) ||
          this.near(px, pz, 2.6) ||
          m.enAcera(px, pz) ||
          // junto a un cruce taparía la calle que sale
          [2.4, 0, -2.4].some(t => m.calzada(px + (dx / l) * t, pz + (dz / l) * t, false) < 0.45)
        )
          continue
        s = 0
        this.slots.push({ x: px, z: pz, yaw: Math.atan2(dx, dz) + (sd > 0 ? 0 : Math.PI), id, used: null, gone: false })
      }
    }
  }
  private near(x: number, z: number, d: number) {
    return (
      this.map.places.some(p => Math.hypot(p.x - x, p.z - z) < d + 1.5) ||
      this.seats.some(s => Math.hypot(s.x - x, s.z - z) < d) ||
      this.slots.some(s => Math.abs(s.x - x) < 6 && Math.hypot(s.x - x, s.z - z) < 5.6)
    )
  }
  /** Reserva una plaza para un vehículo concreto. */
  fija(q: Fijo) {
    this.despeja(q.x, q.z, 6.5)
    this.slots.push({ x: q.x, z: q.z, yaw: q.yaw, id: 9500 + this.slots.length, used: null, gone: false, fijo: q })
  }
  /** Deja libre un rincón: ahí no aparcan coches corrientes. */
  despeja(x: number, z: number, r: number) {
    this.slots = this.slots.filter(s => {
      if (Math.hypot(s.x - x, s.z - z) > r) return true
      if (s.used) {
        s.used.root.removeFromParent()
        this.parked = this.parked.filter(q => q !== s.used)
      }
      return false
    })
  }
  /** Un coche robado o comprado deja de pertenecer a su plaza. */
  release(v: Vehicle) {
    for (const s of this.slots)
      if (s.used === v) {
        s.used = null
        s.gone = true
      }
    this.parked = this.parked.filter(q => q !== v)
    const c = this.cars.find(q => q.v === v)
    if (c) this.cars = this.cars.filter(q => q !== c)
    return !!c
  }
  /** Todo lo que se mueve y puede quedar tapado por un edificio. */
  bultos(mio: Vehicle | null): Bulto[] {
    const L: Bulto[] = []
    for (const v of this.all()) if (v !== mio) L.push({ root: v.root, x: v.x, y: v.y, z: v.z, r: v.m.len / 2 + 2.5, h: v.m.h + 0.3 })
    for (const p of [...this.peds, ...this.scenes.actors]) L.push({ root: p.a.root, x: p.x, y: p.y, z: p.z, r: 1.4, h: 2 })
    for (const s of this.sitters) L.push({ root: s.a.root, x: s.s.x, y: s.s.y, z: s.s.z, r: 0.8, h: 1.6 })
    for (const { p } of this.perros.values()) L.push({ root: p.root, x: p.x, y: p.y, z: p.z, r: 2, h: 1.2 })
    return L
  }
  all(): Vehicle[] {
    return [
      ...this.parked,
      ...this.cars.map(c => c.v),
      ...this.cops.map(c => c.v),
      ...this.linea,
      ...(this.control ? [this.control.v] : []),
    ]
  }
  update(dt: number, x: number, z: number, y: number, extra: Vehicle[], quality: number, hour: number, busy = false) {
    this.scenes.update(dt, x, z, quality, hour, busy)
    this.tick -= dt
    if (this.tick <= 0) {
      this.tick = 0.4
      this.population(x, z, quality, hour)
    }
    const all = [...this.all(), ...extra]
    this.ocupados.clear()
    const aPie = !extra.some(v => v.driven && Math.hypot(v.x - x, v.z - z) < 2)
    for (const p of this.map.pasos) if ((aPie && ocupa(p, x, z)) || this.peds.some(q => q.cruza?.p === p)) this.ocupados.add(p)
    for (const p of this.peds) this.ped(p, dt, x, z, all)
    this.pasea(dt)
    for (const s of this.sitters) s.a.update(dt)
    for (const c of this.cars) this.drive(c, dt, x, z, all)
    this.train.update(dt, x, z)
    void y
  }
  /** Cómo se ve de lejos el coche de una plaza: el mismo modelo y color que tendrá de cerca. */
  private lejano(s: { x: number; z: number; yaw: number; id: number }): Lejano {
    const m = corriente(rnd(s.id * 9.1)),
      f = m.f!,
      dx = Math.sin(s.yaw) * 1.2,
      dz = Math.cos(s.yaw) * 1.2,
      a = this.map.ground(s.x + dx, s.z + dz, 1e4),
      b = this.map.ground(s.x - dx, s.z - dz, 1e4)
    return {
      x: s.x,
      y: (a + b) / 2,
      z: s.z,
      yaw: s.yaw,
      cabeceo: Math.atan2(a - b, 2.4),
      van: !!m.van,
      L: f.L,
      W: f.W,
      H: f.H,
      color: CAR_COLORS[Math.floor(rnd(s.id * 5.3) * CAR_COLORS.length)],
    }
  }
  private population(x: number, z: number, quality: number, hour: number) {
    const dist = (c: Driver) => Math.hypot(c.v.x - x, c.v.z - z),
      night = hour < 6 || hour > 23,
      nP = this.nivel > 3 ? 2 : night ? 3 : quality > 1 ? 10 : quality > 0 ? 7 : 4,
      // con los Mossos o el ejército en la calle, el tráfico se retira
      nC = this.nivel > 3 ? 0 : night ? 2 : quality > 1 ? 9 : quality > 0 ? (this.corro ? 2 : 6) : this.corro ? 1 : 4
    const llena = this.lleno && this.nivel < 4 && this.seats.some(s => s.place === this.lleno && Math.hypot(s.x - x, s.z - z) < 60),
      caben = Math.max(1, nP - this.corro - (llena ? 4 : 0))
    this.peds = this.peds.filter(p => {
      if (Math.hypot(p.x - x, p.z - z) < (this.nivel > 3 ? 45 : 120)) return true
      p.a.dispose()
      return false
    })
    for (let t = 0; t < 6 && this.peds.length < caben; t++) {
      const r = this.walk[Math.floor(Math.random() * this.walk.length)],
        i = Math.floor(Math.random() * (r.p.length / 3 - 1)),
        px = r.p[i * 3],
        pz = r.p[i * 3 + 2],
        d = Math.hypot(px - x, pz - z)
      if (d > 110 || (d < 38 && this.peds.length > 2)) {
        let q = 0
        for (const w of this.walk) {
          const k = Math.floor(rnd(performance.now() + q++) * (w.p.length / 3 - 1)),
            D = Math.hypot(w.p[k * 3] - x, w.p[k * 3 + 2] - z)
          if (D > 35 && D < 105 && Math.random() < 0.3) {
            this.addPed(w, k)
            break
          }
        }
      } else this.addPed(r, i)
    }
    // el coche de verdad solo hace falta cerca; más si te acercas deprisa
    const cerca = (quality > 1 ? 24 : 13) + Math.min(40, Math.hypot(x - this.antes[0], z - this.antes[1]) * 2.5),
      hasta = quality > 1 ? 210 : quality ? 110 : 90,
      lejos: Lejano[] = []
    this.antes = [x, z]
    for (const s of this.slots) {
      const d = Math.hypot(s.x - x, s.z - z)
      if (s.fila) {
        const v = s.used
        // si nadie lo ha tocado, vuelve a la forma sencilla
        if (v && d > cerca + 5 && (d > 135 || (!v.bollos.length && Math.hypot(v.x - s.x, v.z - s.z) < 0.3))) {
          v.root.removeFromParent()
          this.parked = this.parked.filter(q => q !== v)
          s.used = null
        }
        if (d > 300) s.gone = false
        if (!s.used && !s.gone && d >= cerca && d < hasta && rnd(s.id * 3.7) < LLENO) lejos.push(this.lejano(s))
        if (d >= cerca) continue
      }
      if (d < 105 && !s.used && !s.gone && (s.dos || s.fijo || s.llena || rnd(s.id * 3.7) < (s.fila ? LLENO : 0.62))) {
        const F = s.fijo,
          m = F
            ? modelo(F.modelo)
            : s.dos
              ? modelo(s.dos)
              : !s.fila && rnd(s.id * 2.9) < 0.13
                ? rodado(rnd(s.id * 9.1) * 0.5)
                : corriente(rnd(s.id * 9.1)),
          v = new Vehicle(m, F?.color ?? CAR_COLORS[Math.floor(rnd(s.id * 5.3) * CAR_COLORS.length)], F?.texto)
        v.cerrado = !!F
        v.fuel = 15 + rnd(s.id) * 45
        v.health = 70 + rnd(s.id + 9) * 30
        v.set(s.x, s.z, s.yaw, this.map)
        s.used = v
        this.parked.push(v)
        this.group.add(v.root)
      } else if (d > 135) {
        if (s.used) {
          s.used.root.removeFromParent()
          this.parked = this.parked.filter(q => q !== s.used)
          s.used = null
        }
        if (d > 300) s.gone = false
      }
    }
    this.lejanos.pon(lejos)
    this.cars = this.cars.filter(c => {
      if (Math.hypot(c.v.x - x, c.v.z - z) < (this.nivel > 3 ? 55 : 260) && c.stuck < 12) return true
      c.rider?.dispose()
      c.v.root.removeFromParent()
      return false
    })
    // de vez en cuando una patrulla pasa cerca de donde estás
    const pat = this.cars.find(c => c.cop)
    this.ronda = pat && Math.hypot(pat.v.x - x, pat.v.z - z) < 45 ? 0 : this.ronda + 0.4
    let toca = false
    if (this.ronda > 75 && nC && !this.nivel) {
      if (pat) {
        pat.route = this.graph.path(pat.to, this.graph.nearest(x, z)).slice(1)
        this.ronda = 35
      } else {
        toca = true
        // ocupa el lugar del coche más lejano, para no sumar otro
        const lejos = this.cars.length < nC ? undefined : this.cars.filter(c => !c.aviso).sort((a, b) => dist(b) - dist(a))[0]
        if (lejos && dist(lejos) > 90) {
          lejos.rider?.dispose()
          lejos.v.root.removeFromParent()
          this.cars = this.cars.filter(c => c !== lejos)
        }
      }
    }
    if (this.cars.length < nC) {
      const n = this.map.raw.nodes
      for (let t = 0; t < 40; t++) {
        const i = Math.floor(Math.random() * n.length),
          d = Math.hypot(n[i][0] - x, n[i][1] - z)
        if (d < 110 || d > 230 || !this.graph.adj[i].length) continue
        const c = this.spawn(i, !pat && (toca || Math.random() < 0.3), night ? 0.1 : 0.4)
        if (c) this.cars.push(c)
        if (c?.cop && toca) c.route = this.graph.path(c.to, this.graph.nearest(x, z)).slice(1)
        break
      }
    }
    for (const s of this.sitters)
      if (Math.hypot(s.s.x - x, s.s.z - z) > (this.nivel > 3 ? 25 : 75)) {
        s.a.dispose()
        s.s.taken = false
      }
    this.sitters = this.sitters.filter(s => s.s.taken)
    const L = [...this.seats.entries()],
      lleno = (s: Seat) => !!llena && s.place === this.lleno
    // la terraza llena se sienta primero, para que no le quiten el sitio las demás
    if (llena) L.sort((a, b) => +lleno(b[1]) - +lleno(a[1]))
    if (!night)
      for (const [i, s] of L)
        if (
          !s.taken &&
          this.sitters.length <
            (this.nivel > 3 ? 2 : lleno(s) ? (quality > 0 ? 14 : 7) : (quality > 0 ? 9 : 4) - (this.corro ? (quality > 1 ? 3 : 7) : 0)) &&
          (lleno(s) || rnd(i * 7.7) < 0.5) &&
          Math.hypot(s.x - x, s.z - z) < 60
        ) {
          let n = i * 13.1
          const a = human('adult', () => rnd((n += 1.3)))
          if (lleno(s) && 'cerca' in a) a.cerca = 6
          a.pose = 'sit'
          a.root.position.set(s.x, s.y, s.z)
          a.root.rotation.y = s.yaw
          this.group.add(a.root)
          s.taken = true
          this.sitters.push({ a, s, name: nombra(quien(a), rnd(i * 3.3)) })
        }
  }
  private addPed(road: Road, i: number) {
    const a = human(Math.random() < 0.06 ? 'courier' : Math.random() < 0.05 ? 'gardener' : 'adult', Math.random),
      side = road.w > 3 ? (Math.random() < 0.5 ? 1 : -1) * (road.w / 2 + 0.5) : 0
    const p: Ped = {
      a,
      name: nombra(quien(a), Math.random()),
      road,
      i,
      dir: Math.random() < 0.5 ? 1 : -1,
      side,
      x: road.p[i * 3],
      y: 0,
      z: road.p[i * 3 + 2],
      yaw: 0,
      stop: 0,
      v: 1.1 + Math.random() * 0.5,
    }
    const t = this.target(p)
    p.x = t[0]
    p.z = t[1]
    p.y = this.map.ground(p.x, p.z, 1e4)
    this.group.add(a.root)
    this.peds.push(p)
    // uno de cada tres paseos va con perro, sin que coincidan más de dos
    if (this.perros.size < 2 && Math.random() < 0.35) {
      const q = new Perro(Math.floor(Math.random() * RAZAS.length)),
        mano = new THREE.Object3D()
      q.pon(p.x, p.z, 0)
      a.hold(mano)
      p.v = Math.min(p.v, 1.25)
      this.group.add(q.root)
      this.perros.set(p, { p: q, mano, solo: 0 })
    }
  }
  /** Los perros siguen a su dueño y, cuando se paran a oler, el dueño espera. */
  private pasea(dt: number) {
    const m = new THREE.Vector3()
    for (const [d, q] of this.perros) {
      const esta = this.peds.includes(d)
      q.solo = esta ? 0 : q.solo + dt
      if (q.solo > 25 || !d.a.root.parent) {
        q.p.dispose()
        this.perros.delete(d)
        continue
      }
      d.a.root.updateMatrixWorld()
      q.mano.getWorldPosition(m)
      // `hold` deja el objeto colgando un palmo por encima de la mano
      if (esta) m.y -= 0.28
      else m.y = d.y + 0.2
      q.p.update(dt, d, m, this.map, !esta || d.stop > 0 || !!(d.cruza && !d.cruza.ya))
    }
  }
  private target(p: Ped) {
    const q = p.road.p,
      n = q.length / 3,
      i = Math.max(0, Math.min(n - 1, p.i)),
      a = Math.max(0, i - 1),
      b = Math.min(n - 1, i + 1),
      dx = q[b * 3] - q[a * 3],
      dz = q[b * 3 + 2] - q[a * 3 + 2],
      l = Math.hypot(dx, dz) || 1
    return [q[i * 3] - (dz / l) * p.side, q[i * 3 + 2] + (dx / l) * p.side]
  }
  private ped(p: Ped, dt: number, x: number, z: number, cars: Vehicle[]) {
    let sp = p.v
    const d = Math.hypot(p.x - x, p.z - z)
    if (p.encara) {
      p.cruza = undefined
      p.yaw = Math.atan2(x - p.x, z - p.z)
      sp = p.encara.brazo > 0 || d < 1.15 ? 0 : 3.4
      const q = this.map.collide(p.x + Math.sin(p.yaw) * sp * dt, p.z + Math.cos(p.yaw) * sp * dt, 0.3, p.y + 0.4)
      p.x = q.x
      p.z = q.z
      p.a.pose = p.encara.brazo > 0 ? 'golpea' : sp ? 'run' : 'talk'
    } else if (p.stop > 0) {
      p.stop -= dt
      sp = 0
      p.a.pose = 'talk'
      p.yaw = Math.atan2(x - p.x, z - p.z)
    } else if (this.cruza(p, dt, cars)) {
      sp = p.cruza!.ya ? 1.5 : 0
    } else if (!p.huye && (this.perros.get(p)?.p.huele ?? 0) > 0) {
      sp = 0
      p.a.pose = 'idle'
    } else {
      const [tx, tz] = this.target(p)
      let dx = tx - p.x,
        dz = tz - p.z
      const l = Math.hypot(dx, dz)
      if (l < 0.7) {
        p.i += p.dir
        if (p.i < 0 || p.i >= p.road.p.length / 3) {
          p.dir = -p.dir as 1 | -1
          p.i += p.dir * 2
        }
      }
      for (const c of cars)
        if (Math.abs(c.v) > 3 && Math.hypot(c.x - p.x, c.z - p.z) < 9) {
          const s = Math.sign((p.x - c.x) * c.dir[1] - (p.z - c.z) * c.dir[0]) || 1
          dx = c.dir[1] * s * 5
          dz = -c.dir[0] * s * 5
          sp = 4.5
        }
      if (p.huye) {
        p.huye = Math.max(0, p.huye - dt)
        dx = p.x - x
        dz = p.z - z
        sp = 4.4
      }
      const a = Math.atan2(dx, dz)
      let e = a - p.yaw
      e = Math.atan2(Math.sin(e), Math.cos(e))
      p.yaw += e * Math.min(1, dt * 8)
      const nx = p.x + Math.sin(p.yaw) * sp * dt,
        nz = p.z + Math.cos(p.yaw) * sp * dt,
        q = this.map.collide(nx, nz, 0.3, p.y + 0.4)
      p.x = q.x
      p.z = q.z
      if (q.hit && Math.random() < dt * 1.5) {
        p.i = Math.max(0, Math.min(p.road.p.length / 3 - 1, p.i + p.dir))
      }
      p.a.pose = 'walk'
    }
    p.y = this.map.ground(p.x, p.z, p.y)
    p.a.root.position.set(p.x, p.y, p.z)
    p.a.root.rotation.y = p.yaw
    p.a.update(dt, sp)
  }
  /** Cruce por un paso de peatones: espera a que paren y pasa al otro lado. Devuelve si lo está haciendo. */
  private cruza(p: Ped, dt: number, cars: Vehicle[]) {
    p.calma = Math.max(0, (p.calma ?? 4) - dt)
    if (p.huye) p.cruza = undefined
    if (!p.cruza) {
      if (p.calma || p.huye || !p.side) return false
      for (const q of this.map.pasos) {
        if (Math.abs(q.x - p.x) > 9 || Math.abs(q.z - p.z) > 9) continue
        const { a, b } = enPaso(q, p.x, p.z)
        if (Math.abs(b) > 1.2 || Math.abs(a) < q.l * 0.6 || Math.abs(a) > q.l + 2.6) continue
        p.calma = 20
        // el paso tiene que atravesar la calle por la que camina
        const k = Math.max(0, Math.min(p.road.p.length / 3 - 1, p.i)) * 3
        if (Math.hypot(p.road.p[k] - q.x, p.road.p[k + 2] - q.z) > 7 || Math.random() < 0.35) return false
        p.cruza = { p: q, s: a > 0 ? -1 : 1, t: 0, ya: false }
        break
      }
      if (!p.cruza) return false
    }
    const c = p.cruza,
      q = c.p,
      { a } = enPaso(q, p.x, p.z)
    c.t += dt
    if (!c.ya) {
      p.a.pose = 'idle'
      p.yaw = Math.atan2(q.nx * c.s, q.nz * c.s)
      const viene = cars.some(v => {
        const d = Math.hypot(v.x - q.x, v.z - q.z)
        return Math.abs(v.v) > 1.2 && d < 17 && (q.x - v.x) * v.dir[0] + (q.z - v.z) * v.dir[1] > 0
      })
      if (c.t > 0.8 && !viene) c.ya = true
      // si no hay manera, sigue por su acera
      else if (c.t > 14) p.cruza = undefined
      return !!p.cruza
    }
    const tx = q.x + q.nx * c.s * (q.l + 1.2) - p.x,
      tz = q.z + q.nz * c.s * (q.l + 1.2) - p.z
    p.yaw = Math.atan2(tx, tz)
    p.a.pose = 'walk'
    const n = this.map.collide(p.x + Math.sin(p.yaw) * 1.5 * dt, p.z + Math.cos(p.yaw) * 1.5 * dt, 0.3, p.y + 0.4)
    p.x = n.x
    p.z = n.z
    if (a * c.s > q.l + 0.9 || c.t > 25) {
      p.cruza = undefined
      p.side = -p.side
      p.calma = 45
      return false
    }
    return true
  }
  /** Ambulancia por la red de calles hasta un herido. */
  ambulancia(x: number, z: number, llega: () => void) {
    const N = this.map.raw.nodes,
      fin = this.graph.nearest(x, z, false),
      L = N.map((p, i) => ({ i, d: Math.hypot(p[0] - x, p[1] - z) }))
        .filter(
          q =>
            q.d > 60 &&
            q.d < 130 &&
            this.graph.adj[q.i].length &&
            this.cars.every(c => Math.hypot(c.v.x - N[q.i][0], c.v.z - N[q.i][1]) > 9),
        )
        .sort(() => Math.random() - 0.5)
    // de unas cuantas salidas, la de menos camino: en un rodeo largo se perdería de vista
    const rutas = L.slice(0, 12)
      .map(q => this.graph.path(q.i, fin))
      .filter(r => r.length > 1 && r[r.length - 1] === fin)
      .map(r => ({ r, m: r.reduce((t, n, i) => (i ? t + Math.hypot(N[n][0] - N[r[i - 1]][0], N[n][1] - N[r[i - 1]][1]) : 0), 0) }))
      .sort((a, b) => a.m - b.m)
    for (const { r } of rutas) {
      const c = this.spawn(r[0], false, 0, 'ambulancia')
      if (!c) continue
      c.to = r[1]
      c.route = r.slice(2)
      c.hw = this.graph.adj[r[0]].find(e => e.to === r[1])?.hw ?? c.hw
      const A = N[r[0]],
        B = N[r[1]]
      c.v.set(A[0], A[1], Math.atan2(B[0] - A[0], B[1] - A[1]), this.map)
      c.aviso = { x, z, t: 3, llega }
      c.v.rotativo = true
      this.cars.push(c)
      return true
    }
    return false
  }
  private spawn(node: number, cop: boolean, two = 0, librea = cop ? 'police' : '', u?: Unidad): Driver | null {
    const e = this.graph.adj[node][0]
    if (!e) return null
    const a = this.graph.pos(node),
      b = this.graph.pos(e.to),
      bk = !cop && Math.random() < two ? rodado(Math.random()) : null,
      v = new Vehicle(
        bk ? bk : u ? modelo(u.modelo) : cop ? modelo('golf') : librea ? modelo('proace') : corriente(Math.random()),
        u ? PINTA[u.cuerpo] : librea ? '#f2efe6' : CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)],
        librea,
      )
    v.set(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1]), this.map)
    v.fuel = 45
    if (!bk && librea !== 'ejercito') v.conduce(Math.floor(Math.random() * 12))
    this.group.add(v.root)
    let rider: Figure | undefined
    if (bk) {
      rider = human('adult', Math.random, {
        hat: 4,
        hair: 0,
        bottom: 0,
        bag: bk.tipo === 'moto' ? 1 : 0,
        hatColor: CAR_COLORS[Math.floor(Math.random() * 9)],
      })
      rider.pose = POSTURA[bk.tipo!]
      v.activate(true)
      v.jinete = rider
      v.root.add(rider.root)
      v.place(this.map, 1)
    }
    return { rider, v, from: node, to: e.to, hw: e.hw, route: [], stuck: 0, cop, re: 0, honk: 0, u }
  }
  private drive(c: Driver, dt: number, px: number, pz: number, all: Vehicle[]) {
    if (c.v.aturdido > 0 || c.v.ex || c.v.ez) {
      c.v.v = 0
      return
    }
    const g = this.graph,
      v = c.v,
      A = g.pos(c.from),
      B = g.pos(c.to),
      dx = B[0] - A[0],
      dz = B[1] - A[1],
      l = Math.hypot(dx, dz) || 1,
      esq = (c.esq = Math.max(0, (c.stuck > 2.2 ? 4.5 : (c.esq ?? 0)) - dt)) > 0,
      off = (c.v.m.two && c.v.m.tipo !== 'moto' ? Math.max(0.5, Math.min(1.9, c.hw / 2 - 1.1)) : Math.min(1.6, c.hw / 4)) - (esq ? 2.5 : 0),
      t = ((v.x - A[0]) * dx + (v.z - A[1]) * dz) / l,
      look = Math.min(l, Math.max(0, t) + 5),
      tx = A[0] + (dx / l) * look - (dz / l) * off,
      tz = A[1] + (dz / l) * look + (dx / l) * off
    if (t > l - 2.5) {
      const opt = g.adj[c.to].filter(e => e.to !== c.from)
      const o = opt.length ? opt : g.adj[c.to]
      if (!o.length) {
        c.stuck = 99
        return
      }
      // acabada la ruta, ahí es donde más se puede acercar: no sigue de largo
      if (c.aviso && !c.route.length) c.aviso.fin = true
      const ruta = c.route.shift(),
        e = g.adj[c.to].find(e => e.to === ruta) ?? o[Math.floor(Math.random() * o.length)]
      c.from = c.to
      c.to = e.to
      c.hw = e.hw
    }
    let a = Math.atan2(tx - v.x, tz - v.z) - v.yaw
    a = Math.atan2(Math.sin(a), Math.cos(a))
    v.yaw += a * Math.min(1, dt * 3.2)
    let max = Math.min(v.m.two ? 9.5 : c.aviso ? 15 : 7.4 + v.m.acc * 0.28, v.m.max * 0.85) * (1 - Math.min(0.65, Math.abs(a) * 0.9))
    const [ux, uz] = v.dir,
      ahead = (x: number, z: number, w: number) => {
        const f = (x - v.x) * ux + (z - v.z) * uz,
          s = Math.abs((x - v.x) * uz - (z - v.z) * ux)
        return f > 0 && f < 10 && s < w ? f : 99
      }
    let f = ahead(px, pz, 1.7)
    // dos parados que se cortan el paso el uno al otro: sale el que antes está en la lista
    const sale = (o: Vehicle) => {
      if (c.stuck < 1.5) return false
      const j = this.cars.findIndex(q => q.v === o)
      return j > this.cars.indexOf(c) && this.cars[j].stuck > 1 && mutuo(v, o)
    }
    for (const o of all)
      if (o !== v && !sale(o)) {
        const same = Math.cos(o.yaw - v.yaw)
        f = Math.min(f, ahead(o.x, o.z, esq && !o.v ? 0.5 : same > 0.3 ? 1.6 : 1.05) - o.m.len * 0.3)
      }
    for (const p of this.peds) f = Math.min(f, ahead(p.x, p.z, 1.2))
    for (const p of this.scenes.actors) if (p.a.root.visible) f = Math.min(f, ahead(p.x, p.z, 1.1))
    if (c.aviso) {
      // atrapada en un atasco cerca del herido, atiende a pie desde donde está
      const falta = Math.hypot(c.aviso.x - v.x, c.aviso.z - v.z)
      if (falta < 9 + c.hw || (c.stuck > 5 && falta < 45)) c.aviso.fin = true
    }
    if (c.aviso?.fin) {
      max = 0
      c.stuck = 0
      if (v.v < 0.5 && (c.aviso.t -= dt) < 0) {
        c.aviso.llega()
        c.aviso = undefined
        v.rotativo = false
      }
    }
    if (f < 9) max = Math.max(0, (f - 4.2) * 1.4)
    const linea = c.aviso ? 99 : this.alto(c, l - t)
    if (linea < 90) max = Math.min(max, frenada(linea))
    // ceder no es estar atascado; pasado un rato, sigue con cuidado
    if (linea < 1.5 && v.v < 0.6) {
      c.cede = (c.cede ?? 0) + dt
      if (c.cede > 7) {
        c.cede = 0
        c.cedio = 5
      }
    }
    c.cedio = Math.max(0, (c.cedio ?? 0) - dt)
    v.v += Math.max(-11 * dt, Math.min(4.5 * dt, max - v.v))
    v.frena = max < v.v - 0.4
    if (linea < 1.5 && v.v < 0.6) c.stuck = 0
    else if (v.v < 0.3) {
      c.stuck += dt
      c.honk -= dt
      if (c.stuck > 3 && c.honk < 0 && Math.hypot(px - v.x, pz - v.z) < 14) {
        c.honk = 5
        this.onHonk()
      }
    } else c.stuck = 0
    v.x += ux * v.v * dt
    v.z += uz * v.v * dt
    const y = this.map.ground(v.x, v.z, v.y)
    v.y += (y - v.y) * Math.min(1, dt * 12)
    if (c.rider) {
      v.roll += (-Math.max(-0.35, Math.min(0.35, a * v.v * 0.12)) - v.roll) * Math.min(1, dt * 6)
      v.steer = Math.max(-1, Math.min(1, -a * 1.5))
      v.pedalea = v.m.tipo === 'bici' && v.v > 0.5
    }
    v.place(this.map, Math.min(1, dt * 7), dt)
    c.rider?.update(dt, v.v)
  }
  /** Metros hasta donde debe detenerse para ceder, o 99 si tiene vía libre. */
  private alto(c: Driver, resta: number) {
    if (c.cedio) return 99
    const v = c.v,
      [ux, uz] = v.dir,
      morro = v.m.len / 2
    let d = 99
    for (const p of this.ocupados) {
      const f = (p.x - v.x) * ux + (p.z - v.z) * uz,
        s = Math.abs((p.x - v.x) * uz - (p.z - v.z) * ux)
      // solo pasos que cortan su calle y que aún no ha pisado
      if (f < morro + 1.4 || f > 26 || s > 3.4 || Math.abs(p.nx * ux + p.nz * uz) > 0.6) continue
      d = Math.min(d, f - 1.9 - morro - 0.6)
    }
    if (resta < 18 && resta > 5.5 && this.graph.adj[c.to].length > 2) {
      const yo = { x: v.x, z: v.z, yaw: v.yaw, v: v.v, hw: c.hw },
        N = this.graph.pos(c.to)
      for (const o of this.cars) {
        if (o === c) continue
        const D = Math.hypot(o.v.x - N[0], o.v.z - N[1])
        // llega por otra calle con preferencia, o todavía está pasando por el cruce
        const llega =
            o.to === c.to &&
            o.from !== c.from &&
            D < 18 &&
            (D < 4 || (o.v.v > 0.8 && cede(yo, { x: o.v.x, z: o.v.z, yaw: o.v.yaw, v: o.v.v, hw: o.hw }))),
          pasa = o.from === c.to && D < 6.5
        if (llega || pasa) d = Math.min(d, resta - 7.5)
      }
    }
    return Math.max(0, d)
  }
  private retira(c: Driver) {
    c.v.root.removeFromParent()
    this.cops = this.cops.filter(q => q !== c)
    for (const o of this.officers.filter(o => o.home === c)) o.a.dispose()
    this.officers = this.officers.filter(o => o.home !== c)
  }
  /** Ajusta patrullas, drones y control a las estrellas de este momento. */
  private despliega(dt: number, x: number, z: number, lvl: number, q: number, n: number) {
    const U = fuerza(lvl, q).slice(0, n),
      falta = [...U],
      yaDron = drones(n ? lvl : 0, q)
    for (const c of [...this.cops]) {
      const i = falta.findIndex(u => u.modelo === c.u!.modelo && u.cuerpo === c.u!.cuerpo)
      if (i >= 0 && !c.marcha) falta.splice(i, 1)
      else {
        c.marcha = (c.marcha ?? 0) + dt
        if (!n || Math.hypot(c.v.x - x, c.v.z - z) > 45 || c.marcha > 14) this.retira(c)
      }
    }
    // la patrulla que anda cerca es la primera en acudir
    const cerca = falta[0]?.cuerpo === 'police' && this.cars.find(c => c.cop && Math.hypot(c.v.x - x, c.v.z - z) < 130)
    if (cerca) {
      this.cars = this.cars.filter(c => c !== cerca)
      cerca.u = falta.shift()
      cerca.route = []
      cerca.stuck = cerca.re = 0
      cerca.v.activate(true)
      this.cops.push(cerca)
    }
    for (const c of this.cops) c.v.rotativo = !c.marcha
    // si ya te han perdido, no llegan más
    if (falta.length && this.cops.filter(c => !c.marcha).length < U.length && this.perdido < 20) {
      const L = this.map.raw.nodes
          .map((p, i) => ({ i, d: Math.hypot(p[0] - x, p[1] - z) }))
          .filter(q => q.d > 70 && q.d < 130 && this.graph.adj[q.i].length),
        q = L[Math.floor(Math.random() * L.length)],
        c = q && this.spawn(q.i, true, 0, falta[0].cuerpo, falta[0])
      if (c) {
        c.v.activate(true)
        this.cops.push(c)
      }
    }
    while (this.drones.length > yaDron) this.drones.pop()!.root.removeFromParent()
    if (this.drones.length < yaDron && this.perdido < 20) {
      const a = Math.random() * 6.28,
        d = new Dron(this.map, x + Math.sin(a) * 90, z + Math.cos(a) * 90, this.drones.length)
      this.drones.push(d)
      this.group.add(d.root)
    }
    const k = this.control
    if (k && (!n || lvl < 4 || Math.hypot(k.x - x, k.z - z) > 260)) {
      k.dispose()
      this.control = null
    }
    if (n && lvl > 3 && !this.control && this.perdido < 5) {
      const N = this.map.raw.nodes,
        E = this.map.raw.edges.filter(([a, b, , w]) => {
          const X = (N[a][0] + N[b][0]) / 2,
            Z = (N[a][1] + N[b][1]) / 2,
            d = Math.hypot(X - x, Z - z)
          return (
            d > 80 &&
            d < 180 &&
            w > 5 &&
            Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) > 16 &&
            this.map.inside(X, Z, 40) &&
            this.map.slope(X, Z) < 0.12 &&
            !this.cops.some(c => Math.hypot(c.v.x - X, c.v.z - Z) < 15)
          )
        }),
        e = E[Math.floor(Math.random() * E.length)]
      if (e) {
        const [A, B] = [N[e[0]], N[e[1]]]
        this.control = new Control(this.map, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, Math.atan2(B[0] - A[0], B[1] - A[1]), e[3])
        this.group.add(this.control.root)
      }
    }
  }
  /** Nudo de calle a unos cien metros, para quien se retira. */
  private lejana(x: number, z: number): [number, number] {
    const L = this.map.raw.nodes.filter((p, i) => {
        const d = Math.hypot(p[0] - x, p[1] - z)
        return d > 80 && d < 140 && this.graph.adj[i].length
      }),
      p = L[Math.floor(Math.random() * L.length)]
    return p ? [p[0], p[1]] : [x + 90, z]
  }
  /** Punto de la red de calles cerca de donde te perdieron. */
  private rincon(): [number, number] {
    const [x, z] = this.ultima!,
      L = this.map.raw.nodes.filter((p, i) => {
        const d = Math.hypot(p[0] - x, p[1] - z)
        return d > 18 && d < 75 && this.graph.adj[i].length
      }),
      p = L[Math.floor(Math.random() * L.length)]
    return p ? [p[0], p[1]] : [x, z]
  }
  /** Persecución: rodean por la red de calles, buscan donde te vieron por última vez y rematan a la vista. `n`, tope de vehículos. */
  chase(dt: number, n: number, x: number, y: number, z: number, inCar: boolean, speed: number, lvl: number, q = 1, hour = 12) {
    if (!n) {
      if (this.nivel || this.cops.length) this.despliega(dt, x, z, 0, q, 0)
      this.nivel = 0
      this.ultima = null
      this.ojos = 99
      return { seen: false, caught: false, close: 1e9, pincha: false }
    }
    if (lvl > this.nivel || !this.ultima) {
      this.ultima = [x, z]
      this.perdido = 0
      if (lvl > 3) void preparaUniformes()
    }
    this.nivel = lvl
    this.despliega(dt, x, z, lvl, q, n)
    const noche = hour < 7 || hour > 20.5,
      lejos = noche ? 45 : 75,
      ve = (ax: number, ay: number, az: number, m: number) => Math.hypot(ax - x, az - z) < m && vista(this.map, ax, ay, az, x, y + 1.3, z),
      a0 = this.ojos < 1 /* lo tienen a la vista */
    let seen = false,
      caught = false,
      close = 1e9
    const others = this.all()
    for (const c of [...this.cops]) {
      const v = c.v,
        d = Math.hypot(v.x - x, v.z - z)
      close = Math.min(close, d)
      c.ojo = (c.ojo ?? 0) - dt
      if (c.ojo <= 0) {
        c.ojo = 0.25
        c.ve = ve(v.x, v.y + 1.5, v.z, lejos)
      }
      if (c.ve) seen = true
      // a la vista, a por ti; si no, donde te vieron y después, por los alrededores
      const sigue = a0 && !c.marcha
      if (c.marcha) {
        if (!c.busca || Math.hypot(c.busca[0] - x, c.busca[1] - z) < 60) c.busca = this.lejana(x, z)
      } else if (a0) c.busca = undefined
      else if (this.perdido > 1 && Math.hypot(v.x - (c.busca ?? this.ultima)[0], v.z - (c.busca ?? this.ultima)[1]) < 12) {
        c.busca = this.rincon()
        c.re = 0
      }
      const [gx, gz] = sigue ? [x, z] : (c.busca ?? this.ultima),
        D = Math.hypot(v.x - gx, v.z - gz),
        has = this.officers.some(o => o.home === c)
      c.re -= dt
      if (c.re < 0) {
        c.re = 1.1
        c.route = this.graph.path(this.graph.nearest(v.x, v.z), this.graph.nearest(gx, gz, false))
        if (c.route.length > 1) {
          const a = this.graph.pos(c.route[0]),
            b = this.graph.pos(c.route[1])
          if ((b[0] - a[0]) * (v.x - a[0]) + (b[1] - a[1]) * (v.z - a[1]) > 0) c.route.shift()
        }
      }
      while (c.route.length && Math.hypot(this.graph.pos(c.route[0])[0] - v.x, this.graph.pos(c.route[0])[1] - v.z) < 5) c.route.shift()
      // de cerca va recto si no hay nada en medio; si lo hay, sigue por la calle
      const recto = !c.route.length || D < 9 || (D < 22 && vista(this.map, v.x, v.y + 0.7, v.z, gx, y + 0.7, gz))
      let T = recto ? [gx, gz] : this.graph.pos(c.route[0]),
        curva = 99
      if (!recto) {
        const P = c.route[1] === undefined ? T : this.graph.pos(c.route[1]),
          ax = P === T ? T[0] - v.x : P[0] - T[0],
          az = P === T ? T[1] - v.z : P[1] - T[1],
          l = Math.hypot(ax, az) || 1,
          bx = T[0] - v.x,
          bz = T[1] - v.z
        // frena antes de la esquina según lo cerrada que sea
        if (P !== T) curva = enCurva(Math.hypot(bx, bz) - 5, Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz)))
        // por su carril: en el eje hay isletas con postes, y en las calles estrechas no hay sitio para apartarse tanto
        const k = Math.min(1.7, (this.graph.adj[c.route[0]].find(e => e.to === c.route[1])?.hw ?? 7) / 4)
        T = [T[0] - (az / l) * k, T[1] + (ax / l) * k]
      }
      // si se ha salido y una casa le corta el paso, primero vuelve a la calzada
      if (c.re === 1.1 || c.vuelta === undefined) {
        c.vuelta = null
        if (!recto && this.map.calzada(v.x, v.z, false) > 0.6 && !vista(this.map, v.x, v.y + 0.7, v.z, T[0], v.y + 0.7, T[1])) {
          const r = this.map.nearestRoad(v.x, v.z)
          c.vuelta = [r.x, r.z]
        }
      }
      if (c.vuelta) {
        if (Math.hypot(c.vuelta[0] - v.x, c.vuelta[1] - v.z) < 3.5) c.vuelta = null
        else T = c.vuelta
      }
      let a = Math.atan2(T[0] - v.x, T[1] - v.z) - v.yaw
      a = Math.atan2(Math.sin(a), Math.cos(a))
      if (D > 9)
        for (const o of others)
          if (o !== v) {
            const ex = o.x - v.x,
              ez = o.z - v.z,
              [ux, uz] = v.dir,
              f = ex * ux + ez * uz,
              s = ex * uz - ez * ux
            if (f > 0 && f < 11 && Math.abs(s) < 1.9 && Math.abs(o.v) < 3) a -= (s < 0 ? -1 : 1) * 0.6 * (1 - f / 13)
          }
      // palpa lo que tiene delante y se aparta de muros, postes e isletas
      if (D > 9) {
        const cabe = (b: number) =>
          [2.6, 4.6].every(k => !this.map.blocked(v.x + Math.sin(v.yaw + b) * k, v.z + Math.cos(v.yaw + b) * k, 0.95, v.y + 0.5))
        const m = Math.max(-0.8, Math.min(0.8, a))
        if (!cabe(m)) a = [0.3, -0.3, 0.6, -0.6, 1, -1].map(b => m + b).find(cabe) ?? a
      }
      const stop = has || (!inCar && !c.marcha && d < 11 && !!c.ve),
        goal = stop
          ? 0
          : Math.min(
              curva,
              D < 14
                ? Math.max(3, sigue ? Math.abs(speed) : 5)
                : sigue || !c.busca
                  ? Math.max(13 + lvl * 2.6, Math.min(34, Math.abs(speed) + 1.5))
                  : 9,
            ) *
            (1 - Math.min(0.7, Math.abs(a) * 0.6)),
        rev = c.stuck > 1.4
      v.step(
        dt,
        {
          gas: rev ? -1 : Math.max(-1, Math.min(1, (goal - v.v) * 0.5)),
          steer: Math.max(-1, Math.min(1, -a * 2.2)) * (rev ? -1 : 1),
          brake: stop,
        },
        this.map,
        (c.esq = Math.max(0, (c.esq ?? 0) - dt)) > 0 && !rev ? [] : others,
      )
      v.health = 100
      v.fuel = 60
      c.stuck = (!stop && Math.abs(v.v) < 1) || rev ? c.stuck + dt : 0
      if (c.stuck > 3) {
        c.stuck = 0
        c.esq = 1.6
      }
      const H = (c.hito ??= [v.x, v.z, 0])
      if (Math.hypot(v.x - H[0], v.z - H[1]) > 7 || c.ve || has) c.hito = [v.x, v.z, 0]
      else H[2] += dt
      // atascada lejos de tu vista: la releva otra por otra calle
      if (d > 230 || v.sunk || (H[2] > 7 && d > 28)) {
        this.retira(c)
        continue
      }
      const topan = [3, 3, 6][q] ?? 3
      if (!has) c.bajan = 0
      if (
        !inCar &&
        !c.marcha &&
        (d < 12 || (d < 28 && (c.stuck > 1 || has))) &&
        c.ve &&
        c.bajan! < c.u!.gente &&
        this.officers.length < topan &&
        Math.abs(v.v) < 3
      ) {
        const A = agente(c.u!.cuerpo),
          k = c.bajan! % 2 ? -1 : 1,
          w = v.m.wid / 2 + 0.7,
          r = 1 - c.bajan!++ * 0.9
        this.group.add(A.root)
        this.officers.push({
          a: A,
          x: v.x + v.dir[1] * w * k + v.dir[0] * r,
          y: v.y,
          z: v.z - v.dir[0] * w * k + v.dir[1] * r,
          yaw: v.yaw,
          home: c,
        })
      }
      if (inCar && d < 4.4 + v.m.len / 2 && Math.abs(speed) < 1.6 && c.ve) caught = true
    }
    for (const [i, o] of [...this.officers].entries()) {
      const h = o.home.v,
        D = Math.hypot(o.x - x, o.z - z)
      o.ojo = (o.ojo ?? 0) - dt
      if (o.ojo <= 0) {
        o.ojo = 0.25
        o.ve = ve(o.x, o.y + 1.6, o.z, Math.min(50, lejos))
      }
      if (o.ve) seen = true
      const back = inCar || !!o.home.marcha || D > 45 || this.perdido > 16
      let [X, Z] = back ? [h.x, h.z] : a0 ? [x, z] : (o.busca ?? this.ultima)
      if (!back && a0) {
        o.busca = undefined
        // cercan: cada cual llega por un lado
        if (D > 3.5) {
          const a = (i / Math.max(1, this.officers.length)) * Math.PI * 2
          X += Math.sin(a) * 2.6
          Z += Math.cos(a) * 2.6
        }
      } else if (!back && Math.hypot(X - o.x, Z - o.z) < 1.5) {
        const a = Math.random() * 6.28
        o.busca = [this.ultima[0] + Math.sin(a) * 13, this.ultima[1] + Math.cos(a) * 13]
      }
      const d = Math.hypot(X - o.x, Z - o.z)
      o.vuelve = back ? (o.vuelve ?? 0) + dt : 0
      if (back && (d < h.m.wid / 2 + 1.3 || o.vuelve > 14)) {
        o.a.dispose()
        this.officers = this.officers.filter(q => q !== o)
        continue
      }
      o.yaw = Math.atan2(X - o.x, Z - o.z)
      const s = !back && !a0 && o.busca ? 2.4 : 5.1 + lvl * 0.15,
        c = this.map.collide(o.x + Math.sin(o.yaw) * s * dt, o.z + Math.cos(o.yaw) * s * dt, 0.3, o.y + 0.4)
      // contra una pared, cambia de rumbo
      if (c.hit && !back && !a0 && Math.random() < dt) o.busca = [o.x + (Math.random() - 0.5) * 16, o.z + (Math.random() - 0.5) * 16]
      o.x = c.x
      o.z = c.z
      o.y = this.map.ground(o.x, o.z, o.y)
      o.a.pose = s > 3 ? 'run' : 'walk'
      o.a.root.position.set(o.x, o.y, o.z)
      o.a.root.rotation.y = o.yaw
      o.a.update(dt, s)
      if (!inCar && D < 1.3 && Math.abs(o.y - y) < 1.6 && o.ve) caught = true
    }
    for (const d of this.drones) {
      d.update(dt, a0 ? x : this.ultima[0], a0 ? z : this.ultima[1], x, y, z, noche)
      if (d.ve) seen = true
    }
    const k = this.control
    if (k) {
      k.a.update(dt)
      if (ve(k.x, this.map.ground(k.x, k.z, 1e4) + 1.6, k.z, 22)) seen = true
    }
    this.ojos = seen ? 0 : this.ojos + dt
    if (seen) {
      this.ultima = [x, z]
      this.perdido = 0
    } else this.perdido += dt
    return { seen, caught, close, pincha: inCar && Math.abs(speed) > 2 && !!k?.pincha(x, z) }
  }
}
/** Tren de cercanías sobre el trazado real de la línea de Manresa. */
export class Train {
  group = new THREE.Group()
  s = 0
  v = 0
  wait = 0
  stop = 0
  len = 0
  private pts: number[][] = []
  private acc: number[] = []
  private cars: THREE.Mesh[] = []
  dist = 1e9
  onArrive: () => void = () => {}
  private dir = 1
  constructor(map: WorldMap) {
    const R = map.roads
        .filter(r => r.k === 'rail' && r.g === 'w')
        .map(r => {
          const o: number[][] = []
          for (let i = 0; i < r.p.length; i += 3) o.push([r.p[i], r.p[i + 1], r.p[i + 2]])
          return o
        }),
      st = map.place('renfe'),
      d = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[2] - q[2])
    if (!R.length) return
    let chain = R.reduce((a, b) =>
      Math.min(...a.map(p => Math.hypot(p[0] - st.x, p[2] - st.z))) < Math.min(...b.map(p => Math.hypot(p[0] - st.x, p[2] - st.z))) ? a : b,
    )
    const left = new Set(R.filter(r => r !== chain))
    for (let go = true; go;) {
      go = false
      for (const r of left) {
        const e = chain[chain.length - 1],
          b = chain[0],
          r0 = r[0],
          r1 = r[r.length - 1]
        const j =
          d(e, r0) < 3
            ? [...chain, ...r.slice(1)]
            : d(e, r1) < 3
              ? [...chain, ...[...r].reverse().slice(1)]
              : d(b, r1) < 3
                ? [...r, ...chain.slice(1)]
                : d(b, r0) < 3
                  ? [...[...r].reverse(), ...chain.slice(1)]
                  : null
        if (j) {
          chain = j
          left.delete(r)
          go = true
          break
        }
      }
    }
    this.pts = chain
    let s = 0
    this.acc = chain.map((p, i) => (s += i ? d(p, chain[i - 1]) : 0))
    this.len = s
    let b = 1e9
    chain.forEach((p, i) => {
      const q = Math.hypot(p[0] - st.x, p[2] - st.z)
      if (q < b) {
        b = q
        this.stop = this.acc[i]
      }
    })
    for (let i = 0; i < 4; i++) {
      const g = new Geo()
      g.box(2.7, 2.5, 17, 0, 2.3, 0, '#f2efe6')
      g.box(2.74, 0.5, 17.02, 0, 1.4, 0, '#c22f2b')
      g.box(2.73, 0.8, 15.6, 0, 2.65, 0, '#263440')
      g.box(2.3, 0.3, 16, 0, 3.65, 0, '#8f969c')
      for (const z of [-5.5, 5.5]) g.box(1.8, 0.7, 3, 0, 0.65, z, '#23262b')
      if (i === 0 || i === 3) g.box(2.2, 1, 0.2, 0, 2.7, i ? -8.5 : 8.5, '#16203a')
      const m = new THREE.Mesh(g.build(), flat)
      m.castShadow = true
      this.cars.push(m)
      this.group.add(m)
    }
    this.s = -200
  }
  private at(s: number) {
    let i = 1
    while (i < this.acc.length - 1 && this.acc[i] < s) i++
    const a = this.pts[i - 1],
      b = this.pts[i],
      t = (s - this.acc[i - 1]) / (this.acc[i] - this.acc[i - 1] || 1)
    return a.map((v, k) => v + (b[k] - v) * t)
  }
  get boarding() {
    return this.wait > 0
  }
  update(dt: number, x: number, z: number) {
    if (!this.pts.length) return
    if (this.wait > 0) {
      this.wait -= dt
      this.v = 0
    } else {
      const c = this.s - this.dir * 27,
        togo = (this.stop - c) * this.dir,
        goal = togo > 0 && togo < 140 ? Math.max(1.2, togo * 0.16) : 21
      this.v += Math.max(-6 * dt, Math.min(2.4 * dt, goal - this.v))
      const o = togo
      this.s += this.v * dt * this.dir
      const n = (this.stop - (this.s - this.dir * 27)) * this.dir
      if (o > 0 && n <= 0.2) {
        this.wait = 18
        this.onArrive()
      }
      if (this.s > this.len + 260 || this.s < -260) {
        this.dir = -this.dir
        this.s = this.dir > 0 ? -150 : this.len + 150
      }
    }
    this.dist = 1e9
    this.cars.forEach((m, i) => {
      const s = this.s - this.dir * (9 + i * 17.6)
      m.visible = s > 9 && s < this.len - 9
      if (!m.visible) return
      const a = this.at(s + 6),
        b = this.at(s - 6)
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
      m.rotation.set(-Math.atan2(a[1] - b[1], 12), Math.atan2(a[0] - b[0], a[2] - b[2]), 0, 'YXZ')
      this.dist = Math.min(this.dist, Math.hypot(m.position.x - x, m.position.z - z))
    })
  }
}
