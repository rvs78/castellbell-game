/**
 * Buzón «Escribir al autor»: sugerencias, fallos y peticiones de cambio.
 * El mensaje sale del navegador hacia Web3Forms, que lo reenvía por correo al autor. La dirección del autor
 * no está en el juego ni en el repositorio: solo la conoce ese servicio. No se carga ningún programa ajeno.
 */
import { idioma } from '../places/traduccion'
import { ACTUAL } from './novedades'
import { $, esc } from './ui'
import type { UI } from './ui'

const SERVICIO = 'https://api.web3forms.com/submit'
/**
 * Clave del formulario. Es pública por diseño, como un alias de correo: identifica el buzón, no da acceso a nada.
 * Vacía: el juego no ofrece el buzón. La crea el autor con su correo en web3forms.com (agentes/flujos/publicar.md).
 */
const PUBLICADA = 'c1bf7e4c-6719-4176-bb6b-e9a8cf043b94'
const enPruebas = () => (typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('buzon'))
export const CLAVE: string = import.meta.env.DEV ? (enPruebas() ?? PUBLICADA) : PUBLICADA

export const MOTIVOS = ['Sugerencia', 'Algo falla', 'Soy de un negocio o vecino y quiero un cambio', 'Otra cosa']
export const LARGO = [10, 1000] as const
const CORREO_MAX = 120,
  /** Un mensaje cada dos minutos y cinco al día por dispositivo. */
  PAUSA = 2 * 60e3,
  AL_DIA = 5,
  DIA = 24 * 3600e3,
  /** Nadie escribe un mensaje en menos tiempo: quien lo hace es un programa. */
  MINIMO = 3000,
  GUARDA = 'castellbell.buzon'

export interface Carta {
  motivo: number
  texto: string
  correo: string
}

/** Qué le falta al mensaje, o null si se puede enviar. */
export function revisa(m: Carta): string | null {
  const t = m.texto.trim(),
    c = m.correo.trim()
  if (!MOTIVOS[m.motivo]) return 'Elige un motivo.'
  if (t.length < LARGO[0]) return 'Escribe el mensaje: al menos una frase.'
  if (t.length > LARGO[1]) return `El mensaje no puede pasar de ${LARGO[1]} letras.`
  if (c && (c.length > CORREO_MAX || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c)))
    return 'Ese correo no parece correcto. Corrígelo o déjalo en blanco.'
  return null
}

/** Por qué no se puede enviar todavía, o null. `envios`: momentos de los envíos anteriores de este dispositivo. */
export function tope(ahora: number, envios: number[]): string | null {
  const hoy = envios.filter(t => ahora - t < DIA && t <= ahora)
  if (hoy.length >= AL_DIA) return 'Hoy ya has enviado cinco mensajes. Mañana podrás escribir otra vez.'
  if (hoy.some(t => ahora - t < PAUSA)) return 'Acabas de enviar un mensaje. Espera un par de minutos para escribir otro.'
  return null
}

/** Lo único que viaja: el mensaje y cuatro datos del juego. Nada de la partida ni del dispositivo. */
export function contenido(clave: string, m: Carta, juego: { version: string; idioma: string; tactil: boolean; sitio: string }) {
  const c = m.correo.trim()
  return {
    access_key: clave,
    subject: `Castellbell City: ${MOTIVOS[m.motivo]}`,
    from_name: 'Castellbell City',
    ...(c ? { email: c } : {}),
    Motivo: MOTIVOS[m.motivo],
    Mensaje: m.texto.trim(),
    Versión: juego.version,
    Diálogos: juego.idioma === 'ca' ? 'catalán' : 'castellano',
    Dispositivo: juego.tactil ? 'móvil o tableta' : 'ordenador',
    Dirección: juego.sitio,
  }
}

const enviados = (): number[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(GUARDA) ?? '[]')
    return Array.isArray(v) ? v.filter((t): t is number => typeof t === 'number') : []
  } catch {
    return []
  }
}
const apunta = (t: number) => {
  try {
    localStorage.setItem(GUARDA, JSON.stringify([...enviados().filter(x => t - x < DIA), t]))
  } catch {
    /* sin almacenamiento, el tope dura lo que la visita */
  }
}

