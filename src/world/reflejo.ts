/** Reflejo del agua, en calidad alta y, en media, solo junto al azud: la escena vista desde debajo de la superficie, a media resolución y sin personas ni coches. */
import * as THREE from 'three'
import { WorldMap } from './map'
import { flora } from './arboles'
import { AGUA, TRAMOS, extremos, mundo, orilla, type Tramo } from '../places/bures'

const canalEn = (t: Tramo, u: number): [number, number, number, number] => {
  const [x, z] = mundo(t, u, (orilla(t.n, u) + orilla(t.o, u)) / 2)
  return [x, AGUA, z, 7]
}

/** Metros desde la cámara a los que el reflejo empieza a perderse y desaparece. */
const CERCA = 110,
  LEJOS = 160
const u = {
  uRef: { value: null as THREE.Texture | null },
  uRefM: { value: new THREE.Matrix4() },
  /** Fuerza, de 0 a 1, y cota del plano reflejado. */
  uRefK: { value: 0 },
  uRefH: { value: 0 },
}
// Sustituye al cielo del entorno como luz reflejada: la mezcla por Fresnel es la del propio material.
const MEZCLA = `#include <lights_fragment_maps>
#ifdef LADERA
// donde no llega la imagen reflejada, las laderas del valle tapan el horizonte claro
if(vWp.y>uRefH+.3||uRefK<.01){float ry=abs(reflect(normalize(vWp-cameraPosition),inverseTransformDirection(normal,viewMatrix)).y);radiance*=mix(vec3(.26,.31,.24),vec3(1.),smoothstep(.10,.42,ry));}
#endif
if(uRefK>0.){
  float k=uRefK*(1.-smoothstep(.3,1.6,abs(vWp.y-uRefH)));
  if(k>0.){
    vec3 r=reflect(normalize(vWp-cameraPosition),inverseTransformDirection(normal,viewMatrix)); r.y=abs(r.y);
    vec4 p=uRefM*vec4(vec3(vWp.x,uRefH,vWp.z)+r*min(distance(vWp,cameraPosition)*.5,14.),1.);
    vec2 q=p.xy/p.w; q=mix(q,clamp(q,.002,.998),step(0.,p.w));
    vec3 c=textureLod(uRef,q,0.).rgb; float l=c.r+c.g+c.b;
    // el sol ya brilla por su cuenta y algún metal lejano da un punto cegador
    if(l>=0.&&l<6.)radiance=mix(radiance,c,k);
  }
}`

