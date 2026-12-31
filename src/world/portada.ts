/** Presentación del juego: planos cortos del pueblo que se encadenan detrás de la portada. */
import * as THREE from 'three'
import type { WorldMap } from './map'
import { FORADADA } from './surround'

type P3 = [number, number, number]
interface Toma {
  /** Rótulo del lugar. */ sitio: string
  /** Hora de la luz. */ hora: number
  /** Duración en segundos. */ s: number
  /** Cámara al empezar y al acabar: x, metros sobre el suelo o el agua, z. */ ojo: [P3, P3]
  /** Punto al que mira al empezar y al acabar, en las mismas medidas. */ mira: [P3, P3]
  /** Campo de visión en horizontal y en vertical, al empezar y al acabar. */ campo: [number, number]
  campoV: [number, number]
  /** El sol se pone justo detrás de la Foradada. */ foradada?: boolean
}
/** Los rumbos y sitios son los reales; cada plano se ha elegido mirando su captura. */
const TOMAS: Toma[] = [
  {
    sitio: 'Borràs',
    hora: 18.4,
    s: 9,
    ojo: [
      [10, 58, 150],
      [80, 50, 105],
    ],
    mira: [
      [-30, 6, -15],
      [-15, 6, -20],
    ],
    campo: [50, 46],
    campoV: [66, 62],
  },
  {
    // en la plaza, a la altura de los ojos: de la puerta a la fachada entera con la torre
    sitio: 'La Bauma',
    hora: 17.6,
    s: 8,
    ojo: [
      [403.3, 1.7, 693.4],
      [407, 1.7, 688.2],
    ],
    mira: [
      [396.2, 3.6, 701.1],
      [395.6, 7, 700.5],
    ],
    campo: [58, 68],
    campoV: [70, 84],
  },
  {
    sitio: 'El Burés',
    hora: 18.9,
    s: 9,
    ojo: [
      [-552, 24, -1318],
      [-528, 15, -1304],
    ],
    mira: [
      [-440, 6, -1262],
      [-446, 7, -1264],
    ],
    campo: [56, 50],
    campoV: [72, 66],
  },
  {
    sitio: 'El Vilar',
    hora: 19.5,
    s: 8,
    ojo: [
      [-40, 34, -590],
      [-60, 25, -573],
    ],
    mira: [
      [-132, 12, -538],
      [-136, 15, -537],
    ],
    campo: [40, 34],
    campoV: [58, 52],
    foradada: true,
  },
  {
    sitio: 'La Foradada, desde el Vilar',
    hora: 19.75,
    s: 11,
    ojo: [
      [-150, 12, -520],
      [-150, 12, -520],
    ],
    mira: [
      [0, 0, 0],
      [0, 0, 0],
    ],
    campo: [16, 4.4],
    campoV: [26, 7.5],
    foradada: true,
  },
]
const suave = (t: number) => t * t * (3 - 2 * t),
  mezcla = (a: number, b: number, t: number) => a + (b - a) * t
