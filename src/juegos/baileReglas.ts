/** Reglas del baile, sin gráficos: pasos en cuatro direcciones al ritmo de la música. */
import type { Estilo } from '../audio/audio'

export interface Nota {
  /** Momento, en corcheas desde el inicio. */ t: number
  /** 0 izquierda, 1 abajo, 2 arriba, 3 derecha. */ d: number
  /** Sin tocar, acertada o perdida. */ e: 0 | 1 | -1
}
export type Nota1 = 'perfecto' | 'bien' | 'justo'
export const NIVELES: { t: string; sub: string; estilo: Estilo; premio: number; negra: number; corchea: number; doble: number }[] = [
  { t: 'Rumba tranquila', sub: 'Un paso por golpe', estilo: 'rumba', premio: 8, negra: 0.72, corchea: 0, doble: 0 },
  { t: 'Baile de plaza', sub: 'Más rápido y con contratiempos', estilo: 'festa', premio: 15, negra: 0.85, corchea: 0.22, doble: 0 },
  { t: 'Traca final', sub: 'Corcheas y pasos dobles', estilo: 'festa', premio: 25, negra: 0.94, corchea: 0.42, doble: 0.2 },
]
/** Margen en segundos y puntos de cada acierto. */
export const MARGEN: Record<Nota1, [number, number]> = { perfecto: [0.06, 100], bien: [0.11, 65], justo: [0.17, 35] }
export const COMPASES = 18,
  ENTRADA = 16
/** Coreografía: frases de dos compases que se repiten, para que se puedan aprender. */
export function coreografia(n: (typeof NIVELES)[number], r: () => number = Math.random) {
  const frase = () => {
      const F: [number, number][] = []
      let a = -1,
        b = -1
      for (let t = 0; t < 16; t++) {
        if (r() >= (t % 2 ? n.corchea : n.negra)) continue
        let d = Math.floor(r() * 4)
        // ni tres pasos iguales seguidos
        if (d === a && a === b) d = (d + 1 + Math.floor(r() * 3)) % 4
        b = a
        a = d
        F.push([t, d])
        if (t % 4 === 0 && r() < n.doble) F.push([t, 3 - d])
      }
      return F
    },
    A = frase(),
    B = frase(),
    C = frase(),
    L: Nota[] = []
  for (let c = 0; c < COMPASES; c += 2) for (const [t, d] of [A, B, A, C][(c / 2) % 4]) L.push({ t: ENTRADA + c * 8 + t, d, e: 0 })
  return L
}
/** Desfase entre el juego y la música, en segundos: ambos han de estar en el mismo punto del compás. */
export const desfase = (s: number, musica: number, compas: number) => {
  const d = (((musica - s) % compas) + compas) % compas
  return d > compas / 2 ? d - compas : d
}
/** Tras un corte de la música, retrocede lo justo (menos de un compás) para volver a encajar. */
export const encaja = (s: number, musica: number, compas: number) => {
  const d = desfase(s, musica, compas)
  return s + (d > 0 ? d - compas : d)
}
export class Baile {
  notas: Nota[]
  combo = 0
  mejor = 0
  puntos = 0
  cuenta = { perfecto: 0, bien: 0, justo: 0, falla: 0 }
  constructor(
    n: (typeof NIVELES)[number],
    /** Segundos por corchea. */ public corchea: number,
    r?: () => number,
  ) {
    this.notas = coreografia(n, r)
  }
  /** Da por perdidos los pasos que ya han pasado. Devuelve cuántos. */
  pasa(s: number) {
    let n = 0
    for (const q of this.notas)
      if (!q.e && s - q.t * this.corchea > MARGEN.justo[0]) {
        q.e = -1
        this.cuenta.falla++
        this.combo = 0
        n++
      }
    return n
  }
  /** Paso hacia `d` en el segundo `s`. Devuelve el acierto, o `null` si no tocaba. */
  pisa(d: number, s: number): Nota1 | null {
    let m: Nota | null = null
    for (const q of this.notas)
      if (
        !q.e &&
        q.d === d &&
        Math.abs(q.t * this.corchea - s) <= MARGEN.justo[0] &&
        (!m || Math.abs(q.t * this.corchea - s) < Math.abs(m.t * this.corchea - s))
      )
        m = q
    if (!m) {
      this.combo = 0
      return null
    }
    const e = Math.abs(m.t * this.corchea - s),
      k = (Object.keys(MARGEN) as Nota1[]).find(k => e <= MARGEN[k][0] + 1e-9)!
    m.e = 1
    this.cuenta[k]++
    this.puntos += MARGEN[k][1]
    this.mejor = Math.max(this.mejor, ++this.combo)
    return k
  }
  /** Parte del máximo posible, de 0 a 1. */
  get nota() {
    return this.notas.length ? this.puntos / (this.notas.length * 100) : 0
  }
  get estrellas() {
    const n = this.nota
    return n >= 0.85 ? 3 : n >= 0.65 ? 2 : n >= 0.4 ? 1 : 0
  }
  get dura() {
    return (ENTRADA + COMPASES * 8 + 4) * this.corchea
  }
}
