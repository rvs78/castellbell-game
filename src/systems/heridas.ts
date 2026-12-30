/** Lo que le pasa al jugador: caídas desde lo alto, ondas expansivas y la muerte cuando la energía llega a cero. */
import type { Game } from '../game'
import type { Modulo } from './registro'
import { $, el, eur } from '../ui/ui'
import { caida, SALDO_MINIMO, sopla } from './vital'

let muerto = false
const espera = (ms: number) => new Promise(r => setTimeout(r, ms))
/** Quita energía al jugador. A cero, muere. */
export function lesiona(g: Game, n: number) {
  if (g.inmune || muerto || n <= 0) return
  g.state.d.energia = Math.max(0, g.state.d.energia - n)
  const f = $('#dolor')
  f.style.opacity = String(Math.min(0.85, 0.25 + n / 60))
  setTimeout(() => (f.style.opacity = '0'), 90)
}
/** Llega al suelo a `v` metros por segundo hacia abajo. */
export function aterriza(g: Game, v: number) {
  const q = caida(v)
  if (!q || g.inmune) return false
  lesiona(g, q.energia)
  g.derriba(Math.sin(g.yaw) * g.speed * 0.4, Math.cos(g.yaw) * g.speed * 0.4, q.suelo)
  g.sacude(Math.min(0.7, q.energia / 60))
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785
    g.particulas.pon('humo', {
      x: g.x,
      y: g.y + 0.1,
      z: g.z,
      vx: Math.cos(a) * 2,
      vy: 0.4,
      vz: Math.sin(a) * 2,
      vida: 0.9,
      r: [0.15, 0.6],
      color: '#b3a289',
      alfa: 0.35,
      freno: 3,
    })
  }
  if (g.state.d.energia > 0)
    g.ui.toast(`Te has caído de ${Math.round(q.metros)} m. Pierdes ${Math.round(q.energia)} de energía`, 'bad', 3600)
  return true
}
/** La onda de una explosión de fuerza `f`. */
export function onda(g: Game, x: number, y: number, z: number, f: number) {
  if (g.inmune || g.room || Math.abs(g.y - y) > 5) return
  const dx = g.x - x,
    dz = g.z - z,
    d = Math.hypot(dx, dz) || 1,
    n = sopla(d, f) * (g.car ? 0.35 : 1)
  if (n < 1) return
  lesiona(g, n)
  if (!g.car && n > 12) g.derriba((dx / d) * 6, (dz / d) * 6, 1.6 + n / 30)
  if (g.state.d.energia > 0) g.ui.toast(`La explosión te alcanza: ${Math.round(n)} de energía`, 'bad')
}
/** Sin energía se acaba la partida: se empieza otra vez en el centro médico, con el saldo mínimo. Lo aprendido y lo comprado se conservan. */
async function muere(g: Game) {
  muerto = true
  const d = g.state.d,
    tenia = d.money
  g.exitCar(true)
  g.mode = 'busy'
  g.me.pose = 'caido'
  g.act.job = null
  g.audio.play('fail')
  const c = el('div', '', '<strong>Has muerto</strong><span>Te has quedado sin energía</span>')
  c.id = 'muerte'
  c.setAttribute('role', 'alert')
  document.body.append(c)
  requestAnimationFrame(() => c.classList.add('on'))
  await espera(2600)
  await g.ui.fade(() => {
    const p = g.map.place('cap'),
      q = g.free(p.x + p.nx * 8, p.z + p.nz * 8)
    g.tumbado(false)
    g.x = q[0]
    g.z = q[1]
    g.y = g.map.ground(q[0], q[1], 1e4)
    g.vy = 0
    g.yaw = g.camYaw = Math.atan2(p.nx, p.nz)
    g.me.pose = 'idle'
    g.mode = 'walk'
    g.act.pass(3)
    d.money = SALDO_MINIMO
    d.energia = 60
    d.hambre = Math.max(50, d.hambre)
    d.drunk = 0
    d.wanted = d.heat = 0
    d.mano = null
    c.remove()
  })
  await g.ui.card(
    'Centro médico',
    `Empiezas otra vez desde aquí, con ${eur(SALDO_MINIMO)}.${tenia > SALDO_MINIMO ? ` Has perdido ${eur(tenia - SALDO_MINIMO)}.` : ''}\nConservas los encargos hechos, ${g.act.lost ? 'la ropa y las armas. El taller puede recuperar tu coche' : 'tu vehículo, la ropa y las armas'}.`,
    [],
    { close: 'Empezar' },
  )
  muerto = false
  g.save()
}
export const heridas: Modulo = {
  update(g) {
    if (g.state.d.energia > 0 || muerto || g.room || g.ui.open || g.inmune) return
    if (g.mode === 'walk' || g.mode === 'drive' || g.enSuelo) void muere(g)
  },
}
