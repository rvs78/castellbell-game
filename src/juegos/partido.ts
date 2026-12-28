/** Partido de fútbol automático: reglas y movimiento puros, sin dibujo. `u` recorre el largo (±52,5) y `v`, el ancho (±31). */
export const LARGO = 52.5,
  ANCHO = 31,
  PARTE = 75,
  META = 3.66
export interface Jugador {
  e: 0 | 1
  n: number
  u: number
  v: number
  vu: number
  vv: number
  bu: number
  bv: number
  fase: number
  portero: boolean
}
export type Suceso = 'gol' | 'parada' | 'fuera' | 'descanso' | 'final' | 'saque'
const F: [number, number][] = [
  [-49, 0],
  [-36, -20],
  [-39, -7],
  [-39, 7],
  [-36, 20],
  [-19, -21],
  [-22, -6],
  [-22, 7],
  [-19, 21],
  [-5, -7],
  [-4, 8],
]
export class Partido {
  jug: Jugador[] = []
  goles: [number, number] = [0, 0]
  t = 0
  parte = 1
  fin = false
  sucesos: Suceso[] = []
  b = { u: 0, v: 0, h: 0.11, vu: 0, vv: 0, vh: 0 }
  dueno: Jugador | null = null
  private libre = 0
  private piensa = 0
  private pausa = 1.2
  private ultimo: 0 | 1 = 0
  private saca: 0 | 1 = 0
  constructor(
    private r: () => number = Math.random,
    /** Ventaja del equipo local. */ private casa = 0.06,
  ) {
    for (const e of [0, 1] as const)
      F.forEach(([u, v], n) => {
        const s = e ? -1 : 1
        this.jug.push({ e, n, u: u * s, v: v * s, vu: 0, vv: 0, bu: u * s, bv: v * s, fase: this.r() * 6, portero: !n })
      })
    this.centro(0)
  }
  get minuto() {
    return Math.min(this.parte * 45, Math.floor((this.parte - 1) * 45 + (this.t / PARTE) * 45))
  }
  /** Hacia dónde ataca: cambian de campo en el descanso. */
  lado(e: 0 | 1) {
    return (e ? -1 : 1) * (this.parte === 2 ? -1 : 1)
  }
  private centro(e: 0 | 1) {
    for (const j of this.jug) {
      const k = this.parte === 2 ? -1 : 1
      j.u = j.bu * k
      j.v = j.bv * k
      j.vu = j.vv = 0
    }
    this.b = { u: 0, v: 0, h: 0.11, vu: 0, vv: 0, vh: 0 }
    const q = this.jug.find(j => j.e === e && j.n === 9)!
    q.u = -this.lado(e) * 0.8
    q.v = 0
    this.dueno = q
    this.ultimo = e
    this.pausa = 1.4
    this.piensa = 0.5
    this.sucesos.push('saque')
  }
  private da(j: Jugador) {
    this.dueno = j
    this.ultimo = j.e
    this.piensa = 0.35 + this.r() * 0.8
  }
  private chuta(u: number, v: number, f: number, alto: number) {
    const d = this.dueno!,
      l = Math.hypot(u - d.u, v - d.v) || 1
    this.b.vu = ((u - d.u) / l) * f
    this.b.vv = ((v - d.v) / l) * f
    this.b.vh = alto
    this.dueno = null
    this.libre = 0.28
  }
  private decide() {
    const d = this.dueno!,
      L = this.lado(d.e),
      meta = L * LARGO,
      lejos = Math.hypot(meta - d.u, d.v),
      rival = this.jug.filter(j => j.e !== d.e),
      cerca = Math.min(...rival.map(j => Math.hypot(j.u - d.u, j.v - d.v)))
    if (!d.portero && lejos < 30 && this.r() < (30 - lejos) / 18 + 0.22) {
      const err = (this.r() - 0.5) * (4.6 + lejos * 0.24 - (d.e ? 0 : this.casa * 10))
      this.chuta(meta + L * 2, err, 21 + this.r() * 7, 1 + this.r() * 4.4)
      return
    }
    if (cerca < 3.2 || d.portero || this.r() < 0.5) {
      let q: Jugador | null = null,
        bs = -1e9
      for (const j of this.jug)
        if (j.e === d.e && j !== d && !j.portero) {
          const l = Math.hypot(j.u - d.u, j.v - d.v)
          if (l < 5 || l > 38) continue
          const libre = Math.min(...rival.map(o => Math.hypot(o.u - j.u, o.v - j.v))),
            n = (j.u - d.u) * L * 0.8 + Math.min(9, libre) * 1.6 - Math.abs(l - 15) * 0.35 + this.r() * 9
          if (n > bs) {
            bs = n
            q = j
          }
        }
      if (q) {
        const l = Math.hypot(q.u - d.u, q.v - d.v),
          k = l / 17,
          e = 0.06 + (d.e ? 0.012 : 0)
        this.chuta(
          q.u + q.vu * k * 0.8 + (this.r() - 0.5) * l * e * 2,
          q.v + q.vv * k * 0.8 + (this.r() - 0.5) * l * e * 2,
          9 + l * 0.62,
          l > 21 ? 5 : 0.4,
        )
        return
      }
    }
    this.piensa = 0.4 + this.r() * 0.6
  }
  private porteria(e: 0 | 1) {
    this.goles[e]++
    this.sucesos.push('gol')
    this.pausa = 3.2
    this.saca = e ? 0 : 1
    this.dueno = null
    this.b.vu *= 0.1
    this.b.vv *= 0.1
  }
  private esperaSaque = false
  paso(dt: number) {
    if (this.fin) return
    if (this.pausa > 0) {
      this.pausa -= dt
      for (const j of this.jug) {
        j.vu *= 1 - dt * 3
        j.vv *= 1 - dt * 3
      }
      if (this.pausa <= 0 && this.esperaSaque) {
        this.esperaSaque = false
        this.centro(this.saca)
      }
      return
    }
    this.t += dt
    if (this.t >= PARTE) {
      this.t = 0
      if (this.parte === 2) {
        this.t = PARTE
        this.fin = true
        this.sucesos.push('final')
        return
      }
      this.parte = 2
      this.sucesos.push('descanso')
      this.centro(1)
      this.pausa = 2.5
      return
    }
    const b = this.b,
      d = this.dueno,
      orden = [0, 1].map(e =>
        this.jug.filter(j => j.e === e && !j.portero).sort((p, q) => Math.hypot(p.u - b.u, p.v - b.v) - Math.hypot(q.u - b.u, q.v - b.v)),
      )
    for (const j of this.jug) {
      const L = this.lado(j.e),
        k = this.parte === 2 ? -1 : 1
      let tu: number,
        tv: number,
        vel = 6.4
      if (j === d) {
        tu = L * LARGO
        tv = j.v * 0.72
        vel = 7.6
        if (j.portero) {
          tu = j.u
          tv = j.v
        }
      } else if (j.portero) {
        tu = -L * (LARGO - 1.4 - Math.max(0, 1 - Math.hypot(b.u + L * LARGO, b.v) / 60) * 2.2)
        tv = Math.max(-3.2, Math.min(3.2, b.v * 0.22))
        vel = 5.6
      } else {
        const mia = d ? d.e === j.e : this.ultimo === j.e,
          i = orden[j.e].indexOf(j)
        if ((!d && i < 2) || (d && d.e !== j.e && i < 2)) {
          tu = b.u + b.vu * 0.3 - (d ? L * 0.4 : 0)
          tv = b.v + b.vv * 0.3
          vel = 7.7
        } else {
          tu = j.bu * k + b.u * 0.74 + (mia ? 17 : -3) * L
          tv = j.bv * k * (mia ? 1 : 0.78) + b.v * 0.3
          const tope = LARGO - 6
          tu = Math.max(-tope, Math.min(tope, tu))
          vel = 6.4
        }
      }
      const du = tu - j.u,
        dv = tv - j.v,
        l = Math.hypot(du, dv),
        q = l > 0.4 ? Math.min(vel, l * 1.8) / l : 0,
        a = Math.min(1, dt * 4.5)
      j.vu += (du * q - j.vu) * a
      j.vv += (dv * q - j.vv) * a
      j.u += j.vu * dt
      j.v = Math.max(-ANCHO + 0.5, Math.min(ANCHO - 0.5, j.v + j.vv * dt))
      j.fase += Math.hypot(j.vu, j.vv) * dt * 1.55
    }
    for (let i = 0; i < 22; i++)
      for (let k = i + 1; k < 22; k++) {
        const p = this.jug[i],
          q = this.jug[k],
          du = q.u - p.u,
          dv = q.v - p.v,
          l = Math.hypot(du, dv)
        if (l < 0.8 && l > 0) {
          const f = ((0.8 - l) / l) * 0.5
          p.u -= du * f
          p.v -= dv * f
          q.u += du * f
          q.v += dv * f
        }
      }
    if (d) {
      const s = Math.hypot(d.vu, d.vv) || 1,
        a = Math.min(1, dt * 12)
      b.u += (d.u + (d.vu / s) * 0.75 - b.u) * a
      b.v += (d.v + (d.vv / s) * 0.75 - b.v) * a
      b.h = 0.11
      b.vu = d.vu
      b.vv = d.vv
      for (const j of this.jug)
        if (j.e !== d.e && !j.portero && Math.hypot(j.u - d.u, j.v - d.v) < 1.5 && this.r() < dt * (0.42 + (j.e ? 0 : this.casa))) {
          this.da(j)
          return
        }
      if ((this.piensa -= dt) <= 0) this.decide()
      return
    }
    this.libre -= dt
    const u0 = b.u
    b.u += b.vu * dt
    b.v += b.vv * dt
    b.h += b.vh * dt
    b.vh -= 9.8 * dt
    if (b.h < 0.11) {
      b.h = 0.11
      b.vh = Math.abs(b.vh) > 1.2 ? -b.vh * 0.5 : 0
      const k = 1 - dt * 0.75
      b.vu *= k
      b.vv *= k
    }
    if (Math.abs(b.u) >= LARGO && Math.abs(u0) < LARGO) {
      const s = Math.sign(b.u),
        ataca: 0 | 1 = this.lado(0) === s ? 0 : 1,
        arq = this.jug.find(j => j.portero && j.e !== ataca)!
      if (Math.abs(b.v) < META && b.h < 2.44) {
        const alcance = Math.abs(b.v - arq.v),
          f = Math.hypot(b.vu, b.vv)
        if (this.r() < Math.max(0.05, 0.86 - alcance * 0.2 - f * 0.008)) {
          this.sucesos.push('parada')
          b.u = s * (LARGO - 1)
          b.vu = b.vv = b.vh = 0
          arq.u = b.u
          arq.v = b.v
          this.da(arq)
          this.piensa = 1.3
          return
        }
        this.porteria(ataca)
        this.esperaSaque = true
        return
      }
      this.sucesos.push('fuera')
      arq.u = s * (LARGO - 5)
      arq.v = 3
      this.da(arq)
      this.piensa = 1.5
      b.vu = b.vv = 0
      return
    }
    if (Math.abs(b.v) > ANCHO) {
      const e = this.ultimo ? 0 : 1,
        v = Math.sign(b.v) * (ANCHO - 0.3)
      this.sucesos.push('fuera')
      const j = orden[e][0]
      j.u = Math.max(-LARGO + 2, Math.min(LARGO - 2, b.u))
      j.v = v
      b.v = v
      this.da(j)
      this.piensa = 0.9
      return
    }
    if (this.libre <= 0 && b.h < 2) {
      let q: Jugador | null = null,
        c = 1.15
      for (const j of this.jug) {
        const l = Math.hypot(j.u - b.u, j.v - b.v)
        if (l < (j.e === this.ultimo ? c : Math.min(c, 0.8)) && (!j.portero || Math.abs(j.u) > LARGO - 16)) {
          c = l
          q = j
        }
      }
      if (q && this.r() < dt * (Math.hypot(b.vu, b.vv) > 19 ? 6 : 30)) this.da(q)
    }
  }
}
/** Cuotas de la porra: la casa siempre se queda un margen. */
export const CUOTAS = { local: 2, empate: 3, visitante: 3.1 } as const
export type Apuesta = keyof typeof CUOTAS
export const resultado = (g: [number, number]): Apuesta => (g[0] > g[1] ? 'local' : g[0] < g[1] ? 'visitante' : 'empate')
