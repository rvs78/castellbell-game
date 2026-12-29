/** Reglas de la tragaperras, sin gráficos: tambores de 16 figuras, premios, retención y avances. Solo dinero del juego. */
export type Figura = 'cereza' | 'limon' | 'campana' | 'estrella' | 'bar' | 'siete'
export const FIGURAS: { id: Figura; t: string; paga: number }[] = [
  { id: 'siete', t: 'sietes', paga: 200 },
  { id: 'bar', t: 'bares', paga: 100 },
  { id: 'estrella', t: 'estrellas', paga: 40 },
  { id: 'campana', t: 'campanas', paga: 20 },
  { id: 'limon', t: 'limones', paga: 10 },
  { id: 'cereza', t: 'cerezas', paga: 6 },
]
const letra: Record<string, Figura> = { c: 'cereza', l: 'limon', k: 'campana', e: 'estrella', b: 'bar', s: 'siete' },
  tira = (t: string) => [...t].map(q => letra[q])
/** Cada tambor lleva 5 cerezas, 4 limones, 3 campanas, 2 estrellas, 1 bar y 1 siete, en otro orden. */
export const TAMBORES = [tira('clkcelcskclbcelk'), tira('lckeclcbklcskecl'), tira('kclecsklcbeclklc')],
  N = 16
/** Veces que paga la apuesta. */
export function paga(L: Figura[]) {
  if (L[0] === L[1] && L[1] === L[2]) return FIGURAS.find(f => f.id === L[0])!.paga
  return L.filter(f => f === 'cereza').length === 2 ? 1 : 0
}
export class Maquina {
  /** Figura de cada tambor en la línea central. */ pos = [0, 5, 9]
  apuesta = 1
  avances = 0
  /** Se puede retener en la próxima tirada. */ ofrece = false
  retiene = [false, false, false]
  constructor(private r: () => number = Math.random) {}
  get linea() {
    return this.pos.map((p, i) => TAMBORES[i][p % N])
  }
  /** Gira los tambores sin retener y devuelve el premio en euros. */
  tira() {
    const antes = this.ofrece
    this.pos = this.pos.map((p, i) => (this.ofrece && this.retiene[i] ? p : Math.floor(this.r() * N)))
    this.retiene = [false, false, false]
    this.ofrece = false
    this.avances = 0
    const v = paga(this.linea)
    if (!v && !antes) {
      const q = this.r()
      if (q < 0.03) this.avances = 1 + Math.floor(this.r() * 2)
      else if (q < 0.08) this.ofrece = true
    }
    return v * this.apuesta
  }
  /** Baja un tambor una figura. Un premio agota los avances. */
  avanza(i: number) {
    if (!this.avances) return 0
    this.avances--
    this.pos[i] = (this.pos[i] + 1) % N
    const v = paga(this.linea)
    if (v) this.avances = 0
    return v * this.apuesta
  }
}
