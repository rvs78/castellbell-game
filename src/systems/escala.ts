/** Escala de dinero: ropa de marca, moto, casa, alcaldía y helicóptero. Los precios están en datos/escala.json. */
import { abierto, rotulo } from './horario'
import type { Game } from '../game'
import type { Look } from '../player/avatar'
import type { Modulo } from './registro'
import peldanos from '../places/datos/escala.json'
import prendas from '../places/datos/ropa.json'
import { TIENDA, TIENDAS, local } from '../places/tienda'
import { eur } from '../ui/ui'

export interface Prenda {
  id: string
  marca: string
  nombre: string
  precio: number
  zona: 'top' | 'bottom' | 'shoes' | 'conjunto' | 'gorro' | 'gafas' | 'bolso' | 'extra'
  color: string
  /** Color de la parte de abajo de un conjunto. */ abajo?: string
  /** Complemento de PIEZAS. */ pieza?: number
  /** Suela blanca; las botas y los zapatos no la llevan. */ suela?: boolean
  tejido?: number
  texto?: string
  tinta?: string
  /** Figura que presta el corte de la prenda; si falta una, no hay talla para ella. */ cuerpo?: { m?: string; f?: string }
}
export interface Peldano {
  id: string
  nombre: string
  precio: number
  pide?: string
  sitio: string
  texto: string
}
export const ROPA = prendas as Prenda[],
  ESCALA = peldanos as Peldano[]
