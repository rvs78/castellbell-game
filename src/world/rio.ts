/** Agua con corriente. Un mapa guarda, para cada punto del río, hacia dónde va, a qué velocidad, cuánta espuma lleva y qué hondura tiene. */
import * as THREE from 'three'
import { corriente, ZONA } from '../places/azud'
import { AGUA, TRAMOS, extremos, mundo, orilla } from '../places/bures'
import type { WorldMap } from './map'
import { surfaceMaterial } from './surface'
import { waterUniforms } from './town'

/** Metros por segundo y metros de hondura que caben en el mapa. */
export const RAPIDEZ = 2.5,
  HONDO = 2.4
/** Rizos y espuma: los calcula el horno al empezar (`horno.ts`). */
export const onda = { value: null as THREE.Texture | null }

/** Un punto del mapa en cuatro bytes: dirección y rapidez, espuma y hondura. */
export const cifra = (vx: number, vz: number, espuma: number, hondo: number) =>
  [128 + (vx / RAPIDEZ) * 127, 128 + (vz / RAPIDEZ) * 127, espuma * 255, (hondo / HONDO) * 255].map(v =>
    Math.max(0, Math.min(255, Math.round(v))),
  )

/** Material del agua. `F` es la expresión GLSL que da el punto del mapa de corriente. */
export const materialRio = (F: string, uniforms: Record<string, THREE.IUniform> = {}, head = '') =>
  surfaceMaterial({
    uniforms: { ...uniforms, uOnda: onda, uT: waterUniforms.uT },
    params: { vertexColors: false, transparent: true, defines: { LADERA: 1 } } as THREE.MeshStandardMaterialParameters,
    head: `uniform sampler2D uOnda;uniform float uT;${head}`,
    // la textura avanza con la corriente en dos copias desfasadas: cuando una se estira demasiado, manda la otra
    body: `vec4 F=${F};vec2 v=(F.rg*255.-128.)/127.*${RAPIDEZ.toFixed(1)};float rap=length(v),ds=length(cameraPosition-vWp);
    float f=uT*.42+texture(uOnda,vWp.xz*.021).a*1.6,a=fract(f),b=fract(f+.5),w=abs(1.-2.*a);
    vec2 p=vWp.xz/5.,p1=p-v*(a-.5)*.46,p2=p-v*(b-.5)*.46+.37;vec4 A=mix(texture(uOnda,p1),texture(uOnda,p2),w),B=A;if(uDet>.5)B=mix(texture(uOnda,p1*2.7),texture(uOnda,p2*2.7),w);
    vec2 n=((A.rg*2.-1.)*.62+(B.rg*2.-1.)*.38)*mix(.10,.55,smoothstep(.1,1.5,rap))/(1.+ds*.018);
    float e=F.b,red=A.b*.6+B.b*.5+A.a*.25,esp=smoothstep(1.04-e*1.05,1.36-e*1.05,red)*step(.02,e);esp=max(esp,smoothstep(.72,1.,e)*.85);
    float fo=F.a;vec3 V=normalize(cameraPosition-vWp);float fr=pow(1.-max(V.y,0.),4.);
    gBump=vec3(n.x,0.,n.y);gRough=mix(.06,.8,esp);
    diffuseColor.rgb=mix(mix(vec3(.12,.11,.055),vec3(.030,.052,.034),smoothstep(0.,.6,fo)),vec3(.74,.77,.75),esp);
    diffuseColor.a=max(mix(mix(.30,.985,smoothstep(0.,.42,fo)),.97,fr)*smoothstep(0.,.035,fo),esp*.95);`,
  })

