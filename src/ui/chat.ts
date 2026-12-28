/** Chat lateral. Apagado hasta que cada persona lo activa; si el servidor falla, el juego sigue igual. */
import { APODO, LARGO, TEXTO, apodoValido, revisa, type Motivo } from '../../servidor/chat/src/reglas'
import type { Game } from '../game'
import { CHAT_URL } from './chat-url'
import { el, $ } from './ui'

interface Uno {
  id: string
  apodo: string
}
type Aviso =
  | { t: 'dentro'; yo: string; gente: Uno[] }
  | { t: 'entra' | 'sale'; id: string; apodo: string }
  | { t: 'di'; id: string; de: string; apodo: string; texto: string }
  | { t: 'no'; motivo: Motivo }
  | { t: 'denunciado'; ok: boolean }
const CLAVE = 'castellbell-chat',
  RAPIDAS = ['¡Hola!', 'Bona tarda!', 'Vaig cap a La Cova', '¿Un pádel?', '¡Bien jugado!'],
  INTENTOS = 5
let g: Game,
  panel: HTMLElement,
  lista: HTMLElement,
  estado: HTMLElement,
  aviso: HTMLElement,
  campo: HTMLInputElement,
  ws: WebSocket | null = null,
  yo = '',
  gente: Uno[] = [],
  callados = new Set<string>(),
  sinLeer = 0,
  intentos = 0,
  latido = 0,
  espera = 0,
  quiere = false
const boton = (c: string, t: string, on: () => void) => {
  const b = el('button', c) as HTMLButtonElement
  b.type = 'button'
  b.textContent = t
  b.onclick = on
  return b
}
const apodo = () => {
    try {
      return localStorage.getItem(CLAVE) ?? ''
    } catch {
      return ''
    }
  },
  recuerda = (a: string) => {
    try {
      if (a) localStorage.setItem(CLAVE, a)
      else localStorage.removeItem(CLAVE)
    } catch {
      /* sin almacenamiento */
    }
  }

