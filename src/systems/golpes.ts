/** Atropellos, empujones, chispas, piezas sueltas y ambulancia. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { Figure } from '../player/people'
import type { Vehicle } from '../vehicles/vehicle'
import { flat } from '../world/geo'

/** Persona en el suelo. `vuelve` la devuelve a su vida; `marcha` la retira en la ambulancia. */
interface Caido {
  a: Figure
  nombre: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  giro: number
  t: number
  grave: boolean
  pide: boolean
  vuelve: (x: number, y: number, z: number) => void
  marcha: () => void
}
export interface Persona {
  a: Figure
  x: number
  y: number
  z: number
  nombre: string
  nino?: boolean
  cae: () => Pick<Caido, 'vuelve' | 'marcha'>
}
let suelo: Caido[] = [],
  restos: {
    m: THREE.InstancedMesh
    p: { x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; t: number }[]
    i: number
  } | null = null,
  golpeNino = 0
const N = 48,
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  S = new THREE.Vector3(1, 1, 1),
  P = new THREE.Vector3(),
  CERO = new THREE.Matrix4().makeScale(0, 0, 0)

/** Todas las personas de la calle a las que se puede alcanzar. */
export function personas(g: Game): Persona[] {
  const L = g.life,
    o: Persona[] = []
  for (const p of L.peds)
    o.push({
      a: p.a,
      x: p.x,
      y: p.y,
      z: p.z,
      nombre: p.name,
      cae: () => {
        L.peds = L.peds.filter(q => q !== p)
        return {
          vuelve: (x, y, z) => {
            p.x = x
            p.y = y
            p.z = z
            p.stop = 0
            L.peds.push(p)
          },
          marcha: () => p.a.dispose(),
        }
      },
    })
  for (const p of L.scenes.actors)
    if (p.a.root.visible && !p.caido)
      o.push({
        a: p.a,
        x: p.x,
        y: p.y,
        z: p.z,
        nombre: p.name,
        nino: p.s.kid,
        cae: () => {
          p.caido = true
          return {
            vuelve: (x, y, z) => {
              p.caido = false
              p.x = x
              p.y = y
              p.z = z
            },
            marcha: () => {
              p.caido = false
              L.scenes.quita(p)
            },
          }
        },
      })
  for (const p of L.sitters)
    o.push({
      a: p.a,
      x: p.s.x,
      y: p.s.y,
      z: p.s.z,
      nombre: p.name,
      cae: () => {
        L.sitters = L.sitters.filter(q => q !== p)
        const fin = () => {
          p.a.dispose()
          p.s.taken = false
        }
        return {
          vuelve: () => {
            p.a.pose = 'sit'
            p.a.root.position.set(p.s.x, p.s.y, p.s.z)
            p.a.root.rotation.y = p.s.yaw
            L.sitters.push(p)
          },
          marcha: fin,
        }
      },
    })
  for (const p of L.officers)
    o.push({
      a: p.a,
      x: p.x,
      y: p.y,
      z: p.z,
      nombre: 'Agente',
      cae: () => {
        L.officers = L.officers.filter(q => q !== p)
        return {
          vuelve: (x, y, z) => {
            if (!L.cops.includes(p.home)) {
              p.a.dispose()
              return
            }
            p.x = x
            p.y = y
            p.z = z
            L.officers.push(p)
          },
          marcha: () => p.a.dispose(),
        }
      },
    })
  return o
}
/** Tira al suelo a una persona. Los niños nunca caen. Devuelve si la ha alcanzado. */
export function tumba(g: Game, p: Persona, vx: number, vz: number, grave: boolean) {
  if (p.nino) {
    if (g.time - golpeNino > 4) {
      golpeNino = g.time
      g.ui.toast('El niño se ha apartado a tiempo')
    }
    return false
  }
  const l = Math.hypot(vx, vz),
    k = l > 9 ? 9 / l : 1
  p.a.root.visible = true
  suelo.push({
    a: p.a,
    nombre: p.nombre,
    x: p.x,
    y: p.y,
    z: p.z,
    vx: vx * k,
    vy: Math.min(4.5, 1 + l * 0.28),
    vz: vz * k,
    giro: (Math.random() - 0.5) * l * 0.5,
    t: grave ? 30 : 3.5 + Math.random() * 2,
    grave,
    pide: false,
    ...p.cae(),
  })
  g.audio.play('crash', 0.35)
  return true
}
export const heridos = () => suelo.length

