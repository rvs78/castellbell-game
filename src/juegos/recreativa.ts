/** Las dos recreativas del Bar Jackpot: precio, récord y premio. */
import type { Game } from '../game'
import { eur } from '../ui/ui'
import { pantalla } from './marco'
import { Naves } from './naves'
import { Saltos } from './saltos'

export const RETOS = {
  naves: {
    nombre: "Pluja d'estels",
    texto: 'Limpia el cielo de luciérnagas del espacio. Las que bajan en picado valen el doble.',
    ayuda:
      'Muévete con las flechas y mantén «Disparar» para no dejar de tirar. Esquiva los disparos y a quien se te eche encima: cada golpe cuesta una vida.',
    boton: 'Disparar',
    metas: [
      [400, 2],
      [900, 5],
      [1800, 12],
    ],
  },
  saltos: {
    nombre: 'Pujada al castell',
    texto: 'Coge todas las monedas y llega a la puerta antes de que acabe el tiempo. Los jabalíes se vencen saltándoles encima.',
    ayuda: 'Muévete con las flechas y pulsa «Saltar» para subir a las plataformas.',
    boton: 'Saltar',
    metas: [
      [250, 2],
      [600, 5],
      [1200, 12],
    ],
  },
} as const
/** Premio de la mayor meta alcanzada. */
export const premio = (id: keyof typeof RETOS, puntos: number) => RETOS[id].metas.reduce((s, [p, e]) => (puntos >= p ? e : s), 0)
export async function recreativa(g: Game, id: keyof typeof RETOS) {
  const q = RETOS[id],
    d = g.state.d
  const instrucciones = `${q.texto}\n${q.ayuda}`
  let aviso = instrucciones
  for (;;) {
    const R = (d.record ??= {}),
      mejor = R[id] ?? 0
    const i = await g.ui.card(
      q.nombre,
      `${aviso}\nPremios: ${q.metas.map(([p, e]) => `${p} puntos, ${eur(e)}`).join('; ')}.${mejor ? ` Tu récord: ${mejor}.` : ''}`,
      [{ t: 'Jugar', price: '1 €', main: true, off: d.money < 1 }],
      { close: 'Dejarlo' },
    )
    if (i < 0) return
    g.state.pay(1)
    g.audio.play('coin')
    const n = await pantalla(g, q.nombre, q.boton, instrucciones, 'recreativa', () => (id === 'naves' ? new Naves() : new Saltos())),
      e = premio(id, n),
      nuevo = n > mejor
    if (nuevo) R[id] = n
    if (e) {
      g.state.earn(e)
      g.audio.play('win')
    }
    g.state.emit({ type: 'arcade', id })
    g.save()
    aviso = `${n} puntos.${nuevo && mejor ? ' ¡Récord!' : ''} ${e ? `Ganas ${eur(e)}.` : `Te faltan ${q.metas[0][0] - n} para el primer premio.`}`
  }
}