interface Bolsa {
  money: number
  hitos?: string[]
  avisos?: string[]
}
export const tiene = (d: Bolsa, id: string) => !!d.hitos?.includes(id)
/** Se puede comprar: hay dinero, no se tiene ya y se cumple el requisito. */
export const alcanza = (d: Bolsa, p: Peldano) => !tiene(d, p.id) && d.money >= p.precio && (!p.pide || tiene(d, p.pide))
/** Primer peldaño que falta. */
export const siguiente = (d: Bolsa) => ESCALA.find(p => !tiene(d, p.id))
/** Peldaño recién alcanzable del que aún no se ha avisado; lo da por avisado. */
export function avisa(d: Bolsa) {
  const L = (d.avisos ??= []),
    p = [...ESCALA].reverse().find(q => alcanza(d, q) && !L.includes(q.id))
  if (p) L.push(p.id)
  return p
}
export function logra(g: Game, id: string) {
  const L = (g.state.d.hitos ??= [])
  if (L.includes(id)) return
  L.push(id)
  g.audio.play('win')
  g.fire.burst(g.x, g.y + 3, g.z, 46, 6)
  g.state.emit({ type: 'hito', id })
  g.save()
}
/** Secciones de la tienda y zonas que reúne cada una. */
export const SECCIONES = {
  top: ['Arriba', ['top']],
  bottom: ['Abajo', ['bottom']],
  conjunto: ['Conjuntos', ['conjunto']],
  shoes: ['Calzado', ['shoes']],
  piezas: ['Complementos', ['gorro', 'gafas', 'bolso', 'extra']],
} as const satisfies Record<string, readonly [string, readonly string[]]>
export type Seccion = keyof typeof SECCIONES
const cuerpoDe = (l: Look) => (/Female/.test(l.real ?? '') ? 'f' : 'm')
/** Hay talla de esta prenda para su figura. */
export const leCabe = (l: Look, p: Prenda) => !p.cuerpo || !!p.cuerpo[cuerpoDe(l)]
/** Figuras con falda, vestido o pantalón corto: un pantalón largo necesita otra. */
const CORTOS = ['Female_Adult_02', 'Female_Adult_11', 'Female_Adult_12', 'Female_Adult_15', 'Male_Adult_01']
/** Pone una prenda sobre el aspecto actual. */
export function viste(l: Look, p: Prenda): Look {
  const k = structuredClone(l),
    z = p.zona
  if (z === 'gorro' || z === 'gafas' || z === 'bolso' || z === 'extra') {
    k[z] = p.pieza
    // la bufanda comparte color y dibujo con el gorro
    if (z === 'gorro' || (z === 'extra' && p.pieza === 1)) {
      k.gorroColor = p.color
      k.gorroTejido = p.tejido ?? 0
    }
    if (z === 'bolso') {
      k.bolsoColor = p.color
      k.bolsoTejido = p.tejido ?? 0
    }
    return k
  }
  if (p.cuerpo) k.ropa = p.cuerpo[cuerpoDe(k)] ?? k.ropa
  if (z === 'shoes') {
    k.tinte = { ...k.tinte, shoes: p.color }
    k.suela = p.suela ?? true
  } else if (z === 'conjunto') {
    k.tinte = { ...k.tinte, top: p.color, bottom: p.abajo }
    k.tejido = { top: p.tejido ?? 0, bottom: 0 }
    k.marca = undefined
  } else {
    k.tinte = { ...k.tinte, [z]: p.color }
    k.tejido = { ...k.tejido, [z]: p.tejido ?? 0 }
    if (z === 'top') k.marca = p.texto ? { t: p.texto, c: p.tinta ?? '#fff' } : undefined
    else if (!p.cuerpo && CORTOS.includes(k.ropa ?? k.real ?? '')) k.ropa = cuerpoDe(k) === 'f' ? 'Female_Adult_17' : 'Male_Adult_09'
  }
  return k
}
/** La lleva puesta. */
export function lleva(l: Look, p: Prenda) {
  const z = p.zona
  if (z === 'gorro' || z === 'gafas' || z === 'bolso' || z === 'extra')
    return (
      l[z] === p.pieza && (z === 'gafas' || (z === 'extra' && p.pieza !== 1) || (z === 'bolso' ? l.bolsoColor : l.gorroColor) === p.color)
    )
  if (p.cuerpo && (l.ropa ?? l.real) !== p.cuerpo[cuerpoDe(l)]) return false
  const t = l.tinte ?? {}
  return z === 'conjunto'
    ? t.top === p.color && t.bottom === p.abajo && (l.tejido?.top ?? 0) === (p.tejido ?? 0)
    : t[z] === p.color && (z !== 'top' || (l.marca?.t ?? '') === (p.texto ?? ''))
}
/** Un complemento que ya se lleva se quita; lo demás se pone. */
export function pone(l: Look, p: Prenda): Look {
  if (!p.pieza || !lleva(l, p)) return viste(l, p)
  return { ...structuredClone(l), [p.zona]: 0 }
}
/** Paga la prenda si hace falta y se la pone. */
export function compra(g: Game, p: Prenda) {
  const d = g.state.d,
    mias = (d.ropero ??= []),
    nueva = !mias.includes(p.id)
  if (nueva) {
    if (!g.state.pay(p.precio)) return false
    mias.push(p.id)
    g.audio.play('coin')
    if (p.marca) logra(g, 'ropa')
  }
  d.look = pone(d.look, p)
  g.me.setLook(d.look)
  g.save()
  if (nueva) g.ui.toast(`Estrenas ${p.nombre.toLowerCase()}${p.marca ? ` de ${p.marca}` : ''}`, 'good')
  return true
}
const DIBUJO: Record<Prenda['zona'], (p: Prenda) => string> = {
  top: p =>
    `<path d="M10 5 4 9l3 7 3-1v12h12V15l3 1 3-7-6-4c-2 3-10 3-12 0z" fill="${p.color}"/>${p.texto ? `<path d="M11.5 15h9" stroke="${p.tinta}" stroke-width="2.5"/>` : ''}`,
  bottom: p => `<path d="M9 4h14l2 24h-6l-3-15-3 15H7z" fill="${p.color}"/>`,
  shoes: p =>
    `<path d="M3 12c4 3 7 1 9-2l10 8c3 1 7 1 7 5H3z" fill="${p.color}"/><path d="M3 23h26v3H3z" fill="${p.suela === false ? p.color : '#fff'}"/>`,
  conjunto: p =>
    p.cuerpo?.m
      ? `<path d="M10 3 5 6l1 13h3v10h6V19h2v10h6V19h3l1-13-5-3-6 5z" fill="${p.color}"/><path d="m16 8-2 3 2 6 2-6z" fill="#fff"/>`
      : `<path d="M11 3h3l2 3 2-3h3l1 8-2 4h-8l-2-4z" fill="${p.color}"/><path d="M12 15h8l5 14H7z" fill="${p.abajo ?? p.color}"/>`,
  gorro: p =>
    p.pieza === 1
      ? `<path d="M5 19a11 11 0 0 1 21-3l4 4H5z" fill="${p.color}"/>`
      : p.pieza === 4
        ? `<path d="M6 21a10 12 0 0 1 20 0z" fill="${p.color}"/><path d="M5 20h22v6H5z" fill="${p.color}"/><circle cx="16" cy="7" r="3" fill="${p.color}"/>`
        : `<path d="M10 20 11 9c2-3 8-3 10 0l1 11z" fill="${p.color}"/><ellipse cx="16" cy="21" rx="14" ry="4" fill="${p.color}"/>`,
  gafas: p =>
    `<circle cx="9" cy="17" r="6" fill="${p.color}"/><circle cx="23" cy="17" r="6" fill="${p.color}"/><path d="M15 16h2" fill="none"/>`,
  bolso: p => `<path d="M10 13a6 7 0 0 1 12 0" fill="none"/><path d="M5 13h22l-2 15H7z" fill="${p.color}"/>`,
  extra: p =>
    p.pieza === 1
      ? `<path d="M8 6c4 4 12 4 16 0l1 6c-3 2-5 3-7 3l1 14h-6l1-14c-3 0-5-1-7-3z" fill="${p.color}"/>`
      : p.pieza === 2
        ? `<path d="M12 3h8l1 26H11z" fill="#3a2f2a"/><circle cx="16" cy="16" r="7" fill="${p.color}"/><path d="M16 12v4l3 2" fill="none"/>`
        : `<path d="M6 6c1 18 19 18 20 0" fill="none"/><circle cx="16" cy="22" r="4" fill="${p.color}"/>`,
}
export const muestra = (p: Prenda) =>
  `<svg viewBox="0 0 32 32" aria-hidden="true" stroke="#16203a" stroke-width="1.5" stroke-linejoin="round">${DIBUJO[p.zona](p)}</svg>`
