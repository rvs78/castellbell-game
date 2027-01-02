/** Lo que se lleva en la mano, visto desde los ojos salvo el bate: mantener pulsado apunta y carga, soltar dispara, y un toque corto tira a la mira con una ayuda ligera. Sin sangre ni muertes: quien recibe un impacto cae y lo atiende una ambulancia. */
import { rolDe } from '../audio/voces'
import { DICE } from '../places/content'
import * as THREE from 'three'
import type { Game } from '../game'
import type { Ped } from '../world/life'
import { aMano, punetazo } from './pelea'
import type { Modulo } from './registro'
import { type Figure, quien } from '../player/people'
import { Geo, flat } from '../world/geo'
import { ARMAS, Arma, CAE, dano, deFuego, GRAVE } from './armas'
import { personas, tumba, salta, Persona } from './golpes'
import { presas, hiere, Presa } from './caza'
import {
  ARCO,
  aumento,
  batazo,
  caidas,
  dispersion,
  elevacion,
  EXPLOSIVOS,
  fuerza,
  impacto,
  LANZABLES,
  marcas,
  salida,
  TIROS,
  Vuelo,
} from './balistica'
import { cajaCerca } from './botin'
import { ITEM_NAME } from '../places/content'
import { CLASE, golpeaObjeto, objetos, type Objeto } from './objetos'
import { arco, dianas, enVuelo, lanza, rayo, Toque, vuelos } from './punteria'

const cache = new Map<string, THREE.BufferGeometry>(),
  ACERO = '#3a3e43',
  NEGRO = '#212427',
  NOGAL = '#6d4326'
