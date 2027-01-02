/** Todo lo que se puede hacer: lugares, interiores, puertas, trabajos, menú y misiones. */
import { eligeIdioma, idioma, LENGUA } from '../places/traduccion'
import { alterna, dentro, EN_IPHONE, NO_DEJA, pantalla } from '../ui/pantalla'
import { CALLE, nombra, rolDe } from '../audio/voces'
import { TARIMA } from '../places/azud'
import { gentio } from '../places/ambiente'
import { salir } from './partida'
import { cuerpo } from './busqueda'
import { avanzar, completar, etapas, iniciar, recoger, ruta, secretos } from './ruta'
import { MODULOS } from './modulos'
import { progreso } from './escala'
import { copa } from './bares'
import { arsenalMenu, atiende, mochila } from './necesidades'
import { COMIDA, descansa } from './vital'
import { dibujo } from '../ui/dibujos'
import { sobre } from '../ui/sobre'
import { firma } from '../ui/estadisticas'
import type { Game } from '../game'
import { Room } from '../places/interior'
import { SQUARES, Seat, pistaCerca } from '../places/exterior'
import { human, quien, type Figure } from '../player/people'
import { maker } from '../player/creator'
import { BIKES, CAR_COLORS, Vehicle, conArticulo, modelo, MODELS } from '../vehicles/vehicle'
import { Place, Door } from '../world/map'
import { repairCost, fuelCost, isFesta, poolOpen, jobPay } from './state'
import {
  MENUS,
  SHOP,
  FAVORES,
  ITEM_NAME,
  CHAT,
  XERRADA,
  enCatalan,
  DOOR,
  OFFICE,
  HERITAGE,
  TRIPS,
  STEP_PLACE,
  DICE,
} from '../places/content'
import { TOPE } from './ley'
import { abierto, falta, queda, reloj, rotulo } from './horario'
import { eur, esc, $, Option } from '../ui/ui'

interface Spot {
  t: string
  p: number
  run: () => unknown
}
interface Stop {
  x: number
  z: number
  name: string
  door?: Door
  need?: string
}
/** Recado de la gente que espera en la puerta de un bar. */
export interface Recado {
  id: string
  quien: string
  cara: string
  titulo: string
  pide: string
  puerta: string
  vuelve?: string
  paradas: number
  distancia: number[]
}
interface Job {
  from: string
  title: string
  stops: Stop[]
  i: number
  left: number
  total: number
  dist: number
  pay?: number
  done: string
  /** Quién espera al final y qué dice. */ vuelve?: { quien: string; voz: string; t: string }
}
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)],
  wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const PRECIO: Record<string, number> = Object.fromEntries(Object.values(SHOP).flatMap(s => s.items.map(i => [i.id, i.price])))
export class Actions {
  wet = false
  damage = 0
  lost = false
  job: Job | null = null
  private spot: Spot | null = null
  private t = 0
  private cart: Record<string, number> = {}
  /** Lo que se ha llevado sin pagar y sigue buscando la policía. */
  private robado: Record<string, number> = {}
  private avisoCierre = false
  private knocked = new Map<Door, number>()
  private busy = false
  /** Puerta del local en el que se está. */ back: { x: number; y: number; z: number; yaw: number } | null = null
  private seat: Seat | null = null
  private inPool = false
  private mm = 0
  private warn = 0
  constructor(private g: Game) {}
  private get s() {
    return this.g.state
  }
  private get ui() {
    return this.g.ui
  }

  update(dt: number, paused: boolean) {
    const g = this.g
    this.musica()
    this.ui.cesta(g.room?.kind === 'shop' ? this.enCesta() : null)
    if (paused) return
    this.cierre()
    for (const m of MODULOS) m.update?.(g, dt)
    if (!this.job && !g.room && g.mode !== 'busy') {
      const aviso = avanzar(this.s, dt)
      if (aviso) {
        this.ui.toast(aviso, 'bad', 4000)
        g.save()
      }
    }
    if (this.job) {
      this.job.left -= dt
      if (this.job.left <= 0 && this.job.total) {
        this.ui.toast('Se ha acabado el tiempo. Encargo perdido', 'bad')
        g.audio.play('fail')
        this.job = null
      }
    }
    if (!g.room) this.pool()
    this.t -= dt
    if (this.t > 0 || g.mode === 'busy') return
    this.t = 0.12
    const l = this.spots().sort((a, b) => b.p - a.p)
    this.spot = l[0] ?? null
    this.ui.action(this.spot ? this.spot.t : null)
  }
  /** Música del sitio: la emisora sin canciones, la fiesta o el hilo musical del local. */
  private musica() {
    const g = this.g
    if (g.fondo) g.audio.band(0.2, g.fondo)
    else if (g.car && g.audio.sesion) g.audio.band(0.5, g.audio.sesion)
    else if (g.room) {
      if (g.room.kind !== 'casa' && g.room.kind !== 'sight')
        g.audio.band(g.room.kind === 'bar' ? 0.32 : 0.26, g.room.kind === 'bar' ? 'ambiente' : 'ascensor')
    } else if (isFesta(this.s.d.day, this.s.d.hour)) {
      const f = SQUARES.festa
      g.audio.band(Math.max(0, 0.9 - Math.hypot(g.x - f.x, g.z - f.z) / 170))
    }
  }
  /** Media hora antes avisan; al cerrar, acompañan a la calle y lo del cesto se queda en la tienda. */
  private cierre() {
    const g = this.g,
      r = g.room,
      { day, hour } = this.s.d
    if (!r || r.kind === 'casa') {
      this.avisoCierre = false
      return
    }
    const q = queda(r.place, day, hour)
    if (q > 0 && q <= 0.5 && !this.avisoCierre) {
      this.avisoCierre = true
      this.ui.toast(`${r.place.name} cierra a las ${reloj(hour + q)}${r.kind === 'shop' ? '. Pasa por caja' : ''}`, '', 4500)
    }
    if (q > 0 || this.busy || g.mode === 'busy') return
    const lleva = r.kind === 'shop' && Object.keys(this.cart).length > 0
    this.ui.toast(`${r.place.name} ha cerrado${lleva ? '. Lo que llevabas en el cesto se queda en la tienda' : ''}`, '', 4500)
    void this.leave()
  }
  /** Ficha de un local cerrado, con la opción de esperar. */
  private async cerrado(p: Place) {
    const d = this.s.d,
      h = falta(p, d.day, d.hour),
      puede = !d.wanted && !this.job,
      i = await this.ui.card(
        `${p.name}: cerrado`,
        rotulo(p),
        puede ? [{ t: `Esperar a que abra`, sub: h >= 1 ? `Faltan ${Math.ceil(h)} horas` : 'Falta menos de una hora' }] : [],
        { close: 'Volver más tarde' },
      )
    if (i !== 0) return
    await this.ui.fade(async () => {
      this.pass(h + 0.01)
      await wait(400)
    })
    this.ui.toast(`Son las ${reloj(d.hour)}. ${p.name} acaba de abrir`, 'good')
    this.g.save()
  }
  /** Sin acción disponible durante un momento: evita que un toque de más haga otra cosa. */
  calla(s: number) {
    this.t = Math.max(this.t, s)
    this.spot = null
    this.ui.action(null)
  }
  /** Vehículo del que se acaba de bajar: no se vuelve a ofrecer hasta apartarse o pasados unos segundos. */
  private bajado: { v: Vehicle; x: number; z: number; t: number } | null = null
  private robados = new WeakSet<Vehicle>()
  dejado(v: Vehicle) {
    this.bajado = { v, x: this.g.x, z: this.g.z, t: this.g.time + 5 }
    this.calla(1.1)
  }
  async fire() {
    if (this.busy || this.ui.open || !this.spot) return
    this.busy = true
    try {
      await this.spot.run()
    } catch (e) {
      // sin esto, un fallo al cargar un minijuego parecía un botón que no hace nada
      console.error(e)
      // con la partida abierta durante una publicación, los archivos antiguos ya no existen
      if (navigator.onLine && /module script|dynamically imported|Importing a module/i.test(String(e))) {
        this.g.save()
        this.ui.toast('Hay una versión nueva del juego. Se guarda la partida y se recarga', '', 4200)
        setTimeout(() => location.reload(), 2400)
      } else this.ui.toast('No se ha podido abrir. Comprueba la conexión y vuelve a intentarlo', 'bad', 4200)
      if (this.g.mode === 'busy' && !this.g.escenario) this.g.mode = 'walk'
    } finally {
      this.busy = false
      this.t = Math.max(0, this.t)
    }
  }

