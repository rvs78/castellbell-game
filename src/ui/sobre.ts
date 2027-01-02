/** Ficha «Sobre el juego»: créditos, avisos, versión, buzón y novedades. Se abre desde la portada y desde el menú. */
import { CREDITS } from '../places/content'
import { buzon, CLAVE } from './buzon'
import { ACTUAL, novedades, rotulo } from './novedades'
import type { UI } from './ui'

const BUZON = 'El buzón «Escribir al autor» envía tu mensaje por correo a través de Web3Forms; el juego no guarda nada.'
/** Aviso del recuento de uso (src/ui/estadisticas.ts). */
const CUENTA =
  'El juego cuenta las visitas, sin cookies y sin guardar direcciones IP. Si escribes un nombre, el autor lo ve con tus visitas y tu tiempo de juego; se borra a los 30 días. Para que no se envíe, déjalo vacío.'

export async function sobre(ui: UI): Promise<void> {
  for (;;) {
    const i = await ui.card('Sobre el juego', `${CREDITS}${CLAVE ? '\n' + BUZON : ''}\n${CUENTA}\n${rotulo(ACTUAL)}`, [
      ...(CLAVE ? [{ t: 'Escribir al autor', sub: 'Sugerencias, fallos y peticiones de cambio' }] : []),
      { t: 'Novedades', sub: 'Qué ha cambiado en cada versión' },
    ])
    if (i < 0) return
    if (CLAVE && i === 0) await buzon(ui)
    else await novedades(ui)
  }
}
