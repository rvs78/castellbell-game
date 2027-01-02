/** Núcleo del juego: escena, bucle, movimiento, cámara, conducción y policía. */
import { Tapados } from './world/tapados'
import type { Escenario } from './juegos/escenario'
import { DESPEJES, FIJOS } from './places/suelo'
import * as THREE from 'three'
import { WorldMap, Level } from './world/map'
import { Terrain } from './world/terrain'
import { buildTown, buildRoads, buildWater, waterUniforms, night } from './world/town'
import { aguaCanal } from './world/rio'
import { Forest, Sky } from './world/nature'
import { Life, POSTURA } from './world/life'
import { Exterior, SQUARES } from './places/exterior'
import { Room } from './places/interior'
import type { Look, Pose } from './player/avatar'
import { Hero, Figure, human, heroLook, eye as peopleEye } from './player/people'
import { Input } from './player/input'
import { Vehicle, modelo } from './vehicles/vehicle'
import { clave, duracion, grabada } from './audio/voces'
import { barniza, luz, puesto } from './vehicles/cars'
import { ojos } from './vehicles/bikes'
import { Cuadro } from './vehicles/cuadro'
import { impacto } from './systems/golpes'
import { TOPE, vigentes } from './systems/ley'
import { ritmo } from './systems/vital'
import { State, Save, newSave, isFesta, poolOpen, WEEK } from './systems/state'
import { Audio, type Estilo, giro } from './audio/audio'
import { UI, $ } from './ui/ui'
import { MISSIONS } from './places/content'
import { Actions } from './systems/actions'
import { nivel } from './world/geo'
import { punetazo } from './systems/pelea'
import { MODULOS } from './systems/modulos'
import { CHAT_URL } from './ui/chat-url'
const GLOBO =
  '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/></svg>'
import { conZoom } from './systems/balistica'
import { guarda as guardaArma, siguiente as cambiaArma } from './systems/arsenal'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Post, tonos } from './world/post'
import { Grass, Balconies } from './world/detail'
import { Cerca } from './world/cerca'
import { SombraLejana } from './world/lejos'
import { Reflejo } from './world/reflejo'
import { Azud } from './world/azud'
import { surf, cotaSuelo, luzRebotada, vitrina } from './world/surface'
import { abierto } from './systems/horario'
import { hornea } from './world/horno'
import { onda } from './world/rio'
import { Portada } from './world/portada'
import { almacen } from './systems/partida'
import { buildSerra, buildContainers, Limits, LIMIT } from './world/surround'
import { Fireworks, Polvo } from './world/fireworks'
import { Particulas } from './world/particulas'
import { Derrape } from './world/derrape'
import { aterriza } from './systems/heridas'
import { cuenta, tarjeta, tramo } from './ui/estadisticas'

type Mode = 'home' | 'walk' | 'sit' | 'drive' | 'busy'
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)),
  V = THREE.Vector3
