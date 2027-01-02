/** Encargos de vecinos: diálogo por opciones, búsqueda, entrega y recompensa. Con diez completos termina el juego. */
import { rolEncargo } from '../audio/voces'
import { DICE } from '../places/content'
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { GameEvent } from './state'
import datos from '../places/datos/encargos.json'
import { fija, type Figure } from '../player/people'
import { Geo, flat } from '../world/geo'
import { pantallaFinal } from '../ui/final'
import { cuenta } from '../ui/estadisticas'
import { el, eur, $ } from '../ui/ui'

export const META = 10
interface Punto {
  p: string
  d: number
  u: number
}
type Tarea =
  | { tipo: 'busca'; objeto: string; nombre: string; en: Punto }
  | { tipo: 'compra'; item: string; n: number }
  | { tipo: 'hecho'; evento: string; id?: string; n?: number }
/** Respuesta: texto, a qué nodo lleva (`si` acepta, `no` rechaza) y cuánto cambia el pago. */
type Respuesta = [string, string, number?]
/** Respuesta al entregar: texto, propina, réplica y, si se queda lo ajeno, `robo`. */
type Entrega = [string, number, string, string?]
export interface Encargo {
  id: string
  quien: string
  /** Persona del reparto. */ cara: string
  idioma: 'es' | 'ca'
  sitio: Punto
  titulo: string
  resumen: string
  tarea: Tarea
  premio: { euros: number; item?: string }
  espera: string
  dialogo: Record<string, { t: string; r: Respuesta[] }>
  vuelta: { t: string; r: Entrega[] }
}
export interface Activo {
  id: string
  n: number
  extra: number
}
export interface Libreta {
  encargos?: { hechos: string[]; activo: Activo | null; ofrecidos: string[] }
  fin?: boolean
  truco?: boolean
}
export const ENCARGOS = datos as unknown as Encargo[]
export const libreta = (d: Libreta) => (d.encargos ??= { hechos: [], activo: null, ofrecidos: [] })
export const encargo = (d: Libreta) => {
  const a = libreta(d).activo
  return a ? (ENCARGOS.find(e => e.id === a.id) ?? null) : null
}
/** Apunta un suceso del juego en el encargo en curso. */
export function anota(d: Libreta, e: Pick<GameEvent, 'type' | 'id' | 'n'>) {
  const a = libreta(d).activo,
    t = encargo(d)?.tarea
  if (!a || t?.tipo !== 'hecho' || t.evento !== e.type || (t.id && t.id !== e.id)) return false
  a.n = Math.min(t.n ?? 1, a.n + (e.n ?? 1))
  return true
}
/** Si ya se puede volver a cobrar. */
export function listo(d: Libreta & { bag: Record<string, number> }) {
  const a = libreta(d).activo,
    t = encargo(d)?.tarea
  return !!a && !!t && (t.tipo === 'compra' ? (d.bag[t.item] ?? 0) >= t.n : a.n >= (t.tipo === 'hecho' ? (t.n ?? 1) : 1))
}
export function acepta(d: Libreta, id: string, extra = 0) {
  const l = libreta(d)
  if (l.activo || l.hechos.includes(id)) return false
  l.activo = { id, n: 0, extra }
  return true
}
/** Cierra el encargo. Devuelve lo que se cobra y si con él se llega al final. */
export function cierra(d: Libreta, propina: number) {
  const l = libreta(d),
    e = encargo(d)
  if (!e || !l.activo) return null
  const euros = Math.max(5, e.premio.euros + l.activo.extra + propina)
  l.hechos.push(e.id)
  l.activo = null
  const final = l.hechos.length >= META && !d.fin
  if (final) d.fin = true
  return { euros, final, n: l.hechos.length }
}

interface Vecino {
  e: Encargo
  x: number
  z: number
  y: number
  yaw: number
  a: Figure | null
  marca: THREE.Sprite
}
let gente: Vecino[] | null = null,
  cosa: { id: string; o: THREE.Group; x: number; z: number; y: number } | null = null,
  oye: Game['state'] | null = null,
  ofrece = 45,
  tick = 0,
  hablando = false
