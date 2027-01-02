/** Pasar la partida a otro dispositivo con un código para copiar y pegar. Sin servidor ni cuentas: todo viaja dentro del código. */
import { newSave, State, type Save } from './state'
import { almacen, cuando, resumen } from './partida'
import { $, type UI } from '../ui/ui'

/** El código va entre dos marcas para encontrarlo aunque se pegue el mensaje entero. */
const MARCA = /CV1:([A-Za-z0-9+/]+):/,
  /** Un código ajeno no puede llenar la memoria al abrirlo. */ TOPE = 300_000,
  COLOR = /^#[\da-f]{6}$/i,
  GENTE = /^(Fem|M)ale_Adult_\d\d$/,
  /** Lo que viaja además de los campos de `newSave`, con un ejemplo de su tipo. */
  OTROS: Partial<Record<keyof Save, unknown>> = {
    guardada: 0,
    ruta: {},
    faltas: {},
    armas: {},
    mano: '',
    botin: {},
    pesca: {},
    copas: {},
    suave: true,
    nitido: true,
    record: {},
    racha: [],
    muralista: true,
    encargos: {},
    fin: true,
    truco: true,
    armadura: true,
    hitos: [],
    avisos: [],
    ropero: [],
    heli: [],
    radio: 0,
    dentro: true,
    tesoro: true,
    dos: {},
    car: {},
    mission: {},
  }
const tipo = (v: unknown) => (Array.isArray(v) ? 'lista' : v === null ? 'nada' : typeof v)

/** Los dibujos de las pintadas ocupan cien veces más que el resto, y la calidad gráfica depende de cada móvil: no viajan. */
export async function exporta(d: Save): Promise<string> {
  const { pintadas: _, quality: _q, ...q } = d,
    z = new Blob([JSON.stringify(q)]).stream().pipeThrough(new CompressionStream('gzip')),
    b = new Uint8Array(await new Response(z).arrayBuffer())
  let s = ''
  for (const c of b) s += String.fromCharCode(c)
  return `CV1:${btoa(s).replace(/=+$/, '')}:`
}

/** Copia solo datos sencillos, sin signos que la página pueda leer como código. */
function limpia(v: unknown, nivel = 0): unknown {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  if (typeof v === 'string') return v.replace(/[<>"&`\\]/g, '').slice(0, 80)
  if (typeof v === 'boolean' || v === null) return v
  if (typeof v !== 'object' || nivel > 4) return null
  if (Array.isArray(v)) return v.slice(0, 500).map(q => limpia(q, nivel + 1))
  return Object.fromEntries(
    Object.entries(v)
      .slice(0, 500)
      .filter(([k]) => /^[\w-]{1,60}$/.test(k) && k !== '__proto__')
      .map(([k, q]) => [k, limpia(q, nivel + 1)]),
  )
}

async function abre(b: Uint8Array<ArrayBuffer>) {
  const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(),
    t = new TextDecoder()
  let s = ''
  for (;;) {
    const { done, value } = await r.read()
    if (done) return s + t.decode()
    s += t.decode(value, { stream: true })
    if (s.length > TOPE) {
      void r.cancel()
      throw new Error('demasiado grande')
    }
  }
}

/** Lee un código. Devuelve null si está incompleto, alterado o no es una partida. */
export async function importa(texto: string): Promise<Save | null> {
  const m = texto.length < TOPE && MARCA.exec(texto.replace(/[^A-Za-z0-9+/:]/g, ''))
  if (!m) return null
  try {
    // gzip lleva su propia suma de control: una letra cambiada o de menos da error
    const x = limpia(JSON.parse(await abre(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))))) as Record<string, unknown>
    if (x?.v !== 1 || tipo(x.look) !== 'object') return null
    const l = x.look as Record<string, unknown>
    for (const k in l) if (/color$|^skin$|^shoes$/i.test(k) && !COLOR.test(String(l[k]))) delete l[k]
    for (const k of ['real', 'ropa']) if (!GENTE.test(String(l[k]))) delete l[k]
    if (l.peinado && l.peinado !== 'calvo' && l.peinado !== 'rapado' && !GENTE.test(String(l.peinado))) delete l.peinado
    l.name = String(l.name ?? '').slice(0, 24)
    if (typeof l.apodo !== 'boolean') delete l.apodo
    const base = newSave(l as unknown as Save['look']),
      d: Record<string, unknown> = { ...base },
      molde: Record<string, unknown> = { ...base, ...OTROS }
    for (const k in molde) if (k !== 'quality' && k in x && tipo(x[k]) === tipo(molde[k])) d[k] = x[k]
    const p = d as unknown as Save,
      entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
    if (p.pos.length !== 3 || p.pos.some(n => typeof n !== 'number')) return null
    p.money = entre(p.money, 0, 1e7)
    p.fines = entre(p.fines, 0, 1e7)
    p.day = entre(Math.round(p.day), 1, 1e5)
    p.hour = entre(p.hour, 0, 23.99)
    p.wanted = entre(Math.round(p.wanted), 0, 5)
    p.heat = entre(p.heat, 0, 5)
    p.hambre = entre(p.hambre, 0, 100)
    p.energia = entre(p.energia, 1, 100)
    return p
  } catch {
    return null
  }
}

