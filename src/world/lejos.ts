/** Segunda cascada de sombras, solo en calidad alta: hasta 170 m y sin lo que se mueve, así que se rehace de tarde en tarde. */
import * as THREE from 'three'
import { nivel } from './geo'
import { penumbra } from './penumbra'

const RADIO = 170
/** Metros recorridos y giro del sol (coseno) a partir de los que se rehace. */
const PASO = 14,
  GIRO = Math.cos(0.012)

// La luz de la cascada no ilumina: el sol, que va primero, consulta su mapa donde acaba el propio.
const C = THREE.ShaderChunk as Record<string, string>,
  PASE = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
  i0 = C.lights_fragment_begin.indexOf('getDirectionalLightInfo('),
  i1 = C.lights_fragment_begin.indexOf(PASE, i0)
if (i0 > 0 && i1 > 0)
  C.lights_fragment_begin =
    C.lights_fragment_begin.slice(0, i1) +
    `#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX == 0 ) && NUM_DIR_LIGHT_SHADOWS > 1
		if ( receiveShadow && directLight.visible ) {
			vec2 borde = abs( vDirectionalShadowCoord[ 0 ].xy / vDirectionalShadowCoord[ 0 ].w * 2. - 1. );
			float paso = smoothstep( .84, .98, max( borde.x, borde.y ) );
			if ( paso > 0. ) directLight.color *= mix( 1., getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), paso );
		}
		#endif
		#if ! ( UNROLLED_LOOP_INDEX == 1 && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 )
		` +
    PASE +
    '\n\t\t#endif' +
    C.lights_fragment_begin.slice(i1 + PASE.length)

export class SombraLejana {
  private luz = new THREE.DirectionalLight('#000', 0)
  private cam = new THREE.PerspectiveCamera(1, 1, 0.01, 0.02)
  private rt = new THREE.WebGLRenderTarget(1, 1)
  private centro = new THREE.Vector3(1e6, 0, 0)
  private dir = new THREE.Vector3()
  /** Veces que se ha dibujado. */
  n = 0
  constructor(
    private scene: THREE.Scene,
    private sol: THREE.DirectionalLight,
    /** Lo que da sombra de lejos; el resto de la escena se oculta mientras se dibuja. */
    private quietos: THREE.Object3D[],
  ) {
    const s = this.luz.shadow,
      c = s.camera
    s.mapSize.set(2048, 2048)
    c.left = c.bottom = -RADIO
    c.right = c.top = RADIO
    c.near = 1
    c.far = 760
    s.bias = -0.0009
    s.normalBias = 0.16
    s.autoUpdate = false
  }
  /** Se activa y se apaga con la calidad: cambia el número de luces, y con él los sombreadores. */
  ajusta(on: boolean) {
    if (on === this.luz.castShadow) return
    this.luz.castShadow = on
    penumbra(on ? this.sol : null)
    // la penumbra ya cuenta con la inclinación del suelo: con menos margen, la sombra arranca más cerca del pie
    this.sol.shadow.bias = on ? -0.00036 : -0.0006
    this.centro.setX(1e6)
    if (on) this.scene.add(this.luz, this.luz.target)
    else {
      this.scene.remove(this.luz, this.luz.target)
      this.luz.shadow.map?.dispose()
      this.luz.shadow.map = null
    }
  }
  update(r: THREE.WebGLRenderer) {
    if (!this.luz.castShadow) return
    const p = this.sol.target.position,
      d = this.sol.position.clone().sub(p).normalize()
    if (p.distanceTo(this.centro) < PASO && d.dot(this.dir) > GIRO) return
    this.centro.copy(p)
    this.dir.copy(d)
    this.luz.target.position.copy(p)
    this.luz.position.copy(p).addScaledVector(d, 380)
    const guarda = this.scene.children.map(o => o.visible),
      sombraSol = this.sol.shadow.autoUpdate,
      q = nivel.q,
      antes = r.getRenderTarget(),
      info = { ...r.info.render }
    // sin piezas finas: a esta escala no llegan a un punto del mapa
    nivel.q = 1
    for (const o of this.scene.children) if (!(o as THREE.Light).isLight && !this.quietos.includes(o)) o.visible = false
    this.sol.shadow.autoUpdate = false
    this.luz.shadow.needsUpdate = true
    this.cam.position.set(p.x, p.y + 900, p.z)
    this.cam.lookAt(p.x, p.y + 2000, p.z)
    this.cam.updateMatrixWorld()
    r.setRenderTarget(this.rt)
    r.render(this.scene, this.cam)
    r.setRenderTarget(antes)
    this.scene.children.forEach((o, i) => (o.visible = guarda[i]))
    this.sol.shadow.autoUpdate = sombraSol
    nivel.q = q
    Object.assign(r.info.render, info)
    this.n++
  }
}
