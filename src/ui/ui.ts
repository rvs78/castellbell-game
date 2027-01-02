import { dibujo } from './dibujos'
import { escribe, traduce } from '../places/traduccion'
import { WorldMap, Place } from '../world/map'
export const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T
export const el = (tag: string, cls = '', html = '') => {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (html) e.innerHTML = html
  return e
}
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
export const eur = (n: number) =>
  `${(n % 1 ? n.toFixed(2).replace('.', ',') : String(n)).replace(/^(-?\d+)(\d{3})(?=,|$)/, (t, a, b) => (a.length > 1 ? a + '.' + b : t))} €`
const svg = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const ICON = {
  menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  jump: svg('<path d="M12 19V5M5 12l7-7 7 7"/>'),
  exit: svg('<path d="M14 4H5v16h9M10 12h11M17 8l4 4-4 4"/>'),
  horn: svg('<path d="M3 9v6h4l7 5V4L7 9zM18 8a6 6 0 0 1 0 8"/>'),
  cam: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  prev: svg('<path d="M15 5l-7 7 7 7"/>'),
  next: svg('<path d="M9 5l7 7-7 7"/>'),
  corre: svg('<circle cx="15" cy="4.5" r="2"/><path d="M6 11l4-3 4 1.5 2 3.5h3M12 9l-2 5 4 3v5M10 14l-2 3H4"/>'),
  bolsa: svg('<path d="M6 9h12l1.5 11h-15zM9 9V7a3 3 0 0 1 6 0v2M9 13h6"/>'),
  cesta: svg('<path d="M3 10h18l-2.5 10h-13zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3"/>'),
  hambre: svg('<path d="M7 3v6a2.5 2.5 0 0 0 5 0V3M9.5 11.5V21M17 21V3c-3 2-3 8 0 10"/>'),
  energia: svg('<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>'),
  off: svg('<path d="M12 3v9M6.5 6.5a8 8 0 1 0 11 0"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
}
export interface Option {
  t: string
  /** Dibujo SVG propio. */ icono?: string
  sub?: string
  price?: string
  off?: boolean
  main?: boolean
}
export interface CardOpts {
  /** Es un diálogo: quién lo dice (null, sin voz) y, si no es el texto de la ficha, qué dice. */ voz?: [string | null, string?]
  img?: string
  face?: string
  html?: string
  close?: string
}

/** Sitios con ilustración en public/img. */
const CON_FOTO = new Set(['jackpot.webp', 'lacova.webp', 'piscina.webp', 'pontvell.webp'])
export class UI {
  hud = $('#hud')
  sheet = $('#sheet')
  open = false
  private acts = $('#act')
  private st = 0
  private sp = 0
  private lastStreet = ''
  base!: HTMLCanvasElement
  onOpen: (o: boolean) => void = () => {}
  onClick: () => void = () => {}
  /** Alguien habla (o calla, sin papel). Devuelve cuántos segundos dura. */
  onVoz: (rol: string | null, texto?: string) => number = () => 0
  constructor() {
    for (const [id, k] of [
      ['#menu', 'menu'],
      ['#bJump', 'jump'],
      ['#bExit', 'exit'],
      ['#bHorn', 'horn'],
      ['#bCam', 'cam'],
      ['#rPrev', 'prev'],
      ['#rNext', 'next'],
      ['#rOff', 'off'],
      ['#bBag', 'bolsa'],
      ['#bCesta i', 'cesta'],
      ['#bRun', 'corre'],
      ['#vital i:nth-of-type(1)', 'hambre'],
      ['#vital i:nth-of-type(2)', 'energia'],
    ] as const)
      $(id).innerHTML = ICON[k]
    $('#wanted').innerHTML = '<i></i>'.repeat(5)
  }
  mode(m: 'walk' | 'drive' | 'none') {
    this.hud.className = m
  }
  toast(t: string, k: '' | 'good' | 'bad' = '', ms = 2600) {
    const e = el('div', 'toast ' + k)
    e.textContent = t
    const b = $('#toasts')
    while (b.children.length > 2) b.firstChild!.remove()
    b.append(e)
    setTimeout(() => e.remove(), ms)
  }
  say(who: string, t: string, rol: string | null = null) {
    const dura = this.onVoz(rol, t),
      tr = traduce(t),
      q = el('span')
    escribe(q, t, tr)
    $('#speech').innerHTML = `<b>${esc(who)}</b>`
    $('#speech').append(q)
    clearTimeout(this.sp)
    this.sp = window.setTimeout(
      () => {
        $('#speech').innerHTML = ''
      },
      Math.max(1600 + (t.length + (tr?.length ?? 0)) * 45, dura * 1000 + 600),
    )
  }
  action(label: string | null) {
    if (label === null) {
      if (!this.acts.hidden) this.acts.hidden = true
      return
    }
    if (this.acts.hidden) this.acts.hidden = false
    const s = this.acts.firstElementChild!
    if (s.textContent !== label) s.textContent = label
  }
  /** Placa de calle esmaltada: aparece al entrar en una calle o lugar. */
  street(n: string) {
    if (!n || n === this.lastStreet) return
    this.lastStreet = n
    const e = $('#street')
    e.textContent = n
    e.classList.add('on')
    clearTimeout(this.st)
    this.st = window.setTimeout(() => e.classList.remove('on'), 3200)
  }
  goal(t: string, sub = '') {
    const h = t ? `${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}` : ''
    const e = $('#goal')
    if (e.innerHTML !== h) e.innerHTML = h
  }
  fade(f: () => void | Promise<void>) {
    return new Promise<void>(r => {
      $('#fade').classList.add('on')
      setTimeout(async () => {
        await f()
        setTimeout(() => {
          $('#fade').classList.remove('on')
          r()
        }, 120)
      }, 300)
    })
  }
  /** Muestra una hoja y devuelve el índice elegido, o -1 al cerrar. */
  card(title: string, text: string, options: Option[] = [], o: CardOpts = {}): Promise<number> {
    return new Promise(res => {
      const prev = document.activeElement as HTMLElement | null
      this.open = true
      this.onOpen(true)
      this.sheet.hidden = false
      this.sheet.innerHTML = ''
      this.onVoz(o.voz?.[0] ?? null, o.voz?.[1] ?? text)
      const c = el('div', 'card'),
        all = [...options, { t: o.close ?? 'Cerrar' }]
      // el dedo que abrió la ficha no puede elegir en ella: solo vale el que baja con la ficha ya puesta
      let propio = false
      c.addEventListener('pointerdown', () => (propio = true), true)
      c.addEventListener(
        'click',
        e => {
          if (!propio && e.detail) {
            e.stopPropagation()
            e.preventDefault()
          }
        },
        true,
      )
      if (o.img && CON_FOTO.has(o.img))
        c.append(
          Object.assign(document.createElement('img'), {
            src: `${import.meta.env.BASE_URL}img/${o.img}`,
            alt: '',
            // no todos los sitios tienen imagen: solo ocupa lugar cuando llega
            hidden: true,
            onload(this: HTMLImageElement) {
              this.hidden = false
            },
            onerror(this: HTMLImageElement) {
              this.remove()
            },
          }),
        )
      const h = el('div', o.face ? 'who' : '')
      if (o.face)
        h.append(
          Object.assign(document.createElement('img'), {
            src: `${import.meta.env.BASE_URL}img/${o.face}`,
            alt: '',
            // no todos los sitios tienen imagen: solo ocupa lugar cuando llega
            hidden: true,
            onload(this: HTMLImageElement) {
              this.hidden = false
            },
            onerror(this: HTMLImageElement) {
              this.remove()
            },
          }),
        )
      const b = el('div')
      const t = el('h2')
      t.textContent = title
      b.append(t)
      for (const l of text.split('\n').filter(Boolean)) {
        const p = el('p')
        if (o.voz) escribe(p, l)
        else p.textContent = l
        b.append(p)
      }
      h.append(b)
      c.append(h)
      if (o.html) c.append(el('div', '', o.html))
      const g = el('div', 'opts'),
        done = (i: number) => {
          this.sheet.hidden = true
          this.open = false
          this.onVoz(null)
          this.onOpen(false)
          removeEventListener('keydown', esc_)
          prev?.focus?.({ preventScroll: true })
          this.onClick()
          res(i)
        }
      all.forEach((q, i) => {
        const e = el('button', 'opt' + ((q as Option).main ? ' main' : '')) as HTMLButtonElement,
          s = el('span')
        if (o.voz) escribe(s, q.t)
        else s.textContent = q.t
        const u = q as Option
        if (u.icono) e.append(el('i', 'dib', u.icono))
        if (u.sub) {
          const m = el('small')
          m.textContent = u.sub
          s.append(m)
        }
        e.append(s)
        if (u.price) {
          const m = el('em')
          m.textContent = u.price
          e.append(m)
        }
        e.disabled = !!u.off
        e.onclick = () => done(i === all.length - 1 ? -1 : i)
        g.append(e)
      })
      const esc_ = (e: KeyboardEvent) => {
        if (e.code === 'Escape') done(-1)
      }
      addEventListener('keydown', esc_)
      c.append(g)
      this.sheet.append(c)
      ;(g.querySelector('button:not(:disabled)') as HTMLElement).focus({ preventScroll: true })
    })
  }
  status(money: number, clock: string, wanted: number, escondido = false) {
    const m = $('#money'),
      t = eur(money)
    if (m.textContent !== t) m.textContent = t
    const c = $('#clock')
    if (c.textContent !== clock) c.textContent = clock
    const w = $('#wanted')
    w.setAttribute('aria-label', `Búsqueda ${wanted} de 5${escondido ? ', escondido' : ''}`)
    w.classList.toggle('oculto', escondido)
    w.dataset.t = escondido ? 'Escondido' : ''
    w.classList.toggle('on', wanted > 0)
    ;[...w.children].forEach((e, i) => e.classList.toggle('on', i < wanted))
  }
  private enMano = ''
  /** Botón de usar lo que se lleva en la mano, con la munición que queda. */
  mano(id: string | null, n?: number) {
    const k = `${id}|${n}`
    if (k === this.enMano) return
    this.enMano = k
    const b = $('#bUse')
    b.hidden = !id
    if (!id) return
    $('i', b).innerHTML = dibujo(id)
    $('b', b).textContent = n === undefined ? '' : String(n)
    b.setAttribute(
      'aria-label',
      id === 'puno'
        ? 'Golpear'
        : n === undefined
          ? 'Mantén pulsado para cargar y suelta para golpear'
          : `Mantén pulsado para apuntar y suelta para tirar. Quedan ${n}`,
    )
  }
  private enCesta = ''
  /** Cesto de la compra, siempre a la vista dentro del súper. */
  cesta(c: { n: number; total: number } | null) {
    const k = c ? `${c.n}|${c.total}` : ''
    if (k === this.enCesta) return
    this.enCesta = k
    const b = $('#bCesta')
    b.hidden = !c
    if (!c) return
    $('b', b).textContent = c.n ? eur(c.total) : 'Cesto vacío'
    $('small', b).textContent = c.n ? `${c.n} en el cesto. Pagar` : ''
    b.classList.toggle('lleno', c.n > 0)
  }
  private nota = ''
  /** Cajas de munición que se pintan en los dos mapas. */
  cajas: { id: string; x: number; z: number; llena: boolean }[] = []
  private enVisor = ''
  /** Vista de tirador: tipo de mira, si se mira por la lente y marcas de caída, en píxeles bajo el centro. */
  visor(tipo: '' | 'tele' | 'cruz' | 'perdigon' | 'caida', lente = false, marcas: [number, number][] = []) {
    const k = `${tipo}|${lente}|${marcas.map(m => Math.round(m[1]))}`
    if (k === this.enVisor) return
    this.enVisor = k
    this.hud.classList.toggle('tirador', !!tipo)
    this.hud.classList.toggle('lente', lente)
    $('#mira').dataset.t = tipo
    const L = $('#marcas')
    L.hidden = tipo !== 'caida'
    while (L.children.length < marcas.length) L.append(el('i', '', '<b></b>'))
    // desde la más lejana, se escriben las etiquetas que no se pisan
    const con = new Set<number>()
    let y = 1e9
    for (let i = marcas.length - 1; i >= 0; i--)
      if (Math.abs(y - marcas[i][1]) >= 15) {
        con.add(i)
        y = marcas[i][1]
      }
    ;[...L.children].forEach((e, i) => {
      const m = marcas[i],
        h = e as HTMLElement
      h.hidden = !m
      if (!m) return
      h.style.top = `${Math.round(m[1])}px`
      h.firstElementChild!.textContent = con.has(i) ? `${m[0]} m` : ''
    })
  }
  private enMuni = ''
  /** Munición que queda de lo que se lleva en la mano. `tope` 0: sin límite. */
  municion(id: string, nombre = '', n = 0, tope = 0, aviso = '') {
    const k = `${id}|${n}|${aviso}`
    if (k === this.enMuni) return
    this.enMuni = k
    const m = $('#muni')
    m.hidden = !id
    if (!id) return
    $('i', m).innerHTML = dibujo(id)
    $('b', m).textContent = n ? (tope ? `${n} / ${tope}` : String(n)) : 'Sin munición'
    $('small', m).textContent = n ? nombre : aviso
    m.classList.toggle('poca', n > 0 && n <= Math.max(2, tope * 0.2))
    m.classList.toggle('nada', !n)
  }
  /** `f`, fuerza cargada de 0 a 1; `abre`, dispersión en radianes; `esc`, píxeles por radián. */
  mira(on: boolean, blanco: boolean, f = 0, abre = 0, esc = 900) {
    const m = $('#mira')
    if (m.hidden === on) m.hidden = !on
    m.classList.toggle('on', blanco)
    const k = `${Math.round(f * 50)}|${Math.round(abre * esc)}`
    if (k === this.nota) return
    this.nota = k
    m.style.setProperty('--f', String(f))
    m.style.setProperty('--r', `${Math.round(abre * esc)}px`)
  }
  cancelar(on: boolean, guarda = false) {
    const b = $('#bNo'),
      q = $('#bGuarda'),
      v = guarda && !on
    if (b.hidden === on) b.hidden = !on
    if (q.hidden === v) q.hidden = !v
  }
  /** Faltas recientes que aún no han traído a la policía. */
  faltas(L: [string, number, number][]) {
    const t = L.filter(q => q[1])
        .map(([n, v, tope]) => `${n} ${v} de ${tope}`)
        .join(', '),
      e = $('#faltas')
    if (e.textContent !== t) e.textContent = t
  }
  /** Barras de hambre y energía. */
  vital(h: number, e: number) {
    for (const [id, n] of [
      ['#vHambre', h],
      ['#vEnergia', e],
    ] as const) {
      const m = $<HTMLMeterElement>(id),
        v = Math.round(n)
      if (m.value !== v) {
        m.value = v
        m.parentElement!.classList.toggle('mal', v <= 30 || (id === '#vEnergia' ? $<HTMLMeterElement>('#vHambre').value : 100) <= 30)
        m.classList.toggle('bajo', v <= 30)
      }
    }
  }
  private medida?: ResizeObserver
  /** Línea de la radio: si no cabe, se desplaza en bucle hasta que se ha leído entera. */
  private rotulo(e: Element, t: string) {
    let i = e.firstElementChild as HTMLElement | null
    if (i?.textContent === t) return
    e.textContent = ''
    i = el('i')
    i.textContent = i.dataset.t = t
    e.append(i)
    this.corre(e)
  }
  private corre(e: Element) {
    const i = e.firstElementChild as HTMLElement | null
    if (!i || !e.clientWidth) return
    e.classList.remove('corre')
    const w = i.getBoundingClientRect().width
    if (w <= e.clientWidth + 1) return
    i.style.setProperty('--w', `${-w - 40}px`)
    i.style.animationDuration = `${((w + 40) / 32 + 2.4).toFixed(1)}s`
    e.classList.add('corre')
  }
  /** Radio del coche: emisora sintonizada y lista desplegable. */
  radio(nombre: string, detalle: string, lista: string[], activa: number, elige: (i: number) => void) {
    const d = $('#rDial')
    this.rotulo(d.children[0], nombre)
    this.rotulo(d.children[1], detalle)
    // se mide al aparecer la radio y cuando cambia de ancho
    this.medida ??= new ResizeObserver(() => [...d.children].forEach(e => this.corre(e)))
    this.medida.observe(d)
    $('#radio').classList.toggle('off', activa < 0)
    const e = $('#emisoras')
    e.innerHTML = ''
    lista.forEach((n, i) => {
      const b = el('button', i === activa ? 'on' : '')
      b.textContent = n
      b.setAttribute('aria-pressed', String(i === activa))
      b.onclick = () => {
        elige(i)
        this.emisoras(false)
      }
      e.append(b)
    })
  }
  emisoras(on?: boolean) {
    const e = $('#emisoras')
    e.hidden = on === undefined ? !e.hidden : !on
    $('#rDial').setAttribute('aria-expanded', String(!e.hidden))
  }
  /** Adapta los mandos: en moto, bici o patinete no hay palanca ni radio. */
  vehiculo(t: 'coche' | 'moto' | 'bici' | 'patin', energia: string) {
    const c = this.hud.classList
    c.toggle('dos', t !== 'coche')
    c.toggle('sinfuel', energia === 'piernas')
    $('#bGas').textContent = t === 'bici' ? 'Pedalear' : 'Gas'
    $('#bGas').setAttribute('aria-label', t === 'bici' ? 'Pedalear' : 'Acelerar')
    $('#bHorn').setAttribute('aria-label', t === 'bici' || t === 'patin' ? 'Timbre' : 'Claxon')
    $('#bCam').setAttribute('aria-label', t === 'coche' ? 'Ver el interior del coche' : 'Ver en primera persona')
    $('#fuelt').textContent = energia === 'bateria' ? 'Batería' : 'Gasolina'
  }
  marcha(m: string) {
    const g = $('#gear')
    if (g.textContent !== m) {
      g.textContent = m
      g.classList.toggle('r', m === 'R')
      $('#bGear').classList.toggle('r', m === 'R')
    }
  }
  private niveles = -1
  dash(kmh: number, hp: number, fuel: number) {
    $('#speed').textContent = String(Math.round(kmh))
    const n = Math.ceil(hp),
      f = Math.ceil(fuel / 0.6)
    if (this.niveles === n * 1000 + f) return
    this.niveles = n * 1000 + f
    const e = $('#nEstado')
    $('#hp').style.width = n + '%'
    $('#hpn').textContent = n + ' %'
    e.setAttribute('aria-valuenow', String(n))
    e.classList.toggle('medio', n < 50 && n >= 25)
    e.classList.toggle('mal', n < 25)
    $('#fuel').style.width = f + '%'
    $('#fueln').textContent = f + ' %'
  }

  // ---- mapa ----
  private K = 0.5
  bake(map: WorldMap) {
    const c = (this.base = document.createElement('canvas'))
    c.width = map.nx * 4 * this.K
    c.height = map.nz * 4 * this.K
    const g = c.getContext('2d')!,
      X = (x: number) => (x - map.x0) * this.K,
      Z = (z: number) => (z - map.z0) * this.K
    const id = g.createImageData(map.nx, map.nz),
      col = [
        [176, 196, 142],
        [205, 214, 164],
        [226, 220, 206],
        [212, 184, 158],
        [122, 176, 200],
        [226, 212, 150],
        [160, 200, 130],
        [226, 220, 206],
        [214, 200, 170],
      ]
    for (let j = 0; j < map.nz; j++)
      for (let i = 0; i < map.nx; i++) {
        const o = j * (map.nx + 1) + i,
          q = col[map.cls[o]],
          s = 1 + (map.h[o] - map.h[Math.min(map.h.length - 1, o + map.nx + 2)]) * 0.05,
          k = (j * map.nx + i) * 4
        id.data[k] = q[0] * s
        id.data[k + 1] = q[1] * s
        id.data[k + 2] = q[2] * s
        id.data[k + 3] = 255
      }
    const t = document.createElement('canvas')
    t.width = map.nx
    t.height = map.nz
    t.getContext('2d')!.putImageData(id, 0, 0)
    g.drawImage(t, 0, 0, c.width, c.height)
    g.lineCap = g.lineJoin = 'round'
    for (const pass of [0, 1])
      for (const r of map.roads) {
        const big = r.w > 4 && r.k !== 'rail'
        if (!pass && !big) continue
        g.beginPath()
        for (let i = 0; i < r.p.length; i += 3) g.lineTo(X(r.p[i]), Z(r.p[i + 2]))
        g.lineWidth = big ? Math.max(r.w, 7) * this.K + (pass ? 0 : 2) : 1.1
        g.strokeStyle = !pass
          ? '#8e8f98'
          : r.k === 'rail'
            ? '#4d4a55'
            : big
              ? r.k.startsWith('motor') || r.k.startsWith('trunk')
                ? '#f0b46a'
                : r.w > 6.5
                  ? '#ffe9a8'
                  : '#ffffff'
              : '#b79c72'
        g.stroke()
      }
    g.fillStyle = '#c98d70'
    for (const b of map.buildings) {
      if (b.patio) continue
      g.beginPath()
      for (let i = 0; i < b.r.length; i += 2) g.lineTo(X(b.r[i]), Z(b.r[i + 1]))
      g.fill()
    }
  }
  private mark(g: CanvasRenderingContext2D, x: number, y: number, c: string, r: number, sq = false) {
    g.fillStyle = c
    g.strokeStyle = '#fff'
    g.lineWidth = r * 0.4
    g.beginPath()
    sq ? g.rect(x - r, y - r, r * 2, r * 2) : g.arc(x, y, r, 0, 7)
    g.fill()
    g.stroke()
  }
  /** Caja de munición en el mapa: verde con una bala, o gris si ya está vacía. */
  private caja(g: CanvasRenderingContext2D, x: number, y: number, r: number, llena: boolean) {
    this.mark(g, x, y, llena ? '#4c5b32' : '#8d9296', r, true)
    g.fillStyle = llena ? '#f4b730' : '#d5dade'
    g.beginPath()
    g.moveTo(x - r * 0.38, y + r * 0.66)
    g.lineTo(x - r * 0.38, y - r * 0.1)
    g.quadraticCurveTo(x - r * 0.3, y - r * 0.6, x, y - r * 0.78)
    g.quadraticCurveTo(x + r * 0.3, y - r * 0.6, x + r * 0.38, y - r * 0.1)
    g.lineTo(x + r * 0.38, y + r * 0.66)
    g.fill()
  }
  mini(
    map: WorldMap,
    x: number,
    z: number,
    yaw: number,
    places: Place[],
    target: { x: number; z: number } | null,
    cops: { x: number; z: number }[],
    span = 95,
  ) {
    const c = $<HTMLCanvasElement>('#mini canvas'),
      g = c.getContext('2d')!,
      W = c.width,
      s = W / (span * 2)
    g.fillStyle = '#b0c48e'
    g.fillRect(0, 0, W, W)
    g.drawImage(this.base, (x - span - map.x0) * this.K, (z - span - map.z0) * this.K, span * 2 * this.K, span * 2 * this.K, 0, 0, W, W)
    for (const p of places) {
      if (p.oculto) continue
      const dx = (p.x - x) * s,
        dz = (p.z - z) * s
      if (Math.hypot(dx, dz) < W / 2 - 6) this.mark(g, W / 2 + dx, W / 2 + dz, p.color, p.star ? 6 : 5)
    }
    for (const p of this.cajas) {
      const dx = (p.x - x) * s,
        dz = (p.z - z) * s
      if (Math.hypot(dx, dz) < W / 2 - 8) this.caja(g, W / 2 + dx, W / 2 + dz, 8, p.llena)
    }
    for (const p of cops) {
      const dx = (p.x - x) * s,
        dz = (p.z - z) * s
      if (Math.hypot(dx, dz) < W / 2) this.mark(g, W / 2 + dx, W / 2 + dz, performance.now() % 500 < 250 ? '#2b62ff' : '#c22f2b', 6)
    }
    if (target) {
      let dx = (target.x - x) * s,
        dz = (target.z - z) * s
      const l = Math.hypot(dx, dz),
        R = W / 2 - 13
      if (l > R) {
        dx *= R / l
        dz *= R / l
      }
      this.mark(g, W / 2 + dx, W / 2 + dz, '#f4b730', 9, true)
    }
    g.save()
    g.translate(W / 2, W / 2)
    g.rotate(Math.PI - yaw)
    g.fillStyle = '#c22f2b'
    g.strokeStyle = '#fff'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(0, -12)
    g.lineTo(8, 9)
    g.lineTo(0, 4)
    g.lineTo(-8, 9)
    g.closePath()
    g.stroke()
    g.fill()
    g.restore()
  }
  /** Mapa a pantalla completa. Al tocar un punto se fija el destino. */
  bigMap(
    map: WorldMap,
    x: number,
    z: number,
    yaw: number,
    target: { x: number; z: number } | null,
    set: (t: { x: number; z: number; name: string } | null) => void,
  ) {
    this.open = true
    this.onOpen(true)
    const s = el(
      'div',
      'screen',
      '<canvas aria-label="Mapa del municipio"></canvas><div class="bar2"><div class="plate" style="padding:10px 18px;font-weight:600">Toca un sitio para marcar el destino</div><button class="round" aria-label="Cerrar el mapa"></button></div>',
    )
    s.id = 'mapview'
    $('#screens').append(s)
    $('button', s).innerHTML = ICON.close
    const c = $<HTMLCanvasElement>('canvas', s),
      g = c.getContext('2d')!,
      D = Math.min(devicePixelRatio, 2)
    let k = 0.62,
      cx = x,
      cz = z
    const pts = new Map<number, [number, number]>()
    let moved = 0,
      pinch = 0
    const draw = () => {
      c.width = innerWidth * D
      c.height = innerHeight * D
      g.scale(D, D)
      g.fillStyle = '#b0c48e'
      g.fillRect(0, 0, innerWidth, innerHeight)
      const X = (a: number) => innerWidth / 2 + (a - cx) * k,
        Z = (a: number) => innerHeight / 2 + (a - cz) * k
      g.drawImage(this.base, X(map.x0), Z(map.z0), map.nx * 4 * k, map.nz * 4 * k)
      g.textAlign = 'center'
      g.font = '700 14px "Barlow Semi Condensed"'
      const used: number[][] = []
      for (const p of map.places.filter(p => !p.oculto).sort((a, b) => +!!b.star - +!!a.star)) {
        const a = X(p.x),
          b = Z(p.z)
        this.mark(g, a, b, p.color, 7)
        const w = g.measureText(p.name).width / 2 + 4
        if (used.some(u => Math.abs(u[0] - a) < u[2] + w && Math.abs(u[1] - b) < 17)) continue
        used.push([a, b, w])
        g.lineWidth = 4
        g.strokeStyle = '#fff'
        g.strokeText(p.name, a, b - 12)
        g.fillStyle = '#16203a'
        g.fillText(p.name, a, b - 12)
      }
      for (const q of this.cajas) this.caja(g, X(q.x), Z(q.z), 9, q.llena)
      if (target) this.mark(g, X(target.x), Z(target.z), '#f4b730', 9, true)
      g.save()
      g.translate(X(x), Z(z))
      g.rotate(Math.PI - yaw)
      g.fillStyle = '#c22f2b'
      g.strokeStyle = '#fff'
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(0, -13)
      g.lineTo(9, 10)
      g.lineTo(0, 5)
      g.lineTo(-9, 10)
      g.closePath()
      g.stroke()
      g.fill()
      g.restore()
    }
    const close = () => {
      s.remove()
      removeEventListener('resize', draw)
      this.open = false
      this.onOpen(false)
    }
    $('button', s).onclick = close
    addEventListener('resize', draw)
    c.onpointerdown = e => {
      pts.set(e.pointerId, [e.clientX, e.clientY])
      if (pts.size === 1) moved = 0
      pinch = 0
    }
    c.onpointermove = e => {
      const p = pts.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1]
      moved += Math.hypot(dx, dy)
      p[0] = e.clientX
      p[1] = e.clientY
      if (pts.size === 2) {
        const [a, b] = [...pts.values()],
          l = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (pinch) k = Math.min(3, Math.max(0.2, (k * l) / pinch))
        pinch = l
      } else {
        cx -= dx / k
        cz -= dy / k
      }
      draw()
    }
    c.onpointerup = c.onpointercancel = e => {
      pts.delete(e.pointerId)
      if (moved > 9 || e.type === 'pointercancel') return
      const wx = cx + (e.clientX - innerWidth / 2) / k,
        wz = cz + (e.clientY - innerHeight / 2) / k,
        p = [
          ...map.places.filter(q => !q.oculto),
          ...this.cajas.map(q => ({ ...q, name: q.llena ? 'Munición' : 'Munición, vacía hasta mañana' })),
        ]
          .map(q => ({ q, d: Math.hypot(q.x - wx, q.z - wz) * k }))
          .sort((a, b) => a.d - b.d)[0]
      if (target && Math.hypot(target.x - wx, target.z - wz) * k < 20) {
        target = null
        set(null)
      } else {
        target = p.d < 26 ? { x: p.q.x, z: p.q.z } : { x: wx, z: wz }
        set({ ...target, name: p.d < 26 ? p.q.name : 'Punto marcado' })
      }
      draw()
    }
    c.onwheel = e => {
      k = Math.min(3, Math.max(0.2, k * (e.deltaY < 0 ? 1.15 : 0.87)))
      draw()
    }
    draw()
  }
}
