/** Pont Vell: cuerpo continuo con cuatro arcos de medio punto distintos, dovelas, tajamares escalonados y pretil.
 * Avances y cotas del LiDAR y de la ortofoto del ICGC (CC BY 4.0); el despiece, de fotos solo miradas. */
import * as THREE from 'three'
import type { Geo } from '../world/geo'
import { rnd, type Road, type WorldMap } from '../world/map'
import { L } from '../world/surface'
import { ARCOS, MEDIO, PILAS, ejePuente, rasante } from './bures'

const PIEDRA = '#ad9484',
  DOVELAS = ['#d9b79c', '#cba287', '#e2c5a8', '#d2a98c', '#bf9a84'],
  REMATE = '#a38a78',
  PRETIL = '#ad9585'

export function pontVell(g: Geo, r: Road, map: WorldMap) {
  const E = ejePuente(r.p),
    fin = E.l + 0.8,
    // x del dibujo = avance, y = cota, z = lado de aguas arriba
    base = new THREE.Matrix4().makeBasis(new THREE.Vector3(E.dx, 0, E.dz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-E.dz, 0, E.dx))
  base.setPosition(E.x, 0, E.z)
  const pon = (q: THREE.BufferGeometry, c: string, w0: number) =>
      g.add(q, c, base.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, w0))),
    corte = (P: [number, number][], hondo: number, w0: number, c: string) =>
      pon(new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: hondo, bevelEnabled: false }), c, w0),
    // el tablero sigue los mismos puntos que la vía: así no asoma entre dos de ellos
    S: number[] = [-0.6]
  for (let i = 0; i < r.p.length; i += 3) S.push(Math.hypot(r.p[i] - E.x, r.p[i + 2] - E.z))
  S.push(fin)
  const pie = (s: number) => {
    let y = 1e9
    for (const w of [-MEDIO, 0, MEDIO]) {
      const [x, z] = E.en(s, w)
      y = Math.min(y, map.terrain(x, z))
    }
    return y - 1.4
  }
  g.layer = L.stone + 1
  // cuerpo: el perfil entero de una pieza, con los cuatro ojos recortados
  const P: [number, number][] = S.map(s => [s, rasante(s) - 0.05]),
    suelo = (a: number, b: number) => {
      const n = Math.max(1, Math.round((a - b) / 2.5))
      for (let k = 0; k <= n; k++) P.push([a + ((b - a) * k) / n, pie(a + ((b - a) * k) / n)])
    }
  let desde = fin
  for (const a of [...ARCOS].reverse()) {
    suelo(desde, a.c + a.r)
    const n = Math.round(10 + a.r * 1.6)
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI
      P.push([a.c + Math.cos(t) * a.r, a.y + Math.sin(t) * a.r])
    }
    desde = a.c - a.r
  }
  suelo(desde, -0.6)
  corte(P, MEDIO * 2, -MEDIO, PIEDRA)
  // rosca de dovelas, apenas resaltada
  const col = new THREE.Color()
  ARCOS.forEach((a, q) => {
    const n = Math.round((Math.PI * a.r) / 0.44),
      R = a.r + a.dovela
    for (const lado of [-1, 1])
      for (let k = 0; k < n; k++) {
        const w = (MEDIO + 0.06) * lado,
          t0 = ((k + 0.03) / n) * Math.PI,
          t1 = ((k + 0.97) / n) * Math.PI,
          V = [
            [a.r - 0.01, t0],
            [R, t0],
            [R, t1],
            [a.r - 0.01, t1],
          ].map(([d, t]) => new THREE.Vector3(a.c + Math.cos(t) * d, a.y + Math.sin(t) * d, w).applyMatrix4(base).toArray())
        col.set(DOVELAS[Math.floor(rnd(k * 3.7 + q * 91 + lado) * DOVELAS.length)])
        if (lado > 0) {
          g.tri(V[0], V[1], V[2], col)
          g.tri(V[0], V[2], V[3], col)
        } else {
          g.tri(V[0], V[2], V[1], col)
          g.tri(V[0], V[3], V[2], col)
        }
      }
  })
  // pretil macizo con albardilla
  const faja = (y0: number, y1: number, hondo: number, w0: number, c: string) =>
    corte(
      [...S.map((s): [number, number] => [s, rasante(s) + y1]), ...[...S].reverse().map((s): [number, number] => [s, rasante(s) + y0])],
      hondo,
      w0,
      c,
    )
  for (const w of [-MEDIO, MEDIO - 0.42]) {
    faja(-0.1, 0.95, 0.42, w, PRETIL)
    faja(0.95, 1.07, 0.52, w - 0.05, '#bda28c')
  }
  // tajamar de planta triangular aguas arriba y contrafuerte bajo al otro lado, con remate en gradas
  const prisma = (Q: [number, number][], y0: number, y1: number, c: string) => {
    const q = new THREE.ExtrudeGeometry(new THREE.Shape(Q.map(p => new THREE.Vector2(...p))), { depth: y1 - y0, bevelEnabled: false })
    // la planta se dibuja en (avance, lado) y se levanta
    q.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)))
    q.translate(0, y1, 0)
    pon(q, c, 0)
  }
  for (const p of PILAS) {
    const y0 = Math.min(pie(p.c - p.w / 2), pie(p.c + p.w / 2)) - 0.6,
      m = p.w / 2 + 0.12,
      gradas = p.vuelo > 4 ? 8 : 5
    const punta = (k: number): [number, number][] => [
        [p.c - m * k, MEDIO - 0.2],
        [p.c + m * k, MEDIO - 0.2],
        [p.c + m * k * 0.16, MEDIO + p.vuelo * k],
        [p.c - m * k * 0.16, MEDIO + p.vuelo * k],
      ],
      atras = (k: number): [number, number][] => [
        [p.c - m * k * 0.72, -MEDIO - 0.95 * k],
        [p.c + m * k * 0.72, -MEDIO - 0.95 * k],
        [p.c + m * k * 0.72, -MEDIO + 0.2],
        [p.c - m * k * 0.72, -MEDIO + 0.2],
      ]
    prisma(punta(1), y0, p.y, PIEDRA)
    prisma(atras(1), y0, p.y - 0.8, PIEDRA)
    for (let k = 0; k < gradas; k++) {
      const e = 1 - (k + 0.35) / (gradas + 0.4)
      prisma(punta(e), p.y + k * 0.36 - 0.02, p.y + (k + 1) * 0.36, REMATE)
      if (k < 4) prisma(atras(e), p.y - 0.8 + k * 0.3 - 0.02, p.y - 0.8 + (k + 1) * 0.3, REMATE)
    }
  }
  g.layer = 0
}
