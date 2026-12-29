/** Escala de dinero: ropa de marca, moto, casa, alcaldía y helicóptero. Los precios están en datos/escala.json. */
import { abierto, rotulo } from './horario'
import type { Game } from '../game'
import type { Look } from '../player/avatar'
import type { Modulo } from './registro'
import peldanos from '../places/datos/escala.json'
import prendas from '../places/datos/ropa.json'
import { TIENDA, TIENDAS } from '../places/tienda'
import { eur } from '../ui/ui'

export interface Prenda {
  id: string
  marca: string
  nombre: string
  precio: number
  zona: 'top' | 'bottom' | 'shoes'
  color: string
  tejido?: number
  texto?: string
  tinta?: string
  /** Cuerpo vestido con una prenda cerrada, para que el nombre se lea entero. */ cuerpo?: { m: string; f: string }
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
/** Pone una prenda sobre el aspecto actual. */
export function viste(l: Look, p: Prenda): Look {
  const k = structuredClone(l)
  k.tinte = { ...k.tinte, [p.zona]: p.color }
  if (p.zona !== 'shoes') k.tejido = { ...k.tejido, [p.zona]: p.tejido ?? 0 }
  else k.suela = true
  if (p.cuerpo) k.ropa = p.cuerpo[/Female/.test(k.real ?? '') ? 'f' : 'm']
  if (p.zona === 'top') k.marca = p.texto ? { t: p.texto, c: p.tinta ?? '#fff' } : undefined
  return k
}

const muestra = (p: Prenda) =>
  `<svg viewBox="0 0 32 32" aria-hidden="true">${p.zona === 'top' ? `<path d="M10 5 4 9l3 7 3-1v12h12V15l3 1 3-7-6-4c-2 3-10 3-12 0z" fill="${p.color}" stroke="#16203a" stroke-width="1.5"/>${p.texto ? `<path d="M11.500 15h9" stroke="${p.tinta}" stroke-width="2.500"/>` : ''}` : p.zona === 'bottom' ? `<path d="M9 4h14l2 24h-6l-3-15-3 15H7z" fill="${p.color}" stroke="#16203a" stroke-width="1.5"/>` : `<path d="M3 12c4 3 7 1 9-2l10 8c3 1 7 1 7 5H3z" fill="${p.color}" stroke="#16203a" stroke-width="1.5"/><path d="M3 23h26v3H3z" fill="#fff" stroke="#16203a" stroke-width="1.5"/>`}</svg>`
/** Compra de ropa o, en casa, cambio entre lo que ya se tiene. */
export async function armario(g: Game, tienda: boolean) {
  for (;;) {
    const d = g.state.d,
      mias = (d.ropero ??= []),
      L = tienda ? ROPA : ROPA.filter(p => mias.includes(p.id))
    const i = await g.ui.card(
      tienda ? 'Ropa de marca' : 'Tu armario',
      tienda
        ? 'Pruébatelo con calma. Lo que compres queda en tu armario.'
        : L.length
          ? 'Elige qué ponerte.'
          : "Todavía no tienes ropa de marca. La venden en l'Avinguda.",
      L.map(p => ({
        t: `${p.marca}`,
        sub: p.nombre,
        icono: muestra(p),
        price: mias.includes(p.id) ? 'Ponértelo' : eur(p.precio),
        off: !mias.includes(p.id) && d.money < p.precio,
      })),
      { close: tienda ? 'Salir' : 'Cerrar' },
    )
    if (i < 0) return
    const p = L[i]
    if (!mias.includes(p.id)) {
      if (!g.state.pay(p.precio)) continue
      mias.push(p.id)
      g.audio.play('coin')
      logra(g, 'ropa')
    }
    d.look = viste(d.look, p)
    g.me.setLook(d.look)
    g.save()
    g.ui.toast(`Estrenas ${p.nombre.toLowerCase()} de ${p.marca}`, 'good')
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
let espera = 4
const LOCAL = { id: 'ropa', kind: 'shop' }
export const escala: Modulo = {
  calle(g, pon) {
    g.expuesto.tienda = TIENDA
    if (TIENDAS.some(t => t.x && Math.hypot(g.x - t.x, g.z - t.z) < 2.4))
      abierto(LOCAL, g.state.d.day, g.state.d.hour)
        ? pon('Mirar ropa de marca', 6, () => armario(g, true))
        : pon('Tienda de ropa: cerrada', 6, () => g.ui.card('Tienda de ropa: cerrada', rotulo(LOCAL), [], { close: 'Volver más tarde' }))
  },
  sala(g, id) {
    if (id === 'alcaldia') return candidatura(g)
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
