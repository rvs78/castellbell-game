/** Pantallas finales: la de los diez encargos y la secreta de la armadura. */
import * as THREE from 'three'
import type { Game } from '../game'
import { el, eur } from './ui'
import { cuenta } from './estadisticas'

export const SECRETO = '¡Lo lograste! Eres el mejor. Rubén te felicita por haber encontrado el trucazo del siglo.'
export function pantallaFinal(g: Game, secreto: boolean): Promise<void> {
  cuenta('final', secreto ? 'secreto' : 'normal')
  return new Promise(res => {
    const d = g.state.d,
      antes = g.mode,
      c = el('div', secreto ? 'final secreto' : 'final'),
      caja = el('div', 'texto'),
      marca = Object.assign(new Image(), { className: 'marca', src: './titulo.webp', alt: 'Castellbell City, i el Vilar' }),
      h = el('h1'),
      p = el('p'),
      dl = el('dl'),
      sigue = el('button', 'si'),
      otra = el('button')
    g.mode = 'busy'
    g.ui.open = true
    g.ui.hud.hidden = true
    c.setAttribute('role', 'dialog')
    c.setAttribute('aria-modal', 'true')
    c.setAttribute('aria-label', 'Final del juego')
    h.textContent = secreto ? '¡Lo lograste!' : 'El pueblo es tuyo'
    p.textContent = secreto
      ? SECRETO.replace('¡Lo lograste! ', '')
      : 'Has completado diez encargos. En Castellbell i el Vilar ya no hay puerta que no se te abra.'
    for (const [k, v] of [
      ['Días', d.day],
      ['Dinero', eur(d.money)],
      ['Encargos', d.encargos?.hechos.length ?? 0],
      ['Lugares descubiertos', d.visited.length],
      ['Fichas de patrimonio', d.cards.length],
    ] as const) {
      const q = el('div'),
        a = el('dt'),
        b = el('dd')
      a.textContent = k
      b.textContent = String(v)
      q.append(a, b)
      dl.append(q)
    }
    sigue.textContent = 'Seguir jugando'
    otra.textContent = 'Volver a la portada'
    caja.append(marca, h, p, dl, sigue, otra)
    c.append(caja)
    document.body.append(c)
    sigue.focus({ preventScroll: true })
    g.audio.play('win')
    const ojo = new THREE.Vector3(),
      a = new THREE.Vector3(g.x, g.y + 1.3, g.z)
    let t = 0,
      vivo = true,
      cohete = 0,
      n = performance.now()
    g.fija = [ojo, a]
    const gira = () => {
      if (!vivo) return
      const m = performance.now(),
        dt = Math.min(0.05, (m - n) / 1000)
      n = m
      t += dt
      const R = 5.5,
        w = g.yaw + 0.5 + t * 0.12
      ojo.set(
        g.x + Math.sin(w) * R,
        Math.max(g.y + 1.9, g.map.terrain(g.x + Math.sin(w) * R, g.z + Math.cos(w) * R) + 1),
        g.z + Math.cos(w) * R,
      )
      if ((cohete -= dt) < 0) {
        cohete = 0.55
        const r = Math.random() * 6.28
        g.fire.launch(g.x + Math.cos(r) * 26, g.y + 4, g.z + Math.sin(r) * 26)
        g.audio.play('firework', 0.4)
      }
      requestAnimationFrame(gira)
    }
    gira()
    g.me.pose = 'wave'
    const cierra = () => {
      vivo = false
      c.remove()
      g.fija = null
      g.ui.open = false
      g.ui.hud.hidden = false
      g.mode = antes === 'busy' ? 'walk' : antes
      g.me.pose = 'idle'
      g.save()
      res()
    }
    sigue.onclick = cierra
    otra.onclick = () => {
      cierra()
      location.reload()
    }
  })
}