  /** Opciones disponibles aquí y ahora, por prioridad. */
  private spots(): Spot[] {
    const g = this.g,
      o: Spot[] = [],
      add = (t: string, p: number, run: () => unknown) => o.push({ t, p, run }),
      { x, z, y, map } = g,
      j = this.job?.stops[this.job.i]
    if (!g.room && g.mode === 'walk') {
      const r = ruta(this.s),
        e = etapas[r.etapa]
      const cerca = (id: string) => {
        const p = map.place(id)
        return p && Math.abs(p.y - y) < 4 && Math.hypot(p.x - x, p.z - z) < 5
      }
      if (r.activa && !this.job && e && cerca(e.id))
        add(e.accion, 35, () => {
          if (!cerca(e.id)) return
          const msg = completar(this.s, e.id)
          if (msg) {
            this.ui.toast(msg, 'good')
            g.save()
          }
        })
      for (const a of secretos)
        if (!r.secretos.includes(a.id) && cerca(a.id))
          add('Examinar escondite', 31, () => {
            const item = cerca(a.id) && recoger(this.s, a.id)
            if (item) {
              this.ui.toast('En la mochila · ' + item, 'good')
              g.save()
            }
          })
    }
    if (g.mode === 'sit') {
      add(g.room ? 'Levantarse' : 'Pedir o levantarse', 9, () => (g.room ? this.stand() : this.terrace()))
      return o
    }
    if (g.room) {
      for (const s of g.room.spots) {
        const d = Math.hypot(s.x - x, s.z - z)
        if (d < s.r) add(s.label, 5 - d, () => this.roomSpot(s.id))
      }
      return o
    }
    if (j) {
      const d = Math.hypot(j.x - x, j.z - z)
      if (d < (g.car ? 9 : 3) && (!j.need || this.s.d.bag[j.need]))
        add(g.car && j.door ? 'Baja para entregar' : 'Entregar', 20, () => (g.car && j.door ? g.exitCar() : this.deliver()))
    }
    if (g.car) {
      const c = g.car
      if (Math.abs(c.v) < 3)
        for (const p of map.places) {
          const d = Math.hypot(p.x - x, p.z - z)
          if (p.kind === 'garage' && d < 17)
            this.abre(p) ? add('Entrar en el taller', 8, () => this.garage(p)) : add('Taller cerrado', 8, () => this.cerrado(p))
          if (p.kind === 'fuel' && d < 20 && c.m.energia !== 'piernas')
            add(c.m.energia === 'bateria' ? 'Cargar la batería' : 'Repostar', 8, () => this.fuel())
        }
      return o
    }
    if (g.swim) return o
    const D = this.bajado
    if (D && (g.time > D.t || Math.hypot(D.x - x, D.z - z) > 1.8)) this.bajado = null
    for (const p of map.places) {
      const d = Math.hypot(p.x + p.nx * 0.9 - x, p.z + p.nz * 0.9 - z),
        r = p.kind === 'sight' ? 6 : p.kind === 'station' || p.kind === 'fuel' ? 7 : 2.4
      if (d < (p.id === 'castell' ? 26 : p.id === 'pontvell' ? 16 : r)) this.place(p, d, add)
    }
    const b = this.fence()
    if (b) add(b.inside ? 'Saltar la valla y salir' : 'Saltar la valla', 4, () => this.hop(b))
    for (const v of [...g.life.parked, ...g.life.cars.map(c => c.v), ...g.extras]) {
      if (v.jinete || v.cerrado || v === this.bajado?.v) continue
      const [S, C] = v.dir,
        X = x - v.x,
        Z = z - v.z,
        d = Math.hypot(Math.max(0, Math.abs(X * S + Z * C) - v.m.len / 2), Math.max(0, Math.abs(X * C - Z * S) - v.m.wid / 2))
      if (d < 1.6 && Math.abs(v.y - y) < 1.5 && Math.abs(v.v) < 5)
        add(
          v.owned ? (v.m.two ? `Subir a tu ${v.m.name.replace(/^[A-Z].*/, 'moto')}` : 'Subir a tu coche') : `Coger ${conArticulo(v.m)}`,
          (v.owned ? 5 : 3.5) - d * 0.3,
          () => this.take(v),
        )
    }
    for (const p of g.life.peds) {
      const d = Math.hypot(p.x - x, p.z - z)
      if (d < 2)
        add(`Hablar con ${p.name}`, 5 - d * 0.5, () => {
          p.stop = 5
          this.talk(p.name, p.a)
        })
    }
    for (const p of g.life.scenes.actors)
      if (p.a.root.visible && Math.hypot(p.x - x, p.z - z) < 1.8)
        add(`Hablar con ${p.name}`, 4 - Math.hypot(p.x - x, p.z - z) * 0.5, () => {
          p.stop = 5
          if (p.s.fijo) this.ui.say(p.name, p.s.fijo.saluda, p.s.fijo.id)
          else this.talk(p.name, p.a)
        })
    for (const q of g.life.sitters) {
      const d = Math.hypot(q.s.x - x, q.s.z - z)
      if (d < 1.4) add(`Hablar con ${q.name}`, 4 - d * 0.5, () => this.talk(q.name, q.a))
    }
    for (const s of g.ext.seats)
      if (!s.taken) {
        const d = Math.hypot(s.x - x, s.z - z)
        if (d < 1.3)
          add(s.place === 'futbol' ? 'Sentarse en la grada' : s.place === 'bauma' ? 'Sentarse' : 'Sentarse en la terraza', 4.5 - d, () =>
            this.sit(s),
          )
      }
    for (const d of map.doors)
      if (
        Math.abs(d.x - x) < 2 &&
        Math.abs(d.z - z) < 2 &&
        Math.hypot(d.x + d.nx * 0.6 - x, d.z + d.nz * 0.6 - z) < 1.5 &&
        !map.places.some(p => Math.hypot(p.x - d.x, p.z - d.z) < 2.5)
      ) {
        add('Llamar a la puerta', 3, () => this.knock(d))
        break
      }
    const P = pistaCerca(x, z),
      F = SQUARES.festa
    if (Math.hypot(P.x - x, P.z - z) < 8) add('Jugar a la petanca', 4, async () => (await import('../juegos/petanca')).petanca(g))
    if (isFesta(this.s.d.day, this.s.d.hour) && Math.hypot(F.x - x, F.z - z) < 11)
      add('Bailar', 3.8, async () => (await import('../juegos/baile')).baile(g))
    for (const m of MODULOS) m.calle?.(g, add)
    // la placa y las personas que se tienen al lado van antes; el resto de cosas de la orilla, después
    if (this.agua(x, y, z, g.yaw)) add('Pescar', 6.4, async () => (await import('../juegos/pesca')).pescar(g))
    return o
  }
  /** Río delante, algo de lado o justo al pie, y a poca altura. */
  private agua(x: number, y: number, z: number, yaw: number) {
    const m = this.g.map
    for (const r of [2, 4, 6, 8])
      for (const a of [0, 0.5, -0.5, 1, -1]) {
        const X = x + Math.sin(yaw + a) * r,
          Z = z + Math.cos(yaw + a) * r
        if (m.classAt(X, Z) !== 4) continue
        const n = m.waterLevelAt(X, Z)
        if (n !== null && y - n < 5 && y > n - 1) return true
      }
    return false
  }
  private abre(p: Place) {
    return abierto(p, this.s.d.day, this.s.d.hour)
  }
  private place(p: Place, d: number, add: (t: string, p: number, run: () => unknown) => void) {
    const k = 7 - d * 0.2
    if (!this.abre(p)) return add(`${p.name}: cerrado`, k, () => this.cerrado(p))
    for (const m of MODULOS) m.lugar?.(this.g, p, k, add)
    if (p.kind === 'bar' || p.kind === 'shop' || p.kind === 'townhall' || p.kind === 'bakery')
      add(
        p.kind === 'bakery'
          ? 'Entrar en el Forn de Cabrianes'
          : p.kind === 'shop'
            ? `Comprar en ${p.name}`
            : p.kind === 'bar'
              ? `Entrar en ${p.name.replace(/^El /, 'el ').replace(/^La /, 'La ')}`
              : 'Entrar en el Ajuntament',
        k,
        () => this.enter(p, p.kind),
      )
    if (p.kind === 'sight') add('Leer la placa', k, () => this.card(p.id))
    if (p.kind === 'pharmacy') add('Entrar en la farmacia', k, () => this.pharmacy())
    if (p.kind === 'garage') add('Hablar en el taller', k, () => this.garage(p))
    if (p.kind === 'police') add('Hablar con la Guàrdia', k, () => this.police())
    if (p.kind === 'station') add('Ver los horarios', k, () => this.station(p))
    if (p.kind === 'fuel')
      add('Comprar algo', k, () =>
        this.order('benzinera', 'Tienda de la gasolinera', [
          { id: 'aigua', name: 'Agua fresca', price: 1.5 },
          { id: 'refresc', name: 'Refresco', price: 2.2 },
        ]),
      )
    if (p.kind === 'pool' && !this.g.paid) add('Taquilla de la piscina', k, () => this.ticket())
  }

