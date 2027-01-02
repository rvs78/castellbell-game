/** Cuadro de instrumentos y radio del salpicadero: un lienzo con dos mitades que cambia con la época del coche. */
import * as THREE from 'three'
import { Model } from './vehicle'

export interface Lectura {
  kmh: number
  giro: number
  gas: number
  salud: number
  marcha: string
  hora: string
  radio: string
  fm: string
  tema: string
  emisoras: string[]
  activa: number
}
const W = 512,
  H = 256
export class Cuadro {
  tex: THREE.CanvasTexture
  private c = document.createElement('canvas')
  private g: CanvasRenderingContext2D
  constructor() {
    this.c.width = W * 2
    this.c.height = H
    this.g = this.c.getContext('2d')!
    this.tex = new THREE.CanvasTexture(this.c)
    this.tex.colorSpace = THREE.SRGBColorSpace
    this.tex.anisotropy = 4
  }
  private texto(t: string, x: number, y: number, s: number, c: string, a: CanvasTextAlign = 'center', w = 999, f = '600') {
    const g = this.g
    g.font = `${f} ${s}px system-ui,sans-serif`
    g.textAlign = a
    g.textBaseline = 'middle'
    g.fillStyle = c
    g.fillText(t, x, y, w)
  }
  /** Línea de la radio centrada en `x`: si no cabe en `w`, corre en bucle, con una pausa al principio. */
  private rotulo(t: string, x: number, y: number, s: number, c: string, w: number) {
    const g = this.g
    g.font = `600 ${s}px system-ui,sans-serif`
    const l = g.measureText(t).width
    if (l <= w) return this.texto(t, x, y, s, c)
    const vuelta = l + s * 2.5,
      d = Math.max(0, ((performance.now() / 1000) % (vuelta / 60 + 1.5)) - 1.5) * 60
    g.save()
    g.beginPath()
    g.rect(x - w / 2, y - s, w, s * 2)
    g.clip()
    for (const k of [0, vuelta]) this.texto(t, x - w / 2 - d + k, y, s, c, 'left', 9999)
    g.restore()
  }
  private reloj(
    x: number,
    y: number,
    r: number,
    k: number,
    max: number,
    paso: number,
    t: { cara: string; tinta: string; aguja: string; aro: string },
    pie: string,
    rojo = 2,
  ) {
    const g = this.g,
      A = (q: number) => Math.PI * (0.75 + 1.5 * q)
    g.beginPath()
    g.arc(x, y, r, 0, 7)
    g.fillStyle = t.cara
    g.fill()
    g.lineWidth = 4
    g.strokeStyle = t.aro
    g.stroke()
    for (let v = 0; v <= max + 0.01; v += paso / 2) {
      const a = A(v / max),
        big = Math.abs(v / paso - Math.round(v / paso)) < 0.01,
        c = Math.cos(a),
        s = Math.sin(a)
      g.beginPath()
      g.moveTo(x + c * r * 0.92, y + s * r * 0.92)
      g.lineTo(x + c * r * (big ? 0.78 : 0.85), y + s * r * (big ? 0.78 : 0.85))
      g.lineWidth = big ? 4 : 2
      g.strokeStyle = v / max > rojo ? '#ff4030' : t.tinta
      g.stroke()
      if (big) this.texto(String(Math.round(v)), x + c * r * 0.62, y + s * r * 0.62, r * 0.17, t.tinta)
    }
    this.texto(pie, x, y + r * 0.42, r * 0.15, t.tinta)
    const a = A(Math.min(1.02, k))
    g.beginPath()
    g.moveTo(x - Math.cos(a) * r * 0.16, y - Math.sin(a) * r * 0.16)
    g.lineTo(x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84)
    g.lineWidth = 7
    g.lineCap = 'round'
    g.strokeStyle = t.aguja
    g.stroke()
    g.beginPath()
    g.arc(x, y, r * 0.11, 0, 7)
    g.fillStyle = '#15171a'
    g.fill()
  }
  private barra(x: number, y: number, w: number, k: number, c: string, pie: string, tinta: string) {
    const g = this.g
    g.fillStyle = 'rgba(255,255,255,.16)'
    g.fillRect(x, y, w, 10)
    g.fillStyle = k < 0.18 ? '#ff5a3c' : c
    g.fillRect(x, y, w * Math.max(0, Math.min(1, k)), 10)
    this.texto(pie, x, y - 15, 17, tinta, 'left')
  }
  pinta(m: Model, l: Lectura, noche: number) {
    const g = this.g,
      f = m.f!,
      d = f.dash,
      col = f.radio,
      top = Math.ceil((m.kmh! + 20) / 20) * 20,
      luz = noche > 0.3
    g.setTransform(1, 0, 0, 1, 0, 0)
    // cuadro
    if (d === 'moderno') {
      const q = g.createLinearGradient(0, 0, 0, H)
      q.addColorStop(0, '#0b1016')
      q.addColorStop(1, '#141c26')
      g.fillStyle = q
      g.fillRect(0, 0, W, H)
      g.lineWidth = 16
      g.lineCap = 'butt'
      for (const [x, k] of [
        [118, l.kmh / top],
        [394, l.giro],
      ] as const) {
        g.beginPath()
        g.arc(x, 132, 88, Math.PI * 0.75, Math.PI * 2.25)
        g.strokeStyle = '#26313e'
        g.stroke()
        g.beginPath()
        g.arc(x, 132, 88, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * Math.min(1, k)))
        g.strokeStyle = k > 0.86 ? '#ff4b3a' : col
        g.stroke()
      }
      this.texto(String(Math.round(l.kmh)), 118, 122, 66, '#fff', 'center', 130, '700')
      this.texto('km/h', 118, 168, 22, '#9fb0bf')
      this.texto(l.marcha, 394, 122, 74, l.marcha === 'R' ? '#ff6a4d' : '#fff', 'center', 130, '700')
      this.texto('marcha', 394, 168, 22, '#9fb0bf')
      this.texto(l.hora, 256, 40, 26, '#dfe8ef')
      this.barra(206, 150, 100, l.gas, col, 'Gasolina', '#9fb0bf')
      this.barra(206, 200, 100, l.salud, '#7fd08e', 'Motor', '#9fb0bf')
    } else {
      const F = d === 'ferrari',
        L = d === 'lujo',
        t = F
          ? { cara: '#0c0c0d', tinta: '#f3b52c', aguja: '#ff7a1a', aro: '#4b4d50' }
          : L
            ? { cara: '#101215', tinta: luz ? col : '#eef1f4', aguja: '#ff3b2e', aro: '#aeb3b8' }
            : d === 'antiguo'
              ? { cara: '#14120f', tinta: luz ? '#ffb25a' : '#efe9da', aguja: '#ff5a24', aro: '#2c2823' }
              : { cara: '#15171a', tinta: luz ? col : '#f0f2f4', aguja: '#ff4a2a', aro: '#33373b' }
      g.fillStyle = '#0a0a0b'
      g.fillRect(0, 0, W, H)
      this.reloj(132, 134, 108, l.kmh / top, top, 40, t, 'km/h')
      this.reloj(380, 134, 108, l.giro, F ? 8 : 7, 1, t, 'rpm ×1000', 0.86)
      this.texto(l.marcha, 256, 40, 42, l.marcha === 'R' ? '#ff6a4d' : t.tinta, 'center', 60, '700')
      if (d !== 'antiguo') this.texto(l.hora, 256, 80, 18, t.tinta, 'center', 60)
      this.barra(224, 205, 64, l.gas, t.tinta, 'Gas.', t.tinta)
      this.barra(224, 244, 64, l.salud, '#7fd08e', 'Motor', t.tinta)
    }
    // radio
    g.setTransform(1, 0, 0, 1, W, 0)
    const off = l.activa < 0
    if (d === 'moderno') {
      g.fillStyle = '#0e141b'
      g.fillRect(0, 0, W, H)
      g.fillStyle = '#18222d'
      g.fillRect(0, 0, W, 40)
      this.texto('Radio', 18, 21, 22, '#dfe8ef', 'left')
      this.texto(l.hora, W - 18, 21, 22, '#dfe8ef', 'right')
      l.emisoras.slice(0, 4).forEach((e, i) => {
        const y = 50 + i * 38,
          on = i === l.activa
        g.fillStyle = on ? col : '#1c2833'
        g.fillRect(14, y, 222, 32)
        this.texto(e, 26, y + 17, 20, on ? '#0c1117' : '#dfe8ef', 'left', 200)
      })
      this.texto(off ? 'Apagada' : l.fm, 372, 92, 46, '#fff', 'center', 240, '700')
      this.rotulo(off ? 'Elige una emisora' : l.radio, 372, 138, 25, col, 240)
      this.rotulo(l.tema, 372, 172, 22, '#a9b8c5', 240)
      for (let i = 0; i < 16; i++) {
        const h = off ? 3 : 6 + Math.abs(Math.sin(performance.now() / 170 + i * 1.7)) * 26
        g.fillStyle = col
        g.fillRect(272 + i * 13, 240 - h, 8, h)
      }
    } else {
      const old = d === 'antiguo' || d === 'ferrari'
      g.fillStyle = '#121315'
      g.fillRect(0, 0, W, H)
      g.fillStyle = off ? '#0b0c0b' : new THREE.Color(col).multiplyScalar(0.1).getStyle()
      g.fillRect(70, old ? 14 : 22, 372, old ? 118 : 138)
      this.texto(off ? '--.-' : l.fm, 256, old ? 54 : 66, old ? 58 : 52, off ? '#3a3a36' : col, 'center', 350, '700')
      // los antiguos tienen una sola línea: emisora, título y autor seguidos
      this.rotulo(
        off ? 'Radio apagada' : old ? `${l.radio}, ${l.tema}` : l.radio,
        256,
        old ? 106 : 110,
        old ? 28 : 29,
        off ? '#5b5b55' : col,
        350,
      )
      if (!old) this.rotulo(off ? '' : l.tema, 256, 142, 24, col, 350)
      for (const x of [35, W - 35]) {
        g.beginPath()
        g.arc(x, old ? 73 : 90, 26, 0, 7)
        g.fillStyle = '#26282b'
        g.fill()
        g.lineWidth = 4
        g.strokeStyle = '#7b7f83'
        g.stroke()
      }
      if (old) {
        g.fillStyle = '#050505'
        g.fillRect(90, 146, 332, 44)
        g.strokeStyle = '#3b3e41'
        g.lineWidth = 3
        g.strokeRect(90, 146, 332, 44)
        this.texto('casete', 256, 169, 20, '#55585b')
      }
      for (let i = 0; i < 6; i++) {
        const on = i === l.activa,
          y = old ? 204 : 182
        g.fillStyle = on ? col : '#2b2e31'
        g.fillRect(34 + i * 76, y, 66, 38)
        this.texto(String(i + 1), 67 + i * 76, y + 20, 22, on ? '#111' : '#d5d8da')
      }
    }
    this.tex.needsUpdate = true
  }
}
