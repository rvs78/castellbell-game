/** Calles modeladas a mano. Para añadir una: crea su archivo y ponla al final de la lista. */
import type { Calle } from './comun'
import { borrasCasas } from './borras-casas'
import { jackpot } from './jackpot'
import { hostalNou } from './hostal-nou'
import { piscinaVestuarios } from './piscina-vestuarios'
import { borrasCalle } from './borras-calle'
import { plazaBarcelona } from './plaza-barcelona'
import { avinguda } from './avinguda'
import { borrasEst } from './borras-est'
import { borrasOest } from './borras-oest'
import { ponent } from './ponent'
import { ponentEst } from './ponent-est'
import { ponentOest } from './ponent-oest'
import { equipaments } from './equipaments'
import { baumaEstanc } from './bauma-estanc'
import { baumaPlaza } from './bauma-plaza'
import { caliu } from './caliu'
import { bures } from './bures'

/** Cada calle empieza en una zona propia. */
export const CALLES: Calle[] = [
  borrasCasas,
  jackpot,
  hostalNou,
  piscinaVestuarios,
  borrasCalle,
  plazaBarcelona,
  avinguda,
  borrasEst,
  borrasOest,
  ponent,
  ponentOest,
  ponentEst,
  equipaments,
  baumaEstanc,
  baumaPlaza,
  caliu,
  bures,
]