/** Modelos propios y genéricos: el cañón mira a +z y la empuñadura queda en el origen. */
export function modeloArma(id: string): THREE.Mesh {
  let q = cache.get(id)
  if (!q) {
    const g = new Geo(),
      tubo = (r: number, l: number, y: number, z: number, c: string) => g.cyl(r, r, l, 0, y, z, c, 10, 0, Math.PI / 2)
    if (id === 'bate') {
      g.cyl(0.036, 0.021, 0.52, 0, 0, 0.46, '#c79a5e', 12, 0, Math.PI / 2)
      g.cyl(0.021, 0.015, 0.3, 0, 0, 0.05, '#8d5a33', 10, 0, Math.PI / 2)
      g.cyl(0.026, 0.026, 0.02, 0, 0, -0.11, '#8d5a33', 10, 0, Math.PI / 2)
    }
    if (id === 'tirachinas') {
      g.cyl(0.013, 0.015, 0.14, 0, 0, 0, NOGAL, 8)
      for (const s of [-1, 1]) {
        g.cyl(0.009, 0.012, 0.1, s * 0.032, 0.105, 0, NOGAL, 8, 0, 0, s * -0.55)
      }
    }
    // la goma, aparte: se estira al apuntar
    if (id === 'goma') {
      for (const s of [-1, 1]) g.box(0.006, 0.006, 0.15, s * 0.04, 0, -0.07, '#a33b2c', s * 0.42)
      g.box(0.035, 0.022, 0.014, 0, 0, -0.145, '#3c2a1c')
    }
    if (id === 'petard') {
      g.cyl(0.026, 0.026, 0.12, 0, 0.02, 0, '#c62f2b', 12)
      g.cyl(0.0265, 0.0265, 0.03, 0, 0.02, 0, '#e8b93c', 12)
      g.cyl(0.004, 0.004, 0.06, 0.006, 0.105, 0, '#d8d2c2', 5, 0, 0, -0.2)
    }
    if (id === 'dinamita') {
      for (let i = 0; i < 3; i++) g.cyl(0.024, 0.024, 0.2, Math.sin(i * 2.094) * 0.028, 0.04, Math.cos(i * 2.094) * 0.028, '#b8372c', 12)
      for (const y of [-0.01, 0.09]) g.cyl(0.056, 0.056, 0.018, 0, y, 0, '#2b2a28', 12)
      g.cyl(0.005, 0.005, 0.09, 0.01, 0.18, 0, '#d8d2c2', 5, 0, 0, -0.25)
    }
    if (TIROS[id] && id !== 'tirachinas' && !EXPLOSIVOS.includes(id)) {
      const t = TIROS[id]
      if (id === 'llauna') g.cyl(0.033, 0.033, 0.12, 0, 0.02, 0.03, t.color, 12)
      else g.ball(t.radio, 0, 0.02, 0.03, t.color, 1, 0.85, 1.1, 1)
    }
    if (id === 'pistola') {
      g.box(0.028, 0.034, 0.19, 0, 0.075, 0.07, ACERO)
      g.box(0.026, 0.02, 0.15, 0, 0.05, 0.06, NEGRO)
      g.box(0.028, 0.11, 0.042, 0, 0.005, -0.008, NEGRO, 0, 0, 0.22)
      g.box(0.008, 0.006, 0.045, 0, 0.024, 0.045, NEGRO)
      g.box(0.006, 0.01, 0.008, 0, 0.097, 0.155, NEGRO)
    }
    if (id === 'revolver') {
      tubo(0.011, 0.13, 0.078, 0.13, ACERO)
      g.cyl(0.024, 0.024, 0.042, 0, 0.066, 0.042, '#54595f', 10, 0, Math.PI / 2)
      g.box(0.018, 0.055, 0.085, 0, 0.066, 0.03, ACERO)
      g.box(0.026, 0.1, 0.036, 0, 0.002, -0.022, NOGAL, 0, 0, 0.35)
      g.box(0.008, 0.006, 0.04, 0, 0.026, 0.04, ACERO)
      g.box(0.008, 0.02, 0.012, 0, 0.1, -0.02, ACERO, 0, 0, 0.5)
    }
    if (id === 'escopeta') {
      for (const s of [-1, 1]) g.cyl(0.011, 0.011, 0.68, s * 0.012, 0.06, 0.45, ACERO, 10, 0, Math.PI / 2)
      g.box(0.038, 0.05, 0.14, 0, 0.05, 0.06, '#7f858b')
      g.box(0.036, 0.032, 0.22, 0, 0.032, 0.26, NOGAL)
      g.box(0.032, 0.075, 0.3, 0, 0, -0.15, NOGAL, 0, 0, 0.16)
    }
    if (id === 'rifle') {
      tubo(0.009, 0.6, 0.07, 0.48, NEGRO)
      g.box(0.034, 0.042, 0.42, 0, 0.04, 0.16, NOGAL)
      g.box(0.032, 0.08, 0.3, 0, 0, -0.16, NOGAL, 0, 0, 0.15)
      g.box(0.026, 0.026, 0.18, 0, 0.075, 0.1, NEGRO)
      tubo(0.016, 0.24, 0.12, 0.1, NEGRO)
      tubo(0.022, 0.05, 0.12, 0.23, NEGRO)
      g.box(0.05, 0.008, 0.01, 0.03, 0.075, 0.03, ACERO)
    }
    cache.set(id, (q = g.build()))
  }
  const m = new THREE.Mesh(q, flat)
  m.castShadow = true
  m.userData.arma = true
  if (id === 'tirachinas') {
    const goma = new THREE.Mesh(modeloArma('goma').geometry, flat)
    goma.position.y = 0.14
    m.add(goma)
  }
  return m
}
const heridas = new WeakMap<Figure, number>()
let puesta = '',
  espera = 0,
  objetivo: Blanco | null = null,
  mira = 0,
  linea: THREE.Line | null = null,
  visible = 0,
  enVista = '',
  arma3d: THREE.Mesh | null = null
