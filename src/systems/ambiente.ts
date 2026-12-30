/** La puerta del Jackpot los fines de semana: corrillos con botellines y tabaco, y quien pide un recado. No cuentan para el final. */
import type { Game } from '../game'
import type { Modulo } from './registro'
import { corro, gentio } from '../places/ambiente'
import { CHAT, XERRADA, enCatalan } from '../places/content'
import type { Recado } from './actions'
import { nombra, rolDe } from '../audio/voces'
import RECADOS from '../places/datos/recados.json'
import { human, persona, Person, quien, type Figure } from '../player/people'
import type { Look } from '../player/avatar'
import { rnd } from '../world/map'
import { masPersonas } from './golpes'

interface Cliente {
  a: Figure
  i: number
  x: number
  y: number
  z: number
  yaw: number
  nombre: string
  fuma: boolean
  recado?: Recado
  /** Segundos hasta cambiar de gesto y hasta la siguiente bocanada. */ t: number
  humo: number
  /** Atiende al jugador. */ stop: number
}
interface Hueco {
  x: number
  y: number
  z: number
  yaw: number
}
let gente: Cliente[] = [],
  huecos: Hueco[] | null = null,
  mira = 0
const pick = <T>(L: T[]) => L[Math.floor(Math.random() * L.length)]
/** Quién ofrece un recado: uno por corrillo. */
const OFRECE = [0, 3, 6]
/** Sitio de cada cual: corrillos de tres repartidos por la acera, con la puerta libre y sin pisar la calzada ni las mesas. */
function coloca(g: Game): Hueco[] {
  const p = g.map.place('jackpot'),
    o: Hueco[] = [],
    centros: number[] = []
  for (const u of [-1.75, 1.95, -3.55, 3.75, -4.6, 5.5, -6.4]) {
    if (centros.length > 2) break
    if (centros.some(c => Math.abs(c - u) < 1.7)) continue
    const L = [
      [-0.5, 0.72],
      [0.12, 1.55],
      [0.52, 0.78],
    ].map(([a, v]) => {
      const x = p.x + p.nx * v + p.nz * (u + a),
        z = p.z + p.nz * v - p.nx * (u + a),
        // miran al centro del corrillo
        cx = p.x + p.nx * 1.05 + p.nz * u,
        cz = p.z + p.nz * 1.05 - p.nx * u
      return { x, z, y: g.map.ground(x, z, p.y + 1.5), yaw: Math.atan2(cx - x, cz - z) }
    })
    const mal = L.some(q => {
      const r = g.map.nearestRoad(q.x, q.z)
      return (
        r.d < r.w / 2 + 0.05 ||
        Math.abs(q.y - p.y) > 0.8 ||
        g.map.collide(q.x, q.z, 0.2, q.y).hit ||
        g.ext.seats.some(s => Math.hypot(s.x - q.x, s.z - q.z) < 0.9)
      )
    })
    if (mal) continue
    centros.push(u)
    o.push(...L)
  }
  return o
}
function entra(g: Game, i: number) {
  const h = huecos![i],
    recado = OFRECE.includes(i) ? (RECADOS as Recado[])[OFRECE.indexOf(i)] : undefined,
    a = recado ? persona({ real: recado.cara, name: recado.quien } as Look, rnd(i)) : human('adult', Math.random)
  // su figura aún se está descargando: vuelve a intentarlo enseguida
  if (!a) return
  const c: Cliente = {
    a,
    i,
    ...h,
    nombre: recado?.quien ?? nombra(quien(a), Math.random()),
    fuma: i % 3 === 1,
    recado,
    t: 0,
    humo: 1 + rnd(i) * 3,
    stop: 0,
  }
  a.root.position.set(h.x, h.y, h.z)
  a.root.rotation.y = h.yaw
  if (a instanceof Person) {
    a.enMano = c.fuma ? 'cigarro' : 'botella'
    a.cerca = 6
  }
  a.root.userData.corro = true
  g.scene.add(a.root)
  gente.push(c)
}
const fuera = (c: Cliente) => c.a.dispose()
function paso(g: Game, c: Cliente, dt: number) {
  c.t -= dt
  c.stop = Math.max(0, c.stop - dt)
  const cerca = Math.hypot(g.x - c.x, g.z - c.z)
  if (c.stop > 0) {
    c.a.pose = 'talk'
    c.a.root.rotation.y = Math.atan2(g.x - c.x, g.z - c.z)
  } else if (c.t <= 0) {
    // se turnan: mientras uno habla, los otros beben o fuman
    const habla = Math.random() < 0.34
    c.a.pose = habla ? 'talk' : 'drink'
    c.t = habla ? 4 + Math.random() * 4 : 7 + Math.random() * 6
    c.a.root.rotation.y = c.yaw + (Math.random() - 0.5) * 0.5
  }
  if (c.fuma && cerca < 26 && g.quality > 0 && c.a.pose === 'drink' && (c.humo -= dt) <= 0) {
    c.humo = 3 + Math.random() * 3
    const s = Math.sin(c.a.root.rotation.y),
      k = Math.cos(c.a.root.rotation.y)
    for (let n = 0; n < 3; n++)
      g.particulas.pon('humo', {
        x: c.x + s * 0.16,
        y: c.y + 1.56,
        z: c.z + k * 0.16,
        vx: s * (0.32 - n * 0.07),
        vy: 0.04 + n * 0.03,
        vz: k * (0.32 - n * 0.07),
        vida: 2.2 + n * 0.4,
        r: [0.02, 0.2 + n * 0.05],
        color: '#d5d8da',
        alfa: 0.16,
        freno: 1.4,
        g: 0.12,
        espera: n * 0.16,
      })
  }
  c.a.update(dt)
}
export const ambiente: Modulo = {
  calle(g, pon) {
    for (const c of gente) {
      const d = Math.hypot(c.x - g.x, c.z - g.z)
      if (d > 1.9) continue
      const r = c.recado
      if (r && !g.act.job)
        pon(`Echar una mano a ${c.nombre}`, d < 1.1 ? 11 - d : 6 - d, () => {
          c.stop = 6
          return g.act.recado(r, rolDe(r.cara, r.quien)!, c.x, c.z)
        })
      else
        pon(`Hablar con ${c.nombre}`, d < 0.8 ? 10 - d : 4 - d, () => {
          c.stop = 5
          g.state.emit({ type: 'talk' })
          g.ui.say(c.nombre, pick(enCatalan(c.nombre) ? XERRADA : CHAT), rolDe(quien(c.a), c.nombre))
        })
    }
  },
  update(g, dt) {
    if ((mira -= dt) <= 0) {
      mira = 0.35
      const { day, hour, wanted } = g.state.d,
        p = g.map.place('jackpot'),
        lejos = Math.hypot(g.x - p.x, g.z - p.z),
        // con el ejército o los Mossos en la calle, cada uno a su casa
        n = !g.room && wanted < 4 && lejos < (gente.length ? 90 : 75) ? corro(day, hour, g.quality) : 0
      if (n) huecos ??= coloca(g)
      const sobran = gente.filter(c => c.i >= Math.min(n, huecos?.length ?? 0))
      if (sobran.length) {
        sobran.forEach(fuera)
        gente = gente.filter(c => !sobran.includes(c))
      }
      for (let i = 0; i < Math.min(n, huecos?.length ?? 0); i++)
        if (!gente.some(c => c.i === i) && !caidos.has(i)) {
          entra(g, i)
          break
        }
      // se cuenta a los que van a venir: así no se llenan antes los bancos y la acera de alrededor
      g.life.corro = Math.min(n, huecos?.length ?? 0)
      // la pareja que charla a diario en la puerta deja sitio
      g.life.scenes.lleno = g.life.corro ? 'jackpot' : ''
      g.life.lleno = gentio('lacova', day, hour) ? 'lacova' : ''
    }
    if (!g.room) for (const c of gente) paso(g, c, dt)
  },
}
/** Huecos de quien está en el suelo: no se ocupan hasta que vuelve o se marcha. */
const caidos = new Set<number>()
masPersonas.push(() =>
  gente.map(c => ({
    a: c.a,
    x: c.x,
    y: c.y,
    z: c.z,
    nombre: c.nombre,
    cae: () => {
      gente = gente.filter(q => q !== c)
      caidos.add(c.i)
      return {
        vuelve: () => {
          caidos.delete(c.i)
          if (gente.some(q => q.i === c.i)) return fuera(c)
          c.a.root.position.set(c.x, c.y, c.z)
          c.t = 0
          gente.push(c)
        },
        marcha: () => {
          caidos.delete(c.i)
          fuera(c)
        },
      }
    },
  })),
)
