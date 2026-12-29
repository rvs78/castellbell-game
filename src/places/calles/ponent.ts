/** Joaquim Borràs, tramo oeste. La fila tiene tres cuerpos escalonados por parcela.
 * La entrada ocupa el bajo saliente. Los pisos se retranquean hacia el interior. */
import type { Obra } from './comun'

export function ponent({ cara }: Obra) {
  const calle: [number, number] = [0.54, -0.84]
  for (const i of [677, 682, 687, 692, 697]) {
    const ladrillo = i === 687 ? '#b67554' : '#aa6246',
      piedra = '#dacbb4',
      bajo = cara(i + 3, calle, ladrillo, 0.75),
      casa = cara(i, calle, ladrillo, 0.75),
      atico = cara(i + 1, calle, ladrillo, 0.75),
      alto = bajo.y + bajo.h - casa.y,
      paso = (casa.h - alto) / 2
    bajo.plinth(0.38, '#938577')
    bajo.shutter(-0.96, 2.85, Math.min(2.18, bajo.h - 0.4), '#a59580')
    bajo.door(1.76, 1.08, Math.min(2.2, bajo.h - 0.28), '#54443c', { glass: true, trim: piedra })
    bajo.cornice(bajo.h - 0.12, piedra, 0.19)
    for (let k = 0; k < 2; k++) {
      const y = alto + k * paso + 0.16
      casa.win(-1.25, y, 1.65, 2.13, { c: '#5d4b44', blind: ((i + k) % 4) / 6, bc: piedra })
      casa.balcony(-1.25, y, 2.55, 0.7, piedra, { style: 'fina', rail: '#484647', paso: 0.17 })
      casa.win(1.55, y + 0.84, 1.17, 1.29, { c: '#685951', sill: piedra, blind: ((i + k) % 3) / 4 })
    }
    casa.pipe(casa.w / 2 - 0.16, casa.h, '#776559')
    casa.cornice(casa.h - 0.12, piedra, 0.22)
    for (const u of [-1.4, 1.4]) atico.win(u, atico.h - 2.05, 1.25, 1.2, { c: '#625049', sill: piedra })
    atico.cornice(atico.h - 0.14, piedra, 0.22)
  }
}
