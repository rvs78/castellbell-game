/** Entrada unificada: táctil (palanca, arrastre de cámara, pedales) y teclado/ratón. */
export class Input {
  mx = 0
  my = 0
  lookX = 0
  lookY = 0
  gas = 0
  brake = false
  run = false
  jump = false
  action = false
  exit = false
  horn = false
  use = false
  /** Botón de correr, fijo hasta volver a tocarlo. */ corre = false
  keys = new Set<string>()
  enabled = true
  zoom = 0
  private pads = new Map<number, { side: 'move' | 'look'; x: number; y: number }>()
  private clic: { x: number; y: number; t: number } | null = null
  constructor(
    private el: HTMLElement,
    private stick: HTMLElement,
    private knob: HTMLElement,
    private wheel: HTMLElement,
  ) {
    el.addEventListener('pointerdown', e => {
      if (!this.enabled) return
      this.clic = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null
      const left = e.pointerType === 'touch' && e.clientX < innerWidth * 0.45
      if (left && [...this.pads.values()].some(p => p.side === 'move')) return
      this.pads.set(e.pointerId, { side: left ? 'move' : 'look', x: e.clientX, y: e.clientY })
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* puntero ya liberado */
      }
      if (left) {
        stick.style.left = e.clientX + 'px'
        stick.style.top = e.clientY + 'px'
        stick.classList.add('on')
      }
    })
    el.addEventListener('pointermove', e => {
      const p = this.pads.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      if (p.side === 'look') {
        this.lookX += dx
        this.lookY += dy
        p.x = e.clientX
        p.y = e.clientY
        return
      }
      const R = 52,
        l = Math.hypot(dx, dy),
        k = l > R ? R / l : 1
      this.mx = (dx * k) / R
      this.my = (-dy * k) / R
      this.run = l > R * 0.92
      knob.style.transform = `translate(${dx * k}px,${dy * k}px)`
    })
    const up = (e: PointerEvent) => {
      const p = this.pads.get(e.pointerId)
      this.pads.delete(e.pointerId)
      if (p?.side === 'move') {
        this.mx = this.my = 0
        this.run = false
        knob.style.transform = ''
        stick.classList.remove('on')
      }
    }
    el.addEventListener('pointerup', e => {
      const c = this.clic
      this.clic = null
      if (c && e.timeStamp - c.t < 260 && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 7) this.use = true
      up(e)
    })
    el.addEventListener('pointercancel', up)
    el.addEventListener(
      'wheel',
      e => {
        this.zoom += Math.sign(e.deltaY) * 0.6
      },
      { passive: true },
    )
    el.addEventListener('contextmenu', e => e.preventDefault())
    addEventListener('keydown', e => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || !this.enabled) return
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
      if (!e.repeat) {
        if (e.code === 'KeyE' || e.code === 'Enter') this.action = true
        if (e.code === 'Space') this.jump = true
        if (e.code === 'KeyF') this.exit = true
        if (e.code === 'KeyH') this.horn = true
        if (e.code === 'KeyR') this.use = true
      }
      this.keys.add(e.code)
    })
    addEventListener('keyup', e => {
      this.keys.delete(e.code)
    })
    addEventListener('blur', () => {
      this.keys.clear()
      this.release()
    })
  }
  release() {
    this.mx = this.my = this.gas = 0
    this.brake = this.run = false
    this.pads.clear()
    this.stick.classList.remove('on')
    this.knob.style.transform = ''
  }
  hold(b: HTMLElement, on: () => void, off: () => void = () => {}) {
    b.addEventListener('pointerdown', e => {
      e.preventDefault()
      e.stopPropagation()
      try {
        b.setPointerCapture(e.pointerId)
      } catch {
        /* sin captura */
      }
      b.classList.add('down')
      on()
    })
    const u = () => {
      b.classList.remove('down')
      off()
    }
    b.addEventListener('pointerup', u)
    b.addEventListener('pointercancel', u)
    b.addEventListener('click', e => {
      if (e.detail === 0) {
        on()
        setTimeout(off, 120)
      }
    }) // activación por teclado
  }
  read() {
    const k = (a: string, b: string) => this.keys.has(a) || this.keys.has(b),
      x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0),
      y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0)
    const o = {
      x: x || this.mx,
      y: y || this.my,
      run: this.run || this.corre || k('ShiftLeft', 'ShiftRight'),
      gas: this.gas || y,
      pedal: this.gas,
      tecla: y,
      brake: this.brake || this.keys.has('Space'),
    }
    this.wheel.style.transform = `rotate(${o.x * 100}deg)`
    return o
  }
  take(k: 'action' | 'jump' | 'exit' | 'horn' | 'use') {
    const v = this[k]
    this[k] = false
    return v
  }
  takeLook() {
    const r = [this.lookX, this.lookY, this.zoom]
    this.lookX = this.lookY = this.zoom = 0
    return r
  }
}