interface Blanco {
  x: number
  y: number
  z: number
  d: number
  ang: number
  p?: Persona
  presa?: Presa
  coche?: Game['mine']
  objeto?: Objeto
}
const giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** ¿Hay línea de tiro? */
function limpia(g: Game, b: { x: number; y: number; z: number }, d: number) {
  for (let s = 0.6; s < d - 0.5; s += 0.5) {
    const k = s / d,
      x = g.x + (b.x - g.x) * k,
      z = g.z + (b.z - g.z) * k,
      y = g.y + 1.35 + (b.y + 0.9 - g.y - 1.35) * k
    if (g.map.blocked(x, z, 0.04, y) || g.map.terrain(x, z) > y) return false
  }
  return true
}
/** Ayuda de puntería: lo más centrado delante de la cámara; personas y animales antes que coches. */
function apunta(g: Game, a: Arma): Blanco | null {
  const L: (Blanco & { peso: number })[] = [],
    mete = (x: number, y: number, z: number, tam: number, extra: Partial<Blanco>, mal = 0) => {
      const dx = x - g.x,
        dz = z - g.z,
        d = Math.hypot(dx, dz)
      if (d > a.alcance || d < 0.1) return
      const ang = Math.atan2(dx, dz),
        e = Math.abs(giro(ang - g.camYaw)),
        tol = (a.alcance < 4 ? 0.75 : 0.06) + tam / d
      if (e < tol) L.push({ x, y, z, d, ang, ...extra, peso: e / tol + (d / a.alcance) * 0.5 + mal })
    }
  for (const p of personas(g)) if (!p.nino) mete(p.x, p.y, p.z, 0.45, { p })
  for (const q of presas()) mete(q.x, q.y - 0.5, q.z, 0.5, { presa: q })
  for (const v of [...g.life.all(), ...g.extras]) mete(v.x, v.y - 0.3, v.z, v.m.len * 0.4, { coche: v }, 1)
  for (const o of objetos()) if (!o.fuera && CLASE[o.tipo].f) mete(o.x, o.y - 0.6, o.z, 0.35, { objeto: o }, 0.8)
  return L.sort((p, q) => p.peso - q.peso).find(b => limpia(g, b, b.d)) ?? null
}
/** Los que están cerca echan a correr. */
export function espanta(g: Game, r: number, menos?: Ped) {
  for (const p of g.life.peds)
    if (p !== menos && Math.hypot(p.x - g.x, p.z - g.z) < r) {
      p.huye = 5 + Math.random() * 3
      p.stop = 0
    }
}
/** Daño a una persona. Devuelve si le ha dado. */
export function lastima(g: Game, p: Persona, n: number, dx: number, dz: number) {
  if (p.nino) {
    tumba(g, p, dx, dz, false)
    return false
  }
  const t = (heridas.get(p.a) ?? 0) + n,
    l = Math.hypot(dx, dz) || 1,
    f = Math.min(6, 1.5 + n * 0.04)
  if (t >= CAE) {
    heridas.delete(p.a)
    tumba(g, p, (dx / l) * f, (dz / l) * f, t >= GRAVE)
  } else {
    heridas.set(p.a, t)
    g.ui.say(p.nombre, DICE.dolor[Math.floor(Math.random() * 2)], rolDe(quien(p.a), p.nombre))
  }
  const antes = g.state.d.wanted
  g.state.addWanted(antes ? 0.7 : n < 8 ? 0.5 : 1.6)
  if (!antes) g.ui.toast(n < 8 ? 'Le has dado a alguien. Te busca la policía' : 'Has herido a alguien. Te busca la policía', 'bad', 3600)
  return true
}
/** Trazo breve del disparo, compartido con la armadura. */
export function trazo(g: Game, a: THREE.Vector3, b: THREE.Vector3, color = '#ffe7a8', t = 0.07) {
  if (!linea) {
    linea = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a, b]),
      new THREE.LineBasicMaterial({ transparent: true, opacity: 0.85 }),
    )
    linea.frustumCulled = false
  }
  if (linea.parent !== g.scene) g.scene.add(linea)
  ;(linea.material as THREE.LineBasicMaterial).color.set(color)
  const p = linea.geometry.attributes.position
  p.setXYZ(0, a.x, a.y, a.z)
  p.setXYZ(1, b.x, b.y, b.z)
  p.needsUpdate = true
  linea.visible = true
  visible = t
}
const RETROCESO: Record<string, number> = { pistola: 0.03, revolver: 0.06, escopeta: 0.1, rifle: 0.08 }
let apuntando: { t: number } | null = null,
  retro = 0
const DIR = new THREE.Vector3(),
  OJO = new THREE.Vector3()
