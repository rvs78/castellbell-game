/** Peinados, calvicie y barba: separa el pelo de cada cabeza con su máscara y lo cambia por el de otra figura. */
import * as THREE from 'three'
import { aligera, entera } from './ligera'
import craneo from './craneo.json'

type V3 = [number, number, number]
/** Referencias de una cabeza en reposo: hueso `h` en unidades de la malla, `s` metros por unidad y, en metros desde el hueso, ojos y boca. */
export interface Cara {
  h: THREE.Vector3
  s: number
  ey: number
  mujer: boolean
  boca: THREE.Vector3
}
const corto = (n: string) => n.replace(/^Bip01[ _]?/, '').replace(/ /g, '_')
/** Medidas de la cara en la postura de reposo. */
export function mideCara(m: THREE.SkinnedMesh, eye: V3, mujer: boolean): Cara {
  const s = m.skeleton,
    donde = (k: string) => {
      const i = s.bones.findIndex(b => corto(b.name) === k)
      return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(s.boneInverses[i].clone().invert())
    },
    h = donde('Head')!,
    k = new THREE.Vector3().setFromMatrixScale(s.boneInverses[0]).x,
    a = donde('LMouthCorner'),
    b = donde('RMouthCorner')
  return {
    h,
    s: k,
    ey: eye[1],
    mujer,
    boca: a && b ? a.add(b).multiplyScalar(0.5).sub(h).multiplyScalar(k) : new THREE.Vector3(0, 0.03, 0.09),
  }
}
const EL = 19,
  AZ = 24,
  /** El centro del cráneo queda algo por encima de los ojos. */ SOBRE = 0.03
/** Radio de una cabeza sin pelo en la dirección pedida, interpolado de la rejilla medida sobre una figura calva. */
export function radio(x: number, y: number, z: number) {
  const l = Math.hypot(x, y, z) || 1,
    e = (Math.asin(y / l) / Math.PI + 0.5) * (EL - 1),
    a = ((Math.atan2(x, z) / Math.PI / 2 + 1) % 1) * AZ,
    e0 = Math.min(EL - 2, Math.floor(e)),
    a0 = Math.floor(a) % AZ,
    a1 = (a0 + 1) % AZ,
    u = e - e0,
    v = a - Math.floor(a),
    R = craneo as number[]
  return (
    0.001 *
    ((R[e0 * AZ + a0] * (1 - v) + R[e0 * AZ + a1] * v) * (1 - u) + (R[(e0 + 1) * AZ + a0] * (1 - v) + R[(e0 + 1) * AZ + a1] * v) * u)
  )
}
const hojas = new Map<string, Uint8ClampedArray>(),
  LADO = 512
