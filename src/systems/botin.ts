/** Dinero y armas escondidos. Los fijos se cogen una vez; los diarios cambian de sitio cada día. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import datos from '../places/datos/botin.json'
import { Geo, flat } from '../world/geo'
import { ARMAS, recarga } from './armas'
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
export const nombre = (id: string) => (ARMAS[id]?.nombre ?? ITEM_NAME[id]).toLowerCase()
export const botin: Modulo = {
  calle(g, pon) {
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
      const on = new Set(lista.map(p => p.id))
      for (const [id, o] of vistos)
        if (!on.has(id)) {
          o.removeFromParent()
          vistos.delete(id)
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
