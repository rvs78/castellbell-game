/** Palanca táctil flotante de los minijuegos 3D: aparece donde se apoya el dedo. */
import { el } from '../ui/ui'
export function palanca(M: { palanca: { x: number; y: number } }) {
  const zona = el('div', 'zona'),
    base = el('i'),
    pomo = el('b')
  base.append(pomo)
  zona.append(base)
  let dedo = -1,
    ox = 0,
    oy = 0
  zona.addEventListener('pointerdown', e => {
    e.preventDefault()
    if (dedo >= 0) return
    dedo = e.pointerId
    ox = e.clientX
    oy = e.clientY
    try {
      zona.setPointerCapture(dedo)
    } catch {
      /* sin captura */
    }
    base.style.left = ox + 'px'
    base.style.top = oy + 'px'
    base.classList.add('on')
  })
  zona.addEventListener('pointermove', e => {
    if (e.pointerId !== dedo) return
    const x = e.clientX - ox,
      y = e.clientY - oy,
      l = Math.max(48, Math.hypot(x, y))
    M.palanca.x = x / l
    M.palanca.y = -y / l
    pomo.style.transform = `translate(${(x / l) * 34}px,${(y / l) * 34}px)`
  })
  const fin = (e: PointerEvent) => {
    if (e.pointerId !== dedo) return
    dedo = -1
    M.palanca.x = M.palanca.y = 0
    pomo.style.transform = ''
    base.classList.remove('on')
  }
  zona.addEventListener('pointerup', fin)
  zona.addEventListener('pointercancel', fin)
  return zona
}
