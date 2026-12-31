import * as THREE from 'three'
import { WorldMap, rnd } from './map'
import { surfaceMaterial } from './surface'

const LADO = 64
const N = LADO
export const PAL = ['#5a6846', '#7f8656', '#a89d8b', '#c29a78', '#6f6a4d', '#c6b06a', '#66834b', '#8d8a86', '#b59a74'].map(
  c => new THREE.Color(c),
)
/** Pesos por clase: bosque, hierba, grava y pavimento; lo que falta hasta 1 es roca. */
export const WT = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0.12, 0.88, 0],
  [0, 0, 0, 0],
  [0, 0, 1, 0],
  [0, 0.75, 0.25, 0],
  [0, 1, 0, 0],
  [0, 0, 0, 1],
  [0, 0, 1, 0],
]
/** Color y relieve del suelo natural; lo comparte el relieve fino de `azud.ts`. */
export const SUELO = `vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,-1.),N=normalize(vWn),c=vec3(0.),b=vec3(0.);vec2 p=vec2(vWp.x,-vWp.z);float ro=0.,mc=macro(p),ds=length(cameraPosition-vWp);
  float n=texture(uCol,vec3(p*.13,8.)).g/.2832-1.; vec4 w=vC; w=max(w+(w*(1.-w))*n*3.,w*.12); float rk=max(1.-vC.x-vC.y-vC.z-vC.w,0.); rk=max(rk,smoothstep(.80,.66,N.y+n*.05)*(1.-vC.w)); w*=1.-rk; float sum=w.x+w.y+w.z+w.w+rk;
  vec3 tint=diffuseColor.rgb;
  if(w.x>.01){c+=w.x*lay(p,7,4.,1.,T,B)*vec3(.78,.98,.75);b+=w.x*gBump;ro+=w.x*gRough;}
  if(w.y>.01){vec3 g=lay(p,6,2.6,1.2,T,B);c+=w.y*mix(g*vec3(1.05,.92,.95),g*vec3(.72,.90,.70),smoothstep(.75,1.15,mc));b+=w.y*gBump;ro+=w.y*gRough;}
  if(w.z>.01){c+=w.z*lay(p,9,3.,1.,T,B);b+=w.z*gBump;ro+=w.z*gRough;}
  if(w.w>.01){c+=w.w*lay(p,5,1.5,1.3,T,B)*.92;b+=w.w*gBump;ro+=w.w*gRough;}
  if(rk>.01){vec2 q=abs(N.x)>abs(N.z)?vec2(vWp.z,vWp.y):vec2(vWp.x,vWp.y);if(N.y>.75)q=p;c+=rk*lay(q,8,9.,1.6,T,B);b+=rk*gBump;ro+=rk*gRough;}
  c/=sum;gBump=b/sum;gRough=ro/sum;
  // tierra irregular: calvas secas y zonas húmedas; se apaga antes de que se vea la repetición. En calidad media vale la mancha ya leída
  if(uDet>.5&&ds<110.){float r=uDet>1.5?texture(uRui,p*.06).r:clamp(.5+n*.7,0.,1.),k=1.-smoothstep(45.,110.,ds),d=smoothstep(.5,.8,r),h=smoothstep(.45,.18,r);c*=mix(vec3(1.),mix(vec3(1.),vec3(1.14,1.08,.96),d*(1.-vC.w))*(1.-(.26-.12*vC.w)*h),k);gRough=clamp(gRough+(.1*d-.14*h)*k,.3,1.);grano(p*.9,.9-.4*vC.w,T,B);}
  diffuseColor.rgb=tint*mix(c,vec3(1.),smoothstep(300.,1400.,ds)*.6)*mc;`
const mat = surfaceMaterial({
  attrs: 'attribute vec4 cw; varying vec4 vC;',
  vars: 'vC=cw;',
  head: 'varying vec4 vC;',
  body: SUELO,
})
const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })

