/** Dinero y armas escondidos. Los fijos se cogen una vez; los diarios cambian de sitio cada día. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import datos from '../places/datos/botin.json'
import { Geo, flat } from '../world/geo'
import { ARMAS, recarga } from './armas'
import type { Save } from './state'
import { modeloArma } from './arsenal'
import { ITEM_NAME } from '../places/content'

export interface Punto {
  id: string
  x: number
  z: number
  tipo: 'dinero' | 'arma' | 'explosivo'
  euros?: number
  arma?: string
}
type Quien = { day: number; botin?: Record<string, number> }
const FIJOS: Punto[] = (datos.fijos as number[][]).map(([x, z, e], i) => ({ id: 'f' + i, x, z, tipo: 'dinero', euros: e }))
const ARSENAL: Punto[] = Object.entries(datos.armas as Record<string, number[][]>).flatMap(([a, L]) =>
  L.map(([x, z], i) => ({ id: `${a}${i}`, x, z, tipo: 'arma', arma: a })),
)
/** Lo que trae cada hallazgo de explosivos. */
export const LOTE: Record<string, number> = { petard: 6, dinamita: 2 }
const POLVORA: Punto[] = Object.entries((datos as unknown as { explosivos: Record<string, number[][]> }).explosivos).flatMap(([a, L]) =>
  L.map(([x, z], i) => ({ id: `${a}${i}`, x, z, tipo: 'explosivo', arma: a })),
)
/** Escondite más cercano de un arma o explosivo que ahora mismo tenga algo. */
export const cercano = (d: Quien, id: string, x: number, z: number): Punto | undefined =>
  quedan(d)
    .filter(p => p.arma === id)
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
export const POR_DIA = 10
/** Escondites que hay ese día: reparto fijo según la fecha, igual al recargar. */
export function delDia(dia: number): Punto[] {
  let s = dia * 7919 + 17
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    L = (datos.diarios as number[][]).map((q, i) => [r(), i, ...q])
  return L.sort((a, b) => a[0] - b[0])
    .slice(0, POR_DIA)
    .map(([, i, x, z]) => ({ id: `d${dia}_${i}`, x, z, tipo: 'dinero', euros: 2 + ((i * 13 + dia * 5) % 9) }))
}
/** Un arma encontrada vuelve a tener munición a los dos días. */
export const quedan = (d: Quien): Punto[] =>
  [...FIJOS, ...ARSENAL, ...POLVORA, ...delDia(d.day)].filter(p => {
    const c = d.botin?.[p.id]
    return c === undefined || (p.tipo !== 'dinero' && d.day - c >= 2)
  })
export interface Caja {
  id: string
  x: number
  z: number
  llena: boolean
}
const CAJAS = (datos.municion as number[][]).map(([x, z], i) => ({ id: 'm' + i, x, z }))
/** Cajas de munición: siempre en el mismo sitio y llenas otra vez cada día de juego. */
export const cajas = (d: Quien): Caja[] => CAJAS.map(c => ({ ...c, llena: (d.botin?.[c.id] ?? -1) < d.day }))
/** Caja con munición más cercana y su distancia. */
export function cajaCerca(d: Quien, x: number, z: number): (Caja & { d: number }) | undefined {
  return cajas(d)
    .filter(c => c.llena)
    .map(c => ({ ...c, d: Math.hypot(c.x - x, c.z - z) }))
    .sort((a, b) => a.d - b.d)[0]
}
/** Piedras que trae cada caja y las que caben en los bolsillos. */
export const PIEDRAS = 3,
  TOPE_PIEDRAS = 12
/** Lo que daría una caja: un lote para cada arma que se tenga, sin pasar del máximo, y unas piedras. */
export function lote(d: Pick<Save, 'armas' | 'bag'>): [string, number][] {
  const L: [string, number][] = Object.entries(d.armas ?? {})
    .filter(([id]) => ARMAS[id]?.cargador)
    .map(([id, n]) => [id, Math.max(0, recarga(ARMAS[id], n) - n)])
  L.push(['pedra', Math.max(0, Math.min(PIEDRAS, TOPE_PIEDRAS - (d.bag.pedra ?? 0)))])
  return L.filter(q => q[1])
}
/** Marca un hallazgo y olvida los de otros días. */
export function apunta(d: Quien, p: Punto) {
  const b = (d.botin ??= {})
  for (const k of Object.keys(b)) if (/^d\d/.test(k) && !k.startsWith(`d${d.day}_`)) delete b[k]
  b[p.id] = d.day
}
export const fijosHallados = (d: Quien) => FIJOS.filter(p => d.botin?.[p.id] !== undefined).length

