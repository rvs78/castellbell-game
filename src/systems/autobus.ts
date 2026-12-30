/** Autobús municipal Bauma – Borràs – Vilar. Recorrido, paradas y librea ficticios: no consta una línea urbana vigente. */
import { DICE } from '../places/content'
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import { mandos, reloj } from '../juegos/marco'
import { el, eur, $ } from '../ui/ui'
import { Geo } from '../world/geo'
import { boxRing } from '../world/map'
import { GLASS, METAL, SMOOTH, solid } from '../world/surface'
import { FICHAS } from '../vehicles/cars'
import { Vehicle, type Model } from '../vehicles/vehicle'

export const PRECIO = 1.5,
  PARA = 9,
  VEL = 11.5
export const PARADAS = [
  { id: 'bauma', nombre: 'La Bauma' },
  { id: 'renfe', nombre: 'Estació' },
  { id: 'ajuntament', nombre: 'El Borràs' },
  { id: 'cap', nombre: 'Avinguda' },
  { id: 'vilar', nombre: 'El Vilar' },
]
interface Parada {
  n: number
  s: number
  x: number
  z: number
  dir: 1 | -1
}
/** Suaviza una línea recortando esquinas. */
export function suaviza(p: [number, number][], n = 2) {
  for (; n > 0; n--) {
    const o: [number, number][] = [p[0]]
    for (let i = 0; i + 1 < p.length; i++) {
      const [a, b] = p[i],
        [c, d] = p[i + 1]
      o.push([a * 0.75 + c * 0.25, b * 0.75 + d * 0.25], [a * 0.25 + c * 0.75, b * 0.25 + d * 0.75])
    }
    o.push(p[p.length - 1])
    p = o
  }
  return p
}
class Bus extends Vehicle {
  constructor(m: Model) {
    super(m, '#f2f0e8')
    const G = new Geo(),
      c = (l: number, w: number, h: number, d: number, x: number, y: number, z: number, k: string, rx = 0) => {
        G.layer = l
        G.box(w, h, d, x, y + h / 2, z, k, 0, 0, rx)
        G.layer = 0
      },
      A = '#1f6f8f',
      B = '#f2f0e8'
    c(SMOOTH, 2.46, 1, 10.5, 0, 0.38, 0, A)
    c(SMOOTH, 2.5, 0.16, 10.54, 0, 1.3, 0, '#f4b730')
    c(GLASS, 2.44, 1.2, 10.44, 0, 1.42, 0, '#3c5561')
    c(SMOOTH, 2.5, 0.34, 10.5, 0, 2.6, 0, B)
    c(SMOOTH, 2.3, 0.1, 10.2, 0, 2.93, 0, '#dcd9cf')
    c(SMOOTH, 1.5, 0.22, 2.2, 0, 3, -1.5, '#cfccc2')
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) c(SMOOTH, 0.05, 1.22, 0.13, s * 1.225, 1.41, -4.6 + i * 1.5, B)
      for (const z of [3.05, -2.75]) {
        G.layer = METAL
        G.cyl(0.62, 0.62, 0.1, s * 1.2, 0.52, z, '#15181a', 20, 0, 0, Math.PI / 2)
        G.cyl(0.48, 0.48, 0.34, s * 1.09, 0.48, z, '#1b1c1e', 20, 0, 0, Math.PI / 2)
        G.cyl(0.25, 0.25, 0.36, s * 1.1, 0.48, z, '#b9bec2', 14, 0, 0, Math.PI / 2)
        G.layer = 0
      }
      c(METAL, 0.06, 0.3, 0.2, s * 1.36, 2.1, 5.2, '#1b1e22')
      c(0, 0.5, 0.16, 0.04, s * 0.85, 0.75, 5.26, '#fff6da')
      c(0, 0.16, 0.34, 0.04, s * 1.05, 0.8, -5.26, '#b3161a')
      c(0, 0.16, 0.16, 0.04, s * 1.05, 1.16, -5.26, '#e08a2a')
    }
    // puertas a la derecha, parabrisas y matrícula genérica
    for (const z of [4.25, 0.15]) {
      c(GLASS, 0.04, 2.05, 1.15, -1.245, 0.48, z, '#46606c')
      for (const q of [-0.58, 0, 0.58]) c(SMOOTH, 0.06, 2.05, 0.05, -1.25, 0.48, z + q, '#30363a')
    }
    c(GLASS, 2.2, 1.35, 0.04, 0, 1.3, 5.25, '#4b6672')
    c(METAL, 0.03, 0.9, 0.02, 0.35, 1.35, 5.29, '#15181a')
    c(SMOOTH, 2.3, 0.28, 0.1, 0, 0.3, 5.25, '#23282c')
    c(SMOOTH, 2.3, 0.28, 0.1, 0, 0.3, -5.25, '#23282c')
    this.body.geometry = G.build()
    this.body.material = solid
  }
  override activate() {}
  override refresca() {}
  override detalle() {}
  override conduce() {}
  override alumbra() {}
  override hunde() {}
  override repara() {}
}
class Linea {
  p: [number, number][] = []
  l: number[] = [0]
  paradas: Parada[] = []
  bus: Bus
  s = 0
  v = 0
  quieto = 6
  atasco = 0
  pasajero = false
  rotulo: THREE.Mesh
  private tex = new Map<string, THREE.Texture>()
  poste = new THREE.Group()
  constructor(private g: Game) {
    const G = g.life.graph,
      N = PARADAS.map(q => {
        const o = g.map.place(q.id)
        return G.nearest(o.x, o.z)
      }),
      ida = N.map((_, i) => i),
      orden = [...ida, ...ida.slice(1, -1).reverse(), 0],
      pts: [number, number][] = [],
      marca: { n: number; i: number; dir: 1 | -1 }[] = []
    for (let k = 0; k + 1 < orden.length; k++) {
      const r = G.path(N[orden[k]], N[orden[k + 1]])
      marca.push({ n: orden[k], i: pts.length, dir: k < N.length - 1 ? 1 : -1 })
      for (let i = 0; i + 1 < r.length; i++) {
        const a = G.pos(r[i]),
          b = G.pos(r[i + 1]),
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          q = Math.hypot(dx, dz) || 1,
          hw = G.adj[r[i]].find(e => e.to === r[i + 1])?.hw ?? 1.6,
          o = Math.min(1.7, hw * 0.5 + 0.3)
        pts.push([a[0] - (dz / q) * o, a[1] + (dx / q) * o], [b[0] - (dz / q) * o, b[1] + (dx / q) * o])
      }
    }
    // se conserva a qué tramo pertenece cada parada antes de suavizar
    const donde = marca.map(m => pts[Math.min(m.i + 1, pts.length - 1)])
    pts.push(pts[0])
    this.p = suaviza(pts.filter((q, i) => !i || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 0.6))
    for (let i = 1; i < this.p.length; i++)
      this.l[i] = this.l[i - 1] + Math.hypot(this.p[i][0] - this.p[i - 1][0], this.p[i][1] - this.p[i - 1][1])
    let desde = 0
    marca.forEach((m, k) => {
      let b = 1e9,
        j = desde
      for (let i = desde; i < this.p.length; i++) {
        const d = Math.hypot(this.p[i][0] - donde[k][0], this.p[i][1] - donde[k][1])
        if (d < b - 0.01) {
          b = d
          j = i
        }
        if (b < 1.5 && d > 40) break
      }
      desde = j
      const s = Math.max(k ? 0 : 8, this.l[j]),
        [x, z, yaw] = this.en(s)
      let px = x,
        pz = z
      for (const o of [2.6, 3.2, 3.8, 4.6, 5.4]) {
        px = x - Math.cos(yaw) * o + Math.sin(yaw) * 4
        pz = z + Math.sin(yaw) * o + Math.cos(yaw) * 4
        if (!g.map.blocked(px, pz, 0.5, g.map.ground(px, pz, 1e4) + 0.4) && g.map.classAt(px, pz) !== 4) break
      }
      this.paradas.push({ n: m.n, s, x: px, z: pz, dir: m.dir })
    })
    this.senales()
    const m: Model = {
      id: 'bus',
      name: 'autobús',
      len: 10.6,
      wid: 2.5,
      h: 3.1,
      max: 20,
      rev: 2,
      acc: 2,
      agarre: 10,
      wheel: 0.48,
      raro: true,
      seat: [0, 4],
      f: FICHAS.proace,
    }
    this.bus = new Bus(m)
    this.rotulo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.3), new THREE.MeshBasicMaterial())
    this.rotulo.position.set(0, 2.77, 5.27)
    this.bus.root.add(this.rotulo)
    g.scene.add(this.bus.root, this.poste)
    g.life.linea.push(this.bus)
    this.s = this.paradas[2].s - 60
    this.quieto = 0
  }
  get largo() {
    return this.l[this.l.length - 1]
  }
  en(s: number): [number, number, number] {
    const L = this.largo
    s = ((s % L) + L) % L
    let a = 0,
      b = this.l.length - 1
    while (b - a > 1) {
      const m = (a + b) >> 1
      if (this.l[m] <= s) a = m
      else b = m
    }
    const k = (s - this.l[a]) / (this.l[b] - this.l[a] || 1),
      p = this.p[a],
      q = this.p[b]
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(q[0] - p[0], q[1] - p[1])]
  }
  private letrero(t: string) {
    let x = this.tex.get(t)
    if (!x) {
      const c = document.createElement('canvas')
      c.width = 256
      c.height = 46
      const g = c.getContext('2d')!
      g.fillStyle = '#15181a'
      g.fillRect(0, 0, 256, 46)
      g.fillStyle = '#ffb52e'
      g.font = '700 34px "Barlow Semi Condensed",sans-serif'
      g.textAlign = 'center'
      g.fillText(t, 128, 35)
      x = new THREE.CanvasTexture(c)
      x.colorSpace = THREE.SRGBColorSpace
      this.tex.set(t, x)
    }
    return x
  }
  private senales() {
    const G = new Geo()
    for (const q of this.paradas) {
      const y = this.g.map.ground(q.x, q.z, 1e4),
        [, , a] = this.en(q.s),
        u = (r: number, f: number): [number, number] => [q.x + Math.cos(a) * r + Math.sin(a) * f, q.z - Math.sin(a) * r + Math.cos(a) * f]
      G.layer = METAL
      G.cyl(0.045, 0.045, 2.6, q.x, y + 1.3, q.z, '#aab1b5', 8)
      this.g.life.despeja(q.x, q.z, 8)
      G.layer = SMOOTH
      G.box(0.6, 0.6, 0.05, q.x, y + 2.45, q.z, '#1f6f8f', a)
      G.layer = 0
      for (const s of [-1, 1]) {
        const f = s * 0.03,
          [bx, bz] = u(0, f)
        G.box(0.4, 0.24, 0.01, bx, y + 2.5, bz, '#f4f6f6', a)
        G.box(0.34, 0.1, 0.012, bx, y + 2.54, bz, '#1f6f8f', a)
      }
      const [hx, hz] = u(0, 0.035)
      G.box(0.34, 0.5, 0.02, hx, y + 1.5, hz, '#f4f1e6', a)
      this.g.map.addSolid({ r: boxRing(q.x, q.z, 0.07, 0.07), bottom: y - 1, top: y + 2.7 })
    }
    const m = new THREE.Mesh(G.build(), solid)
    m.castShadow = true
    this.poste.add(m)
  }
  /** Parada en la que está, si tiene las puertas abiertas. */
  get en_() {
    return this.quieto > 0 ? (this.paradas.find(q => Math.abs(q.s - this.s) < 2) ?? null) : null
  }
  proxima(s = this.s) {
    return this.paradas.find(q => q.s > s + 0.02) ?? this.paradas[0]
  }
  falta(q: Parada) {
    const d = q.s - this.s
    return d < -2 ? d + this.largo : Math.max(0, d)
  }
  lleva(q: Parada, antes = 0) {
    this.s = (q.s - antes + this.largo) % this.largo
    this.v = 0
    this.quieto = antes ? 0 : PARA
    const [x, z, y] = this.en(this.s)
    this.bus.set(x, z, y, this.g.map)
  }
  paso(dt: number) {
    const b = this.bus,
      g = this.g,
      q = this.proxima(),
      d = this.falta(q),
      fin = [...PARADAS]
    b.ex = b.ez = b.giro = 0
    if (this.quieto > 0) {
      this.quieto -= dt
      this.v = 0
      if (this.quieto <= 0) this.s += 0.1
    } else {
      const [x, z, a] = this.en(this.s),
        [, , c] = this.en(this.s + 9),
        giro = Math.abs(Math.atan2(Math.sin(c - a), Math.cos(c - a)))
      let m = Math.min(VEL * (1 - Math.min(0.68, giro * 0.75)), Math.sqrt(2 * 1.5 * Math.max(0, d)) + 0.4)
      if (Math.hypot(b.x - g.x, b.z - g.z) < 190 && this.atasco < 9) {
        const s = Math.sin(a),
          k = Math.cos(a),
          delante = (X: number, Z: number, r: number) => {
            const f = (X - x) * s + (Z - z) * k,
              l = Math.abs((X - x) * k - (Z - z) * s)
            return f > 0 && f < 9.5 + this.v * 0.9 && l < 1.3 + r
          }
        let para = !this.pasajero && !g.room && Math.abs(g.y - b.y) < 3 && delante(g.x, g.z, 0.5)
        for (const v of g.life.all())
          if (
            v !== b &&
            Math.abs(v.x - x) < 22 &&
            Math.abs(v.z - z) < 22 &&
            Math.abs(v.y - b.y) < 3 &&
            (Math.abs(v.v) > 0.3 || g.life.cops.some(q => q.v === v) || v === g.car) &&
            delante(v.x, v.z, 0.7)
          )
            para = true
        for (const w of g.life.peds) if (Math.abs(w.x - x) < 20 && Math.abs(w.z - z) < 20 && delante(w.x, w.z, 0.4)) para = true
        if (para) {
          m = 0
          if (this.atasco < 3 && this.atasco + dt >= 3) g.audio.play('horn', 0.5)
          this.atasco += dt
        } else this.atasco = Math.max(0, this.atasco - dt * 2)
      } else if (this.atasco >= 9) {
        this.atasco += dt
        if (this.atasco > 13) this.atasco = 0
      }
      this.v += Math.max(-5.5 * dt, Math.min(1.7 * dt, m - this.v))
      this.v = Math.max(0, this.v)
      this.s = (this.s + this.v * dt) % this.largo
      if (d < 0.8) {
        this.s = q.s
        this.quieto = PARA
        this.v = 0
        if (Math.hypot(b.x - g.x, b.z - g.z) < 30) g.audio.play('door', 0.6)
      }
    }
    const [x1, z1] = this.en(this.s + 3),
      [x0, z0] = this.en(this.s - 3)
    b.x = (x0 + x1) / 2
    b.z = (z0 + z1) / 2
    b.yaw = Math.atan2(x1 - x0, z1 - z0)
    b.v = this.v
    const y = g.map.ground(b.x, b.z, b.y + 1.5)
    b.y += (y - b.y) * Math.min(1, dt * 10)
    if (Math.abs(y - b.y) > 4) b.y = y
    b.place(g.map, Math.min(1, dt * 6))
    const L = Math.hypot(b.x - g.x, b.z - g.z)
    b.root.visible = L < 240
    ;(this.rotulo.material as THREE.MeshBasicMaterial).map = this.letrero(q.dir > 0 || q.n === fin.length - 1 ? 'EL VILAR' : 'LA BAUMA')
  }
}
export let linea: Linea | null = null
async function viaja(g: Game, L: Linea, aqui: Parada, enParada: boolean) {
  const otras = PARADAS.map((q, n) => ({ ...q, n })).filter(q => q.n !== aqui.n),
    d = g.state.d,
    min = Math.max(1, Math.round(L.falta(aqui) / 8 / 60))
  const i = await g.ui.card(
    enParada ? 'Autobús municipal' : `Parada: ${PARADAS[aqui.n].nombre}`,
    enParada ? DICE.autobus : `El próximo pasa en ${min} min. ¿Adónde vas?`,
    otras.map(q => ({ t: q.nombre, price: eur(PRECIO), off: d.money < PRECIO })),
    { close: 'Ahora no', voz: [enParada ? 'conductor' : null] },
  )
  if (i < 0 || !g.state.pay(PRECIO)) return
  const meta = otras[i].n
  g.mode = 'busy'
  g.audio.play('coin')
  if (!L.en_ || L.en_.n !== aqui.n)
    await g.ui.fade(() => {
      L.lleva(aqui)
    })
  L.quieto = Math.max(L.quieto, 1.6)
  L.pasajero = true
  g.me.root.visible = false
  g.audio.play('door')
  const M = mandos(),
    cuadro = reloj(),
    hud = $('#hud'),
    caja = el('div', 'padel viaje'),
    info = el('div', 'tanteo'),
    salta = el('button', 'sec'),
    vista = el('button', 'sec cam'),
    baja = el('button', 'sec baja')
  info.setAttribute('role', 'status')
  salta.textContent = 'Saltar al destino'
  vista.textContent = 'Ventanilla'
  baja.textContent = 'Bajar en la próxima'
  let dentro = false,
    salto = false,
    pide = false,
    texto = ''
  salta.onclick = () => {
    salto = true
  }
  vista.onclick = () => {
    dentro = !dentro
    vista.textContent = dentro ? 'Vista exterior' : 'Ventanilla'
  }
  baja.onclick = () => {
    pide = true
    baja.textContent = 'Parada solicitada'
    g.audio.play('bell', 0.4)
  }
  caja.append(info, vista, baja, salta)
  document.body.append(caja)
  hud.classList.add('pescando', 'volando')
  const ojo = new THREE.Vector3(),
    mira = new THREE.Vector3()
  g.fija = [ojo, mira]
  let salio = false,
    fin: Parada | null = null
  try {
    while (!fin) {
      const dt = await cuadro(),
        b = L.bus,
        [s, c] = b.dir
      M.lee()
      if (M.fuera) {
        pide = true
        M.suelta()
      }
      g.x = b.x
      g.z = b.z
      g.y = b.y
      g.yaw = g.camYaw = b.yaw
      void dt
      if (!L.en_) salio = true
      if (salto) {
        salto = false
        const q = L.paradas.filter(q => q.n === meta).sort((a, e) => L.falta(a) - L.falta(e))[0]
        await g.ui.fade(() => {
          L.lleva(q)
        })
        salio = true
      }
      const q = L.en_
      if (q && salio && (q.n === meta || pide)) fin = q
      const n = L.proxima(),
        t = q ? `Parada: ${PARADAS[q.n].nombre}` : `Próxima parada: ${PARADAS[n.n].nombre}`
      if (t !== texto) info.textContent = texto = t
      if (dentro) {
        ojo.set(b.x - c * 1.34 + s * 2.2, b.y + 2.05, b.z + s * 1.34 + c * 2.2)
        mira.set(ojo.x - c * 7 + s * 9, ojo.y - 0.7, ojo.z + s * 7 + c * 9)
      } else {
        ojo.set(b.x - s * 14 + c * 2.5, Math.max(b.y + 5.6, g.map.terrain(b.x - s * 14, b.z - c * 14) + 2), b.z - c * 14 - s * 2.5)
        mira.set(b.x + s * 5, b.y + 1.6, b.z + c * 5)
      }
      g.audio.engine(true, L.v, L.v > 0.5 ? 0.3 : 0, { base: 30, tono: 40, grano: 1.5, marchas: 5 }, 20)
    }
  } finally {
    M.suelta()
    caja.remove()
    g.fija = null
    g.audio.engine(false)
    hud.classList.remove('pescando', 'volando')
    L.pasajero = false
    g.me.root.visible = true
    const p = fin ?? L.proxima(),
      q = g.free(p.x, p.z)
    g.x = q[0]
    g.z = q[1]
    g.y = g.map.ground(q[0], q[1], 1e4)
    g.mode = 'walk'
    g.input.take('action')
  }
  g.audio.play('door')
  L.quieto = Math.max(L.quieto, 3)
  g.ui.toast(`Has llegado: ${PARADAS[fin!.n].nombre}`, 'good')
  g.state.emit({ type: 'bus', id: PARADAS[fin!.n].id })
  g.save()
}
export const autobus: Modulo = {
  calle(g, pon) {
    const L = linea
    if (!L) return
    const q = L.paradas.find(q => Math.hypot(q.x - g.x, q.z - g.z) < 2.6),
      e = L.en_
    if (e && Math.hypot(e.x - g.x, e.z - g.z) < 7) pon('Subir al autobús', 6, () => viaja(g, L, e, true))
    else if (q) pon('Esperar el autobús', 4.2, () => viaja(g, L, q, false))
  },
  update(g, dt) {
    if (!linea) {
      if (g.time > 1.5) {
        linea = new Linea(g)
        g.expuesto.linea = linea
      }
      return
    }
    if (!g.room) linea.paso(Math.min(dt, 0.1))
  },
}
