import * as THREE from 'three'
import { Geo } from '../world/geo'
import { Level, WorldMap } from '../world/map'
import { Apoyo, apoyos, DOS, Dos, giroDireccion, montar, PiezasDos } from './bikes'
import { abolla, Bollo, choca, frena } from './choque'
import { construirMilitar } from './militares'
import { chapa, conductor, construir, cristal, Ficha, FICHAS, formaDe, luz, pantallas, Piezas, puesto, rueda, volante } from './cars'

export interface Motor {
  base: number
  tono: number
  grano: number
  marchas: number
  vol?: number
}
/** `max` y `rev` en m/s; `acc` en m/s²; `agarre` es la aceleración lateral que aguanta en curva. */
export interface Model {
  id: string
  name: string
  len: number
  wid: number
  h: number
  max: number
  rev: number
  acc: number
  agarre: number
  wheel: number
  van?: boolean
  fem?: boolean
  two?: boolean
  tipo?: 'moto' | 'bici' | 'patin'
  energia?: 'gasolina' | 'bateria' | 'piernas'
  cuesta?: number
  campo?: number
  d?: Dos
  raro?: boolean
  seat: [number, number]
  f?: Ficha
  kmh?: number
  cien?: number
  precio?: number
  motor?: Motor
}
const GASOLINA: Motor = { base: 42, tono: 62, grano: 1, marchas: 5 },
  DIESEL: Motor = { base: 33, tono: 44, grano: 1.35, marchas: 5 },
  DEPORTIVO: Motor = { base: 48, tono: 84, grano: 1.2, marchas: 6 },
  V12: Motor = { base: 66, tono: 150, grano: 0.9, marchas: 5 }
/** Prestaciones aproximadas a las reales: velocidad máxima en km/h y segundos de 0 a 100. El juego acorta la aceleración para que se conduzca con gracia. */
const m = (
  id: string,
  name: string,
  kmh: number,
  cien: number,
  agarre: number,
  motor: Motor,
  precio: number,
  x: Partial<Model> = {},
): Model => {
  const f = FICHAS[id],
    max = kmh / 3.6
  return {
    id,
    name,
    kmh,
    cien,
    agarre,
    motor,
    precio,
    f,
    len: f.L,
    wid: f.W,
    h: f.H,
    wheel: f.r,
    max,
    rev: 9,
    acc: (-max / (0.55 * cien)) * Math.log(1 - 27.8 / max),
    seat: [puesto(f).x, puesto(f).z],
    ...x,
  }
}
export const MODELS: Model[] = [
  m('kadett', 'Opel Kadett', 165, 13.5, 12.5, GASOLINA, 350),
  m('ibiza', 'SEAT Ibiza', 178, 11.6, 14.5, GASOLINA, 500),
  m('almera', 'Nissan Almera', 175, 12.4, 13.5, GASOLINA, 450),
  m('clio', 'Renault Clio', 180, 11.8, 14.5, GASOLINA, 750),
  m('golf', 'Volkswagen Golf', 202, 9.6, 15.5, GASOLINA, 1200),
  m('cupra', 'Cupra León', 250, 5.7, 18.5, DEPORTIVO, 3400, { rev: 10 }),
  m('mercedes', 'Mercedes Clase C', 238, 7.8, 15.5, { ...GASOLINA, base: 38 }, 2900),
  m('audi', 'Audi A4 Avant', 232, 8.3, 16.5, { ...DIESEL, base: 37, tono: 52, marchas: 6 }, 2500),
  m('qashqai', 'Nissan Qashqai', 185, 10.6, 13.5, GASOLINA, 1700),
  m('berlingo', 'Citroën Berlingo', 164, 14.2, 12, DIESEL, 900, { fem: true, rev: 8 }),
  m('kangoo', 'Renault Kangoo', 155, 15.5, 11.5, DIESEL, 800, { fem: true, van: true, rev: 7.5 }),
  m('proace', 'Toyota Proace', 160, 14.6, 10.5, DIESEL, 1600, { fem: true, van: true, rev: 7 }),
  m('testarossa', 'Ferrari Testarossa', 290, 5.3, 20, V12, 0, { raro: true, rev: 11 }),
]
/** Vehículos del ejército: solo acuden con cinco estrellas; no se compran ni se ven aparcados. No pasan de 100 km/h: la aceleración va aparte. */
const MILITARES: Model[] = [
  m('blindado', 'blindado', 100, 16, 11, { ...DIESEL, base: 24, tono: 34 }, 0, { rev: 6, acc: 3.4 }),
  m('camion', 'camión militar', 95, 20, 9.5, { ...DIESEL, base: 26, tono: 36 }, 0, { rev: 6, acc: 3 }),
]
/** Identificadores de partidas anteriores. */
const ANTES: Record<string, string> = {
  petit: 'ibiza',
  berlina: 'golf',
  tot: 'qashqai',
  classic: 'kadett',
  furgo: 'kangoo',
  llarga: 'proace',
}
export const modelo = (id: string) =>
  MODELS.find(q => q.id === (ANTES[id] ?? id)) ?? BIKES.find(q => q.id === id) ?? MILITARES.find(q => q.id === id) ?? MODELS[0]