/** Peso de pelo de cada vértice según la máscara (0 piel, 1 pelo). */
function pesos(g: THREE.BufferGeometry, id: string, mk: THREE.Texture, parte: 'head' | 'opacity') {
  let d = hojas.get(id)
  if (!d) {
    const c = document.createElement('canvas')
    c.width = c.height = LADO
    const x = c.getContext('2d', { willReadFrequently: true })!
    x.drawImage(mk.image as CanvasImageSource, 0, 0, LADO, LADO)
    hojas.set(id, (d = x.getImageData(0, 0, LADO, LADO).data))
  }
  const uv = g.getAttribute('uv'),
    o = new Float32Array(uv.count),
    f = (v: number) => Math.min(0.998, Math.max(0.002, v - Math.floor(v)))
  for (let i = 0; i < o.length; i++) {
    const x = Math.floor((f(uv.getX(i)) * 0.5 + (parte === 'opacity' ? 0.5 : 0)) * LADO),
      y = Math.floor((f(uv.getY(i)) * 0.5 + 0.5) * LADO)
    let s = 0
    for (const [a, b] of [
      [0, 0],
      [3, 0],
      [-3, 0],
      [0, 3],
      [0, -3],
    ])
      s += d[(Math.min(LADO - 1, Math.max(0, y + b)) * LADO + Math.min(LADO - 1, Math.max(0, x + a))) * 4 + 1]
    o[i] = s / 5 / 255
  }
  return o
}
const recorta = (g: THREE.BufferGeometry, vale: (a: number, b: number, c: number) => boolean) => {
  const I = g.index!,
    o: number[] = []
  for (let i = 0; i < entera(g); i += 3) {
    const a = I.getX(i),
      b = I.getX(i + 1),
      c = I.getX(i + 2)
    if (vale(a, b, c)) o.push(a, b, c)
  }
  const q = g.clone()
  q.setIndex(o)
  q.userData = {}
  q.setDrawRange(0, Infinity)
  return q
}
const flotante = (g: THREE.BufferGeometry, k: 'position' | 'normal') => {
  const p = g.getAttribute(k),
    o = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    o[i * 3] = p.getX(i)
    o[i * 3 + 1] = p.getY(i)
    o[i * 3 + 2] = p.getZ(i)
  }
  return o
}
/** Deja la cabeza sin su pelo: lo que abultaba se recoge sobre el cráneo y lo que colgaba desaparece. */
export function rapa(g: THREE.BufferGeometry, id: string, mk: THREE.Texture, c: Cara, hueco: number) {
  const w = pesos(g, id, mk, 'head'),
    P = flotante(g, 'position'),
    N = flotante(g, 'normal'),
    k = c.mujer ? 0.945 : 1,
    m = c.s,
    y0 = c.h.y + (c.ey + SOBRE * k) / m
  // en el cuello y bajo la barbilla la máscara confunde sombras con pelo
  for (let i = 0; i < w.length; i++) {
    const y = (P[i * 3 + 1] - c.h.y) * m - c.ey
    if (y < -0.03 && (P[i * 3 + 2] - c.h.z) * m > 0.02) w[i] = 0
  }
  const cuelga = (i: number) => {
      const x = (P[i * 3] - c.h.x) * m,
        y = (P[i * 3 + 1] - y0) * m,
        z = (P[i * 3 + 2] - c.h.z) * m
      return y < -0.075 && Math.hypot(x, y, z) > radio(x, y, z) * k + 0.012
    },
    q = recorta(g, (a, b, d) => (w[a] + w[b] + w[d]) / 3 < 0.5 || !(cuelga(a) || cuelga(b) || cuelga(d)))
  for (let i = 0; i < w.length; i++) {
    if (w[i] < 0.05) continue
    const x = (P[i * 3] - c.h.x) * m,
      y = (P[i * 3 + 1] - y0) * m,
      z = (P[i * 3 + 2] - c.h.z) * m,
      l = Math.hypot(x, y, z) || 1,
      r = Math.min(l, radio(x, y, z) * k) - hueco,
      t = Math.min(1, w[i] * 1.6),
      f = 1 + (r / l - 1) * t
    P[i * 3] = c.h.x + (x * f) / m
    P[i * 3 + 1] = y0 + (y * f) / m
    P[i * 3 + 2] = c.h.z + (z * f) / m
    if (l > radio(x, y, z) * k + 0.004 || w[i] > 0.6) {
      N[i * 3] = x / l
      N[i * 3 + 1] = y / l
      N[i * 3 + 2] = z / l
    }
  }
  q.setAttribute('position', new THREE.BufferAttribute(P, 3))
  q.setAttribute('normal', new THREE.BufferAttribute(N, 3))
  aligera(q)
  return q
}
/** De las tiras transparentes, solo las pestañas. */
export function pestanas(g: THREE.BufferGeometry, id: string, mk: THREE.Texture, c: Cara) {
  const w = pesos(g, id, mk, 'opacity')
  const P = flotante(g, 'position'),
    ojo = (i: number) => (P[i * 3 + 2] - c.h.z) * c.s > 0.045 && Math.abs((P[i * 3 + 1] - c.h.y) * c.s - c.ey) < 0.03
  return recorta(g, (a, b, d) => w[a] + w[b] + w[d] < 0.9 && ojo(a) && ojo(b) && ojo(d))
}
const ruido = (x: number, y: number, z: number) =>
  Math.sin(x * 1.7 + y * 2.3 + z) * 0.5 + Math.sin(x * 3.1 - y * 1.9 + z * 2.7) * 0.3 + Math.sin(y * 4.3 + z * 3.7 - x) * 0.2
