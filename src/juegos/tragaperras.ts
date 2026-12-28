/** Tragaperras «Triple 7» con rodillos animados. El dinero es del juego. */
import type { Game } from '../game'
import { el, eur } from '../ui/ui'
import { FIGURAS, slot } from '../systems/state'
import { mandos } from './marco'

const ALTO = 74,
  VUELTAS = [14, 20, 27],
  espera = (ms: number) => new Promise(r => setTimeout(r, ms))
export async function tragaperras(g: Game) {
  const s = g.state,
    calma = matchMedia('(prefers-reduced-motion:reduce)').matches,
    caja = el('div', 'maquina'),
    cuerpo = el('div', 'mueble'),
    titulo = el('h2'),
    luces = el('div', 'luces', '<i></i>'.repeat(9)),
    vent = el('div', 'rodillos'),
    txt = el('p'),
    fila = el('div', 'apuestas'),
    tirar = el('button', 'big'),
    sal = el('button', 'sec'),
    M = mandos()
  let apuesta = 1,
    girando = false
  caja.setAttribute('role', 'dialog')
  caja.setAttribute('aria-label', 'Tragaperras Triple 7')
  titulo.textContent = 'Triple 7'
  txt.setAttribute('role', 'status')
  tirar.textContent = 'Tirar'
  sal.textContent = 'Dejarlo'
  sal.onclick = () => M.sal()
  M.une(tirar, 'a')
  const tiras = [2, 4, 1].map(f => {
    const v = el('div'),
      t = el('div', 'tira')
    t.innerHTML = `<span>${FIGURAS[f]}</span>`
    v.append(t)
    vent.append(v)
    return t
  })
  const bs = [1, 2, 5].map(n => {
    const b = el('button')
    b.textContent = eur(n)
    b.setAttribute('aria-label', `Apostar ${eur(n)}`)
    b.onclick = () => {
      if (!girando) {
        apuesta = n
        pon()
      }
    }
    fila.append(b)
    return b
  })
  const pon = () => {
    bs.forEach((b, i) => b.setAttribute('aria-pressed', String([1, 2, 5][i] === apuesta)))
    ;(tirar as HTMLButtonElement).disabled = girando || s.d.money < apuesta
  }
  const di = (t: string) => {
    txt.textContent = t
  }
  di(`Tres sietes pagan 50 veces la apuesta. Tienes ${eur(s.d.money)} del juego.`)
  pon()
  cuerpo.append(titulo, luces, vent, txt, fila, tirar, sal)
  caja.append(cuerpo)
  document.body.append(caja)
  const antes = g.mode
  g.mode = 'busy'
  try {
    while (!M.fuera) {
      await espera(30)
      if (!M.lee().pulsa || s.d.money < apuesta) continue
      girando = true
      s.pay(apuesta)
      pon()
      cuerpo.classList.remove('premio')
      di('Girando…')
      const r = slot(Math.random)
      tiras.forEach((t, k) => {
        const actual = t.lastElementChild!.textContent!,
          n = VUELTAS[k]
        t.style.transition = 'none'
        t.innerHTML = [actual, ...Array.from({ length: n - 1 }, () => FIGURAS[Math.floor(Math.random() * 5)]), r.reels[k]]
          .map(q => `<span>${q}</span>`)
          .join('')
        t.style.transform = 'translateY(0)'
        void t.offsetHeight
        t.style.transition = calma ? 'none' : `transform ${0.8 + k * 0.45}s cubic-bezier(.16,.7,.3,1.04)`
        t.style.transform = `translateY(${-n * ALTO}px)`
      })
      g.audio.play('reel')
      for (const t of calma ? [120] : [830, 450, 450]) {
        await espera(t)
        g.audio.play('cambio')
      }
      const gana = r.win * apuesta
      if (gana) {
        s.earn(gana)
        g.audio.play(r.win >= 20 ? 'win' : 'coin')
        cuerpo.classList.add('premio')
      }
      s.emit({ type: 'slot' })
      di(
        gana
          ? `¡Premio! Ganas ${eur(gana)}. Tienes ${eur(s.d.money)}.`
          : s.d.money < 1
            ? 'Te has quedado sin dinero. Hora de dejarlo.'
            : `Nada esta vez. Te quedan ${eur(s.d.money)}.`,
      )
      girando = false
      pon()
      M.lee()
    }
  } finally {
    M.suelta()
    caja.remove()
    g.mode = antes
    g.input.take('action')
    g.save()
  }
}
