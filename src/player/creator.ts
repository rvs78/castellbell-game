/** Portada y creador de avatar. */
import type { Look } from './avatar'
import { HEROES, alDia, heroLook } from './people'
import { CERCANAS, GENTE, PIEZAS, TEJIDOS, TONOS, zona } from './wardrobe'
import { BARBAS, PEINADOS, TIPOS, admite } from './pelo'
import { el, $, esc, UI } from '../ui/ui'
import type { Save } from '../systems/state'
import { eligeIdioma, idioma, LENGUA, type Idioma } from '../places/traduccion'
import { cuando, resumen } from '../systems/partida'
import { crea, exporta, recibe, trae } from '../systems/traspaso'
import { antigua, enlace, NOMBRE } from '../ui/sitio'
import { comparte, DIBUJO_QR } from '../ui/comparte'
import { CLAVE } from '../ui/buzon'
import { sobre } from '../ui/sobre'
import { alterna, dentro, DIBUJO, EN_IPHONE, entra, laQuiere, NO_DEJA, pantalla } from '../ui/pantalla'

/** Devuelve la partida que se continúa, o null para empezar otra. */
/** Mientras llega lo que hace falta, el botón pulsado lo dice y no admite otro toque. */
const LLEGAN = 'Llegan los vecinos…'
async function aguarda(b: HTMLButtonElement, q: Promise<unknown>) {
  const antes = b.innerHTML
  let ya = false
  void q.then(() => (ya = true))
  await Promise.resolve()
  if (ya) return
  b.setAttribute('aria-busy', 'true')
  b.disabled = true
  b.textContent = LLEGAN
  await q
  b.disabled = false
  b.removeAttribute('aria-busy')
  b.innerHTML = antes
}
export function home(
  ui: UI,
  saved: Save | null,
  gente: { prota: Promise<void>; todos: Promise<void> },
  /** Partida que venía en un enlace de mudanza; `guardada` si ya se ha quedado aquí. */
  llega?: { partida: Save | null; guardada: boolean },
): Promise<Save | null> {
  return new Promise(res => {
    const s = el(
      'div',
      'screen',
      `<h1 class="nom"><img src="./titulo.webp" width="960" height="427" alt="Castellbell City, i el Vilar" draggable="false"></h1><p class="sitio" aria-hidden="true"></p><div class="go">${antigua() ? `<div class="mudanza note"><span>El juego se ha mudado a <b>${NOMBRE}</b></span><button data-k="mudar">${saved ? 'Llevar mi partida' : 'Ir allí'}</button></div>` : ''}${saved ? `<button class="big" data-k="continue">Continuar la partida<small>${esc(resumen(saved))}${saved.guardada ? `. Guardada ${cuando(saved.guardada)}` : ''}</small></button>` : ''}<button class="big ${saved ? 'alt' : ''}" data-k="new">${saved ? 'Empezar de nuevo' : 'Elegir personaje'}</button><button class="note" data-k="traer">${saved ? 'Pasar la partida entre dispositivos' : 'Traer una partida de otro dispositivo'}</button><div class="lengua note" role="group" aria-label="Idioma de los diálogos"><span>Diálogos</span>${('es ca'.split(' ') as Idioma[]).map(l => `<button data-l="${l}" lang="${l}">${LENGUA[l]}</button>`).join('')}</div><button class="note" data-k="info">Obra no oficial hecha por Rubén. ${CLAVE ? 'Créditos, novedades y contacto' : 'Créditos y novedades'}</button></div>`,
    )
    s.id = 'home'
    $('#screens').append(s)
    const P = el('button', 'intro pantalla', DIBUJO) as HTMLButtonElement,
      pinta = () => {
        P.setAttribute('aria-pressed', String(dentro()))
        P.setAttribute('aria-label', dentro() ? 'Salir de la pantalla completa' : 'Pantalla completa')
      }
    P.dataset.k = 'pantalla'
    pinta()
    if (pantalla !== 'no') s.append(P)
    const Q = el('button', 'intro comparte', DIBUJO_QR)
    Q.dataset.k = 'comparte'
    Q.setAttribute('aria-label', 'Compartir el juego con un código QR')
    s.append(Q)
    document.addEventListener('fullscreenchange', pinta)
    const marca = () => {
      for (const b of s.querySelectorAll<HTMLElement>('[data-l]')) b.setAttribute('aria-pressed', String(b.dataset.l === idioma()))
    }
    marca()
    /** Quien la tenía puesta vuelve a entrar con el toque que empieza la partida. */
    const empieza = () => {
      document.removeEventListener('fullscreenchange', pinta)
      if (laQuiere()) void entra()
    }
    let espera = false
    const juega = async (b: HTMLButtonElement, d: Save) => {
      espera = true
      empieza()
      await aguarda(b, gente.todos)
      s.remove()
      res(d)
    }
    if (llega?.guardada)
      void ui.card('Tu partida ya está aquí', `${resumen(saved!)}.\nDesde ahora, juega en ${NOMBRE}.`, [], { close: 'Entendido' })
    else if (llega?.partida)
      void recibe(ui, llega.partida, saved).then(d => d && juega(s.querySelector<HTMLButtonElement>('[data-k=continue]')!, d))
    else if (llega)
      void ui.card(
        'La partida no ha llegado',
        'El enlace estaba incompleto. Vuelve a la dirección anterior y pulsa otra vez «Llevar mi partida».',
        [],
        {
          close: 'Entendido',
        },
      )
    s.onclick = async e => {
      const b = (e.target as HTMLElement).closest('button'),
        k = b?.dataset.k
      if (b?.dataset.l) {
        eligeIdioma(b.dataset.l as Idioma)
        return marca()
      }
      if (!b || !k || espera) return
      if (k === 'info') {
        void sobre(ui)
        return
      }
      if (k === 'pantalla') {
        if (pantalla === 'iphone') void ui.card('Jugar a pantalla completa', EN_IPHONE, [], { close: 'Entendido' })
        else if (!(await alterna())) void ui.card('Pantalla completa', `${NO_DEJA}.`)
        return
      }
      if (k === 'comparte') {
        void comparte(ui)
        return
      }
      if (k === 'mudar') {
        location.href = enlace(saved ? await exporta(saved) : null, idioma())
        return
      }
      if (k === 'traer') {
        const i = saved
          ? await ui.card('Pasar la partida entre dispositivos', 'La partida viaja en un código para copiar y pegar, sin cuentas.', [
              { t: 'Llevar esta partida', sub: 'Crea un código para el otro dispositivo' },
              { t: 'Traer una partida', sub: 'Pega aquí el código del otro dispositivo' },
            ])
          : 1
        if (i === 0) return crea(ui, saved!)
        const d = i === 1 && (await trae(ui, saved))
        if (d) await juega(b, d)
        return
      }
      if (
        k === 'new' &&
        saved &&
        (await ui.card(
          '¿Empezar de nuevo?',
          'Se borrará la partida guardada en este dispositivo.',
          [{ t: 'Borrar y empezar', main: true }],
          { close: 'Conservarla' },
        )) !== 0
      )
        return
      espera = true
      empieza()
      await aguarda(b, k === 'continue' ? gente.todos : gente.prota)
      s.remove()
      res(k === 'continue' ? saved : null)
    }
  })
}
/** Lo que se dice bajo el campo del nombre. Si cambia lo que se guarda (api/_lib/cuenta.js), cambia también esto. */
export const AVISO_NOMBRE = 'El autor del juego verá este nombre y cuánto juegas durante 30 días. Usa un apodo o déjalo vacío.'
/** Nombres que pone el juego: no los ha escrito nadie. */
export const deSerie = (n: string) => n === 'Forastero' || HEROES.some(h => h[0] === n) || [...NOMBRES.f, ...NOMBRES.m].includes(n)
const NOMBRES = {
  f: ['Montse', 'Aina', 'Laia', 'Mercè', 'Núria', 'Carla', 'Marta', 'Rosa'],
  m: ['Jordi', 'Paco', 'Sergi', 'Marc', 'Pau', 'Quim', 'Andreu'],
}
const COLOR: Record<string, string> = {
  '#efece4': 'blanco',
  '#1f2226': 'negro',
  '#6e7378': 'gris',
  '#a32b30': 'rojo',
  '#23407f': 'azul marino',
  '#d9a52b': 'mostaza',
  '#2f6b4c': 'verde',
  '#c4652a': 'teja',
  '#6b4590': 'morado',
  '#d1849a': 'rosa',
  '#6fa6bf': 'celeste',
  '#5f4a38': 'marrón',
  '#8c9468': 'oliva',
  '#cbb994': 'arena',
  '#15110f': 'negro',
  '#33201a': 'castaño oscuro',
  '#5a3522': 'castaño',
  '#8a5a35': 'castaño claro',
  '#b98a4f': 'rubio oscuro',
  '#e0c48a': 'rubio',
  '#8f3322': 'pelirrojo',
  '#8c8c8c': 'gris',
  '#e2dfd8': 'blanco',
  '#3a5f9a': 'azul',
  '#a3487a': 'fucsia',
}
const pick = <T>(l: T[]) => l[Math.floor(Math.random() * l.length)],
  sexo = (l: Look): 'f' | 'm' => (/Female/.test(l.real ?? '') ? 'f' : 'm')