  // ---- interiores ----
  async enter(p: Place, kind: string) {
    const g = this.g
    g.mode = 'busy'
    g.audio.play('door')
    this.back = { x: p.x + p.nx * 1.4, z: p.z + p.nz * 1.4, y: p.y, yaw: Math.atan2(p.nx, p.nz) }
    await this.ui.fade(() => {
      const r = (g.room = new Room(p, kind, this.s.d.hour, gentio(p.id, this.s.d.day, this.s.d.hour)))
      r.scene.add(g.me.root)
      const h = this.s.d.hour
      for (const m of r.vidrieras) m.color.setScalar(h > 8 && h < 19 ? 1 : 0.14)
      g.x = r.start.x
      g.y = 0
      g.z = r.start.z
      g.yaw = g.camYaw = r.start.yaw
      g.camPitch = 0.32
      g.mode = 'walk'
      g.life.chase(0, 0, 0, 0, 0, false, 0, 0)
    })
    this.ui.street(p.name)
    const f = g.room?.guests.find(q => q.fijo)?.fijo
    if (f) this.ui.say(f.nombre, f.saluda, f.id)
    this.s.emit({ type: 'enter', id: p.id })
  }
  /** Salir del súper con el cesto lleno: avisan una vez y, si insiste, salta la alarma. */
  private async salida() {
    if (!Object.keys(this.cart).length) return this.leave()
    const { n, total } = this.enCesta(),
      i = await this.ui.card(
        'Eso hay que pagarlo',
        `Toni te mira desde la caja. Llevas ${n === 1 ? 'un artículo' : `${n} artículos`} sin pagar: ${eur(total)}.`,
        [
          { t: 'Ir a pagar', price: eur(total), main: true },
          { t: 'Devolverlo todo y salir' },
          { t: 'Salir sin pagar', sub: 'Saltará la alarma y contará como un robo' },
        ],
        { close: 'Seguir comprando' },
      )
    if (i < 0) return
    if (i === 0) return this.aCaja()
    if (i === 2) {
      for (const [k, q] of Object.entries(this.cart)) {
        this.s.add(k, q)
        this.robado[k] = (this.robado[k] ?? 0) + q
      }
      this.g.audio.play('alarma')
      const f = this.s.falta('robos')
      this.ui.toast(
        f.salta ? `Ha saltado la alarma. ${f.n} robos seguidos: te busca la policía` : `Ha saltado la alarma. Robo ${f.n} de ${TOPE.robos}`,
        'bad',
        4200,
      )
    }
    return this.leave()
  }
  async leave() {
    const g = this.g,
      r = g.room,
      b = this.back
    if (!r || !b) return
    g.mode = 'busy'
    g.audio.play('door')
    await this.ui.fade(() => {
      g.scene.add(g.me.root)
      g.room = null
      r.dispose()
      const q = g.free(b.x, b.z)
      g.x = q[0]
      g.z = q[1]
      g.y = g.map.ground(q[0], q[1], b.y + 2)
      g.yaw = g.camYaw = b.yaw
      g.camPitch = 0.22
      g.mode = 'walk'
      this.cart = {}
    })
    g.save()
  }
  private roomSpot(id: string) {
    for (const m of MODULOS) {
      const r = m.sala?.(this.g, id)
      if (r !== undefined) return r
    }
    const p = this.g.room!.place
    if (id === 'exit') return this.salida()
    if (id === 'order') return this.order(p.id, p.name, MENUS[p.id] ?? MENUS.jackpot)
    if (id === 'desk') return this.desk()
    if (id === 'checkout') return this.cesta(true)
    if (id.startsWith('sit:')) {
      const [, x, z, a] = id.split(':').map(Number)
      const g = this.g
      g.x = x
      g.z = z
      g.y = 0.02
      g.yaw = a
      g.mode = 'sit'
      g.me.pose = 'sit'
      this.s.emit({ type: 'sit' })
      return
    }
    if (id.startsWith('shop:')) return this.shelf(id.slice(5))
    if (id.startsWith('job:')) return this.offer(id.slice(4))
    if (id.startsWith('historia:')) return this.card(id.slice(9))
  }
  private async order(id: string, title: string, menu: { id: string; name: string; price: number; drunk?: number; sub?: string }[]) {
    const g = this.g,
      dice = g.room?.atiende(g.x, g.z) ? atiende(g, DICE.pongo) : { t: DICE.pongo, voz: ['barra', DICE.pongo] as [string, string] },
      i = await this.ui.card(
        title,
        dice.t,
        menu.map(m => ({ t: m.name, sub: m.sub, price: eur(m.price), icono: dibujo(m.id), off: this.s.d.money < m.price })),
        { img: `${id}.webp`, close: 'Nada, gracias', voz: dice.voz },
      )
    if (i < 0) return
    const m = menu[i]
    this.s.pay(m.price)
    g.audio.play('glass')
    const lleva = id === 'forn' && m.id !== 'cafe'
    if (lleva) this.s.add(m.id)
    else {
      if (g.mode !== 'sit') g.me.pose = 'drink'
      this.s.consume(m.id)
      if (id === 'benzinera' && m.id === 'refresc') this.s.add('llauna')
    }
    if (m.drunk) {
      this.s.drink(m.drunk)
      copa(g)
    }
    this.s.emit({ type: 'buy', id })
    this.ui.toast(
      lleva
        ? `${m.name}, a la mochila`
        : COMIDA[m.id]?.[0] > 9
          ? `${m.name}: hambre al ${Math.round(this.s.d.hambre)} %`
          : `${m.name}: ${eur(m.price)}`,
      COMIDA[m.id]?.[0] > 9 && !lleva ? 'good' : '',
    )
  }
  private async shelf(id: string): Promise<void> {
    const s = SHOP[id],
      i = await this.ui.card(
        s.title,
        'Lo que elijas va al cesto. Se paga en caja.',
        s.items.map(m => ({
          t: m.name,
          sub: this.cart[m.id] ? `${this.cart[m.id]} en el cesto` : COMIDA[m.id] ? `Sacia ${COMIDA[m.id][0]}` : '',
          icono: dibujo(m.id),
          price: eur(m.price),
        })),
        { close: 'Seguir mirando' },
      )
    if (i < 0) return
    const m = s.items[i]
    this.cart[m.id] = (this.cart[m.id] ?? 0) + 1
    this.g.room?.echa(m.id)
    this.g.audio.play('click')
    this.ui.toast(`${m.name}, al cesto`)
    return this.shelf(id)
  }
  /** Artículos y total del cesto. */
  private enCesta() {
    const L = Object.entries(this.cart)
    return {
      n: L.reduce((a, [, q]) => a + q, 0),
      total: Math.round(L.reduce((a, [k, q]) => a + PRECIO[k] * q, 0) * 100) / 100,
    }
  }
  /** Lleva hasta la caja y abre el cobro. */
  private async aCaja() {
    const g = this.g,
      c = g.room?.spots.find(q => q.id === 'checkout')
    if (!c) return
    await this.ui.fade(() => {
      g.x = c.x
      g.z = c.z + 0.85
      g.yaw = g.camYaw = Math.PI
      g.mode = 'walk'
    })
    return this.cesta(true)
  }
  /** Botón del cesto. */
  async verCesta() {
    if (this.busy || this.ui.open || this.g.mode === 'busy') return
    this.busy = true
    try {
      await this.cesta(false)
    } finally {
      this.busy = false
      this.t = 0
    }
  }
  /** En la caja del fondo está Toni; en la otra, Loli. */
  private cobra(t: string) {
    const q = this.g.room?.atiende(this.g.x, this.g.z)
    if (q && this.g.x < -1.3) this.ui.say(q.name, t, q.fijo!.id)
    else this.ui.say('Toni', t, 'toni')
  }
  /** Lista del cesto con cantidades. En caja se paga; en los pasillos, lleva hasta ella. */
  private async cesta(caja: boolean): Promise<void> {
    const L = Object.keys(this.cart)
    if (!L.length) {
      if (caja) this.cobra(DICE.cestoVacio)
      else
        await this.ui.card(
          'Cesto vacío',
          'Acércate a un mostrador o a una estantería para elegir. Después se paga en la caja, junto a la salida.',
        )
      return
    }
    const T = this.enCesta(),
      falta = this.s.d.money < T.total,
      p = this.ui.card(
        caja ? 'Caja' : 'Tu cesto',
        falta ? `Llevas ${eur(this.s.d.money)} y no te alcanza. Quita algo.` : caja ? 'Repasa la compra antes de pagar.' : '',
        [{ t: caja ? 'Pagar' : 'Ir a pagar', price: eur(T.total), main: true, off: falta }, { t: 'Devolverlo todo' }],
        {
          close: 'Seguir comprando',
          html: `<ul class="cesto cuenta">${L.map(k => {
            const t = esc(ITEM_NAME[k])
            return `<li data-k="${k}">${dibujo(k)}<span>${t}<small>${eur(PRECIO[k])}</small></span><button data-n="-1" aria-label="Quitar uno: ${t}">−</button><output>${this.cart[k]}</output><button data-n="1" aria-label="Añadir uno: ${t}">+</button></li>`
          }).join('')}</ul>`,
        },
      )
    // cambiar una cantidad vuelve a pintar la ficha con el total nuevo
    let otra = false
    for (const b of document.querySelectorAll<HTMLButtonElement>('.cuenta button'))
      b.onclick = () => {
        const k = b.parentElement!.dataset.k!
        this.cart[k] += +b.dataset.n!
        if (this.cart[k] < 1) delete this.cart[k]
        this.g.room?.vacia()
        for (const [q, n] of Object.entries(this.cart)) for (let i = 0; i < n; i++) this.g.room?.echa(q)
        otra = true
        $<HTMLButtonElement>('#sheet .opts .opt:last-child').click()
      }
    const i = await p
    if (otra) return this.cesta(caja)
    if (i === 1) {
      this.cart = {}
      this.g.room?.vacia()
      this.ui.toast('Cesto vacío')
    }
    if (i !== 0) return
    if (!caja) return this.aCaja()
    this.s.pay(T.total)
    for (const [k, n] of Object.entries(this.cart)) this.s.add(k, n)
    this.cart = {}
    this.g.room?.vacia()
    this.g.audio.play('coin')
    this.s.emit({ type: 'buy', id: 'bonarea' })
    this.ui.toast(`Pagado: ${eur(T.total)}. La compra está en la mochila`, 'good', 3600)
    this.cobra(DICE.bolsa)
    if (this.job?.stops[this.job.i].need) this.advance()
  }
  private async desk() {
    const f = this.s.d.fines,
      i = await this.ui.card(
        'Ventanilla 1',
        f ? `Buenos días. Aquí consta una multa pendiente de ${eur(f)}.` : DICE.ventanilla,
        [...(f ? [{ t: 'Pagar la multa', price: eur(f), main: true, off: this.s.d.money < f }] : []), ...OFFICE.map(o => ({ t: o.q }))],
        { close: 'Nada más', voz: ['berta', f ? DICE.ventanillaMulta : DICE.ventanilla] },
      )
    if (i < 0) return
    if (f && i === 0) {
      if (this.s.payFines()) {
        this.g.audio.play('coin')
        this.ui.say('Berta', DICE.enRegla, 'berta')
      }
      return
    }
    this.s.emit({ type: 'talk', id: 'ajuntament' })
    this.ui.say('Berta', OFFICE[i - (f ? 1 : 0)].a, 'berta')
  }