/** Coches que se ven por el pueblo: los corrientes salen más a menudo. */
const COMUNES = [
  'ibiza',
  'ibiza',
  'kadett',
  'almera',
  'clio',
  'clio',
  'golf',
  'golf',
  'berlingo',
  'berlingo',
  'qashqai',
  'kangoo',
  'proace',
  'audi',
  'mercedes',
  'cupra',
].map(modelo)
export const corriente = (r: number) => COMUNES[Math.floor(r * COMUNES.length) % COMUNES.length]
export const conArticulo = (q: Model) => `${q.fem ? 'la' : 'el'} ${q.name}`
const dos = (
  id: string,
  name: string,
  estilo: keyof typeof DOS,
  kmh: number,
  acc: number,
  agarre: number,
  precio: number,
  x: Partial<Model>,
): Model => {
  const d = DOS[estilo],
    tipo = d.biela ? 'bici' : estilo === 'patin' ? 'patin' : 'moto'
  return {
    id,
    name,
    two: true,
    tipo,
    d,
    kmh,
    max: kmh / 3.6,
    acc,
    agarre,
    precio,
    len: d.L,
    wid: d.W,
    h: d.h,
    wheel: d.r[0],
    rev: 1.3,
    fem: tipo !== 'patin',
    seat: [0, d.cadera[1]],
    energia: tipo === 'moto' ? 'gasolina' : 'piernas',
    ...x,
  }
}
const MOTO: Motor = { base: 58, tono: 95, grano: 1, marchas: 1 }
/** Motos, bicicletas y patinete. `cuesta`: cuánto frenan las subidas; `campo`: parte de la velocidad que conservan fuera del asfalto. */
export const BIKES: Model[] = [
  dos('sh', 'Honda SH 125', 'sh', 104, 5.6, 12.5, 900, { motor: MOTO, cuesta: 5 }),
  dos('vespa', 'Vespa Primavera', 'vespa', 93, 4.8, 11.5, 1100, { motor: { ...MOTO, base: 52, tono: 80, grano: 1.15 }, cuesta: 5 }),
  dos('senda', 'Derbi Senda', 'senda', 62, 4.4, 12, 300, {
    motor: { base: 92, tono: 190, grano: 0.8, marchas: 6 },
    cuesta: 4.5,
    campo: 0.9,
  }),
  dos('naked', 'Yamaha MT-07', 'naked', 214, 13.5, 16, 2600, { motor: { base: 50, tono: 105, grano: 1.15, marchas: 6 }, cuesta: 5 }),
  dos('tzr', 'Yamaha TZR 125 de 1987', 'deportiva', 165, 10.5, 15.5, 900, {
    motor: { base: 88, tono: 178, grano: 0.95, marchas: 6 },
    cuesta: 5,
  }),
  dos('mtb', 'bicicleta de montaña', 'mtb', 31, 2.7, 9.5, 120, { cuesta: 6.5, campo: 0.85 }),
  dos('carretera', 'bicicleta de carretera', 'carretera', 42, 3, 9, 260, { cuesta: 6, campo: 0.3 }),
  dos('electrica', 'bicicleta eléctrica', 'electrica', 27, 3.6, 9, 480, { cuesta: 2.5, campo: 0.6 }),
  dos('patin', 'patinete eléctrico', 'patin', 25, 3.2, 8.5, 150, {
    energia: 'bateria',
    motor: { base: 95, tono: 210, grano: 0.7, marchas: 1, vol: 0.22 },
    cuesta: 5.5,
    campo: 0.4,
  }),
]
const RODADO = ['sh', 'sh', 'vespa', 'senda', 'naked', 'mtb', 'carretera', 'carretera', 'electrica', 'patin'].map(i =>
  BIKES.find(b => b.id === i)!,
)
/** Los que se ven circulando y aparcados por el pueblo. */
export const rodado = (r: number) => RODADO[Math.floor(r * RODADO.length) % RODADO.length]
export const CAR_COLORS = ['#9c2027', '#1c3769', '#e6e6e2', '#25282d', '#8b9298', '#c9ccce', '#2d5a46', '#5f86a5', '#5b3a2a', '#d0a52c']
const cache = new Map<string, Piezas>(),
  simple = new Map<string, THREE.BufferGeometry>(),
  una = (k: string, f: () => THREE.BufferGeometry) => {
    let q = simple.get(k)
    if (!q) simple.set(k, (q = f()))
    return q
  }
