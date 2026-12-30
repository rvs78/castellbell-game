/** Atropellos, empujones, chispas, piezas sueltas y ambulancia. */
import { rolDe } from '../audio/voces'
import { DICE } from '../places/content'
import * as THREE from 'three'
import type { Game } from '../game'
import type { Modulo } from './registro'
import { type Figure, quien } from '../player/people'
import type { Ped } from '../world/life'
import type { Vehicle } from '../vehicles/vehicle'
import { flat } from '../world/geo'
import { lesiona } from './heridas'
import { TOPE } from './ley'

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
  /** Voltereta: ángulo y velocidad. */ vuelta: number
  gira: number
  botes: number
  /** Sigue en el aire o encima del coche que lo ha golpeado. */ rueda: boolean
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
  /** Menor de edad: se aparta y no se le alcanza. */ nino?: boolean
  /** Peatón al que corresponde, si lo es. */ ped?: Ped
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

/** Gente que mueven otros módulos y a la que también se puede alcanzar. */
export const masPersonas: ((g: Game) => Persona[])[] = []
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
      ped: p,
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
        nino: p.s.kid || p.s.fijo?.menor,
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
  for (const f of masPersonas) o.push(...f(g))
  return o
}
/** Tira al suelo a una persona. Los niños nunca caen. Devuelve si la ha alcanzado. */
export function tumba(g: Game, p: Persona, vx: number, vz: number, grave: boolean, capo = 0) {
  if (p.nino) {
    if (g.time - golpeNino > 4) {
      golpeNino = g.time
      g.ui.toast('Se ha apartado a tiempo')
    }
    return false
  }
  const l = Math.hypot(vx, vz),
    k = l > 13 ? 13 / l : 1
  p.a.root.visible = true
  // sale de cara al empujón, para que la voltereta siga su dirección
  if (capo) p.a.root.rotation.y = Math.atan2(vx, vz)
  p.a.root.rotation.order = 'YXZ'
  suelo.push({
    a: p.a,
    nombre: p.nombre,
    x: p.x,
    y: p.y + capo * 0.7,
    z: p.z,
    vx: vx * k,
    vy: Math.min(4.5, 1 + l * 0.28) + capo * 2.4,
    vz: vz * k,
    giro: (Math.random() - 0.5) * l * (capo ? 0.12 : 0.5),
    vuelta: 0,
    gira: capo * (5 + Math.random() * 3),
    botes: 0,
    rueda: capo > 0,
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
  if (q.con) q.con.health = Math.max(0, q.con.health - (f - 2.5) * 1.5)
  if (q.con?.jinete && q.con !== v && f > 4) motorista(g, q.con, v)
  const r = g.state.falta('choques')
  if (r.salta) g.ui.toast(`${r.n} choques seguidos: te busca la policía`, 'bad', 3600)
  // el contador del panel ya los lleva: solo se avisa del primero y de los últimos
  else if (r.n === 1 || r.n > TOPE.choques - 3) g.ui.toast(`Choque ${r.n} de ${TOPE.choques}. Al décimo te busca la policía`, 'bad')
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
  cuenta(g, 1)
}
/** Suma personas atropelladas: cada tres, una estrella. */
function cuenta(g: Game, n: number) {
  let r = { n: 0, salta: false },
    salta = false
  for (let i = 0; i < n; i++) {
    r = g.state.falta('atropellos')
    salta ||= r.salta
  }
  g.ui.toast(
    salta
      ? `${TOPE.atropellos} personas atropelladas: te busca la policía`
      : `Atropello ${r.n} de ${TOPE.atropellos}. Al tercero te busca la policía`,
    'bad',
    3600,
  )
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
    // a poca velocidad lo empuja; de lleno y deprisa, sube al capó y cae por detrás
    const capo = !v.m.two && w > 8 && Math.abs(r) < v.m.wid * 0.45 ? Math.min(1, (w - 5) / 9) : 0,
      k = capo ? 0.55 : 0.8,
      l = capo ? 0.08 : 0.25
    if (!tumba(g, p, s * v.v * k + c * lado * w * l, c * v.v * k - s * lado * w * l, w > 7, capo)) continue
    n++
    if (w > 5 && !v.m.two) {
      const e = Math.sign(v.v) * v.m.len * 0.45
      v.hunde(v.x + s * e + c * r, v.z + c * e - s * r, w * 0.55)
      v.health = Math.max(0, v.health - w * 0.4)
    }
    v.v *= v.m.two ? 0.55 : 0.85
    g.ui.say(p.nombre, w > 7 ? DICE.ambulancia : DICE.atropello[Math.floor(Math.random() * 3)], rolDe(quien(p.a), p.nombre))
  }
  if (n) {
    navigator.vibrate?.(120)
    cuenta(g, n)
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
    lesiona(g, w * 1.6)
    g.ui.toast('¡Te han atropellado!', 'bad')
    return
  }
}
/** Altura de la carrocería bajo un punto: capó, techo y maletero; 0 si queda fuera. */
function sobre(v: Vehicle | null, x: number, z: number) {
  if (!v || v.m.two) return 0
  const [s, c] = v.dir,
    dx = x - v.x,
    dz = z - v.z,
    f = (dx * s + dz * c) / (v.m.len / 2)
  if (Math.abs(f) > 1 || Math.abs(dx * c - dz * s) > v.m.wid / 2) return 0
  return v.y + (f > 0.45 ? 0.95 : f > 0.1 ? 0.95 + ((0.45 - f) / 0.35) * 0.5 : f > -0.6 ? 1.45 : 1.1)
}
function caidos(g: Game, dt: number) {
  for (const p of [...suelo]) {
    const lejos = Math.hypot(p.x - g.x, p.z - g.z) > 150
    p.vy -= 18 * dt
    const q = g.map.collide(p.x + p.vx * dt, p.z + p.vz * dt, 0.3, p.y + 0.4)
    p.x = q.x
    p.z = q.z
    p.y += p.vy * dt
    const h = g.map.ground(p.x, p.z, p.y + 0.4),
      techo = p.rueda ? sobre(g.car, p.x, p.z) : 0
    if (techo > p.y) {
      // rueda por el capó y el parabrisas mientras el coche pasa por debajo
      p.y += Math.min(techo - p.y, dt * 9)
      p.vy = Math.max(p.vy, 0.6)
      p.gira = Math.max(p.gira, 5)
    } else if (p.y <= h) {
      p.y = h
      p.rueda = false
      if (p.vy < -2.6 && p.botes < 2) {
        // rebota y pierde impulso
        p.botes++
        p.vy *= -0.3
        p.vx *= 0.72
        p.vz *= 0.72
        p.gira *= 0.55
        g.audio.play('golpe', 0.3 / p.botes)
      } else {
        // resbala hasta que el roce lo para
        p.vy = 0
        const v = Math.hypot(p.vx, p.vz),
          k = Math.max(0, 1 - (7 * dt) / (v || 1))
        p.vx *= k
        p.vz *= k
        p.giro *= Math.exp(-dt * 4.5)
        // acaba la vuelta que llevaba y queda tendido
        const fin = Math.ceil(p.vuelta / 6.2832 - 0.12) * 6.2832
        p.vuelta += (fin - p.vuelta) * Math.min(1, dt * 7)
        p.gira = 0
      }
    }
    p.vuelta += p.gira * dt
    p.a.root.rotation.y += p.giro * dt
    p.a.root.rotation.x = p.vuelta
    p.a.pose = !p.grave && p.t < 0.8 ? 'coge' : 'caido'
    p.a.root.position.set(p.x, p.y + 0.45 * Math.abs(Math.sin(p.vuelta / 2)), p.z)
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
    p.a.root.rotation.x = 0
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