  // ---- calle ----
  private talk(n: string, a: Figure) {
    this.s.emit({ type: 'talk' })
    this.ui.say(n, pick(enCatalan(n) ? XERRADA : CHAT), rolDe(quien(a), n))
  }
  private sit(s: Seat) {
    const g = this.g
    g.mode = 'sit'
    s.taken = true
    this.seat = s
    g.x = s.x
    g.y = s.y
    g.z = s.z
    g.yaw = s.yaw
    const P = g.map.place(s.place)
    g.camYaw = Math.atan2(-P.nx, -P.nz) + 0.5
    g.camPitch = 0.1
    g.me.pose = 'sit'
    this.s.emit({ type: 'sit', id: s.place })
  }
  private stand() {
    const g = this.g
    if (this.seat) {
      this.seat.taken = false
      this.seat = null
      const q = g.free(g.x, g.z)
      g.x = q[0]
      g.z = q[1]
    } else g.z += 0.8
    g.mode = 'walk'
  }
  private async terrace() {
    const s = this.seat
    if (!s) return this.stand()
    if (s.place === 'futbol') return this.stand()
    // bancos de la plaza de la Bauma: no hay a quién pedir
    if (s.place === 'bauma') {
      const i = await this.ui.card(
        'Plaza de la iglesia',
        'Se oye el río al otro lado del muro.',
        [{ t: 'Dejar pasar una hora' }, { t: 'Levantarse' }],
        {
          close: 'Seguir mirando la plaza',
        },
      )
      if (i === 0) {
        this.pass(1)
        this.ui.toast('Una hora más en la plaza')
      }
      if (i === 1) this.stand()
      return
    }
    const p = this.g.map.place(s.place),
      abre = this.abre(p),
      i = await this.ui.card(
        `Terraza de ${p.name}`,
        abre ? 'Se está bien aquí.' : `El bar está cerrado. ${rotulo(p)}`,
        [{ t: 'Pedir algo', main: abre, off: !abre }, { t: 'Dejar pasar una hora' }, { t: 'Levantarse' }],
        { close: 'Seguir mirando la calle' },
      )
    if (i === 0) return this.order(p.id, p.name, MENUS[p.id])
    if (i === 1) {
      this.pass(1)
      this.ui.toast('Una hora más de terraza')
    }
    if (i === 2) this.stand()
  }
  /** Deja pasar unas horas. */
  pass(h: number) {
    const d = this.s.d
    descansa(d, h)
    d.hour += h
    while (d.hour >= 24) {
      d.hour -= 24
      d.day++
    }
    d.drunk = Math.max(0, d.drunk - h * 0.4)
    d.heat = d.wanted = 0
  }
  private async card(id: string) {
    const h = HERITAGE.find(q => q.id === id)
    if (!h) return
    const nu = !this.s.d.cards.includes(id)
    this.g.audio.play('camera')
    if (nu) {
      this.s.d.cards.push(id)
      this.s.earn(10)
    }
    this.s.emit({ type: 'card', id })
    await this.ui.card(h.title, h.text, [], {
      img: `${id}.webp`,
      html: `${(h.mas ?? []).map(([t, x]) => `<h3>${esc(t)}</h3><p>${esc(x)}</p>`).join('')}<p style="font-size:14px">Fuente: ${esc(h.src)}${h.enlace ? `; <a href="${esc(h.enlace[1])}" target="_blank" rel="noopener">${esc(h.enlace[0])}</a>` : ''}</p>`,
      close: nu ? 'Guardar la ficha y cobrar 10 €' : 'Cerrar',
    })
  }
  private async knock(d: Door) {
    const g = this.g,
      t = this.knocked.get(d) ?? -999
    g.mode = 'busy'
    g.me.pose = 'knock'
    g.yaw = Math.atan2(-d.nx, -d.nz)
    g.audio.play('knock')
    await wait(1100)
    g.me.pose = 'idle'
    g.camYaw = g.yaw + 0.75
    g.camPitch = 0.14
    this.s.emit({ type: 'knock' })
    const again = g.time - t < 60
    this.knocked.set(d, g.time)
    const r = again ? 0.4 : Math.random(),
      late = this.s.d.hour < 8 || this.s.d.hour > 22.5
    if (!again && r < 0.28) {
      this.ui.toast(pick(DOOR.none))
      g.mode = 'walk'
      return
    }
    g.audio.play('door')
    const a = human('adult', Math.random),
      n = nombra(quien(a), Math.random()),
      rol = rolDe(quien(a), n)
    a.root.position.set(d.x + d.nx * 0.12, d.y, d.z + d.nz * 0.12)
    a.root.rotation.y = Math.atan2(d.nx, d.nz)
    a.pose = 'talk'
    g.scene.add(a.root)
    let on = true
    const tick = () => {
      a.update(0.016)
      if (on) requestAnimationFrame(tick)
    }
    tick()
    g.mode = 'walk'
    if (again || late || r < 0.5) this.ui.say(n, late ? DICE.hora : again ? pick(DOOR.angry.slice(2, 3)) : pick(DOOR.angry), rol)
    else if (r < 0.72 || this.job) this.ui.say(n, pick(DOOR.chat), rol)
    else if (r < 0.82) {
      const m = 2 + Math.floor(Math.random() * 5)
      this.s.earn(m)
      g.audio.play('coin')
      this.ui.say(n, pick(DOOR.gift), rol)
      this.ui.toast(`+${m} €`, 'good')
    } else if (queda(g.map.place('bonarea'), this.s.d.day, this.s.d.hour) < 3) this.ui.say(n, pick(DOOR.chat), rol)
    else {
      const it = pick(FAVORES.filter(i => !i.peix)),
        pay = Math.ceil(it.price * 1.6 + 9),
        i = await this.ui.card(
          n,
          DOOR.favor[Math.max(0, CALLE.indexOf(rol ?? '')) % 2].replace('{i}', it.name.toLowerCase()),
          [{ t: 'Voy para allá', price: `+${pay} €`, main: true }],
          { close: 'Ahora no puedo', voz: [rol] },
        )
      if (i === 0) {
        const b = g.map.place('bonarea')
        this.job = {
          from: 'vei',
          title: `${it.name} para ${n}`,
          stops: [
            { x: b.x + b.nx, z: b.z + b.nz, name: `Compra: ${it.name.toLowerCase()}`, need: it.id },
            { x: d.x + d.nx * 0.7, z: d.z + d.nz * 0.7, name: `Casa de ${n}`, door: d },
          ],
          i: 0,
          left: 0,
          total: 0,
          dist: 0,
          pay,
          done: DICE.cambio,
        }
        if (this.s.d.bag[it.id]) this.advance()
      }
    }
    setTimeout(() => {
      on = false
      a.dispose()
    }, 3800)
  }
  private async take(v: Vehicle) {
    const g = this.g
    if (v.m.raro) g.life.release(v)
    else if (!v.owned && !this.robados.has(v)) {
      this.robados.add(v)
      const seen = g.life.peds.some(p => Math.hypot(p.x - v.x, p.z - v.z) < 26) || g.life.cars.some(c => c.v === v)
      g.life.release(v)
      const r = this.s.falta('robos')
      if (r.salta) this.ui.toast(`${r.n} robos seguidos: te busca la policía`, 'bad', 3600)
      else
        this.ui.toast(
          `${seen ? '¡Eh, eso no es tuyo!' : 'Nadie te ha visto.'} Robo ${r.n} de ${TOPE.robos}: al llegar a ${TOPE.robos} te buscará la policía`,
          seen ? 'bad' : '',
          3600,
        )
      if (seen && !r.salta) this.ui.onVoz(pick(CALLE), DICE.robo)
    }
    if (v === g.mine) this.lost = false
    g.enterCar(v)
  }

