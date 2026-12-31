/** Gafas, gorros, bolsos y demás: piezas propias en metros y con los ejes del cuerpo (x izquierda, y arriba, z delante). */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Look } from './avatar'
import { Geo } from '../world/geo'
import { TELA, type Medida, type V3 } from './wardrobe'

const lisos = new Map<number, THREE.MeshStandardMaterial>()
/** Un solo material por dibujo. Cada pieza elige acabado con su capa: 0 tela, 1 plástico, 2 metal, 3 cristal, 4 cuero. */
function acabado(t = 0) {
  let m = lisos.get(t)
  if (m) return m
  m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: THREE.DoubleSide })
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float lay;varying float vL;varying vec3 vPb,vNb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPb=position*1.28;vNb=normal;vL=lay;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vL;varying vec3 vPb,vNb;\n${TELA}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\nif(vL<.5)diffuseColor.rgb=${t ? `tela(diffuseColor.rgb,${t}.,vPb*1.6,vNb)` : 'diffuseColor.rgb*(.93+.1*rz(vPb.xy*700.)+.05*rz(vPb.zy*60.))'};else if(vL>3.5)diffuseColor.rgb*=.86+.22*rz(vPb.xy*260.);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\nroughnessFactor=vL<.5?${t === 6 ? '.45' : 'roughnessFactor'}:vL<1.5?.3:vL<2.5?.28:vL<3.5?.08:.5;`,
      )
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vL>1.5&&vL<2.5?.85:0.;')
  }
  m.customProgramCacheKey = () => 'pieza-' + t
  lisos.set(t, m)
  return m
}
const P = Math.PI,
  v3 = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]),
  tono = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString(),
  /** Superficie a partir de una función de (u, v) entre 0 y 1; si `cierra`, u da la vuelta. */
  piel = (nu: number, nv: number, f: (u: number, v: number) => V3, cierra = true) => {
    const p: number[] = [],
      o: number[] = [],
      w = cierra ? nu : nu + 1
    for (let j = 0; j <= nv; j++) for (let i = 0; i < w; i++) p.push(...f(i / nu, j / nv))
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = j * w + i,
          b = j * w + ((i + 1) % w)
        o.push(a, b, a + w, b, b + w, a + w)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setIndex(o)
    g.computeVertexNormals()
    return g
  },
  tubo = (l: number[][], r: number, n = 12, lados = 5, cierra = false) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(v3), cierra), n, r, lados, cierra),
  /** Cinta plana que sigue un recorrido; `cara` es hacia dónde mira. */
  cinta = (l: number[][], ancho: number, grueso: number, cara: (p: THREE.Vector3) => THREE.Vector3, n = 16) => {
    const c = new THREE.CatmullRomCurve3(l.map(v3)),
      t = new THREE.Vector3(),
      p = new THREE.Vector3()
    return piel(8, n, (u, v) => {
      c.getPoint(v, p)
      c.getTangent(v, t)
      const m = cara(p).normalize(),
        b = new THREE.Vector3().crossVectors(t, m).normalize(),
        a = u * 2 * P,
        x = (Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.4 * ancho) / 2,
        y = (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.4 * grueso) / 2
      return [p.x + b.x * x + m.x * y, p.y + b.y * x + m.y * y, p.z + b.z * x + m.z * y]
    })
  },
  caja = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 0.2 ? 2 : 1, r)

/** Contorno de la lente en metros, con la nariz hacia x negativa. */
const LENTE: ((a: number) => [number, number])[] = [
  () => [0, 0],
  a => [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.62 * 0.0255, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * 0.0185],
  a => [Math.cos(a) * 0.0225, Math.sin(a) * 0.0195],
  a => {
    const y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.62 * 0.0205
    return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * (0.0255 + y * 0.12) + y * 0.05, y]
  },
  a => {
    const y = Math.sin(a) * (Math.sin(a) < 0 ? 0.0255 : 0.017)
    return [Math.cos(a) * 0.0265 * (1 - Math.max(0, -y) * 9) + Math.max(0, -y) * 0.16, y]
  },
]
/** Medidas del cráneo con el pelo aplastado por el gorro. */
export const GORRO = { borde: 0.034, pelo: 0.007 }

export function complementos(
  l: Look,
  C: Medida,
  bones: Map<string, THREE.Object3D>,
  rest: (b: THREE.Object3D) => THREE.Quaternion,
  trash: { dispose(): void }[],
  fat: number,
  mujer: boolean,
  /** Hasta dónde llega la ropa en la dirección pedida, en metros desde un hueso: para que correas y bolsos no la atraviesen. */
  tope: (hueso: string, x: number, y: number, lado: 'delante' | 'detras' | 'derecha') => number,
) {
  let dibujo = 0
  const put = (bone: string, f: (g: Geo) => void) => {
      const b = bones.get(bone)
      if (!b) return
      const g = new Geo()
      f(g)
      if (!g.n) return
      const q = g.build(),
        m = new THREE.Mesh(q, acabado(dibujo))
      m.quaternion.copy(rest(b)).invert()
      m.castShadow = true
      b.add(m)
      trash.push(q)
    },
    T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: V3 = [1, 1, 1]) =>
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(...s),
      ),
    D = C.dim,
    [, ey, ez] = D.eye,
    r = D.ipd / 2,
    gf = l.gafas ?? 0,
    gr = l.gorro ?? 0,
    gc = l.gorroColor ?? '#23407f',
    bl = l.bolso ?? 0,
    bc = l.bolsoColor ?? '#1f2226',
    ex = l.extra ?? 0,
    k = mujer ? 0.945 : 1
  if (gf)
    put('Head', g => {
      const z = ez + 0.025,
        sol = gf >= 3,
        metal = gf === 2 || gf === 4,
        c = ['', '#241a15', '#b9bdc1', '#141416', '#c2a052'][gf],
        th = metal ? 0.0011 : 0.0023,
        ancho = r + 0.027,
        N = 22,
        curva = (x: number) => -0.055 * Math.max(0, Math.abs(x) - 0.012)
      for (const s of [-1, 1]) {
        const en = (a: number, e = 1): V3 => {
          const [x, y] = LENTE[gf](a),
            X = s * (r + x * e)
          return [X, ey - 0.002 + y * e, z + curva(X)]
        }
        g.layer = metal ? 2 : 1
        g.add(
          tubo(
            Array.from({ length: N }, (_, i) => en((i / N) * 2 * P)),
            th,
            N * 2,
            6,
            true,
          ),
          c,
        )
        if (sol) {
          g.layer = 3
          g.add(
            piel(N, 2, (u, v) => {
              const q = en(u * 2 * P, v)
              q[2] += 0.0012 * (1 - v * v)
              return q
            }),
            gf === 3 ? '#17191c' : '#2c3326',
          )
        }
        // patilla con bisagra y codo tras la oreja
        g.layer = metal ? 2 : 1
        const x0 = s * ancho,
          z0 = z + curva(ancho)
        g.add(caja(0.005, metal ? 0.004 : 0.008, 0.006, 0.0012), c, T(x0, ey + 0.006, z0 - 0.002))
        g.add(
          tubo(
            [
              [x0, ey + 0.006, z0 - 0.003],
              [s * 0.0715 * k, ey + 0.007, z0 - 0.04],
              [s * 0.0765 * k, ey + 0.006, 0.006],
              [s * 0.078 * k, ey - 0.008, -0.012],
              [s * 0.076 * k, ey - 0.026, -0.018],
            ],
            metal ? 0.0011 : 0.0021,
            14,
            5,
          ),
          c,
        )
        g.layer = 1
        g.add(
          new THREE.SphereGeometry(0.0032, 8, 6),
          metal ? '#d9d5cc' : c,
          T(s * 0.0098, ey - 0.011, z - 0.006, 0, 0, s * 0.3, [0.6, 1.3, 1]),
        )
      }
      g.layer = metal ? 2 : 1
      const puente = (y: number, sube: number) =>
        g.add(
          tubo(
            [
              [-r + 0.0215, y, z - 0.0002],
              [0, y + sube, z + 0.003],
              [r - 0.0215, y, z - 0.0002],
            ],
            metal ? 0.0011 : 0.0021,
            8,
            5,
          ),
          c,
        )
      puente(ey + 0.004, 0.0035)
      if (gf === 4) puente(ey + 0.0125, 0.001)
    })
  const rx = 0.0925 * k + GORRO.pelo * 0.4,
    rz = 0.1035 * k + GORRO.pelo * 0.4,
    zb = 0.013 * k,
    y0 = ey + GORRO.borde,
    ry = 0.092 * k,
    TILT = T(0, y0, zb, -0.09),
    /** Copa: `t` de 0 en el borde a 1 arriba; `n` más alto la hace más cuadrada. */
    copa = (h: number, n: number, ancho = 1, f: (a: number, t: number) => [number, number] = () => [0, 0], nu = 28, nv = 9, desde = 0) =>
      piel(nu, nv, (u, v) => {
        const t = desde + (1 - desde) * v,
          a = u * 2 * P,
          R = Math.max(0.0001, 1 - t ** n) ** (1 / 2.1),
          [dr, dy] = f(a, t)
        return [Math.sin(a) * (rx * ancho * R + dr), h * t + dy, Math.cos(a) * (rz * ancho * R + dr)]
      }),
    /** Banda alrededor de la cabeza con perfil redondeado. */
    banda = (y: number, h: number, sale: number, gordo: number, f: (a: number) => number = () => 0) =>
      piel(32, 6, (u, v) => {
        const a = u * 2 * P,
          q = v * 2 * P,
          e = sale + Math.max(0, Math.cos(q)) * gordo + f(a)
        return [Math.sin(a) * (rx + e), y + Math.sin(q) * h * 0.5, Math.cos(a) * (rz + e)]
      }),
    ala = (g: Geo, ancho: (a: number) => number, alto: (a: number, v: number) => number, c: string, partes = 1) => {
      for (let i = 0; i < partes; i++)
        for (const s of [0.0012, -0.0012])
          g.add(
            piel(30, partes > 1 ? 1 : 5, (u, w) => {
              const a = u * 2 * P,
                v = (i + w) / partes,
                R = ancho(a) * v
              return [Math.sin(a) * (rx + R), alto(a, v) + s, Math.cos(a) * (rz + R)]
            }),
            i % 2 ? tono(c, 0.86) : s < 0 ? tono(c, 0.8) : c,
            TILT,
          )
    }
  dibujo = l.gorroTejido ?? 0
  if (gr)
    put('Head', g => {
      const dark = tono(gc, 0.62)
      if (gr === 1 || gr === 2) {
        const s = gr === 1 ? 0 : P,
          M = TILT.clone().multiply(new THREE.Matrix4().makeRotationY(s))
        // seis paños con sus costuras; el frontal, más alto
        g.add(
          copa(
            ry * 1.1,
            2.3,
            1.02,
            (a, t) => [-0.0012 * Math.abs(Math.cos(a * 3)) ** 14, 0.006 * Math.max(0, Math.cos(a)) * Math.sin(t * P)],
            32,
            8,
          ),
          gc,
          M,
        )
        for (let i = 0; i < 6; i++) {
          const a = (i * P) / 3 + P / 6
          g.add(
            tubo(
              [0.05, 0.3, 0.55, 0.78, 0.92, 0.995].map(t => {
                const R = Math.max(0.0001, 1 - t ** 2.3) ** (1 / 2.1)
                return [
                  Math.sin(a) * rx * 1.02 * R,
                  ry * 1.1 * t + 0.0005 + 0.006 * Math.max(0, Math.cos(a)) * Math.sin(t * P),
                  Math.cos(a) * rz * 1.02 * R,
                ]
              }),
              0.001,
              8,
              3,
            ),
            dark,
            M,
          )
          const o = 0.62,
            R = Math.max(0.0001, 1 - o ** 2.3) ** (1 / 2.1),
            b = (i * P) / 3
          g.add(
            new THREE.TorusGeometry(0.0024, 0.0009, 4, 6),
            dark,
            M.clone().multiply(
              T(
                Math.sin(b) * (rx * 1.025 * R),
                ry * 1.1 * o + 0.005 * Math.max(0, Math.cos(b)),
                Math.cos(b) * (rz * 1.025 * R),
                -0.6,
                b,
                0,
              ),
            ),
          )
        }
        g.add(banda(0.006, 0.014, 0.0012, 0.0016), dark, M)
        const vis = (s2: number) =>
          piel(
            18,
            4,
            (u, v) => {
              const a = (u - 0.5) * 2.15,
                R = 0.078 * v * Math.max(0, Math.cos(a * 1.44)) ** 0.55
              return [
                Math.sin(a) * (rx + 0.002 + R * 0.55),
                0.004 + s2 - 0.012 * v - 0.02 * Math.sin(a) ** 2 * (0.3 + v),
                Math.cos(a) * (rz + 0.002) + R,
              ]
            },
            false,
          )
        g.add(vis(0.0016), gc, M)
        g.add(vis(-0.0016), dark, M)
        g.add(new THREE.SphereGeometry(0.0062, 10, 6), dark, M.clone().multiply(T(0, ry * 1.1, 0, 0, 0, 0, [1, 0.6, 1])))
      }
      if (gr === 3) {
        const paja = '#dcc185'
        for (let i = 0; i < 9; i++)
          g.add(
            piel(30, 1, (u, v) => {
              const a = u * 2 * P,
                t = (i + v) / 9,
                R = Math.max(0.0001, 1 - t ** 3.6) ** (1 / 2.1)
              return [Math.sin(a) * rx * 1.05 * R, ry * 1.12 * t, Math.cos(a) * rz * 1.05 * R]
            }),
            i % 2 ? tono(paja, 0.84) : paja,
            TILT,
          )
        g.add(banda(0.016, 0.028, 0.0085, 0.0015), gc, TILT)
        ala(
          g,
          () => 0.082,
          (a, v) => 0.001 + 0.012 * v * v * Math.cos(a * 2 + P) - 0.004 * v,
          paja,
          9,
        )
      }
      if (gr === 4) {
        const canal = (a: number) => 0.0016 * Math.cos(a * 24)
        g.add(
          copa(ry * 1.16, 2.2, 1.03, (a, t) => [canal(a) * (1 - t), 0], 72, 7),
          gc,
          TILT,
        )
        g.add(
          piel(72, 6, (u, v) => {
            const a = u * 2 * P,
              q = v * 2 * P,
              e = 0.004 + Math.max(0, Math.cos(q)) * 0.0045 + canal(a) * 1.3
            return [Math.sin(a) * (rx + e), 0.008 + Math.sin(q) * 0.024, Math.cos(a) * (rz + e)]
          }),
          tono(gc, 0.82),
          TILT,
        )
        const pom = new THREE.IcosahedronGeometry(0.024, 2),
          p = pom.getAttribute('position')
        for (let i = 0; i < p.count; i++) {
          const e = 1 + 0.13 * Math.sin(p.getX(i) * 900) * Math.sin(p.getY(i) * 1100 + 1) * Math.sin(p.getZ(i) * 1000)
          p.setXYZ(i, p.getX(i) * e, p.getY(i) * e, p.getZ(i) * e)
        }
        pom.computeVertexNormals()
        g.add(pom, tono(gc, 0.82), T(0, y0 + ry * 1.16 + 0.014, zb - 0.012))
      }
      if (gr === 5) {
        const rojo = '#a8202c'
        g.add(
          copa(ry * 0.95, 2.6, 1.04, (a, t) => [0.0015 * Math.sin(a * 9) * t, 0]),
          rojo,
          TILT,
        )
        // la bolsa cae hacia un lado con pliegues
        const c = new THREE.CatmullRomCurve3(
            [
              [0.0, ry * 0.62, 0],
              [0.035, ry * 1.12, 0.004],
              [0.085, ry * 1.05, 0.008],
              [0.112, ry * 0.52, 0.01],
              [0.114, ry * 0.02, 0.01],
            ].map(v3),
          ),
          pt = new THREE.Vector3(),
          tg = new THREE.Vector3()
        g.add(
          piel(22, 16, (u, v) => {
            c.getPoint(v, pt)
            c.getTangent(v, tg)
            const a = u * 2 * P,
              R =
                (0.074 - 0.045 * v) *
                (v > 0.9 ? Math.sqrt(Math.max(0.001, 1 - ((v - 0.9) / 0.1) ** 2)) : 1) *
                (1 + 0.05 * Math.sin(v * 26) * Math.sin(a)),
              lado = new THREE.Vector3(-tg.y, tg.x, 0).normalize()
            return [pt.x + lado.x * Math.cos(a) * R, pt.y + lado.y * Math.cos(a) * R, pt.z + Math.sin(a) * R]
          }),
          rojo,
          TILT,
        )
        g.add(banda(0.006, 0.034, 0.003, 0.0035), '#1c1a1b', TILT)
      }
      if (gr === 6) {
        // hendidura central y pellizcos delante
        g.add(
          copa(
            ry * 1.2,
            4.2,
            1.03,
            (a, t) => {
              const arriba = Math.max(0, t - 0.55) / 0.45,
                pinza = Math.exp(-(((Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) - 0.75) / 0.32) ** 2))
              return [
                -0.02 * arriba * pinza,
                -0.02 * arriba * arriba * Math.exp(-((Math.sin(a) / 0.45) ** 2)) * (0.5 + 0.5 * Math.cos(a) ** 2),
              ]
            },
            32,
            10,
          ),
          gc,
          TILT,
        )
        g.add(banda(0.016, 0.028, 0.004, 0.0015), dark, TILT)
        g.add(caja(0.006, 0.026, 0.034, 0.002), dark, TILT.clone().multiply(T(rx + 0.008, 0.016, 0.004)))
        ala(
          g,
          a => 0.056 + 0.008 * Math.cos(a) ** 2,
          (a, v) =>
            0.001 + 0.02 * v * v * Math.sin(a) ** 2 - 0.008 * v * v * Math.max(0, Math.cos(a)) + 0.006 * v * v * Math.max(0, -Math.cos(a)),
          gc,
        )
      }
      if (gr === 7) {
        g.layer = 1
        g.add(
          copa(ry * 1.32, 2.2, 1.17, (a, t) => [0, -0.012 * (1 - t) * Math.max(0, -Math.cos(a))], 28, 10),
          gc,
          TILT,
        )
        g.layer = 0
        g.add(banda(-0.002, 0.024, 0.004, 0.012), '#22262a', TILT)
        // aberturas de ventilación, de delante atrás
        g.layer = 1
        for (const s of [-2, -1, 0, 1, 2])
          g.add(
            tubo(
              [-0.8, -0.5, -0.15, 0.2, 0.52, 0.8].map(z => {
                const x = s * 0.27 * (1 - 0.25 * z * z)
                return [x * rx * 1.17, ry * 1.33 * Math.max(0, 1 - x * x - z * z) ** 0.46, z * rz * 1.17]
              }),
              0.0058,
              16,
              6,
            ),
            '#22262a',
            TILT,
          )
        g.layer = 0
        for (const s of [-1, 1])
          for (const z of [0.045, -0.035])
            g.add(
              tubo(
                [
                  [s * rx * 1.02, y0 - 0.004, z],
                  [s * 0.078 * k, ey - 0.03, 0.02 + z * 0.4],
                  [s * 0.05 * k, ey - 0.088, 0.045],
                  [0, ey - 0.108, 0.058],
                ],
                0.0022,
                12,
                4,
              ),
              '#2a2e33',
            )
      }
    })
  if (gr === 8)
    // gorro de panadera: banda ancha y copa blanda con frunces, algo caída hacia atrás
    put('Head', g => {
      const n = 13,
        alto = ry * 1.36
      g.add(
        piel(78, 12, (u, v) => {
          const a = u * 2 * P,
            // por debajo de la mitad, la tela sale de la banda; después se cierra
            q = v * P * 0.94,
            sale = 0.03 * Math.sin(Math.min(P, q * 1.25)) ** 0.8,
            f = 1 + 0.045 * Math.cos(a * n) * Math.sin(q) ** 0.7,
            R = Math.cos(Math.max(0, q - P * 0.36) * 0.86) ** 0.62
          return [
            Math.sin(a) * (rx * R + sale * R) * f,
            0.034 + (alto - 0.034) * (1 - Math.cos(q)) * 0.5 + 0.004 * Math.cos(a * n + 1) * v,
            Math.cos(a) * (rz * R + sale * R) * f - 0.016 * v,
          ]
        }),
        gc,
        TILT,
      )
      g.add(banda(0.012, 0.05, 0.0015, 0.0035), tono(gc, 0.93), TILT)
    })
  if (l.delantal) {
    // peto y falda del delantal, ceñidos a la ropa que lleve debajo
    const c = l.delantal,
      borde = tono(c, 0.8)
    put('Spine2', g => {
      const de = (x: number, y: number) => tope('Spine2', x, y, 'delante') + 0.011,
        Y = [0.1, 0.03, -0.05, -0.14, -0.23, -0.32],
        X = [-0.085, -0.045, 0, 0.045, 0.085],
        Z = Y.map(y => X.map(x => de(x, y)))
      g.add(
        piel(
          X.length - 1,
          Y.length - 1,
          (u, v) => {
            const i = Math.round(u * (X.length - 1)),
              j = Math.round(v * (Y.length - 1))
            // cae recto desde el pecho
            return [X[i] * (1 + v * 0.35), Y[j], Math.max(Z[j][i], Z[Math.min(j, 2)][i] - 0.02 * v)]
          },
          false,
        ),
        c,
      )
      for (const s of [-1, 1])
        g.add(
          cinta(
            [
              [s * 0.078, 0.095, de(s * 0.078, 0.09)],
              [s * 0.082, 0.17, de(s * 0.082, 0.17)],
              [s * 0.062, 0.235, 0.02],
              [s * 0.03, 0.225, tope('Spine2', s * 0.03, 0.2, 'detras') - 0.01],
            ],
            0.02,
            0.003,
            p => new THREE.Vector3(p.x * 0.3, 0.3, p.z),
          ),
          borde,
        )
    })
    put('Pelvis', g => {
      const a = Math.max(0.15, -tope('Pelvis', 0, 0, 'derecha')) + 0.012,
        d = tope('Pelvis', 0, 0.02, 'delante') + 0.016,
        t = -tope('Pelvis', 0, 0.02, 'detras') + 0.014,
        elipse = (o: number, y: number, e = 0): V3 => [Math.sin(o) * (a + e), y, Math.cos(o) * ((Math.cos(o) > 0 ? d : t) + e)]
      g.add(
        piel(22, 5, (u, v) => elipse((u - 0.5) * 2.5, 0.12 - v * 0.52, 0.004 + v * 0.045 + 0.005 * v * Math.sin(u * 40)), false),
        c,
      )
      g.add(
        piel(36, 1, (u, v) => elipse(u * 2 * P, 0.12 - v * 0.03, 0.007)),
        borde,
      )
    })
  }
  dibujo = l.bolsoTejido ?? 0
  const bh = tono(bc, 0.72)
  if (bl === 1)
    put('Spine2', g => {
      const z = tope('Spine2', 0, -0.07, 'detras') - 0.066,
        y = -0.07
      g.add(caja(0.29, 0.43, 0.14, 0.055), bc, T(0, y, z))
      g.add(caja(0.225, 0.2, 0.065, 0.028), bh, T(0, y - 0.085, z - 0.085))
      g.add(caja(0.18, 0.09, 0.04, 0.018), bh, T(0, y + 0.1, z - 0.07))
      for (const s of [-1, 1]) g.add(caja(0.045, 0.15, 0.09, 0.02), bh, T(s * 0.15, y - 0.11, z + 0.005))
      g.layer = 2
      const cremallera = (l0: number[][]) => g.add(tubo(l0, 0.0022, 18, 4), '#8f9498')
      cremallera([
        [-0.135, y + 0.02, z - 0.045],
        [-0.12, y + 0.17, z - 0.045],
        [0, y + 0.212, z - 0.045],
        [0.12, y + 0.17, z - 0.045],
        [0.135, y + 0.02, z - 0.045],
      ])
      cremallera([
        [-0.095, y - 0.002, z - 0.108],
        [0, y + 0.004, z - 0.112],
        [0.095, y - 0.002, z - 0.108],
      ])
      g.layer = 0
      g.add(
        tubo(
          [
            [-0.035, y + 0.2, z + 0.02],
            [-0.028, y + 0.245, z + 0.02],
            [0.028, y + 0.245, z + 0.02],
            [0.035, y + 0.2, z + 0.02],
          ],
          0.006,
          12,
          6,
        ),
        bh,
      )
      const de = (x: number, h: number) => tope('Spine2', x, h, 'delante') + 0.005
      for (const s of [-1, 1])
        g.add(
          cinta(
            [
              [s * 0.085, y + 0.17, z + 0.05],
              [s * 0.1, 0.165, -0.07],
              [s * 0.105, 0.185, 0.0],
              [s * 0.1, 0.12, de(s * 0.1, 0.12)],
              [s * 0.105, 0.03, de(s * 0.105, 0.03)],
              [s * 0.115, -0.07, de(s * 0.115, -0.07)],
              [s * 0.15, -0.17, 0.06],
              [s * 0.155, -0.23, -0.04],
              [s * 0.12, y - 0.19, z + 0.05],
            ],
            0.042,
            0.009,
            p => new THREE.Vector3(p.x * 0.5, 0.07 + p.y * 0.5, p.z),
            26,
          ),
          bh,
        )
    })
  if (bl === 2) {
    put('Spine1', g => {
      const w = Math.max(0.135, -tope('Spine1', 0, -0.14, 'derecha')) - 0.02,
        de = (x: number, h: number) => tope('Spine1', x, h, 'delante') + 0.008,
        tras = (x: number, h: number) => tope('Spine1', x, h, 'detras') - 0.014
      g.layer = 4
      g.add(
        cinta(
          [
            [-w - 0.03, -0.24, 0.03],
            [-0.1, -0.1, de(-0.1, -0.1)],
            [-0.045, 0.0, de(-0.045, 0.0)],
            [0.01, 0.1, de(0.01, 0.1)],
            [0.06, 0.2, de(0.06, 0.2)],
            [0.1, 0.32, 0.015],
            [0.06, 0.2, tras(0.06, 0.2)],
            [0.01, 0.1, tras(0.01, 0.1)],
            [-0.045, 0.0, tras(-0.045, 0.0)],
            [-0.1, -0.1, tras(-0.1, -0.1)],
            [-w - 0.03, -0.24, -0.03],
          ],
          0.03,
          0.005,
          p => new THREE.Vector3(p.x, 0, p.z),
          36,
        ),
        tono(bc, 0.6),
      )
    })
    put('Pelvis', g => {
      const x = tope('Pelvis', 0, -0.05, 'derecha') - 0.035
      g.layer = 0
      g.add(caja(0.085, 0.215, 0.275, 0.03), bc, T(x, -0.07, 0.02))
      g.add(caja(0.04, 0.135, 0.28, 0.018), bh, T(x - 0.032, -0.02, 0.02))
      g.layer = 4
      for (const s of [-1, 1]) g.add(caja(0.006, 0.12, 0.022, 0.002), tono(bc, 0.5), T(x - 0.054, -0.035, 0.02 + s * 0.075))
      g.layer = 2
      for (const s of [-1, 1])
        g.add(new THREE.TorusGeometry(0.0105, 0.002, 5, 12), '#c8a24a', T(x - 0.058, -0.075, 0.02 + s * 0.075, 0, P / 2))
    })
  }
  if (bl === 3)
    put('L_Hand', g => {
      const x = 0.03 + fat * 1.4,
        z = 0.02
      g.layer = 4
      // cuerpo trapezoidal con base plana
      const cuerpo = caja(0.105, 0.21, 0.3, 0.028),
        p = cuerpo.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        const t = (p.getY(i) + 0.105) / 0.21
        p.setX(i, p.getX(i) * (1.12 - 0.62 * t * t))
        p.setZ(i, p.getZ(i) * (1.05 - 0.13 * t))
      }
      cuerpo.computeVertexNormals()
      g.add(cuerpo, bc, T(x, -0.27, z))
      for (const s of [-1, 1]) {
        g.add(
          tubo(
            [
              [x + s * 0.034, -0.2, z - 0.07],
              [x + s * 0.02, -0.11, z - 0.05],
              [x + s * 0.008, -0.075, z],
              [x + s * 0.02, -0.11, z + 0.05],
              [x + s * 0.034, -0.2, z + 0.07],
            ],
            0.0048,
            20,
            6,
          ),
          bh,
        )
        g.layer = 2
        for (const q of [-0.07, 0.07]) g.add(new THREE.SphereGeometry(0.0068, 8, 6), '#c8a24a', T(x + s * 0.036, -0.205, z + q))
        g.layer = 4
      }
      g.add(caja(0.112, 0.012, 0.305, 0.005), bh, T(x, -0.367, z))
      g.layer = 2
      g.add(caja(0.004, 0.018, 0.03, 0.0015), '#c8a24a', T(x + 0.042, -0.24, z))
    })
  dibujo = l.gorroTejido ?? 0
  if (ex === 1)
    put('Neck', g => {
      const osc = tono(gc, 0.8)
      for (const [y, R, gordo, c, giro] of [
        [-0.012, 0.099, 0.028, gc, 0.3],
        [0.026, 0.084, 0.025, osc, 2.1],
      ] as [number, number, number, string, number][])
        g.add(
          piel(34, 9, (u, v) => {
            const a = u * 2 * P,
              q = v * 2 * P,
              e = gordo * (1 + 0.13 * Math.sin(a * 5 + giro) + 0.07 * Math.sin(q * 3 + a * 2))
            return [
              Math.sin(a) * (R + Math.cos(q) * e) * 0.95,
              y + Math.sin(q) * e * 1.15 - 0.022 * Math.cos(a) + 0.006 * Math.sin(a * 2 + giro),
              0.004 + Math.cos(a) * (R + Math.cos(q) * e),
            ]
          }),
          c,
        )
      const pega = (x: number, y: number) => Math.max(0.115, tope('Neck', x, y, 'delante') + 0.008)
      const cae = (x: number, largo: number, z: number, c: string) => {
        g.add(
          cinta(
            [
              [x * 0.4, -0.01, 0.112],
              [x * 0.8, -0.07, pega(x, -0.07) + z],
              [x, -0.16, pega(x, -0.16) + z],
              [x * 1.1, -0.04 - largo, pega(x, -0.04 - largo) + z],
            ],
            0.075,
            0.014,
            () => new THREE.Vector3(0, 0.1, 1),
            12,
          ),
          c,
        )
        for (let i = 0; i < 7; i++) {
          const q = x * 1.1 - 0.031 + i * 0.0104
          g.add(
            new THREE.CylinderGeometry(0.0022, 0.0016, 0.034, 4),
            c,
            T(q, -0.056 - largo, pega(x, -0.04 - largo) + z, 0, 0, (i - 3) * 0.04),
          )
        }
      }
      cae(0.05, 0.25, 0.006, osc)
      cae(-0.02, 0.2, 0.018, gc)
    })
  dibujo = 0
  if (ex === 2)
    put('L_Forearm', g => {
      const h = bones.get('L_Hand')!,
        b = bones.get('L_Forearm')!,
        v = h.position.clone().applyQuaternion(rest(b)).multiplyScalar(0.92),
        d = v.clone().normalize(),
        up = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y).normalize(),
        lado = new THREE.Vector3().crossVectors(up, d),
        M = new THREE.Matrix4().makeBasis(lado, up, d).setPosition(v)
      g.layer = 4
      g.add(
        piel(26, 6, (u, w) => {
          const a = u * 2 * P,
            q = w * 2 * P
          return [Math.sin(a) * (0.0315 + Math.cos(q) * 0.0016), Math.cos(a) * (0.0265 + Math.cos(q) * 0.0016), Math.sin(q) * 0.0095]
        }),
        '#33231a',
        M,
      )
      const E = (y: number, rx0 = 0) => M.clone().multiply(T(0, y, 0, rx0))
      g.layer = 2
      g.add(new THREE.CylinderGeometry(0.0185, 0.0195, 0.008, 28), '#c9ccce', E(0.0305))
      g.add(new THREE.TorusGeometry(0.0172, 0.0016, 6, 28), '#e2e4e6', E(0.0348, P / 2))
      g.add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.005, 8), '#c9ccce', M.clone().multiply(T(0.0205, 0.0305, 0, 0, 0, P / 2)))
      g.layer = 3
      g.add(new THREE.CylinderGeometry(0.0163, 0.0163, 0.0008, 28), '#f1efe8', E(0.0348))
      g.layer = 1
      for (let i = 0; i < 12; i++) {
        const a = (i * P) / 6
        g.add(
          new THREE.BoxGeometry(0.0009, 0.0005, i % 3 ? 0.002 : 0.0034),
          '#20262b',
          M.clone().multiply(T(Math.sin(a) * 0.0138, 0.0354, Math.cos(a) * 0.0138, 0, a)),
        )
      }
      g.add(new THREE.BoxGeometry(0.0013, 0.0006, 0.0085), '#20262b', M.clone().multiply(T(0.003, 0.0357, 0.0025, 0, 0.9)))
      g.add(new THREE.BoxGeometry(0.0009, 0.0006, 0.0122), '#20262b', M.clone().multiply(T(-0.0045, 0.0359, 0.0035, 0, -0.9)))
    })
  if (ex === 3)
    put('Head', g => {
      const x0 = 0.087 * k,
        yT = D.top + 0.006,
        arco = (R: number) =>
          Array.from({ length: 9 }, (_, i) => {
            const a = ((i / 8 - 0.5) * P) / 1.02
            return [Math.sin(a) * (x0 + 0.012 + R), ey + 0.004 + Math.cos(a) * (yT - ey + R), 0.006]
          })
      g.layer = 1
      g.add(
        cinta(arco(0.004), 0.026, 0.005, p => new THREE.Vector3(p.x, p.y - ey, 0), 28),
        '#1d1f22',
      )
      g.layer = 4
      g.add(
        cinta(arco(0).slice(2, 7), 0.03, 0.012, p => new THREE.Vector3(p.x, p.y - ey, 0), 16),
        '#2b2e32',
      )
      for (const s of [-1, 1]) {
        g.layer = 4
        g.add(new THREE.TorusGeometry(0.027, 0.0115, 7, 18), '#26282c', T(s * (x0 - 0.002), ey - 0.012, 0.004, 0, P / 2, 0, [1, 1.18, 1]))
        g.layer = 1
        g.add(
          new THREE.CylinderGeometry(0.031, 0.036, 0.018, 28).rotateZ((-s * P) / 2),
          '#1d1f22',
          T(s * (x0 + 0.014), ey - 0.012, 0.004, 0, 0, 0, [1, 1.18, 1]),
        )
        g.add(
          new THREE.CylinderGeometry(0.023, 0.026, 0.003, 24).rotateZ((-s * P) / 2),
          gc,
          T(s * (x0 + 0.0245), ey - 0.012, 0.004, 0, 0, 0, [1, 1.18, 1]),
        )
        g.layer = 2
        g.add(new THREE.TorusGeometry(0.0285, 0.0012, 5, 28), '#b9bdc1', T(s * (x0 + 0.0232), ey - 0.012, 0.004, 0, P / 2, 0, [1, 1.18, 1]))
      }
    })
  if (ex === 4)
    put('Neck', g => {
      g.layer = 2
      const R = mujer ? 0.062 : 0.071
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * 2 * P,
          caida = Math.max(0, Math.cos(a)) ** 3
        g.add(
          new THREE.SphereGeometry(0.0026, 6, 4),
          '#d1ab4c',
          T(
            Math.sin(a) * R * (1 + 0.08 * caida),
            0.012 - 0.03 * Math.cos(a) - 0.04 * caida,
            0.012 + Math.cos(a) * (R + 0.012) + 0.02 * caida,
          ),
        )
      }
      g.add(new THREE.OctahedronGeometry(0.0085, 1), '#d1ab4c', T(0, -0.069, 0.013 + R + 0.036, 0, 0, 0, [0.8, 1.2, 0.5]))
    })
}
