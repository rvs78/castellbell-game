/** Estanc Cal Misto, en el Carrer de la Bauma. La planta sale de un croquis del autor; de la fachada no hay foto, así que es sobria. */
import { L } from '../../world/surface'
import { FONT } from '../fachada'
import type { Obra } from './comun'

export function baumaEstanc(o: Obra) {
  const t = o.rotulos(256),
    p = o.map.place('calmisto'),
    f = o.cara(1775, [p.nx, p.nz], '#e3d6b8', 0.1),
    M = '#6b4630',
    P = '#cbbf9f'
  f.t = t
  f.plinth(0.6, '#a39a86', L.plaster + 1)
  f.door(0.9, 1, 2.3, M, { glass: true, trim: P })
  f.win(-0.75, 0.85, 1.5, 1.45, { c: M, trim: P })
  f.win(2.35, 0.85, 0.85, 1.45, { c: M, trim: P })
  f.door(-3.2, 0.95, 2.25, '#5a4030', { trim: P })
  for (const [k, s, w, h, u, y] of [
    ['calmisto', 'ESTANC CAL MISTO', 3.6, 0.42, 0.6, 2.62],
    ['calmisto2', 'Tabacs · Revistes', 1.3, 0.17, -0.75, 2.38],
  ] as [string, string, number, number, number, number][])
    f.text(k, 420, w, h, u, y, 0.12, (g, W, H) => {
      g.fillStyle = '#5a2f1f'
      g.fillRect(0, 0, W, H)
      g.fillStyle = '#f4d58a'
      g.font = `600 ${Math.round(H * 0.62)}px ${FONT}`
      g.fillText(s, W / 2, H / 2 + 2, W * 0.92)
    })
  for (const u of [-3.2, -0.75, 2]) f.win(u, 3.75, 0.95, 1.35, { c: '#4b4037', trim: P, blind: 0.35 + (u + 3) * 0.08, bc: '#cfc6b0' })
  f.cornice(f.h - 0.1, '#b9a583', 0.4)
}