/** Arma o arrojadizo que se lleva. Lo que no sea ninguna de las dos cosas no se usa desde aquí. */
const cuantos = (g: Game, id: string) => (LANZABLES.includes(id) ? (g.state.d.bag[id] ?? 0) : (g.state.d.armas?.[id] ?? 0))
/** Hombro desde el que sale lo lanzado. */
function mano(g: Game, a: number, largo = 0.5) {
  const s = Math.sin(a),
    c = Math.cos(a)
  return new THREE.Vector3(g.x + s * largo - c * 0.22, g.y + 1.46, g.z + c * largo + s * 0.22)
}
/** Punto que señala la mira. El rayo empieza a la altura del jugador, no en la cámara. */
function centro(g: Game, max: number, D = dianas(g), margen = 0, abre = 0) {
  g.cam.getWorldDirection(DIR)
  if (abre) {
    const a = Math.random() * 6.28,
      r = Math.sqrt(Math.random()) * abre
    DIR.x += Math.cos(a) * r * Math.cos(g.camYaw)
    DIR.z -= Math.cos(a) * r * Math.sin(g.camYaw)
    DIR.y += Math.sin(a) * r
    DIR.normalize()
  }
  const t = Math.max(0, (g.x - g.cam.position.x) * DIR.x + (g.y + 1.4 - g.cam.position.y) * DIR.y + (g.z - g.cam.position.z) * DIR.z) + 0.4
  OJO.copy(g.cam.position).addScaledVector(DIR, t)
  const c = rayo(g, OJO, DIR, max, D, margen)
  return { c, p: c ? new THREE.Vector3(c.x, c.y, c.z) : OJO.clone().addScaledVector(DIR, max) }
}
/** Cómo saldría ahora lo que se lanza. */
function disparo(g: Game, id: string, f: number, D = dianas(g)): Vuelo {
  const o = mano(g, g.camYaw),
    v = salida(TIROS[id], f),
    d = centro(g, 45, D).p.sub(o).normalize()
  // un arrojadizo se tira algo por encima de donde se mira, como con el brazo
  if (id !== 'tirachinas') d.y += ARCO
  d.normalize()
  return { x: o.x, y: o.y, z: o.z, vx: d.x * v, vy: d.y * v, vz: d.z * v }
}
function gasta(g: Game, id: string) {
  const d = g.state.d
  if (!LANZABLES.includes(id)) d.armas![id]--
  else {
    g.state.add(id, -1)
    if (!d.bag[id]) d.mano = null
  }
}
const metros = (d: number) => `${Math.max(10, Math.round(d / 10) * 10)} m`
function vacia(g: Game, id: string) {
  if (id === 'bate' || cuantos(g, id) > 0) return false
  g.audio.play('click')
  const c = cajaCerca(g.state.d, g.x, g.z)
  g.ui.toast(
    `Sin ${id === 'tirachinas' ? 'canicas' : 'munición'}. ${c ? `Hay una caja a ${metros(c.d)}: mira el mapa` : 'Las cajas se rellenan mañana'}`,
    'bad',
  )
  return true
}
/** Fogonazo, ruido, retroceso y vecinos que huyen. */
function fuego(g: Game, id: string, fin: THREE.Vector3) {
  const a = ARMAS[id],
    s = Math.sin(g.yaw),
    c = Math.cos(g.yaw),
    l = a.largo ? 1.15 : 0.8,
    boca = new THREE.Vector3(g.x + s * l, g.y + 1.42, g.z + c * l)
  g.audio.play('disparo', id === 'escopeta' || id === 'rifle' ? 1 : 0.7)
  navigator.vibrate?.(a.largo ? 60 : 30)
  trazo(g, boca, fin)
  g.chispa.burst(boca.x, boca.y, boca.z, 7, 2.4, '#ffd27a')
  espanta(g, 32)
  retro = RETROCESO[id]
  g.camPitch = Math.max(-0.6, g.camPitch - retro)
  g.camYaw += (Math.random() - 0.5) * retro * 0.7
}
function golpea(g: Game, f: number) {
  const a = ARMAS.bate,
    b = apunta(g, a)
  g.yaw = b ? b.ang : g.camYaw
  g.gesto = { pose: 'golpea', hasta: g.time + 0.38 }
  g.audio.play('jump', 0.5)
  if (b)
    setTimeout(() => {
      g.audio.play('golpe', 0.6 + f * 0.6)
      da(g, Math.round(dano(a, b.d) * batazo(f)), b)
    }, 170)
}
/** Toque corto en la vista de tirador: va a la mira, con algo de margen alrededor de las personas. */
function rapido(g: Game, id: string) {
  const T = TIROS[id]
  if (!T) return dispara(g, id, 0.3, 0.22)
  if (g.time < espera || vacia(g, id)) return
  espera = g.time + (ARMAS[id]?.cadencia ?? 0.6)
  const v = salida(T, id === 'tirachinas' ? 0.6 : 0.7),
    o = mano(g, g.camYaw),
    { c, p } = centro(g, 24, undefined, 0.22),
    dx = p.x - o.x,
    dz = p.z - o.z,
    l = Math.hypot(dx, dz) || 1,
    // sin nada delante, sale hacia donde se mira
    e = (c && elevacion(l, p.y - o.y, v)) ?? Math.atan2(p.y - o.y, l) + (id === 'tirachinas' ? 0 : ARCO)
  gasta(g, id)
  golpe = 1
  suelta(g, id, { ...o, vx: (dx / l) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: (dz / l) * Math.cos(e) * v })
}
/** Toque corto sin la vista de tirador: al blanco más centrado, sin tener que apuntar. */
function usa(g: Game, id: string) {
  if (g.tirador) return rapido(g, id)
  const a = ARMAS[id]
  if (g.time < espera || vacia(g, id)) return
  espera = g.time + (a?.cadencia ?? 0.6)
  if (id === 'bate') return golpea(g, 0)
  const T = TIROS[id],
    b = apunta(g, a ?? { ...ARMAS.tirachinas, alcance: 13 })
  g.yaw = b ? b.ang : g.camYaw
  gasta(g, id)
  if (T) {
    const f = id === 'tirachinas' ? 0.6 : 0.7,
      v = salida(T, f),
      o = mano(g, g.yaw, 0.5),
      dx = (b ? b.x : g.x + Math.sin(g.yaw) * 12) - o.x,
      dz = (b ? b.z : g.z + Math.cos(g.yaw) * 12) - o.z,
      l = Math.hypot(dx, dz) || 1,
      e = elevacion(l, (b ? b.y + 1 : g.y + 0.6) - o.y, v) ?? 0.6
    g.gesto = { pose: id === 'tirachinas' ? 'tensa' : 'golpea', hasta: g.time + 0.4 }
    suelta(g, id, { x: o.x, y: o.y, z: o.z, vx: (dx / l) * Math.cos(e) * v, vy: Math.sin(e) * v, vz: (dz / l) * Math.cos(e) * v })
    return
  }
  g.gesto = { pose: a.largo ? 'fusil' : 'apunta', hasta: g.time + 1.25 }
  const fin = b ? new THREE.Vector3(b.x, b.y + 0.95, b.z) : centro(g, a.alcance).p
  if (!b) g.chispa.burst(fin.x, fin.y, fin.z, 8, 1.8, '#cfc3ae')
  fuego(g, id, fin)
  if (b) da(g, dano(a, b.d), b, undefined, undefined, true)
}
function suelta(g: Game, id: string, v: Vuelo) {
  g.audio.play(id === 'tirachinas' ? 'goma' : 'jump', id === 'tirachinas' ? 1 : 0.6)
  navigator.vibrate?.(20)
  lanza(g, TIROS[id], v, EXPLOSIVOS.includes(id) ? modeloArma(id) : undefined)
  if (TIROS[id].f! > 0.6) g.ui.toast('¡Aléjate!', 'bad', 1600)
}
/** Suelta el botón tras apuntar `t` segundos. `margen`, ayuda alrededor de las personas, en metros. */
function dispara(g: Game, id: string, t: number, margen = 0.05) {
  const a = ARMAS[id],
    T = TIROS[id]
  if (g.time < espera || vacia(g, id)) return
  espera = g.time + (a?.cadencia ?? 0.6)
  g.yaw = g.camYaw
  if (id === 'bate') return golpea(g, fuerza(t, 0.8))
  if (T) {
    const v = disparo(g, id, fuerza(t, T.carga))
    gasta(g, id)
    golpe = 1
    g.gesto = { pose: id === 'tirachinas' ? 'tensa' : 'golpea', hasta: g.time + 0.4 }
    return suelta(g, id, v)
  }
  const { c, p } = centro(g, a.alcance, undefined, id === 'escopeta' ? 0.3 : margen, dispersion(a.largo, t, g.speed))
  golpe = 1
  gasta(g, id)
  g.gesto = { pose: a.largo ? 'fusil' : 'apunta', hasta: g.time + 1.25 }
  fuego(g, id, p)
  if (c) {
    if (!c.p && !c.presa) g.chispa.burst(p.x, p.y, p.z, 8, 1.8, '#cfc3ae')
    da(g, dano(a, c.t), { ...c }, undefined, undefined, true)
  }
}
/** Aplica `n` puntos de daño a lo alcanzado. */
function da(
  g: Game,
  n: number,
  b: Pick<Blanco, 'x' | 'z' | 'p' | 'presa' | 'coche' | 'objeto'>,
  dx = b.x - g.x,
  dz = b.z - g.z,
  bala = false,
) {
  if (n < 1) return
  if (b.objeto) return golpeaObjeto(g, b.objeto, n, dx, dz, bala)
  if (b.p) lastima(g, b.p, n, dx, dz)
  else if (b.presa) hiere(g, b.presa, n)
  else if (b.coche) {
    const v = b.coche,
      l = Math.hypot(dx, dz) || 1,
      x = v.x - (dx / l) * v.m.wid * 0.5,
      z = v.z - (dz / l) * v.m.wid * 0.5
    v.health = Math.max(0, v.health - n * 0.3)
    v.hunde(x, z, Math.min(9, n * 0.06))
    g.chispa.burst(x, v.y + 0.8, z, 9, 2.5, '#ffc35a')
    g.audio.play('crash', Math.min(0.25, 0.08 + n * 0.004))
    if (n > 60) salta(g, x, v.y + 0.8, z, 3, v.color, 2)
  }
}
const llega = (g: Game) => (T: (typeof TIROS)[string], c: Toque, v: number, dx: number, dz: number) => {
  if (c.p || c.presa) g.audio.play('golpe', 0.35 + Math.min(0.5, v / 60))
  else if (!c.coche && !c.objeto && v > 3) g.audio.play('boules', Math.min(0.3, v / 80))
  if (c.p || c.presa || c.coche || c.objeto) da(g, impacto(T, v), c, dx, dz)
}
/** Lee el botón: mantener apunta, soltar dispara y cancelar guarda el tiro. */
function maneja(g: Game, id: string, dt: number) {
  const i = g.input,
    anda = g.mode === 'walk'
  if (i.cancela || !anda) {
    apuntando = null
    i.pulsa = i.suelta = i.cancela = false
  }
  if (i.suelta) {
    i.suelta = i.pulsa = false
    const t = apuntando?.t ?? 0
    apuntando = null
    if (t < 0.2) usa(g, id)
    else dispara(g, id, t)
  } else if (i.pulsa) {
    if (!apuntando) {
      if (vacia(g, id)) {
        i.pulsa = false
        return
      }
      apuntando = { t: 0 }
      // al empezar, la vista sube del suelo a la altura del blanco
      if (!g.tirador) g.camPitch = Math.min(g.camPitch, 0.06)
    }
    apuntando.t += dt
  }
  if (retro > 0) {
    const k = Math.min(retro, dt * 0.18)
    retro -= k
    g.camPitch += k * 0.6
  }
}
/** Saca algo, o lo guarda con `null`. */
export function cambia(g: Game, id: string | null) {
  g.state.d.mano = id
  g.audio.play('click')
}
const tengo = (g: Game) => [...Object.keys(g.state.d.armas ?? {}), ...LANZABLES.filter(k => g.state.d.bag[k])]
/** Pasa a la siguiente arma que se tenga. */
export function siguiente(g: Game) {
  const L = tengo(g)
  if (L.length) cambia(g, L[(L.indexOf(g.state.d.mano ?? '') + 1) % L.length])
}
/** Guarda lo que se lleva; con las manos vacías, saca lo último que se llevó. */
export function guarda(g: Game) {
  const L = tengo(g)
  if (g.state.d.mano) cambia(g, null)
  else if (L.length) cambia(g, L.includes(ultima) ? ultima : L[0])
}
/** Mira de cada cosa. */
const tipo = (id: string) => (TIROS[id] ? 'caida' : id === 'rifle' ? 'tele' : id === 'escopeta' ? 'perdigon' : 'cruz')
let ultima = '',
  golpe = 0,
  previa = 0.2
