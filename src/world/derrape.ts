import * as THREE from 'three'
import type { Vehicle } from '../vehicles/vehicle'
import type { Particulas } from './particulas'

/** Dos bandas de goma en una sola malla circular. Cada tramo comparte los bordes con el siguiente. */
const MAX = 192,
  VIDA = 8
export class Derrape {
  private geo = new THREE.BufferGeometry()
  private pos = new THREE.BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(THREE.DynamicDrawUsage)
  private datos = new THREE.BufferAttribute(new Float32Array(MAX * 12), 3).setUsage(THREE.DynamicDrawUsage)
  private reloj = { value: 0 }
  private malla: THREE.Mesh
  private anterior = [0, 1].map(() => ({ x: 0, y: 0, z: 0, w: 0, zAncho: 0 }))
  private sigue = [false, false]
  private coche: Vehicle | null = null
  private rayo = new THREE.Ray(new THREE.Vector3(), new THREE.Vector3(0, -1, 0))
  private punto = new THREE.Vector3()
  private centro = new THREE.Vector2(Infinity, Infinity)
  private asfalto: THREE.Triangle[] = []
  private ultimo = 0
  private total = 0
  private humo = 0
  constructor(
    escena: THREE.Scene,
    private calzadas: THREE.Object3D,
  ) {
    const indices = []
    for (let i = 0; i < MAX * 4; i += 4) indices.push(i, i + 2, i + 1, i + 2, i + 3, i + 1)
    this.geo.setIndex(indices)
    this.geo.setAttribute('position', this.pos)
    this.geo.setAttribute('goma', this.datos)
    const mat = new THREE.ShaderMaterial({
      uniforms: { tiempo: this.reloj },
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
      vertexShader: `attribute vec3 goma; uniform float tiempo; varying vec2 huella;
        void main(){huella=vec2(goma.x,goma.z*(1.-smoothstep(4.,${VIDA.toFixed(1)},tiempo-goma.y)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 huella;
        void main(){float x=abs(huella.x),b=1.-smoothstep(.72,1.,x);
          float surco=smoothstep(.02,.1,abs(x-.42));
          gl_FragColor=vec4(0.,0.,0.,huella.y*b*(.62+.38*surco));}`,
    })
    this.malla = new THREE.Mesh(this.geo, mat)
    this.malla.visible = this.malla.frustumCulled = false
    escena.add(this.malla)
  }
  /** Las calzadas se construyen en coordenadas del mundo. Conservamos solo los triángulos
   * próximos para no recorrer el sector completo por cada rueda y paso de física. */
  private prepara(x: number, z: number) {
    if (Math.abs(x - this.centro.x) < 12 && Math.abs(z - this.centro.y) < 12) return
    this.centro.set(x, z)
    this.asfalto.length = 0
    for (const objeto of this.calzadas.children) {
      const g = (objeto as THREE.Mesh).geometry,
        esfera = g.boundingSphere
      if (!g.attributes.rd || !g.index || !esfera || Math.hypot(esfera.center.x - x, esfera.center.z - z) > esfera.radius + 24) continue
      const p = g.attributes.position,
        indices = g.index.array
      for (let k = 0; k < indices.length; k += 3) {
        const a = indices[k],
          b = indices[k + 1],
          c = indices[k + 2]
        if (
          Math.min(p.getX(a), p.getX(b), p.getX(c)) > x + 16 ||
          Math.max(p.getX(a), p.getX(b), p.getX(c)) < x - 16 ||
          Math.min(p.getZ(a), p.getZ(b), p.getZ(c)) > z + 16 ||
          Math.max(p.getZ(a), p.getZ(b), p.getZ(c)) < z - 16
        )
          continue
        const via = g.attributes.rd.getW(a)
        if (via === 1 || via === 2) this.asfalto.push(new THREE.Triangle().setFromAttributeAndIndices(p, a, b, c))
      }
    }
  }
  private altura(x: number, y: number, z: number) {
    this.rayo.origin.set(x, y + 0.4, z)
    let suelo = -Infinity
    for (const t of this.asfalto) {
      if (this.rayo.intersectTriangle(t.a, t.b, t.c, true, this.punto)) suelo = Math.max(suelo, this.punto.y)
    }
    return suelo
  }
  update(dt: number, v: Vehicle | null, calidad: number, p: Particulas) {
    if (!dt) return
    this.reloj.value += dt
    if (this.reloj.value - this.ultimo > VIDA || !calidad) {
      this.malla.visible = false
      this.total = 0
    }
    const fuerza = v ? THREE.MathUtils.smoothstep(Math.abs(v.deriva), 0.018, 0.12) : 0
    if (!calidad || !v || v.m.two || v.v < 8 || v.vy || v.sunk || !fuerza || !v.wheels[2]) {
      this.coche = null
      return
    }
    if (this.coche !== v) {
      this.sigue.fill(false)
      this.coche = v
      this.humo = 0
    }
    this.prepara(v.x, v.z)
    this.humo += dt * (calidad === 2 ? 22 : 14)
    const emite = this.humo >= 1
    if (emite) this.humo %= 1
    const eje = v.wheels[2].position.z,
      sen = Math.sin(v.yaw),
      cos = Math.cos(v.yaw)
    for (let lado = 0; lado < 2; lado++) {
      const u = (lado ? 1 : -1) * v.wheels[0].position.x,
        x = v.x + sen * eje + cos * u,
        z = v.z + cos * eje - sen * u,
        antes = this.anterior[lado],
        dx = x - antes.x,
        dz = z - antes.z,
        l = Math.hypot(dx, dz)
      if (this.sigue[lado] && l < 0.32 && !emite) continue
      // La altura del asfalto no siempre coincide con el relieve, sobre todo en puentes.
      const suelo = this.altura(x, v.y, z)
      if (suelo < v.y - 0.4) {
        this.sigue[lado] = false
        continue
      }
      const y = suelo + 0.012
      if (this.sigue[lado] && l < 4 && Math.abs(y - antes.y) < 0.55) {
        const i = (this.total++ % MAX) * 4
        for (let k = 0; k < 4; k++) {
          const a = k % 2 ? 1 : -1
          if (k < 2) this.pos.setXYZ(i + k, antes.x + a * antes.w, antes.y, antes.z + a * antes.zAncho)
          else this.pos.setXYZ(i + k, x + a * 0.11 * cos, y, z - a * 0.11 * sen)
          this.datos.setXYZ(i + k, a, this.reloj.value, 0.18 + 0.38 * fuerza)
        }
        this.pos.needsUpdate = this.datos.needsUpdate = true
        this.geo.setDrawRange(0, Math.min(MAX, this.total) * 6)
        this.malla.visible = true
        this.ultimo = this.reloj.value
        if (emite)
          p.pon('neumatico', {
            x,
            y: y + 0.21,
            z,
            vy: 0.6,
            vx: sen * 1.6,
            vz: cos * 1.6,
            vida: 1.15,
            r: [0.24, 1.05],
            color: '#cbc8c4',
            alfa: 0.34 * fuerza,
            freno: 1.8,
          })
      }
      this.sigue[lado] = true
      antes.x = x
      antes.y = y
      antes.z = z
      antes.w = 0.11 * cos
      antes.zAncho = -0.11 * sen
    }
  }
}