export async function abre(juego: Game) {
  g = juego
  if (panel && !panel.hidden) {
    cierra()
    return
  }
  if (!apodo() && !(await activa())) return
  if (!panel) monta()
  panel.hidden = false
  $('#hud').classList.add('charlando')
  sinLeer = 0
  marca()
  lista.scrollTop = lista.scrollHeight
  if (!ws && !quiere) conecta()
}
function cierra() {
  panel.hidden = true
  $('#hud').classList.remove('charlando')
  $('#bChat').focus({ preventScroll: true })
}
/** Condiciones y apodo. Sin este paso no se conecta nada. */
async function activa(fallo = ''): Promise<boolean> {
  const p = g.ui.card(
    'Chat del pueblo',
    `${fallo ? fallo + '\n' : ''}Aquí escriben personas de verdad que están jugando ahora y a las que no conoces.\nNo digas tu nombre, tu escuela, dónde vives ni tu teléfono. Si tienes menos de 14 años, pide permiso en casa.\nLos mensajes no se guardan. Si alguien denuncia uno, se conserva siete días para revisarlo.`,
    [{ t: 'Entrar en el chat', main: true }],
    {
      close: 'Ahora no',
      html: `<label class="apodo">Apodo<input id="apodo" maxlength="${APODO[1]}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`,
    },
  )
  const c = $('#apodo') as HTMLInputElement
  let v = (c.value = apodo())
  c.oninput = () => {
    v = c.value
  }
  c.onkeydown = e => {
    e.stopPropagation()
    if (e.key === 'Enter') ($('#sheet .opt.main') as HTMLButtonElement).click()
    if (e.key === 'Escape') ($('#sheet .opt:last-child') as HTMLButtonElement).click()
  }
  if (await p) return false
  const a = apodoValido(v)
  if (!a) return activa(TEXTO.apodo)
  recuerda(a)
  return true
}
function monta() {
  panel = el('aside', 'chat')
  panel.setAttribute('aria-label', 'Chat')
  const cab = el('header'),
    quien = el('button', 'quien') as HTMLButtonElement,
    f = el('form'),
    rap = el('div', 'rapidas')
  estado = el('span')
  quien.type = 'button'
  quien.append(estado)
  quien.onclick = personas
  cab.append(quien, boton('salir', 'Salir', sale), boton('cerrar', 'Cerrar', cierra))
  lista = el('ol')
  lista.setAttribute('role', 'log')
  lista.setAttribute('aria-live', 'polite')
  aviso = el('p', 'aviso')
  aviso.setAttribute('role', 'status')
  campo = el('input') as HTMLInputElement
  campo.maxLength = LARGO
  campo.placeholder = 'Escribe un mensaje'
  campo.setAttribute('aria-label', 'Mensaje')
  campo.autocomplete = 'off'
  campo.enterKeyHint = 'send'
  for (const r of RAPIDAS) rap.append(boton('', r, () => di(r)))
  const env = el('button', 'enviar') as HTMLButtonElement
  env.type = 'submit'
  env.textContent = 'Enviar'
  f.append(campo, env)
  f.onsubmit = e => {
    e.preventDefault()
    if (di(campo.value)) campo.value = ''
  }
  panel.append(cab, lista, aviso, rap, f)
  panel.addEventListener('keydown', e => {
    e.stopPropagation()
    if (e.key === 'Escape') cierra()
  })
  document.body.append(panel)
}
const nota = (t: string, mal = false) => {
  aviso.textContent = t
  aviso.classList.toggle('mal', mal)
  clearTimeout(espera)
  if (t)
    espera = window.setTimeout(() => {
      aviso.textContent = ''
    }, 5000)
}
const pinta = () => {
  estado.textContent =
    ws?.readyState === 1 && yo
      ? gente.length === 1
        ? 'Solo estás tú'
        : `${gente.length} personas`
      : quiere
        ? 'Conectando…'
        : 'Sin conexión'
}
const marca = () => {
  const b = $('#bChat')
  b.dataset.n = sinLeer ? String(Math.min(9, sinLeer)) : ''
  b.setAttribute('aria-label', sinLeer ? `Chat, ${sinLeer} sin leer` : 'Chat')
}
function di(t: string) {
  const r = revisa(t)
  if ('motivo' in r) {
    nota(TEXTO[r.motivo], true)
    return false
  }
  if (ws?.readyState !== 1 || !yo) {
    nota('Sin conexión. Vuelve a intentarlo en un momento.', true)
    return false
  }
  ws.send(JSON.stringify({ t: 'di', texto: r.texto }))
  return true
}
function linea(m: { id: string; de: string; apodo: string; texto: string } | string) {
  const abajo = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 40,
    li = el('li')
  if (typeof m === 'string') {
    li.className = 'nota'
    li.textContent = m
  } else {
    const b = el('b'),
      s = el('span')
    b.textContent = m.apodo
    s.textContent = m.texto
    li.append(b, s)
    li.dataset.de = m.de
    if (m.de === yo) li.className = 'mio'
    else {
      const q = boton('mas', '⋯', () => void opciones(m))
      q.setAttribute('aria-label', `Opciones del mensaje de ${m.apodo}`)
      li.append(q)
    }
  }
  lista.append(li)
  while (lista.children.length > 60) lista.firstElementChild!.remove()
  if (abajo) lista.scrollTop = lista.scrollHeight
}
function calla(u: Uno) {
  callados.add(u.id)
  for (const li of lista.querySelectorAll<HTMLElement>('li')) if (li.dataset.de === u.id) li.remove()
  nota(`Ya no verás los mensajes de ${u.apodo}.`)
}
async function opciones(m: { id: string; de: string; apodo: string; texto: string }) {
  const i = await g.ui.card(
    m.apodo,
    `«${m.texto}»`,
    [
      { t: 'Silenciar', sub: 'Dejas de ver sus mensajes. No se entera.' },
      { t: 'Denunciar y silenciar', sub: 'Se guarda este mensaje siete días para revisarlo.' },
    ],
    { close: 'Volver' },
  )
  if (i === 1) ws?.send(JSON.stringify({ t: 'denuncia', id: m.id }))
  if (i >= 0) calla({ id: m.de, apodo: m.apodo })
}
async function personas() {
  if (!yo) return
  const L = gente.filter(u => u.id !== yo),
    i = await g.ui.card(
      'Quién está ahora',
      L.length ? 'Toca un nombre para silenciarlo o volver a leerlo.' : 'De momento, solo estás tú.',
      L.map(u => ({ t: u.apodo, sub: callados.has(u.id) ? 'Silenciado' : '' })),
      { close: 'Volver' },
    )
  if (i < 0) return
  const u = L[i]
  if (callados.delete(u.id)) nota(`Vuelves a leer a ${u.apodo}.`)
  else calla(u)
}
function conecta() {
  quiere = true
  pinta()
  let s: WebSocket
  try {
    s = new WebSocket(CHAT_URL)
  } catch {
    corta()
    return
  }
  ws = s
  const mio = () => ws === s
  s.onopen = () => {
    if (mio()) s.send(JSON.stringify({ t: 'hola', apodo: apodo() }))
  }
  s.onmessage = e => {
    if (!mio() || e.data === 'pong') return
    let m: Aviso
    try {
      m = JSON.parse(e.data)
    } catch {
      return
    }
    recibe(m)
  }
  s.onclose = () => {
    if (mio()) corta()
  }
  clearInterval(latido)
  latido = window.setInterval(() => {
    if (s.readyState === 1) s.send('ping')
  }, 30000)
}
function corta() {
  ws = null
  yo = ''
  gente = []
  clearInterval(latido)
  if (quiere && ++intentos <= INTENTOS)
    setTimeout(
      () => {
        if (quiere && !ws) conecta()
      },
      Math.min(20000, 1000 * 2 ** intentos),
    )
  else if (quiere) {
    quiere = false
    nota('El chat no responde. El juego sigue igual; vuelve a abrirlo más tarde.', true)
  }
  pinta()
}
function sale() {
  quiere = false
  const s = ws
  ws = null
  s?.close(1000)
  yo = ''
  gente = []
  callados.clear()
  clearInterval(latido)
  lista.innerHTML = ''
  recuerda('')
  sinLeer = 0
  marca()
  pinta()
  cierra()
  g.ui.toast('Has salido del chat')
}
function recibe(m: Aviso) {
  if (m.t === 'dentro') {
    yo = m.yo
    gente = m.gente
    intentos = 0
    linea(`Has entrado como ${gente.find(u => u.id === yo)?.apodo}`)
  } else if (m.t === 'entra') {
    gente.push({ id: m.id, apodo: m.apodo })
    linea(`${m.apodo} ha entrado`)
  } else if (m.t === 'sale') {
    gente = gente.filter(u => u.id !== m.id)
    linea(`${m.apodo} ha salido`)
  } else if (m.t === 'di') {
    if (callados.has(m.de)) return
    linea(m)
    if (panel.hidden) {
      sinLeer++
      marca()
    }
  } else if (m.t === 'denunciado')
    nota(m.ok ? 'Denuncia enviada. Gracias.' : 'No se ha podido denunciar: el mensaje ya no está en el servidor. Lo hemos silenciado.')
  else if (m.t === 'no') {
    if (m.motivo === 'apodo' || m.motivo === 'ocupado') {
      quiere = false
      const s = ws
      ws = null
      s?.close(1000)
      void activa(TEXTO[m.motivo]).then(ok => {
        if (ok) conecta()
        else {
          recuerda('')
          pinta()
          cierra()
        }
      })
    } else nota(TEXTO[m.motivo], true)
  }
  pinta()
}
