/** Ficha para compartir el juego: código QR de la dirección oficial, enlace, instalación como aplicación e imagen del código. */
import { copia } from '../systems/traspaso'
import { INSTALADO, PASOS_IPHONE } from './pantalla'
import { antigua, NOMBRE, SITIO } from './sitio'
import type { Option, UI } from './ui'

/** Aviso de instalación de Chrome y derivados: se guarda para lanzarlo desde el botón. */
type Aviso = Event & { prompt(): Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let aviso: Aviso | null = null,
  instalada = INSTALADO
addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  aviso = e as Aviso
})
addEventListener('appinstalled', () => {
  aviso = null
  instalada = true
})
const APPLE = /iPhone|iPod|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1),
  QR = `${import.meta.env.BASE_URL}qr.svg`
export const DIBUJO_QR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14.500 14.500h1M19.500 14.500h1M17 17h1M14.500 19.500h1M19.500 19.500h1"/></svg>'

/** Imagen del código con el nombre y la dirección debajo, para imprimirla o enviarla. */
async function guarda() {
  const i = new Image()
  i.src = QR
  await i.decode()
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1320 }),
    g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.imageSmoothingEnabled = false
  g.drawImage(i, 40, 40, 1000, 1000)
  g.fillStyle = '#0a1230'
  g.textAlign = 'center'
  g.font = '400 84px "Bowlby One", sans-serif'
  g.fillText('Castellbell City', 540, 1130)
  g.font = '600 56px "Barlow Semi Condensed", sans-serif'
  g.fillText(NOMBRE, 540, 1230)
  const b = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png'))
  if (!b) return false
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: 'castellbell-city-qr.png' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  return true
}
/** Lanza la instalación o explica cómo hacerla en este navegador. Devuelve qué decir después. */
async function instala(ui: UI) {
  if (aviso) {
    const a = aviso
    aviso = null
    await a.prompt()
    return (await a.userChoice).outcome === 'accepted' ? 'Instalada. Ábrela desde su icono.\n' : ''
  }
  await ui.card(
    'Instalar la app',
    APPLE
      ? `En el iPhone y el iPad se instala desde Safari.\n${PASOS_IPHONE}`
      : 'Abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio». El juego tendrá su icono y se abrirá sin barras.',
    [],
    { close: 'Entendido' },
  )
  return ''
}
export async function comparte(ui: UI): Promise<void> {
  const puede = typeof navigator.share === 'function'
  let dicho = ''
  for (;;) {
    const o: (Option & { k: string })[] = [
        ...(puede ? [{ k: 'envia', t: 'Compartir el enlace', main: true }] : []),
        // la dirección antigua no se instala: quien llegue a la nueva lo hará allí
        ...(instalada || antigua() ? [] : [{ k: 'instala', t: 'Instalar la app', sub: 'Con su icono y sin barras del navegador' }]),
        { k: 'copia', t: 'Copiar la dirección' },
        { k: 'guarda', t: 'Guardar el código QR', sub: 'Imagen para imprimir o enviar' },
      ],
      k =
        o[
          await ui.card(
            'Comparte Castellbell City',
            `${dicho}Quien apunte al código con la cámara del móvil entra directamente en el juego.`,
            o,
            {
              html: `<figure class="qr"><img src="${QR}" width="216" height="216" alt="Código QR de ${NOMBRE}"><figcaption>${NOMBRE}</figcaption></figure>`,
            },
          )
        ]?.k
    if (!k) return
    dicho = ''
    if (k === 'envia')
      await navigator.share({ title: 'Castellbell City', text: 'Castellbell City, el pueblo en 3D', url: SITIO }).catch(() => {})
    else if (k === 'instala') dicho = await instala(ui)
    else if (k === 'copia')
      dicho = (await copia(SITIO)) ? 'Dirección copiada. Ya puedes pegarla.\n' : `No se ha podido copiar. La dirección es ${NOMBRE}.\n`
    else dicho = (await guarda()) ? 'Imagen guardada en las descargas.\n' : 'No se ha podido crear la imagen.\n'
  }
}