function piezas(q: Model, color: string, wheels: boolean, livery: string, det: boolean): Piezas {
  const k = [q.id, color, wheels, livery, det].join()
  let g = cache.get(k)
  if (!g) {
    g =
      livery === 'ejercito'
        ? construirMilitar(q.id, q.f!, { det, wheels })
        : construir(q.f!, color, { det, wheels, livery: livery === 'peixos' ? '' : livery, sinPlaca: livery === 'peixos' })
    // los modelos detallados ocupan memoria: se conservan los últimos
    if (det) {
      const l = [...cache.keys()].filter(c => c.endsWith('true'))
      if (l.length > 14) {
        const o = cache.get(l[0])!
        o.body.dispose()
        o.glass?.dispose()
        cache.delete(l[0])
      }
    }
  } else cache.delete(k)
  cache.set(k, g)
  return g
}
const ejes = (q: Model) => {
  const a = q.f ? formaDe(q.f).ax : [q.len * 0.31, -q.len * 0.31]
  return [
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, 1],
  ].map(([k, i]) => [k * (q.wid / 2 - 0.115), a[i], k])
}
/** El freno pasa del blanco para que deje halo con posproceso; en baja se recorta y queda rojo. */
const FRENO = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff2a1a').multiplyScalar(2.5),
    toneMapped: false,
    side: THREE.DoubleSide,
  }),
  ATRAS = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, side: THREE.DoubleSide })

/** Texto de los costados y la zaga, sin emblemas. */
const TEXTO: Record<string, [string, string]> = {
    peixos: ['Peixos 92', '#1f4f7a'],
    mossos: ["MOSSOS D'ESQUADRA", '#ffffff'],
    ejercito: ['EJÉRCITO DE TIERRA', '#d9d2b4'],
  },
  tintas = new Map<string, THREE.Material>()
function tinta(l: string) {
  let m = tintas.get(l)
  if (!m) {
    const c = document.createElement('canvas'),
      g = c.getContext('2d')!
    c.width = 512
    c.height = 64
    g.font = '700 46px "Barlow Semi Condensed", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = TEXTO[l][1]
    g.fillText(TEXTO[l][0], 256, 34, 500)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    tintas.set(l, (m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false })))
  }
  return m
}
const letrero = (q: Model, l: string) =>
  una(`x${q.id}${l}`, () => {
    const f = q.f!,
      F = formaDe(f),
      et = l === 'ejercito',
      px = l === 'peixos',
      a = et ? 2 : px ? 2.5 : 1.9,
      h = a / 8,
      y = q.id === 'camion' ? 1.4 : px ? 1.42 : et ? 1.45 : f.gc + (f.hc - f.gc) * 0.42,
      z = et ? -0.7 : px ? -1.05 : (F.A0 + F.C0) / 2,
      x = q.id === 'blindado' ? f.W / 2 - 0.13 : et ? f.W / 2 + 0.03 : px ? 0.9 : F.lado(z, y) + 0.03,
      P: number[] = [],
      N: number[] = [],
      U: number[] = [],
      I: number[] = [],
      cara = (p: (u: number, v: number) => number[], n: number[]) => {
        const o = P.length / 3
        for (const [u, v] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          P.push(...p(u - 0.5, v - 0.5))
          N.push(...n)
          U.push(u, v)
        }
        I.push(o, o + 1, o + 2, o, o + 2, o + 3)
      }
    for (const k of [1, -1]) cara((u, v) => [k * x, y + v * h, z - k * u * a], [k, 0, 0])
    if (q.id === 'camion') cara((u, v) => [-u * a, 1.4 + v * h, -f.L / 2 - 0.05], [0, 0, -1])
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2))
    g.setIndex(I)
    return g
  })

/** Quien conduce una moto, una bici o un patinete se agarra a estos puntos. */
export interface Jinete {
  apoyo: Apoyo | null
}
const cacheDos = new Map<string, PiezasDos>()
const piezasDos = (q: Model, color: string, det: boolean) => {
  const k = [q.id, color, det].join()
  let g = cacheDos.get(k)
  if (!g) cacheDos.set(k, (g = montar(q.d!, color, det)))
  return g
}

