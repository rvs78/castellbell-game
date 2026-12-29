import * as THREE from 'three'
/** Castillo de fuegos: un único objeto de puntos reutilizado. */
/** Punto difuminado: de cerca, sin él, cada chispa sería un cuadrado. */
let tex: THREE.DataTexture | null = null
function punto() {
  if (!tex) {
    const n = 32,
      d = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) {
      const r = Math.hypot((i % n) - 15.5, ((i / n) | 0) - 15.5) / 15.5,
        v = Math.max(0, 1 - r) ** 1.4 * 255
      d.set([v, v, v, 255], i * 4)
    }
    tex = new THREE.DataTexture(d, n, n)
    tex.magFilter = THREE.LinearFilter
    tex.needsUpdate = true
  }
  return tex
}
export class Fireworks {
  private n = 480
  private p = new Float32Array(this.n * 3)
  private c = new Float32Array(this.n * 3)
  private v = new Float32Array(this.n * 3)
  private l = new Float32Array(this.n)
  private i = 0
  private pts: THREE.Points
  private rockets: { x: number; y: number; z: number; t: number }[] = []
  constructor(s: THREE.Scene, tam = 0.9) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3))
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 3))
    this.pts = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        size: tam,
        map: punto(),
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    )
    this.pts.frustumCulled = false
    this.pts.visible = false
    s.add(this.pts)
  }
  launch(x: number, y: number, z: number) {
    this.rockets.push({ x, y, z, t: 0.75 })
  }
  burst(x: number, y: number, z: number, n = 80, sp = 13, col?: string) {
    const a = new THREE.Color(col ?? ['#ffcf5a', '#ff5a4a', '#6ab7ff', '#8be28b', '#ff9ad5'][Math.floor(Math.random() * 5)])
    for (let k = 0; k < n; k++) {
      const j = this.i++ % this.n,
        u = Math.random() * 2 - 1,
        t = Math.random() * 6.28,
        r = Math.sqrt(1 - u * u),
        s = sp * (0.75 + Math.random() * 0.3)
      this.p.set([x, y, z], j * 3)
      this.v.set([r * Math.cos(t) * s, u * s, r * Math.sin(t) * s], j * 3)
      this.c.set([a.r, a.g, a.b], j * 3)
      this.l[j] = 1.2 + Math.random() * 0.7
    }
  }
  update(dt: number) {
    for (const r of this.rockets) {
      r.t -= dt
      r.y += 52 * dt
      if (r.t <= 0) this.burst(r.x, r.y, r.z)
    }
    this.rockets = this.rockets.filter(r => r.t > 0)
    let on = false
    for (let j = 0; j < this.n; j++) {
      if (this.l[j] <= 0) {
        if (this.l[j] > -9) {
          this.p[j * 3 + 1] = -9999
          this.l[j] = -10
        }
        continue
      }
      on = true
      this.l[j] -= dt
      const d = Math.exp(-dt * 1.3)
      for (let k = 0; k < 3; k++) {
        this.v[j * 3 + k] *= d
        this.p[j * 3 + k] += this.v[j * 3 + k] * dt
        this.c[j * 3 + k] *= 1 - dt * 0.7
      }
      this.v[j * 3 + 1] -= 5 * dt
    }
    this.pts.visible = on
    if (on) {
      this.pts.geometry.attributes.position.needsUpdate = true
      this.pts.geometry.attributes.color.needsUpdate = true
    }
  }
}
/** Polvo que levantan los pies al correr. */
export class Polvo {
  private N = 24
  private i = 0
  private L: { s: THREE.Sprite; t: number; vx: number; vz: number }[] = []
  constructor(s: THREE.Scene) {
    const c = document.createElement('canvas')
    c.width = c.height = 32
    const g = c.getContext('2d')!,
      q = g.createRadialGradient(16, 16, 0, 16, 16, 16)
    q.addColorStop(0, 'rgba(255,255,255,.9)')
    q.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = q
    g.fillRect(0, 0, 32, 32)
    const map = new THREE.CanvasTexture(c)
    for (let i = 0; i < this.N; i++) {
      const p = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: '#b7a88e', transparent: true, depthWrite: false }))
      p.visible = false
      s.add(p)
      this.L.push({ s: p, t: 9, vx: 0, vz: 0 })
    }
  }
  pisa(x: number, y: number, z: number, yaw: number) {
    for (let k = 0; k < 3; k++) {
      const q = this.L[this.i++ % this.N],
        a = yaw + Math.PI + (Math.random() - 0.5) * 1.7,
        v = 0.7 + Math.random() * 0.8
      q.t = 0
      q.vx = Math.sin(a) * v
      q.vz = Math.cos(a) * v
      q.s.position.set(x + (Math.random() - 0.5) * 0.2, y, z + (Math.random() - 0.5) * 0.2)
      q.s.visible = true
    }
  }
  update(dt: number) {
    for (const q of this.L) {
      if (!q.s.visible) continue
      q.t += dt
      const k = q.t / 0.65
      if (k >= 1) {
        q.s.visible = false
        continue
      }
      q.s.position.x += q.vx * dt
      q.s.position.z += q.vz * dt
      q.s.position.y += 0.45 * dt
      q.s.scale.setScalar(0.16 + k * 0.5)
      q.s.material.opacity = 0.42 * (1 - k)
    }
  }
}