  // ---- piscina ----
  private async ticket() {
    const h = this.s.d.hour,
      open = poolOpen(h),
      i = await this.ui.card(
        'Piscina municipal',
        open
          ? 'Abierta hasta las 20:00. La entrada vale para todo el día.'
          : 'Cerrada. Abre a las 10:00.\nLa valla no es muy alta, dicho sea de paso.',
        [{ t: 'Entrada de día', price: '4,50 €', main: true, off: !open || this.s.d.money < 4.5 }],
        { img: 'piscina.webp', close: 'Ahora no' },
      )
    if (i === 0) {
      this.s.pay(4.5)
      this.g.paid = true
      this.g.ext.openGate(true)
      this.g.audio.play('coin')
      this.ui.toast('Entrada comprada. ¡Al agua!', 'good')
    }
  }
  private local(x: number, z: number) {
    const b = this.g.ext.poolBox,
      dx = x - b.x,
      dz = z - b.z,
      c = Math.cos(b.a),
      s = Math.sin(b.a)
    return [dx * c - dz * s, dx * s + dz * c]
  }
  private fence() {
    const { ext, x, z, paid } = this.g,
      b = ext.poolBox,
      [u, v] = this.local(x, z),
      au = Math.abs(u),
      av = Math.abs(v)
    if (au > b.hx + 1.7 || av > b.hz + 1.7) return null
    const du = b.hx - au,
      dv = b.hz - av,
      inside = du > 0 && dv > 0
    if (paid && !inside) return null
    const m = inside ? Math.min(du, dv) : Math.max(-du, -dv)
    if (m > 1.4) return null
    const U = Math.abs(du) < Math.abs(dv) && av < b.hz
    return { inside, U, u, v }
  }
  private async hop(f: { inside: boolean; U: boolean; u: number; v: number }) {
    const g = this.g,
      b = g.ext.poolBox,
      k = f.inside ? 1.1 : -1.1,
      u = f.U ? Math.sign(f.u) * (b.hx + k) : Math.max(-b.hx + 1.2, Math.min(b.hx - 1.2, f.u)),
      v = f.U ? Math.max(-b.hz + 1.2, Math.min(b.hz - 1.2, f.v)) : Math.sign(f.v) * (b.hz + k),
      c = Math.cos(b.a),
      s = Math.sin(b.a),
      X = b.x + u * c + v * s,
      Z = b.z - u * s + v * c,
      x0 = g.x,
      z0 = g.z,
      y0 = g.y,
      y1 = g.map.ground(X, Z, y0 + 2)
    g.mode = 'busy'
    g.yaw = Math.atan2(X - x0, Z - z0)
    g.me.pose = 'jump'
    g.audio.play('jump')
    for (let s0 = performance.now(), t = 0; t < 1; t = (performance.now() - s0) / 480) {
      g.x = x0 + (X - x0) * t
      g.z = z0 + (Z - z0) * t
      g.y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 2.3
      await wait(16)
    }
    g.x = X
    g.z = Z
    g.y = y1
    g.mode = 'walk'
    g.audio.play('step', 2)
    if (!f.inside && !g.paid) {
      this.s.emit({ type: 'sneak' })
      const night = !poolOpen(this.s.d.hour)
      if (Math.random() < (night ? 0.3 : 0.7)) {
        this.s.multa(20)
        this.ui.toast('Multa de 20 € por colarte. Se paga en el Ajuntament', 'bad', 3600)
        this.ui.say(night ? 'Vecina' : 'Socorrista', night ? DICE.piscinaNoche : DICE.piscinaDia, night ? 'vecina2' : 'socorrista')
      } else this.ui.toast('Estás dentro. Nadie se ha enterado', 'good')
    }
  }
  private pool() {
    const g = this.g,
      i = g.ext.inPool(g.x, g.z)
    if (i !== this.inPool) {
      this.inPool = i
      if (i) this.ui.street('Piscina municipal')
    }
  }
  entered(w: number) {
    this.wet = true
    this.g.audio.play('splash', 0.7)
    this.s.emit({ type: 'swim', id: this.g.ext.inPool(this.g.x, this.g.z) ? 'piscina' : 'riu' })
    void w
  }

