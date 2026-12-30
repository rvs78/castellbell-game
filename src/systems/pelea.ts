/** Golpes con las manos: la persona se encara o huye, y al segundo golpe viene un agente andando. Sin sangre; a los menores no se les alcanza. */
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { Figure } from '../player/people'
import { quien } from '../player/people'
import { DICE } from '../places/content'
import { rolDe } from '../audio/voces'
import { agente } from '../world/refuerzos'
import { espanta } from './arsenal'
import { masPersonas, personas, tumba, type Persona } from './golpes'
import { lesiona } from './heridas'
import { AGRESION } from './ley'

/** Alcance del brazo, golpes que aguanta una persona y energía que quita uno suyo. */
const BRAZO = 2.4,
  AGUANTE = 3,
  DANO = 6
const pick = <T>(L: T[]) => L[Math.floor(Math.random() * L.length)]
const aguante = new WeakMap<Figure, number>()
let cerca: Persona | null = null,
  mira = 0,
  espera = 0,
  /** Instantes de los últimos golpes dados. */ golpes: number[] = []
interface Guardia {
  a: Figure
  x: number
  y: number
  z: number
  yaw: number
  t: number
  /** Desvío al topar con una pared. */ giro: number
  desvia: number
  visto: boolean
  corre: boolean
}
let guardia: Guardia | null = null

