/** «Pujada al castell»: plataformas de una pantalla. Coge las monedas y llega a la puerta. Juego original. */
import { H, pixel, W, type Mando, type Partida } from './marco'
import { rotulo } from './naves'

/** 15 × 18 casillas de 16: # piedra, = madera (se atraviesa subiendo), o moneda, e jabalí, p pinchos, J salida, P puerta. */
export const NIVELES = [
  [
    '...............',
    '...............',
    '..o........o...',
    '......o........',
    '...............',
    '.P......o......',
    '####..====.....',
    '.............o.',
    '...............',
    '..........#####',
    '...o...........',
    '........e......',
    '...========....',
    '...............',
    '.o.............',
    '####.......o...',
    '...............',
    'J......p...e...',
  ],
  [
    '...............',
    '.............P.',
    '..o.........###',
    '...............',
    '.====..o.==....',
    '...............',
    '.......===.....',
    'o............o.',
    '...............',
    '###.........===',
    '......o........',
    '...............',
    '.....=====..o..',
    '...............',
    '.o.....e.......',
    '====..#####....',
    '...............',
    'J.....p.p...e..',
  ],
  [
    '...............',
    '.P.............',
    '###....o.......',
    '...............',
    '......===...o..',
    '...............',
    '............===',
    '..o............',
    '........e......',
    '.===..=====....',
    '...............',
    'o..............',
    '==.........o...',
    '...............',
    '......o...====.',
    '....====.......',
    '...............',
    'J...p....p...e.',
  ],
].map(n => [...n, '###############'].slice(-18))
const C = 16,
  GRAV = 760,
  SALTO = -286,
  VEL = 92,
  AN = 5,
  AL = 13
