/** Árboles fractales y hojas recortadas: cada rama se parte en ramas más pequeñas con la misma regla. */
import * as THREE from 'three'

export class Malla {
  pos: number[] = []
  nor: number[] = []
  uv: number[] = []
  col: number[] = []
  /** Cuánto lo mueve el viento. */ aire: number[] = []
  idx: number[] = []
  get n() {
    return this.pos.length / 3
  }
  v(p: THREE.Vector3, n: THREE.Vector3, u: number, w: number, c: THREE.Color | number, aire = 0) {
    this.pos.push(p.x, p.y, p.z)
    this.nor.push(n.x, n.y, n.z)
    this.uv.push(u, w)
    if (typeof c === 'number') this.col.push(c, c, c)
    else this.col.push(c.r, c.g, c.b)
    this.aire.push(aire)
  }
  /** Caja con la veta a lo largo de su lado mayor. */
  caja(w: number, h: number, d: number, m: THREE.Matrix4, c: THREE.Color | number, semilla = 0) {
    const g = new THREE.BoxGeometry(w, h, d),
      p = g.attributes.position,
      n = g.attributes.normal,
      o = this.n,
      L = [w, h, d],
      e = L.indexOf(Math.max(...L)),
      P = new THREE.Vector3(),
      N = new THREE.Vector3(),
      R = new THREE.Matrix3().getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      P.fromBufferAttribute(p, i)
      N.fromBufferAttribute(n, i)
      const q = P.toArray(),
        k = N.toArray().findIndex(v => Math.abs(v) > 0.5),
        otros = [0, 1, 2].filter(a => a !== k),
        a = otros.includes(e) ? e : otros[0],
        b = otros.find(v => v !== a)!
      this.v(P.applyMatrix4(m), N.applyMatrix3(R).normalize(), q[a] + semilla * 0.37, (q[b] + semilla * 0.13) * 4, c)
    }
    for (const i of g.index!.array) this.idx.push(o + i)
  }
  /** Tramo de rama entre dos puntos. */
  tubo(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, lados: number, c: number, v0: number, aire0: number, aire1: number) {
    const d = b.clone().sub(a),
      l = d.length(),
      x = new THREE.Vector3(Math.abs(d.y) > l * 0.9 ? 1 : 0, Math.abs(d.y) > l * 0.9 ? 0 : 1, 0).cross(d).normalize(),
      y = d.clone().normalize().cross(x),
      o = this.n,
      vueltas = Math.max(1, Math.round(r0 * 6.3))
    for (let k = 0; k < 2; k++)
      for (let i = 0; i <= lados; i++) {
        const t = (i / lados) * 6.2832,
          n = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(y, Math.sin(t)),
          p = (k ? b : a).clone().addScaledVector(n, k ? r1 : r0)
        this.v(p, n, (i / lados) * vueltas, (v0 + k * l) / 2, c, k ? aire1 : aire0)
      }
    for (let i = 0; i < lados; i++) {
      const q = o + i,
        s = q + lados + 1
      this.idx.push(q, q + 1, s, s, q + 1, s + 1)
    }
  }
  /** Lámina recortada. `celda` es su dibujo en `lamina()`: 0 ramilla, 1 helecho, 2 hiedra, 3 caña. */
  carta(
    p: THREE.Vector3,
    lado: THREE.Vector3,
    alto: THREE.Vector3,
    celda: number,
    n: THREE.Vector3 | null,
    c: THREE.Color,
    a0: number,
    a1: number,
    centro = false,
  ) {
    const o = this.n,
      u = (celda % 2) * 0.5,
      w = celda < 2 ? 0.5 : 0,
      N = n ?? new THREE.Vector3(0, 1, 0)
    for (const [e, f] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ])
      this.v(
        p
          .clone()
          .addScaledVector(lado, e / 2)
          .addScaledVector(alto, centro ? f - 0.5 : f),
        N,
        u + 0.004 + (e * 0.5 + 0.5) * 0.492,
        w + 0.004 + f * 0.492,
        c,
        f ? a1 : a0,
      )
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  hecha() {
    const g = new THREE.BufferGeometry(),
      A = (k: string, a: number[], n: number) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n))
    A('position', this.pos, 3)
    A('normal', this.nor, 3)
    A('uv', this.uv, 2)
    A('color', this.col, 3)
    A('aire', this.aire, 1)
    g.setIndex(this.idx)
    g.computeBoundingSphere()
    return g
  }
}