/** Mano propia que sujeta lo que se ve en la vista de tirador; el origen es el de la empuñadura. */
function puno(piel: string, manga: string, izquierda = false) {
  const g = new Geo(),
    s = izquierda ? -1 : 1
  g.ball(0.04, 0.004 * s, -0.01, -0.012, piel, 0.95, 1.1, 1, 0, 3)
  for (let i = 0; i < 4; i++) g.ball(0.0135, -0.03 * s, 0.022 - i * 0.021, 0.014, piel, 1.2, 0.85, 1.5, 0, 2)
  g.ball(0.013, 0.026 * s, 0.034, 0.02, piel, 0.9, 0.9, 1.9, 0, 2)
  // antebrazo hacia atrás y abajo
  g.cyl(0.036, 0.028, 0.12, 0.018 * s, -0.058, -0.066, piel, 20, 0, 0.9)
  g.cyl(0.058, 0.044, 0.36, 0.045 * s, -0.19, -0.235, manga, 20, 0, 0.9)
  return g
}
/** Prepara lo que se ve en la mano: una copia del modelo y las manos. */
function visor(g: Game, id: string) {
  g.visor?.o.removeFromParent()
  g.visor = null
  if (!id) return
  const L = g.state.d.look,
    piel = L.tinte?.skin ?? '#d9a27e',
    manga = L.tinte?.top ?? '#39424f',
    o = new THREE.Group(),
    m = modeloArma(id),
    mete = (x: number, y: number, z: number, izq: boolean, rx = 0) => {
      const h = new THREE.Mesh(puno(piel, manga, izq).build(), flat)
      h.position.set(x, y, z)
      h.rotation.x = rx
      o.add(h)
    }
  o.add(m)
  mete(0, id === 'tirachinas' ? -0.03 : TIROS[id] ? -0.03 : -0.01, -0.01, id === 'tirachinas')
  if (ARMAS[id]?.largo) mete(0, -0.005, 0.3, true, 0.25)
  else if (ARMAS[id] && id !== 'tirachinas') mete(-0.02, -0.035, 0.012, true)
  o.traverse(q => {
    q.castShadow = false
    q.frustumCulled = false
  })
  g.scene.add(o)
  g.visor = { o, p: new THREE.Vector3(), r: new THREE.Euler(0, Math.PI, 0) }
}
/** Dónde va en la pantalla: a un lado al andar y al centro al apuntar. `k`, paso de un sitio a otro. */
const SITIO: Record<string, [number, number, number][]> = {
  tirachinas: [
    [0.1, -0.24, -0.52],
    [0, -0.2, -0.5],
  ],
  lanza: [
    [0.2, -0.2, -0.46],
    [0.24, -0.09, -0.4],
  ],
  corta: [
    [0.17, -0.2, -0.46],
    [0, -0.125, -0.5],
  ],
  larga: [
    [0.16, -0.19, -0.36],
    [0, -0.125, -0.44],
  ],
}
let alza = 0
function coloca(g: Game, id: string, a: boolean, dt: number) {
  const q = g.visor
  if (!q) return
  const T = TIROS[id],
    S = SITIO[id === 'tirachinas' ? id : T ? 'lanza' : ARMAS[id].largo ? 'larga' : 'corta']
  alza += ((a ? 1 : 0) - alza) * Math.min(1, dt * 12)
  golpe = Math.max(0, golpe - dt * (T ? 2.6 : 5))
  const k = golpe * golpe
  q.p.fromArray(S[0].map((n, i) => n + (S[1][i] - n) * alza))
  // en vertical, lo de los lados se acerca al centro
  if (innerWidth < innerHeight) q.p.x *= 0.55
  q.r.set(0, Math.PI, 0)
  if (T && id !== 'tirachinas') {
    // el brazo lanza hacia delante y vuelve con otra
    q.p.z -= k * 0.25
    q.p.y -= (1 - Math.abs(golpe * 2 - 1)) * 0.2
    q.r.x = alza * -0.5 + k * 0.9
    q.o.children[0].visible = golpe < 0.45
  } else if (!T) {
    q.p.z += k * 0.07
    q.r.x = -k * 0.16
  }
  // por la lente del rifle no se ve el arma
  if (g.zoom > 2) q.p.y -= 2
}
export const arsenal: Modulo = {
  usa(g, id) {
    if (!ARMAS[id] && !TIROS[id]) return false
    if (id !== 'bate' && !ARMAS[id] && !cuantos(g, id)) return false
    usa(g, id)
    return true
  },
  update(g, dt) {
    const d = g.state.d,
      vale = d.mano && (ARMAS[d.mano] || (LANZABLES.includes(d.mano) && d.bag[d.mano] > 0)),
      m = !g.room && (g.mode === 'walk' || g.mode === 'busy') && !g.swim && vale ? d.mano! : '',
      T = TIROS[m],
      tira = m !== '' && m !== 'bate'
    if (m !== puesta) {
      puesta = m
      objetivo = null
      apuntando = null
      if (arma3d) g.me.hold(null)
      arma3d = m ? modeloArma(m) : null
      if (arma3d) g.me.hold(arma3d)
    }
    const vista = tira && g.mode === 'walk' && !g.car
    if (vista !== g.tirador) {
      g.tirador = vista
      if (vista) {
        previa = Math.max(0.12, g.camPitch)
        g.camPitch = Math.min(g.camPitch, 0.03)
      } else g.camPitch = previa
    }
    if (tira && enVista !== m) {
      enVista = m
      visor(g, m)
    } else if (!tira && enVista) visor(g, (enVista = ''))
    if (d.mano) ultima = d.mano
    if (vista) g.yaw = g.camYaw
    if (m) maneja(g, m, dt)
    else {
      apuntando = null
      if (g.input.pulsa) punetazo(g)
      g.input.pulsa = g.input.suelta = g.input.cancela = false
    }
    vuelos(g, dt, llega(g))
    const a = apuntando && apuntando.t >= 0.12 ? apuntando : null,
      f = a ? fuerza(a.t, T ? T.carga : m === 'bate' ? 0.8 : 0.7) : 0
    g.punteria = a ? f : -1
    if (vista) g.aumento = aumento(m)
    g.me.tension = f
    if (a) {
      g.yaw = g.camYaw
      g.gesto = {
        pose: m === 'tirachinas' ? 'tensa' : T || m === 'bate' ? 'lanza' : ARMAS[m].largo ? 'fusil' : 'apunta',
        hasta: g.time + 1,
      }
    }
    const goma = m === 'tirachinas' ? arma3d?.children[0] : null
    if (goma) goma.scale.z = 1 + f * 2.6
    const goma2 = m === 'tirachinas' ? g.visor?.o.children[0].children[0] : null
    if (goma2) goma2.scale.z = 1 + f * 1.1
    coloca(g, m, !!a, dt)
    if (linea?.visible && (visible -= dt) <= 0) linea.visible = false
    g.ui.mano(
      m || (d.mano && !ARMAS[d.mano] && !TIROS[d.mano] && !g.room && g.mode === 'walk' ? d.mano : aMano(g) ? 'puno' : null),
      tira ? cuantos(g, m) : undefined,
    )
    // píxeles por radián en el centro de la pantalla
    const esc = innerHeight / 2 / Math.tan((g.cam.fov * Math.PI) / 360)
    if (a && T) {
      const D = dianas(g)
      objetivo = null
      g.ui.mira(true, arco(g, disparo(g, m, f, D), D), f, 0)
    } else {
      arco(g, null)
      if (tira && (mira -= dt) <= 0) {
        mira = 0.12
        objetivo =
          g.mode !== 'walk'
            ? null
            : a
              ? (centro(g, ARMAS[m].alcance, undefined, 0.05).c as unknown as Blanco)
              : vista
                ? (centro(g, T ? 24 : ARMAS[m].alcance, undefined, 0.22).c as unknown as Blanco)
                : apunta(g, ARMAS[m] ?? { ...ARMAS.tirachinas, alcance: 13 })
      }
      g.ui.mira(
        (tira || !!a) && g.mode === 'walk',
        !!objetivo && (!!objetivo.p || !!objetivo.presa),
        m === 'bate' ? f : 0,
        !T && (vista || a) && tira ? dispersion(ARMAS[m].largo, a ? a.t : 0.3, g.speed) : 0,
        vista ? esc : 900,
      )
    }
    g.ui.visor(
      vista ? tipo(m) : '',
      vista && m === 'rifle' && g.zoom > 2,
      vista && T ? caidas(m, a ? f : 1).flatMap((c, i) => (c === null ? [] : [[marcas(m)[i], Math.tan(c) * esc] as [number, number]])) : [],
    )
    if (vista) {
      const n = cuantos(g, m),
        c = n ? null : cajaCerca(d, g.x, g.z)
      g.ui.municion(
        m,
        ARMAS[m]?.nombre ?? ITEM_NAME[m],
        n,
        ARMAS[m]?.cargador ?? 0,
        c ? `Caja a ${metros(c.d)}` : 'Mañana se rellenan las cajas',
      )
    } else g.ui.municion('')
    g.ui.cancelar(!!a, vista)
    g.expuesto.vuelan = enVuelo()
  },
}
