/** Módulos activos. Para añadir una mecánica nueva, crea su archivo e inclúyelo aquí. */
import type { Modulo } from './registro'
import { arsenal } from './arsenal'
import { botin } from './botin'
import { caza } from './caza'
import { averia } from './averia'
import { pelea } from './pelea'
import { golpes } from './golpes'
import { cosas } from './objetos'
import { explosion } from './explosion'
import { heridas } from './heridas'
import { necesidades } from './necesidades'

import { bares } from './bares'
import { padel } from '../places/padel'
import { hogar } from '../places/casa'
import { ambiente } from './ambiente'
import { aire } from './aire'
import { escala } from './escala'
import { autobus } from './autobus'
import { futbol } from './futbol'
import { encargos } from './encargos'
import { armadura } from './armadura'
import { despiste } from './despiste'
import { pintadas } from './pintadas'
import { banistas } from '../places/banistas'

export const MODULOS: Modulo[] = [
  necesidades,
  golpes,
  pelea,
  cosas,
  explosion,
  averia,
  heridas,
  arsenal,
  botin,
  caza,
  bares,
  ambiente,
  padel,
  escala,
  hogar,
  aire,
  autobus,
  futbol,
  pintadas,
  banistas,
  encargos,
  armadura,
  despiste,
]
