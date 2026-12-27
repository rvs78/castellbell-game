import * as THREE from 'three'
import { WorldMap, rnd } from './map'

const N = 64
const PAL = ['#5d7442', '#93a05a', '#b9ae9c', '#c29a78', '#6f6a4d', '#c6b06a', '#6f9a4c', '#8d8a86', '#b59a74'].map(c => new THREE.Color(c))
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })

/** Terreno por sectores de 256 m con tres niveles de detalle. */
export class Terrain {
  group = new THREE.Group()
  private chunks: { i: number; j: number; x: number; z: number; lod: number; m: THREE.Mesh; g: (THREE.BufferGeometry | null)[] }[] = []
  constructor(private map: WorldMap) {
    for (let j = 0; j < map.nz / N; j++) for (let i = 0; i < map.nx / N; i++) {
      const m = new THREE.Mesh(this.geo(i, j, 4), mat); m.receiveShadow = true; m.matrixAutoUpdate = false
      this.group.add(m); this.chunks.push({ i, j, x: map.x0 + (i + .5) * N * 4, z: map.z0 + (j + .5) * N * 4, lod: 4, m, g: [null, null, m.geometry] })
    }
    this.group.add(this.horizon())
  }
  update(x: number, z: number, quality: number) {
    let made = 0
    for (const c of this.chunks) {
      const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - 128, q = [.25, .5, 1][quality]
      const lod = d < 130 * q ? 1 : d < 520 * q ? 2 : 4
      if (lod === c.lod) continue
      const s = lod === 1 ? 0 : lod === 2 ? 1 : 2
      if (!c.g[s]) { if (made++ > 1) continue; c.g[s] = this.geo(c.i, c.j, lod) }
      c.m.geometry = c.g[s]!; c.lod = lod
    }
  }
  private color(o: number, i: number, j: number, y: number, slope: number, out: THREE.Color) {
    const k = this.map.cls[o], r = rnd(i * 3.1 + j * 7.7)
    out.copy(PAL[k])
    if (k === 0) { if (slope > .75) out.lerp(PAL[3], Math.min(1, (slope - .75) * 2.2)); else if (r > .72) out.lerp(PAL[1], .5) }
    out.multiplyScalar(k === 7 ? .97 + r * .05 : .9 + r * .18)
  }
  private geo(ci: number, cj: number, st: number) {
    const { map } = this, W = map.nx + 1, n = N / st, pos: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color()
    const at = (i: number, j: number) => map.h[Math.min(map.nz, Math.max(0, j)) * W + Math.min(map.nx, Math.max(0, i))]
    const push = (i: number, j: number, dy: number) => {
      const o = j * W + i, y = map.h[o]
      pos.push(map.x0 + i * 4, y - dy, map.z0 + j * 4)
      this.color(o, i, j, y, Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / 8, c); col.push(c.r, c.g, c.b)
    }
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) push(ci * N + i * st, cj * N + j * st, 0)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1; idx.push(a, d, b, b, d, d + 1) }
    // faldón que oculta las juntas entre niveles de detalle
    const edge = (f: (t: number) => [number, number], flip: boolean) => {
      const o = pos.length / 3
      for (let t = 0; t <= n; t++) { const [i, j] = f(t * st); push(ci * N + i, cj * N + j, 0); push(ci * N + i, cj * N + j, 5 + st * 2) }
      for (let t = 0; t < n; t++) { const a = o + t * 2; flip ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    }
    edge(t => [t, 0], true); edge(t => [t, N], false); edge(t => [0, t], false); edge(t => [N, t], true)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g
  }
  /** Relieve lejano real: Montserrat, Sant Llorenç y las sierras vecinas. */
  private horizon() {
    const { far } = this.map.raw, f = this.map.far, n = far.n + 1, pos: number[] = [], col: number[] = [], idx: number[] = []
    const c = new THREE.Color(), rock = new THREE.Color('#b99c8c'), wood = new THREE.Color('#66794d')
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = far.x + i * far.s, z = far.z + j * far.s; let y = f[j * n + i]
      if (y > 700) y += (rnd(i * 5.3 + j * 11.9) - .35) * (y - 700) * .55 // agujas de Montserrat
      if (this.map.inside(x, z, -120)) y = Math.min(y, this.map.terrain(x, z)) - 90
      pos.push(x, y, z); c.copy(wood).lerp(rock, Math.min(1, Math.max(0, (y - 560) / 260))).multiplyScalar(.92 + rnd(i + j * 91) * .14); col.push(c.r, c.g, c.b)
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m
  }
}