const puede = (g: Game) => g.mode === 'walk' && !g.room && !g.swim && !g.air && !g.ui.open
const dice = (g: Game, p: Pick<Persona, 'a' | 'nombre'>, t: string) => g.ui.say(p.nombre, t, rolDe(quien(p.a), p.nombre))
/** Persona al alcance de la mano: la más próxima, con preferencia por quien se tiene delante. */
function alcance(g: Game, r: number) {
  let q: Persona | null = null,
    m = 99
  for (const p of personas(g)) {
    const d = Math.hypot(p.x - g.x, p.z - g.z)
    if (d > r || Math.abs(p.y - g.y) > 1.3) continue
    const a = Math.atan2(p.x - g.x, p.z - g.z) - g.camYaw,
      n = d + Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 0.6
    if (n < m) {
      m = n
      q = p
    }
  }
  return q
}
/** Hay alguien a quien golpear: con las manos vacías aparece el botón. */
export const aMano = (g: Game) => puede(g) && !g.state.d.mano && !!cerca
export function punetazo(g: Game) {
  if (!aMano(g) || g.time < espera) return
  const p = alcance(g, BRAZO)
  if (!p) return
  espera = g.time + 0.55
  const dx = p.x - g.x,
    dz = p.z - g.z,
    l = Math.hypot(dx, dz) || 1
  g.yaw = Math.atan2(dx, dz)
  g.gesto = { pose: 'golpea', hasta: g.time + 0.34 }
  g.audio.play('jump', 0.4)
  setTimeout(() => recibe(g, p, dx / l, dz / l), 150)
}
function recibe(g: Game, p: Persona, dx: number, dz: number) {
  if (p.nino) {
    tumba(g, p, dx, dz, false)
    return
  }
  g.audio.play('golpe', 0.7)
  navigator.vibrate?.(25)
  golpes = [...golpes.filter(t => g.time - t < 90), g.time]
  const n = (aguante.get(p.a) ?? 0) + 1,
    q = p.ped
  aguante.set(p.a, n)
  if (n >= AGUANTE) {
    aguante.delete(p.a)
    if (q) {
      q.encara = undefined
      q.huye = 9
    }
    dice(g, p, pick(DICE.dolor))
    tumba(g, p, dx * 2.4, dz * 2.4, false)
  } else if (q) {
    q.x += dx * 0.25
    q.z += dz * 0.25
    q.stop = 0
    // quien ya se ha encarado no se echa atrás
    if (q.encara || Math.random() < 0.55) {
      q.encara = { t: 14, pega: 0.9, brazo: 0 }
      dice(g, p, pick(DICE.insulto))
    } else {
      q.huye = 9
      dice(g, p, pick(DICE.socorro))
    }
  } else dice(g, p, pick(n > 1 ? DICE.insulto : DICE.dolor))
  if (golpes.length === 1) espanta(g, 7, q)
  if (p.a === guardia?.a) return persigue(g)
  if (guardia ? guardia.visto && !guardia.corre : false) return persigue(g)
  if (golpes.length >= AGRESION && !guardia && !g.state.d.wanted) llama(g)
  else if (golpes.length === 1 && !g.state.d.wanted) g.ui.toast('Si sigues golpeando, vendrá la policía', 'bad')
}
/** Vecino encarado: se acerca, arma el brazo y golpea. Apartarse a tiempo lo evita. */
function rivales(g: Game, dt: number) {
  for (const p of g.life.peds) {
    const e = p.encara
    if (!e) continue
    const d = Math.hypot(p.x - g.x, p.z - g.z)
    e.t -= dt
    if (e.t <= 0 || d > 16 || g.mode !== 'walk' || g.room) {
      p.encara = undefined
      if (d > 5 && d < 22) dice(g, { a: p.a, nombre: p.name }, pick(DICE.insulto))
      continue
    }
    if (e.brazo > 0) {
      e.brazo -= dt
      if (e.brazo <= 0) {
        e.pega = 1.1 + Math.random() * 0.7
        if (d < 1.55 && !g.air) {
          g.audio.play('golpe', 0.8)
          lesiona(g, DANO)
          g.sacude(0.22)
          navigator.vibrate?.(60)
        } else g.audio.play('jump', 0.3)
      }
    } else if (d < 1.45 && (e.pega -= dt) <= 0) e.brazo = 0.42
  }
}
/** Busca un punto de la calle, a la espalda si puede ser, desde el que se llegue andando en línea recta. */
function salida(g: Game): [number, number] | null {
  let mejor: [number, number] | null = null,
    nota = -1
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2 + Math.random() * 0.1,
      r = 20 + (i % 4) * 4,
      x = g.x + Math.sin(a) * r,
      z = g.z + Math.cos(a) * r,
      y = g.map.ground(x, z, g.y + 1)
    if (!g.map.inside(x, z, 10) || g.map.water(x, z) !== null || Math.abs(y - g.y) > 5 || g.map.blocked(x, z, 0.4, y + 0.4)) continue
    let libre = 0
    for (let s = 1; s < r; s++) {
      const X = x - Math.sin(a) * s,
        Z = z - Math.cos(a) * s
      if (g.map.blocked(X, Z, 0.32, g.map.ground(X, Z, y + 1) + 0.4)) break
      libre++
    }
    const v = Math.abs(Math.atan2(Math.sin(a - g.camYaw), Math.cos(a - g.camYaw))),
      n = libre / r + (v > 0.9 ? 0.6 : 0)
    if (n > nota) {
      nota = n
      mejor = [x, z]
    }
  }
  return mejor
}
function llama(g: Game) {
  const q = salida(g)
  if (!q) return void g.state.addWanted(1)
  const a = agente('police')
  g.life.group.add(a.root)
  guardia = { a, x: q[0], y: g.map.ground(q[0], q[1], g.y + 1), z: q[1], yaw: 0, t: 0, giro: 0, desvia: 0, visto: false, corre: false }
  g.ui.toast('Han avisado a la Guàrdia: un agente viene andando', 'bad', 3600)
}
function persigue(g: Game) {
  if (!guardia || guardia.corre) return
  guardia.corre = true
  g.ui.say('Agente', DICE.altoAhi, 'agente')
  g.state.addWanted(1)
}
export function retiraGuardia() {
  guardia?.a.dispose()
  guardia = null
}
function patrulla(g: Game, dt: number) {
  const o = guardia
  if (!o) return
  o.t += dt
  const D = Math.hypot(o.x - g.x, o.z - g.z)
  if (o.corre ? !g.state.d.wanted || D > 45 : o.t > 70 || D > 60) return retiraGuardia()
  if (!o.visto && D < 14) {
    o.visto = true
    g.ui.say('Agente', DICE.quieto, 'agente')
  }
  // alejarse cuando ya te ha visto es darse a la fuga
  if (o.visto && !o.corre && (D > 24 || (g.car && Math.abs(g.car.v) > 4))) persigue(g)
  if (!g.car && !g.room && g.mode === 'walk' && D < 1.7 && Math.abs(o.y - g.y) < 1.6) {
    golpes = []
    for (const p of g.life.peds) p.encara = undefined
    retiraGuardia()
    void g.act.busted()
    return
  }
  const meta = Math.atan2(g.x - o.x, g.z - o.z),
    v = o.corre ? 4.9 : 1.9
  o.desvia = Math.max(0, o.desvia - dt)
  const rumbo = meta + (o.desvia > 0 ? o.giro : 0)
  o.yaw += Math.atan2(Math.sin(rumbo - o.yaw), Math.cos(rumbo - o.yaw)) * Math.min(1, dt * 7)
  const q = g.map.collide(o.x + Math.sin(o.yaw) * v * dt, o.z + Math.cos(o.yaw) * v * dt, 0.3, o.y + 0.4)
  if (q.hit && o.desvia <= 0) {
    o.giro = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.6)
    o.desvia = 1.1
  }
  o.x = q.x
  o.z = q.z
  o.y = g.map.ground(o.x, o.z, o.y)
  o.a.pose = o.corre ? 'run' : 'walk'
  o.a.root.position.set(o.x, o.y, o.z)
  o.a.root.rotation.y = o.yaw
  o.a.update(dt, v)
}
// también se puede golpear al agente que viene andando
masPersonas.push(() =>
  guardia
    ? [
        {
          a: guardia.a,
          x: guardia.x,
          y: guardia.y,
          z: guardia.z,
          nombre: 'Agente',
          cae: () => {
            const q = guardia!
            guardia = null
            return {
              vuelve: (x, y, z) => {
                if (guardia) q.a.dispose()
                else guardia = Object.assign(q, { x, y, z })
              },
              marcha: () => q.a.dispose(),
            }
          },
        },
      ]
    : [],
)
export const pelea: Modulo = {
  update(g, dt) {
    if ((mira -= dt) <= 0) {
      mira = 0.12
      const peleando = g.life.peds.some(p => p.encara)
      cerca = puede(g) && !g.state.d.mano ? alcance(g, peleando ? 4 : BRAZO) : null
    }
    rivales(g, dt)
    patrulla(g, dt)
    g.expuesto.pelea = { golpes: golpes.length, guardia }
  },
}
