/** Guardar, salir, continuar y finalizar: la partida vive solo en este dispositivo. */
import type { Game } from '../game'
import type { Save } from './state'
import { eur } from '../ui/ui'
import { crea } from './traspaso'

/** Con las cookies bloqueadas, el navegador lanza un error con solo nombrar el almacenamiento. */
export const almacen = () => {
  try {
    return localStorage
  } catch {
    return undefined
  }
}
/** «Montse, día 3, 120 €», para saber qué partida se continúa. */
export const resumen = (d: Save) => `${d.look.name ? d.look.name + ', ' : ''}día ${d.day}, ${eur(d.money)}`
/** Cuándo se guardó, en palabras: hoy, ayer o la fecha. */
export function cuando(t: number | undefined, ahora = new Date()) {
  if (!t) return ''
  const f = new Date(t),
    dia = (q: Date) => new Date(q.getFullYear(), q.getMonth(), q.getDate()).getTime(),
    n = Math.round((dia(ahora) - dia(f)) / 864e5),
    h = f.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
  return `${n === 0 ? 'hoy' : n === 1 ? 'ayer' : `el ${f.toLocaleDateString('es', { day: 'numeric', month: 'long' })}`} a las ${h}`
}
/** Al cambiar de aplicación, bloquear el móvil o cerrar la pestaña, el navegador puede no avisar más. */
export function vigila(g: Game) {
  addEventListener('pagehide', () => g.save())
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) g.save()
  })
}
/** Vuelve a la portada. Recargar deja limpia la memoria del móvil. */
function portada() {
  const u = new URL(location.href)
  u.searchParams.delete('azud')
  u.hash = ''
  history.replaceState(null, '', u)
  location.reload()
}
export async function salir(g: Game): Promise<void> {
  const ok = g.save(),
    d = g.state.d,
    i = await g.ui.card(
      'Salir del juego',
      ok
        ? `La partida está guardada en este dispositivo: ${resumen(d)}.\nAl volver, pulsa «Continuar la partida».`
        : 'Este navegador no permite guardar. Si sales, perderás la partida. Suele ocurrir en modo privado o al abrir el juego dentro de otra aplicación: ábrelo en Chrome o Safari.',
      [
        { t: ok ? 'Salir y continuar otro día' : 'Salir sin guardar', main: ok },
        { t: 'Pasar a otro dispositivo', sub: 'Con un código para copiar y pegar' },
        { t: 'Finalizar la partida', sub: 'La borra de este dispositivo' },
      ],
      { close: 'Seguir jugando' },
    )
  if (i === 0) return portada()
  if (i === 1) {
    await crea(g.ui, d)
    return salir(g)
  }
  if (i !== 2) return
  const n = d.encargos?.hechos.length ?? 0,
    j = await g.ui.card(
      '¿Finalizar la partida?',
      `Terminas con ${d.day === 1 ? 'un día' : `${d.day} días`} de juego, ${eur(d.money)} y ${n === 0 ? 'ningún encargo hecho' : n === 1 ? 'un encargo hecho' : `${n} encargos hechos`}.\nSe borrará de este dispositivo y no se puede recuperar.`,
      [{ t: 'Finalizar y borrar' }],
      { close: 'Conservarla' },
    )
  if (j !== 0) return salir(g)
  g.state.reset()
  portada()
}
