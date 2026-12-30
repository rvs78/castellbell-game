/** Bingo de 90 bolas: reglas puras. El jugador es el cartón 0; los demás, sus rivales. */
export type Carton = number[][]
export type Premio = 'linea' | 'bingo'
export const BOLAS = 90,
  RIVALES = 5,
  PRECIOS = [2, 5],
  /** Parte de lo recaudado que se lleva cada premio. */ REPARTO: Record<Premio, number> = { linea: 0.2, bingo: 0.6 }

function baraja<T>(L: T[], azar: () => number) {
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1))
    ;[L[i], L[j]] = [L[j], L[i]]
  }
  return L
}
/** Tres filas de nueve casillas con cinco números cada una; 0 es una casilla vacía. */
export function carton(azar: () => number): Carton {
  for (;;) {
    const C: Carton = [0, 1, 2].map(() => Array(9).fill(0)),
      cuantos = Array(9).fill(1)
    for (let k = 0; k < 6;) {
      const c = Math.floor(azar() * 9)
      if (cuantos[c] < 3) {
        cuantos[c]++
        k++
      }
    }
    const quedan = [5, 5, 5]
    // primero las columnas llenas, que son las que menos eligen
    const orden = baraja([0, 1, 2, 3, 4, 5, 6, 7, 8], azar).sort((a, b) => cuantos[b] - cuantos[a])
    let vale = true
    for (const c of orden) {
      const filas = baraja([0, 1, 2], azar)
        .sort((a, b) => quedan[b] - quedan[a])
        .slice(0, cuantos[c])
        .sort((a, b) => a - b)
      if (filas.some(f => !quedan[f])) {
        vale = false
        break
      }
      const de = c * 10 || 1,
        a = c === 8 ? 90 : c * 10 + 9,
        N = baraja(
          Array.from({ length: a - de + 1 }, (_, i) => de + i),
          azar,
        )
          .slice(0, filas.length)
          .sort((x, y) => x - y)
      filas.forEach((f, i) => {
        C[f][c] = N[i]
        quedan[f]--
      })
    }
    if (vale) return C
  }
}
export const numeros = (c: Carton) => c.flat().filter(Boolean)
/** Filas con los cinco números cantados. */
export const lineas = (c: Carton, fuera: Set<number>) => c.map((f, i) => (f.every(n => !n || fuera.has(n)) ? i : -1)).filter(i => i >= 0)
export const lleno = (c: Carton, fuera: Set<number>) => numeros(c).every(n => fuera.has(n))
/** Cuántos le faltan para el bingo. */
export const restan = (c: Carton, fuera: Set<number>) => numeros(c).filter(n => !fuera.has(n)).length

export class Bingo {
  readonly cartones: Carton[]
  readonly bolas: number[]
  readonly fuera = new Set<number>()
  readonly tachados = new Set<number>()
  /** Premio en juego: primero la línea y después el bingo. */ busca: Premio | null = 'linea'
  private n = 0
  /** El jugador ha cantado el premio en juego con esta bola en la mesa. */ private canta = false
  constructor(
    readonly precio: number,
    azar: () => number,
    cartones?: Carton[],
    bolas?: number[],
  ) {
    this.cartones = cartones ?? Array.from({ length: RIVALES + 1 }, () => carton(azar))
    this.bolas =
      bolas ??
      baraja(
        Array.from({ length: BOLAS }, (_, i) => i + 1),
        azar,
      )
  }
  get recaudado() {
    return this.precio * this.cartones.length
  }
  premio(p: Premio) {
    return Math.round(this.recaudado * REPARTO[p] * 100) / 100
  }
  get ultima() {
    return this.bolas[this.n - 1] ?? 0
  }
  get salidas() {
    return this.bolas.slice(0, this.n)
  }
  saca() {
    const b = this.bolas[this.n]
    if (!b || !this.busca) return 0
    this.n++
    this.fuera.add(b)
    return b
  }
  /** Tacha un número del cartón propio; solo si ya ha salido. */
  tacha(n: number) {
    if (!this.fuera.has(n) || !numeros(this.cartones[0]).includes(n)) return false
    this.tachados.add(n)
    return true
  }
  completa(k: number, p: Premio) {
    return p === 'linea' ? lineas(this.cartones[k], this.fuera).length > 0 : lleno(this.cartones[k], this.fuera)
  }
  /** El jugador canta. Falso si no lo tiene o si ese premio ya no está en juego. */
  cantar(p: Premio) {
    if (p !== this.busca || !this.completa(0, p)) return false
    return (this.canta = true)
  }
  /** Reparte el premio en juego entre quienes lo han cantado con la bola actual; null si nadie lo ha hecho. */
  reparte(): { premio: Premio; ganan: number[]; cada: number } | null {
    const p = this.busca
    if (!p) return null
    const ganan = this.cartones.map((_, k) => k).filter(k => (k ? this.completa(k, p) : this.canta))
    if (!ganan.length) return null
    this.canta = false
    this.busca = p === 'linea' ? 'bingo' : null
    return { premio: p, ganan, cada: Math.floor((this.premio(p) * 100) / ganan.length) / 100 }
  }
}

const HASTA30 =
    'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(
      ' ',
    ),
  DECENAS = 'treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' '),
  /** Apodos de toda la vida. */
  APODO: Record<number, string> = { 15: 'La niña bonita', 22: 'Los dos patitos', 33: 'La edad de Cristo', 90: 'El abuelo' }
export const enLetra = (n: number) => (n < 30 ? HASTA30[n] : DECENAS[Math.floor(n / 10) - 3] + (n % 10 ? ` y ${HASTA30[n % 10]}` : ''))
/** Cómo se canta un número. */
export const cantado = (n: number) => {
  const t = enLetra(n)
  return `¡${t[0].toUpperCase()}${t.slice(1)}!${APODO[n] ? ` ${APODO[n]}.` : ''}`
}
/** Frases de quien canta los números. */
export const FRASES = {
  empieza: '¿Todos con cartón? Pues empezamos.',
  linea: '¡Han cantado línea! Seguimos para bingo.',
  bingo: '¡Han cantado bingo! Se acabó la partida.',
  falso: 'Repasa el cartón, corazón, que todavía no lo tienes.',
}
/** Lo que gritan los jugadores. */
export const GRITO: Record<Premio, string> = { linea: '¡Línea!', bingo: '¡Bingo!' }