export class Portada {
  hora = TOMAS[0].hora
  /** Dirección del sol cuando el plano la fija. */ sol: THREE.Vector3 | null = null
  /** Lo que se mira: decide el detalle del terreno y el centro de las sombras. */ foco = new THREE.Vector3()
  private i = -1
  private t = 1e9
  private rotulo: HTMLElement | null = null
  private velo = document.querySelector<HTMLElement>('#velo')
  /** Destello de ocho puntas que nace del agujero. */
  private flor: THREE.Mesh
  private uFlor = { value: 0 }
  constructor(
    private map: WorldMap,
    private scene: THREE.Scene,
    private quieta = matchMedia('(prefers-reduced-motion: reduce)').matches,
  ) {
    this.flor = new THREE.Mesh(
      new THREE.PlaneGeometry(1500, 1500),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        uniforms: { k: this.uFlor },
        vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 u;uniform float k;void main(){float r=length(u),a=atan(u.y,u.x);if(r>1.)discard;
          float p=pow(abs(cos(a*4.+.35)),26.)*(.62+.38*cos(a*3.+1.)),q=pow(abs(cos(a*9.+1.3)),40.)*.35,f=1.-r;
          float v=(p+q)*pow(f,2.6)*.8+exp(-r*r*200.)*.25+exp(-r*r*9.)*.16;gl_FragColor=vec4(vec3(1.,.74,.42)*v*k,1.);
          #include <colorspace_fragment>
        }`,
      }),
    )
    this.flor.position.set(...FORADADA.hueco)
    this.flor.renderOrder = 20
    this.flor.visible = false
    scene.add(this.flor)
  }
  /** Altura sobre el terreno o la lámina de agua, lo que quede más arriba. */
  private pon(v: THREE.Vector3, p: P3) {
    return v.set(p[0], Math.max(this.map.terrain(p[0], p[2]), this.map.waterLevelAt(p[0], p[2]) ?? -1e9) + p[1], p[2])
  }
  /** Salta a un plano; también lo usan las pruebas. */
  corta(i: number) {
    this.i = (i + TOMAS.length) % TOMAS.length
    this.t = 0
    this.rotula()
  }
  private rotula() {
    this.rotulo ??= document.querySelector('#home .sitio')
    if (this.rotulo) this.rotulo.textContent = TOMAS[this.i].sitio
  }
  private a = new THREE.Vector3()
  private b = new THREE.Vector3()
  /** Devuelve verdadero cuando ha cambiado de plano. */
  update(dt: number, cam: THREE.PerspectiveCamera): boolean {
    let corte = false
    this.t += dt
    if (this.i < 0 || this.t > TOMAS[this.i].s) {
      this.corta(this.i + 1)
      corte = true
    }
    // el primer plano empieza antes de que exista la portada
    if (!this.rotulo) this.rotula()
    const T = TOMAS[this.i],
      n = this.quieta ? 0.5 : this.t / T.s,
      k = T.sitio.startsWith('La Foradada') ? suave(Math.min(1, n * 1.25)) : n
    this.hora = T.hora
    this.pon(this.a, T.ojo[0]).lerp(this.pon(this.b, T.ojo[1]), k)
    cam.position.copy(this.a)
    const [f0, f1] = innerWidth < innerHeight ? T.campoV : T.campo
    cam.fov = mezcla(f0, f1, k)
    cam.near = 0.5
    cam.up.set(0, 1, 0)
    cam.updateProjectionMatrix()
    const cumbre = T.campo[1] < 10
    if (cumbre) {
      // de la plaza a la montaña: el encuadre se cierra sobre el agujero
      this.foco.set(...FORADADA.hueco)
      cam.lookAt(this.foco)
      this.foco.copy(cam.position)
    } else {
      this.pon(this.foco, T.mira[0]).lerp(this.pon(this.b, T.mira[1]), k)
      cam.lookAt(this.foco)
    }
    if (T.foradada) {
      this.sol ??= new THREE.Vector3()
      this.sol
        .set(...FORADADA.hueco)
        .sub(cam.position)
        .normalize()
      if (cumbre) {
        // baja en diagonal, como en febrero, y se queda en el hueco
        const q = Math.max(0, 1 - n * 1.5) * 0.02
        this.sol.y += q
        this.sol.z += q * 0.35
        this.sol.normalize()
      }
    } else this.sol = null
    this.flor.visible = !!T.foradada
    this.uFlor.value = cumbre ? 0.15 + 0.85 * suave(Math.max(0, Math.min(1, n * 1.6 - 0.35))) : 0.5
    this.flor.quaternion.copy(cam.quaternion)
    this.flor.scale.setScalar(cumbre ? 0.5 : 0.6)
    // fundido breve entre planos: tapa la carga del terreno
    if (this.velo) this.velo.style.opacity = String(Math.max(0, 1 - this.t / 0.7, 1 - (T.s - this.t) / 0.35))
    return corte
  }
  cierra() {
    if (this.velo) this.velo.style.opacity = '0'
    this.flor.removeFromParent()
    this.flor.geometry.dispose()
    ;(this.flor.material as THREE.Material).dispose()
  }
}
