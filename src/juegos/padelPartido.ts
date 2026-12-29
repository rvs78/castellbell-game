/** Partido de pádel por parejas, sin gráficos: saque, turnos, compañeros, rivales y marcador. */
import { ALCANCE, ANCHO, cita, golpe, LARGO, Marcador, vuela, type Bola, type Lado } from './padelReglas'
import { vaiven, type Mando } from './marco'

export interface Nivel {
  t: string
  sub: string
  premio: number
  /** Metros por segundo. */ vel: number
  /** Golpes que se van fuera o a la red. */ error: number
  /** Bolas a las que llega tarde. */ falla: number
  /** Cuántas veces busca el hueco. */ punta: number
  /** Sube a la red a volear. */ sube: boolean
}
export const NIVELES: Nivel[] = [
  { t: 'Nivel domingo', sub: 'Bolas blandas y desde el fondo', premio: 12, vel: 3.5, error: 0.15, falla: 0.2, punta: 0.2, sube: false },
  { t: 'Nivel club', sub: 'Suben a la red y buscan el hueco', premio: 20, vel: 4.2, error: 0.09, falla: 0.11, punta: 0.5, sube: true },
  {
    t: 'Nivel campeonato',
    sub: 'Pocas concesiones y mucho remate',
    premio: 40,
    vel: 4.9,
    error: 0.065,
    falla: 0.08,
    punta: 0.8,
    sube: true,
  },
]
const PAREJA = { vel: 4.1, error: 0.09, falla: 0.12, punta: 0.45, sube: true }
export const NOMBRES = ['Tú', 'Nora', 'Laia', 'Arnau']
export interface Jugador {
  lado: Lado
  /** Mitad que cubre: signo de z. */ mitad: number
  x: number
  z: number
  v: number
  /** Segundos que le quedan al gesto del golpe. */ brazo: number
  falla: boolean
  n: { vel: number; error: number; falla: number; punta: number; sube: boolean }
}
/** Hueco entre los dos jugadores de un lado: la z más alejada de ambos. */
export const hueco = (a: number, b: number) =>
  [-3.9, -2, 0, 2, 3.9].reduce(
    (m, z) => (Math.min(Math.abs(z - a), Math.abs(z - b)) > Math.min(Math.abs(m - a), Math.abs(m - b)) ? z : m),
    0,
  )

