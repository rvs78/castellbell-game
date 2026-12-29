/** Marco de los minijuegos con escena propia: cielo, luz, cámara, rótulos, pausa y música. El pueblo ni se mueve ni se dibuja. */
import * as THREE from 'three'
import type { Game } from '../game'
import type { Estilo } from '../audio/audio'
import { eye } from '../player/people'
import { Sky } from '../world/nature'
import { el } from '../ui/ui'
import { mandos, reloj } from './marco'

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
  sky: Sky
  /** Segundos jugados, sin contar las pausas. */ t = 0
  private cuadro = reloj()
  private antes: Game['mode']
  private avatar: THREE.Object3D | null
  private hora: number
  constructor(
    public g: Game,
    o: { nombre: string; musica: Estilo; hora?: number },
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
    this.caja.append(this.tanteo, this.voz, sal)
    document.body.append(this.caja)
    document.body.classList.add('en-escenario')
    this.antes = g.mode
    g.mode = 'busy'
    this.mira()
    g.escenario = this
  }
  private mira() {
    this.cam.aspect = innerWidth / innerHeight
    this.cam.updateProjectionMatrix()
    eye.copy(this.cam.position)
    this.sky.update(this.hora, new THREE.Vector3(0, 0, -6))
  }
  /** Vertical: hace falta más campo para que quepa lo mismo a lo ancho. */
  get alto() {
    return innerHeight > innerWidth
  }
  di(t: string) {
    if (this.voz.textContent !== t) this.voz.textContent = t
  }
  boton(t: string, q: 'a' | 'b', clase = 'accion') {
    const b = el('button', clase)
    b.textContent = t
    this.M.une(b, q)
    this.caja.append(b)
    return b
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