const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export interface Cauce {
  /** Esquina, columnas y filas del mapa, con un punto cada cuatro metros. */ x0: number
  z0: number
  W: number
  H: number
  d: Uint8Array
}
/** Mapa de corriente de todo el río. El agua corre donde el cauce tiene pendiente y se remansa donde es llano y junto a la orilla. */
export function cauce(m: WorldMap): Cauce {
  const { line, lev, cells } = m.raw.water,
    N = m.nx + 1,
    rio = new Uint8Array(N * (m.nz + 1)),
    [zx0, zz0, zx1, zz1] = ZONA
  for (const [j, a, b] of cells)
    for (let i = a; i <= b; i++) {
      rio[j * N + i] = 1
      rio[(j + 1) * N + i] = 1
    }
  for (let j = (zz0 - m.z0) / 4; j <= (zz1 - m.z0) / 4; j++) for (let i = (zx0 - m.x0) / 4; i <= (zx1 - m.x0) / 4; i++) rio[j * N + i] = 1
  let i0 = m.nx,
    i1 = 0
  for (const [, a, b] of cells) {
    i0 = Math.min(i0, a)
    i1 = Math.max(i1, b)
  }
  const W = i1 - i0 + 1,
    H = m.nz + 1,
    d = new Uint8Array(W * H * 4).map((_, i) => (i % 4 < 2 ? 128 : 0)),
    n = lev.length
  for (let j = 0; j < H; j++)
    for (let i = i0; i <= i1; i++) {
      if (!rio[j * N + i]) continue
      const x = m.x0 + i * 4,
        z = m.z0 + j * 4
      let c = 1e9,
        q = 0
      for (let k = 0; k < n; k++) {
        const e = (line[k * 2] - x) ** 2 + (line[k * 2 + 1] - z) ** 2
        if (e < c) {
          c = e
          q = k
        }
      }
      const a = Math.max(0, q - 3),
        b = Math.min(n - 1, q + 3),
        dx = line[b * 2] - line[a * 2],
        dz = line[b * 2 + 1] - line[a * 2 + 1],
        l = Math.hypot(dx, dz) || 1,
        cae = Math.max(0, (lev[a] - lev[b]) / l)
      // distancia a la orilla, en puntos del mapa: junto a ella el agua roza y se frena
      let o = 4
      for (let u = -3; u <= 3; u++)
        for (let w = -3; w <= 3; w++) {
          const s = j + w,
            t = i + u
          if (s >= 0 && s <= m.nz && t >= 0 && t < N && !rio[s * N + t]) o = Math.min(o, Math.hypot(u, w))
        }
      const v = Math.min(1.9, 0.3 + 8.5 * Math.sqrt(cae)) * (0.35 + 0.65 * suave(0.5, 3.5, o))
      let vx = (dx / l) * v,
        vz = (dz / l) * v,
        espuma = 0.5 * suave(0.008, 0.021, cae),
        hondo = lev[q] - m.h[j * N + i]
      // en el azud manda su propia corriente, y a su alrededor se pasa de una a otra
      const fx = Math.min(zx1, Math.max(zx0, x)),
        fz = Math.min(zz1, Math.max(zz0, z)),
        k = m.fino ? 1 - suave(0, 28, Math.hypot(x - fx, z - fz)) : 0
      if (k > 0) {
        const [ax, az, ae] = corriente(m.fino!, fx, fz)
        vx += (ax - vx) * k
        vz += (az - vz) * k
        espuma += (ae - espuma) * k
        if (x === fx && z === fz) hondo = m.fino!.nivel(x, z) - m.fino!.y(x, z)
      }
      d.set(cifra(vx, vz, espuma, hondo), (j * W + i - i0) * 4)
    }
  return { x0: m.x0 + i0 * 4, z0: m.z0, W, H, d }
}
export function textura(d: Uint8Array, W: number, H: number) {
  const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, W, H)
  t.minFilter = t.magFilter = THREE.LinearFilter
  t.needsUpdate = true
  return t
}
let mapa: { uRio: { value: THREE.Texture }; uRioM: { value: THREE.Vector4 } } | null = null
/** Agua del río, con el mapa de corriente del pueblo. */
export function materialCauce(m: WorldMap) {
  if (!mapa) {
    const c = cauce(m)
    // cada punto del mapa cae en el centro de un píxel
    mapa = {
      uRio: { value: textura(c.d, c.W, c.H) },
      uRioM: { value: new THREE.Vector4(c.x0 - 2, c.z0 - 2, 1 / (c.W * 4), 1 / (c.H * 4)) },
    }
  }
  return materialRio(
    'cauce(vWp.xz)',
    mapa,
    // la espuma se junta a rodales: entre uno y otro, el rápido solo riza
    'uniform sampler2D uRio;uniform vec4 uRioM;vec4 cauce(vec2 P){vec4 F=texture(uRio,(P-uRioM.xy)*uRioM.zw);F.b*=.25+1.1*smoothstep(.40,.66,texture(uOnda,P*.019).a*.6+texture(uOnda,P*.071+.4).a*.4);return F;}',
  )
}
/** Lámina del canal Burés: agua lenta, sin espuma. La corriente depende solo de x: basta un mapa de una fila. */
export function aguaCanal() {
  const X0 = -464,
    W = 136,
    d = new Uint8Array(W * 4),
    pos: number[] = [],
    idx: number[] = []
  for (let i = 0; i < W; i++) {
    const x = X0 + (i + 0.5) * 4,
      t = TRAMOS[x < -425 ? 1 : 0],
      [a, b] = extremos(t),
      u = Math.min(b - 1, Math.max(a + 1, t.c === 1 ? x : (x - t.x) / t.c)),
      m = (w: number) => mundo(t, w, (orilla(t.n, w) + orilla(t.o, w)) / 2),
      [p, q] = [m(u - 1), m(u + 1)],
      l = Math.hypot(q[0] - p[0], q[1] - p[1])
    d.set(cifra(((p[0] - q[0]) / l) * 0.34, ((p[1] - q[1]) / l) * 0.34, 0, 0.95), i * 4)
  }
  for (const t of TRAMOS) {
    const [a, b] = extremos(t),
      n = Math.round((b - a) / 5)
    for (let i = 0; i <= n; i++) {
      const u = a + ((b - a) * i) / n,
        o = pos.length / 3
      for (const p of [mundo(t, u, orilla(t.n, u) - 0.2), mundo(t, u, orilla(t.o, u) + 0.2)]) pos.push(p[0], AGUA, p[1])
      if (i) idx.push(o - 2, o - 1, o, o - 1, o + 1, o)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)) // prettier-ignore
  g.setIndex(idx)
  const m = new THREE.Mesh(
    g,
    materialRio(`texture(uCan,vec2((vWp.x-(${X0}.))/${W * 4}.,.5))`, { uCan: { value: textura(d, W, 1) } }, 'uniform sampler2D uCan;'),
  )
  m.renderOrder = 2
  m.receiveShadow = true
  return m
}