export interface Especie {
  /** Metros del primer tramo y radio en la base. */ tronco: number
  radio: number
  /** Veces que se parte una rama. */ niveles: number
  /** Apertura en radianes. */ abre: number
  /** Cuánto miden las hijas respecto a la madre. */ mengua: number
  /** Tendencia a crecer hacia arriba. */ sube: number
  hoja: number
  verde: [number, number, number]
}
export const ESPECIES: Record<'chopo' | 'aliso' | 'sauce', Especie> = {
  chopo: { tronco: 2.9, radio: 0.2, niveles: 5, abre: 0.42, mengua: 0.79, sube: 0.32, hoja: 1.35, verde: [0.25, 0.42, 0.5] },
  aliso: { tronco: 2, radio: 0.17, niveles: 5, abre: 0.62, mengua: 0.77, sube: 0.12, hoja: 1.3, verde: [0.27, 0.45, 0.4] },
  sauce: { tronco: 1.5, radio: 0.21, niveles: 5, abre: 0.7, mengua: 0.8, sube: -0.06, hoja: 1.4, verde: [0.23, 0.36, 0.52] },
}
/** Un árbol entero. La regla es siempre la misma: la rama se parte en dos o tres, más cortas y más finas, hasta que salen hojas. */
export function arbol(ramas: Malla, finas: Malla, hojas: Malla, p: THREE.Vector3, e: Especie, k: number, R: () => number) {
  const puntas: [THREE.Vector3, number][] = []
  const rama = (a: THREE.Vector3, dir: THREE.Vector3, l: number, r: number, n: number, v: number, aire: number) => {
    const fin = a.clone().addScaledVector(dir, l),
      hijas = n === 0 ? 0 : n === e.niveles || R() < 0.32 ? 3 : 2,
      // la sección de la madre se reparte entre las hijas
      r1 = n ? r / Math.sqrt(hijas) + r * 0.12 : r * 0.35,
      mueve = aire + (e.niveles - n) * 0.012
    // las ramitas van aparte: son la mayoría de los triángulos y su sombra se pierde bajo la de las hojas
    ;(n > 1 ? ramas : finas).tubo(a, fin, r, Math.min(r * 0.86, r1), n > 3 ? 7 : n > 1 ? 4 : 3, 0.75 + 0.25 * R(), v, aire, mueve)
    if (n <= 1) puntas.push([fin, mueve])
    const giro = R() * 6.283
    for (let i = 0; i < hijas; i++) {
      const t = giro + (i / hijas) * 6.283 + (R() - 0.5) * 0.7,
        x = new THREE.Vector3(0.3, 0.1, 1).cross(dir).normalize(),
        y = dir.clone().cross(x),
        abre = e.abre * (0.7 + R() * 0.6),
        d = dir
          .clone()
          .multiplyScalar(Math.cos(abre))
          .addScaledVector(x, Math.cos(t) * Math.sin(abre))
          .addScaledVector(y, Math.sin(t) * Math.sin(abre))
      d.y += e.sube
      rama(fin, d.normalize(), l * e.mengua * (0.85 + R() * 0.3), r1, n - 1, v + l, mueve)
    }
  }
  rama(p, new THREE.Vector3((R() - 0.5) * 0.16, 1, (R() - 0.5) * 0.16).normalize(), e.tronco * k, e.radio * k, e.niveles, 0, 0)
  const C = new THREE.Vector3()
  for (const [q] of puntas) C.addScaledVector(q, 1 / puntas.length)
  const alcance = Math.max(...puntas.map(([q]) => q.distanceTo(C)))
  for (const [q, a] of puntas) {
    const f = q.clone().sub(C),
      n = f
        .clone()
        .setY(f.y + alcance * 0.35)
        .normalize(),
      s = e.hoja * k * (0.8 + R() * 0.45),
      luz = 0.45 + 0.55 * THREE.MathUtils.clamp(f.length() / alcance + f.y / alcance / 2, 0, 1),
      c = new THREE.Color().setHSL(e.verde[0] + (R() - 0.5) * 0.03, e.verde[1], e.verde[2]).multiplyScalar(luz * 1.5),
      o = new THREE.Euler((R() - 0.5) * 1.3, R() * 6.283, (R() - 0.5) * 1.3)
    hojas.carta(q, new THREE.Vector3(s, 0, 0).applyEuler(o), new THREE.Vector3(0, s, 0).applyEuler(o), 0, n, c, a, a + 0.02, true)
    if (R() < 0.7) {
      o.y += 1.5
      hojas.carta(q, new THREE.Vector3(s, 0, 0).applyEuler(o), new THREE.Vector3(0, s, 0).applyEuler(o), 0, n, c, a, a + 0.02, true)
    }
  }
}