/** Rincón del coche escondido: x, z y orientación. */
const ESCONDITE: [number, number, number] = [-593, -827, 2.93]
export class Game {
  scene = new THREE.Scene()
  cam = new THREE.PerspectiveCamera(62, 1, 0.15, 12000)
  r: THREE.WebGLRenderer
  sky: Sky
  terrain!: Terrain
  forest!: Forest
  ext!: Exterior
  life!: Life
  input: Input
  audio = new Audio()
  state!: State
  act!: Actions
  me!: Hero
  fire!: Fireworks
  /** Chispas y polvo de cerca. */ chispa!: Fireworks
  /** Humo, fuego, chispas y agua de las explosiones y del río. */ particulas!: Particulas
  /** Encargo en curso: adónde ir. */ encargo: { x: number; z: number; name: string } | null = null
  /** Estado que los módulos enseñan a las pruebas de juego. */ expuesto: Record<string, unknown> = {}
  mode: Mode = 'home'
  room: Room | null = null
  x = 0
  y = 0
  z = 0
  vy = 0
  yaw = 0
  swim = false
  air = false
  car: Vehicle | null = null
  mine: Vehicle | null = null
  /** Moto, bici o patinete propio. */ dos: Vehicle | null = null
  private caida = 0
  /** Tirado en el suelo. */
  get enSuelo() {
    return this.caida > 0
  }
  tumbado(on: boolean) {
    this.caida = on ? 2 : 0
  }
  /** Sacudida de la cámara, de 0 a 1. */ private temblor = 0
  sacude(k: number) {
    this.temblor = Math.max(this.temblor, k)
  }
  /** Resplandor de una explosión sobre lo que hay alrededor: lo da una de las dos farolas, para no recompilar materiales. */
  private fogata = { x: 0, y: 0, z: 0, k: 0 }
  fogonazo(x: number, y: number, z: number, f: number) {
    this.fogata = { x, y, z, k: f }
  }
  private vuelo = [0, 0]
  private tic = 0
  extras: Vehicle[] = []
  paid = false
  quality = 2
  fps = 60
  time = 0
  /** Efecto de la bebida, de 0 a 1. */ ebrio = 0
  /** Cámara fija de un minijuego: desde dónde y hacia dónde. */ fija: [THREE.Vector3, THREE.Vector3] | null = null
  camYaw = 0
  camPitch = 0.22
  camDist = 4.6
  private eye = new V()
  private look = 0
  private stepT = 0
  private tick = 0
  private saveT = 0
  private last = 0
  private slow = 0
  private radarT = 0
  private drunkT = 0
  private bellH = -1
  private lamps = [new THREE.PointLight('#ffcf8a', 0, 17, 1.4), new THREE.PointLight('#ffcf8a', 0, 17, 1.4)]
  private head = new THREE.SpotLight('#fff0cf', 0, 46, 0.55, 0.6, 1.1)
  speed = 0
  radio = -1
  target: { x: number; z: number; name: string } | null = null
  mapGroup = new THREE.Group()
  private town!: THREE.Object3D
  private roads!: THREE.Object3D
  private derrape!: Derrape
  private dancers: Figure[] = []
  limits!: Limits
  tapados!: Tapados
  private post: Post
  private roomEnv: THREE.Texture | null = null
  private grass!: Grass
  private balconies!: Balconies
  private volumen!: Cerca
  constructor(
    public map: WorldMap,
    public ui: UI,
    canvas: HTMLCanvasElement,
  ) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2.5, powerPreference: 'high-performance' })
    this.r.shadowMap.enabled = true
    this.r.shadowMap.type = THREE.PCFShadowMap
    tonos(this.r)
    this.post = new Post(this.r)
    this.sky = new Sky(this.scene, this.r)
    this.input = new Input(canvas, $('#stick'), $('#knob'), $('#wheel'))
    this.scene.add(...this.lamps, this.head, this.head.target)
    this.setQuality(
      +(new URLSearchParams(location.search).get('calidad') ?? (this.sinTarjeta() ? 0 : matchMedia('(pointer:coarse)').matches ? 1 : 2)),
    )
    addEventListener('resize', () => this.resize())
    this.resize()
    this.avisa(canvas)
  }
  /** Cuenta, sin más datos, con qué familia de tarjeta se juega y si algo deja de dibujarse. */
  private avisa(canvas: HTMLCanvasElement) {
    cuenta('gpu', tarjeta(this.grafica()))
    canvas.addEventListener('webglcontextlost', () => cuenta('fallo', 'contexto'))
    let dicho = false
    this.r.debug.onShaderError = (gl, programa, vertices, fragmentos) => {
      console.error(
        'Un efecto gráfico no compila:',
        gl.getProgramInfoLog(programa),
        gl.getShaderInfoLog(vertices),
        gl.getShaderInfoLog(fragmentos),
      )
      if (!dicho) cuenta('fallo', 'sombreador')
      dicho = true
    }
  }
  /** Construye el pueblo por pasos para que la barra de carga avance. */
  async build(progress: (n: number, t: string) => void, texturas: Promise<void>) {
    // un fotograma entre paso y paso: así la pantalla de carga llega a pintarlo
    const pause = () => new Promise(r => requestAnimationFrame(() => setTimeout(r))),
      m = this.map
    progress(0.5, 'Levantando el relieve…')
    await pause()
    this.terrain = new Terrain(m)
    await pause()
    this.ext = new Exterior(m)
    cotaSuelo(m)
    progress(0.62, 'Construyendo las casas…')
    await pause()
    const {
      root: town,
      balconies,
      remates,
    } = buildTown(
      m,
      this.ext.skip,
      new Set(m.places.filter(p => ['bar', 'shop', 'pharmacy', 'garage', 'police'].includes(p.kind)).map(p => p.g)),
    )
    this.town = town
    this.balconies = new Balconies(m, balconies)
    this.volumen = new Cerca(m, remates)
    this.grass = new Grass(m)
    progress(0.75, 'Asfaltando las calles…')
    await pause()
    onda.value = hornea(this.r, 'onda')
    const roads = (this.roads = buildRoads(m)),
      agua = buildWater(m),
      canal = aguaCanal()
    progress(0.84, 'Plantando los árboles…')
    await pause()
    this.forest = new Forest(m)
    const bins = buildContainers(m, [...this.ext.seats, ...m.places], this.ext.borras.bins)
    this.limits = new Limits(m)
    this.tapados = new Tapados(m)
    this.scene.add(bins.mesh, this.limits.group, buildSerra(m.serra, this.sky.fog.color, m))
    this.life = new Life(m, this.ext.seats, bins.sites)
    for (const [x, z, r] of DESPEJES) this.life.despeja(x, z, r)
    for (const q of FIJOS) this.life.fija(q)
    this.life.onHonk = () => this.audio.play('horn', 0.3)
    this.life.train.onArrive = () => {
      if (this.near('renfe') < 160) this.audio.play('whistle')
    }
    this.fire = new Fireworks(this.scene)
    this.chispa = new Fireworks(this.scene, 0.11)
    this.particulas = new Particulas(this.scene)
    this.derrape = new Derrape(this.scene, roads)
    this.azud = new Azud(m, m.fino!)
    this.mapGroup.add(this.terrain.group, town, roads, agua.rio, agua.piscinas, canal, this.ext.group, this.azud.group)
    this.mapGroup.add(this.volumen.aleros)
    this.scene.add(this.volumen.bordes, this.grass.mesh, this.balconies.group, this.mapGroup, this.forest.group, this.life.group)
    this.lejana = new SombraLejana(this.scene, this.sky.sun, [this.mapGroup, this.forest.group])
    this.reflejo = new Reflejo(this.scene, m, [agua.rio, agua.piscinas, canal, this.azud.agua], [this.mapGroup], this.forest.group, {
      on: () => this.azud.aqui,
      ve: [this.terrain.group, this.azud.group],
    })
    this.setQuality(this.quality)
    this.ui.bake(m)
    this.me = new Hero(heroLook(0), false)
    this.me.root.visible = false
    this.scene.add(this.me.root)
    progress(0.92, 'Abriendo los bares…')
    // las texturas se bajan mientras se construye: solo hacen falta para dibujar
    await Promise.all([texturas, pause()])
    this.wire()
    requestAnimationFrame(t => {
      this.last = t
      this.loop(t)
    })
    // la barra de carga sigue hasta que los sombreadores están listos
    for (let i = 0; this.compila && i < 200; i++) await new Promise(r => setTimeout(r, 30))
  }
  near(id: string) {
    const p = this.map.place(id)
    return Math.hypot(p.x - this.x, p.z - this.z)
  }
  private lejana?: SombraLejana
  private reflejo?: Reflejo
  azud!: Azud
  /** Sombreadores: 2, por pedir; 1, compilándose en segundo plano, con la última imagen en pantalla; 0, listos. */
  private compila = 2
  private prepara() {
    // sin esta extensión no hay segundo plano: se compila al dibujar, como siempre
    if (!this.r.extensions.has('KHR_parallel_shader_compile')) return (this.compila = 0)
    this.compila = 1
    const listo = () => {
      if (this.compila === 1) this.compila = 0
    }
    void this.post.compila(this.scene, this.cam, this.quality).then(listo, listo)
    // en un controlador muy lento se sigue jugando igual
    setTimeout(listo, 4000)
    return 1
  }
  setQuality(q: number) {
    if (q !== 0 && q !== 1 && q !== 2) q = 1
    if (q !== this.quality) this.compila = 2
    this.quality = q
    this.r.setPixelRatio(Math.min(devicePixelRatio, [1, 1.35, 2][q]))
    this.sky.sun.castShadow = q > 0
    surf.uDet.value = q
    nivel.q = q
    const sh = this.sky.sun.shadow
    sh.normalBias = q > 1 ? 0.028 : 0.05
    sh.radius = q > 1 ? 1.5 : 1
    if (sh.mapSize.x !== (q > 1 ? 2048 : 1024)) {
      sh.mapSize.setScalar(q > 1 ? 2048 : 1024)
      sh.map?.dispose()
      sh.map = null
    }
    this.sky.fog.far = [2600, 3600, 4200][q]
    this.lejana?.ajusta(q > 1)
    barniza(q > 0)
    void luzRebotada(q > 1)
  }
  private resize() {
    this.r.setSize(innerWidth, innerHeight, false)
    this.cam.aspect = innerWidth / innerHeight
    this.lente()
  }
  private wire() {
    const i = this.input,
      u = this.ui
    i.hold($('#bJump'), () => {
      i.jump = true
    })
    i.toca($('#bBag'), () => void this.act.bolsa())
    $('#bCesta').onclick = () => void this.act.verCesta()
    if (CHAT_URL) {
      const b = $('#bChat')
      b.hidden = false
      b.innerHTML = GLOBO
      b.onclick = () => void import('./ui/chat').then(m => m.abre(this)).catch(() => this.ui.toast('El chat no se ha podido abrir'))
    }
    i.apunta($('#bUse'), $('#bNo'))
    i.toca($('#bGuarda'), () => guardaArma(this))
    i.hold($('#bRun'), () => {
      i.corre = !i.corre
      $('#bRun').setAttribute('aria-pressed', String(i.corre))
    })
    i.hold($('#bExit'), () => {
      i.exit = true
    })
    i.hold($('#bHorn'), () => {
      i.horn = true
    })
    i.hold($('#bCam'), () => this.vista())
    i.hold($('#bGear'), () => this.cambia())
    i.hold($('#rPrev'), () => this.nextRadio(-1))
    i.hold($('#rNext'), () => this.nextRadio())
    i.hold($('#rOff'), () => this.sintoniza(this.radio < 0 ? this.ultima : -1))
    $('#rDial').onclick = () => {
      this.dial()
      u.emisoras()
    }
    i.hold(
      $('#bGas'),
      () => {
        i.gas = 1
      },
      () => {
        i.gas = 0
      },
    )
    i.hold(
      $('#bBrake'),
      () => {
        i.gas = -1
      },
      () => {
        i.gas = 0
      },
    )
    i.toca($('#act'), () => {
      i.action = true
    })
    $('#menu').onclick = () => void this.act.menu()
    $('#mini').onclick = () => this.openMap()
    addEventListener('keydown', e => {
      if (u.open || this.mode === 'home' || this.mode === 'busy' || (e.target as HTMLElement).tagName === 'INPUT') return
      if (e.code === 'KeyM') this.openMap()
      if (e.code === 'KeyI') void this.act.bolsa()
      if (e.code === 'KeyQ' && !this.car) guardaArma(this)
      if (e.code === 'KeyT' && !this.car && !this.brio) cambiaArma(this)
      if (this.car) {
        if (e.code === 'KeyR') this.nextRadio()
        if (e.code === 'KeyC') this.vista()
        if (e.code === 'KeyX') this.cambia()
      }
      if (e.code === 'Escape') void this.act.menu()
    })
    u.onOpen = o => {
      i.enabled = !o
      i.release()
      i.keys.clear()
      i.take('action')
      // quien cierra una ficha con dos toques no debe pulsar lo que hay debajo
      if (!o) this.act?.calla(0.45)
    }
    u.onClick = () => this.audio.play('click')
    u.onVoz = (rol, t = '') => {
      if (rol && grabada(clave(rol, t))) void this.audio.di(clave(rol, t))
      else this.audio.calla()
      return rol ? duracion(rol, t) : 0
    }
    this.audio.onTrack = () => this.dial()
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.save()
    })
  }
  openMap() {
    this.ui.bigMap(this.map, this.x, this.z, this.car ? this.car.yaw : this.yaw, this.target, t => {
      this.target = t
      this.ui.toast(t ? `Destino: ${t.name}` : 'Destino quitado')
    })
  }
  nextRadio(k = 1) {
    const n = this.audio.stations.length
    this.sintoniza(this.radio < 0 ? (k > 0 ? 0 : n - 1) : (this.radio + k + n) % n)
  }
  /** Empieza o retoma una partida. */
  begin(d: Save, fresh: boolean) {
    this.finPortada()
    this.state = new State(d, almacen())
    for (const m of MISSIONS) this.state.missions.set(m.id, m)
    this.state.onMission = (m, step, end) => {
      if (end) {
        cuenta('mision', m.id)
        this.audio.play('win')
        this.ui.toast(`${m.title}: completado, +${m.reward} €`, 'good', 3600)
      }
    }
    this.audio.volume = d.volume
    this.audio.start()
    this.audio.setVolume(d.volume)
    if (d.quality >= 0) this.setQuality(d.quality)
    this.foco.intensity = 0
    this.me.setLook(d.look)
    this.me.tilt = 0
    this.me.root.visible = true
    const p = this.map.place('lacova')
    if (fresh) {
      const q = this.free(p.x + p.nx * 4.6, p.z + p.nz * 4.6)
      this.x = q[0]
      this.z = q[1]
      this.y = this.map.ground(this.x, this.z, 1e4)
      this.yaw = Math.atan2(p.x - this.x, p.z - this.z)
      d.car = { id: 'kadett', color: '#5f86a5', health: 72, fuel: 34 }
      this.state.start('arrivada')
    } else {
      ;[this.x, this.y, this.z] = d.pos
      // una partida antigua pudo guardarse más allá de las vallas de ahora
      if (!this.map.inside(this.x, this.z, 18)) {
        ;[this.x, this.z] = this.map.dentro(this.x, this.z, 24)
        this.y = this.map.ground(this.x, this.z, 1e4)
      }
      this.yaw = 0
      const q = this.free(this.x, this.z)
      this.x = q[0]
      this.z = q[1]
      this.y = this.map.ground(this.x, this.z, this.y + 2)
    }
    this.radio = d.radio ?? 0
    this.ultima = Math.max(0, this.radio)
    this.dentro = !!d.dentro
    this.camYaw = this.yaw
    this.mode = 'walk'
    this.act = new Actions(this)
    this.bringCar()
    this.bringCar(undefined, 'dos')
    this.cam.clearViewOffset()
    this.ui.mode('walk')
    this.ui.hud.hidden = false
    this.eye.set(0, 0, 0)
    this.compila = 2
    this.save()
    cuenta('partida', fresh ? 'nueva' : 'continuar')
    cuenta('cal', this.quality)
    // con la partida ya en marcha, a qué ritmo se dibuja
    setTimeout(() => !document.hidden && cuenta('fps', tramo(this.fps)), 20_000)
  }
  /** Coloca el coche propio en la calle más próxima. */
  bringCar(near?: { x: number; z: number }, k: 'car' | 'dos' = 'car') {
    const c = this.state.d[k],
      old = k === 'car' ? this.mine : this.dos
    if (!c) return
    if (old) {
      if (this.car === old) return
      old.root.removeFromParent()
      this.extras = this.extras.filter(v => v !== old)
    }
    const v = new Vehicle(modelo(c.id), c.color)
    // una partida guardada con el coche en llamas no debe empezar con una explosión
    v.health = Math.max(12, c.health)
    v.fuel = c.fuel
    v.owned = true
    const best = this.plaza(near ?? this)
    if (best) v.set(...best, this.map)
    if (k === 'car') this.mine = v
    else this.dos = v
    this.extras.push(v)
    this.scene.add(v.root)
  }
  /** Hueco junto a la acera más próximo a un punto. */
  private plaza(o: { x: number; z: number }) {
    const others = [...this.life.all(), ...this.extras]
    let best: [number, number, number] | null = null,
      bd = 1e9
    for (const r of this.map.roads) {
      if (r.b || !['residential', 'tertiary', 'service', 'living_street', 'unclassified'].includes(r.k)) continue
      for (let i = 3; i + 3 < r.p.length; i += 3) {
        const d = Math.hypot(r.p[i] - o.x, r.p[i + 2] - o.z)
        if (d < 5 || d > bd) continue
        const dx = r.p[i + 3] - r.p[i - 3],
          dz = r.p[i + 5] - r.p[i - 1],
          l = Math.hypot(dx, dz) || 1,
          k = Math.max(0, r.w / 2 - 1.2),
          x = r.p[i] - (dz / l) * k,
          z = r.p[i + 2] + (dx / l) * k
        if (
          [2.2, 0, -2.2].some(t => this.map.blocked(x + (dx / l) * t, z + (dz / l) * t, 1, this.map.terrain(x, z) + 0.5)) ||
          others.some(q => Math.hypot(q.x - x, q.z - z) < 5) ||
          this.ext.seats.some(s => Math.hypot(s.x - x, s.z - z) < 2)
        )
          continue
        bd = d
        best = [x, z, Math.atan2(dx, dz)]
      }
    }
    return best
  }
  /** El Testarossa: uno solo, escondido siempre en el mismo sitio hasta que alguien lo encuentra. */
  private tesoro: Vehicle | null = null
  private esconde() {
    const [X, Z, a] = ESCONDITE,
      t = this.tesoro,
      d = Math.hypot(X - this.x, Z - this.z),
      D = this.state.d
    if (t) {
      if (t !== this.car && Math.hypot(t.x - this.x, t.z - this.z) > 260) {
        t.root.removeFromParent()
        this.life.parked = this.life.parked.filter(v => v !== t)
        this.extras = this.extras.filter(v => v !== t)
        this.tesoro = null
      } else if (!D.tesoro && this.mode === 'walk' && Math.hypot(t.x - this.x, t.z - this.z) < 9) {
        D.tesoro = true
        this.audio.play('win')
        this.ui.toast('¡Un Ferrari Testarossa! Las llaves están puestas', 'good', 4200)
      }
      return
    }
    if (d < 190) {
      const v = (this.tesoro = new Vehicle(modelo('testarossa'), '#c4121a'))
      v.fuel = 55
      v.set(X, Z, a, this.map)
      this.life.despeja(X, Z, 8)
      this.life.parked.push(v)
      this.life.group.add(v.root)
    }
  }
  /** El vehículo propio se queda sin poder usarse hasta que el taller lo recupera. */
  pierde(v: Vehicle) {
    const c = { id: v.m.id, color: v.color, health: 20, fuel: 10 }
    if (v === this.mine) {
      this.state.d.car = c
      this.mine = null
      this.act.lost = true
    } else if (v === this.dos) {
      this.state.d.dos = c
      this.dos = null
    } else return false
    return true
  }
  /** Un vehículo destrozado deja de ser el del escondite: allí aparecerá otro. */
  olvida(v: Vehicle) {
    if (v === this.tesoro) this.tesoro = null
  }
  traeTesoro(near: { x: number; z: number }) {
    let v = this.tesoro
    if (v === this.car && v) return
    if (!v) v = this.tesoro = new Vehicle(modelo('testarossa'), '#c4121a')
    this.life.parked = this.life.parked.filter(q => q !== v)
    if (!this.extras.includes(v)) this.extras.push(v)
    v.fuel = 55
    v.health = 100
    v.sunk = false
    const b = this.plaza(near)
    if (b) v.set(...b, this.map)
    this.scene.add(v.root)
  }
  /** Punto libre más próximo para quedarse de pie. */
  free(x: number, z: number): [number, number] {
    for (let r = 0; r < 22; r += 0.8)
      for (let a = 0; a < 6.28; a += r ? 0.6 : 7) {
        const px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r,
          y = this.map.ground(px, pz, 1e4)
        if (
          !this.map.blocked(px, pz, 0.5, y + 0.4) &&
          !this.extras.concat(this.life.all()).some(v => Math.hypot(v.x - px, v.z - pz) < 2.4) &&
          this.map.water(px, pz) === null
        )
          return [px, pz]
      }
    return [x, z]
  }
  /** Guarda la partida. Devuelve si ha podido. */
  save() {
    if (!this.state || this.mode === 'home') return false
    const d = this.state.d,
      b = this.room ? this.act.back : null
    // dentro de un local las coordenadas son las de la sala: se vuelve a la puerta
    d.pos = b ? [b.x, b.y, b.z] : [this.x, this.y, this.z]
    this.guardado = 0
    if (this.mine) d.car = { id: this.mine.m.id, color: this.mine.color, health: this.mine.health, fuel: this.mine.fuel }
    if (this.dos) d.dos = { id: this.dos.m.id, color: this.dos.color, health: this.dos.health, fuel: this.dos.fuel }
    return this.state.save()
  }
  /** Segundos desde el último guardado. */ private guardado = 0

  private loop = (t: number) => {
    requestAnimationFrame(this.loop)
    const paso = (t - this.last) / 1000,
      real = Math.min(0.25, paso)
    this.last = t
    this.fps += (1 / Math.max(real, 0.001) - this.fps) * 0.04
    if (this.mode === 'home' && !this.escenario) {
      // la presentación va con el reloj: en un equipo lento los planos duran lo mismo, aunque se vean a saltos
      this.step(Math.min(1, paso))
      this.ritmo(paso)
    } else {
      const n = real > 0.05 ? Math.min(3, Math.ceil(real / 0.034)) : 1,
        dt = Math.min(real / n, 0.05)
      for (let i = 0; i < n; i++) this.step(dt, i === n - 1)
    }
    this.render(real)
  }
  /** Minijuego con escena propia: mientras dura, el pueblo ni avanza ni se dibuja. */
  escenario: Escenario | null = null
  /** Música de un juego que se dibuja sobre el pueblo o el local; sustituye a la del lugar. */
  fondo: Estilo | null = null
  step(dt: number, last = true) {
    if (this.escenario) {
      this.audio.siren(0)
      this.audio.band(this.escenario.volumen, this.escenario.musica)
      return
    }
    this.time += dt
    waterUniforms.uT.value = this.time
    if (this.mode === 'home') {
      this.homeCam(dt)
      return
    }
    if ((this.guardado += dt) > 20 && this.mode !== 'busy') this.save()
    const paused = this.ui.open
    // la sirena solo la mueve `police`: sin ella se quedaría sonando
    if (paused || this.room) this.audio.siren(0)
    if (!paused) {
      this.state.tick(dt, this.mode === 'walk' && this.corre)
      this.input.enabled = this.mode !== 'busy'
    }
    peopleEye.copy(this.cam.position)
    if (last) this.lookInput(dt)
    if (this.room) {
      this.room.update(dt)
      if (!paused && this.mode === 'walk') this.walk(dt, this.room)
    } else {
      if (!paused) {
        if (this.mode === 'walk') this.walk(dt, this.map)
        else if (this.mode === 'drive') this.drive(dt)
        this.police(dt)
      }
      this.life.update(paused ? 0 : dt, this.x, this.z, this.y, this.extras, this.quality, this.state.d.hour, this.mode === 'busy')
      this.fire.update(dt)
      this.chispa.update(dt)
      this.derrape.update(paused ? 0 : dt, this.mode === 'drive' ? this.car : null, this.quality, this.particulas)
      this.particulas.update(paused ? 0 : dt)
      this.azud.update(this, paused ? 0 : dt)
      for (const a of this.dancers) a.update(dt)
    }
    if (!paused && this.mode === 'sit') {
      this.input.take('jump')
    }
    if (!paused && this.mode !== 'busy' && this.input.take('action')) void this.act.fire()
    this.me.tilt = Math.max(0, this.state.d.drunk - 0.25) * 4
    if (this.caida > 0 && !paused) this.levanta(dt)
    if (!this.car) {
      this.me.root.position.set(this.x, this.y, this.z)
      this.me.root.rotation.y = this.yaw
    }
    this.me.update(dt, this.car ? 0 : this.speed)
    this.act.update(dt, paused)
    this.saveT += dt
    if (this.saveT > 12) {
      this.saveT = 0
      this.save()
    }
  }
  private lookInput(dt: number) {
    const [dx, dy, dz] = this.input.takeLook()
    // al apuntar, el giro es más fino
    if (this.tirador) {
      // con aumento, el giro se reduce en la misma proporción
      const k = (this.punteria < 0 ? 0.0044 : 0.0034) / this.zoom
      this.camYaw -= dx * k
      this.camPitch = Math.max(-1.2, Math.min(1.2, this.camPitch + dy * k * 0.85))
      // la rueda del ratón pasa de un arma a otra
      if (dz && this.time > this.rueda) {
        this.rueda = this.time + 0.25
        cambiaArma(this)
      }
    } else {
      this.camYaw -= dx * (this.punteria < 0 ? 0.0055 : 0.0032)
      this.camPitch = Math.max(this.punteria < 0 ? -0.35 : -0.6, Math.min(1.25, this.camPitch + dy * (this.punteria < 0 ? 0.0042 : 0.0026)))
      this.camDist = Math.max(2.4, Math.min(9, this.camDist + dz))
    }
    this.look = dx || dy ? 1.6 : Math.max(0, this.look - dt)
  }

  private corre = false
  /** Carrera a pie, de 0 a 1: abre el campo de visión, mueve la cámara y dibuja las líneas de velocidad. */
  private brida = 0
  private polvo = new Polvo(this.scene)
  private carrera(dt: number) {
    const k =
      this.mode === 'walk' && !this.car && !this.brio && !this.swim && this.corre ? Math.max(0, Math.min(1, (this.speed - 3) / 3.5)) : 0
    this.brida += (k - this.brida) * Math.min(1, dt * (k > this.brida ? 5 : 7))
    if (this.brida < 0.004 && !k) this.brida = 0
    this.polvo.update(dt)
    const v = this.brida.toFixed(2)
    if (v !== this.brizna) $('#prisa').style.opacity = this.brizna = v
    if (this.car && this.dentro) return
    this.zoom += ((this.tirador && this.punteria >= 0 ? this.aumento : 1) - this.zoom) * Math.min(1, dt * 11)
    if (Math.abs(this.zoom - 1) < 0.004) this.zoom = 1
    const fov = conZoom((innerWidth < innerHeight ? 74 : 60) + (this.state.d.suave ? 3 : 11) * this.brida, this.zoom)
    if (Math.abs(fov - this.cam.fov) > 0.02) {
      this.cam.fov = fov
      this.cam.updateProjectionMatrix()
    }
  }
  private brizna = ''
  private walk(dt: number, L: Level) {
    const i = this.input.read(),
      l = Math.min(1, Math.hypot(i.x, i.y)),
      fx = Math.sin(this.camYaw),
      fz = Math.cos(this.camYaw)
    let vx = 0,
      vz = 0
    const w = L.water(this.x, this.z),
      g0 = L.ground(this.x, this.z, this.y)
    this.swim = w !== null && w - g0 > 1.15 && this.y < w - 0.7
    const max =
      (this.swim ? (i.run ? 2.8 : 1.6) : this.brio ? (i.run ? 5.6 : 2.3) : i.run ? 7.2 : 2.4) *
      (this.brio || ritmo(this.state.d)) *
      (this.punteria < 0 ? 1 : i.run ? 0.25 : 0.55)
    this.corre = i.run && l > 0.12
    if (l > 0.12) {
      let dx = fx * i.y - fz * i.x,
        dz = fz * i.y + fx * i.x
      const n = Math.hypot(dx, dz) || 1,
        dr = this.state.d.drunk > 0.35 ? Math.sin(this.time * 1.7) * this.state.d.drunk * 0.7 : 0,
        a = Math.atan2(dx / n, dz / n) + dr
      this.yaw += angle(a - this.yaw) * Math.min(1, dt * 11)
      this.speed += (max * (i.run ? 1 : Math.max(0.45, l)) - this.speed) * Math.min(1, dt * 9)
      vx = Math.sin(a) * this.speed
      vz = Math.cos(a) * this.speed
      if (Math.abs(i.x) > 0.3 && !this.look) this.camYaw += angle(this.yaw - this.camYaw) * dt * 0.55
    } else this.speed = Math.max(0, this.speed - dt * 18)
    let nx = this.x + vx * dt,
      nz = this.z + vz * dt
    const q = L.collide(nx, nz, 0.32, this.y + 0.35)
    nx = q.x
    nz = q.z
    if (L === this.map) {
      for (const v of [...this.life.all(), ...this.extras])
        if (Math.abs(v.x - nx) < 5 && Math.abs(v.z - nz) < 5 && Math.abs(v.y - this.y) < 1.4) {
          const dx = nx - v.x,
            dz = nz - v.z,
            [s, c] = v.dir,
            f = dx * s + dz * c,
            r = dx * c - dz * s,
            hw = v.m.wid / 2 + 0.32,
            hl = v.m.len / 2 + 0.32
          if (Math.abs(f) < hl && Math.abs(r) < hw) {
            if (hw - Math.abs(r) < hl - Math.abs(f)) {
              const k = (Math.sign(r) || 1) * hw - r
              nx += c * k
              nz -= s * k
            } else {
              const k = (Math.sign(f) || 1) * hl - f
              nx += s * k
              nz += c * k
            }
          }
        }
      if (!this.map.inside(nx, nz, LIMIT + 0.6)) {
        nx = this.x
        nz = this.z
      }
    }
    const st = Math.hypot(nx - this.x, nz - this.z),
      g1 = L.ground(nx, nz, this.y)
    if (!this.swim && !this.air && st > 1e-4 && g1 - this.y > 0.35 && (g1 - this.y) / st > 1.7) {
      nx = this.x
      nz = this.z
    }
    this.x = nx
    this.z = nz
    const g = L.ground(this.x, this.z, this.y),
      jump = this.input.take('jump')
    if (this.swim) {
      const T = Math.max(g, w! - 1.02 + Math.sin(this.time * 2) * 0.04)
      this.y += (T - this.y) * Math.min(1, dt * 4)
      this.vy = 0
      this.air = false
      this.me.pose = 'swim'
      if (jump) {
        this.audio.play('splash', 0.4)
      }
      if (!this.act.wet) this.act.entered(w!)
    } else {
      this.act.wet = false
      if (jump && !this.air) {
        this.vy = 6.6
        this.air = true
        this.audio.play('jump')
      }
      if (this.air || this.y > g + 0.45) {
        this.air = true
        this.vy -= 19 * dt
        this.y += this.vy * dt
        if (this.vy < 0 && w !== null && this.y < w - 0.75 && w - g > 1.15) {
          this.audio.play('splash')
          this.air = false
          this.vy = 0
        } else if (this.y <= g) {
          this.y = g
          this.air = false
          const v = -this.vy
          this.vy = 0
          if (v > 3) this.audio.play('step', 2)
          if (!this.room && aterriza(this, v)) return
        }
      } else {
        this.y += (g - this.y) * Math.min(1, dt * 16)
        this.vy = 0
      }
      this.me.pose = this.air ? (this.brio ? 'idle' : 'jump') : this.speed > 0.25 ? 'walk' : 'idle'
      if (this.gesto && !this.air) {
        if (this.time < this.gesto.hasta - (this.speed > 0.25 ? 0.8 : 0)) this.me.pose = this.gesto.pose
        else this.gesto = null
      }
      if (!this.air && this.speed > 0.5) {
        this.stepT += this.speed * dt
        const lanzado = this.speed > 4.5 && !this.brio
        if (this.stepT > (lanzado ? 2.3 : 1.1)) {
          this.stepT = 0
          this.audio.play('step', lanzado ? 1.9 : 1)
          if (lanzado) this.polvo.pisa(this.x - Math.sin(this.yaw) * 0.25, this.y + 0.06, this.z - Math.cos(this.yaw) * 0.25, this.yaw)
        }
      }
    }
    this.input.take('exit')
    this.input.take('horn')
    if (this.input.take('use') && L === this.map && !this.swim) {
      const m = this.state.d.mano
      if (m) {
        for (const q of MODULOS) if (q.usa?.(this, m)) break
      } else punetazo(this)
    }
  }

  // ---- vehículos ----
  enterCar(v: Vehicle) {
    this.car = v
    if (!this.extras.includes(v)) {
      this.life.release(v)
      this.extras.push(v)
    }
    this.scene.add(v.root)
    v.conduce(-1)
    v.detalle(true)
    v.activate(true)
    v.cabina(this.cuadro.tex)
    this.alVolante(v)
    this.mode = 'drive'
    this.ui.mode('drive')
    this.camYaw = this.yawAntes = v.yaw
    this.look = 0
    this.marcha = 'D'
    this.quieto = 0
    this.pintaT = 0
    this.lente()
    this.audio.play('door')
    this.input.release()
    if (!v.m.two) this.audio.tune(this.radio)
    this.dial()
    this.ui.emisoras(false)
    this.ui.vehiculo(v.m.tipo ?? 'coche', v.m.energia ?? 'gasolina')
    const k = v.m.two ? 'dos' : 'coche'
    if (!this.avisado.has(k)) {
      this.avisado.add(k)
      this.ui.toast(
        v.m.two
          ? 'Mantén el freno en parado para recular. Con el ojo ves por encima del manillar'
          : 'Toca D/R para ir marcha atrás y el ojo para ver el interior',
        '',
        4200,
      )
    }
    while (this.extras.length > 4) {
      const o = this.extras.find(q => q !== v && !q.owned && q !== this.mine && q !== this.dos && !q.m.raro)
      if (!o) break
      o.root.removeFromParent()
      this.extras = this.extras.filter(q => q !== o)
    }
    this.state.emit({ type: 'drive', id: v.m.id })
  }
  exitCar(force = false) {
    const v = this.car
    if (!v) return
    const salta = Math.abs(v.v) > 4 && !force && v.health <= 0 ? v.v : 0
    if (Math.abs(v.v) > 4 && !force && !salta) {
      this.ui.toast('Frena antes de bajar')
      return
    }
    const [s, c] = v.dir
    let p: [number, number] | null = null
    for (const [r, f] of [
      [1.6, 0],
      [-1.6, 0],
      [1.6, -1.5],
      [-1.6, -1.5],
      [0, -v.m.len / 2 - 0.9],
      [0, v.m.len / 2 + 0.9],
    ].map(q => (v.m.two ? [q[0] * 0.55, q[1]] : q))) {
      const x = v.x + c * r + s * f,
        z = v.z - s * r + c * f,
        y = this.map.ground(x, z, v.y)
      if (!this.map.blocked(x, z, 0.35, y + 0.35) && Math.abs(y - v.y) < 1.3) {
        p = [x, z]
        break
      }
    }
    p ??= this.free(v.x, v.z)
    this.x = p[0]
    this.z = p[1]
    this.y = this.map.ground(p[0], p[1], v.y + 0.5)
    this.yaw = v.yaw
    v.v = 0
    v.frena = v.marchaAtras = false
    v.activate(false)
    v.cabina(null)
    this.car = null
    this.me.apoyo = null
    this.me.casco(null)
    this.scene.add(this.me.root)
    this.me.root.scale.setScalar(1)
    this.me.root.rotation.set(0, this.yaw, 0)
    this.me.pose = 'idle'
    this.lente()
    this.eye.set(0, 0, 0)
    $('#retro').hidden = true
    this.mode = 'walk'
    this.speed = 0
    this.vy = 0
    this.air = false
    this.ui.mode('walk')
    this.act.dejado(v)
    this.audio.play('door')
    this.audio.engine(false)
    this.audio.level('skid', 0)
    this.audio.stopRadio()
    this.input.release()
    // quien salta de un coche en marcha rueda por el suelo y el coche sigue
    if (salta) {
      v.ex = s * salta
      v.ez = c * salta
      this.derriba(s * salta * 0.4, c * salta * 0.4, 1.4)
    }
  }
  private drive(dt: number) {
    const v = this.car!,
      i = this.input.read(),
      d = this.state.d,
      dr = d.drunk > 0.3 ? Math.sin(this.time * 1.9) * d.drunk * 0.55 : 0,
      others = [...this.life.all(), ...this.extras],
      m = this.mando(dt, v, i),
      hit = v.step(dt, { ...m, steer: Math.max(-1, Math.min(1, i.x * Math.min(1, 0.55 + Math.abs(i.x) * 0.5) + dr)) }, this.map, others)
    this.x = v.x
    this.y = v.y
    this.z = v.z
    const kmh = Math.abs(v.v) * 3.6
    if (hit > 6 && v.m.two) {
      this.audio.play('crash', Math.min(1, hit / 14))
      navigator.vibrate?.(90)
      this.act.damage += hit
      impacto(this, v, hit)
      this.cae(v, hit)
      return
    }
    if (hit > 3.5) {
      this.audio.play('crash', Math.min(1, hit / 14))
      navigator.vibrate?.(60)
      this.act.damage += hit
      impacto(this, v, hit)
    }
    this.radarT -= dt
    if (kmh > 78 && this.radarT < 0 && this.map.nearestRoad(v.x, v.z).d < 12) {
      this.radarT = 14
      this.audio.play('camera')
      this.state.multa(30)
      this.ui.toast(`Radar: ibas a ${Math.round(kmh)} km/h. Multa de 30 €`, 'bad')
    }
    if (d.drunk > 0.35 && kmh > 10) {
      this.drunkT += dt
      if (this.drunkT > 14) {
        this.drunkT = 0
        this.state.multa(60)
        this.ui.toast('Vas haciendo eses. Multa de 60 € por conducir bebido', 'bad', 3600)
      }
    }
    if (v.sunk) {
      this.audio.play('splash')
      this.exitCar(true)
      this.ui.toast(v.owned ? 'Al río. El taller puede recuperarlo' : 'Se ha ido río abajo', 'bad', 3600)
      this.extras = this.extras.filter(q => q !== v)
      v.root.removeFromParent()
      if (v === this.mine) {
        this.pierde(v)
      }
      if (v === this.dos) this.pierde(v)
      return
    }
    if (v.health <= 0 && v.m.two && this.tick <= 0) this.ui.toast('Está rota. Llama a la grúa desde el menú', 'bad')
    if (v.fuel <= 0 && v.m.energia !== 'piernas' && kmh < 1 && this.tick <= 0)
      this.ui.toast(
        v.m.energia === 'bateria'
          ? 'Sin batería. Cárgala en la benzinera o llama a la grúa'
          : 'Sin gasolina. Llama a la grúa desde el menú',
        'bad',
      )
    if (v.m.tipo === 'bici' && m.gas <= 0 && v.v > 1.5) {
      this.tic -= dt * v.v
      if (this.tic < 0) {
        this.tic = 0.55
        this.audio.play('rueda')
      }
    }
    if (v.m.motor) this.audio.engine(true, v.v, m.gas, v.m.motor, m.gas < 0 && v.v < 0 ? v.m.rev * 1.6 : v.m.max)
    this.pitido -= dt
    if (v.marchaAtras && v.v < -0.3 && this.pitido < 0 && v.m.f && /moderno|lujo/.test(v.m.f.dash)) {
      this.pitido = 0.8
      this.audio.play('pip')
    }
    this.ui.marcha(v.v < -0.4 ? 'R' : this.marcha)
    this.audio.level('skid', v.slip > 0.3 ? 0.12 : 0)
    this.ui.dash(kmh, v.health, v.fuel)
    if (this.input.take('horn')) this.audio.play(v.m.tipo && v.m.tipo !== 'moto' ? 'timbre' : v.m.two ? 'pito' : 'horn')
    if (this.input.take('exit')) {
      this.exitCar()
      return
    }
    this.input.take('jump')
  }
  // ---- cambio, radio y cabina ----
  private marcha: 'D' | 'R' = 'D'
  private quieto = 0
  private pitido = 0
  private avisado = new Set<string>()
  private ultima = 0
  private cuadro = new Cuadro()
  private pintaT = 0
  private yawAntes = 0
  dentro = false
  /** Caída de la moto, la bici o el patinete: susto, revolcón y en pie otra vez. */
  private cae(v: Vehicle, hit: number) {
    const [s, c] = v.dir,
      k = Math.min(4, hit * 0.35)
    this.exitCar(true)
    v.roll = -1.38
    v.place(this.map, 1)
    this.vuelo = [s * k, c * k]
    this.x = v.x
    this.z = v.z
    this.y = v.y
    this.yaw = v.yaw + Math.PI
    this.mode = 'busy'
    this.caida = 2.3
    this.me.pose = 'caido'
    this.ui.toast(v.m.tipo === 'moto' ? 'Al suelo. Menos mal del casco' : 'Al suelo. Solo ha sido el susto', 'bad', 3200)
  }
  /** Tira al suelo al jugador si va a pie. */
  derriba(vx: number, vz: number, t = 2) {
    if (this.inmune || this.mode !== 'walk' || this.room) return
    const l = Math.hypot(vx, vz),
      k = l > 6 ? 6 / l : 1
    this.vuelo = [vx * k, vz * k]
    this.mode = 'busy'
    this.caida = t
    this.me.pose = 'caido'
    this.audio.play('crash', 0.5)
    navigator.vibrate?.(120)
  }
  /** Postura puntual (disparar, golpear) por encima de la marcha. */
  gesto: { pose: Pose; hasta: number } | null = null
  /** Fuerza con la que se apunta, de 0 a 1; -1 si no se está apuntando. */
  punteria = -1
  /** Vista de tirador: la cámara en los ojos mientras se lleva algo con lo que apuntar. La enciende `arsenal`. */
  tirador = false
  /** Aumento de ahora y el que se busca al apuntar. */
  zoom = 1
  aumento = 1
  /** Lo que se ve en la mano en esa vista, colocado respecto a la cámara. */
  visor: { o: THREE.Object3D; p: THREE.Vector3; r: THREE.Euler } | null = null
  /** Paso de la espalda a los ojos, de 0 a 1. */ private asoma = 0
  private tapado = false
  private rueda = 0
  private cerca = 0
  /** Se agacha a recoger algo del suelo. */
  async agacha() {
    this.mode = 'busy'
    this.speed = 0
    this.me.pose = 'coge'
    this.audio.play('step')
    await new Promise(r => setTimeout(r, 650))
    if (this.mode === 'busy') this.mode = 'walk'
    this.me.pose = 'idle'
  }
  /** Con la armadura nada le afecta. */
  inmune = false
  /** Cuánto multiplica la armadura la marcha; 0 sin ella. */ brio = 0
  private levanta(dt: number) {
    this.caida -= dt
    const q = this.map.collide(this.x + this.vuelo[0] * dt, this.z + this.vuelo[1] * dt, 0.4, this.y + 0.4)
    this.x = q.x
    this.z = q.z
    this.y = this.map.ground(this.x, this.z, this.y)
    this.vuelo = this.vuelo.map(n => n * Math.exp(-dt * 3))
    if (this.caida < 0.5) this.me.pose = 'idle'
    if (this.caida <= 0) {
      const p = this.free(this.x, this.z)
      this.x = p[0]
      this.z = p[1]
      this.y = this.map.ground(p[0], p[1], this.y + 0.5)
      this.mode = 'walk'
    }
  }
  cambia() {
    if (!this.car || this.car.m.two) return
    this.marcha = this.marcha === 'D' ? 'R' : 'D'
    this.audio.play('cambio')
  }
  /** Pedales: el gas empuja hacia donde marca el cambio y el freno frena; si se mantiene con el coche parado, recula. Con teclado, S frena y recula sin tocar el cambio. */
  private mando(dt: number, v: Vehicle, i: { pedal: number; tecla: number; brake: boolean }) {
    if (v.m.two) this.marcha = 'D'
    if (i.tecla) {
      this.quieto = 0
      if (v.m.two) return { gas: i.tecla, brake: i.brake }
      if (i.tecla > 0 && v.v > -0.5) this.marcha = 'D'
      else if (i.tecla < 0 && v.v < 0.5) this.marcha = 'R'
      return { gas: i.tecla, brake: i.brake }
    }
    if (i.pedal > 0) {
      this.quieto = 0
      return { gas: this.marcha === 'R' ? -1 : 1, brake: i.brake }
    }
    if (i.pedal < 0) {
      if (this.marcha === 'D' && (Math.abs(v.v) < 0.3 || this.quieto > 0.4)) {
        this.quieto += dt
        if (this.quieto > 0.4) return { gas: -1, brake: false, maniobra: true }
      } else this.quieto = 0
      return { gas: 0, brake: true }
    }
    this.quieto = 0
    return { gas: 0, brake: i.brake }
  }
  private fm() {
    const s = this.audio.stations[this.radio]
    return s
      ? {
          nombre: s.name,
          fm: s.fm ?? '',
          tema: this.audio.now
            ? this.audio.now.artist
              ? `${this.audio.now.title}, ${this.audio.now.artist}`
              : this.audio.now.title
            : 'Sesión en directo',
        }
      : { nombre: 'Radio apagada', fm: '', tema: 'Elige una emisora' }
  }
  private dial() {
    const f = this.fm()
    this.ui.radio(
      f.nombre,
      f.fm ? `${f.fm} FM, ${f.tema}` : f.tema,
      this.audio.stations.map(s => s.name),
      this.radio,
      i => this.sintoniza(i),
    )
    this.pintaT = 0
  }
  sintoniza(i: number) {
    this.radio = i >= this.audio.stations.length || i < 0 ? -1 : i
    if (this.radio >= 0) this.ultima = this.radio
    this.state.d.radio = this.radio
    this.audio.play('click')
    if (this.car) this.audio.tune(this.radio)
    this.dial()
  }
  vista() {
    if (!this.car) return
    this.dentro = !this.dentro
    this.state.d.dentro = this.dentro
    this.camYaw = this.car.yaw
    this.camPitch = 0.2
    this.eye.set(0, 0, 0)
    this.pintaT = 0
    this.lente()
  }
  /** Óptica: dentro del coche hace falta ver más cerca y con más ángulo. */
  private lente() {
    const c = !!this.car && this.dentro
    this.ui.hud.classList.toggle('cabina', c && !!this.car!.m.f)
    this.me?.cabeza(!c)
    const v = innerWidth < innerHeight
    this.cam.near = c ? (this.car!.m.two ? 0.36 : 0.1) : 0.15
    this.cam.fov = c ? (this.car!.m.two ? (v ? 88 : 76) : v ? 82 : 64) : v ? 74 : 60
    this.cam.updateProjectionMatrix()
  }
  /** Sienta al personaje del jugador en su puesto. */
  private alVolante(v: Vehicle) {
    const p = v.m.f ? puesto(v.m.f) : null
    this.me.root.visible = true
    v.root.add(this.me.root)
    if (!p) {
      this.me.root.scale.setScalar(1)
      this.me.root.position.set(0, 0, 0)
      this.me.root.rotation.set(0, 0, 0)
      this.me.pose = POSTURA[v.m.tipo!]
      this.me.casco(v.m.tipo === 'moto' ? 'moto' : 'bici')
      v.jinete = this.me
      v.place(this.map, 1)
      return
    }
    const e = Math.max(0, p.y + 0.92 - (v.m.h - 0.07)),
      k = 1 - Math.min(0.11, e * 0.7)
    this.me.root.scale.setScalar(k)
    this.me.root.position.set(p.x, p.y - 0.47 * k - Math.max(0, e - 0.92 * (1 - k)), p.z - 0.06 + e * 0.3)
    this.me.root.rotation.set(0, 0, 0)
    this.me.pose = 'drive'
  }
  private pinta(real: number) {
    const v = this.car
    if (!v?.m.f) return
    this.pintaT -= real
    if (this.pintaT > 0) return
    this.pintaT = this.dentro ? (this.quality ? 0.07 : 0.12) : 1.5
    const d = this.state.d,
      f = this.fm()
    this.cuadro.pinta(
      v.m,
      {
        kmh: Math.abs(v.v) * 3.6,
        giro: giro(v.v, v.v < 0 ? v.m.rev * 1.6 : v.m.max, v.m.motor!.marchas),
        gas: v.fuel / 60,
        salud: v.health / 100,
        marcha: v.v < -0.4 ? 'R' : this.marcha,
        hora: `${Math.floor(d.hour)}:${String(Math.floor((d.hour % 1) * 60)).padStart(2, '0')}`,
        radio: f.nombre,
        fm: f.fm,
        tema: f.tema,
        emisoras: this.audio.stations.map(s => s.name),
        activa: this.radio,
      },
      night.value,
    )
  }
  /** Detalle completo solo en los coches cercanos, y de uno en uno para no dar tirones. */
  private cochesCerca() {
    const p = this.cam.position,
      R = [10, 15, 26][this.quality],
      N = [1, 2, 8][this.quality],
      l = [...this.life.all(), ...this.extras]
        .filter(v => v !== this.car)
        .map(v => ({ v, d: Math.hypot(v.x - p.x, v.z - p.z) }))
        .sort((a, b) => a.d - b.d)
    let nuevo = false
    l.forEach(({ v, d }, i) => {
      const on = i < N && d < R + (v.det ? 4 : 0)
      if (on !== v.det && (!on || !nuevo)) {
        nuevo ||= on
        v.detalle(on)
      }
      // parado y con las ruedas rectas, el coche fundido en una pieza es idéntico: en un atasco ahorra tres llamadas por coche
      const quieto = !v.m.two && Math.abs(v.v) < 0.1 && Math.abs(v.steer) < 0.05
      v.aleja(d > (quieto && this.quality < 2 ? 8 : [28, 30, 120][this.quality]))
      v.proyecta(d < [0, 27, 80][this.quality], this.quality > 1)
      if (d < 220) v.alumbra(night.value)
    })
    this.car?.aleja(false)
    this.car?.proyecta(this.quality > 0, true)
    this.car?.alumbra(night.value)
  }
  private trasera: {
    cam: THREE.PerspectiveCamera
    rt: THREE.WebGLRenderTarget
    esc: THREE.Scene
    orto: THREE.OrthographicCamera
    n: number
  } | null = null
  /** Cámara de marcha atrás: se dibuja en pequeño, como un espejo. */
  private retro() {
    const v = this.car,
      on = !!v?.m.f && (this.marcha === 'R' || v.v < -0.6) && !this.ui.open,
      h = $('#retro')
    if (h.hidden === on) h.hidden = !on
    if (!on) return
    if (!this.trasera) {
      const rt = new THREE.WebGLRenderTarget(320, 180, { type: THREE.HalfFloatType }),
        esc = new THREE.Scene()
      rt.texture.wrapS = THREE.RepeatWrapping
      rt.texture.repeat.x = -1
      rt.texture.offset.x = 1
      esc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false })))
      this.trasera = {
        cam: new THREE.PerspectiveCamera(68, 16 / 9, 0.1, 90),
        rt,
        esc,
        orto: new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1),
        n: 0,
      }
    }
    const t = this.trasera,
      r = this.r
    if (t.n++ % 2 === 0) {
      const f = v.m.f,
        y = f ? f.ht + 0.06 : 1
      t.cam.position.copy(v.root.localToWorld(new V(0, y, -v.m.len / 2 - 0.12)))
      t.cam.lookAt(v.root.localToWorld(new V(0, y - 1.15, -v.m.len / 2 - 3.1)))
      const s = r.shadowMap.autoUpdate
      const i = { ...r.info.render }
      r.shadowMap.autoUpdate = false
      r.setClearColor(this.sky.fog.color)
      r.setRenderTarget(t.rt)
      r.render(this.scene, t.cam)
      Object.assign(r.info.render, { calls: i.calls + r.info.render.calls, triangles: i.triangles + r.info.render.triangles })
      r.setRenderTarget(null)
      r.shadowMap.autoUpdate = s
    }
    const info = { ...r.info.render },
      b = h.getBoundingClientRect(),
      y = innerHeight - b.bottom,
      a = r.autoClear
    r.autoClear = false
    r.setViewport(b.left, y, b.width, b.height)
    r.setScissor(b.left, y, b.width, b.height)
    r.setScissorTest(true)
    r.render(t.esc, t.orto)
    Object.assign(r.info.render, info)
    r.setScissorTest(false)
    r.setViewport(0, 0, innerWidth, innerHeight)
    r.autoClear = a
  }
  private police(dt: number) {
    const d = this.state.d
    const c = this.life.chase(dt, d.wanted ? 3 : 0, this.x, this.y, this.z, !!this.car, this.car?.v ?? 0, d.wanted, this.quality, d.hour)
    this.audio.siren(d.wanted && c.close < 160 ? Math.max(0.1, 1 - c.close / 160) : 0)
    this.state.cool(dt, c.seen)
    if (this.car && c.pincha) {
      this.car.v *= 0.35
      this.car.health = Math.min(this.car.health, 34)
      this.audio.play('crash', 0.35)
      this.ui.toast('Has pisado la banda de pinchos: ruedas reventadas', 'bad', 3600)
    }
    if (c.caught && !this.inmune && this.mode !== 'busy' && d.wanted && !this.ui.open) void this.act.busted()
  }

  // ---- cámara y dibujo ----
  private homeCam(dt: number) {
    const P = (this.portada ??= new Portada(this.map, this.scene)),
      corte = P.update(dt, this.cam)
    this.x = P.foco.x
    this.y = P.foco.y
    this.z = P.foco.z
    if (corte)
      for (let i = 0; i < 12; i++) {
        this.terrain.update(this.x, this.z, this.quality)
        this.forest.update(this.x, this.z, this.quality)
      }
  }
  portada: Portada | null = null
  private finPortada() {
    if (!this.portada) return
    this.portada.cierra()
    this.portada = null
    this.lente()
  }
  /** Encuadre del creador de personaje, con el avatar en el hueco libre. */
  private plano = 0
  /** Luz de estudio del creador; se apaga al empezar a jugar. */
  private foco = new THREE.DirectionalLight('#fff3e0', 0)
  showcase(l: Look, turn = 0, plano: 'cuerpo' | 'cara' = 'cuerpo') {
    this.finPortada()
    const p = this.map.place('lacova'),
      q = this.free(p.x + p.nx * 2.7 + p.nz * 2.6, p.z + p.nz * 2.7 - p.nx * 2.6)
    this.x = q[0]
    this.z = q[1]
    this.y = this.map.ground(q[0], q[1], 1e4)
    this.me.setLook(l)
    if (!this.foco.parent) this.scene.add(this.foco, this.foco.target)
    this.foco.intensity = 1.7
    this.me.root.visible = true
    this.me.root.position.set(this.x, this.y, this.z)
    const a = Math.atan2(p.nx, p.nz) + 0.35
    this.yaw = a + turn
    this.me.root.rotation.y = this.yaw
    this.me.pose = 'idle'
    const port = innerWidth < innerHeight,
      D = port ? 4.6 : 3.4
    const alto = (0.9 + (l.tall ?? 0.5) * 0.2) * (/Female/.test(l.real ?? '') ? 1.6 : 1.68)
    this.homeCam = dt => {
      this.me.update(dt)
      this.foco.position.set(this.x + Math.sin(a + 0.7) * 4, this.y + 3.2, this.z + Math.cos(a + 0.7) * 4)
      this.foco.target.position.set(this.x, this.y + 1.2, this.z)
      this.foco.target.updateMatrixWorld()
      this.plano += ((plano === 'cara' ? 1 : 0) - this.plano) * Math.min(1, dt * 7)
      const f = this.plano,
        d = D + (1.25 - D) * f,
        h = 1.35 + (alto + 0.03 - 1.35) * f
      this.cam.position.set(this.x + Math.sin(a) * d, this.y + h, this.z + Math.cos(a) * d)
      this.cam.lookAt(this.x, this.y + 0.98 + (alto - 0.05 - 0.98) * f, this.z)
      const W = innerWidth,
        H = innerHeight,
        pw = Math.min(460, W * 0.56)
      port ? this.cam.setViewOffset(W, H, 0, H * 0.27, W, H) : this.cam.setViewOffset(W, H, pw / 2, 0, W, H)
    }
  }
  private camera(dt: number) {
    if (this.fija) {
      const k = 1 - Math.exp(-dt * 7)
      if (this.eye.distanceTo(this.fija[0]) > 30) this.eye.copy(this.fija[0])
      else this.eye.lerp(this.fija[0], k)
      this.cam.position.copy(this.eye)
      this.cam.up.set(0, 1, 0)
      this.cam.lookAt(this.fija[1])
      return
    }
    this.post.ebrio = this.ebrio
    this.post.suave = !!this.state.d.suave
    this.post.t = this.time
    if (this.car && this.dentro) {
      const v = this.car,
        lib = Math.max(-2.3, Math.min(2.3, angle(this.camYaw - this.yawAntes))) * (this.look ? 1 : Math.exp(-dt * 5))
      this.yawAntes = v.yaw
      this.camYaw = v.yaw + lib
      if (!this.look) this.camPitch += (0.2 - this.camPitch) * Math.min(1, dt * 4)
      v.root.updateMatrixWorld()
      this.cam.position.copy(v.root.localToWorld(new V(...(v.m.d ? ojos(v.m.d) : puesto(v.m.f!).ojo))))
      const w = this.state.d.drunk > 0.3 ? Math.sin(this.time * 1.3) * this.state.d.drunk * 0.05 : 0
      this.cam.quaternion
        .copy(v.root.quaternion)
        .multiply(
          new THREE.Quaternion().setFromEuler(
            new THREE.Euler(
              -Math.max(
                -0.5,
                Math.min(
                  0.75,
                  this.camPitch +
                    (v.m.d
                      ? v.m.id === 'mtb' || v.m.id === 'carretera'
                        ? 0.4
                        : v.m.id === 'naked' || v.m.id === 'senda' || v.m.tipo === 'patin'
                          ? 0.27
                          : v.m.tipo === 'moto'
                            ? 0.13
                            : 0.2
                      : -0.06),
                ),
              ),
              Math.PI + lib - (v.m.d ? 0 : 0.07),
              w - (v.m.d ? -v.roll * 0.45 : 0),
              'YXZ',
            ),
          ),
        )
      return
    }
    const c = this.car,
      room = this.room
    let tx = this.x,
      ty = this.y + (this.mode === 'sit' ? 1.15 : this.swim ? 1.2 : 1.55),
      tz = this.z,
      dist = room ? 3.4 : this.camDist,
      pitch = this.camPitch
    this.cerca += ((this.punteria < 0 ? 0 : 1) - this.cerca) * Math.min(1, dt * 9)
    if (this.cerca > 0.01 && !c && !room) dist += ((innerWidth < innerHeight ? 2.5 : 1.7) - dist) * this.cerca
    this.asoma = c || room ? 0 : Math.max(0, Math.min(1, this.asoma + (this.tirador ? dt : -dt) * 7))
    const dentro = this.asoma === 1,
      tapa = this.asoma > 0.5
    if (tapa !== this.tapado) {
      this.tapado = tapa
      this.me.root.visible = !tapa
    }
    if (this.asoma) dist = Math.max(0.3, dist * (1 - this.asoma))
    // con un arma en la mano, la cámara se asoma por el hombro para no tapar la mira
    if (!c && !room && this.mode === 'walk' && this.state?.d.mano) {
      const lado = (innerWidth < innerHeight ? 0.62 - 0.2 * this.cerca : 0.62) * (1 - this.asoma)
      tx -= Math.cos(this.camYaw) * lado
      tz += Math.sin(this.camYaw) * lado
      if (this.map.blocked(tx, tz, 0.2, ty)) {
        tx = this.x
        tz = this.z
      }
    }
    if (c) {
      ty = this.y + (c.m.two ? 1.45 : c.m.h + 0.35)
      const back = this.marcha === 'R' || c.v < -0.6
      dist = (c.m.two ? 3.7 : 5.2) + c.m.len * 0.5 + Math.min(2.6, Math.abs(c.v) * 0.07) + (back ? 1.6 : 0)
      if (!this.look) {
        this.camYaw += angle(c.yaw - this.camYaw) * Math.min(1, dt * (Math.abs(c.v) > 0.6 ? 3.4 : 0))
        this.camPitch += ((back ? 0.42 : 0.2) - this.camPitch) * Math.min(1, dt * 1.6)
      }
      pitch = this.camPitch
    }
    if (room) pitch = Math.max(0.12, Math.min(0.75, pitch))
    let dx = 0,
      dy = 0,
      dz = 0,
      d = 0
    const aim = (q: number) => {
      const cp = Math.cos(q)
      dx = -Math.sin(this.camYaw) * cp
      dy = Math.sin(q)
      dz = -Math.cos(this.camYaw) * cp
      d = dist
    }
    aim(pitch)
    if (room) {
      const a = room.w / 2 - 0.25,
        b = room.d / 2 + 2
      for (; d > 0.8; d -= 0.15) if (Math.abs(tx + dx * d) < a && tz + dz * d > -room.d / 2 + 0.3 && tz + dz * d < b) break
      // los tabiques y los muebles altos frenan la cámara; lo que queda por debajo de ella, no
      for (let s = 0.35; s < d; s += 0.12)
        if (room.tapa(tx + dx * s, ty + dy * s, tz + dz * s)) {
          d = Math.max(0.55, s - 0.15)
          break
        }
    } else {
      // si hay una pared detrás, la cámara sube en lugar de pegarse a la nuca
      let best = -1,
        bp = pitch
      for (const q of [pitch, pitch + 0.35, pitch + 0.7, 1.2, 1.42]) {
        if (q > 1.45) continue
        aim(q)
        for (let s = 0.4; s <= dist; s += 0.3) {
          const px = tx + dx * s,
            py = ty + dy * s,
            pz = tz + dz * s
          if (this.map.blocked(px, pz, 0.22, py) || py < this.map.terrain(px, pz) + 0.25) {
            d = Math.max(0.6, s - 0.35)
            break
          }
        }
        if (d > best + 0.25) {
          best = d
          bp = q
        }
        if (d > Math.min(2.7, dist - 0.1)) break
      }
      aim(bp)
      d = best
    }
    if (dentro) {
      aim(pitch)
      tx -= dx * 10
      ty += 0.04 - dy * 10
      tz -= dz * 10
    }
    const e = dentro ? new V(this.x, this.y + 1.59, this.z) : new V(tx + dx * d, ty + dy * d, tz + dz * d)
    if (dentro || !this.eye.lengthSq() || this.eye.distanceTo(e) > 25) this.eye.copy(e)
    else {
      const k = 1 - Math.exp(-dt * (c ? 12 : 16))
      this.eye.lerp(e, k)
    }
    this.cam.position.copy(this.eye)
    if (room?.frente) room.frente.visible = this.eye.z < room.d / 2 + 0.1
    const w = this.state.d.drunk > 0.3 ? Math.sin(this.time * 1.3) * this.state.d.drunk * (this.state.d.suave ? 0.01 : 0.07) : 0
    this.cam.up.set(w, 1, 0)
    if (this.brida && !this.state.d.suave) {
      const f = this.time * 10.4
      this.cam.position.y += Math.abs(Math.sin(f)) * 0.07 * this.brida
      this.cam.up.x += Math.sin(f) * 0.006 * this.brida
    }
    this.cam.lookAt(tx, ty, tz)
    if (this.temblor > 0.01) {
      const k = this.temblor * (this.state.d.suave ? 0.12 : 1),
        t = this.time
      this.cam.position.x += Math.sin(t * 71) * 0.16 * k
      this.cam.position.y += Math.sin(t * 83 + 1) * 0.13 * k
      this.cam.rotateZ(Math.sin(t * 57 + 2) * 0.03 * k)
      this.temblor *= Math.exp(-dt * 4.2)
    }
    const q = this.visor
    if (q) {
      q.o.visible = dentro
      if (dentro) {
        const a = this.state.d.suave ? 0 : Math.min(1, this.speed / 5) * 0.012,
          f = this.time * 8
        this.cam.updateMatrixWorld()
        q.o.position.set(q.p.x + Math.sin(f) * a, q.p.y - Math.abs(Math.cos(f)) * a, q.p.z * this.zoom).applyMatrix4(this.cam.matrixWorld)
        q.o.quaternion.copy(this.cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(q.r))
      }
    }
  }
  private render(real: number) {
    if (this.compila === 1) return
    const E = this.escenario
    if (E) {
      this.post.render(E.scene, E.cam, this.quality, 0, E.sky.warm)
      this.auto(real)
      return
    }
    const home = this.mode === 'home',
      d = this.state?.d
    if (!home) {
      this.carrera(real)
      this.camera(real)
    }
    if (this.room) {
      if (!this.room.scene.environment) {
        this.roomEnv ??= new THREE.PMREMGenerator(this.r).fromScene(new RoomEnvironment(), 0.04).texture
        this.room.scene.environment = this.roomEnv
        this.room.scene.environmentIntensity = this.room.ambiente
      }
      this.post.render(this.room.scene, this.cam, this.quality, 0, 0.3)
    } else {
      const cx = this.x,
        cz = this.z
      this.terrain.update(cx, cz, this.quality)
      this.forest.update(cx, cz, this.quality)
      this.grass.update(cx, cz, home ? 0 : this.quality)
      this.balconies.update(cx, cz, this.quality)
      this.volumen.update(cx, cz, this.quality)
      this.limits.update(cx, cz, this.time)
      this.sky.update(
        home ? (this.portada?.hora ?? 18.6) : d.hour,
        home ? this.cam.position : new V(this.x, this.y, this.z),
        home ? this.portada?.sol : null,
      )
      if (home) {
        const s = this.sky.sun,
          y = this.portada ? this.y : this.map.place('ajuntament').y
        s.position.sub(s.target.position)
        s.position.add(s.target.position.set(this.x, y, this.z))
      }
      this.lejana?.update(this.r)
      const n = night.value
      vitrina.uNoche.value = n
      // con posproceso, las luces pasan del blanco para dar halo; en baja se quedan como están
      luz.color.setScalar(this.quality ? 1 + n * 2 : 1)
      surf.uSol.value.copy(this.sky.sun.color).multiplyScalar(this.sky.sun.intensity)
      vitrina.uAbre.value = !this.state || abierto({ id: '', kind: 'shop' }, this.state.d.day, this.state.d.hour) ? 1 : 0
      this.head.intensity = this.car && n > 0.3 ? (this.car.m.tipo && this.car.m.tipo !== 'moto' ? 38 : 90) * n : 0
      if (this.car) {
        const [s, c] = this.car.dir
        const l = this.car.m.len / 2 + 0.1
        this.head.position.set(this.x + s * l, this.y + 0.7, this.z + c * l)
        this.head.target.position.set(this.x + s * 14, this.y - 0.4, this.z + c * 14)
      }
      if (n > 0.2 && this.quality > 0 && this.tick <= real) {
        // Las dos farolas más cercanas, sin ordenar ni reservar objetos por farola.
        let a = Infinity,
          b = Infinity
        const [primera, segunda] = this.lamps
        for (const p of this.ext.lampPos) {
          const dist = (p.x - cx) ** 2 + (p.z - cz) ** 2
          if (dist < a) {
            b = a
            segunda.position.copy(primera.position)
            a = dist
            primera.position.copy(p)
          } else if (dist < b) {
            b = dist
            segunda.position.copy(p)
          }
        }
        if (this.dancers.length)
          this.lamps[0].position.set(SQUARES.festa.x, this.map.terrain(SQUARES.festa.x, SQUARES.festa.z) + 5, SQUARES.festa.z)
      }
      for (const l of this.lamps) l.intensity = n * 26
      if (this.dancers.length) this.lamps[0].intensity = 110 * n
      this.lamps[0].distance = this.dancers.length ? 30 : 17
      const f = this.fogata,
        l1 = this.lamps[1]
      l1.distance = 17
      if (f.k > 0.02) {
        l1.position.set(f.x, f.y, f.z)
        l1.intensity = 900 * f.k
        l1.distance = 42
        f.k *= Math.exp(-real * 7)
      }
      if (!home) this.particulas.luz(this.sky.sun, this.cam, n)
      if (!home)
        for (const v of this.life.all()) {
          const p = this.cam.position,
            d = Math.hypot(v.x - p.x, v.z - p.z)
          v.root.visible =
            v === this.car || (!(v.m.two && this.quality < 2 && d > 160) && (d > v.m.len * 0.5 + 0.5 || p.y > v.y + v.m.h + 0.4))
        }
      if (!home) {
        this.cochesCerca()
        this.pinta(real)
      }
      if (!home) this.tapados.oculta(this.cam.position, this.life.bultos(this.car))
      if (this.compila && this.prepara()) return this.tapados.devuelve()
      this.reflejo?.update(this.r, this.cam, this.quality)
      // el desenfoque, solo conduciendo y si no se ha quitado en los ajustes
      this.post.coche = home || d.suave || d.nitido ? null : this.car
      this.post.dt = real
      this.post.render(this.scene, this.cam, this.quality, night.value, this.sky.warm, this.sky)
      const i = this.r.info
      if (this.reflejo && i.autoReset) {
        i.render.calls += this.reflejo.calls
        i.render.triangles += this.reflejo.triangles
      }
      this.tapados.devuelve()
      if (!home) this.retro()
    }
    if (home) return
    this.tick -= real
    if (this.tick < 0) {
      this.tick = 0.5
      this.half()
    }
    this.act.hud()
    this.auto(real)
  }
  /** Tareas de baja frecuencia: ambiente, rótulos, reloj y campanas. */
  private half() {
    if (!this.room) this.esconde()
    const d = this.state.d,
      m = this.map,
      f = isFesta(d.day, d.hour),
      h = Math.floor(d.hour),
      mm = Math.floor((d.hour % 1) * 6) * 10
    this.ext.update(f, this.x, this.z)
    this.post.cauce = m.waterLevelAt(this.x, this.z) ?? this.post.cauce
    this.crowd(f)
    this.ext.openGate(this.paid && poolOpen(d.hour))
    if (this.paid && !poolOpen(d.hour)) this.paid = false
    this.ui.status(d.money, `${WEEK[(d.day - 1) % 7]}, ${h}:${String(mm).padStart(2, '0')}`, d.wanted, this.state.escondido)
    this.ui.faltas([
      ['Choques', vigentes(d, 'choques'), TOPE.choques],
      ['Atropellos', vigentes(d, 'atropellos'), TOPE.atropellos],
      ['Robos', vigentes(d, 'robos'), TOPE.robos],
    ])
    const R = [450, 800, 1700][this.quality]
    // a ras de suelo, una calzada a más de 600 m no llega a un píxel de alto
    const RC = this.quality < 2 && this.y - m.terrain(this.x, this.z) < 12 ? Math.min(R, 600) : R
    for (const o of [...this.town.children, ...this.roads.children]) {
      const b = (o as THREE.Mesh).geometry?.boundingSphere
      if (b) o.visible = Math.hypot(b.center.x - this.x, b.center.z - this.z) - b.radius < (o.parent === this.roads ? RC : R)
    }
    let wd = 60
    for (let r = 5; r < 60; r += 9) {
      for (let a = 0; a < 6.28; a += 0.8)
        if (m.classAt(this.x + Math.cos(a) * r, this.z + Math.sin(a) * r) === 4) {
          wd = r
          break
        }
      if (wd < 60) break
    }
    this.audio.level('river', this.room ? 0 : Math.max(0.11 * Math.max(0, 1 - wd / 60), 0.3 * this.azud.ruido))
    this.audio.level('wind', this.room ? 0 : 0.012 + Math.min(0.05, Math.max(0, this.y - 220) / 1500))
    const s = this.life.sitters.filter(q => Math.hypot(q.s.x - this.x, q.s.z - this.z) < 14).length
    this.audio.level(
      'crowd',
      this.room?.kind === 'bar' ? 0.055 : f && Math.hypot(this.x - 160, this.z + 62) < 60 ? 0.09 : Math.min(0.04, s * 0.008),
    )
    if (!this.room) {
      const r = m.nearestRoad(this.x, this.z)
      if (r.n && r.d < r.w / 2 + 5) this.ui.street(r.n)
      for (const p of m.places)
        if (!p.oculto && Math.hypot(p.x - this.x, p.z - this.z) < 22) {
          if (!d.visited.includes(p.id)) {
            this.state.emit({ type: 'visit', id: p.id })
            this.ui.toast(`Has descubierto: ${p.name}`)
          }
        }
      if (h !== this.bellH) {
        if (this.bellH >= 0 && Math.min(this.near('bauma'), this.near('vilar')) < 280)
          for (let i = 0; i < Math.min(4, h % 12 || 12); i++) setTimeout(() => this.audio.play('bell', 0.6), i * 1500)
        this.bellH = h
      }
      if (f && Math.random() < 0.3 && Math.hypot(this.x - 160, this.z + 62) < 420) {
        this.fire.launch(160 + Math.random() * 40 - 20, m.terrain(160, -62) + 5, -100 + Math.random() * 20)
        this.audio.play('firework', Math.max(0.1, 1 - Math.hypot(this.x - 160, this.z + 62) / 420))
      }
    }
  }
  /** Vecinos bailando en la plaza durante la fiesta. */
  private crowd(f: boolean) {
    const { x, z } = SQUARES.festa,
      on = f && Math.hypot(this.x - x, this.z - z) < 130
    if (on === !!this.dancers.length) return
    if (!on) {
      for (const a of this.dancers) a.dispose()
      this.dancers = []
      return
    }
    for (let i = 0; i < [5, 9, 13][this.quality]; i++) {
      const a = human('adult', Math.random),
        t = i * 2.4,
        r = 2.2 + (i % 4) * 1.15,
        px = x + Math.cos(t) * r,
        pz = z + 1 + Math.sin(t) * r * 0.8
      a.pose = 'dance'
      a.root.position.set(px, this.map.terrain(px, pz), pz)
      a.root.rotation.y = Math.PI + Math.sin(i) * 0.9
      this.scene.add(a.root)
      this.dancers.push(a)
    }
  }
  /** El navegador dibuja con el procesador, sin tarjeta gráfica: pasa con la aceleración apagada o un controlador vetado. */
  /** Nombre de la tarjeta gráfica, si el navegador lo da. */
  private grafica() {
    const gl = this.r.getContext(),
      e = gl.getExtension('WEBGL_debug_renderer_info')
    return e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''
  }
  private sinTarjeta() {
    return tarjeta(this.grafica()) === 'procesador'
  }
  /** Calidad pedida en la dirección: no se toca sola. */
  private pedida = new URLSearchParams(location.search).has('calidad')
  private medida = { t: 0, n: 0, tardos: 0, calma: 3 }
  /**
   * En la portada aún no hay partida que diga la calidad. Tras unos segundos de calma, mientras llegan los últimos archivos,
   * si el equipo no da 24 imágenes por segundo baja un escalón. Un tirón suelto (un corte de plano) no cuenta; cuatro seguidos, sí.
   */
  private ritmo(paso: number) {
    if (this.pedida || !this.quality || document.hidden || this.compila) return
    const m = this.medida
    if ((m.calma -= paso) > 0) return
    if (paso > 0.5) {
      if (++m.tardos < 4) return
    } else {
      m.tardos = 0
      m.t += paso
      m.n++
      if (m.t < 2) return
      if (m.n / m.t >= 24) return void (m.t = m.n = 0)
    }
    m.t = m.n = m.tardos = 0
    m.calma = 1.5
    this.setQuality(this.quality - 1)
    cuenta('baja', 'portada')
  }
  /** Ajuste automático de calidad según el rendimiento real del teléfono. */
  private auto(real: number) {
    if (this.state.d.quality >= 0 || document.hidden || real > 0.24) return
    if (this.fps < 27 && this.quality > 0) {
      this.slow += real
      if (this.slow > 3) {
        this.slow = 0
        this.setQuality(this.quality - 1)
        this.fps = 40
        cuenta('baja', 'partida')
      }
    } else this.slow = Math.max(0, this.slow - real)
  }
}
export { newSave }