/** Piezas que saltan de la carrocería. */
export function salta(g: Game, x: number, y: number, z: number, n: number, color: string, fuerza = 3) {
  if (!restos) {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.025, 0.09), flat.clone(), N)
    ;(m.material as THREE.MeshStandardMaterial).vertexColors = false
    m.frustumCulled = false
    for (let i = 0; i < N; i++) {
      m.setMatrixAt(i, CERO)
      m.setColorAt(i, new THREE.Color('#fff'))
    }
    restos = { m, i: 0, p: Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, t: 0 })) }
  }
  if (restos.m.parent !== g.scene) g.scene.add(restos.m)
  for (let k = 0; k < n; k++) {
    const i = restos.i++ % N,
      a = Math.random() * 6.28,
      s = fuerza * (0.4 + Math.random())
    restos.p[i] = { x, y, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * 3, vz: Math.sin(a) * s, r: a, t: 9 }
    restos.m.setColorAt(i, new THREE.Color(k % 3 ? color : k % 2 ? '#1a1c1f' : '#c9ccce'))
  }
  restos.m.instanceColor!.needsUpdate = true
}
/** Golpe del coche propio: chispas, piezas, abolladura y cuenta de choques. */
export function impacto(g: Game, v: Vehicle, f: number) {
  const q = v.impacto,
    y = v.y + 0.55
  if (!q) return
  g.chispa.burst(q.x, y, q.z, Math.min(26, 6 + f * 1.5), 3 + f * 0.25, '#ffc35a')
  if (f > 5) salta(g, q.x, y, q.z, Math.min(12, Math.round(f * 0.7)), q.con?.color ?? v.color)
  if (f > 5) {
    v.hunde(q.x, q.z, f)
    q.con?.hunde(q.x, q.z, f)
  }
  if (q.con?.jinete && q.con !== v && f > 4) motorista(g, q.con, v)
  const r = g.state.falta('choques')
  if (r.salta) g.ui.toast('Cuatro choques seguidos: te busca la policía', 'bad', 3600)
  else g.ui.toast(`Choque ${r.n} de 4. Al cuarto te buscará la policía`, 'bad')
}
/** Quien iba en moto, bici o patinete sale despedido. */
export function motorista(g: Game, v: Vehicle, por: Pick<Vehicle, 'dir' | 'v'>) {
  const c = g.life.cars.find(q => q.v === v)
  if (!c?.rider) return
  const a = c.rider,
    [s, k] = por.dir
  g.life.cars = g.life.cars.filter(q => q !== c)
  g.life.parked.push(v)
  v.jinete = null
  v.activate(false)
  v.roll = -1.38
  g.life.group.add(a.root)
  if ('apoyo' in a) a.apoyo = null
  tumba(
    g,
    { a, x: v.x, y: v.y, z: v.z, nombre: 'Motorista', cae: () => ({ vuelve: () => a.dispose(), marcha: () => a.dispose() }) },
    s * por.v,
    k * por.v,
    true,
  )
  g.state.addWanted(1.6)
}
function atropellos(g: Game, dt: number) {
  const v = g.car
  if (!v || Math.abs(v.v) + Math.hypot(v.ex, v.ez) < 2.2) return
  const [s, c] = v.dir,
    hl = v.m.len / 2 + 0.3,
    hw = v.m.wid / 2 + 0.28
  let n = 0
  for (const p of personas(g)) {
    const dx = p.x - v.x,
      dz = p.z - v.z
    if (Math.abs(dx) > 6 || Math.abs(dz) > 6 || Math.abs(p.y - v.y) > 1.6) continue
    const f = dx * s + dz * c,
      r = dx * c - dz * s
    if (Math.abs(f) > hl || Math.abs(r) > hw) continue
    const w = Math.abs(v.v),
      lado = Math.sign(r) || 1
    if (!tumba(g, p, s * v.v * 0.8 + c * lado * w * 0.25, c * v.v * 0.8 - s * lado * w * 0.25, w > 7)) continue
    n++
    v.v *= v.m.two ? 0.55 : 0.85
    g.ui.say(
      p.nombre,
      w > 7
        ? '¡Una ambulancia, por favor!'
        : ['¡Pero mira por dónde vas!', 'Ai! Que no em veus?', '¡Animal! ¡Que esto es un paso!'][Math.floor(Math.random() * 3)],
    )
  }
  if (n) {
    navigator.vibrate?.(120)
    g.state.addWanted(1.6)
    g.ui.toast('Has atropellado a alguien. Te busca la policía', 'bad', 3600)
  }
  void dt
}
/** Un vehículo en marcha también puede llevarse por delante al jugador. */
function atropellado(g: Game) {
  if (g.mode !== 'walk' || g.room || g.inmune) return
  for (const v of g.life.all()) {
    const w = Math.abs(v.v) + Math.hypot(v.ex, v.ez)
    if (w < 3.5 || Math.abs(v.y - g.y) > 1.4) continue
    const dx = g.x - v.x,
      dz = g.z - v.z,
      [s, c] = v.dir,
      f = dx * s + dz * c,
      r = dx * c - dz * s
    if (Math.abs(f) > v.m.len / 2 + 0.5 || Math.abs(r) > v.m.wid / 2 + 0.4) continue
    g.derriba((s * v.v + v.ex) * 0.5, (c * v.v + v.ez) * 0.5)
    g.state.d.energia = Math.max(1, g.state.d.energia - w * 1.6)
    g.ui.toast('¡Te han atropellado!', 'bad')
    return
  }
}
function caidos(g: Game, dt: number) {
  for (const p of [...suelo]) {
    const lejos = Math.hypot(p.x - g.x, p.z - g.z) > 150
    p.vy -= 18 * dt
    const q = g.map.collide(p.x + p.vx * dt, p.z + p.vz * dt, 0.3, p.y + 0.4)
    p.x = q.x
    p.z = q.z
    p.y += p.vy * dt
    const h = g.map.ground(p.x, p.z, p.y + 0.4)
    if (p.y <= h) {
      p.y = h
      p.vy = 0
      const k = Math.exp(-dt * 4.5)
      p.vx *= k
      p.vz *= k
      p.giro *= k
    }
    p.a.root.rotation.y += p.giro * dt
    p.a.pose = 'caido'
    p.a.root.position.set(p.x, p.y, p.z)
    p.a.update(dt)
    p.t -= dt
    if (p.grave && !p.pide && Math.hypot(p.vx, p.vz) < 0.3) {
      p.pide = true
      g.life.ambulancia(p.x, p.z, () => {
        if (!suelo.includes(p)) return
        suelo = suelo.filter(q => q !== p)
        p.marcha()
        g.ui.toast(`La ambulancia se lleva a ${p.nombre}. Se pondrá bien`)
      })
    }
    if (p.t > 0 && !lejos) continue
    suelo = suelo.filter(q => q !== p)
    if (lejos) p.marcha()
    else p.vuelve(p.x, p.y, p.z)
  }
}
function piezas(dt: number, g: Game) {
  if (!restos) return
  let on = false
  restos.p.forEach((p, i) => {
    if (p.t <= 0) return
    on = true
    p.t -= dt
    if (p.t <= 0) {
      restos!.m.setMatrixAt(i, CERO)
      return
    }
    const h = g.map.ground(p.x, p.z, p.y + 0.3) + 0.03
    if (p.y > h || p.vy > 0) {
      p.vy -= 14 * dt
      p.x += p.vx * dt
      p.z += p.vz * dt
      p.y = Math.max(h, p.y + p.vy * dt)
      p.r += dt * 9
      if (p.y === h && p.vy < 0) p.vy = 0
    }
    M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.y > h ? p.r : 0, p.r, 0)), S)
    restos!.m.setMatrixAt(i, M)
  })
  restos.m.visible = on
  if (on) restos.m.instanceMatrix.needsUpdate = true
}
export const golpes: Modulo = {
  update(g, dt) {
    if (g.room) return
    const all = [...g.life.all(), ...g.extras]
    for (const v of all) if (v !== g.car && !g.life.cops.some(c => c.v === v)) v.inercia(dt, g.map, all)
    atropellos(g, dt)
    atropellado(g)
    caidos(g, dt)
    piezas(dt, g)
  },
}
