/** Marco de los minijuegos con escena propia: cielo, luz, cámara, rótulos, pausa y música. El pueblo ni se mueve ni se dibuja. */
import { escribe } from '../places/traduccion'
import * as THREE from 'three'
import type { Game } from '../game'
import type { Estilo } from '../audio/audio'
import { eye } from '../player/people'
import { Sky } from '../world/nature'
import { el } from '../ui/ui'
import { cuenta, minijuego } from '../ui/estadisticas'
import { ayuda, mandos, reloj } from './marco'

/** Escena y cielo compartidos: crear otro mapa de reflejos en cada partida sería lento. */
let base: { scene: THREE.Scene; sky: Sky } | null = null
export class Escenario {
  scene: THREE.Scene
  cam = new THREE.PerspectiveCamera(45, 1, 0.1, 9500)
  /** Lo propio de este juego; se retira entero al cerrar. */
  grupo = new THREE.Group()
  M = mandos()
  caja = el('div', 'escenario')
  tanteo = el('div', 'tanteo')
  voz = el('p')
  musica: Estilo
  /** Volumen de la música: baja de fondo; el baile la necesita más alta. */ volumen = 0.22
  sky: Sky
  /** Centro de las sombras. */ centro = new THREE.Vector3(0, 0, -6)
  /** Segundos jugados, sin contar las pausas. */ t = 0
  private cuadro = reloj()
  private antes: Game['mode']
  private avatar: THREE.Object3D | null
  private hora: number
  constructor(
    public g: Game,
    o: { nombre: string; musica: Estilo; ayuda: string; hora?: number },
  ) {
    if (!base) {
      const scene = new THREE.Scene()
      base = { scene, sky: new Sky(scene, g.r) }
    }
    this.scene = base.scene
    this.sky = base.sky
    this.musica = o.musica
    this.hora = o.hora ?? 16
    const c = this.sky.sun.shadow.camera
    c.left = c.bottom = -14
    c.right = c.top = 14
    c.updateProjectionMatrix()
    this.scene.add(this.grupo)
    // quien juega es el personaje de siempre
    this.avatar = g.me.root.parent
    this.grupo.add(g.me.root)
    this.caja.setAttribute('role', 'dialog')
    this.caja.setAttribute('aria-label', o.nombre)
    this.tanteo.setAttribute('role', 'status')
    this.voz.setAttribute('aria-live', 'polite')
    const sal = el('button', 'sec')
    sal.textContent = 'Salir'
    sal.onclick = () => this.M.sal()
    this.caja.append(this.tanteo, this.voz, ayuda(g, o.nombre, o.ayuda), sal)
    document.body.append(this.caja)
    document.body.classList.add('en-escenario')
    this.antes = g.mode
    g.mode = 'busy'
    this.mira()
    g.escenario = this
    cuenta('juego', minijuego(o.nombre))
  }
  private mira() {
    this.cam.aspect = innerWidth / innerHeight
    this.cam.updateProjectionMatrix()
    eye.copy(this.cam.position)
    this.sky.update(this.hora, this.centro)
  }
  /** Vertical: hace falta más campo para que quepa lo mismo a lo ancho. */
  get alto() {
    return innerHeight > innerWidth
  }
  /** `tr`, si alguien lo dice en el otro idioma, es su traducción. */
  di(t: string, tr: string | null = null) {
    if (this.voz.textContent !== t + (tr ?? '')) escribe(this.voz, t, tr)
  }
  boton(t: string, q: 'a' | 'b', clase = 'accion') {
    const b = el('button', clase)
    b.textContent = t
    this.M.une(b, q)
    this.caja.append(b)
    return b
  }
  /** Opciones excluyentes, a la izquierda. */
  opciones(nombre: string, L: string[], i: number) {
    const caja = el('div', 'alturas'),
      B = L.map((t, k) => {
        const b = el('button')
        b.textContent = t
        b.onclick = () => pon(k)
        caja.append(b)
        return b
      }),
      o = { el: caja, i, pon: (k: number) => pon(k) },
      pon = (k: number) => {
        o.i = Math.max(0, Math.min(L.length - 1, k))
        B.forEach((b, j) => b.setAttribute('aria-pressed', String(j === o.i)))
      }
    caja.setAttribute('role', 'group')
    caja.setAttribute('aria-label', nombre)
    pon(i)
    this.caja.append(caja)
    return o
  }
  /** Barra de fuerza sobre el botón principal, con la marca del último tiro. */
  medidor() {
    const caja = el('div', 'fuerza'),
      lleno = el('i'),
      ultima = el('b')
    ultima.hidden = true
    caja.append(lleno, ultima)
    this.caja.append(caja)
    return {
      el: caja,
      pon(f: number) {
        lleno.style.height = `${f * 100}%`
      },
      marca(f: number) {
        ultima.hidden = false
        ultima.style.bottom = `${f * 100}%`
      },
    }
  }
  /** Arrastrar por la escena: desplazamiento en píxeles. */
  arrastra(f: (dx: number, dy: number) => void) {
    const zona = el('div', 'zona')
    let dedo = -1,
      x = 0,
      y = 0
    zona.addEventListener('pointerdown', e => {
      dedo = e.pointerId
      x = e.clientX
      y = e.clientY
      try {
        zona.setPointerCapture(dedo)
      } catch {
        /* sin captura */
      }
    })
    zona.addEventListener('pointermove', e => {
      if (e.pointerId !== dedo) return
      f(e.clientX - x, e.clientY - y)
      x = e.clientX
      y = e.clientY
    })
    for (const n of ['pointerup', 'pointercancel'] as const) zona.addEventListener(n, () => (dedo = -1))
    this.caja.prepend(zona)
  }
  /** Palanca que aparece donde se apoya el dedo, en la mitad izquierda. */
  palanca() {
    const zona = el('div', 'zona palanca'),
      base = el('i'),
      pomo = el('b')
    base.append(pomo)
    zona.append(base)
    let dedo = -1,
      ox = 0,
      oy = 0
    zona.addEventListener('pointerdown', e => {
      if (dedo >= 0) return
      dedo = e.pointerId
      ox = e.clientX
      oy = e.clientY
      try {
        zona.setPointerCapture(dedo)
      } catch {
        /* sin captura */
      }
      base.style.left = ox + 'px'
      base.style.top = oy + 'px'
      base.classList.add('on')
    })
    zona.addEventListener('pointermove', e => {
      if (e.pointerId !== dedo) return
      const x = e.clientX - ox,
        y = e.clientY - oy,
        l = Math.max(48, Math.hypot(x, y))
      this.M.palanca.x = x / l
      this.M.palanca.y = -y / l
      pomo.style.transform = `translate(${(x / l) * 34}px,${(y / l) * 34}px)`
    })
    for (const n of ['pointerup', 'pointercancel'] as const)
      zona.addEventListener(n, e => {
        if (e.pointerId !== dedo) return
        dedo = -1
        this.M.palanca.x = this.M.palanca.y = 0
        pomo.style.transform = ''
        base.classList.remove('on')
      })
    this.caja.prepend(zona)
  }
  /** Siguiente fotograma: segundos transcurridos, o -1 si se quiere salir. Con una ficha abierta el juego espera. */
  async paso() {
    let dt = await this.cuadro()
    while (this.g.ui.open && !this.M.fuera) dt = (await this.cuadro()) * 0
    if (this.M.fuera) return -1
    this.t += dt
    this.mira()
    return dt
  }
  /** Lleva la cámara con suavidad. */
  lleva(ojo: THREE.Vector3, a: THREE.Vector3, k: number) {
    this.cam.position.lerp(ojo, k)
    this.foco.lerp(a, k)
    this.cam.lookAt(this.foco)
  }
  foco = new THREE.Vector3()
  cierra() {
    const g = this.g
    this.M.suelta()
    this.caja.remove()
    document.body.classList.remove('en-escenario')
    ;(this.avatar ?? g.scene).add(g.me.root)
    this.grupo.removeFromParent()
    this.grupo.traverse(o => {
      const m = o as THREE.Mesh
      if (m.userData.propia) m.geometry.dispose()
    })
    g.escenario = null
    g.me.pose = 'idle'
    g.mode = this.antes
    g.input.take('action')
  }
}
/** Con la policía detrás no se juega: el pueblo se detiene y sería un escondite perfecto. */
export function buscado(g: Game) {
  if (g.state.d.wanted) g.ui.toast('Con la policía buscándote, nadie quiere jugar contigo', 'bad')
  return g.state.d.wanted > 0
}
/** Malla cuya geometría pertenece a la partida y se libera al cerrar. */
export function propia(geo: THREE.BufferGeometry, m: THREE.Material, sombra = true) {
  const q = new THREE.Mesh(geo, m)
  q.userData.propia = true
  q.castShadow = sombra
  q.receiveShadow = true
  return q
}
