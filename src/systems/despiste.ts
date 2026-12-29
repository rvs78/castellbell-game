/** Esconderse en un local: si nadie te vio entrar, se olvidan de ti; si te vieron, un agente entra a buscarte. */
import type { Game } from '../game'
import type { Figure } from '../player/people'
import type { Room } from '../places/interior'
import type { Modulo } from './registro'
import { cuerpo } from './busqueda'
import { agente } from '../world/refuerzos'

const ESPERA = 20
/** Segundos desde que alguien te vio, medidos en la calle. */
let ojos = 99
let dentro: { sala: Room; t: number; a: Figure | null; x: number; z: number } | null = null
function fuera() {
  dentro?.a?.dispose()
  dentro = null
}
function entra(g: Game) {
  const r = g.room!,
    visto = ojos < 4
  dentro = { sala: r, t: visto ? ESPERA : -1, a: null, x: r.start.x, z: r.d / 2 - 0.8 }
  // bajo techo y sin testigos ya no hay nada que esperar
  if (!visto) g.state.sin = Math.max(0, g.state.sin)
  g.ui.toast(
    visto ? `Te han visto entrar. Vendrán a buscarte en ${ESPERA} segundos` : 'Nadie te ha visto entrar. Espera aquí a que se cansen',
    visto ? 'bad' : 'good',
    4600,
  )
}
export const despiste: Modulo = {
  update(g, dt) {
    const w = g.state.d.wanted,
      r = g.room
    g.expuesto.despiste = dentro
    if (!r) {
      if (dentro) fuera()
      ojos = g.life.nivel ? g.life.ojos : ojos + dt
      return
    }
    if (!w || (dentro && dentro.sala !== r)) {
      fuera()
      if (!w) return
    }
    if (g.mode === 'busy') return
    if (!dentro) entra(g)
    const D = dentro!
    g.state.cool(dt, D.t >= 0)
    if (D.t < 0) return
    D.t = Math.max(0, D.t - dt)
    if (D.t > 0) return
    if (!D.a) {
      D.a = agente(cuerpo(w))
      r.scene.add(D.a.root)
      g.audio.play('door')
      g.ui.toast('Ha entrado un agente', 'bad')
    }
    const a = Math.atan2(g.x - D.x, g.z - D.z),
      s = 3.1,
      q = r.collide(D.x + Math.sin(a) * s * dt, D.z + Math.cos(a) * s * dt, 0.28, 0.4)
    // si un mueble corta el paso, lo rodea
    const libre = q.hit ? r.collide(D.x + Math.cos(a) * s * dt, D.z - Math.sin(a) * s * dt, 0.28, 0.4) : q
    D.x = libre.x
    D.z = libre.z
    D.a.pose = 'walk'
    D.a.root.position.set(D.x, 0, D.z)
    D.a.root.rotation.y = a
    D.a.update(dt, s)
    if (Math.hypot(g.x - D.x, g.z - D.z) < 1.25 && !g.inmune) {
      fuera()
      void g.act.busted()
    }
  },
}
