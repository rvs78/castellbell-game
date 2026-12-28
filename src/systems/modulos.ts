/** Módulos activos. Para añadir una mecánica nueva, crea su archivo e inclúyelo aquí. */
import type { Modulo } from './registro'
import { golpes } from './golpes'
import { necesidades } from './necesidades'

export const MODULOS: Modulo[] = [necesidades, golpes]
