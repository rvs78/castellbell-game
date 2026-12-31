/** Pantalla completa: se recuerda en el dispositivo, aparte de la partida, y el navegador solo la concede tras un toque. */
import { almacen } from '../systems/partida'

const CLAVE = 'castellbell.pantalla'
/** Instalado en la pantalla de inicio ya se abre sin barras. Se mira al cargar: después, también se cumple en pantalla completa. */
export const INSTALADO =
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as unknown as { standalone?: boolean }).standalone === true
/** Con «iphone» no se puede pedir, pero sí añadir el juego a la pantalla de inicio. */
export const pantalla: 'si' | 'iphone' | 'no' = INSTALADO
  ? 'no'
  : document.fullscreenEnabled
    ? 'si'
    : /iPhone|iPod/.test(navigator.userAgent)
      ? 'iphone'
      : 'no'
export const dentro = () => !!document.fullscreenElement
export const laQuiere = () => pantalla === 'si' && almacen()?.getItem(CLAVE) === '1'
function recuerda(v: boolean) {
  try {
    almacen()?.setItem(CLAVE, v ? '1' : '0')
  } catch {
    /* sin almacenamiento */
  }
}
/** Hay que llamarla en el mismo toque. Falso si el navegador no la concede. */
export async function entra() {
  if (dentro()) return true
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    return true
  } catch {
    return false
  }
}
/** Entra o sale y lo recuerda. */
export async function alterna() {
  if (dentro()) {
    recuerda(false)
    await document.exitFullscreen().catch(() => {})
    return true
  }
  const ok = await entra()
  if (ok) recuerda(true)
  return ok
}
export const NO_DEJA = 'El navegador no ha permitido la pantalla completa',
  PASOS_IPHONE =
    '1. En Safari, pulsa Compartir.\n2. Elige «Añadir a pantalla de inicio».\n3. Abre el juego desde ese icono.\nAllí la partida se guarda aparte. Si ya tienes una, llévala con «Pasar la partida entre dispositivos».',
  EN_IPHONE = `El iPhone no deja que una página web ocupe toda la pantalla, pero puedes abrir el juego sin barras desde un icono.\n${PASOS_IPHONE}`,
  DIBUJO =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="off" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path class="on" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>'