export interface Controls {
  gas: number
  steer: number
  brake: boolean
  /** Recular con el freno mantenido en D, a paso de peatón. */
  maniobra?: boolean
}
let mHalo: THREE.SpriteMaterial | null = null
/** Resplandor azul de los rotativos: un solo material para todos. */
function halo() {
  if (!mHalo) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const k = c.getContext('2d')!,
      r = k.createRadialGradient(32, 32, 0, 32, 32, 32)
    r.addColorStop(0, 'rgba(150,190,255,1)')
    r.addColorStop(0.2, 'rgba(60,120,255,.6)')
    r.addColorStop(1, 'rgba(20,60,255,0)')
    k.fillStyle = r
    k.fillRect(0, 0, 64, 64)
    mHalo = new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(c),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    })
  }
  const s = new THREE.Sprite(mHalo)
  s.scale.setScalar(2.2)
  return s
}
export class Vehicle {
  root = new THREE.Group()
  body: THREE.Mesh
  wheels: THREE.Mesh[] = []
  x = 0
  y = 0
  z = 0
  yaw = 0
  v = 0
  vy = 0
  steer = 0
  slip = 0
  /** Ángulo entre la trayectoria y el morro al frenar en curva, en radianes. */
  deriva = 0
  health = 100
  fuel = 60
  lastHit = 0
  driven = false
  sunk = false
  owned = false
  det = false
  /** Lejos, con las ruedas quietas y fundidas en la carrocería: una llamada en vez de cinco. */
  private lejos = false
  frena = false
  marchaAtras = false
  aro: THREE.Mesh | null = null
  pantalla: THREE.Mesh | null = null
  roll = 0
  biela = 0
  pedalea = false
  jinete: Jinete | null = null
  private lanza: THREE.Group | null = null
  private partes: Record<'dir' | 'rd' | 'rt' | 'biela' | 'faro' | 'piloto', THREE.Mesh> | null = null
  private lado = 0
  /** Inercia tras un golpe y tiempo hasta que el conductor reacciona. */
  ex = 0
  ez = 0
  giro = 0
  aturdido = 0
  /** Último contacto: lugar y con quién. */ impacto: { x: number; z: number; con: Vehicle | null } | null = null
  bollos: Bollo[] = []
  private rota: THREE.BufferGeometry | null = null
  private up = new THREE.Vector3(0, 1, 0)
  private vidrio: THREE.Mesh | null = null
  private luces: Partial<Record<'luces' | 'freno' | 'atras', THREE.Mesh>> = {}
  /** Puente de luces encendido. */ rotativo = false
  private azul: THREE.Mesh | null = null
  private piloto: THREE.Mesh | null = null
  private quien = -1
  private texto: THREE.Mesh | null = null
  /** Cerrado con llave: no se ofrece cogerlo. */ cerrado = false
  constructor(
    public m: Model,
    public color: string,
    public livery = '',
  ) {
    this.body = new THREE.Mesh(m.d ? piezasDos(m, color, false).todo : piezas(m, color, true, livery, false).body, chapa)
    this.body.castShadow = true
    this.body.receiveShadow = true
    if (m.two) this.roll = -0.17
    if (TEXTO[livery]) this.root.add((this.texto = new THREE.Mesh(letrero(m, livery), tinta(livery))))
    this.root.add(this.body)
  }
  /** Separa las ruedas para animarlas solo cuando alguien conduce. */
  activate(on: boolean) {
    this.driven = on
    this.deriva = this.slip = 0
    if (this.m.two) {
      this.articula(on)
      this.refresca()
      return
    }
    this.refresca()
    for (const w of this.wheels) w.removeFromParent()
    this.wheels = []
    if (!on) return
    // las dos ruedas traseras giran a la vez: son una sola malla
    for (const [i, [x, z, s]] of ejes(this.m).entries()) {
      if (i === 3) break
      const w = new THREE.Mesh(i === 2 ? this.trasera() : this.llanta(s), chapa)
      w.rotation.order = 'YXZ'
      w.position.set(i === 2 ? 0 : x, this.m.wheel, z)
      w.castShadow = true
      w.visible = !this.lejos
      this.wheels.push(w)
      this.root.add(w)
    }
  }
  /** Dirección, ruedas y bielas sueltas mientras alguien conduce; parada, todo es una sola malla sobre la pata de cabra. */
  private articula(on: boolean) {
    this.lanza?.removeFromParent()
    if (this.partes) for (const p of Object.values(this.partes)) p.removeFromParent()
    this.lanza = this.partes = null
    this.roll = on ? 0 : -0.17
    if (!on) {
      this.jinete = null
      this.steer = 0
      return
    }
    const d = this.m.d!,
      n = (m: THREE.Material = chapa) => {
        const q = new THREE.Mesh(undefined, m)
        q.castShadow = m === chapa
        return q
      },
      p = (this.partes = { dir: n(), rd: n(), rt: n(), biela: n(), faro: n(luz), piloto: n(FRENO) }),
      L = (this.lanza = new THREE.Group())
    L.position.set(...d.H)
    p.rd.position.set(0, d.r[0] - d.H[1], d.z[0] - d.H[2])
    p.rt.position.set(0, d.r[1], d.z[1])
    p.biela.position.set(0, d.pie[1], d.pie[2])
    p.faro.visible = p.piloto.visible = false
    L.visible = p.rt.visible = p.biela.visible = !this.lejos
    L.add(p.dir, p.rd, p.faro)
    this.root.add(L, p.rt, p.biela, p.piloto)
  }
  /** Gira ruedas, manillar y pedales, y coloca a quien conduce. */
  private anima(dt: number) {
    const p = this.partes,
      d = this.m.d
    if (!p || !d) return
    p.rd.rotation.x += (this.v * dt) / d.r[0]
    p.rt.rotation.x += (this.v * dt) / d.r[1]
    if (d.biela && this.pedalea) this.biela += dt * Math.min(9.5, 2.5 + Math.abs(this.v) * 0.95)
    p.biela.rotation.x = this.biela
    const giro = -this.steer * Math.min(0.5, 0.5 / (1 + Math.abs(this.v) * 0.3))
    giroDireccion(d, giro, this.lanza!.quaternion)
    if (this.jinete) this.jinete.apoyo = apoyos(d, giro, this.biela, Math.abs(this.v) < 0.35)
  }
  private trasera() {
    return una(`t${this.m.id}${this.det}`, () => {
      const g = new Geo()
      for (const [x, , s] of ejes(this.m).slice(2)) rueda(g, this.m.f!, new THREE.Matrix4().makeTranslation(x, 0, 0), s, this.det)
      return g.build()
    })
  }
  private llanta(s: number) {
    return una(`r${this.m.id}${s}${this.det}`, () => {
      const g = new Geo()
      rueda(g, this.m.f!, new THREE.Matrix4(), s, this.det)
      return g.build()
    })
  }
  /** Detalle completo (interior visible) de cerca y malla sencilla de lejos. */
  aleja(on: boolean) {
    if (on === this.lejos) return
    this.lejos = on
    for (const w of this.wheels) w.visible = !on
    if (this.texto) this.texto.visible = !on || this.cerrado
    if (this.partes) {
      this.lanza!.visible = !on
      for (const k of ['rt', 'piloto'] as const) this.partes[k].visible = !on
    }
    this.refresca()
  }
  detalle(on: boolean) {
    if (on === this.det) return
    this.det = on
    this.refresca()
    this.wheels.forEach((w, i) => {
      w.geometry = i === 2 ? this.trasera() : this.llanta(i % 2 ? -1 : 1)
    })
  }
  /** Persona al volante de los coches que circulan; -1 la quita. */
  conduce(n: number) {
    this.quien = n
    this.piloto?.removeFromParent()
    this.piloto = null
    if (this.det) this.refresca()
  }
  refresca() {
    if (this.m.d) {
      const g = piezasDos(this.m, this.color, this.det),
        p = this.partes
      this.body.geometry = p && !this.lejos ? g.cuadro : g.todo
      if (p) {
        p.dir.geometry = g.dir
        p.rd.geometry = g.rd
        p.rt.geometry = g.rt
        p.faro.geometry = g.faro
        p.piloto.geometry = g.piloto
        p.biela.visible = !!g.biela && !this.lejos
        if (g.biela) p.biela.geometry = g.biela
      }
      return
    }
    const g = piezas(this.m, this.color, !this.driven || this.lejos, this.livery, this.det)
    this.rota?.dispose()
    this.rota = this.bollos.length ? abolla(g.body, this.bollos) : null
    this.body.geometry = this.rota ?? g.body
    if (!this.m.f) return
    if (g.glass) {
      if (!this.vidrio) {
        this.vidrio = new THREE.Mesh(g.glass, cristal)
        this.vidrio.renderOrder = 2
        this.root.add(this.vidrio)
      }
      this.vidrio.geometry = g.glass
    }
    if (this.vidrio) this.vidrio.visible = !!g.glass
    if (this.quien >= 0 && !this.piloto && this.det) {
      const pol = this.livery === 'police',
        n = this.quien % 12
      this.piloto = new THREE.Mesh(
        una(`c${this.m.id}${n}${pol}`, () => conductor(this.m.f!, n, pol)),
        chapa,
      )
      this.root.add(this.piloto)
    }
    if (this.piloto) this.piloto.visible = this.det
    for (const k of ['luces', 'freno', 'atras'] as const) if (this.luces[k]) this.luces[k]!.geometry = g[k]
  }
  /** Hunde la chapa donde se ha recibido el golpe (coordenadas del mundo). */
  hunde(x: number, z: number, f: number) {
    if (this.m.two) return
    const [s, c] = this.dir,
      dx = x - this.x,
      dz = z - this.z,
      k = (n: number, t: number) => Math.max(-t, Math.min(t, n))
    this.bollos = [...this.bollos.slice(-7), { x: k(dx * c - dz * s, this.m.wid / 2), y: 0.6, z: k(dx * s + dz * c, this.m.len / 2), f }]
    this.refresca()
  }
  repara() {
    this.health = 100
    if (this.bollos.length) {
      this.bollos = []
      this.refresca()
    }
  }
  /** Deslizamiento de un vehículo golpeado que nadie controla. */
  inercia(dt: number, map: WorldMap, others: Vehicle[]) {
    this.aturdido = Math.max(0, this.aturdido - dt)
    if (!this.ex && !this.ez && !this.giro) return
    this.yaw += this.giro * dt
    let nx = this.x + this.ex * dt,
      nz = this.z + this.ez * dt
    const [s, c] = this.dir,
      r = this.m.wid * 0.5
    for (const o of [this.m.len * 0.3, -this.m.len * 0.3]) {
      const px = nx + s * o,
        pz = nz + c * o,
        q = map.collide(px, pz, r, this.y + 0.4)
      if (q.hit) {
        const ax = q.x - px,
          az = q.z - pz,
          l = Math.hypot(ax, az) || 1,
          n = (this.ex * ax + this.ez * az) / l
        nx += ax
        nz += az
        if (n < 0) {
          this.ex -= (ax / l) * n * 1.2
          this.ez -= (az / l) * n * 1.2
        }
        this.giro *= 0.6
      }
      for (const v of others)
        if (v !== this && Math.abs(v.x - px) < 5 && Math.abs(v.z - pz) < 5 && Math.abs(v.y - this.y) < 2)
          for (const oo of [v.m.len * 0.3, -v.m.len * 0.3]) {
            const ax = px - v.x - Math.sin(v.yaw) * oo,
              az = pz - v.z - Math.cos(v.yaw) * oo,
              l = Math.hypot(ax, az) || 0.01,
              R = r + v.m.wid * 0.5
            if (l < R) {
              choca(this, v, ax / l, az / l, px - (ax / l) * r, pz - (az / l) * r)
              nx += (ax / l) * Math.min(0.08, R - l)
              nz += (az / l) * Math.min(0.08, R - l)
            }
          }
    }
    if (map.inside(nx, nz, 19) && map.ground(nx, nz, this.y) - this.y < 0.5) {
      this.x = nx
      this.z = nz
    } else this.ex = this.ez = 0
    this.y += (map.ground(this.x, this.z, this.y) - this.y) * Math.min(1, dt * 14)
    frena(this, dt)
    this.place(map, Math.min(1, dt * 9), dt)
  }
  /** Luces de posición, freno y marcha atrás. */
  alumbra(night: number) {
    if (this.partes) {
      this.partes.faro.visible = night > 0.25
      this.partes.piloto.visible = !this.lejos && (this.frena || night > 0.25)
    }
    if (!this.m.f) return
    const on = { luces: (this.driven || this.quien >= 0) && night > 0.25, freno: this.frena, atras: this.marchaAtras },
      g = piezas(this.m, this.color, !this.driven, this.livery, this.det)
    if (g.azul && (this.rotativo || this.azul)) {
      if (!this.azul) {
        this.root.add((this.azul = new THREE.Mesh(g.azul[0], luz)))
        this.azul.add(halo())
      }
      // dos destellos por lado, como los de verdad
      const f = ((performance.now() / 90) % 12) | 0
      this.azul.visible = this.rotativo && f % 6 < 5 && f % 2 === 0
      this.azul.geometry = g.azul[f < 6 ? 0 : 1]
      const q = this.azul.geometry
      if (!q.boundingSphere) q.computeBoundingSphere()
      this.azul.children[0].position.copy(q.boundingSphere!.center)
    }
    for (const k of ['luces', 'freno', 'atras'] as const) {
      let q = this.luces[k]
      if (on[k] && !q) {
        q = this.luces[k] = new THREE.Mesh(g[k], k === 'luces' ? luz : k === 'freno' ? FRENO : ATRAS)
        this.root.add(q)
      }
      if (q) q.visible = on[k]
    }
  }
  /** Sombra de la carrocería y, si se pide, de las ruedas sueltas, que casi siempre queda bajo el coche. */
  proyecta(on: boolean, ruedas: boolean) {
    this.body.castShadow = on
    for (const w of this.wheels) w.castShadow = on && ruedas
    if (this.partes) {
      this.partes.rd.castShadow = this.partes.rt.castShadow = on
      this.partes.dir.castShadow = this.partes.biela.castShadow = on && ruedas
    }
  }
  /** Volante que gira y pantallas del cuadro y la radio: solo en el coche que conduce el jugador. */
  cabina(tex: THREE.Texture | null) {
    this.aro?.removeFromParent()
    this.pantalla?.removeFromParent()
    this.aro = this.pantalla = null
    const f = this.m.f
    if (!f || !tex) return
    const p = puesto(f)
    this.aro = new THREE.Mesh(
      una('v' + this.m.id, () => volante(f)),
      chapa,
    )
    this.aro.position.set(...p.volante)
    this.aro.rotation.x = p.incl
    this.pantalla = new THREE.Mesh(
      una('p' + this.m.id, () => pantallas(f)),
      new THREE.MeshBasicMaterial({ map: tex }),
    )
    this.root.add(this.aro, this.pantalla)
  }
  set(x: number, z: number, yaw: number, map: Level, y = 1e4) {
    this.x = x
    this.z = z
    this.yaw = yaw
    this.y = map.ground(x, z, y)
    this.v = 0
    this.deriva = this.slip = 0
    this.place(map, 1)
  }
  get dir() {
    return [Math.sin(this.yaw), Math.cos(this.yaw)]
  }
  /** Física arcade. Devuelve la fuerza del impacto, si lo hay. A gran velocidad se subdivide para no atravesar paredes. */
  step(dt: number, c: Controls, map: WorldMap, others: Vehicle[]) {
    const n = Math.max(1, Math.ceil(dt * 60 - 1e-8), Math.ceil((Math.abs(this.v) * dt) / 0.55))
    let hit = 0
    for (let i = 0; i < n; i++) hit = Math.max(hit, this.paso(dt / n, c, map, others))
    return hit
  }
  private paso(dt: number, c: Controls, map: WorldMap, others: Vehicle[]) {
    const m = this.m,
      off = ![7, 2, 6].includes(map.classAt(this.x, this.z)) && map.deckAt(this.x, this.z) < this.y - 1,
      pw = this.health > 0 && (this.fuel > 0 || m.energia === 'piernas') ? 1 : 0,
      two = !!m.two,
      y0 = this.yaw
    this.pedalea = m.tipo === 'bici' && c.gas > 0 && !c.brake
    const max = m.max * (off ? (m.campo ?? 0.5) : 1) * (this.health < 35 ? 0.6 : 1)
    if (c.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (two ? (m.tipo === 'moto' ? 13 : 7.5) : 16) * dt)
    else if (c.gas * this.v < -0.5) this.v += c.gas * (two ? (m.tipo === 'moto' ? 11 : 6) : 14) * dt
    else if (two && c.gas > 0) this.v += m.acc * pw * dt * Math.max(0, 1 - this.v / max) - (this.v > max ? (this.v - max) * 0.6 * dt : 0)
    else {
      const limite = c.gas < 0 ? (c.maniobra ? Math.min(1.2, m.rev) : m.rev) : max
      this.v += c.gas * m.acc * pw * dt * Math.max(-1, 1 - Math.abs(this.v) / limite)
    }
    this.frena = c.brake || c.gas * this.v < -0.5
    this.marchaAtras = (!c.brake && c.gas < 0 && this.v < 0.5) || this.v < -0.4
    this.v -=
      this.v * (off ? (m.campo ? 0.16 : 0.5) : c.gas ? 0 : two ? (m.tipo === 'moto' ? 0.2 : 0.05 + Math.abs(this.v) * 0.006) : 0.22) * dt
    if (Math.abs(this.v) > 1.5 && map.enMata(this.x, this.z)) this.v -= this.v * 2.6 * dt
    if (Math.abs(this.v) < 0.12 && !c.gas) this.v = 0
    const d = this.dir,
      gr = (map.ground(this.x + d[0] * 1.5, this.z + d[1] * 1.5, this.y) - map.ground(this.x - d[0] * 1.5, this.z - d[1] * 1.5, this.y)) / 3
    if (c.brake && Math.abs(this.v) < 0.12) this.v = 0
    else if (this.v || Math.abs(gr) > 0.25) this.v -= gr * (m.cuesta ?? 5) * dt
    this.steer += (c.steer - this.steer) * Math.min(1, dt * 8)
    const sp = Math.abs(this.v)
    this.yaw -=
      this.steer *
      Math.sign(this.v) *
      Math.min(1, sp / (two ? 2.6 : 5)) *
      Math.min(2.1 / (1 + sp * 0.045), (m.agarre * 1.12) / Math.max(1, sp)) *
      dt
    this.slip = sp > 9 ? Math.abs(this.steer) * (c.brake ? 1 : 0.35) : 0
    // Al frenar, el morro gira más que la trayectoria. Conservamos la velocidad y recuperamos el agarre de forma progresiva.
    const objetivo = !two && !off && this.frena && this.v > 9 && !this.vy ? 0.15 * this.steer * THREE.MathUtils.smoothstep(sp, 9, 17) : 0
    this.deriva += (objetivo - this.deriva) * Math.min(1, dt * 9)
    if (sp < 3 || Math.abs(this.deriva) < 0.0001) this.deriva = 0
    if (c.gas && m.energia !== 'piernas')
      this.fuel = Math.max(0, this.fuel - dt * (m.energia === 'bateria' ? 0.07 : two ? 0.035 : 0.06) * Math.abs(c.gas))
    if (two) {
      const w = Math.atan2(Math.sin(this.yaw - y0), Math.cos(this.yaw - y0)) / dt
      this.lado += (-Math.max(-0.62, Math.min(0.62, Math.atan((w * this.v) / 9.8))) - this.lado) * Math.min(1, dt * 7)
      this.roll = this.lado - (sp < 0.35 ? 0.07 : 0)
    }
    this.yaw += this.giro * dt
    const rumbo = this.yaw + this.deriva
    let nx = this.x + (Math.sin(rumbo) * this.v + this.ex) * dt,
      nz = this.z + (Math.cos(rumbo) * this.v + this.ez) * dt,
      hit = 0
    if (this.ex || this.ez || this.giro) {
      frena(this, dt)
      frena(this, dt * 0.6)
    }
    const r = m.wid * (two ? 0.42 : 0.5)
    for (const o of [m.len * 0.33, 0, -m.len * 0.33]) {
      const px = nx + Math.sin(this.yaw) * o,
        pz = nz + Math.cos(this.yaw) * o,
        q = map.collide(px, pz, r, this.y + 0.4)
      if (q.hit) {
        const ax = q.x - px,
          az = q.z - pz,
          l = Math.hypot(ax, az) || 1,
          im = Math.abs((Math.sin(rumbo) * ax + Math.cos(rumbo) * az) / l) * sp
        nx += ax
        nz += az
        if (im > hit) {
          hit = im
          this.impacto = { x: q.x - (ax / l) * r, z: q.z - (az / l) * r, con: null }
        }
        this.v *= 1 - Math.min(0.9, im / (sp + 1))
        if (im > 3) {
          const lx = Math.sin(this.yaw) * o,
            lz = Math.cos(this.yaw) * o
          this.giro = Math.max(-2.2, Math.min(2.2, this.giro + ((lz * ax - lx * az) / l) * im * 0.06))
          this.ex += (ax / l) * im * 0.18
          this.ez += (az / l) * im * 0.18
        }
      }
      for (const v of others) {
        if (v === this || Math.abs(v.x - px) > 6 || Math.abs(v.z - pz) > 6 || Math.abs(v.y - this.y) > 2) continue
        for (const oo of [v.m.len * 0.3, -v.m.len * 0.3]) {
          const ax = px - v.x - Math.sin(v.yaw) * oo,
            az = pz - v.z - Math.cos(v.yaw) * oo,
            l = Math.hypot(ax, az) || 0.01,
            R = r + v.m.wid * 0.5
          if (l < R) {
            nx += (ax / l) * (R - l)
            nz += (az / l) * (R - l)
            const cx = px - (ax / l) * r,
              cz = pz - (az / l) * r,
              f = choca(this, v, ax / l, az / l, cx, cz) * 0.8
            if (f > hit) {
              hit = f
              this.impacto = { x: cx, z: cz, con: v }
            }
          }
        }
      }
    }
    if (!map.inside(nx, nz, 19)) {
      nx = this.x
      nz = this.z
      this.v = 0
    }
    // pendientes imposibles: el coche no trepa por los taludes
    const ny = map.ground(nx, nz, this.y)
    if (ny - this.y > 0.55 + sp * dt) {
      hit = Math.max(hit, sp * 0.6)
      this.v *= -0.2
      nx = this.x
      nz = this.z
    }
    this.x = nx
    this.z = nz
    const g = map.ground(nx, nz, this.y)
    if (this.y > g + 0.12) {
      this.vy -= 22 * dt
      this.y = Math.max(g, this.y + this.vy * dt)
    } else {
      this.y += (g - this.y) * Math.min(1, dt * 18)
      this.vy = 0
    }
    if (this.aro) this.aro.rotation.z = this.steer * 2.3
    const w = map.water(nx, nz)
    this.sunk = w !== null && w > this.y + 0.9
    if (hit > 3.5 && performance.now() - this.lastHit > 350) {
      this.lastHit = performance.now()
      this.health = Math.max(0, this.health - (hit - 2.5) * 1.5)
    } else if (hit > 3.5) hit = 0
    this.place(map, Math.min(1, dt * 10), dt)
    return hit
  }
  place(map: Level, k: number, dt = 0) {
    const a = this.m.len * 0.35,
      b = this.m.wid * 0.5,
      [dx, dz] = this.dir,
      h = (u: number, v: number) => map.ground(this.x + dx * u + dz * v, this.z + dz * u - dx * v, this.y)
    const f = h(a, 0),
      r = h(-a, 0),
      l = h(0, b),
      q = h(0, -b),
      F = new THREE.Vector3(dx * 2 * a, THREE.MathUtils.clamp(f - r, -2.5, 2.5), dz * 2 * a),
      S = new THREE.Vector3(dz * 2 * b, this.m.two ? 0 : THREE.MathUtils.clamp(l - q, -0.9, 0.9), -dx * 2 * b)
    this.up.lerp(F.clone().cross(S).normalize(), k).normalize()
    F.normalize()
    const X = new THREE.Vector3().crossVectors(this.up, F).normalize(),
      Z = new THREE.Vector3().crossVectors(X, this.up)
    this.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, this.up, Z))
    this.root.position.set(this.x, this.y, this.z)
    if (this.m.two) {
      this.root.rotateZ(this.roll)
      if (Math.abs(this.roll) > 0.8) this.root.position.y += 0.22
      this.anima(dt)
    }
    if (this.driven)
      this.wheels.forEach((w, i) => {
        w.rotation.x += (this.v * dt) / this.m.wheel
        w.rotation.y = i < 2 ? -this.steer * 0.5 : 0
      })
  }
}