export async function copia(t: string) {
  try {
    await navigator.clipboard.writeText(t)
    return true
  } catch {
    // navegadores antiguos o ventanas dentro de otra aplicación
    const e = Object.assign(document.createElement('textarea'), { value: t, readOnly: true })
    document.body.append(e)
    e.select()
    const ok = document.execCommand('copy')
    e.remove()
    return ok
  }
}
const campo = (rotulo: string, resto: string) =>
  `<label class="apodo codigo">${rotulo}<input id="codigo" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${resto}></label>`

/** Enseña el código de esta partida. */
export async function crea(ui: UI, d: Save): Promise<void> {
  const t = await exporta(d),
    comparte = typeof navigator.share === 'function'
  let aviso = ''
  for (;;) {
    const p = ui.card(
        'Pasar a otro dispositivo',
        `${aviso}Este código contiene tu partida: ${resumen(d)}.\nEnvíatelo, abre el juego en el otro dispositivo y elige «Traer una partida».\nEs una copia de este momento: lo que juegues después en un dispositivo no pasa al otro.${Object.keys(d.pintadas ?? {}).length ? ' Los dibujos de tus pintadas se quedan aquí.' : ''}`,
        [{ t: 'Copiar el código', main: true }, ...(comparte ? [{ t: 'Enviar con otra aplicación' }] : [])],
        { html: campo('Tu código', `readonly value="${t}"`) },
      ),
      c = $('#codigo') as HTMLInputElement
    c.onfocus = () => c.select()
    const i = await p
    if (i < 0) return
    if (i === 0)
      aviso = (await copia(t))
        ? 'Código copiado. Ya puedes pegarlo.\n'
        : 'No se ha podido copiar. Mantén pulsado el código y elige «Copiar».\n'
    else {
      aviso = ''
      await navigator.share({ text: t }).catch(() => {})
    }
  }
}

/** Pide un código y devuelve la partida que contiene, ya guardada aquí; null si se deja como estaba. */
export async function trae(ui: UI, actual: Save | null): Promise<Save | null> {
  let v = '',
    fallo = ''
  for (;;) {
    const p = ui.card(
        'Traer una partida',
        `${fallo}En el otro dispositivo, abre el menú, entra en «Guardar y salir» y elige «Pasar a otro dispositivo». Copia el código y pégalo aquí.`,
        [{ t: 'Comprobar el código', main: true }],
        { close: 'Volver', html: campo('Código', 'enterkeyhint="done"') },
      ),
      c = $('#codigo') as HTMLInputElement
    c.value = v
    c.oninput = () => (v = c.value)
    c.onkeydown = e => {
      e.stopPropagation()
      if (e.key === 'Enter') ($('#sheet .opt.main') as HTMLButtonElement).click()
      if (e.key === 'Escape') ($('#sheet .opt:last-child') as HTMLButtonElement).click()
    }
    if ((await p) !== 0) return null
    const d = await importa(v)
    if (!d) {
      fallo = v.trim()
        ? 'El código no es válido o está incompleto. Cópialo entero, desde «CV1» hasta los dos puntos del final.\n'
        : 'Pega primero el código.\n'
      continue
    }
    return recibe(ui, d, actual)
  }
}

/** Enseña la partida que llega y, si se acepta, la guarda en este dispositivo. */
export async function recibe(ui: UI, d: Save, actual: Save | null): Promise<Save | null> {
  const i = await ui.card(
    'Partida encontrada',
    `${resumen(d)}${d.guardada ? `. Guardada ${cuando(d.guardada)}` : ''}.${actual ? `\nSustituirá a la que hay en este dispositivo: ${resumen(actual)}. La actual se borrará.` : ''}`,
    [{ t: actual ? 'Sustituir y jugar' : 'Jugar', main: true }],
    { close: actual ? 'Conservar la actual' : 'Volver' },
  )
  if (i !== 0) return null
  new State(d, almacen()).save()
  return d
}
