/** Averías: con menos del 10 % el coche echa humo; a cero arde y, a los cinco segundos, explota con quien siga dentro. */
import type { Game } from '../game'
import type { Modulo } from './registro'
import type { Vehicle } from '../vehicles/vehicle'
import { $, el } from '../ui/ui'
import { destroza, estalla, roto } from './explosion'
import { lesiona } from './heridas'

/** Estado por debajo del cual sale humo, y segundos que arde antes de estallar. */
export const HUMO = 10,
  MECHA = 5
const arden = new Map<Vehicle, number>()
let aviso: HTMLElement | null = null

function humea(g: Game, v: Vehicle, fuego: boolean, dt: number) {
  if (Math.hypot(v.x - g.x, v.z - g.z) > 90) return
  const R = Math.random,
    n = dt * (fuego ? 22 : 9) * [0.5, 0.8, 1][g.quality]
  if (R() > n) return
  const [s, c] = v.dir,
    f = v.m.len * (0.3 + R() * 0.12),
    r = (R() - 0.5) * v.m.wid * 0.6,
    e = { x: v.x + s * f + c * r, z: v.z + c * f - s * r, vx: s * v.v * 0.4, vz: c * v.v * 0.4 }
  g.particulas.pon('humo', {
    ...e,
    y: v.y + 0.95,
    vy: 1.1 + R(),
    vida: 1.8 + R() * 1.2,
    r: [0.22, fuego ? 1.7 : 1.1],
    color: fuego ? '#1b1918' : '#4a4744',
    alfa: fuego ? 0.7 : 0.45,
    freno: 0.8,
    g: 0.9,
  })
  if (fuego)
    for (let i = 0; i < 2; i++)
      g.particulas.pon('fuego', {
        ...e,
        x: e.x + (R() - 0.5) * 0.7,
        z: e.z + (R() - 0.5) * 0.7,
        y: v.y + 0.75,
        vy: 1.4 + R(),
        vida: 0.5 + R() * 0.3,
        r: [0.3, 0.7],
        color: '#241a12',
        g: 1.5,
      })
}
/** Cuenta atrás en pantalla para quien va dentro. */
function avisa(g: Game, t: number | null) {
  $('#hud').classList.toggle('arde', t !== null)
  if (t === null) {
    aviso?.remove()
    aviso = null
    return
  }
  if (!aviso) {
    aviso = el('div', '', '<strong>¡Sal del coche!</strong><b></b><span>El motor está en llamas</span>')
    aviso.id = 'averia'
    aviso.setAttribute('role', 'alert')
    $('#hud').append(aviso)
  }
  const n = String(Math.max(1, Math.ceil(t))),
    b = aviso.querySelector('b')!
  if (b.textContent !== n) {
    b.textContent = n
    g.audio.play('pip')
    navigator.vibrate?.(40)
  }
}
function explota(g: Game, v: Vehicle) {
  arden.delete(v)
  const dentro = g.car === v,
    mio = v === g.mine || v === g.dos
  if (dentro) {
    avisa(g, null)
    g.exitCar(true)
  }
  destroza(g, v, 0, 0, 0.5, !mio)
  estalla(g, v.x, v.y + 0.5, v.z, 0.9)
  if (mio) {
    g.pierde(v)
    if (!dentro) g.ui.toast('Tu coche ha explotado. El taller puede recuperarlo', 'bad', 4200)
  }
  if (dentro) lesiona(g, 999)
}
export const averia: Modulo = {
  update(g, dt) {
    if (g.room) return
    for (const v of new Set([...g.life.all(), ...g.extras])) {
      if (v.health >= HUMO || v.m.two || roto(v) || g.life.linea.includes(v)) {
        if (arden.delete(v) && v === g.car) avisa(g, null)
        continue
      }
      const arde = v.health <= 0
      humea(g, v, arde, dt)
      if (!arde) continue
      if (!arden.has(v) && v !== g.car && Math.hypot(v.x - g.x, v.z - g.z) < 12)
        g.ui.toast('Ese coche va a explotar. ¡Aléjate!', 'bad', 3600)
      const t = (arden.get(v) ?? MECHA) - dt
      arden.set(v, t)
      if (v === g.car) avisa(g, t)
      if (t <= 0) explota(g, v)
    }
    if (aviso && (!g.car || !arden.has(g.car))) avisa(g, null)
  },
}
