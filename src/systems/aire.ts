/** Helicóptero aparcado: aparece al poder comprarlo y queda donde se aterriza. */
import type { Game } from '../game'
import type { Heli } from '../juegos/helicoptero'
import type { Modulo } from './registro'
import { HELI } from '../places/ajustes'
import { tiene } from './escala'

let h: Heli | null = null,
  pide = false
const sitio = (g: Game) => (tiene(g.state.d, 'helicoptero') && g.state.d.heli) || [HELI.x, HELI.z, 2.6]
export const aire: Modulo = {
  calle(g, pon) {
    if (h?.grupo.visible && tiene(g.state.d, 'helicoptero') && Math.hypot(g.x - h.grupo.position.x, g.z - h.grupo.position.z) < 4) {
      const q = h
      pon('Pilotar el helicóptero', 8, () => import('../juegos/helicoptero').then(m => m.vuela(g, q)))
    }
  },
  update(g, dt) {
    if (g.room) return
    const d = g.state.d
    if (!tiene(d, 'helicoptero') && !d.avisos?.includes('helicoptero')) return
    const [x, z, a] = sitio(g),
      lejos = Math.hypot(g.x - (h?.grupo.position.x ?? x), g.z - (h?.grupo.position.z ?? z))
    if (!h && !pide && lejos < 320) {
      pide = true
      void import('../juegos/helicoptero').then(m => {
        h = m.modelo()
        h.grupo.position.set(x, g.map.ground(x, z, 1e4), z)
        h.grupo.rotation.y = a
        g.scene.add(h.grupo)
      })
    }
    if (h) {
      h.grupo.visible = lejos < 400
      if (g.mode !== 'busy' && h.gira > 0) {
        h.gira = Math.max(0, h.gira - dt * 0.25)
        h.rotor.rotation.y += dt * h.gira * 27
        h.cola.rotation.x += dt * h.gira * 38
      }
    }
  },
}