/** Combinación al azar, con colores que suelen ir juntos. */
function azar(s: 'f' | 'm'): Look {
  const real = pick(CERCANAS[s]),
    pelos = PEINADOS.map(p => p[1]).filter(p => p && p !== 'calvo' && admite(real, p)),
    neutro = ['#1f2226', '#23407f', '#5f4a38', '#6e7378', '#cbb994'],
    r = Math.random
  return {
    ...heroLook(0),
    name: pick(NOMBRES[s]),
    real,
    peinado: r() < 0.55 && pelos.length ? pick(pelos) : undefined,
    rizo: r() < 0.3 ? 1 + Math.floor(r() * 2) : 0,
    barba: s === 'm' && r() < 0.5 ? Math.floor(r() * BARBAS.length) : undefined,
    ropa: pick(GENTE[s]),
    tall: 0.25 + r() * 0.6,
    wide: 0.25 + r() * 0.5,
    tinte: {
      skin: r() < 0.5 ? pick(TONOS.skin.slice(0, 4)) : undefined,
      hair: r() < 0.7 ? pick(TONOS.hair.slice(0, 9)) : undefined,
      top: r() < 0.7 ? pick(TONOS.ropa) : undefined,
      bottom: r() < 0.5 ? pick(neutro) : undefined,
      shoes: r() < 0.4 ? pick(neutro) : undefined,
    },
    gafas: r() < 0.35 ? 1 + Math.floor(r() * 4) : 0,
    gorro: r() < 0.3 ? 1 + Math.floor(r() * 6) : 0,
    gorroColor: pick(TONOS.ropa),
    bolso: r() < 0.35 ? 1 + Math.floor(r() * 3) : 0,
    bolsoColor: pick(neutro),
    extra: r() < 0.3 ? 1 + Math.floor(r() * 4) : 0,
  }
}
/** Devuelve el aspecto elegido. `show` actualiza el modelo 3D en vivo y encuadra el cuerpo o la cara. */
export function maker(
  show: (l: Look, turn?: number, plano?: 'cuerpo' | 'cara') => void,
  start?: Look,
  todos?: Promise<void>,
): Promise<Look> {
  return new Promise(res => {
    let k: Look = structuredClone(alDia(start ?? heroLook(0))),
      tab = start ? 'cabeza' : 'quien',
      turn = 0,
      propio = !!start,
      escrito = false,
      todas = false
    const inicial = structuredClone(k)
    const s = el(
      'div',
      'screen',
      `<div class="giro" aria-label="Arrastra para girar el personaje"><div class="vistas" role="group" aria-label="Vista previa"><button data-turn="0">Frente</button><button data-turn="1">Perfil</button><button data-turn="2">Espalda</button></div></div><div class="panel"><h2>¿Quién eres?</h2><input type="text" maxlength="14" aria-label="Nombre" aria-describedby="avisoNombre" autocomplete="off"><small id="avisoNombre" class="nota-nombre">${AVISO_NOMBRE}</small><div class="tabs" role="tablist"></div><div class="body"></div><button class="big">${start ? 'Guardar cambios' : 'Salir a la calle'}</button></div>`,
    )
    s.id = 'maker'
    $('#screens').append(s)
    const name = $<HTMLInputElement>('input', s),
      tabs = $('.tabs', s),
      body = $('.body', s),
      giro = $('.giro', s)
    name.value = k.name
    name.oninput = () => {
      k.name = name.value
      propio = escrito = true
    }
    const T: Record<string, string> = { quien: 'Personaje', cabeza: 'Cabeza', cuerpo: 'Cuerpo', ropa: 'Ropa', extra: 'Extras' },
      view = () => show(k, turn, tab === 'cabeza' || tab === 'extra' ? 'cara' : 'cuerpo')
    const lamina = (g: 'f' | 'm', i: number, hoja: string) => {
      const n = GENTE.f.length + GENTE.m.length,
        q = (g === 'f' ? 0 : GENTE.f.length) + i
      return `<i class="${hoja}" style="background-image:url(./people/${hoja}.webp);background-size:${n * 100}% 100%;background-position-x:${(q / (n - 1)) * 100}%"></i>`
    }
    const grid = (label: string, key: 'real' | 'ropa', hoja: string) => {
      const g = sexo(k),
        now = key === 'ropa' ? (k.ropa ?? k.real) : k.real
      const lista =
        key === 'real' && !todas && CERCANAS[g].includes(now!)
          ? CERCANAS[g]
          : key === 'real'
            ? [...new Set([...CERCANAS[g], ...GENTE[g]])]
            : GENTE[g]
      return `<div class="field"><span>${label}</span><div class="presets">${lista.map((id, i) => `<button data-key="${key}" data-id="${id}" aria-label="${label} ${i + 1}" aria-pressed="${now === id}">${lamina(g, GENTE[g].indexOf(id), hoja)}</button>`).join('')}</div>${lista.length < GENTE[g].length ? '<button class="mas" data-mas="1">Más caras</button>' : ''}</div>`
    }
    const sw = (label: string, key: string, now: string | undefined, l: string[], base = true) =>
      `<div class="field"><span>${label}</span><div class="chips">${base ? `<button class="sw base" data-c="${key}" data-s="" aria-label="${label}, el original" aria-pressed="${!now}"></button>` : ''}${l.map((c, i) => `<button class="sw" style="background:${c}" data-c="${key}" data-s="${c}" aria-label="${label}, ${COLOR[c] ?? 'tono ' + (i + 1)}" aria-pressed="${now === c}"></button>`).join('')}</div></div>`
    const chips = (label: string, key: 'gafas' | 'gorro' | 'bolso' | 'extra') =>
      `<div class="field"><span>${label}</span><div class="chips">${PIEZAS[key].map((t, i) => `<button data-key="${key}" data-v="${i}" aria-pressed="${(k[key] ?? 0) === i}">${t}</button>`).join('')}</div></div>`
    const telas = (label: string, z: string, now = 0) =>
      `<div class="field"><span>${label}</span><div class="chips">${TEJIDOS.map((t, i) => `<button data-tj="${z}" data-v="${i}" aria-pressed="${now === i}">${t}</button>`).join('')}</div></div>`
    const opciones = (label: string, dato: string, now: string, l: [string, string][]) =>
      `<div class="field"><span>${label}</span><div class="chips">${l.map(([t, v]) => `<button data-o="${dato}" data-v="${v}" aria-pressed="${now === v}">${t}</button>`).join('')}</div></div>`
    const range = (label: string, key: 'tall' | 'wide', a: string, b: string) =>
      `<label class="field"><span>${label}</span><input type="range" min="0" max="1" step=".05" value="${k[key] ?? 0.5}" data-key="${key}"><small class="ends"><b>${a}</b><b>${b}</b></small></label>`
    const draw = () => {
      const t = k.tinte ?? {}
      tabs.innerHTML = Object.entries(T)
        .map(([i, n]) => `<button role="tab" data-tab="${i}" aria-selected="${i === tab}">${n}</button>`)
        .join('')
      body.innerHTML =
        tab === 'quien'
          ? `<div class="field inicio"><div class="chips" role="group" aria-label="Cuerpo"><button data-g="f" aria-pressed="${sexo(k) === 'f'}">Mujer</button><button data-g="m" aria-pressed="${sexo(k) === 'm'}">Hombre</button><button data-r="1">Al azar</button><button data-reset="1">Restaurar</button></div></div><div class="field"><div class="presets" aria-label="Personajes">${HEROES.map(
              (h, i) => {
                const g = /Female/.test(h[1]) ? 'f' : 'm'
                return `<button data-p="${i}" aria-pressed="${k.real === h[1] && (k.ropa ?? k.real) === h[1]}">${lamina(g, GENTE[g].indexOf(h[1]), 'cabezas')}${esc(h[0])}</button>`
              },
            ).join('')}</div></div>`
          : tab === 'cabeza'
            ? grid('Cara', 'real', 'cabezas') +
              sw('Tono de piel', 'skin', t.skin, TONOS.skin) +
              opciones(
                'Peinado',
                'peinado',
                k.peinado ?? '',
                PEINADOS.filter(p => admite(k.real!, p[1])),
              ) +
              (k.peinado === 'calvo' || k.peinado === 'rapado'
                ? ''
                : opciones(
                    'Tipo de pelo',
                    'rizo',
                    String(k.rizo ?? 0),
                    TIPOS.map((n, i) => [n, String(i)]),
                  )) +
              sw('Color de pelo', 'hair', t.hair, TONOS.hair) +
              (sexo(k) === 'm'
                ? opciones('Barba', 'barba', String(k.barba ?? ''), [
                    ['La de la cara', ''],
                    ...BARBAS.map((n, i): [string, string] => [n, String(i)]),
                  ]) + ((k.barba ?? 0) > 0 ? sw('Color de la barba', 'barbaColor', k.barbaColor, TONOS.hair.slice(0, 9)) : '')
                : '')
            : tab === 'cuerpo'
              ? range('Altura', 'tall', 'Más baja', 'Más alta') +
                range('Complexión', 'wide', 'Delgada', 'Corpulenta') +
                sw('Tono de piel', 'skin', t.skin, TONOS.skin)
              : tab === 'ropa'
                ? grid('Estilo', 'ropa', 'ropa') +
                  sw('Parte de arriba', 'top', t.top, TONOS.ropa) +
                  telas('Tejido de arriba', 'top', k.tejido?.top) +
                  (zona(k.ropa ?? k.real!, 'bottom')
                    ? sw('Parte de abajo', 'bottom', t.bottom, TONOS.ropa) + telas('Tejido de abajo', 'bottom', k.tejido?.bottom)
                    : '') +
                  sw('Calzado', 'shoes', t.shoes, TONOS.ropa)
                : chips('Gafas', 'gafas') +
                  chips('En la cabeza', 'gorro') +
                  sw('Color del gorro o la bufanda', 'gorroColor', k.gorroColor ?? '#23407f', TONOS.ropa, false) +
                  telas('Dibujo del gorro o la bufanda', 'gorro', k.gorroTejido) +
                  chips('Bolso', 'bolso') +
                  sw('Color del bolso', 'bolsoColor', k.bolsoColor ?? '#1f2226', TONOS.ropa, false) +
                  telas('Dibujo del bolso', 'bolso', k.bolsoTejido) +
                  chips('Detalles', 'extra')
      view()
    }
    const nombre = (n: string) => {
      if (!propio) name.value = k.name = n
      else k.name = name.value
    }
    s.onclick = e => {
      const b = (e.target as HTMLElement).closest('button')
      if (!b) return
      const d = b.dataset
      if (d.turn !== undefined) {
        turn = (Number(d.turn) * Math.PI) / 2
        view()
        return
      }
      if (d.reset) {
        k = structuredClone(inicial)
        turn = 0
        nombre(k.name)
        draw()
        return
      }
      if (b.classList.contains('big')) {
        const suyo = name.value.trim()
        k.name = suyo || 'Forastero'
        // solo viaja lo que se ha escrito aquí, con el aviso delante; sin tocar el nombre, queda lo que ya se decidió
        k.apodo = escrito && suyo !== start?.name ? !!suyo : start ? start.apodo : false
        void aguarda(b, todos ?? Promise.resolve()).then(() => {
          s.remove()
          res(k)
        })
        return
      }
      let sel = ''
      if (d.tab) {
        tab = d.tab
        sel = `[data-tab="${d.tab}"]`
      } else if (d.p) {
        k = heroLook(+d.p)
        nombre(k.name)
        sel = `[data-p="${d.p}"]`
      } else if (d.g) {
        if (d.g !== sexo(k)) {
          const g = d.g as 'f' | 'm'
          k = { ...k, real: CERCANAS[g][0], ropa: undefined, peinado: undefined, barba: undefined }
          nombre(NOMBRES[g][0])
        }
        sel = `[data-g="${d.g}"]`
      } else if (d.r) {
        k = azar(sexo(k))
        nombre(k.name)
        sel = '[data-r]'
      } else if (d.id) {
        if (d.key === 'real') {
          k.ropa ??= k.real
          k.real = d.id
          if (k.peinado && !admite(d.id, k.peinado)) k.peinado = undefined
        } else k.ropa = d.id
        sel = `[data-key="${d.key}"][data-id="${d.id}"]`
      } else if (d.mas) {
        todas = true
        sel = '[data-key="real"][aria-pressed="true"]'
      } else if (d.o) {
        const v = d.v!
        if (d.o === 'peinado') k.peinado = v || undefined
        else if (d.o === 'rizo') k.rizo = +v
        else k.barba = v ? +v : undefined
        sel = `[data-o="${d.o}"][data-v="${v}"]`
      } else if (d.tj) {
        const v = +d.v!
        if (d.tj === 'gorro') k.gorroTejido = v
        else if (d.tj === 'bolso') k.bolsoTejido = v
        else k.tejido = { ...k.tejido, [d.tj]: v }
        sel = `[data-tj="${d.tj}"][data-v="${d.v}"]`
      } else if (d.c) {
        if (d.c === 'gorroColor' || d.c === 'bolsoColor') k[d.c] = d.s!
        else if (d.c === 'barbaColor') k.barbaColor = d.s || undefined
        else k.tinte = { ...k.tinte, [d.c]: d.s || undefined }
        sel = `[data-c="${d.c}"][data-s="${d.s}"]`
      } else if (d.key) {
        ;(k as unknown as Record<string, unknown>)[d.key] = +d.v!
        sel = `[data-key="${d.key}"][data-v="${d.v}"]`
      } else return
      const y = d.tab ? 0 : body.scrollTop
      draw()
      body.scrollTop = y
      if (sel) ($(sel, s) as HTMLElement | null)?.focus({ preventScroll: true })
    }
    let wait = 0
    body.oninput = e => {
      const t = e.target as HTMLInputElement
      if (t.type === 'range') {
        ;(k as unknown as Record<string, unknown>)[t.dataset.key!] = +t.value
        clearTimeout(wait)
        wait = window.setTimeout(view, 60)
      }
    }
    let x0: number | null = null
    giro.onpointerdown = e => {
      if ((e.target as HTMLElement).closest('button')) return
      x0 = e.clientX
      giro.setPointerCapture(e.pointerId)
    }
    giro.onpointermove = e => {
      if (x0 === null) return
      turn += (e.clientX - x0) * 0.012
      x0 = e.clientX
      view()
    }
    giro.onpointerup = giro.onpointercancel = () => {
      x0 = null
    }
    draw()
  })
}