const pasa = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Solo el pelo de una cabeza, llevado a la medida de otra. `tipo`: 0 liso, 1 ondulado, 2 rizado. */
export function peluca(g: THREE.BufferGeometry, id: string, mk: THREE.Texture, parte: 'head' | 'opacity', de: Cara, a: Cara, tipo: number) {
  const w = pesos(g, id, mk, parte),
    P = flotante(g, 'position'),
    // un collar no es pelo
    garganta = (i: number) =>
      (P[i * 3 + 2] - de.h.z) * de.s > 0.0 && (P[i * 3 + 1] - de.h.y) * de.s < de.ey - 0.1 && Math.abs(P[i * 3] * de.s) < 0.07,
    q = recorta(g, (x, y, z) =>
      parte === 'head' ? Math.max(w[x], w[y], w[z]) > 0.2 && !(garganta(x) && garganta(y)) : w[x] + w[y] + w[z] >= 0.9,
    ),
    N = flotante(g, 'normal'),
    ka = a.mujer ? 0.945 : 1,
    k = ka / (de.mujer ? 0.945 : 1)
  for (let i = 0; i < w.length; i++) {
    const j = i * 3,
      x = (P[j] - de.h.x) * de.s,
      y = (P[j + 1] - de.h.y) * de.s - de.ey,
      z = (P[j + 2] - de.h.z) * de.s
    let dx = 0,
      dy = 0,
      dz = 0
    if (tipo === 1) {
      const o = Math.sin(y * 95 + x * 22) * 0.0045 * Math.min(1, Math.max(0, 0.9 - y * 7))
      dx += o * Math.sign(x || 1) * 0.6 + N[j] * o
      dz += N[j + 2] * o
    } else if (tipo === 2) {
      const o = 0.005 + ruido(x * 130, y * 130, z * 130) * 0.0065
      dx += N[j] * o
      dy += N[j + 1] * o
      dz += N[j + 2] * o
    }
    let X = x * k + dx,
      Y = y * k + dy,
      Z = z * k + dz
    // nunca por debajo del cráneo de destino; el borde de la frente se apoya en él
    const y1 = Y - SOBRE * ka
    if (y1 > -0.09) {
      const l = Math.hypot(X, y1, Z) || 1,
        suelo = radio(X, y1, Z) * ka + (parte === 'head' ? 0.003 : 0.005),
        // en la sien y en la frente el pelo nace pegado a la piel
        sien = pasa(Z, 0, 0.03) * pasa(Math.abs(X), 0.03, 0.05) * pasa(Y, -0.045, -0.02) * (1 - pasa(Y, 0.055, 0.085)),
        borde = parte === 'head' ? Math.max(0, Math.min(1, (0.75 - w[i]) * 2)) * pasa(Z, -0.01, 0.02) : 0,
        r = Math.max(suelo, l + (Math.min(l, suelo) - l) * Math.max(borde, sien)),
        f = r / l
      X *= f
      Y = SOBRE * ka + y1 * f
      Z *= f
    }
    // en coordenadas de la figura de origen: su propio hueso ya la lleva a la cabeza de destino
    P[j] = de.h.x + X / de.s
    P[j + 1] = de.h.y + (a.ey + Y) / de.s
    P[j + 2] = de.h.z + Z / de.s
  }
  q.setAttribute('position', new THREE.BufferAttribute(P, 3))
  aligera(q)
  return q
}
/** Peinados que se ofrecen y quién los presta. */
export const PEINADOS: [string, string][] = [
  ['El de la cara', ''],
  ['Calvo', 'calvo'],
  ['Rapado', 'rapado'],
  ['Corto', 'Male_Adult_05'],
  ['Corto en punta', 'Male_Adult_08'],
  ['Tupé', 'Male_Adult_10'],
  ['Corto con volumen', 'Male_Adult_06'],
  ['Melenita', 'Male_Adult_02'],
  ['Media melena', 'Female_Adult_14'],
  ['Media melena recta', 'Female_Adult_05'],
  ['Melena larga', 'Female_Adult_08'],
  ['Coleta', 'Female_Adult_02'],
  ['Coleta alta', 'Female_Adult_01'],
  ['Coleta corta', 'Female_Adult_07'],
  ['Moño bajo', 'Female_Adult_09'],
  ['Moño alto', 'Female_Adult_17'],
]
/** Caras a las que el pelo propio les tapa la nuca, la frente o lleva gorra: solo admiten lo que vuelve a cubrirlas. */
const TAPADAS: Record<string, string[]> = {
  Female_Adult_03: ['Female_Adult_08'],
  Female_Adult_05: ['Female_Adult_08'],
  Female_Adult_14: ['Female_Adult_08'],
  Female_Adult_15: ['Female_Adult_08'],
  Female_Adult_08: [],
  Female_Adult_12: [],
  Male_Adult_17: [],
  Male_Adult_01: ['Female_Adult_08', 'Female_Adult_14', 'Male_Adult_02', 'Male_Adult_06'],
  Male_Adult_02: ['Female_Adult_08', 'Female_Adult_14', 'Male_Adult_06'],
}
export const admite = (cara: string, peinado: string) => !peinado || (peinado !== cara && (TAPADAS[cara]?.includes(peinado) ?? true))
export const TIPOS = ['Liso', 'Ondulado', 'Rizado']
export const BARBAS = ['Sin barba', 'De tres días', 'Bigote', 'Perilla', 'Completa']
/** Zona de la barba en metros desde el centro de la boca. Compartida por el color y por las capas con volumen. */
export const BARBA = `float barba(vec3 q,float t){float x=abs(q.x),y=q.y,u=max(0.,x-.03);
float labio=smoothstep(.8,1.2,length(vec2(x/.028,(y+.001)/.0105)));
float arriba=1.-smoothstep(-.007,.006,y-(.004+30.*u*u));
float abajo=smoothstep(-.012,.008,y-(-.056+.75*max(0.,x-.022)));
float atras=smoothstep(-.088,-.07,q.z)*(1.-smoothstep(.03,.05,y));
float bigote=(1.-smoothstep(.026,.04,x))*smoothstep(-.004,.004,y+x*.12)*(1.-smoothstep(.0145,.0235,y+x*.22))*step(-.05,q.z);
float cerco=(1.-smoothstep(.82,1.08,length(vec2(x/.037,(y+.02)/.041))))*step(-.05,q.z);
return labio*(t<1.5||t>3.5?max(arriba*abajo*atras,bigote):t<2.5?bigote:max(cerco,bigote));}`
/** Capas de pelo corto sobre la barbilla y las mejillas. Cada capa lleva su altura en `aCapa`. */
export function vello(g: THREE.BufferGeometry, c: Cara, largo: number, capas = 4) {
  const P = flotante(g, 'position'),
    N = flotante(g, 'normal'),
    n = P.length / 3,
    cerca = (i: number) => {
      const x = (P[i * 3] - c.h.x) * c.s - c.boca.x,
        y = (P[i * 3 + 1] - c.h.y) * c.s - c.boca.y,
        z = (P[i * 3 + 2] - c.h.z) * c.s - c.boca.z
      return Math.abs(x) < 0.085 && y > -0.1 && y < 0.08 && z > -0.11
    },
    I = recorta(g, (a, b, d) => cerca(a) && cerca(b) && cerca(d)).index!,
    q = new THREE.BufferGeometry(),
    o: number[] = []
  for (const k of Object.keys(g.attributes)) {
    const a = g.getAttribute(k),
      f = new Float32Array(n * capas * a.itemSize)
    for (let i = 0; i < n * capas; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i % n, j)
    if (k === 'position')
      for (let i = 0; i < n * capas; i++)
        for (let j = 0; j < 3; j++) f[i * 3 + j] += (N[(i % n) * 3 + j] * largo * (Math.floor(i / n) + 1)) / capas / c.s
    q.setAttribute(k, new THREE.BufferAttribute(k === 'skinIndex' ? Uint16Array.from(f) : f, a.itemSize))
  }
  q.setAttribute(
    'aCapa',
    new THREE.BufferAttribute(
      Float32Array.from({ length: n * capas }, (_, i) => (Math.floor(i / n) + 1) / capas),
      1,
    ),
  )
  for (let k = 0; k < capas; k++) for (let i = 0; i < I.count; i++) o.push(I.getX(i) + k * n)
  q.setIndex(o)
  return q
}

