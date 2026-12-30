/** Bares: efecto de la cerveza, tragaperras y recreativas. Los juegos se cargan al abrirlos. */
import type { Game } from '../game'
import type { Modulo } from './registro'
import { bebe, fuerza, pasa, vacias } from './copas'
import { el, $ } from '../ui/ui'

/** Anota una bebida con alcohol y avisa de sus efectos. */
export function copa(g: Game) {
  const r = bebe((g.state.d.copas ??= vacias()))
  if (r === 'aviso') g.ui.toast('Van dos. A partir de la tercera puedes ir borracho y verás borroso', 'bad', 4600)
  if (r === 'ebrio') {
    g.ui.toast('Vas borracho: verás borroso durante dos minutos. No conduzcas', 'bad', 5200)
    vibra(g, [80, 60, 160])
  }
}
const vibra = (g: Game, p: number[]) => {
  if (!g.state.d.suave) navigator.vibrate?.(p)
}
let rotulo: HTMLElement | null = null,
  pulso = 0
export const bares: Modulo = {
  sala(g, id) {
    if (id === 'slot') return import('../juegos/tragaperras').then(m => m.tragaperras(g))
    if (id === 'bingo') return import('../juegos/bingo').then(m => m.bingo(g))
    if (id === 'naves' || id === 'saltos') return import('../juegos/recreativa').then(m => m.recreativa(g, id))
  },
  update(g, dt) {
    const d = g.state.d,
      c = d.copas
    if (!c) return
    if (pasa(c, dt)) {
      d.drunk = Math.min(d.drunk, 0.2)
      g.ui.toast('Ya ves con claridad', 'good')
    }
    const f = fuerza(c)
    g.ebrio = f
    if (f > 0 && (pulso -= dt) < 0) {
      pulso = 5 + Math.random() * 4
      vibra(g, [60, 90, 60])
    }
    if (!f && !rotulo) return
    if (!rotulo) {
      rotulo = el('span', 'ebrio')
      $('#tr').append(rotulo)
    }
    const s = Math.ceil(c.ebrio),
      t = f ? `Borracho ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''
    if (rotulo.textContent !== t) rotulo.textContent = t
  },
}
