/** Avisos de hambre y cansancio, mochila, estanco y centro médico. */
import type { Game } from '../game'
import type { Modulo } from './registro'
import { eur } from '../ui/ui'
import { dibujo } from '../ui/dibujos'
import { ITEM_NAME, SHOP } from '../places/content'
import { COMIDA, nivel } from './vital'
import { ARMAS } from './armas'
import { cambia } from './arsenal'
import { LANZABLES } from './balistica'
import { ruta, secretos, usar } from './ruta'

const espera = (ms: number) => new Promise(r => setTimeout(r, ms))
const AVISO = {
  hambre: ['', 'Tienes hambre. Come algo o irás más despacio', 'Estás muerto de hambre. Apenas puedes con las piernas'],
  energia: ['', 'Te queda poca energía. Come o pasa por el centro médico', 'Estás agotado. Ve al centro médico, junto a la parroquia'],
}
const antes = { hambre: 0, energia: 0 }
let mareo = false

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
/** Compra en un mostrador atendido: se paga y va a la mochila. */
async function mostrador(g: Game, k: string, titulo: string): Promise<void> {
  const s = g.state,
    L = SHOP[k].items,
    i = await g.ui.card(
      titulo,
      '¿Qué te pongo?',
      L.map(q => ({ t: q.name, price: eur(q.price), off: s.d.money < q.price, icono: dibujo(q.id) })),
      { close: 'Nada, gracias' },
    )
  if (i < 0) return
  s.pay(L[i].price)
  s.add(L[i].id)
  g.audio.play('coin')
  s.emit({ type: 'buy', id: L[i].id })
  g.ui.toast(`${L[i].name}, a la mochila`)
}
async function estanco(g: Game): Promise<void> {
  const s = g.state,
    L = [
      { id: 'cigarret', n: 10, t: 'Cajetilla de tabaco', sub: 'Diez cigarrillos. Fumar resta energía', p: 5.5 },
      { id: 'caramels', n: 1, t: 'Caramelos de menta', sub: '', p: 1.2 },
    ]
  const i = await g.ui.card(
    'Tabaco',
    '¿Qué va a ser?',
    L.map(q => ({ t: q.t, sub: q.sub, price: eur(q.p), off: s.d.money < q.p, icono: dibujo(q.id) })),
    {
      close: 'Nada, gracias',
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
/** Sin energía: la ambulancia te lleva al centro médico. */
async function desmayo(g: Game) {
  mareo = true
  g.exitCar(true)
  g.mode = 'busy'
  g.me.pose = 'caido'
  g.audio.play('fail')
  g.ui.toast('Te has desmayado', 'bad', 3000)
  await espera(1600)
  await g.ui.fade(() => {
    const p = g.map.place('cap'),
      q = g.free(p.x + p.nx * 8, p.z + p.nz * 8),
      d = g.state.d
    g.x = q[0]
    g.z = q[1]
    g.y = g.map.ground(q[0], q[1], 1e4)
    g.yaw = g.camYaw = Math.atan2(p.nx, p.nz)
    g.me.pose = 'idle'
    g.mode = 'walk'
    g.act.pass(3)
    d.energia = 60
    d.hambre = Math.max(35, d.hambre)
  })
  await g.ui.card('Centro médico', 'Te han traído en ambulancia. Un suero, algo de comer y a la calle. Cuídate un poco más.', [], {
    close: 'Gracias',
  })
  mareo = false
  g.save()
}
export const necesidades: Modulo = {
  lugar(g, p, k, pon) {
    if (p.kind === 'estanc') pon('Entrar en Riera', k, () => g.act.enter(p, p.kind))
    if (p.kind === 'queviures') pon('Entrar en la tienda', k, () => g.act.enter(p, p.kind))
    if (p.kind === 'peix') pon('Entrar en Peixos 92', k, () => g.act.enter(p, p.kind))
    if (p.kind === 'cap') pon('Entrar en el centro médico', k, () => g.act.enter(p, p.kind))
  },
  sala(g, id) {
    if (id.startsWith('mostrador:')) return mostrador(g, id.slice(10), id.endsWith('peix') ? 'Peixos 92' : SHOP[id.slice(10)].title)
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
    if (d.energia <= 0 && !mareo && !g.room && (g.mode === 'walk' || g.mode === 'drive') && !g.ui.open) void desmayo(g)
  },
}
