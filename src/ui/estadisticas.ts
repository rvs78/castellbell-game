/**
 * Recuento de uso. El juego avisa de lo que pasa (una visita, una partida, un encargo) con valores de una
 * lista cerrada, y el servidor guarda totales por día. Aparte va el nombre,
 * solo si lo ha escrito quien juega y sabe que se envía (`firma`): se borra a los treinta días. No hay cookies ni nada guardado en el dispositivo:
 * la señal de la pestaña vive en memoria y sirve para saber cuánta gente juega ahora. Si el envío falla, no pasa nada.
 */
import { nombre, valido, type Aparato, type Envio, type Par, type Suceso } from '../../api/_lib/listas.js'
import { idioma } from '../places/traduccion'
import { antigua, NOMBRE, SITIO } from './sitio'

/** En desarrollo está apagado; `?cuenta` lo enciende para las pruebas, que imitan el servidor. Los navegadores manejados por un programa no cuentan. */
const DESTINO = import.meta.env.DEV
  ? typeof location !== 'undefined' && new URLSearchParams(location.search).has('cuenta')
    ? '/api/e'
    : ''
  : typeof navigator !== 'undefined' && navigator.webdriver
    ? ''
    : `${SITIO}api/e`
/** Cada cuánto se da señal de vida, y lo mínimo entre dos envíos. */
const LATIDO = 45_000,
  PAUSA = 10_000

/** Móvil, tableta u ordenador, por el puntero y el lado corto de la pantalla. */
export const aparato = (tactil: boolean, corto: number): Aparato => (!tactil ? 'pc' : corto >= 600 ? 'tableta' : 'movil')

export function navegador(ua: string): string {
  return /Edg(e|A|iOS)?\//.test(ua)
    ? 'edge'
    : /SamsungBrowser/.test(ua)
      ? 'samsung'
      : /Firefox|FxiOS/.test(ua)
        ? 'firefox'
        : /Chrome|CriOS/.test(ua)
          ? 'chrome'
          : /Safari/.test(ua)
            ? 'safari'
            : 'otro'
}

/** Familia de la web desde la que se llega. La dirección en sí no sale del navegador. */
export function procedencia(referente: string, propio: string): string {
  let h = ''
  try {
    h = referente ? new URL(referente).hostname.replace(/^www\./, '') : ''
  } catch {
    h = ''
  }
  if (!h || h === propio || h === NOMBRE || h === 'rvs78.github.io') return 'directo'
  if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|qwant|startpage)\.|search\.brave\.com$/.test(h)) return 'buscador'
  if (/(^|\.)(facebook|instagram|twitter|tiktok|youtube|linkedin|reddit|threads|bsky|mastodon)\.|^(x\.com|t\.co|youtu\.be|fb\.me)$/.test(h))
    return 'red'
  if (/(^|\.)(whatsapp|telegram|discord)\.|^(t\.me|wa\.me)$/.test(h)) return 'mensajeria'
  return 'otra'
}

/** Familia de la tarjeta gráfica, a partir del nombre que da el navegador. */
export function tarjeta(nombre: string): string {
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(nombre)
    ? 'procesador'
    : /nvidia|geforce|quadro|rtx|gtx/i.test(nombre)
      ? 'nvidia'
      : /\bamd\b|radeon|\bati\b/i.test(nombre)
        ? 'amd'
        : /intel/i.test(nombre)
          ? 'intel'
          : /apple/i.test(nombre)
            ? 'apple'
            : /adreno/i.test(nombre)
              ? 'adreno'
              : /mali/i.test(nombre)
                ? 'mali'
                : /powervr/i.test(nombre)
                  ? 'powervr'
                  : 'otra'
}

export const tramo = (fps: number): string => (fps < 15 ? '0-14' : fps < 30 ? '15-29' : fps < 50 ? '30-49' : '50+')

/** Nombre de un minijuego en la lista: su primera palabra, sin acentos. */
export const minijuego = (nombre: string): string =>
  nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(' ')[0]
    .toLowerCase()

let cola: Par[] = [],
  senal = '',
  quien = '',
  visto = 0,
  ultimo = 0,
  cita = 0

/** Segundos a la vista desde el envío anterior. */
function segundos(ahora: number): number {
  const t = visto ? (ahora - visto) / 1000 : 0
  visto = document.hidden ? 0 : ahora
  return Math.max(0, Math.min(60, Math.round(t)))
}

function envia(alSalir = false) {
  clearTimeout(cita)
  cita = 0
  const ahora = Date.now(),
    x: Envio = {
      s: senal,
      d: aparato(matchMedia('(pointer:coarse)').matches, Math.min(screen.width, screen.height)),
      t: segundos(ahora),
      e: cola,
      ...(quien ? { n: quien } : {}),
    }
  if (!x.e.length && !x.t) return
  cola = []
  ultimo = ahora
  const cuerpo = JSON.stringify(x)
  try {
    // al salir, el navegador solo garantiza este camino
    if (alSalir && navigator.sendBeacon?.(DESTINO, cuerpo)) return
    void fetch(DESTINO, {
      method: 'POST',
      body: cuerpo,
      keepalive: true,
      credentials: 'omit',
      headers: { 'Content-Type': 'text/plain' },
    }).catch(() => {})
  } catch {
    // sin red o con el envío bloqueado, el juego sigue igual
  }
}

/** Apunta un suceso. Lo que no está en la lista cerrada se descarta aquí mismo. */
export function cuenta(t: Suceso, v: string | number = '') {
  if (!senal || !valido(t, String(v))) return
  cola.push([t, String(v)])
  if (!cita) cita = window.setTimeout(envia, Math.max(1500, PAUSA - (Date.now() - ultimo)))
}

/** Si se está contando. En desarrollo y en las pruebas, no. */
export const cuentaYa = () => !!senal

/** Nombre con el que se firman los envíos: solo el que ha escrito quien juega, sabiendo que se envía. */
export function firma(l: { name: string; apodo?: boolean }): string {
  return (quien = l.apodo === true ? nombre(l.name) : '')
}

/** Empieza a contar: una visita, con el aparato y de dónde llega. Se llama una vez, al abrir el juego. */
export function empieza() {
  if (!DESTINO || senal) return
  senal = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('')
  visto = document.hidden ? 0 : Date.now()
  cuenta('visita')
  cuenta('dis', aparato(matchMedia('(pointer:coarse)').matches, Math.min(screen.width, screen.height)))
  cuenta('nav', navegador(navigator.userAgent))
  cuenta('idi', idioma())
  cuenta('sitio', location.hostname === NOMBRE ? 'nueva' : antigua() ? 'antigua' : 'otra')
  cuenta('ref', procedencia(document.referrer, location.hostname))
  cuenta(
    'app',
    matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true
      ? 'si'
      : 'no',
  )
  setInterval(() => !document.hidden && envia(), LATIDO)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) envia(true)
    else visto = Date.now()
  })
  addEventListener('pagehide', () => envia(true))
}