export class Partido {
  b: Bola = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, de: -1, botes: 0 }
  J: Jugador[]
  /** Dos juegos: unos cuatro minutos. */ K = new Marcador(2)
  fase: 'saque' | 'vuelo' | 'pausa' | 'fin' = 'saque'
  /** Quién saca, de 0 a 3. */ quien = 0
  /** A quién le toca responder. */ turno = -1
  /** Dónde esperar la bola si es tuya. */ aro: { x: number; z: number; t: number } | null = null
  /** Fuerza del saque; -1 sin cargar. */ carga = -1
  f = 0
  aviso = ''
  /** Sonidos y gestos pendientes. */ pasa: ('golpe' | 'bote' | 'mio' | 'suyo' | 'remate')[] = []
  /** Golpes seguidos del peloteo. */ golpes = 0
  mejor = 0
  private primero = true
  private t = 0
  private swing = 0
  private globo = false
  private juegos = 0
  /** Lado que lleva la iniciativa: sube a la red. */ private ataca: Lado = -1
  constructor(
    public nivel: Nivel,
    public practica = false,
    private r: () => number = Math.random,
  ) {
    this.J = [
      [-1, 1, PAREJA],
      [-1, -1, PAREJA],
      [1, -1, nivel],
      [1, 1, nivel],
    ].map(([lado, mitad, n]) => ({
      lado: lado as Lado,
      mitad: mitad as number,
      x: (lado as number) * 6.5,
      z: (mitad as number) * 2.4,
      v: 0,
      brazo: 0,
      falla: false,
      n: n as Jugador['n'],
    }))
    this.prepara()
  }
  /** Lado de la pista desde el que se saca: signo de z. */
  get banda() {
    return ((this.K.p[0] + this.K.p[1]) % 2 ? -1 : 1) * (this.J[this.quien].lado < 0 ? 1 : -1)
  }
  private prepara() {
    // el saque rota entre los cuatro: tú, rival, tu pareja y el otro rival
    this.quien = this.practica ? 0 : [0, 2, 1, 3][this.juegos % 4]
    this.fase = 'saque'
    this.t = 1.1
    this.carga = -1
    this.f = this.swing = 0
    this.turno = -1
    this.aro = null
    if (!this.quien) this.aviso = this.primero ? 'Tu saque: apunta y mantén «Sacar»' : 'Segundo saque: más suave'
    else this.aviso = `Saca ${NOMBRES[this.quien]}`
  }
  private anda(q: Jugador, x: number, z: number, vel: number, dt: number) {
    const dx = x - q.x,
      dz = z - q.z,
      l = Math.hypot(dx, dz),
      p = Math.min(l, vel * dt)
    if (l > 0.02) {
      q.x += (dx / l) * p
      q.z += (dz / l) * p
    }
    q.v = l > 0.12 ? vel : 0
    return l
  }
  /** Sitio de cada cual al empezar el punto. */
  private sitio(i: number): [number, number] {
    const q = this.J[i],
      s = this.J[this.quien],
      B = this.banda
    if (i === this.quien) return [q.lado * 7.7, B * 1.7]
    if (q.lado === s.lado) return [q.lado * 2.8, -B * 2.5]
    // resta quien cubre el cuadro cruzado
    return q.mitad === -B ? [q.lado * 8, q.mitad * 2.6] : [q.lado * 5, q.mitad * 2.4]
  }
  /** Tras cada golpe: a quién le toca del otro lado. */
  private reparte(dificil: number) {
    const q = { ...this.b }
    for (let t = 0; t < 4 && !q.botes; t += 1 / 60) if (vuela(q, 1 / 60)) break
    const L = -this.b.de
    this.turno = this.J.findIndex(j => j.lado === L && j.mitad === (Math.sign(q.z) || 1))
    const j = this.J[this.turno]
    j.falla = this.r() < j.n.falla + dificil
  }
  private pega(i: number, tx: number, tz: number, T: number, dificil: number) {
    const q = this.J[i]
    golpe(this.b, q.lado, q.lado * -tx, tz, T)
    q.brazo = 0.35
    this.golpes++
    this.mejor = Math.max(this.mejor, this.golpes)
    this.pasa.push(T < 0.7 ? 'remate' : 'golpe')
    this.reparte(dificil)
  }
  private saca(i: number, tx: number, tz: number, T: number) {
    const B = this.banda
    this.golpes = 0
    this.pega(i, tx, tz, T, 0)
    this.b.cruz = -B
    this.fase = 'vuelo'
    this.aviso = ''
    this.ataca = this.J[i].lado
  }
  /** Golpe de quien maneja el juego. */
  private ia(i: number) {
    const q = this.J[i],
      b = this.b,
      r = this.r,
      [c, d] = this.J.filter(j => j.lado !== q.lado),
      alta = b.y > 1.75 && Math.abs(b.x) < 6,
      cerca = Math.abs(c.x) < 4.5 && Math.abs(d.x) < 4.5,
      lob = !alta && r() < (cerca ? 0.42 : 0.1),
      z = r() < q.n.punta ? hueco(c.z, d.z) : (r() - 0.5) * 7
    this.ataca = lob || alta || Math.abs(q.x) < 5 ? q.lado : (-q.lado as Lado)
    this.pega(
      i,
      lob ? 8.5 : alta ? 6 : 5.4 + r() * 2.8,
      Math.max(-4.3, Math.min(4.3, z + (r() - 0.5) * 1.2)),
      lob ? 1.9 : alta ? 0.64 : b.botes ? 1.08 : 0.86,
      alta ? 0.22 : b.botes ? 0 : 0.08,
    )
    // error no forzado: a la red o directa al cristal
    if (r() < q.n.error) {
      if (r() < 0.6) b.vy *= 0.5
      else b.vx *= 1.6
    }
  }
  /** Golpe de quien juega: volea, remate, globo, dejada o fondo según la bola y la palanca. */
  private mio(m: Mando) {
    const q = this.J[0],
      b = this.b,
      r = this.r,
      [c, d] = this.J.filter(j => j.lado > 0),
      lejos = Math.hypot(b.x - q.x, b.z - q.z) / ALCANCE,
      // cuanto más estirado se golpea, menos precisión
      ruido = 0.5 + lejos * lejos * 2.2,
      remate = !this.globo && b.y > 1.75,
      volea = !b.botes,
      corta = !remate && !this.globo && m.y < -0.4,
      z = Math.abs(m.x) > 0.2 ? m.x * 4 : hueco(c.z, d.z) * 0.8
    this.aviso = this.globo ? 'Globo' : remate ? '¡Remate!' : corta ? 'Dejada' : volea ? 'Volea' : ''
    this.ataca = -1
    this.pega(
      0,
      this.globo ? 8.5 : remate ? 6.2 : corta ? 2.6 : 6.6 + (r() - 0.5) * ruido,
      Math.max(-4.6, Math.min(4.6, z + (r() - 0.5) * ruido)),
      this.globo ? 1.95 : remate ? 0.6 : volea ? 0.84 : corta ? 1.05 : 0.98,
      remate ? 0.34 : corta ? 0.16 : volea ? 0.1 : 0,
    )
    this.swing = 0
  }
  private punto(g: Lado) {
    const b = this.b,
      nuestra = g < 0
    this.aro = null
    this.fase = 'pausa'
    this.t = 1.5
    if (b.falta && this.primero) {
      this.primero = false
      this.t = 0.8
      this.aviso = b.por === 'red' ? 'A la red: segundo saque' : 'Fuera del cuadro: segundo saque'
      return
    }
    const porque = b.falta
      ? 'Doble falta'
      : { red: 'A la red', fuera: 'Directa a la pared', botes: 'Dos botes', x3: '¡Fuera de la pista por arriba!' }[b.por ?? 'botes']
    this.primero = true
    if (this.practica) {
      this.aviso = `${porque}. ${this.golpes} ${this.golpes === 1 ? 'golpe' : 'golpes'}`
      return
    }
    const juego = this.K.punto(g)
    if (juego) this.juegos++
    this.pasa.push(nuestra ? 'mio' : 'suyo')
    this.aviso = `${porque}. ${juego ? (nuestra ? '¡Juego para vosotros!' : 'Juego para los rivales') : nuestra ? 'Punto vuestro' : 'Punto rival'}`
  }
  paso(dt: number, m: Mando) {
    const { J, b } = this
    for (const q of J) q.brazo -= dt
    if (this.fase === 'fin') return
    if (this.fase === 'pausa') {
      for (const q of J) q.v = 0
      if ((this.t -= dt) > 0) return
      if (this.K.gana) {
        this.fase = 'fin'
        return
      }
      this.prepara()
    }
    if (this.fase === 'saque') {
      let lejos = 0
      J.forEach((q, i) => (lejos = Math.max(lejos, this.anda(q, ...this.sitio(i), 5, dt))))
      const s = J[this.quien]
      Object.assign(b, { x: s.x - s.lado * 0.45, y: 0.95, z: s.z + 0.35 * -s.lado, vx: 0, vy: 0, vz: 0, botes: 0 })
      if (lejos > 0.3) return
      const B = this.banda
      if (this.quien) {
        if ((this.t -= dt) > 0) return
        const mal = this.r() < (this.primero ? 0.12 : 0.02)
        this.saca(this.quien, mal ? 8 : 4.6 + this.r() * 1.6, -B * (1.2 + this.r() * 2.6), 1.05)
        return
      }
      if (this.carga < 0) {
        if (m.pulsa) this.carga = 0
        return
      }
      this.carga += dt
      if (m.a) {
        this.f = vaiven(this.carga)
        return
      }
      // a más fuerza, más hondo y más rápido; pasada la línea de saque es falta
      const f = this.f
      this.saca(0, 2.6 + f * 5.6, Math.max(-4.7, Math.min(4.7, -B * 2.4 + m.x * 2.2 + (this.r() - 0.5) * 0.6)), 1.2 - f * 0.4)
      return
    }
    // bola en juego
    for (let t = dt; t > 0; t -= 1 / 120) {
      const c = b.botes,
        g = vuela(b, Math.min(t, 1 / 120))
      if (b.botes > c) this.pasa.push('bote')
      if (g) return this.punto(g)
    }
    const yo = J[0],
      l = Math.hypot(m.x, m.y),
      C = this.turno === 0 || (this.turno === 1 && b.de > 0) ? cita(b, -1, yo.x, yo.z, 5.4, yo.x > -5) : null
    this.aro = this.turno === 0 ? C : null
    if (l > 0.15) {
      const v = 5.6 * Math.min(1, l)
      yo.x = Math.max(-LARGO + 0.5, Math.min(-0.7, yo.x + (m.y * v * dt) / Math.max(1, l)))
      yo.z = Math.max(-ANCHO + 0.4, Math.min(ANCHO - 0.4, yo.z + (m.x * v * dt) / Math.max(1, l)))
      yo.v = v
    } else if (this.aro) this.anda(yo, this.aro.x - 0.4, this.aro.z, 3.5, dt)
    else this.vuelve(yo, 2.4, dt)
    if (m.pulsa || m.pulsaB) {
      this.swing = 0.34
      yo.brazo = 0.35
      this.globo = m.pulsaB
    }
    this.swing -= dt
    if (
      this.swing > 0 &&
      b.de > 0 &&
      b.x < 0 &&
      b.y < 2.6 &&
      !b.cruz &&
      Math.hypot(b.x - yo.x, b.z - yo.z) < ALCANCE &&
      (b.botes || b.x > -6)
    )
      this.mio(m)
    for (let i = 1; i < 4; i++) {
      const q = J[i]
      if (this.turno !== i || b.de === q.lado) {
        this.vuelve(q, 3, dt)
        continue
      }
      const R = cita(b, q.lado, q.x, q.z, q.n.vel, q.n.sube && Math.abs(q.x) < 5)
      if (!R) {
        this.vuelve(q, 3, dt)
        continue
      }
      this.anda(q, R.x + q.lado * 0.4, R.z, q.falla ? q.n.vel * 0.45 : q.n.vel, dt)
      if (R.t < 0.05 && Math.sign(b.x) === q.lado && b.y < 2.4 && Math.hypot(b.x - q.x, b.z - q.z) < 1.5) this.ia(i)
    }
  }
  /** Sin bola: a la red si la pareja lleva la iniciativa, al fondo si no. */
  private vuelve(q: Jugador, vel: number, dt: number) {
    this.anda(q, q.lado * (q.n.sube && this.ataca === q.lado ? 3.2 : 6.7), q.mitad * 2.4, vel, dt)
  }
}
