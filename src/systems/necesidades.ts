/** Avisos de hambre y cansancio, mochila, estanco y centro médico. */
import { rolDe } from '../audio/voces'
import { quien } from '../player/people'
import type { Game } from '../game'
import type { Modulo } from './registro'
import { eur } from '../ui/ui'
import { dibujo } from '../ui/dibujos'
import { ITEM_NAME, SHOP, DICE } from '../places/content'
import { COMIDA, nivel } from './vital'
import { ARMAS } from './armas'
import { cambia } from './arsenal'
import { EXPLOSIVOS, LANZABLES, TIROS } from './balistica'
import { cajaCerca, cercano } from './botin'
import { ruta, secretos, usar } from './ruta'

const espera = (ms: number) => new Promise(r => setTimeout(r, ms))
const AVISO = {
  hambre: ['', 'Tienes hambre. Come algo o irás más despacio', 'Estás muerto de hambre. Apenas puedes con las piernas'],
  energia: [
    '',
    'Te queda poca energía. Come o pasa por el centro médico',
    'Estás a punto de morir. Come o ve al centro médico, junto a la parroquia',
  ],
}
const antes = { hambre: 0, energia: 0 }

/** Come, bebe o fuma algo de la mochila. */
export function toma(g: Game, id: string) {
  const s = g.state
  if (!s.d.bag[id] || !s.consume(id)) return false
  s.add(id, -1)
  g.audio.play(id === 'cigarret' ? 'click' : 'glass')
  if (g.mode === 'walk') g.me.pose = 'drink'
  g.ui.toast(
    id === 'cigarret' ? 'Fumar te quita energía' : `${ITEM_NAME[id]}: hambre al ${Math.round(s.d.hambre)} %`,
    id === 'cigarret' ? 'bad' : 'good',
  )
  g.save()
  return true
}
export async function mochila(g: Game): Promise<void> {
  const s = g.state,
    r = ruta(s),
    items = Object.entries(s.d.bag),
    sirve = (id: string) => !!COMIDA[id] || LANZABLES.includes(id) || secretos.some(a => a.objeto === id)
  const armas = Object.entries(s.d.armas ?? {}),
    P = s.d.pesca,
    cesta = P?.cesta.length ?? 0,
    piedras = !g.room && g.mode === 'walk' && !g.swim && (s.d.bag.pedra ?? 0) < 9
  const i = await g.ui.card(
    'Mochila',
    items.length || armas.length || P ? 'Toca algo para usarlo.' : 'Vacía. La comida que compres aparecerá aquí.',
    [
      ...items.map(([id, n]) => {
        const c = COMIDA[id],
          e = secretos.some(a => a.objeto === id)
        return {
          t: `${ITEM_NAME[id] ?? id}${n > 1 ? ` (${n})` : ''}`,
          icono: dibujo(id),
          off: !sirve(id),
          sub:
            s.d.mano === id
              ? 'En la mano. Toca para guardarla'
              : EXPLOSIVOS.includes(id)
                ? `Toca para llevarlo en la mano. Mecha de ${TIROS[id].mecha!.toLocaleString('es-ES')} s: lánzalo y aléjate`
                : id === 'pedra' || id === 'llauna'
                  ? 'Toca para llevarla en la mano y lanzarla'
                  : c
                    ? [c[0] > 0 ? `Sacia ${c[0]}` : '', `energía ${c[1] > 0 ? '+' : ''}${c[1]}`].filter(Boolean).join(', ')
                    : e
                      ? `Para la Ruta del Borràs: salud ${r.salud}, vidas ${r.vidas}`
                      : '',
        }
      }),
      ...armas.map(([id, n]) => ({
        t: ARMAS[id].nombre,
        icono: dibujo(id),
        sub: [s.d.mano === id ? 'En la mano. Toca para guardarla' : 'Toca para sacarla', ARMAS[id].cargador ? `munición ${n}` : '']
          .filter(Boolean)
          .join(', '),
      })),
      ...(cesta ? [{ t: `Cesta de pesca (${cesta})`, icono: dibujo('cesta'), sub: 'Entregarla o quedarte el pescado' }] : []),
      ...(P?.buena ? [{ t: 'Caña de carbono', icono: dibujo('cana'), sub: 'Se usa sola al pescar', off: true }] : []),
      ...(piedras ? [{ t: 'Coger tres piedras del suelo', icono: dibujo('pedra'), sub: 'Para lanzarlas' }] : []),
    ],
  )
  if (i < 0) return
  if (piedras && i === items.length + armas.length + (cesta ? 1 : 0) + (P?.buena ? 1 : 0)) {
    await g.agacha()
    s.add('pedra', 3)
    return cambia(g, 'pedra')
  }
  if (i >= items.length) {
    const a = armas[i - items.length]
    if (a) cambia(g, s.d.mano === a[0] ? null : a[0])
    else await (await import('../juegos/pesca')).vende(g)
    return
  }
  const id = items[i][0]
  if (LANZABLES.includes(id)) {
    const k =
      s.d.mano === id
        ? 1
        : COMIDA[id]
          ? await g.ui.card(ITEM_NAME[id], '', [{ t: 'Comer', main: true }, { t: 'Llevar en la mano para lanzar' }], { close: 'Dejarlo' })
          : 1
    if (k === 1) cambia(g, s.d.mano === id ? null : id)
    if (k !== 0) return
  }
  if (COMIDA[id]) toma(g, id)
  else g.ui.toast(usar(s, id) ? `Salud ${r.salud}, vidas ${r.vidas}` : 'No puedes usarlo ahora')
  g.save()
}
/** Lista de armas y explosivos: los que se tienen y, de los que no, dónde está el escondite más cercano. */
export async function arsenalMenu(g: Game): Promise<void> {
  const d = g.state.d,
    ids = [...Object.keys(ARMAS), ...EXPLOSIVOS],
    L = ids.map(id => {
      const tiene = ARMAS[id] ? d.armas?.[id] !== undefined : (d.bag[id] ?? 0) > 0,
        n = ARMAS[id] ? (d.armas?.[id] ?? 0) : (d.bag[id] ?? 0),
        p = cercano(d, id, g.x, g.z),
        m = p && Math.round(Math.hypot(p.x - g.x, p.z - g.z) / 10) * 10,
        calle = p && g.map.nearestRoad(p.x, p.z).n
      return {
        id,
        p,
        tiene,
        t: ARMAS[id]?.nombre ?? ITEM_NAME[id],
        icono: dibujo(id),
        sub: [
          tiene ? (n ? `Tienes ${n}` : 'Lo tienes') : 'Sin encontrar',
          p ? `${tiene ? 'más' : 'el más cercano'} a ${m} m${calle ? `, cerca de ${calle}` : ''}` : 'no quedan hoy',
        ].join(', '),
        off: !p && !tiene,
      }
    }),
    caja = cajaCerca(d, g.x, g.z),
    i = await g.ui.card(
      'Armas y objetos',
      'Ningún comercio las vende: están escondidas por el pueblo. Toca una para sacarla o para marcar en el mapa dónde hay. Las cajas verdes del mapa dan munición cada día.\nLos bidones rojos y las bombonas naranjas estallan con un disparo, un golpe fuerte o el coche.',
      [
        {
          t: 'Caja de munición más cercana',
          icono: dibujo('municion'),
          sub: caja ? `A ${Math.round(caja.d / 10) * 10} m. Toca para marcarla en el mapa` : 'Hoy están todas vacías. Mañana se rellenan',
          off: !caja,
        },
        ...L,
      ],
    )
  if (i < 0) return
  if (!i) {
    if (!caja) return
    g.target = { x: caja.x, z: caja.z, name: 'Munición' }
    return g.ui.toast('Destino: munición. Sigue la ruta del mapa', 'good')
  }
  const q = L[i - 1]
  if (q.tiene && (!q.p || (await g.ui.card(q.t, '', [{ t: 'Llevar en la mano', main: true }, { t: 'Marcar dónde hay más' }])) === 0))
    return cambia(g, q.id)
  if (!q.p) return
  g.target = { x: q.p.x, z: q.p.z, name: q.t }
  g.ui.toast(`Destino: ${q.t}. Sigue la ruta del mapa`, 'good')
}
/** Voz y frase de quien está detrás del mostrador. */
export const atiende = (g: Game, texto: string): { voz: [string, string]; t: string } => {
  const f = g.room?.atiende(g.x, g.z)?.fijo,
    q = g.room?.guests[0],
    t = f?.sirve ?? texto
  return { t, voz: [f?.id ?? (q ? rolDe(quien(q.a), q.name) : 'barra') ?? 'barra', t] }
}
/** Compra en un mostrador atendido: se paga y va a la mochila. */
async function mostrador(g: Game, k: string, titulo: string): Promise<void> {
  const s = g.state,
    L = SHOP[k].items,
    dice = atiende(g, DICE.pongo),
    i = await g.ui.card(
      titulo,
      dice.t,
      L.map(q => ({ t: q.name, price: eur(q.price), off: s.d.money < q.price, icono: dibujo(q.id) })),
      { close: 'Nada, gracias', voz: dice.voz },
    )
  if (i < 0) return
  s.pay(L[i].price)
  s.add(L[i].id)
  g.audio.play('coin')
  s.emit({ type: 'buy', id: L[i].id })
  g.ui.toast(`${L[i].name}, a la mochila`)
}
async function estanco(g: Game, maquina = false): Promise<void> {
  const s = g.state,
    L = [
      { id: 'cigarret', n: 10, t: 'Cajetilla de tabaco', sub: 'Diez cigarrillos. Fumar resta energía', p: 5.5 },
      { id: 'caramels', n: 1, t: 'Caramelos de menta', sub: '', p: 1.2 },
    ]
  if (maquina) L.pop()
  const dice = atiende(g, DICE.tabaco)
  const i = await g.ui.card(
    maquina ? 'Máquina de tabaco' : 'Tabaco',
    maquina ? 'Prohibida la venta a menores de 18 años.' : dice.t,
    L.map(q => ({ t: q.t, sub: q.sub, price: eur(q.p), off: s.d.money < q.p, icono: dibujo(q.id) })),
    {
      close: 'Nada, gracias',
      ...(maquina ? {} : { voz: dice.voz }),
      html: '<p style="font-size:14px">El tabaco perjudica gravemente la salud. Teléfono de ayuda para dejarlo: 061 CatSalut Respon.</p>',
    },
  )
  if (i < 0) return
  s.pay(L[i].p)
  s.add(L[i].id, L[i].n)
  g.audio.play('coin')
  s.emit({ type: 'buy', id: 'estanc' })
  g.ui.toast(`${L[i].t}, a la mochila`)
}
/** Portadas inventadas de la prensa local del juego. */
const REVISTAS = [
  'Pesca de río: «El barbo del Llobregat vuelve al Pont Vell»',
  'Motor: «Diez coches de segunda mano que aún suben al castillo»',
  'Huerto: «Tomates de colgar que aguantan hasta marzo»',
  'Excursiones: «Montserrat a pie, saliendo desde la Bauma»',
  'Cocina: «Tres guisos de butifarra para un domingo de lluvia»',
  'Deportes: «La petanca local busca relevo»',
]
/** Encender una vela en la iglesia: un euro y se queda prendida hasta que se sale. */
function vela(g: Game) {
  const o = g.room?.items.velas,
    q = o?.children.find(c => !c.visible)
  if (!q) return g.ui.toast('Ya no queda sitio en el lampadario')
  if (!g.state.pay(1)) return g.ui.toast('Una vela cuesta 1 €', 'bad')
  q.visible = true
  g.audio.play('coin')
  g.ui.toast('Has encendido una vela', 'good')
  g.save()
}
async function consulta(g: Game) {
  const s = g.state,
    d = s.d,
    e = Math.round(d.energia)
  const t =
    d.drunk > 0.3
      ? 'Has bebido. El alcohol solo se va con el tiempo: hoy, nada de conducir.'
      : d.hambre < 30
        ? 'Lo primero, comer. Con el estómago vacío no hay reconocimiento que valga.'
        : e < 40
          ? 'Estás agotado. Túmbate un rato y te hacemos un reconocimiento.'
          : 'Te veo bien. Si quieres, te echo un vistazo.'
  const i = await g.ui.card(
    'Centro médico',
    `${t}\nEnergía al ${e} %.`,
    [{ t: 'Descansar y hacerse la revisión', sub: 'Dura una hora. Repone toda la energía', main: true, off: e >= 100 }],
    { close: 'Gracias, ya me voy' },
  )
  if (i !== 0) return
  await g.ui.fade(async () => {
    g.act.pass(1)
    d.energia = 100
    await espera(300)
  })
  g.audio.play('win')
  g.ui.toast('Energía al 100 %', 'good')
  g.save()
}
export const necesidades: Modulo = {
  lugar(g, p, k, pon) {
    // de noche la iglesia está cerrada, pero la placa se puede leer
    if (p.id === 'bauma' && g.state.d.hour >= 9 && g.state.d.hour < 20) pon('Entrar en la iglesia', k + 0.5, () => g.act.enter(p, p.kind))
    if (p.kind === 'estanc') pon(p.id === 'estanc' ? 'Entrar en Riera' : 'Entrar en el estanco', k, () => g.act.enter(p, p.kind))
    if (p.kind === 'queviures') pon('Entrar en la tienda', k, () => g.act.enter(p, p.kind))
    if (p.kind === 'peix') pon('Entrar en Peixos 92', k, () => g.act.enter(p, p.kind))
    if (p.kind === 'cap') pon('Entrar en el centro médico', k, () => g.act.enter(p, p.kind))
  },
  sala(g, id) {
    if (id.startsWith('mostrador:')) return mostrador(g, id.slice(10), id.endsWith('peix') ? 'Peixos 92' : SHOP[id.slice(10)].title)
    if (id === 'tabac') return estanco(g, true)
    if (id === 'vela') return vela(g)
    if (id === 'revistes') return void g.ui.toast(REVISTAS[Math.floor(Math.random() * REVISTAS.length)], 'good', 4200)
    return id === 'estanc' ? estanco(g) : id === 'cap' ? consulta(g) : undefined
  },
  update(g) {
    const d = g.state.d
    g.ui.vital(d.hambre, d.energia)
    for (const k of ['hambre', 'energia'] as const) {
      const n = nivel(d[k])
      if (n > antes[k]) {
        g.ui.toast(AVISO[k][n], 'bad', 4200)
        g.audio.play('fail')
      }
      antes[k] = n
    }
  },
}
