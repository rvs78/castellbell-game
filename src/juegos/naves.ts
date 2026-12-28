/** «Pluja d'estels»: nave contra oleadas de luciérnagas del espacio. Juego original. */
import { H, pixel, W, type Mando, type Partida } from './marco'

interface Bicho {
  x: number
  y: number
  t: number
  vivo: boolean
  /** Tiempo de picado; menos de cero, en formación. */ pica: number
  px: number
  py: number
}
interface Bala {
  x: number
  y: number
  vx: number
  vy: number
}
const VALOR = [30, 20, 10]
export class Naves implements Partida {
  puntos = 0
  vidas = 3
  nivel = 1
  fin = false
  ruido: string[] = []
  x = W / 2
  bichos: Bicho[] = []
  balas: Bala[] = []
  fuego: Bala[] = []
  muros: number[] = []
  private ox = 0
  private oy = 0
  private dir = 1
  private espera = 0
  private inmune = 0
  private t = 0
  private chispas: { x: number; y: number; vx: number; vy: number; t: number }[] = []
  private arte: HTMLCanvasElement[] | null = null
  constructor(private azar: () => number = Math.random) {
    this.oleada()
  }
  private oleada() {
    this.bichos = []
    this.balas = []
    this.fuego = []
    this.ox = 0
    this.oy = 0
    this.dir = 1
    const filas = Math.min(5, 3 + (this.nivel >> 1))
    for (let f = 0; f < filas; f++)
      for (let c = 0; c < 8; c++)
        this.bichos.push({ x: 40 + c * 23, y: 34 + f * 18, t: f === 0 ? 0 : f < 3 ? 1 : 2, vivo: true, pica: -1, px: 0, py: 0 })
    this.muros = Array.from({ length: 48 }, (_, i) => (i % 12 === 9 || i % 12 === 10 ? 0 : 2))
  }
  /** Posición actual, en formación o en picado. */
  donde(b: Bicho): [number, number] {
    return b.pica >= 0 ? [b.px, b.py] : [b.x + this.ox, b.y + this.oy]
  }
  paso(dt: number, m: Mando) {
    this.t += dt
    this.x = Math.max(12, Math.min(W - 12, this.x + m.x * 130 * dt))
    this.espera -= dt
    this.inmune -= dt
    if (m.a && this.espera <= 0) {
      this.balas.push({ x: this.x, y: H - 32, vx: 0, vy: -260 })
      this.espera = 0.34
      this.ruido.push('pip')
    }
    const vivos = this.bichos.filter(b => b.vivo),
      v = (14 + this.nivel * 5) * (1 + (1 - vivos.length / this.bichos.length) * 2.2)
    this.ox += this.dir * v * dt
    let min = 1e9,
      max = -1e9
    for (const b of vivos)
      if (b.pica < 0) {
        min = Math.min(min, b.x + this.ox)
        max = Math.max(max, b.x + this.ox)
      }
    if ((min < 12 && this.dir < 0) || (max > W - 12 && this.dir > 0)) {
      this.dir *= -1
      this.oy += 7
    }
    // picados y disparos enemigos
    if (vivos.length && this.azar() < dt * (0.18 + this.nivel * 0.08)) {
      const b = vivos[Math.floor(this.azar() * vivos.length)]
      if (b.pica < 0) {
        ;[b.px, b.py] = this.donde(b)
        b.pica = 0
      }
    }
    if (vivos.length && this.azar() < dt * (0.5 + this.nivel * 0.16)) {
      const [x, y] = this.donde(vivos[Math.floor(this.azar() * vivos.length)])
      if (y < H - 90) this.fuego.push({ x, y, vx: 0, vy: 85 + this.nivel * 7 })
    }
    for (const b of vivos) {
      if (b.pica >= 0) {
        b.pica += dt
        b.py += (64 + this.nivel * 6) * dt
        b.px += Math.sin(b.pica * 3.2) * 70 * dt + Math.sign(this.x - b.px) * 14 * dt
        if (b.py > H + 10) {
          b.pica = -1
        }
      }
      const [x, y] = this.donde(b)
      if (Math.abs(x - this.x) < 13 && Math.abs(y - (H - 24)) < 11) {
        b.vivo = false
        this.golpe()
      } else if (b.pica < 0 && y > H - 62) {
        this.vidas = 0
        this.fin = true
        this.ruido.push('fail')
      }
    }
    for (const q of this.balas) {
      q.y += q.vy * dt
      if (this.muro(q)) q.y = -99
      for (const b of this.bichos)
        if (b.vivo) {
          const [x, y] = this.donde(b)
          if (Math.abs(q.x - x) < 9 && Math.abs(q.y - y) < 8) {
            b.vivo = false
            this.puntos += VALOR[b.t] * (b.pica >= 0 ? 2 : 1)
            this.revienta(x, y)
            q.y = -99
            this.ruido.push('golpe')
            break
          }
        }
    }
    for (const q of this.fuego) {
      q.y += q.vy * dt
      if (this.muro(q)) q.y = H + 99
      else if (Math.abs(q.x - this.x) < 9 && Math.abs(q.y - (H - 24)) < 8) {
        q.y = H + 99
        this.golpe()
      }
    }
    this.balas = this.balas.filter(q => q.y > -8)
    this.fuego = this.fuego.filter(q => q.y < H + 8)
    for (const c of this.chispas) {
      c.x += c.vx * dt
      c.y += c.vy * dt
      c.t -= dt
    }
    this.chispas = this.chispas.filter(c => c.t > 0)
    if (!this.fin && !this.bichos.some(b => b.vivo)) {
      this.puntos += 50 * this.nivel
      this.nivel++
      this.ruido.push('win')
      this.oleada()
    }
  }
  private muro(q: Bala) {
    if (q.y < H - 62 || q.y > H - 46) return false
    for (let k = 0; k < 4; k++) {
      const x0 = 24 + k * 54,
        i = Math.floor((q.x - x0) / 5),
        j = Math.floor((q.y - (H - 62)) / 8)
      if (i < 0 || i > 5 || j < 0 || j > 1) continue
      const n = k * 12 + j * 6 + i
      if (this.muros[n] > 0) {
        this.muros[n]--
        return true
      }
    }
    return false
  }
  private golpe() {
    if (this.inmune > 0) return
    this.vidas--
    this.inmune = 1.8
    this.revienta(this.x, H - 24)
    this.ruido.push('crash')
    if (this.vidas <= 0) this.fin = true
  }
  private revienta(x: number, y: number) {
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7,
        v = 30 + this.azar() * 50
      this.chispas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.45 })
    }
  }
  pinta(c: CanvasRenderingContext2D) {
    const A = (this.arte ??= [
      pixel(
        [
          '...a....a...',
          '....a..a....',
          '...bbbbbb...',
          '..bbwbbwbb..',
          'c.bbbbbbbb.c',
          'cc.bbbbbb.cc',
          '.cc.yyyy.cc.',
          '....yyyy....',
          '.....yy.....',
        ],
        { a: '#ff8a75', b: '#e0457b', w: '#fff', c: '#ffc7da', y: '#fff27a' },
      ),
      pixel(
        [
          'a..........a',
          '.a..bbbb..a.',
          '...bbbbbb...',
          'cc.bwbbwb.cc',
          '.cccbbbbccc.',
          '..c.bbbb.c..',
          '....yyyy....',
          '....yyyy....',
          '.....yy.....',
        ],
        { a: '#7ad0ff', b: '#3f7ff0', w: '#fff', c: '#bfe0ff', y: '#d8ff7a' },
      ),
      pixel(
        [
          '............',
          '....bbbb....',
          '..bbbbbbbb..',
          '.bbwbbbbwbb.',
          '.bbbbbbbbbb.',
          '..b.yyyy.b..',
          '.b..yyyy..b.',
          '.....yy.....',
          '............',
        ],
        { b: '#45b88a', w: '#fff', y: '#ffe27a' },
      ),
      pixel(
        [
          '......r......',
          '......w......',
          '.....www.....',
          '.....wbw.....',
          '....wwbww....',
          '.y..wwwww..y.',
          '.w.wwwwwww.w.',
          '.wwwwrwrwwww.',
          'wwww.rwr.wwww',
          'ww...o.o...ww',
        ],
        { r: '#ff5b4a', w: '#f2f6f8', b: '#4aa3ff', y: '#f4b730', o: '#ff9d3a' },
      ),
    ])
    c.imageSmoothingEnabled = false
    c.fillStyle = '#0a0f2c'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 46; i++) {
      const v = 6 + (i % 3) * 9
      c.fillStyle = ['#46538f', '#8b98d6', '#fff'][i % 3]
      c.fillRect((i * 53) % W, (i * 97 + this.t * v) % H, 1 + (i % 9 === 0 ? 1 : 0), 1)
    }
    this.muros.forEach((n, i) => {
      if (n) {
        c.fillStyle = n > 1 ? '#c98a5a' : '#80553a'
        c.fillRect(24 + Math.floor(i / 12) * 54 + (i % 6) * 5, H - 62 + (Math.floor(i / 6) % 2) * 8, 4.5, 7.5)
      }
    })
    for (const b of this.bichos)
      if (b.vivo) {
        const [x, y] = this.donde(b),
          s = 1.35,
          a = A[b.t],
          w = a.width * s,
          h = a.height * s
        c.drawImage(a, Math.round(x - w / 2), Math.round(y - h / 2 + Math.sin(this.t * 6 + b.x) * 1), w, h)
      }
    if (!this.fin && (this.inmune <= 0 || Math.floor(this.t * 12) % 2)) {
      const a = A[3]
      c.drawImage(a, Math.round(this.x - 10), H - 33, 20, 16)
    }
    c.fillStyle = '#fff27a'
    for (const q of this.balas) c.fillRect(q.x - 1, q.y - 4, 2, 7)
    c.fillStyle = '#ff6b8a'
    for (const q of this.fuego) c.fillRect(q.x - 1.5, q.y - 3, 3, 6)
    for (const q of this.chispas) {
      c.fillStyle = q.t > 0.25 ? '#fff' : '#ff9d3a'
      c.fillRect(q.x - 1, q.y - 1, 2, 2)
    }
    if (this.fin) rotulo(c, 'Fin de la partida')
  }
}
export function rotulo(c: CanvasRenderingContext2D, t: string) {
  c.fillStyle = 'rgba(8,12,34,.75)'
  c.fillRect(0, H / 2 - 22, W, 44)
  c.fillStyle = '#fff'
  c.font = "400 18px 'Bowlby One',sans-serif"
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(t, W / 2, H / 2)
}