  // ---- servicios ----
  private async garage(p: Place) {
    const g = this.g,
      v = g.car,
      o: (Option & { f: () => unknown })[] = []
    const s = this.s
    if (v) {
      const c = Math.ceil(repairCost(v.health) * (v.m.two ? 0.4 : 1))
      o.push(
        {
          t: c ? 'Reparar el vehículo' : 'Revisión rápida',
          sub: `Estado: ${Math.round(v.health)} %`,
          price: eur(c),
          main: true,
          off: s.d.money < c,
          f: async () => {
            s.pay(c)
            g.mode = 'busy'
            g.audio.play('ratchet')
            await wait(900)
            g.audio.play('ratchet')
            await wait(700)
            v.repara()
            g.mode = 'drive'
            s.emit({ type: 'repair', id: p.id })
            this.ui.toast('Como nuevo', 'good')
          },
        },
        {
          t: 'Cambiar el color',
          price: '25 €',
          off: s.d.money < 25,
          f: async () => {
            s.pay(25)
            v.color = pick(CAR_COLORS.filter(q => q !== v.color))
            v.refresca()
            g.audio.play('ratchet')
            if (s.d.wanted && !v.owned) {
              s.d.heat = Math.max(0, s.d.heat - 1)
              s.d.wanted = Math.ceil(s.d.heat)
              this.ui.toast('Con otro color, a la Guàrdia le cuesta reconocerte', 'good')
            }
          },
        },
      )
    } else {
      if (!g.mine || Math.hypot(g.mine.x - p.x, g.mine.z - p.z) > 60) {
        const c = this.lost ? 30 : 15
        o.push({
          t: 'Traer tu coche aquí',
          sub: this.lost ? 'Lo recogemos y lo dejamos rodando' : 'Vamos con la grúa',
          price: eur(c),
          off: s.d.money < c,
          f: () => {
            s.pay(c)
            this.lost = false
            g.bringCar(p)
            this.ui.toast('Tu coche está en la calle, junto al taller', 'good')
          },
        })
      }
      if (s.d.tesoro) {
        const m = modelo('testarossa')
        o.push({
          t: `Traer ${conArticulo(m)}`,
          sub: `${m.kmh} km/h. Trátalo con cariño`,
          price: eur(40),
          off: s.d.money < 40,
          f: () => {
            s.pay(40)
            g.traeTesoro(p)
            this.ui.toast('El Testarossa te espera en la calle', 'good')
          },
        })
      }
      if (s.d.dos && (!g.dos || Math.hypot(g.dos.x - p.x, g.dos.z - p.z) > 60)) {
        const m = modelo(s.d.dos.id)
        o.push({
          t: `Traer tu ${m.tipo === 'moto' ? 'moto' : m.name}`,
          sub: m.tipo === 'moto' ? m.name : 'Cabe en la furgoneta',
          price: eur(8),
          off: s.d.money < 8,
          f: () => {
            s.pay(8)
            g.bringCar(p, 'dos')
            this.ui.toast(`${m.fem ? 'Aparcada' : 'Aparcado'} en la calle, junto al taller`, 'good')
          },
        })
      }
      o.push(
        { t: 'Comprar un coche de segunda mano', sub: 'Te quedamos el tuyo', f: () => this.compraventa(p, MODELS, 'car') },
        {
          t: 'Comprar una moto, una bici o un patinete',
          sub: s.d.dos ? 'Cambias la que tienes' : 'Aparte del coche',
          f: () => this.compraventa(p, BIKES, 'dos'),
        },
      )
    }
    const i = await this.ui.card(p.name, v ? DICE.tallerDentro : DICE.taller, o, {
      voz: ['taller'],
      close: 'Nada por ahora',
    })
    if (i >= 0) await o[i].f()
  }
  private async compraventa(p: Place, de: typeof MODELS, k: 'car' | 'dos') {
    const g = this.g,
      s = this.s,
      l = de.filter(m => !m.raro && m.id !== s.d[k]?.id).sort((a, b) => a.precio! - b.precio!),
      i = await this.ui.card(
        k === 'car' ? 'Coches de segunda mano' : 'Motos, bicis y patinetes',
        'Todos con la revisión hecha.',
        l.map(m => ({
          t: m.name[0].toUpperCase() + m.name.slice(1),
          sub: m.cien
            ? `${m.kmh} km/h, de 0 a 100 en ${String(m.cien).replace('.', ',')} s`
            : `Hasta ${m.kmh} km/h${m.energia === 'bateria' ? ', con batería' : m.id === 'electrica' ? ', sube las cuestas sin esfuerzo' : (m.campo ?? 0) > 0.8 ? ', buena para caminos' : ''}`,
          price: eur(m.precio!),
          off: s.d.money < m.precio!,
        })),
        { close: 'Ahora no' },
      )
    if (i < 0) return
    const m = l[i]
    s.pay(m.precio!)
    s.d[k] = { id: m.id, color: m.id === 'tzr' ? '#b3202a' : pick(CAR_COLORS), health: 100, fuel: k === 'dos' ? 60 : 40 }
    g.bringCar(p, k)
    g.audio.play('win')
    this.ui.toast(`Ya es ${m.fem ? 'tuya' : 'tuyo'}. Está en la calle, junto al taller`, 'good')
  }
  private async fuel() {
    const v = this.g.car!,
      c = fuelCost(v.fuel)
    if (v.m.energia === 'bateria') {
      if (v.fuel > 57) {
        this.ui.toast('La batería está llena')
        return
      }
      const i = await this.ui.card(
        'Benzinera',
        `Batería al ${Math.round(v.fuel / 0.6)} %.`,
        [{ t: 'Cargarla mientras te tomas algo', price: '1,50 €', main: true, off: this.s.d.money < 1.5 }],
        { close: 'Ahora no' },
      )
      if (i === 0) {
        this.s.pay(1.5)
        v.fuel = 60
        this.g.audio.play('coin')
        this.ui.toast('Batería cargada', 'good')
      }
      return
    }
    if (c < 1) {
      this.ui.toast('El depósito está lleno')
      return
    }
    const part = Math.min(10, c),
      i = await this.ui.card(
        'Benzinera',
        v.m.two ? `Depósito al ${Math.round(v.fuel / 0.6)} %.` : `Quedan ${Math.round(v.fuel)} litros de 60.`,
        [
          { t: 'Llenar el depósito', price: eur(c), main: true, off: this.s.d.money < c },
          { t: 'Solo un poco', price: eur(part), off: this.s.d.money < part },
        ],
        { close: 'Ahora no' },
      )
    if (i < 0) return
    this.s.pay(i ? part : c)
    v.fuel = i ? Math.min(60, v.fuel + part / 0.55) : 60
    this.g.audio.play('coin')
    this.s.emit({ type: 'buy', id: 'benzinera' })
    this.ui.toast('Repostado', 'good')
  }
  private async pharmacy() {
    const i = await this.ui.card(
      'Farmàcia',
      DICE.farmacia,
      [
        { t: 'Suero de rehidratación', sub: 'Hidrata, pero el alcohol solo se va con el tiempo', price: '4 €', off: this.s.d.money < 4 },
        { t: 'Crema solar', price: '9 €', off: this.s.d.money < 9 },
      ],
      { close: 'Nada, gracias', voz: ['farmacia'] },
    )
    if (i < 0) return
    this.s.pay(i ? 9 : 4)
    this.g.audio.play('coin')
    this.s.emit({ type: 'buy', id: 'farmacia' })
    this.ui.toast(i ? 'Protegido para la piscina' : 'Bebido despacio, como debe ser')
  }
  private async police() {
    const f = this.s.d.fines,
      i = await this.ui.card(
        'Guàrdia Municipal',
        f ? `Tienes ${eur(f)} en multas pendientes. Se pueden pagar aquí o en el Ajuntament.` : DICE.guardia,
        f ? [{ t: 'Pagar', price: eur(f), main: true, off: this.s.d.money < f }] : [],
        { close: f ? 'Más tarde' : 'Adiós', voz: ['agente', f ? DICE.guardiaMulta : DICE.guardia] },
      )
    if (i === 0 && this.s.payFines()) {
      this.g.audio.play('coin')
      this.ui.toast('Multas al día', 'good')
    }
  }
  private async station(p: Place) {
    const g = this.g,
      tr = p.id === 'renfe' && g.life.train.boarding,
      other = g.map.place(p.id === 'renfe' ? 'fgc' : 'renfe'),
      T = TRIPS[p.id],
      i = await this.ui.card(
        p.name,
        tr ? 'El tren está en el andén. ¡Sube!' : 'Excursiones de ida y vuelta, o el bus de enlace a la otra estación.',
        [
          ...T.map(t => ({ t: t.t, sub: `Vuelves en ${t.hours} horas`, price: eur(t.price), off: this.s.d.money < t.price })),
          { t: `Bus hasta: ${other.name}`, price: '2 €', off: this.s.d.money < 2 },
        ],
        { close: 'Quedarse aquí' },
      )
    if (i < 0) return
    g.audio.play('whistle')
    if (i < T.length) {
      this.s.pay(T[i].price)
      await this.ui.fade(async () => {
        this.pass(T[i].hours)
        await wait(500)
      })
      this.s.emit({ type: 'train', id: p.id })
      await this.ui.card('De vuelta', T[i].text, [], { close: 'Bajar al andén' })
    } else {
      this.s.pay(2)
      await this.ui.fade(() => {
        this.pass(0.3)
        const q = g.free(other.x + other.nx * 3, other.z + other.nz * 3)
        g.x = q[0]
        g.z = q[1]
        g.y = g.map.ground(q[0], q[1], 1e4)
      })
    }
  }

