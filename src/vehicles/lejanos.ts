/** Coches aparcados vistos a distancia: una forma sencilla por tipo, dibujada de una vez para toda la calle. */
import * as THREE from 'three'

type P3 = [number, number, number]
const VIDRIO = '#171c21',
  GOMA = '#141416',
  BLANCO = '#ffffff'

/** Largo, ancho y alto de uno; el morro mira a +z y las ruedas pisan y = 0. */
function forma(van: boolean) {
  const pos: number[] = [],
    col: number[] = [],
    k = new THREE.Color(),
    tri = (a: P3, b: P3, c: P3, q: string) => {
      pos.push(...a, ...b, ...c)
      k.set(q)
      for (let i = 0; i < 3; i++) col.push(k.r, k.g, k.b)
    },
    cuad = (a: P3, b: P3, c: P3, d: P3, q: string) => {
      tri(a, b, c, q)
      tri(a, c, d, q)
    },
    // perfil de la carrocería, del morro a la zaga: [z, alto, semiancho]
    bajo: P3[] = van
      ? [
          [0.5, 0.2, 0.45],
          [0.49, 0.44, 0.47],
          [0.35, 0.55, 0.5],
          [-0.49, 0.55, 0.5],
          [-0.5, 0.2, 0.48],
        ]
      : [
          [0.5, 0.2, 0.42],
          [0.485, 0.47, 0.44],
          [0.24, 0.63, 0.49],
          [-0.44, 0.66, 0.49],
          [-0.495, 0.58, 0.46],
          [-0.5, 0.2, 0.45],
        ],
    techo: [P3, P3, P3, P3] = van
      ? [
          [0.35, 0.55, 0.5],
          [0.2, 0.98, 0.42],
          [-0.47, 1, 0.43],
          [-0.49, 0.55, 0.5],
        ]
      : [
          [0.24, 0.63, 0.49],
          [0.05, 0.97, 0.37],
          [-0.3, 0.98, 0.37],
          [-0.46, 0.64, 0.48],
        ]
  for (const s of [-1, 1] as const) {
    const p = ([z, y, x]: P3): P3 => [x * s, y, z],
      lado = (a: P3, b: P3, c: P3, q: string) => (s > 0 ? tri(a, b, c, q) : tri(a, c, b, q))
    for (let i = 1; i + 1 < bajo.length; i++) lado(p(bajo[0]), p(bajo[i + 1]), p(bajo[i]), BLANCO)
    const [a, b, c, d] = techo.map(p)
    lado(a, d, c, BLANCO)
    lado(a, c, b, BLANCO)
    // ventanillas: en la furgoneta, solo la de la cabina
    const q = (u: number, v: number): P3 => {
        const e = (i: 0 | 1 | 2) => (a[i] + (d[i] - a[i]) * u) * (1 - v) + (b[i] + (c[i] - b[i]) * u) * v
        return [e(0) + 0.006 * s, e(1), e(2)]
      },
      fin = van ? 0.3 : 0.93
    for (const [m, n] of van
      ? [[0.06, fin]]
      : ([
          [0.09, 0.5],
          [0.54, fin],
        ] as const)) {
      lado(q(m, 0.12), q(n, 0.12), q(n, 0.88), VIDRIO)
      lado(q(m, 0.12), q(n, 0.88), q(m, 0.88), VIDRIO)
    }
    for (const [z, y, x, c] of [
      [0.492, 0.4, 0.34, '#dfe6ea'],
      [-0.503, 0.47, 0.37, '#8e1512'],
    ] as const) {
      const f = z > 0 ? s : -s,
        A: P3 = [(x - 0.09) * s, y - 0.045, z + 0.006 * Math.sign(z)],
        B: P3 = [(x + 0.07) * s, y - 0.045, z],
        C: P3 = [(x + 0.07) * s, y + 0.045, z],
        D: P3 = [(x - 0.09) * s, y + 0.045, z + 0.006 * Math.sign(z)]
      if (f > 0) cuad(A, B, C, D, c)
      else cuad(D, C, B, A, c)
    }
    for (const z of [0.3, -0.3]) {
      const n = 10,
        r = 0.215,
        rz = 0.075,
        X = 0.505 * s
      for (let i = 0; i < n; i++) {
        const e = (j: number, w: number): P3 => [
            X,
            r + Math.sin((j / n) * Math.PI * 2) * r * w,
            z + Math.cos((j / n) * Math.PI * 2) * rz * w,
          ],
          o: P3 = [X, r, z]
        lado(o, e(i + 1, 1), e(i, 1), GOMA)
        const f = (j: number): P3 => {
          const [, y, w] = e(j, 0.58)
          return [X + 0.004 * s, y, w]
        }
        lado([X + 0.004 * s, r, z], f(i + 1), f(i), '#8d9296')
      }
    }
  }
  const cinta = (l: P3[], q: (i: number) => string) => {
    for (let i = 0; i + 1 < l.length; i++) {
      const [z, y, x] = l[i],
        [Z, Y, X] = l[i + 1]
      cuad([-x, y, z], [x, y, z], [X, Y, Z], [-X, Y, Z], q(i))
    }
  }
  cinta(bajo, () => BLANCO)
  cinta(techo, i => (i === 1 || (van && i === 2) ? BLANCO : VIDRIO))
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

export interface Lejano {
  x: number
  y: number
  z: number
  yaw: number
  /** Subida del morro, en radianes. */ cabeceo: number
  van: boolean
  L: number
  W: number
  H: number
  color: string
}
const MAX = 90
export class Lejanos {
  group = new THREE.Group()
  private mallas: THREE.InstancedMesh[]
  constructor() {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, side: THREE.DoubleSide })
    this.mallas = [false, true].map(v => {
      const q = new THREE.InstancedMesh(forma(v), mat, MAX)
      q.count = 0
      q.name = 'aparcados'
      q.castShadow = q.receiveShadow = true
      q.setColorAt(0, new THREE.Color())
      this.group.add(q)
      return q
    })
  }
  pon(l: Lejano[]) {
    const M = new THREE.Matrix4(),
      R = new THREE.Quaternion(),
      E = new THREE.Euler(0, 0, 0, 'YXZ'),
      C = new THREE.Color(),
      P = new THREE.Vector3(),
      K = new THREE.Vector3()
    for (const [i, q] of this.mallas.entries()) {
      let n = 0
      for (const c of l) {
        if (+c.van !== i || n >= MAX) continue
        R.setFromEuler(E.set(-c.cabeceo, c.yaw, 0))
        q.setMatrixAt(n, M.compose(P.set(c.x, c.y, c.z), R, K.set(c.W, c.H, c.L)))
        q.setColorAt(n++, C.set(c.color))
      }
      q.count = n
      q.visible = n > 0
      q.instanceMatrix.needsUpdate = true
      q.instanceColor!.needsUpdate = true
      if (n) q.computeBoundingSphere()
    }
  }
}