/** Cuero cabelludo por debajo de la cabeza: tapa los huecos que deja el pelo largo al recogerse. */
export function cuero(hueso: number, c: Cara, hueco: number) {
  const k = c.mujer ? 0.945 : 1,
    A = 30,
    E = 18,
    p: number[] = [],
    n: number[] = [],
    uv: number[] = [],
    o: number[] = []
  for (let e = 0; e <= E; e++)
    for (let a = 0; a <= A; a++) {
      const f = (a / A) * Math.PI * 2,
        // por delante empieza sobre la frente; por detrás baja hasta la nuca
        bajo = -1.36 + 1.92 * Math.pow(Math.max(0, Math.cos(f) * 0.5 + 0.5), 0.8),
        q = bajo + (Math.PI / 2 - bajo) * (e / E),
        d = [Math.cos(q) * Math.sin(f), Math.sin(q), Math.cos(q) * Math.cos(f)],
        r = radio(d[0], d[1], d[2]) * k - hueco
      p.push(c.h.x + (d[0] * r) / c.s, c.h.y + (c.ey + SOBRE * k + d[1] * r) / c.s, c.h.z + (d[2] * r) / c.s)
      n.push(d[0], d[1], d[2])
      uv.push(0, 0)
      if (e < E && a < A) {
        const i = e * (A + 1) + a
        o.push(i, i + 1, i + A + 1, i + 1, i + A + 2, i + A + 1)
      }
    }
  const q = new THREE.BufferGeometry(),
    m = p.length / 3
  q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3))
  q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  q.setAttribute(
    'skinIndex',
    new THREE.Uint16BufferAttribute(
      Array.from({ length: m * 4 }, (_, i) => (i % 4 ? 0 : hueso)),
      4,
    ),
  )
  q.setAttribute(
    'skinWeight',
    new THREE.Float32BufferAttribute(
      Array.from({ length: m * 4 }, (_, i) => (i % 4 ? 0 : 1)),
      4,
    ),
  )
  q.setIndex(o)
  return q
}

/** Un gorro aplasta el pelo que queda por encima de su borde. */
export function aplasta(g: THREE.BufferGeometry, c: Cara, borde: number, pelo: number) {
  const P = flotante(g, 'position'),
    k = c.mujer ? 0.945 : 1
  for (let i = 0; i < P.length; i += 3) {
    const x = (P[i] - c.h.x) * c.s,
      y = (P[i + 1] - c.h.y) * c.s - c.ey,
      z = (P[i + 2] - c.h.z) * c.s,
      t = pasa(y, borde - 0.022, borde + 0.004)
    if (!t) continue
    const Y = y - SOBRE * k,
      l = Math.hypot(x, Y, z) || 1,
      tope = radio(x, Y, z) * k + pelo - 0.006,
      f = 1 + (Math.min(1, tope / l) - 1) * t
    P[i] = c.h.x + (x * f) / c.s
    P[i + 1] = c.h.y + (c.ey + SOBRE * k + Y * f) / c.s
    P[i + 2] = c.h.z + (z * f) / c.s
  }
  const q = g.clone()
  q.userData = { ...g.userData }
  q.setAttribute('position', new THREE.BufferAttribute(P, 3))
  return q
}