  // ---- trabajos ----
  private doors(n: number, min: number, max: number) {
    const g = this.g,
      o = this.back ?? g,
      l = g.map.doors.filter(d => {
        const D = Math.hypot(d.x - o.x, d.z - o.z)
        return D > min && D < max && Math.abs(d.y - o.y) < 40 && g.map.nearestRoad(d.x, d.z).d < 12
      }),
      r: Door[] = []
    while (r.length < n && l.length) r.push(...l.splice(Math.floor(Math.random() * l.length), 1))
    return r
  }
  private async offer(id: string) {
    const g = this.g
    if (this.job) {
      const i = await this.ui.card('Ya tienes un encargo', this.job.title, [{ t: 'Abandonarlo' }], { close: 'Seguir con él' })
      if (i === 0) {
        this.job = null
        this.ui.toast('Encargo abandonado')
      }
      return
    }
    const K: Record<string, [string, string, number, number, number, string]> = {
      hostalnou: ['Reparto de pizzas', 'Tres pizzas, tres casas. Que lleguen calientes.', 3, 120, 520, DICE.pizza],
      lacova: [
        'Vermut a domicilio',
        'Un vecino celebra algo y no puede bajar. Súbele la botella entera, sin golpes.',
        1,
        200,
        700,
        DICE.vermut,
      ],
      bonarea: ['Pedidos de la semana', 'Cuatro bolsas para cuatro casas. Con furgoneta se va mejor.', 4, 150, 800, DICE.bolsas],
      ajuntament: ['Avisos del Ajuntament', 'Hay que entregar dos notificaciones en mano.', 2, 180, 900, DICE.notificacion],
    }
    const [title, text, n, a, b, done] = K[id],
      ds = this.doors(n, a, b),
      o = this.back!
    let dist = 0,
      px = o.x,
      pz = o.z
    const stops = ds.map((d, i) => ({
      x: d.x + d.nx * 0.7,
      z: d.z + d.nz * 0.7,
      name: n > 1 ? `Entrega ${i + 1} de ${n}` : 'Entrega',
      door: d,
    }))
    for (const s of stops) {
      dist += Math.hypot(s.x - px, s.z - pz)
      px = s.x
      pz = s.z
    }
    const left = Math.round(45 + dist / 5.2 + n * 14)
    const i = await this.ui.card(
      title,
      `${text}\n${Math.round(dist / 10) * 10} metros en ${Math.floor(left / 60)} min ${left % 60} s.`,
      [{ t: 'Aceptar', price: `hasta ${jobPay(dist, left * 0.5, 0)} €`, main: true }],
      { img: `${id}.webp`, close: 'Ahora no' },
    )
    if (i !== 0) return
    this.damage = 0
    this.job = { from: id, title, stops, i: 0, left, total: left, dist, done }
    g.audio.play('coin')
    this.ui.toast('Sigue el cuadro amarillo del minimapa')
  }
  private async deliver() {
    const g = this.g,
      j = this.job!
    if (j.stops[j.i].door) {
      const d = j.stops[j.i].door!
      g.yaw = Math.atan2(-d.nx, -d.nz)
      g.mode = 'busy'
      g.me.pose = 'knock'
      g.audio.play('knock')
      await wait(800)
      g.audio.play('door')
      g.mode = 'walk'
      const n = nombra(undefined, Math.random())
      this.ui.say(n, j.done, rolDe(undefined, n))
    } else if (j.vuelve) this.ui.say(j.vuelve.quien, j.vuelve.t, j.vuelve.voz)
    const need = j.stops[0].need
    if (need && this.s.d.bag[need]) this.s.add(need, -1)
    this.advance()
  }
  /** Recado que pide alguien en la calle. Se paga, se puede repetir y no cuenta para el final. */
  async recado(o: Recado, voz: string, x: number, z: number) {
    const g = this.g
    if (this.job) return
    this.back = { x, z, y: g.y, yaw: g.yaw }
    const ds = this.doors(o.paradas, o.distancia[0], o.distancia[1]),
      stops: Stop[] = ds.map((d, i) => ({
        x: d.x + d.nx * 0.7,
        z: d.z + d.nz * 0.7,
        name: o.paradas > 1 ? `Casa ${i + 1} de ${o.paradas}` : 'La casa',
        door: d,
      }))
    if (!stops.length) return
    if (o.vuelve) stops.push({ x, z, name: `Volver con ${o.quien}` })
    let dist = 0,
      px = x,
      pz = z
    for (const s of stops) {
      dist += Math.hypot(s.x - px, s.z - pz)
      px = s.x
      pz = s.z
    }
    const left = Math.round(50 + dist / 4.6 + stops.length * 14),
      i = await this.ui.card(
        o.titulo,
        `${o.pide}\n${Math.round(dist / 10) * 10} metros en ${Math.floor(left / 60)} min ${left % 60} s.`,
        [{ t: 'Hacerle el recado', price: `hasta ${jobPay(dist, left * 0.5, 0)} €`, main: true }],
        { close: 'Ahora no', voz: [voz, o.pide] },
      )
    if (i !== 0) return
    this.damage = 0
    this.job = {
      from: 'recado',
      title: o.titulo,
      stops,
      i: 0,
      left,
      total: left,
      dist,
      done: o.puerta,
      vuelve: o.vuelve ? { quien: o.quien, voz, t: o.vuelve } : undefined,
    }
    g.audio.play('coin')
    this.ui.toast('Sigue el cuadro amarillo del minimapa')
  }
  private advance() {
    const j = this.job!
    j.i++
    if (j.i < j.stops.length) {
      this.g.audio.play('coin')
      return
    }
    const p = j.pay ?? jobPay(j.dist, j.left, this.damage)
    this.s.earn(p)
    this.g.audio.play('win')
    this.ui.toast(`Encargo completado: +${p} €`, 'good', 3400)
    this.job = null
    this.s.emit({ type: 'deliver', id: j.from })
    this.s.emit({ type: 'job', id: j.from })
  }

  async busted() {
    const g = this.g
    g.mode = 'busy'
    const c = g.car
    g.audio.siren(0)
    g.audio.play('fail')
    const quien = cuerpo(this.s.d.wanted)
    const r = this.s.bust()
    let devuelve = false
    for (const [k, n] of Object.entries(this.robado)) {
      const q = Math.min(n, this.s.d.bag[k] ?? 0)
      if (q > 0) {
        this.s.add(k, -q)
        devuelve = true
      }
    }
    this.robado = {}
    g.life.chase(0, 0, 0, 0, 0, false, 0, 0)
    g.me.pose = 'idle'
    const alto =
      quien === 'ejercito'
        ? DICE.altoEjercito
        : quien === 'mossos'
          ? DICE.altoMossos
          : pick([DICE.alto[0], DICE.alto[c ? 1 : 2], DICE.alto[3]])
    await this.ui.card(
      { police: 'Alto, Guàrdia Municipal', mossos: "Alto, Mossos d'Esquadra", ejercito: 'Alto, Ejército de Tierra' }[quien],
      `${alto}\n${r.paid ? `Pagas una multa de ${eur(r.fine)}.` : `Multa de ${eur(r.fine)}. No llevas bastante: queda pendiente en el Ajuntament.`}${c && !c.owned ? '\nEl coche vuelve con su dueño.' : ''}${devuelve ? '\nLo que te llevaste del bonÀrea vuelve a la tienda.' : ''}`,
      [],
      { close: 'Entendido', voz: [{ police: 'agente', mossos: 'mossos', ejercito: 'ejercito' }[quien], alto] },
    )
    if (c) {
      g.exitCar(true)
      if (!c.owned) {
        c.root.removeFromParent()
        g.extras = g.extras.filter(v => v !== c)
      }
    }
    g.mode = 'walk'
    if (g.ext.inPool(g.x, g.z) && !g.paid) {
      const e = g.ext.gate,
        q = g.free(e.x + e.nx * 3, e.z + e.nz * 3)
      g.x = q[0]
      g.z = q[1]
      g.y = g.map.ground(q[0], q[1], 1e4)
    }
    g.save()
  }