export class Reflejo {
  private rt: THREE.WebGLRenderTarget | null = null
  private cam = new THREE.PerspectiveCamera()
  private frustum = new THREE.Frustum()
  private esfera = new THREE.Sphere()
  private size = new THREE.Vector2()
  private fuerza = 0
  private t = 0
  private visto = -1e9
  private margen = 0
  /** Lo dibujado en el último pase, para sumarlo al coste del fotograma. */
  calls = 0
  triangles = 0
  constructor(
    private scene: THREE.Scene,
    private map: WorldMap,
    private aguas: THREE.Mesh[],
    /** Lo que se refleja, además del cielo y las luces. */
    private quietos: THREE.Object3D[],
    private bosque: THREE.Group,
    /** En calidad media, cuándo se dibuja y qué refleja. */
    private media?: { on: () => boolean; ve: THREE.Object3D[] },
  ) {
    for (const a of aguas) this.moja(a)
  }
  private moja(agua: THREE.Mesh) {
    const m = agua.material as THREE.Material,
      compila = m.onBeforeCompile,
      clave = m.customProgramCacheKey
    m.onBeforeCompile = (s, r) => {
      compila.call(m, s, r)
      Object.assign(s.uniforms, u)
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uRef;uniform mat4 uRefM;uniform float uRefK,uRefH;')
        .replace('#include <lights_fragment_maps>', MEZCLA)
    }
    m.customProgramCacheKey = () => clave.call(m) + 'reflejo'
    // la cámara de marcha atrás y la sombra lejana también dibujan el agua, pero la imagen no es la suya
    agua.onBeforeRender = (_r, _s, c) => (u.uRefK.value = c === this.vista ? this.fuerza : 0)
  }
  private vista: THREE.Camera | null = null
  private poco = false
  private turno = false
  /** Distancia, cota y si es río, del agua más cercana que entra en la imagen y no tapa el terreno. */
  private cerca(cam: THREE.PerspectiveCamera): [number, number, boolean] | null {
    const { line, lev } = this.map.raw.water,
      p = cam.position
    let d = LEJOS,
      h = NaN,
      rio = true
    this.frustum.setFromProjectionMatrix(this.cam.projectionMatrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    const mira = (x: number, y: number, z: number, r: number, esRio: boolean) => {
      const e = Math.max(0, Math.hypot(x - p.x, y - p.y, z - p.z) - r)
      if (e >= d || p.y < y + 0.05) return
      this.esfera.center.set(x, y, z)
      this.esfera.radius = r
      if (!this.frustum.intersectsSphere(this.esfera)) return
      for (let i = 1; i < 12; i++) {
        const k = i / 12
        if (this.map.terrain(p.x + (x - p.x) * k, p.z + (z - p.z) * k) > p.y + (y - p.y) * k + 1.5) return
      }
      d = e
      h = y
      rio = esRio
    }
    for (let i = 0; i < lev.length; i++) mira(line[i * 2], lev[i], line[i * 2 + 1], 16, true)
    if (this.map.canal) for (const t of TRAMOS) for (let [u, b] = extremos(t); u < b; u += 12) mira(...canalEn(t, u), true)
    for (const q of this.map.raw.pools) {
      let x = 0,
        z = 0,
        r = 0
      const n = q.r.length / 2
      for (let i = 0; i < n; i++) {
        x += q.r[i * 2] / n
        z += q.r[i * 2 + 1] / n
      }
      for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(q.r[i * 2] - x, q.r[i * 2 + 1] - z))
      mira(x, q.h + 0.12, z, r, false)
    }
    return Number.isNaN(h) ? null : [d, h, rio]
  }
  update(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, quality: number) {
    this.calls = this.triangles = 0
    const ahora = performance.now(),
      dt = Math.min((ahora - this.t) / 1000, 0.1)
    this.t = ahora
    this.vista = cam
    this.poco = quality < 2
    if (quality < 2 && !this.media?.on()) {
      this.fuerza = 0
      this.rt?.dispose()
      this.rt = null
      return
    }
    cam.updateMatrixWorld()
    const a = this.cerca(cam)
    let meta = 0
    if (a) {
      this.visto = ahora
      if (!this.fuerza || Math.abs(a[1] - u.uRefH.value) < 0.15) {
        u.uRefH.value = a[1]
        // en la orilla del río, sin margen, la ondulación deja ver el cielo por la rendija; en las piscinas asomaría el fondo
        this.margen = a[2] ? 0.5 : -0.01
        // desde lo alto se mira el agua casi a plomo y apenas refleja
        meta = (1 - THREE.MathUtils.smoothstep(a[0], CERCA, LEJOS)) * (1 - THREE.MathUtils.smoothstep(cam.position.y - a[1], 30, 45))
      }
    } else if (ahora - this.visto < 600) meta = this.fuerza
    // entra, sale y cambia de plano poco a poco
    this.fuerza += THREE.MathUtils.clamp(meta - this.fuerza, -dt * 2.5, dt * 2.5)
    if (this.fuerza > 0 && cam.position.y > u.uRefH.value) {
      // en media, uno de cada dos fotogramas: la imagen se proyecta con la cámara que la dibujó y no se desplaza
      if (!this.poco || !this.rt || (this.turno = !this.turno)) this.dibuja(r, cam, u.uRefH.value)
    } else this.fuerza = 0
  }
  private remoto(o: THREE.Mesh, cam: THREE.Camera) {
    const b = (o as THREE.InstancedMesh).boundingSphere ?? o.geometry?.boundingSphere
    return !!b && Math.hypot(b.center.x - cam.position.x, b.center.z - cam.position.z) - b.radius > 60
  }
  private dibuja(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, h: number) {
    const s = r.getDrawingBufferSize(this.size),
      w = this.poco ? Math.min(s.x >> 1, 420) : Math.min(s.x >> 1, 1024),
      c = this.cam
    if (!this.rt) this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    this.rt.setSize(w, Math.round((w * s.y) / s.x))
    u.uRef.value = this.rt.texture
    // cámara simétrica respecto al plano y = h
    const mira = cam.getWorldDirection(new THREE.Vector3()),
      arriba = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion)
    c.position.set(cam.position.x, 2 * h - cam.position.y, cam.position.z)
    c.up.set(-arriba.x, arriba.y, -arriba.z)
    c.lookAt(c.position.x + mira.x, c.position.y - mira.y, c.position.z + mira.z)
    c.far = cam.far
    c.updateMatrixWorld()
    const P = c.projectionMatrix.copy(cam.projectionMatrix)
    u.uRefM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(P).multiply(c.matrixWorldInverse)
    // el plano cercano pasa a ser el del agua (Lengyel): lo que está debajo no se dibuja
    const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), this.margen - h).applyMatrix4(c.matrixWorldInverse),
      n = plano.normal,
      e = P.elements,
      k =
        2 / ((n.x * (Math.sign(n.x) + e[8])) / e[0] + (n.y * (Math.sign(n.y) + e[9])) / e[5] - n.z + (plano.constant * (1 + e[10])) / e[14])
    e[2] = n.x * k
    e[6] = n.y * k
    e[10] = n.z * k + 1
    e[14] = plano.constant * k
    const hijos = this.scene.children,
      guarda = hijos.map(o => o.visible),
      arboles = this.bosque.children as THREE.Mesh[],
      copas = arboles.map(o => o.geometry),
      antes = r.getRenderTarget(),
      sombras = r.shadowMap.autoUpdate,
      i = { ...r.info.render }
    for (const o of hijos)
      if (!(o as THREE.Light).isLight && !this.quietos.includes(o) && o !== this.bosque && o.renderOrder > -10) o.visible = false
    for (const o of arboles) o.geometry = flora.far
    const calles = this.poco ? this.quietos.flatMap(o => o.children).filter(o => o.visible && !this.media!.ve.includes(o)) : [],
      // en media solo se refleja lo cercano: lo demás apenas ocupa unos píxeles del agua
      lejos = this.poco
        ? [...arboles, ...this.media!.ve.flatMap(o => o.children)].filter(o => o.visible && this.remoto(o as THREE.Mesh, cam))
        : [],
      aguas = this.aguas.filter(o => o.visible)
    for (const o of [...calles, ...lejos, ...aguas]) o.visible = false
    r.shadowMap.autoUpdate = false
    r.setRenderTarget(this.rt)
    r.render(this.scene, c)
    r.setRenderTarget(antes)
    r.shadowMap.autoUpdate = sombras
    for (const o of [...calles, ...lejos, ...aguas]) o.visible = true
    arboles.forEach((o, j) => (o.geometry = copas[j]))
    hijos.forEach((o, j) => (o.visible = guarda[j]))
    const d = r.info.autoReset ? { calls: 0, triangles: 0 } : i
    this.calls = r.info.render.calls - d.calls
    this.triangles = r.info.render.triangles - d.triangles
  }
}