/** Las cuatro plantas, dibujadas con código sobre fondo transparente: ramilla, helecho, hiedra y caña. */
export function lamina() {
  const S = 512,
    c = document.createElement('canvas')
  c.width = c.height = S * 2
  const g = c.getContext('2d')!
  let s = 77
  const R = () => {
      s = (s * 16807) % 2147483647
      return s / 2147483647
    },
    verde = (l: number, h = 84, q = 24) => `hsl(${h + R() * 22} ${q + R() * 14}% ${l + R() * 16}%)`,
    hoja = (x: number, y: number, a: number, l: number, w: number, f: string) => {
      g.save()
      g.translate(x, y)
      g.rotate(a)
      g.fillStyle = f
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(l * 0.45, -w, l, 0)
      g.quadraticCurveTo(l * 0.45, w, 0, 0)
      g.fill()
      g.strokeStyle = 'rgba(230,240,190,.35)'
      g.lineWidth = 1.2
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(l * 0.92, 0)
      g.stroke()
      g.restore()
    }
  // ramilla: tallos que salen del centro, con hojas a los lados
  for (let i = 0; i < 26; i++) {
    const a = R() * 6.283,
      l = 90 + R() * 125
    g.strokeStyle = '#5b4a33'
    g.lineWidth = 3
    g.beginPath()
    g.moveTo(256, 256)
    g.lineTo(256 + Math.cos(a) * l, 256 + Math.sin(a) * l)
    g.stroke()
    for (let t = 0.18; t <= 1; t += 0.13)
      for (const q of [-1, 1])
        hoja(
          256 + Math.cos(a) * l * t,
          256 + Math.sin(a) * l * t,
          a + q * (0.6 + R() * 0.6),
          34 + R() * 22,
          10 + R() * 6,
          verde(40 + R() * 16, 80, 26),
        )
  }
  // helecho: un nervio curvo con foliolos cada vez más cortos
  for (const [x0, giro, alto] of [
    [768, 0, 480],
    [768, -0.55, 400],
    [768, 0.55, 400],
  ])
    for (let t = 0; t < 1; t += 0.026) {
      const a = -Math.PI / 2 + giro * (0.5 + t),
        x = x0 + Math.sin(giro * (0.5 + t * 0.6)) * alto * t,
        y = 506 - Math.cos(giro * (0.5 + t * 0.6)) * alto * t,
        l = (1 - t) ** 0.8 * 92 * Math.min(1, t * 6 + 0.25)
      for (const q of [-1, 1]) hoja(x, y, a + q * 1.15, l, 6 + l * 0.05, verde(34 + t * 14, 88, 30))
      g.fillStyle = '#6d6a35'
      g.fillRect(x - 2, y - 4, 4, 14)
    }
  // hiedra: guías que cuelgan
  for (let i = 0; i < 9; i++) {
    let x = 30 + i * 56,
      y = 514
    const l = 220 + R() * 270
    for (let k = 0; k < l; k += 7) {
      const nx = x + Math.sin(k * 0.03 + i) * 1.6
      g.strokeStyle = '#4a3b28'
      g.lineWidth = 2.6
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(nx, y + 7)
      g.stroke()
      x = nx
      y += 7
      if (R() < 0.75) hoja(x, y, R() * 3.14, 22 + R() * 18, 11 + R() * 5, verde(26 + R() * 20, 95, 34))
    }
  }
  // cañas: tallos altos, hojas largas y caídas, y algún plumero
  for (let i = 0; i < 15; i++) {
    const x = 545 + R() * 440,
      l = 300 + R() * 185,
      b = (R() - 0.5) * 50
    g.strokeStyle = verde(44, 66, 30)
    g.lineWidth = 5
    g.beginPath()
    g.moveTo(x, 1022)
    g.quadraticCurveTo(x, 1022 - l * 0.6, x + b, 1022 - l)
    g.stroke()
    for (let t = 0.2; t < 1; t += 0.1) {
      const q = R() < 0.5 ? -1 : 1
      hoja(x + b * t * t, 1022 - l * t, -Math.PI / 2 + q * (0.5 + R() * 0.6), 80 + R() * 60, 8, verde(40, 72, 32))
    }
    if (i % 4 === 0)
      for (let k = 0; k < 26; k++)
        hoja(x + b + (R() - 0.5) * 12, 1022 - l + R() * 44, -Math.PI / 2 + (R() - 0.5), 26, 4, `hsl(38 34% ${58 + R() * 18}%)`)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
