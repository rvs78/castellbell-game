// El mismo presupuesto de dibujo que «rendimiento», en sábado: la puerta del Jackpot y La Cova, llenas.
import { midePuntos } from './rendimiento.mjs'
export default (p, foto) =>
  midePuntos(p, foto, [
    ['jackpot lleno', 149, -3.5, 140.3, -1.85, 2, 18],
    ['lacova llena', null, 0, 0, 0, 2, 11],
  ])
