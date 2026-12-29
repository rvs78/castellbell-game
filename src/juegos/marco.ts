/** Marco común de los minijuegos: pantalla propia, botones táctiles y teclado. */
import type { Game } from '../game'
import type { Estilo } from '../audio/audio'
import { el } from '../ui/ui'

export interface Mando {
  x: number
  y: number
  a: boolean
  /** Pulsación nueva del botón principal. */ pulsa: boolean
  b: boolean
  pulsaB: boolean
}
/** Escucha teclado y botones. `suelta` retira los oyentes. */
export function mandos() {
  const teclas = new Set<string>(),
    boton = { izq: false, der: false, a: false, b: false },
    palanca = { x: 0, y: 0 }
  let pa = false,
    pb = false,
    fuera = false
  const T = (e: KeyboardEvent) => {
    const baja = e.type === 'keydown'
    // con una ficha abierta, el teclado es suyo
    if (baja && document.querySelector('#sheet:not([hidden])')) return
    if (e.code === 'Escape' && baja) {
      fuera = true
      return
    }
    if (!/^(Arrow|Key[WASDEGX]|Space|Enter|Shift)/.test(e.code)) return
    if (e.code === 'Enter' && (e.target as HTMLElement).tagName === 'BUTTON') return
    e.preventDefault()
    if (baja) {
      if (!e.repeat) {
        if (['Space', 'KeyE', 'Enter'].includes(e.code)) pa = true
        if (['KeyG', 'KeyX'].includes(e.code) || e.code.startsWith('Shift')) pb = true
      }
      teclas.add(e.code)
    } else teclas.delete(e.code)
  }
  const blur = () => teclas.clear()
  addEventListener('keydown', T)
  addEventListener('keyup', T)
  addEventListener('blur', blur)
  const k = (...c: string[]) => c.some(q => teclas.has(q))
  return {
    palanca,
    get fuera() {
      return fuera
    },
    sal() {
      fuera = true
    },
    une(b: HTMLElement, q: keyof typeof boton) {
      const on = (e: Event) => {
          e.preventDefault()
          e.stopPropagation()
          boton[q] = true
          b.classList.add('down')
          if (q === 'a') pa = true
          if (q === 'b') pb = true
        },
        off = () => {
          boton[q] = false
          b.classList.remove('down')
        }
      b.addEventListener('pointerdown', on)
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, off)
      b.addEventListener('contextmenu', e => e.preventDefault())
    },
    lee(): Mando {
      const m = {
        x: (k('ArrowRight', 'KeyD') || boton.der ? 1 : 0) - (k('ArrowLeft', 'KeyA') || boton.izq ? 1 : 0) || palanca.x,
        y: (k('ArrowUp', 'KeyW') ? 1 : 0) - (k('ArrowDown', 'KeyS') ? 1 : 0) || palanca.y,
        a: boton.a || k('Space', 'KeyE', 'Enter'),
        pulsa: pa,
        b: boton.b || k('KeyG', 'KeyX', 'ShiftLeft', 'ShiftRight'),
        pulsaB: pb,
      }
      pa = pb = false
      return m
    },
    suelta() {
      removeEventListener('keydown', T)
      removeEventListener('keyup', T)
      removeEventListener('blur', blur)
    },
  }
}
/** Botón que pausa el juego y vuelve a enseñar las instrucciones. */
export function ayuda(g: Game, nombre: string, texto: string) {
  const b = el('button', 'sec ayuda')
  b.textContent = '?'
  b.setAttribute('aria-label', 'Pausa e instrucciones')
  b.onclick = () => {
    if (!g.ui.open) void g.ui.card(nombre, texto, [], { close: 'Seguir jugando' })
  }
  return b
}
/** Espera al siguiente fotograma y devuelve los segundos transcurridos. */
export function reloj() {
  let antes = performance.now()
  return () =>
    new Promise<number>(r =>
      requestAnimationFrame(n => {
        const dt = Math.min(0.05, Math.max(0, (n - antes) / 1000))
        antes = n
        r(dt)
      }),
    )
}

/** Fuerza de una carga mantenida: sube y baja, hay que soltar en el momento justo. */
export const vaiven = (t: number, ritmo = 0.62) => {
  const c = (t * ritmo) % 2
  return c > 1 ? 2 - c : c
}
/** Juego de recreativa: lógica pura con pintado sobre un lienzo de 240 × 288. */
export interface Partida {
  puntos: number
  vidas: number
  nivel: number
  fin: boolean
  /** Sonidos pendientes. */ ruido: string[]
  paso(dt: number, m: Mando): void
  pinta(c: CanvasRenderingContext2D): void
}
export const W = 240,
  H = 288
export async function pantalla(
  g: Game,
  nombre: string,
  boton: string,
  texto: string,
  musica: Estilo,
  crea: () => Partida,
): Promise<number> {
  const caja = el('div', 'arcade'),
    barra = el('div', 'marcador'),
    pts = el('b'),
    info = el('span'),
    sal = el('button'),
    lienzo = el('canvas') as HTMLCanvasElement,
    dir = el('div', 'cruceta'),
    izq = el('button', '', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'),
    der = el('button', '', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'),
    a = el('button', 'accion'),
    M = mandos()
  caja.setAttribute('role', 'dialog')
  caja.setAttribute('aria-label', nombre)
  izq.setAttribute('aria-label', 'Izquierda')
  der.setAttribute('aria-label', 'Derecha')
  sal.textContent = 'Salir'
  a.textContent = boton
  sal.onclick = () => M.sal()
  lienzo.width = W
  lienzo.height = H
  barra.append(pts, info, ayuda(g, nombre, texto), sal)
  dir.append(izq, der)
  caja.append(barra, lienzo, dir, a)
  document.body.append(caja)
  M.une(izq, 'izq')
  M.une(der, 'der')
  M.une(a, 'a')
  const c = lienzo.getContext('2d')!,
    p = crea(),
    cuadro = reloj(),
    antes = g.mode
  g.mode = 'busy'
  g.fondo = musica
  let cola = 0.9
  try {
    while (!M.fuera && cola > 0) {
      let dt = await cuadro()
      const m = M.lee()
      if (g.ui.open) continue
      if (p.fin) cola -= dt
      else
        for (; dt > 0; dt -= 1 / 120) {
          p.paso(Math.min(dt, 1 / 120), m)
          m.pulsa = m.pulsaB = false
        }
      for (const r of p.ruido.splice(0)) g.audio.play(r as Parameters<Game['audio']['play']>[0], 0.5)
      p.pinta(c)
      const t = `${p.puntos} puntos`,
        i = `Nivel ${p.nivel}, ${p.vidas} ${p.vidas === 1 ? 'vida' : 'vidas'}`
      if (pts.textContent !== t) pts.textContent = t
      if (info.textContent !== i) info.textContent = i
    }
  } finally {
    M.suelta()
    caja.remove()
    g.fondo = null
    g.mode = antes
    g.input.take('action')
  }
  return p.puntos
}
/** Dibujo de píxeles: cada letra es un color de la paleta. */
export function pixel(filas: string[], paleta: Record<string, string>) {
  const c = document.createElement('canvas')
  c.width = filas[0].length
  c.height = filas.length
  const g = c.getContext('2d')!
  filas.forEach((f, y) =>
    [...f].forEach((q, x) => {
      if (paleta[q]) {
        g.fillStyle = paleta[q]
        g.fillRect(x, y, 1, 1)
      }
    }),
  )
  return c
}