export interface Cuerpo {
  x: number
  y: number
  vx: number
  vy: number
  suelo: boolean
}
const casilla = (n: string[], x: number, y: number) => n[Math.floor(y / C)]?.[Math.floor(x / C)] ?? '.'
/** Física del protagonista: `x` en el centro e `y` en los pies. */
export function mueve(n: string[], b: Cuerpo, dir: number, salta: boolean, dt: number) {
  if (salta && b.suelo) {
    b.vy = SALTO
    b.suelo = false
  }
  b.vx = dir * VEL
  b.vy = Math.min(330, b.vy + GRAV * dt)
  const nx = Math.max(AN, Math.min(W - AN, b.x + b.vx * dt)),
    lado = nx + Math.sign(b.vx) * AN
  if (![b.y - 1, b.y - AL].some(y => casilla(n, lado, y) === '#')) b.x = nx
  const ny = b.y + b.vy * dt,
    pies = [b.x - AN + 1, b.x + AN - 1]
  b.suelo = false
  if (b.vy >= 0) {
    const f = Math.floor(ny / C) * C
    if (b.y <= f + 0.01 && ny >= f && pies.some(x => '#='.includes(casilla(n, x, f + 1)))) {
      b.y = f
      b.vy = 0
      b.suelo = true
      return
    }
  } else if (pies.some(x => casilla(n, x, ny - AL) === '#')) {
    b.vy = 0
    return
  }
  b.y = ny
}
export class Saltos implements Partida {
  puntos = 0
  vidas = 3
  nivel = 1
  fin = false
  ruido: string[] = []
  yo: Cuerpo = { x: 8, y: 0, vx: 0, vy: 0, suelo: false }
  mapa: string[] = []
  monedas: { x: number; y: number }[] = []
  bichos: { x: number; y: number; v: number }[] = []
  puerta = { x: 0, y: 0 }
  tiempo = 60
  private salida = { x: 8, y: 0 }
  private inmune = 0
  private t = 0
  private mira = 1
  private cerca = 0
  private arte: Record<string, HTMLCanvasElement> | null = null
  constructor() {
    this.carga()
  }
  private carga() {
    this.mapa = NIVELES[(this.nivel - 1) % NIVELES.length]
    this.monedas = []
    this.bichos = []
    this.tiempo = 60
    this.mapa.forEach((f, j) =>
      [...f].forEach((q, i) => {
        const x = i * C + 8,
          y = (j + 1) * C
        if (q === 'o') this.monedas.push({ x, y: y - 8 })
        if (q === 'e') this.bichos.push({ x, y, v: 26 + this.nivel * 5 })
        if (q === 'J') this.salida = { x, y }
        if (q === 'P') this.puerta = { x, y }
      }),
    )
    this.vuelve()
  }
  private vuelve() {
    this.yo = { ...this.salida, vx: 0, vy: 0, suelo: true }
  }
  paso(dt: number, m: Mando) {
    this.t += dt
    this.inmune -= dt
    this.tiempo -= dt
    this.cerca = m.pulsa ? 0.12 : this.cerca - dt
    const b = this.yo,
      dir = Math.abs(m.x) > 0.3 ? Math.sign(m.x) : 0
    if (dir) this.mira = dir
    const salta = this.cerca > 0 && b.suelo
    if (salta) {
      this.cerca = 0
      this.ruido.push('jump')
    }
    mueve(this.mapa, b, dir, salta, dt)
    for (const e of this.bichos) {
      const x = e.x + e.v * dt,
        p = x + Math.sign(e.v) * 8
      if (p < 0 || p > W || !'#='.includes(casilla(this.mapa, p, e.y + 2)) || casilla(this.mapa, p, e.y - 4) === '#') e.v *= -1
      else e.x = x
      if (Math.abs(e.x - b.x) < 11 && b.y > e.y - 13 && b.y - AL < e.y) {
        if (b.vy > 40 && b.y < e.y - 4) {
          e.y = 999
          b.vy = -190
          this.puntos += 50
          this.ruido.push('jabali')
        } else this.golpe()
      }
    }
    this.monedas = this.monedas.filter(q => {
      if (Math.abs(q.x - b.x) < 11 && Math.abs(q.y - (b.y - 7)) < 13) {
        this.puntos += 20
        this.ruido.push('coin')
        return false
      }
      return true
    })
    if (b.suelo && casilla(this.mapa, b.x, b.y - 3) === 'p') this.golpe()
    if (this.tiempo <= 0) {
      this.tiempo = 60
      this.golpe(true)
    }
    if (!this.monedas.length && Math.abs(b.x - this.puerta.x) < 9 && Math.abs(b.y - this.puerta.y) < 8) {
      this.puntos += 100 + Math.ceil(this.tiempo) * 2
      this.nivel++
      this.ruido.push('win')
      this.carga()
    }
  }
  private golpe(ya = false) {
    if (this.inmune > 0 && !ya) return
    this.vidas--
    this.inmune = 1.4
    this.ruido.push('fail')
    if (this.vidas <= 0) {
      this.vidas = 0
      this.fin = true
    } else this.vuelve()
  }
  pinta(c: CanvasRenderingContext2D) {
    const A = (this.arte ??= {
      quieto: pixel(
        [
          '...rrrr...',
          '..rrrrrr..',
          '..hsskss..',
          '..ssssss..',
          '...ssss...',
          '..bbwwbb..',
          '.sbbwwbbs.',
          '.sbbffbbs.',
          '...bbbb...',
          '...n..n...',
          '...n..n...',
          '..nn..nn..',
        ],
        P1,
      ),
      anda: pixel(
        [
          '...rrrr...',
          '..rrrrrr..',
          '..hsskss..',
          '..ssssss..',
          '...ssss...',
          '..bbwwbb..',
          '.sbbwwbbs.',
          's.bbffbb.s',
          '...bbbb...',
          '..nn..nn..',
          '.nn....nn.',
          '.n......nn',
        ],
        P1,
      ),
      jabali: pixel(
        ['..mm.......', '.mmmmmmm...', 'mmmmmmmmmm.', 'mmmmmmmkmmm', 'mmmmmmmmmmo', '.mmmmmmmww.', '.n.n..n.n..', '.n.n..n.n..'],
        { m: '#6b4a35', k: '#fff', o: '#e08a7a', w: '#f2efe6', n: '#3a281c' },
      ),
    })
    c.imageSmoothingEnabled = false
    const g = c.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#f2a65a')
    g.addColorStop(0.6, '#f7d9a0')
    g.addColorStop(1, '#bcd6c8')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#c98f86'
    for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.ellipse(i * 31 + 4, H - 60, 17, 60 + ((i * 37) % 46), 0, 0, 7)
      c.fill()
    }
    c.fillStyle = '#8fae8c'
    c.fillRect(0, H - 62, W, 62)
    this.mapa.forEach((f, j) =>
      [...f].forEach((q, i) => {
        const x = i * C,
          y = j * C
        if (q === '#') {
          c.fillStyle = '#8a7462'
          c.fillRect(x, y, C, C)
          c.fillStyle = '#a99079'
          c.fillRect(x + 1, y + 1, i % 2 ? 9 : 6, 6)
          c.fillRect(x + (i % 2 ? 11 : 8), y + 1, i % 2 ? 4 : 7, 6)
          c.fillRect(x + 1, y + 8, i % 2 ? 5 : 10, 7)
          c.fillRect(x + (i % 2 ? 7 : 12), y + 8, i % 2 ? 8 : 3, 7)
        }
        if (q === '=') {
          c.fillStyle = '#6b4327'
          c.fillRect(x, y, C, 7)
          c.fillStyle = '#a8713f'
          c.fillRect(x, y, C - 1, 5)
        }
        if (q === 'p') {
          c.fillStyle = '#5f676e'
          for (let k = 0; k < 3; k++) {
            c.beginPath()
            c.moveTo(x + k * 5, y + C)
            c.lineTo(x + k * 5 + 3, y + 6)
            c.lineTo(x + k * 5 + 6, y + C)
            c.fill()
          }
        }
      }),
    )
    const abierta = !this.monedas.length
    c.fillStyle = '#4b3324'
    c.fillRect(this.puerta.x - 8, this.puerta.y - 22, 16, 22)
    c.fillStyle = abierta ? '#ffe9a0' : '#7a5236'
    c.fillRect(this.puerta.x - 6, this.puerta.y - 20, 12, 20)
    if (!abierta) {
      c.fillStyle = '#f4b730'
      c.fillRect(this.puerta.x + 2, this.puerta.y - 10, 2, 3)
    }
    for (const q of this.monedas) {
      const w = 3 + Math.abs(Math.sin(this.t * 4 + q.x)) * 3
      c.fillStyle = '#9b6d0c'
      c.beginPath()
      c.ellipse(q.x, q.y, w + 1, 7, 0, 0, 7)
      c.fill()
      c.fillStyle = '#ffd24a'
      c.beginPath()
      c.ellipse(q.x, q.y, w, 5.5, 0, 0, 7)
      c.fill()
    }
    const dib = (a: HTMLCanvasElement, x: number, y: number, w: number, h: number, s: number) => {
      c.save()
      c.translate(Math.round(x), Math.round(y))
      c.scale(s, 1)
      c.drawImage(a, -w / 2, -h, w, h)
      c.restore()
    }
    for (const e of this.bichos) dib(A.jabali, e.x, e.y, 18, 13, Math.sign(e.v))
    if (!this.fin && (this.inmune <= 0 || Math.floor(this.t * 12) % 2))
      dib(this.yo.suelo && (!this.yo.vx || Math.floor(this.t * 9) % 2) ? A.quieto : A.anda, this.yo.x, this.yo.y, 14, 17, this.mira)
    c.fillStyle = 'rgba(40,24,16,.45)'
    c.fillRect(6, 6, 60, 5)
    c.fillStyle = this.tiempo < 12 ? '#c22f2b' : '#fff'
    c.fillRect(6, 6, this.tiempo, 5)
    if (this.fin) rotulo(c, 'Fin de la partida')
  }
}
const P1 = { r: '#c22f2b', h: '#3a2418', s: '#e8b48c', k: '#1d1d1f', b: '#f2efe6', w: '#fff', f: '#1b1b1d', n: '#26345c' }
