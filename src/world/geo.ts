/** Constructor de geometría low-poly con color por vértice: une muchas piezas en una sola malla. */
import * as THREE from 'three'
const _c = new THREE.Color(),
  _n = new THREE.Matrix3()
/** Lado mínimo, en metros, de lo que da sombra: en calidad media cada punto del mapa de sombras mide 9 cm y se difumina con sus vecinos. */
const FINO = 0.2,
  /** Tampoco se dibuja muy de lejos: a 150 m ocupa un par de píxeles. */ MEDIO = 0.5
/** Calidad activa (0 baja, 1 media, 2 alta), para lo que recorta detalle lejano. */
export const nivel = { q: 1 }
/** Las piezas finas van al final del índice y, salvo en calidad alta, no se dibujan en el mapa de sombras. */
THREE.Mesh.prototype.onBeforeShadow = (_r, _o, _c, _s, g) => {
  if (nivel.q < 2 && g.userData.gruesas !== undefined) g.setDrawRange(0, g.userData.gruesas)
}
THREE.Mesh.prototype.onAfterShadow = (_r, _o, _c, _s, g) => {
  if (g.userData.gruesas !== undefined) basta(g, g.userData.basta ?? 0)
}
/** De lejos, sin las piezas finas (1): a 90 m ocupan menos de un píxel de pantalla. Muy de lejos, tampoco las medianas (2). */
export function basta(g: THREE.BufferGeometry, n: number) {
  g.userData.basta = n
  g.setDrawRange(0, n && g.userData.gruesas !== undefined ? (n > 1 ? g.userData.grandes : g.userData.gruesas) : Infinity)
}
const _e = new THREE.Vector3(),
  _k = new THREE.Vector3()
/** Segunda dimensión mayor de la pieza: es pequeña en barrotes, cables, hojas y molduras estrechas. */
function grosor(g: THREE.BufferGeometry, m?: THREE.Matrix4) {
  if (!g.boundingBox) g.computeBoundingBox()
  g.boundingBox!.getSize(_e)
  if (m) _e.multiply(_k.setFromMatrixScale(m))
  return [_e.x, _e.y, _e.z].sort((a, b) => b - a)[1]
}
export class Geo {
  pos: number[] = []
  col: number[] = []
  idx: number[] = []
  nor: number[] = []
  uv: number[] = []
  skin: number[] = []
  lay: number[] = []
  /** Tramos del índice, [desde, hasta), que no dan sombra. */
  finas: number[] = []
  /** Tramos de piezas medianas. */ medias: number[] = []
  /** Capa de textura + 1 para lo que se añada a partir de ahora; 0 = liso. */
  layer = 0
  constructor(private useNormal = true) {}
  get n() {
    return this.pos.length / 3
  }
  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, m?: THREE.Matrix4, bone = 0) {
    const src = g.index ? g : g,
      p = src.getAttribute('position'),
      nr = src.getAttribute('normal'),
      base = this.n,
      v = new THREE.Vector3(),
      i0 = this.idx.length
    _c.set(color)
    if (m) _n.getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      if (m) v.applyMatrix4(m)
      this.pos.push(v.x, v.y, v.z)
      if (this.useNormal) {
        v.fromBufferAttribute(nr, i)
        if (m) v.applyMatrix3(_n).normalize()
        this.nor.push(v.x, v.y, v.z)
      }
      this.col.push(_c.r, _c.g, _c.b)
      this.skin.push(bone)
      this.lay.push(this.layer)
    }
    if (src.index) for (let i = 0; i < src.index.count; i++) this.idx.push(base + src.index.getX(i))
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i)
    const e = grosor(src, m)
    if (e < MEDIO) (e < FINO ? this.finas : this.medias).push(i0, this.idx.length)
    return this
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, ry = 0, bone = 0, rx = 0, rz = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), c, mat(x, y, z, rx, ry, rz), bone)
  }
  cyl(r0: number, r1: number, h: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, seg = 8, bone = 0, rx = 0, rz = 0) {
    return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), c, mat(x, y, z, rx, 0, rz), bone)
  }
  ball(r: number, x: number, y: number, z: number, c: THREE.ColorRepresentation, sx = 1, sy = 1, sz = 1, bone = 0, det = 1) {
    return this.add(new THREE.IcosahedronGeometry(r, det), c, mat(x, y, z).scale(new THREE.Vector3(sx, sy, sz)), bone)
  }
  tri(a: number[], b: number[], c: number[], col: THREE.Color) {
    const o = this.n
    this.pos.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) {
      this.col.push(col.r, col.g, col.b)
      this.lay.push(this.layer)
    }
    this.idx.push(o, o + 1, o + 2)
  }
  /** Lo añadido desde el tramo `i0` del índice no da sombra: interiores tapados por un techo. */
  sinSombra(i0: number) {
    while (this.finas.length && this.finas[this.finas.length - 2] >= i0) this.finas.length -= 2
    while (this.medias.length && this.medias[this.medias.length - 2] >= i0) this.medias.length -= 2
    this.finas.push(i0, this.idx.length)
  }
  build() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3))
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    if (this.lay.some(v => v)) g.setAttribute('lay', new THREE.Float32BufferAttribute(this.lay, 1))
    if (this.finas.length || this.medias.length) {
      const a: number[] = [],
        b: number[] = [],
        c: number[] = [],
        L = [this.medias, this.finas].flatMap((T, t) => T.flatMap((v, k) => (k % 2 ? [] : [[v, T[k + 1], t]]))).sort((p, q) => p[0] - q[0])
      let i = 0
      for (const [d, h, t] of L) {
        while (i < d) a.push(this.idx[i++])
        while (i < h) (t ? c : b).push(this.idx[i++])
      }
      while (i < this.idx.length) a.push(this.idx[i++])
      g.userData.grandes = a.length
      for (const q of b) a.push(q)
      g.userData.gruesas = a.length
      for (const q of c) a.push(q)
      g.setIndex(a)
    } else g.setIndex(this.idx)
    if (this.nor.length === this.pos.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3))
    else g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}
export function mat(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)
}
export const flat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.75 })
export const smooth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })
export const glow = new THREE.MeshBasicMaterial({ vertexColors: true })
