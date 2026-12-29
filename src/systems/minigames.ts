/** Minijuegos: barra de puntería del baile. */
import type { Game } from '../game'
import { el } from '../ui/ui'

/** Barra con marcador en movimiento. Devuelve la distancia al centro de la zona (0 = perfecto, >1 = fuera). */
export function timing(g: Game, o: { label: string; speed: number; width: number; limit?: number }): Promise<number> {
  return new Promise(res => {
    const b = el('div', 'mg'),
      z = el('i'),
      m = el('b'),
      c = 0.25 + Math.random() * 0.5
    z.style.left = (c - o.width / 2) * 100 + '%'
    z.style.width = o.width * 100 + '%'
    b.append(z, m)
    document.body.append(b)
    g.ui.action(o.label)
    g.input.take('action')
    let t = 0,
      x = 0,
      last = performance.now()
    const f = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += dt
      x = 0.5 + 0.5 * Math.sin(t * o.speed - 1.57)
      m.style.left = `calc(${x * 100}% - 3px)`
      if (g.input.take('action') || t > (o.limit ?? 9)) {
        b.remove()
        g.ui.action(null)
        res(Math.abs(x - c) / (o.width / 2))
      } else requestAnimationFrame(f)
    }
    requestAnimationFrame(f)
  })
}
export async function dance(g: Game) {
  g.mode = 'busy'
  g.me.pose = 'dance'
  g.camYaw = g.yaw + Math.PI
  let ok = 0
  for (let i = 0; i < 4; i++) {
    g.ui.goal(`A bailar, paso ${i + 1} de 4`, 'Marca el paso en el verde')
    const e = await timing(g, { label: '¡Ahora!', speed: 3 + i * 0.5, width: 0.24, limit: 5 })
    if (e <= 1) {
      ok++
      g.audio.play('coin')
      g.fire.burst(g.x, g.y + 2.4, g.z, 26, 4)
    } else g.audio.play('fail')
  }
  const p = ok * 3
  g.state.earn(p)
  g.state.emit({ type: 'dance' })
  g.ui.goal('')
  g.ui.toast(
    ok > 2
      ? `La plaza entera aplaude. Te invitan: +${p} €`
      : ok
        ? `Has pisado a dos personas, pero con gracia: +${p} €`
        : 'Mejor en la barra',
    ok ? 'good' : '',
  )
  g.mode = 'walk'
}