  // ---- interfaz ----
  goal(): { x: number; z: number; name: string } | null {
    const g = this.g,
      j = this.job?.stops[this.job.i]
    if (j) return j
    const r = ruta(this.s)
    if (r.activa) return g.map.place(etapas[r.etapa].id)
    if (g.target) return g.target
    if (g.encargo && !Number.isNaN(g.encargo.x)) return g.encargo
    const q = this.s.d.mission,
      m = q && this.s.missions.get(q.id)
    if (!q || !m) return null
    const s = m.steps[q.step],
      k = STEP_PLACE[`${s.on}:${s.id ?? ''}`]
    if (!k) return null
    if (k === '@car') return g.mine && { x: g.mine.x, z: g.mine.z, name: 'Tu coche' }
    if (k === '@petanca') return { ...pistaCerca(g.x, g.z), name: 'Pista de petanca' }
    const p = g.map.place(k)
    return { x: p.x, z: p.z, name: p.name }
  }
  hud() {
    const g = this.g,
      t = this.goal(),
      P = this.back && g.room ? this.back : g,
      d = t ? Math.hypot(t.x - P.x, t.z - P.z) : 0,
      m = d > 950 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(d / 5) * 5} m`
    if (++this.mm % 3 === 0 && !g.room)
      this.ui.mini(
        g.map,
        g.x,
        g.z,
        g.car ? g.car.yaw : g.yaw,
        g.map.places,
        t,
        g.life.cops.map(c => c.v),
        g.car ? 150 : 95,
      )
    if (g.mode === 'busy') return
    const j = this.job,
      q = this.s.d.mission,
      M = q && this.s.missions.get(q.id)
    if (j) {
      const l = Math.ceil(j.left)
      this.ui.goal(j.stops[j.i].name, `${m}${j.total ? `, quedan ${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}` : ''}`)
      if (j.total && l === 20 && this.warn !== 20) this.ui.toast('Quedan 20 segundos', 'bad')
      this.warn = l
    } else if (this.s.d.ruta?.activa) {
      const r = this.s.d.ruta
      this.ui.goal(t?.name ?? 'Ruta', `${m} · ${Math.ceil(r.segundos)} s · Salud ${r.salud} · ♥ ${r.vidas}`)
    } else if (g.target) {
      this.ui.goal(g.target.name, m)
      if (d < 12) {
        g.target = null
        this.ui.toast('Has llegado', 'good')
      }
    } else if (g.encargo) this.ui.goal(g.encargo.name, Number.isNaN(g.encargo.x) ? '' : m)
    else if (q && M) {
      const s = M.steps[q.step]
      this.ui.goal(s.text, [s.count ? `${q.n} de ${s.count}` : '', t && d > 8 ? m : ''].filter(Boolean).join(', '))
    } else this.ui.goal('')
  }
  /** Botón de la mochila. */
  async bolsa() {
    if (this.busy || this.ui.open || this.g.mode === 'busy' || this.g.mode === 'home') return
    await mochila(this.g)
  }
  private async reto() {
    const s = this.s,
      r = ruta(s),
      e = etapas[r.etapa]
    const pista = secretos.find(a => !r.secretos.includes(a.id))?.pista ?? 'Todos los escondites encontrados.'
    const i = await this.ui.card(
      'Ruta del Borràs',
      [
        e ? `${e.accion} · ${this.g.map.place(e.id).name} · ${Math.ceil(r.segundos)} s. Acércate a pie.` : 'Ruta completada',
        'Cada plazo agotado resta 50 de salud. A cero pierdes una vida. Conservas las etapas y los premios.',
        `Salud ${r.salud} · ♥ ${r.vidas} · Secretos ${r.secretos.length}/3`,
        pista,
      ].join('\n'),
      e ? [{ t: r.activa ? 'Pausar ruta' : !r.vidas ? 'Reintentar con 3 vidas' : 'Activar ruta' }] : [],
    )
    if (i === 0 && e) {
      if (r.activa) r.activa = false
      else iniciar(s)
      this.g.save()
    }
  }
  async menu() {
    const g = this.g,
      s = this.s,
      c = g.car ?? g.mine,
      // un coche en llamas ya no lo salva la grúa
      broken = !!g.car && (g.car.health <= 0 ? !!g.car.m.two : g.car.fuel <= 0),
      i = await this.ui.card(
        'Pausa',
        `Día ${s.d.day}. Llevas ${eur(s.d.money)}${s.d.fines ? ` y debes ${eur(s.d.fines)} en multas` : ''}.`,
        [
          { t: 'Abrir el mapa', main: true },
          { t: 'Fichas de patrimonio', sub: `${s.d.cards.length} de ${HERITAGE.length}` },
          { t: 'Mochila', sub: Object.keys(s.d.bag).length ? '' : 'Vacía' },
          {
            t: broken ? 'Llamar a la grúa' : 'Volver a la calle',
            sub: broken ? 'Repara lo justo y pone gasolina' : 'Si te has quedado atascado',
            price: broken ? '20 €' : '',
          },
          ...(this.job ? [{ t: 'Abandonar el encargo', sub: this.job.title }] : [{ t: 'Cambiar de aspecto' }]),
          { t: 'Ajustes' },
          { t: 'Sobre el juego' },
          { t: 'Ruta del Borràs', sub: 'Reto opcional y escondites' },
          { t: 'Tu escala', sub: 'Qué puedes comprar y cuánto te falta' },
          { t: 'Armas y objetos', sub: 'Qué tienes, qué falta y dónde encontrarlo' },
          { t: 'Zona de prueba: el azud', sub: 'Los once efectos nuevos, junto al río' },
          { t: 'Guardar y salir', sub: 'Continúa otro día o finaliza la partida' },
        ],
        { close: 'Seguir jugando' },
      )
    void c
    if (i === 0) g.openMap()
    if (i === 1) return this.album()
    if (i === 2) return mochila(this.g)
    if (i === 7) return this.reto()
    if (i === 8) return progreso(this.g)
    if (i === 9) return arsenalMenu(this.g)
    if (i === 10) this.alAzud()
    if (i === 11) return salir(this.g)
    if (i === 3) this.unstick(broken)
    if (i === 4) {
      if (this.job) {
        this.job = null
        this.ui.toast('Encargo abandonado')
      } else if (g.mode === 'walk' && !g.room) {
        const h = g.ui.hud
        h.hidden = true
        const p = [g.x, g.y, g.z, g.yaw],
          cam = (g as unknown as { homeCam: unknown }).homeCam
        g.mode = 'home'
        const l = await maker((k, t, p) => g.showcase(k, t, p), s.d.look)
        g.cam.clearViewOffset()
        ;[g.x, g.y, g.z, g.yaw] = p
        ;(g as unknown as { homeCam: unknown }).homeCam = cam
        s.d.look = l
        firma(l)
        g.me.setLook(l)
        g.mode = 'walk'
        h.hidden = false
        g.save()
      } else this.ui.toast('Hazlo de pie y en la calle')
    }
    if (i === 5) return this.settings()
    if (i === 6) await sobre(this.ui)
  }
  /** Lleva a la tarima del azud, de pie y mirando al salto. */
  alAzud() {
    const g = this.g
    if (g.mode !== 'walk' || g.room || g.car || this.s.d.wanted) {
      this.ui.toast('Ve de pie, en la calle y sin que te busque la policía')
      return
    }
    g.x = TARIMA.x - 1
    g.z = TARIMA.z + 1
    g.y = TARIMA.y
    g.yaw = g.camYaw = Math.atan2(240 - g.x, 228 - g.z)
    this.ui.toast('El azud del Borràs: prueba a venir al amanecer y de noche', 'good', 4200)
  }
  private unstick(tow: boolean) {
    const g = this.g
    if (tow && g.car) {
      if (!this.s.pay(20)) this.s.d.fines += 20
      g.car.health = Math.max(40, g.car.health)
      g.car.fuel = Math.max(12, g.car.fuel)
    }
    if (g.room) {
      void this.leave()
      return
    }
    if (g.mode === 'sit') this.stand()
    const r = g.map.nearestRoad(g.x, g.z)
    if (g.car) {
      g.car.set(r.x, r.z, r.dir, g.map)
      g.car.sunk = false
    } else {
      const q = g.free(r.x, r.z)
      g.x = q[0]
      g.z = q[1]
      g.y = g.map.ground(q[0], q[1], 1e4)
    }
  }
  private async album(): Promise<void> {
    const l = HERITAGE.map(h => ({
        t: this.s.d.cards.includes(h.id) ? h.title : `${h.title} (por descubrir)`,
        off: !this.s.d.cards.includes(h.id),
      })),
      i = await this.ui.card('Fichas de patrimonio', 'Lee la placa de cada monumento para guardar su ficha.', l)
    if (i >= 0) {
      const h = HERITAGE[i]
      await this.ui.card(h.title, h.text, [], { img: `${h.id}.webp`, html: `<p style="font-size:14px">Fuente: ${esc(h.src)}</p>` })
      return this.album()
    }
  }
  private async settings(): Promise<void> {
    const g = this.g,
      d = this.s.d,
      p = this.ui.card(
        'Ajustes',
        '',
        [
          { t: 'Calidad de imagen', price: d.quality < 0 ? 'Automática' : ['Baja', 'Media', 'Alta'][d.quality] },
          { t: 'Efecto de la cerveza', sub: 'Vista borrosa, balanceo y vibración', price: d.suave ? 'Reducido' : 'Completo' },
          {
            t: 'Desenfoque al conducir',
            sub: 'Solo en calidad alta y con el efecto completo',
            price: d.suave || d.nitido ? 'No' : 'Sí',
            off: d.suave,
          },
          { t: 'Idioma de los diálogos', sub: 'Las voces no cambian: se añade la traducción', price: LENGUA[idioma()] },
          ...(pantalla === 'no' ? [] : [{ t: 'Pantalla completa', price: dentro() ? 'Sí' : 'No' }]),
        ],
        {
          html: `<label class="field"><span>Música</span><input type="range" id="vm" min="0" max="1" step=".05" value="${d.volume.music}"></label><label class="field"><span>Efectos</span><input type="range" id="vf" min="0" max="1" step=".05" value="${d.volume.fx}"></label><label class="field"><span>Voces</span><input type="range" id="vv" min="0" max="1" step=".05" value="${d.volume.voz ?? 1}"></label>`,
          close: 'Listo',
        },
      ),
      a = $<HTMLInputElement>('#vm'),
      b = $<HTMLInputElement>('#vf'),
      c = $<HTMLInputElement>('#vv')
    a.oninput =
      b.oninput =
      c.oninput =
        () => {
          d.volume = { music: +a.value, fx: +b.value, voz: +c.value }
          g.audio.setVolume(d.volume)
        }
    b.onchange = () => g.audio.play('coin')
    c.onchange = () => this.ui.onVoz('barra', DICE.pongo)
    const r = await p
    if (r === 1) {
      d.suave = !d.suave
      return this.settings()
    }
    if (r === 2) {
      d.nitido = !d.nitido
      return this.settings()
    }
    if (r === 3) {
      eligeIdioma(idioma() === 'es' ? 'ca' : 'es')
      return this.settings()
    }
    if (r === 4) {
      if (pantalla === 'iphone') await this.ui.card('Jugar a pantalla completa', EN_IPHONE, [], { close: 'Entendido' })
      else if (!(await alterna())) this.ui.toast(NO_DEJA, 'bad')
      return this.settings()
    }
    if (r === 0) {
      d.quality = d.quality >= 2 ? -1 : d.quality + 1
      g.setQuality(d.quality < 0 ? 1 : d.quality)
      return this.settings()
    }
    g.save()
  }
}