/** En casa: cambio entre lo que ya se tiene. */
export async function armario(g: Game) {
  for (;;) {
    const d = g.state.d,
      mias = (d.ropero ??= []),
      L = ROPA.filter(p => mias.includes(p.id) && leCabe(d.look, p))
    const i = await g.ui.card(
      'Tu armario',
      L.length ? 'Elige qué ponerte.' : "Todavía no has comprado ropa. La venden en l'Avinguda.",
      L.map(p => ({
        t: p.nombre,
        sub: p.marca || undefined,
        icono: muestra(p),
        price: lleva(d.look, p) ? (p.pieza ? 'Quitártelo' : 'Puesto') : 'Ponértelo',
        off: lleva(d.look, p) && !p.pieza,
      })),
      { close: 'Cerrar' },
    )
    if (i < 0) return
    compra(g, L[i])
  }
}
export async function progreso(g: Game) {
  const d = g.state.d,
    s = siguiente(d)
  await g.ui.card('Tu escala', s ? `Siguiente meta: ${s.nombre}, ${eur(s.precio)}.\n${s.texto}.` : 'Lo tienes todo.', [], {
    html: `<ol class="escala">${ESCALA.map(p => `<li class="${tiene(d, p.id) ? 'si' : ''}"><b>${p.nombre}</b><span>${tiene(d, p.id) ? 'Conseguido' : eur(p.precio)}</span><progress max="${p.precio}" value="${tiene(d, p.id) ? p.precio : Math.min(d.money, p.precio)}" aria-label="${p.nombre}"></progress></li>`).join('')}</ol>`,
  })
}
async function candidatura(g: Game) {
  const d = g.state.d,
    p = ESCALA.find(q => q.id === 'alcaldia')!
  if (tiene(d, 'alcaldia')) {
    await g.ui.card('Tu despacho', 'Aquí tienes la vara. Ninguna patrulla te para y el Ajuntament no te reclama multas.', [], {
      close: 'A trabajar',
    })
    return
  }
  const falta = !tiene(d, 'casa')
    ? 'Para presentarte necesitas estar empadronado: compra antes una casa.'
    : d.money < p.precio
      ? `La campaña cuesta ${eur(p.precio)}. Te faltan ${eur(p.precio - d.money)}.`
      : ''
  const i = await g.ui.card(
    'Candidatura a la alcaldía',
    falta || 'Con carteles, local y butifarrada popular, el pueblo votará en una hora. Cargo y personajes son ficticios.',
    [{ t: 'Presentar la candidatura', price: eur(p.precio), main: true, off: !!falta }],
    { close: 'Ahora no' },
  )
  if (i < 0) return
  g.state.pay(p.precio)
  g.act.pass(1)
  d.fines = d.wanted = d.heat = 0
  logra(g, 'alcaldia')
  await g.ui.card(
    '¡Has ganado las elecciones!',
    'Desde hoy ocupas la alcaldía de Castellbell i el Vilar.\nSe te perdonan las multas y la policía ya no te pondrá estrellas.',
    [],
    { close: 'Celebrarlo' },
  )
}
/** Los percheros abren su sección; en el mostrador atienden y preguntan qué se busca. */
async function mostrador(g: Game, s: string) {
  if (!s) {
    const f = g.room?.atiende(g.x, g.z)?.fijo,
      K = Object.keys(SECCIONES) as Seccion[],
      i = await g.ui.card(
        f?.nombre ?? 'Conxita',
        f?.sirve ?? '¿Qué buscabas?',
        K.map(k => ({ t: SECCIONES[k][0] })),
        { close: 'Solo miraba', voz: f ? [f.id, f.sirve] : undefined },
      )
    if (i < 0) return
    s = K[i]
  }
  const { probador } = await import('./probador')
  return probador(g, s as Seccion)
}
let espera = 4
const LOCAL = { id: 'ropa', kind: 'shop' }
export const escala: Modulo = {
  calle(g, pon) {
    g.expuesto.tienda = TIENDA
    const i = TIENDAS.findIndex(t => t.x && Math.hypot(g.x - t.x, g.z - t.z) < 2.4)
    if (i >= 0)
      abierto(LOCAL, g.state.d.day, g.state.d.hour)
        ? pon('Entrar en la tienda de ropa', 6, () => g.act.enter(local(i), 'ropa'))
        : pon('Tienda de ropa: cerrada', 6, () => g.ui.card('Tienda de ropa: cerrada', rotulo(LOCAL), [], { close: 'Volver más tarde' }))
  },
  sala(g, id) {
    if (id === 'alcaldia') return candidatura(g)
    if (id.startsWith('ropa:')) return mostrador(g, id.slice(5))
  },
  update(g, dt) {
    if ((espera -= dt) > 0) return
    espera = 2
    const d = g.state.d
    if (d.dos?.id === 'tzr') logra(g, 'tzr')
    if (tiene(d, 'alcaldia')) d.fines = d.wanted = d.heat = 0
    if (g.mode === 'busy') return
    const p = avisa(d)
    if (p) {
      espera = 20
      g.audio.play('timbre')
      g.ui.toast(`Ya te alcanza para: ${p.nombre} (${eur(p.precio)}). ${p.texto}`, 'good', 6500)
    }
    for (const [id, h] of [
      ['casa', 'casa'],
      ['helipuerto', 'helicoptero'],
    ]) {
      const q = g.map.places.find(l => l.id === id)!
      q.oculto = !tiene(d, h) && !d.avisos?.includes(h)
    }
  },
}
