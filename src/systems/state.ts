/** Estado de la partida y reglas puras (sin gráficos): fáciles de probar. */
import { AVISO, MARGEN, olvida } from './busqueda'
import type { Copas } from './copas'
import type { Look } from '../player/avatar'
import { consume, desgasta } from './vital'
import type { Pesca } from './pescar'
import { anota, perdona, type Falta, type Faltas } from './ley'

export type EventType =
  | 'visit'
  | 'enter'
  | 'buy'
  | 'talk'
  | 'swim'
  | 'sneak'
  | 'drive'
  | 'repair'
  | 'job'
  | 'fine'
  | 'busted'
  | 'card'
  | 'fish'
  | 'petanca'
  | 'knock'
  | 'train'
  | 'dance'
  | 'deliver'
  | 'sit'
  | 'slot'
  | 'arcade'
  | 'padel'
  | 'hito'
  | 'bus'
  | 'partido'
  | 'pintada'
  | 'encargo'
export interface GameEvent {
  type: EventType
  id?: string
  n?: number
}
export interface MissionStep {
  text: string
  on: EventType
  id?: string
  count?: number
}
export interface Mission {
  id: string
  title: string
  steps: MissionStep[]
  reward: number
  next?: string
}
export interface Save {
  v: 1
  /** Cuándo se guardó por última vez, en milisegundos. */ guardada?: number
  look: Look
  money: number
  fines: number
  wanted: number
  heat: number
  drunk: number
  hour: number
  day: number
  cards: string[]
  visited: string[]
  bag: Record<string, number>
  stats: Record<string, number>
  mission: { id: string; step: number; n: number } | null
  done: string[]
  pos: [number, number, number]
  car: { id: string; color: string; health: number; fuel: number } | null
  quality: number
  /** De 0 a 100; 100 es saciado y descansado. */ hambre: number
  energia: number
  volume: { music: number; fx: number; voz?: number }
  /** Emisora (-1, apagada), vista desde la cabina y hallazgo del coche escondido. */
  ruta?: { etapa: number; segundos: number; salud: number; vidas: number; secretos: string[]; activa: boolean }
  /** Robos, choques y atropellos recientes, en segundos de juego. */
  faltas?: Faltas
  /** Munición de cada arma encontrada, objeto en la mano, hallazgos (día) y pesca. */
  armas?: Record<string, number>
  mano?: string | null
  botin?: Record<string, number>
  pesca?: Pesca
  /** Alcohol reciente, efecto reducido y récords de los minijuegos. */
  copas?: Copas
  suave?: boolean
  /** Sin desenfoque al conducir. Las partidas antiguas no lo traen: queda puesto. */ nitido?: boolean
  record?: Record<string, number>
  /** Escala de dinero conseguida, avisos dados, ropa comprada y dónde quedó el helicóptero (x, z, rumbo). */
  /** Paredes pintadas seguidas sin detención, dibujos (imagen reducida) y si ya se cobró el reto. */
  racha?: string[]
  pintadas?: Record<string, string>
  muralista?: boolean
  /** Encargos de vecinos, final visto, final secreto y armadura. */
  encargos?: { hechos: string[]; activo: { id: string; n: number; extra: number } | null; ofrecidos: string[] }
  fin?: boolean
  truco?: boolean
  armadura?: boolean
  hitos?: string[]
  avisos?: string[]
  ropero?: string[]
  heli?: [number, number, number]
  radio?: number
  dentro?: boolean
  tesoro?: boolean
  /** Moto, bicicleta o patinete propio. */
  dos?: { id: string; color: string; health: number; fuel: number } | null
}
export const newSave = (look: Look): Save => ({
  v: 1,
  look,
  money: 100,
  fines: 0,
  wanted: 0,
  heat: 0,
  drunk: 0,
  hour: 10,
  day: 1,
  cards: [],
  visited: [],
  bag: {},
  stats: {},
  mission: null,
  done: [],
  pos: [0, 0, 0],
  car: null,
  quality: -1,
  hambre: 100,
  energia: 100,
  volume: { music: 0.6, fx: 0.8 },
})
const KEY = 'castellbell.v1'
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export class State {
  listeners: ((e: GameEvent) => void)[] = []
  missions = new Map<string, Mission>()
  onMission: (m: Mission, step: number, finished: boolean) => void = () => {}
  constructor(
    public d: Save,
    private store?: Store,
  ) {}
  static load(store?: Store): Save | null {
    try {
      const d = JSON.parse(store?.getItem(KEY) ?? 'null')
      return d?.v === 1 ? { ...newSave(d.look), ...d } : null
    } catch {
      return null
    }
  }
  /** Guarda la partida y dice si ha podido: el navegador puede tener el almacenamiento lleno o bloqueado. */
  save() {
    if (!this.store || this.borrada) return false
    try {
      this.d.guardada = Date.now()
      this.store.setItem(KEY, JSON.stringify(this.d))
      return true
    } catch {
      return false
    }
  }
  /** Tras finalizarla, el guardado automático no puede resucitarla. */
  private borrada = false
  reset() {
    this.borrada = true
    this.store?.removeItem(KEY)
  }
  get canPay() {
    return (n: number) => this.d.money >= n
  }
  pay(n: number) {
    if (this.d.money < n) return false
    this.d.money = Math.round((this.d.money - n) * 100) / 100
    return true
  }
  earn(n: number) {
    this.d.money = Math.round((this.d.money + n) * 100) / 100
  }
  addWanted(n: number) {
    if (this.d.hitos?.includes('alcaldia')) return
    this.d.heat = Math.min(5, this.d.heat + n)
    this.sin = Math.min(this.sin, -AVISO)
    this.d.wanted = Math.min(5, Math.max(this.d.wanted, Math.ceil(this.d.heat - 1e-6)))
  }
  /** Robo o choque: solo trae estrellas al repetirlo (ley.ts). */
  falta(k: Falta) {
    const r = anota(this.d, k)
    if (r.salta) this.addWanted(1)
    return r
  }
  /** Multa sin persecución: se acumula en el Ajuntament. */
  multa(n: number) {
    this.d.fines += n
  }
  /** Segundos que llevas sin que te vean; negativo mientras la policía va de camino. */ sin = 0
  get escondido() {
    return this.d.wanted > 0 && this.sin > MARGEN
  }
  /** La policía se olvida poco a poco de ti; escondido, mucho antes. */
  cool(dt: number, seen: boolean) {
    if (!this.d.wanted) return
    this.sin = olvida(this.d, dt, seen, this.sin)
    if (!this.d.wanted) perdona(this.d)
  }
  /** Multa al ser detenido: se paga en el acto o queda pendiente en el Ajuntament. */
  bust() {
    const f = [0, 20, 50, 100, 160, 240][this.d.wanted] || 20
    this.d.wanted = 0
    this.d.heat = 0
    this.d.racha = []
    perdona(this.d)
    const paid = this.pay(f)
    if (!paid) this.d.fines += f
    this.emit({ type: 'busted' })
    return { fine: f, paid }
  }
  payFines() {
    const f = this.d.fines
    if (!f || !this.pay(f)) return false
    this.d.fines = 0
    this.emit({ type: 'fine' })
    return true
  }
  drink(n: number) {
    this.d.drunk = Math.min(1, this.d.drunk + n)
  }
  /** Come o bebe: devuelve falso si no es comestible. */
  consume(id: string) {
    return consume(this.d, id, this.d.drunk > 0.35)
  }
  tick(dt: number, corre = false) {
    desgasta(this.d, dt, corre)
    this.d.hour += dt / 60
    if (this.d.hour >= 24) {
      this.d.hour -= 24
      this.d.day++
    }
    this.d.drunk = Math.max(0, this.d.drunk - dt / 150)
  }
  add(item: string, n = 1) {
    this.d.bag[item] = (this.d.bag[item] ?? 0) + n
    if (this.d.bag[item] <= 0) delete this.d.bag[item]
  }
  emit(e: GameEvent) {
    this.d.stats[e.type] = (this.d.stats[e.type] ?? 0) + (e.n ?? 1)
    if (e.type === 'visit' && e.id && !this.d.visited.includes(e.id)) this.d.visited.push(e.id)
    for (const l of this.listeners) l(e)
    const q = this.d.mission,
      m = q && this.missions.get(q.id)
    if (!q || !m) return
    const s = m.steps[q.step]
    if (s.on !== e.type || (s.id && s.id !== e.id)) return
    q.n += e.n ?? 1
    if (q.n < (s.count ?? 1)) return this.onMission(m, q.step, false)
    q.step++
    q.n = 0
    if (q.step >= m.steps.length) {
      this.earn(m.reward)
      this.d.done.push(m.id)
      this.d.mission = null
      this.onMission(m, q.step, true)
      if (m.next) this.start(m.next)
    } else this.onMission(m, q.step, false)
  }
  start(id: string) {
    const m = this.missions.get(id)
    if (!m) return
    this.d.mission = { id, step: 0, n: 0 }
    this.onMission(m, 0, false)
  }
}
export const repairCost = (health: number) => Math.ceil((100 - health) * 0.6)
export const fuelCost = (fuel: number) => Math.ceil((60 - fuel) * 0.55)
/** Fiesta mayor: viernes y sábados por la noche (el día 1 es viernes). */
export const isFesta = (day: number, hour: number) => {
  const w = (day - 1) % 7
  return (w < 2 && hour >= 20) || (w > 0 && w < 3 && hour < 2)
}
export const WEEK = ['viernes', 'sábado', 'domingo', 'lunes', 'martes', 'miércoles', 'jueves']
export const poolOpen = (h: number) => h >= 10 && h < 20
export function jobPay(dist: number, timeLeft: number, damage: number) {
  return Math.max(5, Math.round(8 + dist * 0.022 + Math.max(0, timeLeft) * 0.08 - damage * 0.15))
}