const signos = new Map<string, THREE.SpriteMaterial>()
function signo(t: string) {
  let m = signos.get(t)
  if (!m) {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const g = c.getContext('2d')!
    g.fillStyle = t === '!' ? '#f4b730' : '#2f9d57'
    g.beginPath()
    g.arc(32, 32, 28, 0, 7)
    g.fill()
    g.lineWidth = 5
    g.strokeStyle = '#fff'
    g.stroke()
    g.fillStyle = t === '!' ? '#10204a' : '#fff'
    g.font = '700 44px "Barlow Semi Condensed",sans-serif'
    g.textAlign = 'center'
    g.fillText(t, 32, 47)
    const x = new THREE.CanvasTexture(c)
    x.colorSpace = THREE.SRGBColorSpace
    signos.set(t, (m = new THREE.SpriteMaterial({ map: x, transparent: true, depthWrite: false })))
  }
  return m
}
export function punto(g: Game, q: Punto): [number, number] {
  const p = g.map.place(q.p)
  return g.free(p.x + p.nx * q.d + p.nz * q.u, p.z + p.nz * q.d - p.nx * q.u)
}
function objeto(id: string) {
  const G = new Geo(),
    o = new THREE.Group()
  if (id === 'claus') {
    G.add(new THREE.TorusGeometry(0.045, 0.008, 6, 14).rotateX(Math.PI / 2), '#c9ced2', new THREE.Matrix4().setPosition(0, 0.02, 0))
    G.box(0.03, 0.008, 0.12, 0.05, 0.02, 0.07, '#d9b25a', 0.5)
    G.box(0.03, 0.008, 0.11, -0.04, 0.02, 0.08, '#b9bec2', -0.4)
    G.box(0.05, 0.02, 0.07, -0.06, 0.02, -0.04, '#2467c9', 0.3)
  } else if (id === 'collar') {
    G.add(new THREE.TorusGeometry(0.09, 0.014, 6, 18).rotateX(Math.PI / 2), '#c9302c', new THREE.Matrix4().setPosition(0, 0.02, 0))
    G.box(0.05, 0.008, 0.03, 0.1, 0.02, 0.02, '#d9b25a')
  } else if (id === 'pilota') {
    G.ball(0.12, 0, 0.12, 0, '#f7f7f2')
    for (let k = 0; k < 6; k++) G.ball(0.035, Math.cos(k) * 0.095, 0.12 + Math.sin(k * 2.4) * 0.06, Math.sin(k) * 0.095, '#1b1c1e')
  } else if (id === 'rellotge') {
    G.cyl(0.05, 0.05, 0.018, 0, 0.02, 0, '#d9b25a', 18)
    G.cyl(0.042, 0.042, 0.02, 0, 0.022, 0, '#f7f3e6', 18)
    G.box(0.004, 0.003, 0.03, 0, 0.034, 0.012, '#1b1c1e')
    G.add(new THREE.TorusGeometry(0.016, 0.005, 5, 10).rotateX(Math.PI / 2), '#d9b25a', new THREE.Matrix4().setPosition(0, 0.02, -0.062))
  } else if (id === 'llibre') {
    G.box(0.17, 0.035, 0.24, 0, 0.02, 0, '#7b2230', 0.3)
    G.box(0.16, 0.027, 0.236, 0.008, 0.021, 0, '#f1ead8', 0.3)
  } else {
    G.box(0.13, 0.03, 0.1, 0, 0.02, 0, '#5b3622')
    G.box(0.11, 0.01, 0.085, 0.012, 0.04, 0.01, '#7fa67a', 0.12)
  }
  const m = new THREE.Mesh(G.build(), flat)
  m.castShadow = true
  m.scale.setScalar(1.7)
  const s = new THREE.Sprite(signo('!'))
  s.scale.setScalar(0.32)
  s.position.y = 0.75
  o.add(m, s)
  return o
}
const cerca = (g: Game, v: { x: number; z: number }) => Math.hypot(v.x - g.x, v.z - g.z)
/** Adónde hay que ir ahora. */
function destino(g: Game) {
  const d = g.state.d,
    e = encargo(d)
  if (!e) return null
  const v = gente!.find(q => q.e === e)!,
    t = e.tarea
  if (listo(d)) return { x: v.x, z: v.z, name: `Vuelve con ${e.quien}` }
  if (t.tipo === 'busca') return cosa ? { x: cosa.x, z: cosa.z, name: e.resumen } : null
  const k =
    t.tipo === 'compra'
      ? t.item === 'caramels'
        ? 'estanc'
        : 'bonarea'
      : { card: t.id, bus: 'ajuntament', arcade: 'jackpot', padel: 'padel', fish: 'pontvell' }[t.evento]
  const p = k ? g.map.place(k) : null
  const n = t.tipo === 'hecho' && (t.n ?? 1) > 1 ? ` (${libreta(d).activo!.n} de ${t.n})` : ''
  return { x: p?.x ?? NaN, z: p?.z ?? NaN, name: e.resumen + n }
}
async function conversa(g: Game, v: Vecino) {
  if (hablando) return
  hablando = true
  const d = g.state.d,
    l = libreta(d),
    e = v.e,
    vert = innerHeight > innerWidth,
    ojo = new THREE.Vector3(),
    a = new THREE.Vector3(v.x, v.y + (vert ? 0.85 : 1.2), v.z),
    L = Math.max(0.1, cerca(g, v)),
    dx = (g.x - v.x) / L,
    dz = (g.z - v.z) / L,
    modo = g.mode
  g.mode = 'busy'
  g.speed = 0
  g.yaw = Math.atan2(-dx, -dz)
  v.yaw = Math.atan2(dx, dz)
  if (v.a) v.a.pose = 'talk'
  ojo.set(v.x + dx * (vert ? 2.9 : 2.2) + dz * 0.8, v.y + 1.6, v.z + dz * (vert ? 2.9 : 2.2) - dx * 0.8)
  g.fija = [ojo, a]
  g.me.root.visible = false
  v.marca.visible = false
  const no = e.idioma === 'ca' ? 'Fins ara' : 'Hasta luego',
    // el dueño del Jackpot no comparte voz con los camareros
    rol = rolEncargo(e.id)
  try {
    if (l.activo?.id === e.id) {
      if (!listo(d)) {
        await g.ui.card(e.quien, e.espera, [], { close: no, voz: [rol] })
        return
      }
      const i = Math.max(
          0,
          await g.ui.card(
            e.quien,
            e.vuelta.t,
            e.vuelta.r.map(r => ({ t: r[0] })),
            { close: no, voz: [rol] },
          ),
        ),
        r = e.vuelta.r[i],
        t = e.tarea
      if (t.tipo === 'compra') g.state.add(t.item, -t.n)
      const f = cierra(d, r[1])!,
        item = e.premio.item,
        total = f.euros + (r[3] === 'robo' ? 80 : 0)
      g.state.earn(total)
      if (item) g.state.add(item)
      g.audio.play('win')
      g.state.emit({ type: 'encargo', id: e.id })
      g.save()
      cuenta('encargo', f.n)
      await g.ui.card(e.quien, r[2], [], {
        html: `<p><b>${e.titulo}: completado.</b> Cobras ${eur(total)}${item ? ' y te llevas un plato del río' : ''}. Encargos: ${f.n} de ${Math.max(META, f.n)}.</p>`,
        close: no,
        voz: [rol],
      })
      if (f.final) {
        g.me.root.visible = true
        g.fija = null
        await pantallaFinal(g, false)
      }
      return
    }
    if (l.activo) {
      await g.ui
        .card(e.quien, e.idioma === 'ca' ? DICE.ocupadoCa : DICE.ocupadoEs, [{ t: 'Dejar el otro encargo', sub: encargo(d)!.titulo }], {
          close: no,
          voz: [rol],
        })
        .then(i => {
          if (!i) {
            l.activo = null
            g.ui.toast('Has dejado el encargo. Puedes volver a pedirlo')
          }
        })
      return
    }
    let nodo = 'inicio',
      extra = 0
    while (true) {
      const n = e.dialogo[nodo],
        i = await g.ui.card(
          e.quien,
          n.t,
          n.r.map(r => ({ t: r[0] })),
          { close: no, voz: [rol] },
        )
      if (i < 0) return
      const r = n.r[i]
      extra += r[2] ?? 0
      if (r[1] === 'no') return
      if (r[1] === 'si') break
      nodo = r[1]
    }
    acepta(d, e.id, extra)
    g.audio.play('bell', 0.5)
    g.ui.toast(`Encargo: ${e.resumen}`, 'good', 4200)
    g.save()
  } finally {
    hablando = false
    g.fija = null
    g.me.root.visible = true
    g.mode = modo === 'busy' ? 'walk' : modo
    if (v.a) v.a.pose = 'idle'
    g.input.take('action')
  }
}
/** Propuesta que no detiene el juego: se acepta, se rechaza o se va sola. */
export function propone(g: Game, t: string, si: () => void) {
  if ($('.propuesta')) return
  const c = el('div', 'propuesta'),
    p = el('p'),
    a = el('button', 'si'),
    b = el('button'),
    fuera = () => {
      c.remove()
      clearTimeout(k)
    },
    k = window.setTimeout(fuera, 14000)
  c.setAttribute('role', 'status')
  p.textContent = t
  a.textContent = 'Aceptar'
  b.textContent = 'Ahora no'
  a.onclick = () => {
    fuera()
    si()
  }
  b.onclick = fuera
  c.append(p, a, b)
  $('#hud').append(c)
  g.audio.play('timbre', 0.5)
}
const RETOS: [string, string, string][] = [
  ['futbol', 'Hoy juega el Castellbell. ¿Vamos al campo?', 'futbol'],
  ['padel', '¿Un partido de pádel?', 'padel'],
  ['pontvell', 'El río baja tranquilo. ¿Vamos a pescar?', 'pesca'],
  ['piscina', 'Con este calor, ¿un baño en la piscina?', 'piscina'],
]
let vuelta = 0
export const encargos: Modulo = {
  calle(g, pon) {
    if (!gente) return
    const d = g.state.d,
      l = libreta(d)
    for (const v of gente)
      if (!l.hechos.includes(v.e.id) && cerca(g, v) < 2.3)
        pon(
          l.activo?.id === v.e.id && listo(d) ? `Entregar a ${v.e.quien}` : `Hablar con ${v.e.quien}`,
          l.activo?.id === v.e.id ? 7 : 5.2 - cerca(g, v) * 0.5,
          () => conversa(g, v),
        )
    if (cosa && cerca(g, cosa) < 1.8)
      pon('Recoger', 33, async () => {
        const e = encargo(d)
        if (!e || !cosa) return
        await g.agacha()
        l.activo!.n = 1
        cosa.o.removeFromParent()
        cosa = null
        g.audio.play('coin')
        g.ui.toast(`${(e.tarea as { nombre: string }).nombre}. Vuelve con ${e.quien}`, 'good')
        g.save()
      })
  },
  update(g, dt) {
    if (g.room || g.mode === 'home') return
    const d = g.state.d,
      l = libreta(d)
    if (oye !== g.state) {
      oye = g.state
      g.state.listeners.push(e => {
        if (anota(d, e)) {
          if (listo(d)) g.ui.toast(`Hecho. Vuelve con ${encargo(d)!.quien}`, 'good', 3600)
          g.save()
        }
      })
    }
    if (!gente) {
      if (g.time < 1) return
      gente = ENCARGOS.map(e => {
        const [x, z] = punto(g, e.sitio),
          p = g.map.place(e.sitio.p),
          marca = new THREE.Sprite(signo('!'))
        marca.scale.setScalar(0.42)
        marca.visible = false
        g.scene.add(marca)
        return { e, x, z, y: g.map.ground(x, z, 1e4), yaw: Math.atan2(p.nx, p.nz), a: null, marca }
      })
      g.expuesto.vecinos = gente
    }
    for (const v of gente)
      if (v.a && v.a.root.visible) {
        v.a.root.rotation.y = v.yaw
        v.a.update(dt)
      }
    if (cosa) cosa.o.children[1].position.y = 0.75 + Math.sin(g.time * 3) * 0.06
    if ((tick -= dt) > 0) return
    tick = 0.4
    for (const v of gente) {
      const hecho = l.hechos.includes(v.e.id),
        ve = !hecho && cerca(g, v) < 55
      if (ve && !v.a) {
        v.a = fija(v.e.cara)
        if (v.a) {
          v.a.root.position.set(v.x, v.y, v.z)
          g.scene.add(v.a.root)
        }
      }
      if (!ve && v.a && !hablando) {
        v.a.dispose()
        v.a = null
      }
      const mio = l.activo?.id === v.e.id,
        s = mio ? (listo(d) ? '✓' : '') : l.activo ? '' : '!'
      v.marca.visible = ve && !!s && !hablando
      if (s) v.marca.material = signo(s)
      v.marca.position.set(v.x, v.y + 2.25, v.z)
    }
    const e = encargo(d)
    if (e?.tarea.tipo === 'busca' && l.activo!.n < 1) {
      if (cosa?.id !== e.id) {
        cosa?.o.removeFromParent()
        const [x, z] = punto(g, e.tarea.en),
          y = g.map.ground(x, z, 1e4),
          o = objeto(e.tarea.objeto)
        o.position.set(x, y, z)
        g.scene.add(o)
        cosa = { id: e.id, o, x, z, y }
      }
    } else if (cosa) {
      cosa.o.removeFromParent()
      cosa = null
    }
    g.encargo = destino(g)
    g.expuesto.cosa = cosa
    if (l.activo || g.act.job || g.target || g.mode !== 'walk' || d.wanted || g.ui.open || (ofrece -= 0.4) > 0) return
    ofrece = 150
    if (vuelta++ % 3 === 2) {
      const r = RETOS[Math.floor(vuelta / 3) % RETOS.length],
        p = g.map.place(r[0])
      propone(g, r[1], () => {
        g.target = { x: p.x, z: p.z, name: p.name }
      })
      return
    }
    const L = gente.filter(v => !l.hechos.includes(v.e.id)).sort((a, b) => cerca(g, a) - cerca(g, b)),
      v = L.find(q => !l.ofrecidos.includes(q.e.id)) ?? ((l.ofrecidos = []), L[0])
    if (v) {
      l.ofrecidos.push(v.e.id)
      propone(g, `${v.e.quien} tiene un encargo: ${v.e.titulo}. ¿Quieres ir? Paga ${eur(v.e.premio.euros)}`, () => {
        g.target = { x: v.x, z: v.z, name: `Habla con ${v.e.quien}` }
      })
    }
  },
}