/** Terreno por sectores de 256 m con tres niveles de detalle. */
export class Terrain {
  group = new THREE.Group()
  private chunks: {
    i: number
    j: number
    x: number
    z: number
    lod: number
    canal: boolean
    m: THREE.Mesh
    g: (THREE.BufferGeometry | null)[]
  }[] = []
  /** Las losetas lejanas se dibujan juntas en bloques de 4 × 4 o de 2 × 2: una llamada por bloque. Donde ya no se dibujan calles ni casas, a media resolución. */
  private bloques: { m: THREE.Mesh; c: Terrain['chunks']; min: number }[] = []
  constructor(private map: WorldMap) {
    for (let j = 0; j < map.nz / N; j++)
      for (let i = 0; i < map.nx / N; i++) {
        const m = new THREE.Mesh(this.geo(i, j, 4), mat)
        m.receiveShadow = true
        m.matrixAutoUpdate = false
        this.group.add(m)
        this.chunks.push({
          i,
          j,
          x: map.x0 + (i + 0.5) * N * 4,
          z: map.z0 + (j + 0.5) * N * 4,
          lod: 4,
          canal: false,
          m,
          g: [null, null, m.geometry],
        })
      }
    for (const [k, st, min] of [
      [4, 8, 900],
      [4, 4, 0],
      [2, 4, 0],
    ])
      for (let j = 0; (j + 1) * k * N <= map.nz; j++)
        for (let i = 0; (i + 1) * k * N <= map.nx; i++) {
          const m = new THREE.Mesh(this.geo(i, j, st, N * k), mat)
          m.receiveShadow = true
          m.matrixAutoUpdate = false
          this.group.add(m)
          this.bloques.push({
            m,
            min,
            c: this.chunks.filter(c => Math.floor(c.i / k) === i && Math.floor(c.j / k) === j),
          })
        }
    for (const k of map.canal?.celdas ?? []) {
      const i = Math.floor((k % map.nx) / N),
        j = Math.floor(k / map.nx / N)
      this.chunks.find(c => c.i === i && c.j === j)!.canal = true
    }
    this.group.add(...this.horizon())
  }
  update(x: number, z: number, quality: number) {
    let made = 0
    for (const c of this.chunks) {
      const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - 128,
        q = [0.25, 0.4, 1][quality]
      const lod = d < (c.canal ? Math.max(130 * q, 240) : 130 * q) ? 1 : d < 520 * q ? 2 : 4
      if (lod === c.lod) continue
      const s = lod === 1 ? 0 : lod === 2 ? 1 : 2
      if (!c.g[s]) {
        if (made++ > 1) continue
        c.g[s] = this.geo(c.i, c.j, lod)
      }
      c.m.geometry = c.g[s]!
      c.lod = lod
    }
    for (const c of this.chunks) c.m.visible = true
    const lejos = (q: { x: number; z: number }) => Math.max(Math.abs(q.x - x), Math.abs(q.z - z)) - 128
    for (const { m, c, min } of this.bloques) {
      m.visible = (!min || quality < 2) && c.every(q => q.lod === 4 && q.m.visible && lejos(q) >= min)
      if (m.visible) for (const q of c) q.m.visible = false
    }
  }
  /** Suelo urbano pegado a una calle: acera. */
  private kerb(i: number, j: number) {
    const { map } = this,
      W = map.nx + 1
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const u = i + a,
          v = j + b
        if (u >= 0 && v >= 0 && u < W && v <= map.nz && map.cls[v * W + u] === 7) return true
      }
    return false
  }
  private color(o: number, i: number, j: number, y: number, slope: number, out: THREE.Color) {
    const k = this.map.cls[o],
      r = rnd(i * 3.1 + j * 7.7)
    out.copy(PAL[k])
    if (k === 0) {
      if (slope > 0.75) out.lerp(PAL[3], Math.min(1, (slope - 0.75) * 2.2))
      else if (r > 0.72) out.lerp(PAL[1], 0.5)
    }
    out.multiplyScalar(k === 7 ? 0.97 + r * 0.05 : 0.9 + r * 0.18)
  }
  private geo(ci: number, cj: number, st: number, N = LADO) {
    const { map } = this,
      W = map.nx + 1,
      n = N / st,
      pos: number[] = [],
      col: number[] = [],
      idx: number[] = [],
      nor: number[] = [],
      cw: number[] = [],
      c = new THREE.Color()
    const at = (i: number, j: number) => map.h[Math.min(map.nz, Math.max(0, j)) * W + Math.min(map.nx, Math.max(0, i))]
    const push = (i: number, j: number, dy: number) => {
      const o = j * W + i,
        y = map.h[o]
      pos.push(map.x0 + i * 4, y - dy, map.z0 + j * 4)
      this.color(o, i, j, y, Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / 8, c)
      col.push(c.r, c.g, c.b)
      const e = Math.max(1, st / 2),
        nx = (at(i - e, j) - at(i + e, j)) / (8 * e),
        nz = (at(i, j - e) - at(i, j + e)) / (8 * e),
        l = Math.hypot(nx, 1, nz)
      nor.push(nx / l, 1 / l, nz / l)
      cw.push(...(map.cls[o] === 2 && this.kerb(i, j) ? WT[7] : WT[map.cls[o]]))
    }
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) push(ci * N + i * st, cj * N + j * st, 0)
    // donde pasa el canal, la celda se dibuja recortada por la orilla
    const corta = (T: number[]) => {
      const canal = map.canal!,
        D = 8,
        vert = (u: number, v: number) => {
          const w = [1 - (u + v) / D, u / D, v / D]
          return [pos, nor, col, cw].map((L, q) => {
            const k = q === 3 ? 4 : 3
            return Array.from({ length: k }, (_, e) => T.reduce((s, t, h) => s + L[t * k + e] * w[h], 0))
          })
        }
      type Punto = { a: number[][]; d: number }
      const fila = Array.from({ length: D + 1 }, (_, v) =>
          Array.from({ length: D + 1 - v }, (_, u): Punto => {
            const a = vert(u, v)
            return { a, d: canal.borde(a[0][0], a[0][2]) }
          }),
        ),
        pon = (P: Punto[]) => {
          const fuera: Punto[] = []
          P.forEach((p, i) => {
            const q = P[(i + 1) % 3]
            if (p.d >= 0) fuera.push(p)
            if (p.d >= 0 !== q.d >= 0) {
              const k = p.d / (p.d - q.d)
              fuera.push({ a: p.a.map((L, e) => L.map((x, h) => x + (q.a[e][h] - x) * k)), d: 0 })
            }
          })
          const o = pos.length / 3
          for (const { a } of fuera) {
            pos.push(...a[0])
            nor.push(...a[1])
            col.push(...a[2])
            cw.push(...a[3])
          }
          for (let i = 2; i < fuera.length; i++) idx.push(o, o + i - 1, o + i)
        }
      for (let v = 0; v < D; v++)
        for (let u = 0; u < D - v; u++) {
          pon([fila[v][u], fila[v][u + 1], fila[v + 1][u]])
          if (u + v < D - 1) pon([fila[v][u + 1], fila[v + 1][u + 1], fila[v + 1][u]])
        }
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i,
          b = a + 1,
          d = a + n + 1
        if (st === 1 && map.canal?.celdas.has((cj * N + j) * map.nx + ci * N + i)) {
          corta([a, d, b])
          corta([b, d, d + 1])
          continue
        }
        idx.push(a, d, b, b, d, d + 1)
      }
    // faldón que oculta las juntas entre niveles de detalle
    const edge = (f: (t: number) => [number, number], flip: boolean) => {
      const o = pos.length / 3
      for (let t = 0; t <= n; t++) {
        const [i, j] = f(t * st)
        push(ci * N + i, cj * N + j, 0)
        push(ci * N + i, cj * N + j, 5 + st * 2)
      }
      for (let t = 0; t < n; t++) {
        const a = o + t * 2
        // el faldón no puede cruzar el canal
        if (st === 1 && map.canal) {
          const p = f(t),
            q = f(t + 1),
            x = map.x0 + 4 * (ci * N + (p[0] + q[0]) / 2),
            z = map.z0 + 4 * (cj * N + (p[1] + q[1]) / 2)
          if (map.canal.borde(x, z) < 2.1) continue
        }
        flip ? idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) : idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    edge(t => [t, 0], true)
    edge(t => [t, N], false)
    edge(t => [0, t], false)
    edge(t => [N, t], true)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
    g.setAttribute('cw', new THREE.Float32BufferAttribute(cw, 4))
    g.setIndex(idx)
    g.computeBoundingSphere()
    return g
  }
  /** Relieve lejano real: Montserrat, Sant Llorenç y las sierras vecinas. */
  private horizon() {
    const { far } = this.map.raw,
      f = this.map.far,
      n = far.n + 1,
      pos: number[] = [],
      col: number[] = [],
      idx: number[] = []
    const c = new THREE.Color(),
      rock = new THREE.Color('#b99c8c'),
      wood = new THREE.Color('#55644a')
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = far.x + i * far.s,
          z = far.z + j * far.s
        let y = f[j * n + i]
        const S = this.map.serra
        if (S && x > S.x + 200 && z > S.z + 200 && x < S.x + S.nx * S.s - 200 && z < S.z + S.nz * S.s - 200 && y > 430) y = 400 // ahí va el relieve fino
        if (this.map.enMapa(x, z, -120)) y = Math.min(y, this.map.terrain(x, z)) - 90
        pos.push(x, y, z)
        c.copy(wood)
          .lerp(rock, Math.min(1, Math.max(0, (y - 560) / 260)))
          .multiplyScalar(0.92 + rnd(i + j * 91) * 0.14)
        col.push(c.r, c.g, c.b)
      }
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i
        idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    // en cuatro cuartos, para no dibujar los que quedan a la espalda
    const cx = this.map.x0 + this.map.nx * 2,
      cz = this.map.z0 + this.map.nz * 2,
      cuartos: number[][] = [[], [], [], []]
    for (let i = 0; i < idx.length; i += 6) {
      const a = idx[i] * 3
      cuartos[(pos[a] > cx ? 1 : 0) + (pos[a + 2] > cz ? 2 : 0)].push(...idx.slice(i, i + 6))
    }
    return cuartos.map(I => {
      const q = new THREE.BufferGeometry()
      for (const k of ['position', 'color', 'normal']) q.setAttribute(k, g.getAttribute(k))
      q.setIndex(I)
      const b = new THREE.Box3(),
        v = new THREE.Vector3()
      for (const k of I) b.expandByPoint(v.fromArray(pos, k * 3))
      q.boundingBox = b
      q.boundingSphere = b.getBoundingSphere(new THREE.Sphere())
      return new THREE.Mesh(q, farMat)
    })
  }
}