/** Envía y dice si ha llegado. No lanza errores: sin red o con el servicio caído devuelve el motivo. */
async function envia(m: Carta): Promise<string | null> {
  const f = new FormData(),
    corte = new AbortController(),
    reloj = setTimeout(() => corte.abort(), 15000)
  for (const [k, v] of Object.entries(
    contenido(CLAVE, m, {
      version: ACTUAL.v,
      idioma: idioma(),
      tactil: matchMedia('(pointer: coarse)').matches,
      sitio: location.host,
    }),
  ))
    f.append(k, v)
  try {
    // sin cabeceras propias ni credenciales: una petición simple, que no deja rastro del jugador más allá del mensaje
    const r = await fetch(SERVICIO, { method: 'POST', body: f, signal: corte.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
    if (r.status === 429) return 'El buzón está lleno por hoy. Inténtalo mañana.'
    const j = (await r.json().catch(() => null)) as { success?: boolean } | null
    return r.ok && j?.success ? null : 'No se ha podido enviar. Inténtalo más tarde.'
  } catch {
    return 'No se ha podido enviar. Comprueba la conexión e inténtalo otra vez.'
  } finally {
    clearTimeout(reloj)
  }
}

const formulario = (m: Carta) =>
  `<div class="buzon"><label class="apodo">Motivo<select id="bzMotivo">${MOTIVOS.map((t, i) => `<option value="${i}"${i === m.motivo ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` +
  `<label class="apodo">Mensaje<textarea id="bzTexto" rows="5" maxlength="${LARGO[1]}" autocomplete="off" enterkeyhint="enter">${esc(m.texto)}</textarea><small id="bzCuenta"></small></label>` +
  `<label class="apodo">Tu correo, solo si quieres respuesta<input id="bzCorreo" type="email" inputmode="email" maxlength="${CORREO_MAX}" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(m.correo)}"><small>Opcional. Si eres menor, pide permiso a un adulto antes de ponerlo.</small></label>` +
  // trampa para programas: nadie la ve ni llega a ella con el teclado
  `<label class="trampa" aria-hidden="true">No rellenes esta casilla<input id="bzWeb" tabindex="-1" autocomplete="off"></label></div>`

/** Ficha del buzón. Conserva lo escrito mientras haya algo que corregir o el envío falle. */
export async function buzon(ui: UI): Promise<void> {
  const m: Carta = { motivo: 0, texto: '', correo: '' },
    abierto = Date.now()
  let aviso = tope(Date.now(), enviados()) ?? ''
  for (;;) {
    const p = ui.card(
        'Escribir al autor',
        `${aviso ? aviso + '\n' : ''}Cuenta qué mejorarías, qué falla o qué echas de menos en el juego.\nEl mensaje llega al autor por correo a través de Web3Forms. No escribas datos personales de nadie.`,
        [{ t: 'Enviar', main: true }],
        { html: formulario(m) },
      ),
      motivo = $('#bzMotivo') as HTMLSelectElement,
      texto = $('#bzTexto') as HTMLTextAreaElement,
      correo = $('#bzCorreo') as HTMLInputElement,
      trampa = $('#bzWeb') as HTMLInputElement,
      cuenta = $('#bzCuenta')
    let cebo = ''
    const pinta = () => (cuenta.textContent = `${texto.value.trim().length} de ${LARGO[1]}`)
    pinta()
    motivo.onchange = () => (m.motivo = Number(motivo.value))
    texto.oninput = () => {
      m.texto = texto.value
      pinta()
    }
    correo.oninput = () => (m.correo = correo.value)
    trampa.oninput = () => (cebo = trampa.value)
    // las teclas son del formulario: ni mueven al personaje ni cierran la ficha a medio escribir
    for (const e of [motivo, texto, correo]) e.onkeydown = k => k.stopPropagation()
    if ((await p) !== 0) return
    aviso = revisa(m) ?? tope(Date.now(), enviados()) ?? ''
    if (!aviso && Date.now() - abierto < MINIMO) aviso = 'Repasa el mensaje antes de enviarlo.'
    if (aviso) continue
    // a un programa se le dice que sí, para que no pruebe otra cosa
    if (!cebo) {
      ui.toast('Enviando…')
      aviso = (await envia(m)) ?? ''
      if (aviso) continue
      apunta(Date.now())
    }
    await ui.card(
      'Mensaje enviado',
      `Gracias por escribir. El autor lo leerá en su correo.${m.correo.trim() ? '\nSi hace falta, te responderá a la dirección que has dejado.' : ''}`,
    )
    return
  }
}