let cartera: THREE.BufferGeometry | null = null,
  lista: Punto[] = [],
  clave = '',
  cogido = ''
const vistos = new Map<string, THREE.Object3D>()
const brillo = new THREE.SpriteMaterial({
  color: '#ffe08a',
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})
/** Caja metálica de munición: cerrada mientras tiene algo; abierta y vacía, si no. */
const COFRES = new Map<boolean, THREE.BufferGeometry>()
function cofre(llena: boolean) {
  const hecho = COFRES.get(llena)
  if (hecho) return pinta(hecho)
  const g = new Geo(),
    V = '#4c5b32',
    O = '#37432a'
  g.box(0.62, 0.03, 0.34, 0, 0.015, 0, O)
  for (const s of [-1, 1]) {
    g.box(0.62, 0.3, 0.025, 0, 0.17, s * 0.157, V)
    g.box(0.025, 0.3, 0.3, s * 0.298, 0.17, 0, V)
    g.box(0.02, 0.03, 0.14, s * 0.322, 0.22, 0, O)
    g.box(0.05, 0.3, 0.03, s * 0.2, 0.17, 0.165, O)
  }
  g.box(0.2, 0.09, 0.008, 0, 0.17, 0.172, '#f4b730')
  for (const x of [-0.05, 0, 0.05]) {
    g.box(0.02, 0.04, 0.006, x, 0.16, 0.176, O)
    g.box(0.012, 0.016, 0.006, x, 0.187, 0.176, O)
  }
  if (llena) {
    g.box(0.66, 0.05, 0.37, 0, 0.345, 0, V)
    g.box(0.56, 0.012, 0.27, 0, 0.375, 0, O)
    g.box(0.05, 0.07, 0.02, 0, 0.32, 0.19, '#8d9296')
  } else {
    g.box(0.58, 0.01, 0.29, 0, 0.04, 0, '#1d2318')
    g.box(0.66, 0.05, 0.37, 0, 0.46, -0.24, V, 0, 0, -1.35)
  }
  const q = g.build()
  COFRES.set(llena, q)
  return pinta(q)
}
function pinta(q: THREE.BufferGeometry) {
  const m = new THREE.Mesh(q, flat)
  m.castShadow = true
  return m
}
function objeto(p: Punto) {
  const G = new THREE.Group()
  if (p.tipo !== 'dinero') {
    const m = modeloArma(p.arma!)
    m.rotation.set(0, 1, Math.PI / 2)
    m.position.y = 0.05
    G.add(m)
  } else {
    if (!cartera) {
      const g = new Geo()
      g.box(0.13, 0.03, 0.1, 0, 0.02, 0, '#5b3622')
      g.box(0.12, 0.012, 0.085, 0.012, 0.041, 0.01, '#7fa67a', 0.12)
      g.box(0.12, 0.01, 0.085, -0.02, 0.05, 0.02, '#c9a06a', -0.2)
      g.cyl(0.013, 0.013, 0.004, 0.11, 0.008, 0.05, '#d9b25a', 10)
      g.cyl(0.013, 0.013, 0.004, 0.09, 0.008, -0.06, '#d9b25a', 10)
      cartera = g.build()
    }
    const m = new THREE.Mesh(cartera, flat)
    m.castShadow = true
    m.scale.setScalar(1.5)
    G.add(m)
  }
  const s = new THREE.Sprite(brillo)
  s.scale.setScalar(p.tipo === 'dinero' ? 0.16 : 0.42)
  s.position.y = p.tipo === 'dinero' ? 0.22 : 0.4
  G.add(s)
  return G
}
async function coge(g: Game, p: Punto) {
  if (cogido === p.id) return
  cogido = p.id
  g.yaw = Math.atan2(p.x - g.x, p.z - g.z)
  await g.agacha()
  const s = g.state
  apunta(s.d, p)
  clave = ''
  if (p.tipo === 'dinero') {
    s.earn(p.euros!)
    g.audio.play('coin')
    const n = fijosHallados(s.d)
    g.ui.toast(p.id[0] === 'f' ? `Has encontrado ${p.euros} €. Escondites: ${n} de ${FIJOS.length}` : `Has encontrado ${p.euros} €`, 'good')
  } else if (p.tipo === 'explosivo') {
    const n = LOTE[p.arma!]
    s.add(p.arma!, n)
    s.d.mano = p.arma!
    g.audio.play('ratchet')
    g.ui.toast(`${ITEM_NAME[p.arma!]}: ${n}. Mantén pulsado para apuntar y suelta para lanzar`, 'good', 4200)
  } else {
    const a = ARMAS[p.arma!],
      L = (s.d.armas ??= {}),
      nueva = L[p.arma!] === undefined
    L[p.arma!] = recarga(a, L[p.arma!])
    g.audio.play('ratchet')
    if (nueva) {
      s.d.mano = p.arma!
      g.ui.toast(
        `Has encontrado: ${a.nombre}${a.calibre ? `, calibre ${a.calibre}`.replace('calibre canicas', 'con canicas') : ''}`,
        'good',
        3600,
      )
    } else g.ui.toast(a.municion ? `Munición para ${a.nombre.toLowerCase()}: ${L[p.arma!]}` : 'Ya tienes uno igual', 'good')
  }
  g.save()
}
/** Abre una caja de munición. Con todo lleno no se gasta. */
async function abre(g: Game, c: Caja) {
  if (cogido === c.id) return
  const s = g.state,
    L = lote(s.d)
  if (!L.length) return g.ui.toast('Ya llevas toda la munición que cabe')
  cogido = c.id
  g.yaw = Math.atan2(c.x - g.x, c.z - g.z)
  await g.agacha()
  cogido = ''
  for (const [id, n] of L)
    if (ARMAS[id]) s.d.armas![id] += n
    else s.add(id, n)
  s.d.botin = { ...s.d.botin, [c.id]: s.d.day }
  clave = ''
  g.audio.play('ratchet')
  g.ui.toast(`Munición: ${L.map(([id, n]) => (id === 'pedra' ? `${n} piedras` : `${nombre(id)} +${n}`)).join(', ')}`, 'good', 4200)
  g.save()
}
export const nombre = (id: string) => (ARMAS[id]?.nombre ?? ITEM_NAME[id]).toLowerCase()
export const botin: Modulo = {
  calle(g, pon) {
    for (const c of g.ui.cajas) {
      const d = Math.hypot(c.x - g.x, c.z - g.z)
      if (c.llena && d < 1.9 && Math.abs(g.map.ground(c.x, c.z, g.y + 1) - g.y) < 1.6) pon('Coger munición', 8 - d, () => abre(g, c))
    }
    for (const p of lista) {
      const d = Math.hypot(p.x - g.x, p.z - g.z)
      if (d < 1.7 && Math.abs(g.map.ground(p.x, p.z, g.y + 1) - g.y) < 1.6)
        pon(p.tipo === 'dinero' ? 'Coger el dinero' : `Coger ${nombre(p.arma!)}`, 8 - d, () => coge(g, p))
    }
  },
  update(g) {
    if (g.room) return
    const d = g.state.d,
      k = `${d.day}|${Math.round(g.x / 12)}|${Math.round(g.z / 12)}`
    if (k !== clave) {
      clave = k
      lista = quedan(d).filter(p => Math.hypot(p.x - g.x, p.z - g.z) < 55)
      const C = (g.ui.cajas = cajas(d)).filter(p => Math.hypot(p.x - g.x, p.z - g.z) < 90),
        on = new Set([...lista.map(p => p.id), ...C.map(c => c.id + c.llena)])
      for (const [id, o] of vistos)
        if (!on.has(id)) {
          o.removeFromParent()
          vistos.delete(id)
        }
      for (const c of C)
        if (!vistos.has(c.id + c.llena)) {
          const o = cofre(c.llena)
          if (c.llena) {
            const s = new THREE.Sprite(brillo)
            s.scale.setScalar(0.5)
            s.position.y = 0.62
            o.add(s)
          }
          o.position.set(c.x, g.map.ground(c.x, c.z, 1e4), c.z)
          // el frente, hacia la calle
          const q = g.map.nearestRoad(c.x, c.z)
          o.rotation.y = Math.atan2(q.x - c.x, q.z - c.z)
          g.scene.add(o)
          vistos.set(c.id + c.llena, o)
        }
      for (const p of lista)
        if (!vistos.has(p.id)) {
          const o = objeto(p)
          o.position.set(p.x, g.map.ground(p.x, p.z, 1e4), p.z)
          o.rotation.y = p.x * 7
          g.scene.add(o)
          vistos.set(p.id, o)
        }
    }
    brillo.opacity = Math.max(0, Math.sin(g.time * 2.6)) ** 6 * 0.9
  },
}
